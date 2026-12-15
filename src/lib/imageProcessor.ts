import type { HistogramBin, PixelMetrics } from '../types/cinematography';

const ACCEPTED_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export interface ProcessedImagePayload {
  file: File;
  thumbnailData: string;
  pixelMetrics: PixelMetrics;
  processingTimeMs: number;
}

export function getImageMimeType(file: File): string {
  const type = file.type.toLowerCase();
  if (type && type !== 'application/octet-stream') return type;
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (extension === 'jpg' || extension === 'jpeg') return 'image/jpeg';
  return extension ? `image/${extension}` : '';
}

export function validateImageFile(file: File): string | null {
  if (!ACCEPTED_TYPES.has(getImageMimeType(file))) {
    return 'Unsupported format. Please upload a JPG, JPEG, PNG, or WebP frame.';
  }
  if (file.size === 0) {
    return 'The selected file is empty. Please choose a valid image.';
  }
  if (file.size > MAX_BYTES) {
    return 'File exceeds the 10 MB maximum upload limit.';
  }
  return null;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function computeCinemaAspectRatio(width: number, height: number): string {
  if (!width || !height) return '16:9';
  const ratio = width / height;
  const knownStandards: Array<{ label: string; value: number }> = [
    { label: '2.39:1', value: 2.39 },
    { label: '2.35:1', value: 2.35 },
    { label: '2.20:1', value: 2.2 },
    { label: '2.00:1', value: 2.0 },
    { label: '1.85:1', value: 1.85 },
    { label: '16:9', value: 16 / 9 },
    { label: '16:10', value: 1.6 },
    { label: '3:2', value: 1.5 },
    { label: '4:3', value: 4 / 3 },
    { label: '1:1', value: 1 },
    { label: '4:5', value: 0.8 },
    { label: '9:16', value: 9 / 16 },
  ];

  const closest = knownStandards.reduce((best, standard) =>
    Math.abs(ratio - standard.value) < Math.abs(ratio - best.value) ? standard : best
  );
  if (Math.abs(ratio - closest.value) < 0.035) return closest.label;

  const divisor = gcd(width, height);
  const rw = Math.round(width / divisor);
  const rh = Math.round(height / divisor);
  if (rw <= 25 && rh <= 25) {
    return `${rw}:${rh}`;
  }
  return `${ratio.toFixed(2)}:1`;
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function extractDominantColorsKMeans(
  samples: Array<[number, number, number]>,
  k = 5
): Array<{ hexCode: string; rgbLabel: string; percentage: number }> {
  if (samples.length === 0) {
    return [
      { hexCode: '#12141A', rgbLabel: 'rgb(18, 20, 26)', percentage: 100 },
    ];
  }

  // Deterministic K-Means++ initialization
  const centroids: Array<[number, number, number]> = [];
  centroids.push([...samples[Math.floor(samples.length / 2)]]);

  while (centroids.length < k && centroids.length < samples.length) {
    let bestIdx = 0;
    let maxMinDist = -1;
    for (let i = 0; i < samples.length; i += 3) {
      const p = samples[i];
      let minDist = Infinity;
      for (const c of centroids) {
        const dr = p[0] - c[0];
        const dg = p[1] - c[1];
        const db = p[2] - c[2];
        const dist = dr * dr + dg * dg + db * db;
        if (dist < minDist) minDist = dist;
      }
      if (minDist > maxMinDist) {
        maxMinDist = minDist;
        bestIdx = i;
      }
    }
    centroids.push([...samples[bestIdx]]);
  }

  const assignments = new Int32Array(samples.length);
  const iterations = 10;

  for (let iter = 0; iter < iterations; iter++) {
    const sumR = new Float64Array(centroids.length);
    const sumG = new Float64Array(centroids.length);
    const sumB = new Float64Array(centroids.length);
    const counts = new Int32Array(centroids.length);

    for (let i = 0; i < samples.length; i++) {
      const p = samples[i];
      let bestC = 0;
      let bestDist = Infinity;
      for (let cIdx = 0; cIdx < centroids.length; cIdx++) {
        const c = centroids[cIdx];
        const dr = p[0] - c[0];
        const dg = p[1] - c[1];
        const db = p[2] - c[2];
        const dist = dr * dr + dg * dg + db * db;
        if (dist < bestDist) {
          bestDist = dist;
          bestC = cIdx;
        }
      }
      assignments[i] = bestC;
      sumR[bestC] += p[0];
      sumG[bestC] += p[1];
      sumB[bestC] += p[2];
      counts[bestC] += 1;
    }

    for (let cIdx = 0; cIdx < centroids.length; cIdx++) {
      if (counts[cIdx] > 0) {
        centroids[cIdx] = [
          sumR[cIdx] / counts[cIdx],
          sumG[cIdx] / counts[cIdx],
          sumB[cIdx] / counts[cIdx],
        ];
      }
    }
  }

  const finalCounts = new Int32Array(centroids.length);
  for (let i = 0; i < assignments.length; i++) {
    finalCounts[assignments[i]] += 1;
  }

  const total = samples.length || 1;
  const clusters = centroids
    .map((c, idx) => ({
      r: Math.round(c[0]),
      g: Math.round(c[1]),
      b: Math.round(c[2]),
      percentage: (finalCounts[idx] / total) * 100,
    }))
    .filter((c) => c.percentage > 0.2)
    .sort((a, b) => b.percentage - a.percentage);

  // Normalize percentages to sum to 100
  const pctSum = clusters.reduce((acc, c) => acc + c.percentage, 0) || 100;
  return clusters.map((c) => ({
    hexCode: rgbToHex(c.r, c.g, c.b),
    rgbLabel: `rgb(${c.r}, ${c.g}, ${c.b})`,
    percentage: Number(((c.percentage / pctSum) * 100).toFixed(1)),
  }));
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('Could not decode image. Ensure the file is not corrupted.'));
    img.src = src;
  });
}

export async function processImageForAnalysis(
  file: File
): Promise<ProcessedImagePayload> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const objectUrl = URL.createObjectURL(file);
  const started = performance.now();
  try {
    const img = await loadImageElement(objectUrl);
    const width = img.naturalWidth;
    const height = img.naturalHeight;

    if (!width || !height) {
      throw new Error('Invalid image dimensions.');
    }

    // 1. Sample unmodified pixels on a clean work canvas (preserving true colors)
    const sampleScale = Math.min(1, 320 / Math.max(width, height));
    const sw = Math.max(1, Math.round(width * sampleScale));
    const sh = Math.max(1, Math.round(height * sampleScale));

    const sampleCanvas = document.createElement('canvas');
    sampleCanvas.width = sw;
    sampleCanvas.height = sh;
    const sCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });
    if (!sCtx) throw new Error('Canvas context unavailable in this browser.');
    sCtx.drawImage(img, 0, 0, sw, sh);

    const imageData = sCtx.getImageData(0, 0, sw, sh).data;
    const pixelCount = sw * sh;
    const matte = [18, 20, 26];
    if (!imageData.some((value, index) => index % 4 === 3 && value > 0)) {
      throw new Error('The image is fully transparent. Choose a frame with visible pixels.');
    }

    const BINS = 32;
    const lumBins = new Float64Array(BINS);
    const rBins = new Float64Array(BINS);
    const gBins = new Float64Array(BINS);
    const bBins = new Float64Array(BINS);

    let sumLum = 0;
    let sumLumSq = 0;
    let sumSat = 0;
    let shadowCount = 0;
    let midtoneCount = 0;
    let highlightCount = 0;
    let warmthAccum = 0;
    let leftLuminance = 0;
    let topLuminance = 0;
    const leftWidth = Math.ceil(sw / 2);
    const topHeight = Math.ceil(sh / 2);

    const kmeansSamples: Array<[number, number, number]> = [];
    const stride = Math.max(1, Math.floor(pixelCount / 3600));

    for (let p = 0; p < pixelCount; p++) {
      const idx = p * 4;
      const alpha = imageData[idx + 3] / 255;
      const r = alpha * imageData[idx] + (1 - alpha) * matte[0];
      const g = alpha * imageData[idx + 1] + (1 - alpha) * matte[1];
      const b = alpha * imageData[idx + 2] + (1 - alpha) * matte[2];

      // Rec.709 luminance
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      sumLum += lum;
      sumLumSq += lum * lum;
      if (p % sw < leftWidth) leftLuminance += lum;
      if (Math.floor(p / sw) < topHeight) topLuminance += lum;

      if (lum < 64) shadowCount++;
      else if (lum > 192) highlightCount++;
      else midtoneCount++;

      // HSV saturation (0-100)
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC === 0 ? 0 : ((maxC - minC) / maxC) * 100;
      sumSat += sat;

      warmthAccum += (r - b) / 255;

      const lumBin = Math.min(BINS - 1, Math.floor((lum / 256) * BINS));
      const rBin = Math.min(BINS - 1, Math.floor((r / 256) * BINS));
      const gBin = Math.min(BINS - 1, Math.floor((g / 256) * BINS));
      const bBin = Math.min(BINS - 1, Math.floor((b / 256) * BINS));

      lumBins[lumBin]++;
      rBins[rBin]++;
      gBins[gBin]++;
      bBins[bBin]++;

      if (p % stride === 0) {
        kmeansSamples.push([r, g, b]);
      }
    }

    const meanLuminance = sumLum / pixelCount;
    const variance = Math.max(0, sumLumSq / pixelCount - meanLuminance * meanLuminance);
    const stdDev = Math.sqrt(variance);
    const meanSaturation = sumSat / pixelCount;
    const warmthIndex = (warmthAccum / pixelCount) * 100;

    const brightnessLevel: 'Low' | 'Medium' | 'High' =
      meanLuminance < 82 ? 'Low' : meanLuminance > 165 ? 'High' : 'Medium';

    const saturationLevel: 'Monochrome' | 'Muted' | 'Moderate' | 'Vibrant' =
      meanSaturation < 7.5
        ? 'Monochrome'
        : meanSaturation < 28
        ? 'Muted'
        : meanSaturation < 56
        ? 'Moderate'
        : 'Vibrant';

    const contrastScore = Math.min(100, (stdDev / 85) * 100);
    const contrastLevel: 'Low' | 'Medium' | 'High' =
      contrastScore < 38 ? 'Low' : contrastScore > 64 ? 'High' : 'Medium';

    // Normalize histogram bins relative to peak frequency for crisp chart legibility
    const maxBin = Math.max(
      1,
      ...Array.from(lumBins),
      ...Array.from(rBins),
      ...Array.from(gBins),
      ...Array.from(bBins)
    );
    const histogram: HistogramBin[] = Array.from({ length: BINS }, (_, i) => ({
      bin: Math.round(((i + 0.5) / BINS) * 255),
      luminance: Number(((lumBins[i] / maxBin) * 100).toFixed(1)),
      red: Number(((rBins[i] / maxBin) * 100).toFixed(1)),
      green: Number(((gBins[i] / maxBin) * 100).toFixed(1)),
      blue: Number(((bBins[i] / maxBin) * 100).toFixed(1)),
    }));

    const dominantColors = extractDominantColorsKMeans(kmeansSamples, 5);

    const thumbScale = Math.min(1, 760 / Math.max(width, height));
    const tw = Math.max(1, Math.round(width * thumbScale));
    const th = Math.max(1, Math.round(height * thumbScale));
    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = tw;
    thumbCanvas.height = th;
    const tCtx = thumbCanvas.getContext('2d');
    if (!tCtx) throw new Error('Unable to generate preview thumbnail.');
    tCtx.fillStyle = `rgb(${matte.join(', ')})`;
    tCtx.fillRect(0, 0, tw, th);
    tCtx.drawImage(img, 0, 0, tw, th);
    const thumbnailData = thumbCanvas.toDataURL('image/jpeg', 0.78);

    return {
      file,
      thumbnailData,
      processingTimeMs: Math.round(performance.now() - started),
      pixelMetrics: {
        width,
        height,
        aspectRatio: computeCinemaAspectRatio(width, height),
        meanLuminance: Number(meanLuminance.toFixed(1)),
        brightnessLevel,
        meanSaturation: Number(meanSaturation.toFixed(1)),
        saturationLevel,
        contrastScore: Number(contrastScore.toFixed(1)),
        contrastLevel,
        shadowRatio: Number(((shadowCount / pixelCount) * 100).toFixed(1)),
        midtoneRatio: Number(((midtoneCount / pixelCount) * 100).toFixed(1)),
        highlightRatio: Number(((highlightCount / pixelCount) * 100).toFixed(1)),
        warmthIndex: Number(warmthIndex.toFixed(1)),
        frameLuminance: {
          left: leftLuminance / (leftWidth * sh),
          right: sw > 1 ? (sumLum - leftLuminance) / ((sw - leftWidth) * sh) : meanLuminance,
          top: topLuminance / (topHeight * sw),
          bottom: sh > 1 ? (sumLum - topLuminance) / ((sh - topHeight) * sw) : meanLuminance,
        },
        dominantColors,
        histogram,
      },
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function fetchSampleImageAsFile(
  url: string,
  fileName: string
): Promise<File> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Could not load curated sample frame.');
  }
  const blob = await response.blob();
  return new File([blob], fileName, { type: blob.type || 'image/jpeg' });
}
