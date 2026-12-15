import { and, desc, eq, inArray, notExists } from 'drizzle-orm';
import { db } from './index.ts';
import {
  analyses,
  colourPalette,
  images,
  predictions,
} from './schema.ts';
import type {
  AnalysisRecord,
  CameraShot,
  ColourStyleCategory,
  DetailedReport,
  EmotionCategory,
  HistorySummaryItem,
  LightingStyleCategory,
  PaletteColor,
} from '../types/cinematography.ts';

export async function saveAnalysisRecord(params: {
  userId: number;
  image: {
    fileName: string;
    mimeType: string;
    fileSize: number;
    width: number;
    height: number;
    aspectRatio: string;
    thumbnailData: string;
  };
  processingTimeMs: number;
  details: DetailedReport;
  palette: PaletteColor[];
}): Promise<AnalysisRecord> {
  try {
    return await db.transaction(async (tx) => {
      const [insertedImage] = await tx
        .insert(images)
        .values({
          userId: params.userId,
          fileName: params.image.fileName,
          mimeType: params.image.mimeType,
          fileSize: params.image.fileSize,
          width: params.image.width,
          height: params.image.height,
          aspectRatio: params.image.aspectRatio,
          thumbnailData: params.image.thumbnailData,
        })
        .returning();

      const [insertedAnalysis] = await tx
        .insert(analyses)
        .values({
          userId: params.userId,
          imageId: insertedImage.id,
          status: 'success',
          processingTimeMs: params.processingTimeMs,
          cameraShot: params.details.cameraShot.prediction,
          cameraShotConfidence: params.details.cameraShot.confidence,
          colourStyle: params.details.colourAnalysis.style,
          colourStyleConfidence: params.details.colourAnalysis.confidence,
          lightingStyle: params.details.lighting.prediction,
          lightingConfidence: params.details.lighting.confidence,
          emotionPrediction: params.details.emotion.prediction,
          emotionStatus: params.details.emotion.status,
          emotionConfidence: params.details.emotion.confidence,
          visualMood: params.details.storytelling.visualMood,
          brightnessLevel: params.details.colourAnalysis.brightness,
          saturationLevel: params.details.colourAnalysis.saturation,
          contrastLevel: params.details.colourAnalysis.contrast,
          colorTemperature: params.details.colourAnalysis.colorTemperature,
          summaryInsight: params.details.storytelling.summaryInsight,
          detailedReportJson: JSON.stringify(params.details),
        })
        .returning();

      const predictionRows = [
        {
          analysisId: insertedAnalysis.id,
          category: 'camera_shot',
          predictedLabel: params.details.cameraShot.prediction,
          confidence: params.details.cameraShot.confidence,
          modelVersion: 'frame-selection-1.0',
        },
        {
          analysisId: insertedAnalysis.id,
          category: 'colour_style',
          predictedLabel: params.details.colourAnalysis.style,
          confidence: params.details.colourAnalysis.confidence,
          modelVersion: 'vca-colour-kmeans-1.0',
        },
        {
          analysisId: insertedAnalysis.id,
          category: 'lighting',
          predictedLabel: params.details.lighting.prediction,
          confidence: params.details.lighting.confidence,
          modelVersion: 'vca-lighting-luminance-1.0',
        },
        {
          analysisId: insertedAnalysis.id,
          category: 'emotion',
          predictedLabel:
            params.details.emotion.prediction ?? 'Facial expression unavailable',
          confidence: params.details.emotion.confidence ?? 0,
          modelVersion: 'expression-unassessed-1.0',
        },
      ];

      await tx.insert(predictions).values(predictionRows);

      if (params.palette.length > 0) {
        await tx.insert(colourPalette).values(
          params.palette.map((c) => ({
            analysisId: insertedAnalysis.id,
            hexCode: c.hexCode,
            rgbLabel: c.rgbLabel,
            colorName: c.colorName,
            percentage: c.percentage,
          }))
        );
      }

      return {
        id: insertedAnalysis.id,
        saved: true,
        status: insertedAnalysis.status,
        processingTimeMs: insertedAnalysis.processingTimeMs,
        createdAt: insertedAnalysis.createdAt.toISOString(),
        image: {
          fileName: insertedImage.fileName,
          mimeType: insertedImage.mimeType,
          fileSize: insertedImage.fileSize,
          width: insertedImage.width,
          height: insertedImage.height,
          aspectRatio: insertedImage.aspectRatio,
          thumbnailData: insertedImage.thumbnailData,
        },
        cameraShot: insertedAnalysis.cameraShot as CameraShot,
        cameraShotConfidence: insertedAnalysis.cameraShotConfidence,
        colourStyle: insertedAnalysis.colourStyle as ColourStyleCategory,
        colourStyleConfidence: insertedAnalysis.colourStyleConfidence,
        lightingStyle: insertedAnalysis.lightingStyle as LightingStyleCategory,
        lightingConfidence: insertedAnalysis.lightingConfidence,
        emotionPrediction:
          insertedAnalysis.emotionPrediction as EmotionCategory | null,
        emotionStatus: insertedAnalysis.emotionStatus,
        emotionConfidence: insertedAnalysis.emotionConfidence,
        visualMood: insertedAnalysis.visualMood,
        brightnessLevel: insertedAnalysis.brightnessLevel,
        saturationLevel: insertedAnalysis.saturationLevel,
        contrastLevel: insertedAnalysis.contrastLevel,
        colorTemperature: insertedAnalysis.colorTemperature,
        summaryInsight: insertedAnalysis.summaryInsight,
        palette: params.palette,
        details: params.details,
      };
    });
  } catch (error) {
    console.error('Failed to persist analysis record:', error);
    throw new Error('Unable to save analysis record to database.', {
      cause: error,
    });
  }
}

export async function getUserHistory(
  userId: number
): Promise<HistorySummaryItem[]> {
  try {
    const rows = await db
      .select({
        analysis: analyses,
        image: images,
      })
      .from(analyses)
      .innerJoin(images, eq(analyses.imageId, images.id))
      .where(eq(analyses.userId, userId))
      .orderBy(desc(analyses.createdAt))
      .limit(100);

    if (rows.length === 0) return [];

    const ids = rows.map((r) => r.analysis.id);
    const paletteRows = await db
      .select()
      .from(colourPalette)
      .where(inArray(colourPalette.analysisId, ids));

    const paletteMap = new Map<number, PaletteColor[]>();
    for (const row of paletteRows) {
      const list = paletteMap.get(row.analysisId) ?? [];
      list.push({
        hexCode: row.hexCode,
        rgbLabel: row.rgbLabel,
        colorName: row.colorName,
        percentage: row.percentage,
      });
      paletteMap.set(row.analysisId, list);
    }

    return rows.map(({ analysis, image }) => ({
      id: analysis.id,
      fileName: image.fileName,
      width: image.width,
      height: image.height,
      aspectRatio: image.aspectRatio,
      thumbnailData: image.thumbnailData,
      cameraShot: analysis.cameraShot,
      cameraShotConfidence: analysis.cameraShotConfidence,
      colourStyle: analysis.colourStyle,
      lightingStyle: analysis.lightingStyle,
      emotionPrediction: analysis.emotionPrediction,
      emotionStatus: analysis.emotionStatus,
      visualMood: analysis.visualMood,
      processingTimeMs: analysis.processingTimeMs,
      createdAt: analysis.createdAt.toISOString(),
      palette: (paletteMap.get(analysis.id) ?? []).sort(
        (a, b) => b.percentage - a.percentage
      ),
    }));
  } catch (error) {
    console.error('Failed to fetch analysis history:', error);
    throw new Error('Unable to load analysis history right now.', {
      cause: error,
    });
  }
}

export async function getAnalysisByIdForUser(
  analysisId: number,
  userId: number
): Promise<AnalysisRecord | null> {
  try {
    const rows = await db
      .select({
        analysis: analyses,
        image: images,
      })
      .from(analyses)
      .innerJoin(images, eq(analyses.imageId, images.id))
      .where(and(eq(analyses.id, analysisId), eq(analyses.userId, userId)))
      .limit(1);

    if (rows.length === 0) return null;

    const { analysis, image } = rows[0];
    const paletteRows = await db
      .select()
      .from(colourPalette)
      .where(eq(colourPalette.analysisId, analysis.id));

    const palette: PaletteColor[] = paletteRows
      .map((p) => ({
        hexCode: p.hexCode,
        rgbLabel: p.rgbLabel,
        colorName: p.colorName,
        percentage: p.percentage,
      }))
      .sort((a, b) => b.percentage - a.percentage);

    const details = JSON.parse(analysis.detailedReportJson) as DetailedReport;

    return {
      id: analysis.id,
      saved: true,
      status: analysis.status,
      processingTimeMs: analysis.processingTimeMs,
      createdAt: analysis.createdAt.toISOString(),
      image: {
        fileName: image.fileName,
        mimeType: image.mimeType,
        fileSize: image.fileSize,
        width: image.width,
        height: image.height,
        aspectRatio: image.aspectRatio,
        thumbnailData: image.thumbnailData,
      },
      cameraShot: analysis.cameraShot as CameraShot,
      cameraShotConfidence: analysis.cameraShotConfidence,
      colourStyle: analysis.colourStyle as ColourStyleCategory,
      colourStyleConfidence: analysis.colourStyleConfidence,
      lightingStyle: analysis.lightingStyle as LightingStyleCategory,
      lightingConfidence: analysis.lightingConfidence,
      emotionPrediction: analysis.emotionPrediction as EmotionCategory | null,
      emotionStatus: analysis.emotionStatus,
      emotionConfidence: analysis.emotionConfidence,
      visualMood: analysis.visualMood,
      brightnessLevel: analysis.brightnessLevel,
      saturationLevel: analysis.saturationLevel,
      contrastLevel: analysis.contrastLevel,
      colorTemperature: analysis.colorTemperature,
      summaryInsight: analysis.summaryInsight,
      palette,
      details,
    };
  } catch (error) {
    console.error('Failed to fetch analysis record:', error);
    throw new Error('Unable to load the requested analysis.', { cause: error });
  }
}

export async function deleteAnalysisForUser(
  analysisId: number,
  userId: number
): Promise<boolean> {
  try {
    return await db.transaction(async (tx) => {
      const [removed] = await tx
        .delete(analyses)
        .where(and(eq(analyses.id, analysisId), eq(analyses.userId, userId)))
        .returning({ imageId: analyses.imageId });
      if (!removed) return false;

      const remaining = tx.select({ id: analyses.id }).from(analyses).where(eq(analyses.imageId, images.id));
      await tx.delete(images).where(and(
        eq(images.id, removed.imageId),
        eq(images.userId, userId),
        notExists(remaining)
      ));
      return true;
    });
  } catch (error) {
    console.error('Failed to delete analysis record:', error);
    throw new Error('Unable to delete the analysis right now.', {
      cause: error,
    });
  }
}
