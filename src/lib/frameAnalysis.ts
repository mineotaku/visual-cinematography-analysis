import type {
  AnalysisRecord,
  CameraShotCategory,
  ColourStyleCategory,
  LightingStyleCategory,
  PaletteColor,
  PixelMetrics,
} from '../types/cinematography';

const COLOUR_MOODS: Record<ColourStyleCategory, string> = {
  'Black & White': 'Monochromatic',
  'Teal & Orange': 'Complementary',
  'Warm Tone': 'Warm',
  'Cool Tone': 'Cool',
  'Neutral Natural': 'Neutral',
};

function measurePalette(colors: PixelMetrics['dominantColors']) {
  let orange = 0;
  let teal = 0;
  const palette: PaletteColor[] = colors.map((color) => {
    const red = Number.parseInt(color.hexCode.slice(1, 3), 16);
    const green = Number.parseInt(color.hexCode.slice(3, 5), 16);
    const blue = Number.parseInt(color.hexCode.slice(5, 7), 16);
    const intensity = Math.max(red, green, blue);
    const chroma = intensity - Math.min(red, green, blue);
    let colorName: string;

    if (intensity < 24) {
      colorName = 'Near black';
    } else if (chroma < 15) {
      colorName = intensity > 225 ? 'Near white' : 'Grey';
    } else if (red > green + 12 && green > blue + 8 && green - blue >= (red - green) * 0.35) {
      colorName = intensity < 130 ? 'Brown' : 'Amber';
      orange += color.percentage;
    } else if (Math.min(green, blue) > red + 12 && Math.abs(green - blue) < 55) {
      colorName = 'Teal';
      teal += color.percentage;
    } else if (red >= green && red >= blue) {
      colorName = blue > green + 12 ? 'Magenta' : 'Red';
    } else {
      colorName = green > blue ? 'Green' : 'Blue';
    }

    return { ...color, colorName };
  });

  return { palette, orange, teal };
}

function classifyColour(metrics: PixelMetrics, orange: number, teal: number): ColourStyleCategory {
  if (metrics.meanSaturation < 7.5) return 'Black & White';
  if (orange >= 8 && teal >= 8) return 'Teal & Orange';
  if (metrics.warmthIndex > 6) return 'Warm Tone';
  if (metrics.warmthIndex < -6) return 'Cool Tone';
  return 'Neutral Natural';
}

function classifyLighting(metrics: PixelMetrics): LightingStyleCategory {
  if (metrics.meanLuminance >= 162 && metrics.shadowRatio <= 12) return 'High-Key Lighting';
  if (metrics.meanLuminance < 82 || metrics.shadowRatio >= 48) return 'Low-Key Lighting';
  return 'Balanced Lighting';
}

function describeBrightnessBalance(metrics: PixelMetrics) {
  if (!metrics.frameLuminance) return 'Brightness balance unavailable';
  const { left, right, top, bottom } = metrics.frameLuminance;
  const horizontal = left - right;
  const vertical = top - bottom;
  if (Math.max(Math.abs(horizontal), Math.abs(vertical)) < 12) return 'Even across frame';
  if (Math.abs(horizontal) >= Math.abs(vertical)) return horizontal > 0 ? 'Brighter on left' : 'Brighter on right';
  return vertical > 0 ? 'Brighter at top' : 'Brighter at bottom';
}

export function analyzeCinematicFrame(
  image: AnalysisRecord['image'],
  metrics: PixelMetrics,
  shot?: CameraShotCategory
): AnalysisRecord {
  const started = performance.now();
  const { palette, orange, teal } = measurePalette(metrics.dominantColors);
  const colourStyle = classifyColour(metrics, orange, teal);
  const lightingStyle = classifyLighting(metrics);
  const temperature = COLOUR_MOODS[colourStyle];
  const balance = describeBrightnessBalance(metrics);
  const tonalMood = lightingStyle === 'High-Key Lighting' ? 'Bright'
    : lightingStyle === 'Low-Key Lighting' ? 'Shadow-heavy' : 'Even-toned';
  const visualMood = `${tonalMood} · ${temperature}`;
  const framingNotes = `${metrics.aspectRatio} frame. Use the composition guides to compare subject placement against the centre and thirds.`;
  const tonalSummary = `${metrics.shadowRatio}% shadows, ${metrics.midtoneRatio}% midtones and ${metrics.highlightRatio}% highlights`;
  const summary = `The ${metrics.aspectRatio} frame has ${metrics.contrastLevel.toLowerCase()} contrast and a ${temperature.toLowerCase()} palette. Sampled pixels fall into ${tonalSummary}.`;
  const cameraShot = shot ?? 'Unclassified';
  const emotionStatus = 'Expression not assessed';

  return {
    id: null,
    saved: false,
    status: 'success',
    processingTimeMs: Math.round(performance.now() - started),
    createdAt: new Date().toISOString(),
    image,
    cameraShot,
    cameraShotConfidence: 0,
    colourStyle,
    colourStyleConfidence: 0,
    lightingStyle,
    lightingConfidence: 0,
    emotionPrediction: null,
    emotionStatus,
    emotionConfidence: null,
    visualMood,
    brightnessLevel: metrics.brightnessLevel,
    saturationLevel: metrics.saturationLevel,
    contrastLevel: metrics.contrastLevel,
    colorTemperature: temperature,
    summaryInsight: summary,
    palette,
    details: {
      method: 'pixel',
      cameraShot: {
        prediction: cameraShot,
        confidence: 0,
        scores: [],
        explanation: shot
          ? `${shot} was selected for this frame.`
          : 'Choose a shot size in the upload panel to record how much of the subject is visible.',
        framingNotes,
      },
      colourAnalysis: {
        style: colourStyle,
        confidence: 0,
        colorTemperature: temperature,
        brightness: metrics.brightnessLevel,
        saturation: metrics.saturationLevel,
        contrast: metrics.contrastLevel,
        explanation: `Mean saturation is ${metrics.meanSaturation}% and the red–blue balance is ${metrics.warmthIndex} on a scale from −100 to +100.`,
        limitationNote: 'Colour style describes the rendered frame. The palette estimates the colours that cover the most pixels.',
      },
      lighting: {
        prediction: lightingStyle,
        confidence: 0,
        keyDirection: balance,
        shadowRatio: metrics.shadowRatio,
        midtoneRatio: metrics.midtoneRatio,
        highlightRatio: metrics.highlightRatio,
        meanLuminance: metrics.meanLuminance,
        explanation: `The frame contains ${tonalSummary}. Mean luminance is ${metrics.meanLuminance} out of 255.`,
        limitationNote: 'Brightness balance compares areas of the image. The position of a physical light source requires scene context.',
      },
      emotion: {
        faceDetected: null,
        prediction: null,
        status: emotionStatus,
        confidence: null,
        explanation: 'Local analysis measures colour and light. Facial expression requires visual interpretation.',
        limitationNote: 'Consider visible expression alongside gesture, the surrounding shots, and the soundtrack.',
      },
      storytelling: {
        visualMood,
        compositionTechnique: `${metrics.aspectRatio} framing`,
        summaryInsight: summary,
        takeaways: [
          framingNotes,
          `${balance}. Toggle the luminance and RGB histograms to compare tonal and colour separation.`,
          `The dominant swatch, ${palette[0].hexCode}, covers about ${palette[0].percentage}% of sampled pixels. Compare it with the accent colours.`,
        ],
      },
      histogram: metrics.histogram,
    },
  };
}
