export const CAMERA_SHOTS = [
  'Extreme Close-Up',
  'Close-Up',
  'Medium Shot',
  'Long Shot',
  'Extreme Wide Shot',
] as const;

export type CameraShotCategory = typeof CAMERA_SHOTS[number];
export type CameraShot = CameraShotCategory | 'Unclassified';

export type ColourStyleCategory =
  | 'Warm Tone'
  | 'Cool Tone'
  | 'Teal & Orange'
  | 'Black & White'
  | 'Neutral Natural';

export type LightingStyleCategory =
  | 'High-Key Lighting'
  | 'Low-Key Lighting'
  | 'Silhouette Lighting'
  | 'Balanced Lighting';

export type EmotionCategory =
  | 'Happiness'
  | 'Sadness'
  | 'Anger'
  | 'Fear'
  | 'Surprise'
  | 'Neutral';

export interface PaletteColor {
  hexCode: string;
  rgbLabel: string;
  colorName: string;
  percentage: number;
}

export interface ShotScore {
  label: CameraShotCategory;
  score: number; // 0-100 percentage
}

export interface HistogramBin {
  bin: number; // 0-255 midpoint
  luminance: number;
  red: number;
  green: number;
  blue: number;
}

export interface PixelMetrics {
  width: number;
  height: number;
  aspectRatio: string;
  meanLuminance: number; // 0-255
  brightnessLevel: 'Low' | 'Medium' | 'High';
  meanSaturation: number; // 0-100
  saturationLevel: 'Monochrome' | 'Muted' | 'Moderate' | 'Vibrant';
  contrastScore: number; // 0-100
  contrastLevel: 'Low' | 'Medium' | 'High';
  shadowRatio: number; // 0-100 %
  midtoneRatio: number; // 0-100 %
  highlightRatio: number; // 0-100 %
  warmthIndex: number; // -100 (cool) to +100 (warm)
  frameLuminance?: {
    left: number;
    right: number;
    top: number;
    bottom: number;
  };
  dominantColors: Array<{
    hexCode: string;
    rgbLabel: string;
    percentage: number;
  }>;
  histogram: HistogramBin[];
}

export interface DetailedReport {
  method?: 'pixel';
  cameraShot: {
    prediction: CameraShot;
    confidence: number;
    scores: ShotScore[];
    explanation: string;
    framingNotes: string;
  };
  colourAnalysis: {
    style: ColourStyleCategory;
    confidence: number;
    colorTemperature: string;
    brightness: 'Low' | 'Medium' | 'High';
    saturation: 'Monochrome' | 'Muted' | 'Moderate' | 'Vibrant';
    contrast: 'Low' | 'Medium' | 'High';
    explanation: string;
    limitationNote: string;
  };
  lighting: {
    prediction: LightingStyleCategory;
    confidence: number;
    keyDirection: string;
    shadowRatio: number;
    midtoneRatio: number;
    highlightRatio: number;
    meanLuminance: number;
    explanation: string;
    limitationNote: string;
  };
  emotion: {
    faceDetected: boolean | null;
    prediction: EmotionCategory | null;
    status: string;
    confidence: number | null;
    explanation: string;
    limitationNote: string;
  };
  storytelling: {
    visualMood: string;
    compositionTechnique: string;
    summaryInsight: string;
    takeaways: string[];
  };
  histogram: HistogramBin[];
}

export interface AnalysisRecord {
  id: number | null; // positive for account records, negative for browser records
  saved: boolean;
  status: string;
  processingTimeMs: number;
  createdAt: string;
  image: {
    fileName: string;
    mimeType: string;
    fileSize: number;
    width: number;
    height: number;
    aspectRatio: string;
    thumbnailData: string;
  };
  cameraShot: CameraShot;
  cameraShotConfidence: number;
  colourStyle: ColourStyleCategory;
  colourStyleConfidence: number;
  lightingStyle: LightingStyleCategory;
  lightingConfidence: number;
  emotionPrediction: EmotionCategory | null;
  emotionStatus: string;
  emotionConfidence: number | null;
  visualMood: string;
  brightnessLevel: string;
  saturationLevel: string;
  contrastLevel: string;
  colorTemperature: string;
  summaryInsight: string;
  palette: PaletteColor[];
  details: DetailedReport;
}

export interface HistorySummaryItem {
  id: number;
  fileName: string;
  width: number;
  height: number;
  aspectRatio: string;
  thumbnailData: string;
  cameraShot: string;
  cameraShotConfidence: number;
  colourStyle: string;
  lightingStyle: string;
  emotionPrediction: string | null;
  emotionStatus: string;
  visualMood: string;
  processingTimeMs: number;
  createdAt: string;
  palette: PaletteColor[];
}

export interface UserProfile {
  id: number;
  uid: string;
  name: string;
  email: string;
  photoUrl: string | null;
  role: string;
  bio: string;
  createdAt: string;
  stats: {
    totalAnalyses: number;
    favoriteShot: string | null;
    favoriteLighting: string | null;
    favoriteColourStyle: string | null;
    avgProcessingMs: number | null;
  };
}
