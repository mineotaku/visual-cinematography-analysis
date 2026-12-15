import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import { existsSync } from 'node:fs';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { AuthRequest, optionalAuth, requireAuth } from './src/middleware/auth.ts';
import { getOrCreateUser, getUserStats, updateUserProfile } from './src/db/users.ts';
import {
  deleteAnalysisForUser,
  getAnalysisByIdForUser,
  getUserHistory,
  saveAnalysisRecord,
} from './src/db/analyses.ts';
import { analyzeCinematicFrame } from './src/lib/frameAnalysis.ts';
import { buildDownloadableHtmlReport, buildJsonReport } from './src/lib/reportGenerator.ts';
import { CAMERA_SHOTS, type PixelMetrics } from './src/types/cinematography.ts';
import { accountStorageConfigured } from './src/db/index.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_ROLES = new Set([
  'Film Student',
  'Beginner Director',
  'Cinematographer',
  'Film Editor',
  'Colour Grading Artist',
  'Photographer',
  'Content Creator',
  'Cinema Enthusiast',
]);

function verifyImageMagicBytes(buffer: Buffer): string | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'image/png';
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

function isValidThumbnail(value: string): boolean {
  if (value.length > 600_000) return false;
  return (
    /^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/]+=*$/i.test(value) ||
    /^\/src\/assets\/images\/[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)$/.test(value)
  );
}

function boundedNumber(value: unknown, min: number, max: number, fallback = 0): number {
  const number = value == null || value === '' ? NaN : Number(value);
  return Number.isFinite(number) ? Math.max(min, Math.min(max, number)) : fallback;
}

function sanitizePixelMetrics(raw: any): PixelMetrics | null {
  if (!raw || typeof raw !== 'object') return null;
  const width = Number(raw.width);
  const height = Number(raw.height);
  if (![width, height].every((n) => Number.isSafeInteger(n) && n > 0 && n <= 20000)) return null;

  const dominantColors = Array.isArray(raw.dominantColors)
    ? raw.dominantColors
        .slice(0, 5)
        .map((c: any) => ({
          hexCode: /^#[0-9A-Fa-f]{6}$/.test(String(c?.hexCode ?? ''))
            ? String(c.hexCode).toUpperCase()
            : '#1E222D',
          rgbLabel: String(c?.rgbLabel ?? 'rgb(30, 34, 45)').slice(0, 32),
          percentage: boundedNumber(c?.percentage, 0, 100, 20),
        }))
    : [];

  if (dominantColors.length === 0) return null;

  const histogram = Array.isArray(raw.histogram)
    ? raw.histogram.slice(0, 64).map((b: any) => ({
        bin: Math.max(0, Math.min(255, Math.round(Number(b?.bin) || 0))),
        luminance: Math.max(0, Math.min(100, Number(b?.luminance) || 0)),
        red: Math.max(0, Math.min(100, Number(b?.red) || 0)),
        green: Math.max(0, Math.min(100, Number(b?.green) || 0)),
        blue: Math.max(0, Math.min(100, Number(b?.blue) || 0)),
      }))
    : [];

  return {
    width,
    height,
    aspectRatio: String(raw.aspectRatio ?? '16:9').slice(0, 16),
    meanLuminance: boundedNumber(raw.meanLuminance, 0, 255, 128),
    brightnessLevel: ['Low', 'Medium', 'High'].includes(raw.brightnessLevel)
      ? raw.brightnessLevel
      : 'Medium',
    meanSaturation: boundedNumber(raw.meanSaturation, 0, 100, 40),
    saturationLevel: ['Monochrome', 'Muted', 'Moderate', 'Vibrant'].includes(
      raw.saturationLevel
    )
      ? raw.saturationLevel
      : 'Moderate',
    contrastScore: boundedNumber(raw.contrastScore, 0, 100, 50),
    contrastLevel: ['Low', 'Medium', 'High'].includes(raw.contrastLevel)
      ? raw.contrastLevel
      : 'Medium',
    shadowRatio: boundedNumber(raw.shadowRatio, 0, 100, 33),
    midtoneRatio: boundedNumber(raw.midtoneRatio, 0, 100, 34),
    highlightRatio: boundedNumber(raw.highlightRatio, 0, 100, 33),
    warmthIndex: boundedNumber(raw.warmthIndex, -100, 100, 0),
    frameLuminance: raw.frameLuminance ? {
      left: boundedNumber(raw.frameLuminance.left, 0, 255),
      right: boundedNumber(raw.frameLuminance.right, 0, 255),
      top: boundedNumber(raw.frameLuminance.top, 0, 255),
      bottom: boundedNumber(raw.frameLuminance.bottom, 0, 255),
    } : undefined,
    dominantColors,
    histogram,
  };
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    fields: 10,
    fieldSize: 2 * 1024 * 1024,
  },
});

function requireAccountStorage(_req: Request, res: Response, next: NextFunction) {
  if (!accountStorageConfigured) {
    return res.status(503).json({ error: 'Account storage is unavailable. Frame analysis and History are available in this browser.' });
  }
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '14mb' }));

  // Health endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  // GET /api/profile — Fetch or initialize signed-in user's profile & stats
  app.get('/api/profile', requireAuth, requireAccountStorage, async (req: AuthRequest, res: Response) => {
    try {
      const fbUser = req.user!;
      const dbUser = await getOrCreateUser({
        uid: fbUser.uid,
        email: fbUser.email ?? `${fbUser.uid}@user.local`,
        name: fbUser.name,
        photoUrl: fbUser.picture ?? null,
      });
      const stats = await getUserStats(dbUser.id);
      res.json({
        id: dbUser.id,
        uid: dbUser.uid,
        name: dbUser.name,
        email: dbUser.email,
        photoUrl: dbUser.photoUrl,
        role: dbUser.role,
        bio: dbUser.bio,
        createdAt: dbUser.createdAt.toISOString(),
        stats,
      });
    } catch (error: any) {
      console.error('GET /api/profile error:', error);
      res.status(500).json({ error: error?.message || 'Failed to load profile' });
    }
  });

  // PATCH /api/profile — Update editable user profile details
  app.patch('/api/profile', requireAuth, requireAccountStorage, async (req: AuthRequest, res: Response) => {
    try {
      const fbUser = req.user!;
      const dbUser = await getOrCreateUser({
        uid: fbUser.uid,
        email: fbUser.email ?? `${fbUser.uid}@user.local`,
        name: fbUser.name,
        photoUrl: fbUser.picture ?? null,
      });

      const name = String(req.body?.name ?? '').trim().slice(0, 80);
      const role = String(req.body?.role ?? 'Film Student').trim();
      const bio = String(req.body?.bio ?? '').trim().slice(0, 320);

      if (name.length < 2) {
        return res
          .status(400)
          .json({ error: 'Display name must be at least 2 characters.' });
      }
      if (!ALLOWED_ROLES.has(role)) {
        return res.status(400).json({ error: 'Please select a valid filmmaker role.' });
      }

      const updated = await updateUserProfile(dbUser.id, { name, role, bio });
      const stats = await getUserStats(dbUser.id);
      res.json({
        id: updated!.id,
        uid: updated!.uid,
        name: updated!.name,
        email: updated!.email,
        photoUrl: updated!.photoUrl,
        role: updated!.role,
        bio: updated!.bio,
        createdAt: updated!.createdAt.toISOString(),
        stats,
      });
    } catch (error: any) {
      console.error('PATCH /api/profile error:', error);
      res.status(500).json({ error: error?.message || 'Failed to update profile' });
    }
  });

  // POST /api/analyze — Validate uploaded cinematic frame, analyse pixel metrics, and persist for signed-in users
  app.post(
    '/api/analyze',
    optionalAuth,
    upload.single('image'),
    async (req: AuthRequest, res: Response) => {
      try {
        let imageBuffer: Buffer;
        let fileName = 'cinematic_frame.jpg';
        let originalFileSize = 0;
        let rawMetrics: any;
        let thumbnailData = '';

        if (req.file) {
          if (!ALLOWED_MIME_TYPES.has(req.file.mimetype.toLowerCase())) {
            return res.status(400).json({
              error: 'Unsupported format. Please upload a JPG, JPEG, PNG, or WebP image.',
            });
          }
          imageBuffer = req.file.buffer;
          fileName = req.file.originalname.replace(/[^a-zA-Z0-9._ -]/g, '_').slice(0, 120);
          originalFileSize = boundedNumber(req.body?.originalFileSize, 1, MAX_FILE_SIZE_BYTES, req.file.size);
          try {
            rawMetrics = req.body?.pixelMetrics ? JSON.parse(req.body.pixelMetrics) : null;
          } catch {
            return res.status(400).json({ error: 'Invalid image pixel metrics.' });
          }
          thumbnailData = String(req.body?.thumbnailData ?? '');
        } else if (req.body?.imageBase64) {
          const base64Str = String(req.body.imageBase64);
          imageBuffer = Buffer.from(base64Str, 'base64');
          fileName = String(req.body.fileName ?? 'cinematic_frame.jpg')
            .replace(/[^a-zA-Z0-9._ -]/g, '_')
            .slice(0, 120);
          originalFileSize = boundedNumber(req.body.originalFileSize, 1, MAX_FILE_SIZE_BYTES, imageBuffer.length);
          rawMetrics = req.body.pixelMetrics;
          thumbnailData = String(req.body.thumbnailData ?? '');
        } else {
          return res
            .status(400)
            .json({ error: 'No cinematic image was received for analysis.' });
        }

        if (imageBuffer.length === 0 || imageBuffer.length > MAX_FILE_SIZE_BYTES) {
          return res.status(400).json({
            error: 'Image size must be greater than 0 bytes and at most 10 MB.',
          });
        }

        const verifiedMime = verifyImageMagicBytes(imageBuffer);
        if (!verifiedMime) {
          return res.status(400).json({
            error:
              'Invalid image integrity. File does not match a valid JPG, PNG, or WebP signature.',
          });
        }

        const pixelMetrics = sanitizePixelMetrics(rawMetrics);
        if (!pixelMetrics) {
          return res.status(400).json({
            error: 'Missing or invalid image pixel metrics. Please re-upload the frame.',
          });
        }

        const safeThumb = isValidThumbnail(thumbnailData)
          ? thumbnailData
          : `data:${verifiedMime};base64,${imageBuffer.toString('base64')}`;

        const shot = CAMERA_SHOTS.find((label) => label === req.body?.cameraShot);
        const record = analyzeCinematicFrame({
          fileName: fileName || 'cinematic_frame',
          mimeType: verifiedMime,
          fileSize: Math.round(originalFileSize),
          width: pixelMetrics.width,
          height: pixelMetrics.height,
          aspectRatio: pixelMetrics.aspectRatio,
          thumbnailData: safeThumb,
        }, pixelMetrics, shot);

        record.processingTimeMs += Math.round(boundedNumber(req.body?.processingTimeMs, 0, 60000));
        if (!req.user || !accountStorageConfigured) return res.json(record);

        const dbUser = await getOrCreateUser({
          uid: req.user.uid,
          email: req.user.email ?? `${req.user.uid}@user.local`,
          name: req.user.name,
          photoUrl: req.user.picture ?? null,
        });
        const savedRecord = await saveAnalysisRecord({
          userId: dbUser.id,
          image: record.image,
          processingTimeMs: record.processingTimeMs,
          details: record.details,
          palette: record.palette,
        });
        return res.status(201).json(savedRecord);
      } catch (error: any) {
        console.error('POST /api/analyze error:', error);
        const msg =
          typeof error?.message === 'string' && error.message.length > 0
            ? error.message
            : 'Analysis failed. Please try another frame.';
        return res.status(500).json({ error: msg });
      }
    }
  );

  // GET /api/history — Retrieve signed-in user's personal analysis history
  app.get('/api/history', requireAuth, requireAccountStorage, async (req: AuthRequest, res: Response) => {
    try {
      const fbUser = req.user!;
      const dbUser = await getOrCreateUser({
        uid: fbUser.uid,
        email: fbUser.email ?? `${fbUser.uid}@user.local`,
        name: fbUser.name,
        photoUrl: fbUser.picture ?? null,
      });
      const items = await getUserHistory(dbUser.id);
      res.json({ items });
    } catch (error: any) {
      console.error('GET /api/history error:', error);
      res.status(500).json({ error: error?.message || 'Failed to fetch history' });
    }
  });

  // GET /api/results/:id — Retrieve a single saved analysis owned by the signed-in user
  app.get('/api/results/:id', requireAuth, requireAccountStorage, async (req: AuthRequest, res: Response) => {
    try {
      const analysisId = Number(req.params.id);
      if (!Number.isSafeInteger(analysisId) || analysisId <= 0) {
        return res.status(400).json({ error: 'Invalid analysis ID.' });
      }

      const fbUser = req.user!;
      const dbUser = await getOrCreateUser({
        uid: fbUser.uid,
        email: fbUser.email ?? `${fbUser.uid}@user.local`,
        name: fbUser.name,
        photoUrl: fbUser.picture ?? null,
      });

      const record = await getAnalysisByIdForUser(analysisId, dbUser.id);
      if (!record) {
        return res.status(404).json({ error: 'Analysis record not found.' });
      }
      res.json(record);
    } catch (error: any) {
      console.error('GET /api/results/:id error:', error);
      res.status(500).json({ error: error?.message || 'Failed to load analysis' });
    }
  });

  // DELETE /api/results/:id — Delete a saved analysis owned by the signed-in user
  app.delete(
    '/api/results/:id',
    requireAuth,
    requireAccountStorage,
    async (req: AuthRequest, res: Response) => {
      try {
        const analysisId = Number(req.params.id);
        if (!Number.isSafeInteger(analysisId) || analysisId <= 0) {
          return res.status(400).json({ error: 'Invalid analysis ID.' });
        }

        const fbUser = req.user!;
        const dbUser = await getOrCreateUser({
          uid: fbUser.uid,
          email: fbUser.email ?? `${fbUser.uid}@user.local`,
          name: fbUser.name,
          photoUrl: fbUser.picture ?? null,
        });

        const deleted = await deleteAnalysisForUser(analysisId, dbUser.id);
        if (!deleted) {
          return res.status(404).json({ error: 'Analysis record not found.' });
        }
        res.json({ deleted: true, id: analysisId });
      } catch (error: any) {
        console.error('DELETE /api/results/:id error:', error);
        res.status(500).json({ error: error?.message || 'Failed to delete analysis' });
      }
    }
  );

  // GET /api/report/:id — Download formatted HTML or JSON analysis report (authenticated)
  app.get('/api/report/:id', requireAuth, requireAccountStorage, async (req: AuthRequest, res: Response) => {
    try {
      const analysisId = Number(req.params.id);
      if (!Number.isSafeInteger(analysisId) || analysisId <= 0) {
        return res.status(400).json({ error: 'Invalid analysis ID.' });
      }

      const fbUser = req.user!;
      const dbUser = await getOrCreateUser({
        uid: fbUser.uid,
        email: fbUser.email ?? `${fbUser.uid}@user.local`,
        name: fbUser.name,
        photoUrl: fbUser.picture ?? null,
      });

      const record = await getAnalysisByIdForUser(analysisId, dbUser.id);
      if (!record) {
        return res.status(404).json({ error: 'Analysis record not found.' });
      }

      const format = String(req.query.format ?? 'html').toLowerCase();
      const baseName = record.image.fileName
        .replace(/\.[^.]+$/, '')
        .replace(/[^a-zA-Z0-9_-]/g, '_');

      if (format === 'json') {
        const apiPayload = buildJsonReport(record);
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="cinematography_report_${baseName}.json"`
        );
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        return res.send(JSON.stringify(apiPayload, null, 2));
      }

      const html = buildDownloadableHtmlReport(record);
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="cinematography_report_${baseName}.html"`
      );
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.send(html);
    } catch (error: any) {
      console.error('GET /api/report/:id error:', error);
      res.status(500).json({ error: error?.message || 'Failed to generate report' });
    }
  });

  // Multer error handler
  app.use((err: any, _req: Request, res: Response, next: any) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          error: 'File exceeds the 10 MB maximum upload limit.',
        });
      }
      return res.status(400).json({ error: err.message });
    }
    return next(err);
  });

  app.use('/api', (_req, res) => res.status(404).json({ error: 'API endpoint not found.' }));

  // Vite middleware (dev) or static dist serving (prod)
  if (process.env.NODE_ENV !== 'production' && !process.argv.includes('--production')) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (!existsSync(path.join(distPath, 'index.html'))) {
      throw new Error('Run npm run build before starting the production server.');
    }
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Visual Cinematography Analysis server listening on port ${PORT}`);
  });
}

startServer().catch((error: unknown) => {
  console.error('Could not start CineFrame:', error);
  process.exitCode = 1;
});
