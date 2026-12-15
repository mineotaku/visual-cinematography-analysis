import type { AnalysisRecord } from '../types/cinematography.ts';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeImageSrc(src: string): string {
  return /^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/]+=*$/i.test(src) ? src : '';
}

export function buildJsonReport(record: AnalysisRecord) {
  const pixel = record.details.method === 'pixel';
  return {
    analysis_id: record.id,
    status: record.status,
    method: record.details.method ?? 'vision',
    camera_shot: {
      prediction: record.cameraShot,
      confidence: pixel ? null : record.cameraShotConfidence,
      scores: record.details.cameraShot.scores,
    },
    colour_analysis: {
      style: record.colourStyle,
      confidence: pixel ? null : record.colourStyleConfidence,
      dominant_colours: record.palette.map((p) => p.hexCode),
      palette: record.palette,
      brightness: record.brightnessLevel,
      saturation: record.saturationLevel,
      contrast: record.contrastLevel,
      temperature: record.colorTemperature,
    },
    lighting: {
      prediction: record.lightingStyle,
      confidence: pixel ? null : record.lightingConfidence,
      key_direction: pixel ? null : record.details.lighting.keyDirection,
      brightness_balance: pixel ? record.details.lighting.keyDirection : undefined,
      shadow_ratio: record.details.lighting.shadowRatio,
      midtone_ratio: record.details.lighting.midtoneRatio,
      highlight_ratio: record.details.lighting.highlightRatio,
      mean_luminance: record.details.lighting.meanLuminance,
    },
    emotion: {
      prediction: record.emotionPrediction,
      status: record.emotionStatus,
      confidence: record.emotionConfidence,
    },
    histogram: record.details.histogram,
    visual_mood: record.visualMood,
    aspect_ratio: record.image.aspectRatio,
    resolution: `${record.image.width}x${record.image.height}`,
    summary_insight: record.summaryInsight,
    created_at: record.createdAt,
    notes: {
      camera_shot: record.details.cameraShot.explanation,
      framing: record.details.cameraShot.framingNotes,
      colour: record.details.colourAnalysis.explanation,
      lighting: record.details.lighting.explanation,
      expression: record.details.emotion.explanation,
      composition: record.details.storytelling.compositionTechnique,
      takeaways: record.details.storytelling.takeaways,
    },
  };
}

export function buildDownloadableHtmlReport(record: AnalysisRecord): string {
  const pixel = record.details.method === 'pixel';
  const safeImg = safeImageSrc(record.image.thumbnailData);
  const createdFormatted = new Date(record.createdAt).toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const shotBarsHtml = record.details.cameraShot.scores
    .map(
      (s) => `
      <div class="bar-row">
        <div class="bar-label">${escapeHtml(s.label)}</div>
        <div class="bar-track"><div class="bar-fill" style="width:${Math.max(2, Math.min(100, s.score))}%"></div></div>
        <div class="bar-val">${s.score}%</div>
      </div>`
    )
    .join('');

  const paletteHtml = record.palette
    .map(
      (p) => `
      <div class="swatch-item">
      <div class="swatch-box" style="background:${/^#[a-f0-9]{6}$/i.test(p.hexCode) ? p.hexCode : 'transparent'}"></div>
        <div class="swatch-meta">
          <div class="swatch-name">${escapeHtml(p.colorName)}</div>
          <div class="swatch-code">${escapeHtml(p.hexCode)} · ${p.percentage.toFixed(1)}%</div>
        </div>
      </div>`
    )
    .join('');

  const takeawaysHtml = record.details.storytelling.takeaways
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Cinematography Report — ${escapeHtml(record.image.fileName)}</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 36px; background: #0A0B0E; color: #F3F4F6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; }
    .container { max-width: 960px; margin: 0 auto; }
    header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 1px solid #232732; padding-bottom: 20px; margin-bottom: 28px; }
    h1 { margin: 0 0 6px; font-size: 26px; letter-spacing: -0.02em; }
    .meta { color: #94A3B8; font-size: 13px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .frame { width: 100%; max-height: 440px; object-fit: contain; background: #050608; border: 1px solid #232732; border-radius: 10px; margin-bottom: 24px; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: 28px; }
    .kpi { background: #12141A; border: 1px solid #232732; border-radius: 10px; padding: 16px; }
    .kpi-label { font-size: 12px; color: #94A3B8; margin-bottom: 6px; }
    .kpi-value { font-size: 18px; font-weight: 600; color: #F3F4F6; }
    .kpi-sub { font-size: 12px; color: #E5A93C; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; margin-top: 4px; }
    .section { background: #12141A; border: 1px solid #232732; border-radius: 10px; padding: 22px; margin-bottom: 18px; }
    .section h2 { margin: 0 0 12px; font-size: 17px; color: #F3F4F6; }
    .section p { margin: 0 0 10px; color: #CBD5E1; font-size: 14px; }
    .note { font-size: 12px; color: #94A3B8; border-top: 1px solid #232732; padding-top: 10px; margin-top: 12px; }
    .bar-row { display: grid; grid-template-columns: 150px 1fr 48px; align-items: center; gap: 12px; margin-bottom: 8px; font-size: 13px; }
    .bar-track { height: 8px; background: #1E222D; border-radius: 4px; overflow: hidden; }
    .bar-fill { height: 100%; background: #E5A93C; }
    .bar-val { text-align: right; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; color: #CBD5E1; }
    .palette-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; margin: 14px 0; }
    .swatch-box { height: 52px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.12); margin-bottom: 8px; }
    .swatch-name { font-size: 13px; font-weight: 600; color: #F3F4F6; }
    .swatch-code { font-size: 12px; color: #94A3B8; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    ul { margin: 8px 0 0; padding-left: 20px; color: #CBD5E1; font-size: 14px; }
    li { margin-bottom: 6px; }
    footer { text-align: center; color: #64748B; font-size: 12px; margin-top: 32px; }
    @media (max-width: 650px) {
      body { padding: 18px; }
      header { display: block; }
      .kpi-grid, .palette-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <div>
        <h1>Visual Cinematography Analysis Report</h1>
        <div class="meta">${escapeHtml(record.image.fileName)} · ${record.image.width} × ${record.image.height} · Aspect ${escapeHtml(record.image.aspectRatio)}</div>
      </div>
      <div class="meta">Generated ${escapeHtml(createdFormatted)}</div>
    </header>

    ${safeImg ? `<img class="frame" src="${safeImg}" alt="${escapeHtml(record.image.fileName)}" />` : ''}

    <div class="kpi-grid">
      <div class="kpi">
        <div class="kpi-label">Camera Shot</div>
        <div class="kpi-value">${escapeHtml(record.cameraShot)}</div>
        ${pixel ? '' : `<div class="kpi-sub">${Math.round(record.cameraShotConfidence * 100)}% confidence</div>`}
      </div>
      <div class="kpi">
        <div class="kpi-label">Colour Style</div>
        <div class="kpi-value">${escapeHtml(record.colourStyle)}</div>
        ${pixel ? '' : `<div class="kpi-sub">${Math.round(record.colourStyleConfidence * 100)}% confidence</div>`}
      </div>
      <div class="kpi">
        <div class="kpi-label">Lighting</div>
        <div class="kpi-value">${escapeHtml(record.lightingStyle)}</div>
        ${pixel ? '' : `<div class="kpi-sub">${Math.round(record.lightingConfidence * 100)}% confidence</div>`}
      </div>
      <div class="kpi">
        <div class="kpi-label">Visual Expression</div>
        <div class="kpi-value">${escapeHtml(record.emotionPrediction ?? 'Unavailable')}</div>
        <div class="kpi-sub">${escapeHtml(record.emotionStatus)}</div>
      </div>
    </div>

    <div class="section">
      <h2>Cinematography Insight · ${escapeHtml(record.visualMood)}</h2>
      <p>${escapeHtml(record.summaryInsight)}</p>
      <p><strong>Composition:</strong> ${escapeHtml(record.details.storytelling.compositionTechnique)} — ${escapeHtml(record.details.cameraShot.framingNotes)}</p>
      <ul>${takeawaysHtml}</ul>
    </div>

    <div class="section">
      <h2>Camera Shot Breakdown</h2>
      ${shotBarsHtml}
      <p style="margin-top:12px;">${escapeHtml(record.details.cameraShot.explanation)}</p>
    </div>

    <div class="section">
      <h2>Dominant Colour Palette & Grading</h2>
      <div class="palette-grid">${paletteHtml}</div>
      <p><strong>Parameters:</strong> Brightness ${escapeHtml(record.brightnessLevel)} · Saturation ${escapeHtml(record.saturationLevel)} · Contrast ${escapeHtml(record.contrastLevel)} · Temperature ${escapeHtml(record.colorTemperature)}</p>
      <p>${escapeHtml(record.details.colourAnalysis.explanation)}</p>
      <div class="note">${escapeHtml(record.details.colourAnalysis.limitationNote)}</div>
    </div>

    <div class="section">
      <h2>Lighting & Tonal Distribution</h2>
      <p><strong>Style:</strong> ${escapeHtml(record.lightingStyle)} · <strong>${pixel ? 'Brightness Balance' : 'Key Direction'}:</strong> ${escapeHtml(record.details.lighting.keyDirection)} · <strong>Shadows / Midtones / Highlights:</strong> ${record.details.lighting.shadowRatio}% / ${record.details.lighting.midtoneRatio}% / ${record.details.lighting.highlightRatio}%</p>
      <p>${escapeHtml(record.details.lighting.explanation)}</p>
      <div class="note">${escapeHtml(record.details.lighting.limitationNote)}</div>
    </div>

    <div class="section">
      <h2>Visual Expression Assessment</h2>
      <p>${escapeHtml(record.details.emotion.explanation)}</p>
      <div class="note">${escapeHtml(record.details.emotion.limitationNote)}</div>
    </div>

    <footer>Visual Cinematography Analysis — Understand the Art Behind Every Frame</footer>
  </div>
</body>
</html>`;
}
