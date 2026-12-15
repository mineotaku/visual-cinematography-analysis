import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  FileJson,
  Grid,
  Plus,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AnalysisRecord } from '../types/cinematography';
import { CinemaImage, CompositionOverlay } from './CinemaImage';
import { useAuth } from '../context/AuthContext';
import { downloadLocalReport, downloadSavedReportApi } from '../lib/api';

interface AnalysisResultViewProps {
  record: AnalysisRecord;
  onNewAnalysis: () => void;
  onBackToHistory: () => void;
}

export function AnalysisResultView({
  record,
  onNewAnalysis,
  onBackToHistory,
}: AnalysisResultViewProps) {
  const { getIdToken } = useAuth();
  const [overlay, setOverlay] = useState<CompositionOverlay>('none');
  const [histMode, setHistMode] = useState<'luminance' | 'rgb'>('luminance');
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<'html' | 'json' | null>(null);
  const pixel = record.details.method === 'pixel';

  const handleCopyHex = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      setTimeout(() => setCopiedHex(null), 1600);
    } catch {
      // Clipboard blocked in some iframe contexts
    }
  };

  const handleDownload = async (format: 'html' | 'json') => {
    setDownloading(format);
    try {
      if (record.id && record.id > 0) {
        const token = await getIdToken();
        if (token) {
          await downloadSavedReportApi(
            record.id,
            format,
            record.image.fileName,
            token
          );
          return;
        }
      }
      downloadLocalReport(record, format);
    } catch {
      downloadLocalReport(record, format);
    } finally {
      setDownloading(null);
    }
  };

  const formatDuration = (ms: number) => ms < 1000 ? `${Math.max(1, ms)} ms` : `${(ms / 1000).toFixed(1)} s`;

  return (
    <div className="py-8 space-y-10 max-w-[1200px] mx-auto">
      {/* Contextual Top Breadcrumb & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#232732] pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
            <button
              type="button"
              onClick={onBackToHistory}
              className="inline-flex items-center gap-1 hover:text-[#F3F4F6] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Archive
            </button>
            <span aria-hidden="true">/</span>
            <span className="font-mono text-[#CBD5E1] truncate max-w-[260px]">
              {record.image.fileName}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#F3F4F6]">
            Frame Cinematography Report
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={downloading !== null}
            onClick={() => handleDownload('html')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#E5A93C] text-[#0A0B0E] text-sm font-semibold hover:bg-[#EEB955] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {downloading === 'html' ? 'Preparing...' : 'Download Report'}
          </button>
          <button
            type="button"
            disabled={downloading !== null}
            onClick={() => handleDownload('json')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#2B303E] text-sm font-medium text-[#CBD5E1] hover:bg-[#141720] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileJson className="w-4 h-4 text-[#94A3B8]" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={onNewAnalysis}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#2B303E] text-sm font-medium text-[#CBD5E1] hover:bg-[#141720] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Frame
          </button>
        </div>
      </div>

      {(!record.saved || (record.id !== null && record.id < 0)) && (
        <p className="rounded-xl border border-[#2B303E] bg-[#12141A] px-5 py-3.5 text-sm text-[#CBD5E1]">
          {record.saved ? 'Saved to History in this browser.' : 'Browser storage is unavailable. Download your report to keep a copy.'}
        </p>
      )}

      {/* Main Cinema Viewport + Overlay Controls */}
      <section className="space-y-4">
        <div className="rounded-xl overflow-hidden border border-[#232732] bg-[#06070A]">
          <CinemaImage
            src={record.image.thumbnailData}
            alt={record.image.fileName}
            overlay={overlay}
            className="mx-auto"
            style={{ width: `min(100%, ${(record.image.width / record.image.height) * 540}px)` }}
            imgClassName="block w-full"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#94A3B8] tabular-nums">
            <span className="text-[#CBD5E1]">{record.image.fileName}</span>
            <span aria-hidden="true">·</span>
            <span>
              {record.image.width} × {record.image.height}
            </span>
            <span aria-hidden="true">·</span>
            <span>Aspect {record.image.aspectRatio}</span>
            <span aria-hidden="true">·</span>
            <span>Visual Mood: {record.visualMood}</span>
            <span aria-hidden="true">·</span>
            <span>Processed in {formatDuration(record.processingTimeMs)}</span>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#12141A] border border-[#232732]">
            <span className="px-2 text-xs text-[#64748B] inline-flex items-center gap-1">
              <Grid className="w-3.5 h-3.5" />
              Guide
            </span>
            {(
              [
                { id: 'none', label: 'Off' },
                { id: 'thirds', label: 'Thirds' },
                { id: 'golden', label: 'Golden' },
                { id: 'crosshair', label: 'Center' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setOverlay(opt.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  overlay === opt.id
                    ? 'bg-[#232732] text-[#F3F4F6]'
                    : 'text-[#94A3B8] hover:text-[#F3F4F6]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Primary 4-Module Classification Readout */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#12141A] border border-[#232732] p-5 space-y-1.5">
          <p className="text-xs text-[#94A3B8]">Camera Shot</p>
          <p className="text-xl font-semibold text-[#F3F4F6]">
            {record.cameraShot}
          </p>
          {!pixel && <p className="text-xs font-mono text-[#E5A93C] tabular-nums">
            {Math.round(record.cameraShotConfidence * 100)}% confidence
          </p>}
        </div>

        <div className="rounded-xl bg-[#12141A] border border-[#232732] p-5 space-y-1.5">
          <p className="text-xs text-[#94A3B8]">Colour Style</p>
          <p className="text-xl font-semibold text-[#F3F4F6]">
            {record.colourStyle}
          </p>
          {!pixel && <p className="text-xs font-mono text-[#E5A93C] tabular-nums">
            {Math.round(record.colourStyleConfidence * 100)}% confidence
          </p>}
        </div>

        <div className="rounded-xl bg-[#12141A] border border-[#232732] p-5 space-y-1.5">
          <p className="text-xs text-[#94A3B8]">Lighting</p>
          <p className="text-xl font-semibold text-[#F3F4F6]">
            {record.lightingStyle}
          </p>
          {!pixel && <p className="text-xs font-mono text-[#E5A93C] tabular-nums">
            {Math.round(record.lightingConfidence * 100)}% confidence
          </p>}
        </div>

        <div className="rounded-xl bg-[#12141A] border border-[#232732] p-5 space-y-1.5">
          <p className="text-xs text-[#94A3B8]">Visual Expression</p>
          <p className="text-xl font-semibold text-[#F3F4F6]">
            {record.emotionPrediction ?? (pixel ? 'Not assessed' : 'Unavailable')}
          </p>
          <p className="text-xs font-mono text-[#94A3B8] tabular-nums">
            {record.emotionPrediction && record.emotionConfidence
              ? `${Math.round(record.emotionConfidence * 100)}% · ${record.emotionStatus}`
              : record.emotionStatus}
          </p>
        </div>
      </section>

      {/* Cinematography Insight & Storytelling Synthesis */}
      <section className="rounded-xl bg-[#12141A] border border-[#232732] p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-semibold text-[#F3F4F6]">
            Cinematography Insight
          </h2>
          <p className="text-xs font-mono text-[#94A3B8]">
            Composition: {record.details.storytelling.compositionTechnique} · Mood:{' '}
            {record.visualMood}
          </p>
        </div>
        <p className="text-base text-[#E2E8F0] leading-relaxed">
          {record.summaryInsight}
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-[#232732]">
          {record.details.storytelling.takeaways.map((tip, idx) => (
            <div key={idx} className="space-y-1">
              <p className="text-xs font-mono text-[#E5A93C]">
                Takeaway 0{idx + 1}
              </p>
              <p className="text-sm text-[#CBD5E1] leading-relaxed">{tip}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Module 3 & Module 4 Split Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Camera Shot Probability Distribution */}
        <div className="lg:col-span-5 rounded-xl bg-[#12141A] border border-[#232732] p-6 space-y-5">
          <div>
            <p className="text-xs font-mono text-[#94A3B8]">Module 01 · Framing</p>
            <h3 className="text-lg font-semibold text-[#F3F4F6] mt-1">
              {pixel ? 'Framing Notes' : 'Camera Shot Distribution'}
            </h3>
          </div>

          <div className="space-y-3.5">
            {record.details.cameraShot.scores.map((s) => {
              const isTop = s.label === record.cameraShot;
              return (
                <div key={s.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={
                        isTop
                          ? 'font-semibold text-[#F3F4F6]'
                          : 'text-[#94A3B8]'
                      }
                    >
                      {s.label}
                    </span>
                    <span className="font-mono tabular-nums text-[#CBD5E1]">
                      {s.score}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#1C202B] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        isTop ? 'bg-[#E5A93C]' : 'bg-[#475569]'
                      }`}
                      style={{ width: `${Math.max(2, s.score)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-[#232732] space-y-2">
            <p className="text-sm text-[#CBD5E1] leading-relaxed">
              {record.details.cameraShot.explanation}
            </p>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              {record.details.cameraShot.framingNotes}
            </p>
          </div>
        </div>

        {/* Dominant Colour Palette + RGB/Luminance Scope */}
        <div className="lg:col-span-7 rounded-xl bg-[#12141A] border border-[#232732] p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-mono text-[#94A3B8]">
                Module 02 · Colour Grading
              </p>
              <h3 className="text-lg font-semibold text-[#F3F4F6] mt-1">
                Dominant Colours &amp; Histogram
              </h3>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0D0F14] border border-[#232732]">
              <button
                type="button"
                onClick={() => setHistMode('luminance')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  histMode === 'luminance'
                    ? 'bg-[#232732] text-[#F3F4F6]'
                    : 'text-[#94A3B8] hover:text-[#F3F4F6]'
                }`}
              >
                Luminance
              </button>
              <button
                type="button"
                onClick={() => setHistMode('rgb')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  histMode === 'rgb'
                    ? 'bg-[#232732] text-[#F3F4F6]'
                    : 'text-[#94A3B8] hover:text-[#F3F4F6]'
                }`}
              >
                RGB Channels
              </button>
            </div>
          </div>

          {/* Proportional Palette Strip */}
          <div className="space-y-3">
            <div className="flex h-10 rounded-lg overflow-hidden border border-[#232732]">
              {record.palette.map((c, idx) => (
                <div
                  key={`${c.hexCode}-${idx}`}
                  style={{
                    backgroundColor: c.hexCode,
                    width: `${c.percentage}%`,
                  }}
                  title={`${c.colorName} — ${c.hexCode} (${c.percentage}%)`}
                />
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {record.palette.map((c, idx) => (
                <button
                  key={`${c.hexCode}-btn-${idx}`}
                  type="button"
                  onClick={() => handleCopyHex(c.hexCode)}
                  className="text-left p-2.5 rounded-lg bg-[#0D0F14] border border-[#232732] hover:border-[#3E465B] transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="w-3.5 h-3.5 rounded-sm border border-white/15 shrink-0"
                      style={{ backgroundColor: c.hexCode }}
                    />
                    {copiedHex === c.hexCode ? (
                      <Check className="w-3.5 h-3.5 text-[#E5A93C]" />
                    ) : (
                      <Copy className="w-3 h-3 text-[#64748B]" />
                    )}
                  </div>
                  <p className="text-xs font-medium text-[#F3F4F6] mt-2 truncate">
                    {c.colorName}
                  </p>
                  <p className="text-[11px] font-mono text-[#94A3B8] tabular-nums mt-0.5">
                    {c.hexCode} · {c.percentage}%
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Colour Telemetry Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-b border-[#232732] py-3.5">
            <div>
              <p className="text-xs text-[#64748B]">Brightness</p>
              <p className="text-sm font-semibold text-[#F3F4F6] mt-0.5">
                {record.brightnessLevel}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#64748B]">Saturation</p>
              <p className="text-sm font-semibold text-[#F3F4F6] mt-0.5">
                {record.saturationLevel}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#64748B]">Contrast</p>
              <p className="text-sm font-semibold text-[#F3F4F6] mt-0.5">
                {record.contrastLevel}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#64748B]">Temperature</p>
              <p className="text-sm font-semibold text-[#F3F4F6] mt-0.5 truncate">
                {record.colorTemperature}
              </p>
            </div>
          </div>

          {/* Real Pixel Histogram Scope */}
          {record.details.histogram && record.details.histogram.length > 0 && (
            <div className="h-[170px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={record.details.histogram}
                  margin={{ top: 6, right: 4, left: -24, bottom: 0 }}
                >
                  <XAxis
                    dataKey="bin"
                    tick={{ fill: '#64748B', fontSize: 10 }}
                    axisLine={{ stroke: '#232732' }}
                    tickLine={false}
                    ticks={[16, 128, 240]}
                    tickFormatter={(v) =>
                      v < 64 ? 'Shadows' : v < 192 ? 'Midtones' : 'Highlights'
                    }
                  />
                  <YAxis hide domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0D0F14',
                      border: '1px solid #232732',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: '#F3F4F6',
                    }}
                    labelFormatter={(v) => `Tone level ${v}/255`}
                  />
                  {histMode === 'luminance' ? (
                    <Area
                      type="monotone"
                      dataKey="luminance"
                      name="Luminance"
                      stroke="#E5A93C"
                      fill="#E5A93C"
                      fillOpacity={0.22}
                      strokeWidth={1.75}
                      isAnimationActive={false}
                    />
                  ) : (
                    <>
                      <Area
                        type="monotone"
                        dataKey="red"
                        name="Red"
                        stroke="#EF4444"
                        fill="#EF4444"
                        fillOpacity={0.14}
                        strokeWidth={1.5}
                        isAnimationActive={false}
                      />
                      <Area
                        type="monotone"
                        dataKey="green"
                        name="Green"
                        stroke="#22C55E"
                        fill="#22C55E"
                        fillOpacity={0.14}
                        strokeWidth={1.5}
                        isAnimationActive={false}
                      />
                      <Area
                        type="monotone"
                        dataKey="blue"
                        name="Blue"
                        stroke="#3B82F6"
                        fill="#3B82F6"
                        fillOpacity={0.16}
                        strokeWidth={1.5}
                        isAnimationActive={false}
                      />
                    </>
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="space-y-2">
            <p className="text-sm text-[#CBD5E1] leading-relaxed">
              {record.details.colourAnalysis.explanation}
            </p>
            <p className="text-xs text-[#64748B] leading-relaxed">
              {record.details.colourAnalysis.limitationNote}
            </p>
          </div>
        </div>
      </section>

      {/* Module 5 & Module 6 Split Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Lighting Analysis */}
        <div className="rounded-xl bg-[#12141A] border border-[#232732] p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-mono text-[#94A3B8]">
                Module 03 · Lighting Analysis
              </p>
              <h3 className="text-lg font-semibold text-[#F3F4F6] mt-1">
                {record.lightingStyle}
              </h3>
            </div>
            <span className="text-xs font-mono text-[#CBD5E1] tabular-nums">
              {pixel ? record.details.lighting.keyDirection : `Key: ${record.details.lighting.keyDirection}`}
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs font-mono text-[#94A3B8] tabular-nums">
              <span>Shadows {record.details.lighting.shadowRatio}%</span>
              <span>Midtones {record.details.lighting.midtoneRatio}%</span>
              <span>Highlights {record.details.lighting.highlightRatio}%</span>
            </div>
            <div className="h-3 rounded-md overflow-hidden flex border border-[#232732]">
              <div
                className="bg-[#1F2430]"
                style={{ width: `${record.details.lighting.shadowRatio}%` }}
                title="Shadows"
              />
              <div
                className="bg-[#5A6478]"
                style={{ width: `${record.details.lighting.midtoneRatio}%` }}
                title="Midtones"
              />
              <div
                className="bg-[#E5A93C]"
                style={{ width: `${record.details.lighting.highlightRatio}%` }}
                title="Highlights"
              />
            </div>
            <p className="text-xs font-mono text-[#64748B] tabular-nums">
              Mean Frame Luminance: {record.details.lighting.meanLuminance} / 255
            </p>
          </div>

          <p className="text-sm text-[#CBD5E1] leading-relaxed">
            {record.details.lighting.explanation}
          </p>
          <p className="text-xs text-[#64748B] leading-relaxed pt-3 border-t border-[#232732]">
            {record.details.lighting.limitationNote}
          </p>
        </div>

        {/* Visual Emotion Detection */}
        <div className="rounded-xl bg-[#12141A] border border-[#232732] p-6 space-y-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-mono text-[#94A3B8]">
                  Module 04 · Visual Expression
                </p>
                <h3 className="text-lg font-semibold text-[#F3F4F6] mt-1">
                  {record.emotionPrediction ?? record.emotionStatus}
                </h3>
              </div>
              <span className="text-xs font-mono text-[#94A3B8] tabular-nums">
                {record.emotionPrediction && record.emotionConfidence
                  ? `${Math.round(record.emotionConfidence * 100)}% score`
                  : ''}
              </span>
            </div>

            <p className="text-sm text-[#CBD5E1] leading-relaxed">
              {record.details.emotion.explanation}
            </p>
          </div>

          <p className="text-xs text-[#64748B] leading-relaxed pt-3 border-t border-[#232732]">
            {record.details.emotion.limitationNote}
          </p>
        </div>
      </section>
    </div>
  );
}
