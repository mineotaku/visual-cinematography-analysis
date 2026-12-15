import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { CURATED_FRAMES, CuratedFrame } from '../data/curatedFrames';
import {
  fetchSampleImageAsFile,
  getImageMimeType,
  processImageForAnalysis,
  type ProcessedImagePayload,
} from '../lib/imageProcessor';
import { analyzeFrameApi } from '../lib/api';
import { analyzeCinematicFrame } from '../lib/frameAnalysis';
import { useAuth } from '../context/AuthContext';
import { CinemaImage } from './CinemaImage';
import { CAMERA_SHOTS, type AnalysisRecord, type CameraShotCategory } from '../types/cinematography';

interface AnalyzePageProps {
  pendingSample: CuratedFrame | null;
  onClearPendingSample: () => void;
  onAnalysisComplete: (record: AnalysisRecord) => Promise<void>;
}

export function AnalyzePage({
  pendingSample,
  onClearPendingSample,
  onAnalysisComplete,
}: AnalyzePageProps) {
  const { profile, getIdToken } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [dragActive, setDragActive] = useState(false);
  const [processed, setProcessed] = useState<ProcessedImagePayload | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [shot, setShot] = useState<CameraShotCategory>();
  const [error, setError] = useState<string | null>(null);

  const handleFile = useCallback(async (file: File) => {
    setError(null);
    setShot(undefined);
    setPreparing(true);
    try {
      const payload = await processImageForAnalysis(file);
      setProcessed(payload);
    } catch (err: any) {
      setProcessed(null);
      setError(
        err?.message || 'Could not process the selected image. Please try another file.'
      );
    } finally {
      setPreparing(false);
    }
  }, []);

  const runAnalysis = useCallback(
    async (payload: ProcessedImagePayload, selectedShot?: CameraShotCategory) => {
      setError(null);
      setAnalyzing(true);

      try {
        const { file, thumbnailData, pixelMetrics } = payload;
        const localResult = analyzeCinematicFrame({
          fileName: file.name,
          mimeType: getImageMimeType(file),
          fileSize: file.size,
          width: pixelMetrics.width,
          height: pixelMetrics.height,
          aspectRatio: pixelMetrics.aspectRatio,
          thumbnailData,
        }, pixelMetrics, selectedShot);
        localResult.processingTimeMs += payload.processingTimeMs;

        let result = localResult;
        if (profile) {
          try {
            const token = await getIdToken();
            if (token) result = await analyzeFrameApi(payload, token, selectedShot);
          } catch (error) {
            console.warn('Account archive unavailable. Saving the analysis in this browser.', error);
          }
        }

        await onAnalysisComplete(result);
      } catch (err: any) {
        setError(
          err?.message ||
            'Analysis failed. Please verify the image and try again.'
        );
      } finally {
        setAnalyzing(false);
      }
    },
    [getIdToken, onAnalysisComplete, profile]
  );

  const handleSampleSelect = useCallback(
    async (frame: CuratedFrame, autoRun = false) => {
      setError(null);
      setPreparing(true);
      try {
        const file = await fetchSampleImageAsFile(frame.imageUrl, frame.fileName);
        const payload = await processImageForAnalysis(file);
        setProcessed(payload);
        setShot(frame.shotHint);
        setPreparing(false);
        if (autoRun) {
          await runAnalysis(payload, frame.shotHint);
        }
      } catch (err: any) {
        setPreparing(false);
        setError(err?.message || 'Could not load reference still.');
      }
    },
    [runAnalysis]
  );

  useEffect(() => {
    if (pendingSample) {
      const sample = pendingSample;
      onClearPendingSample();
      handleSampleSelect(sample, true);
    }
  }, [pendingSample, onClearPendingSample, handleSampleSelect]);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file && !preparing) {
      handleFile(file);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="py-10 space-y-12 max-w-[1120px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#232732] pb-6">
        <div>
          <p className="text-xs font-mono text-[#E5A93C]">Frame Analysis Studio</p>
          <h1 className="text-3xl font-semibold text-[#F3F4F6] mt-1">
            Upload a cinematic frame
          </h1>
          <p className="text-sm text-[#94A3B8] mt-1.5">
            Analyse JPG, JPEG, PNG, or WebP frames up to 10 MB. Colour and lighting are measured in your browser.
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#7F1D1D] bg-[#241114] px-5 py-4 flex items-start gap-3 text-sm text-[#FECACA]"
        >
          <AlertCircle className="w-5 h-5 text-[#F87171] shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-[#FEE2E2]">Could not complete frame analysis</p>
            <p className="mt-0.5 text-[#FCA5A5]">{error}</p>
          </div>
        </div>
      )}

      {/* Upload Dropzone OR Selected Frame Monitor */}
      {!processed ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={onDrop}
          className={`rounded-xl border-2 border-dashed p-12 text-center transition-colors ${
            dragActive
              ? 'border-[#E5A93C] bg-[#171A22]'
              : 'border-[#2B303E] bg-[#12141A] hover:border-[#3E465B]'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
              e.target.value = '';
            }}
          />

          <div className="max-w-md mx-auto space-y-5">
            <div className="w-14 h-14 mx-auto rounded-xl bg-[#1A1E28] border border-[#2B303E] flex items-center justify-center">
              {preparing ? (
                <Loader2 className="w-6 h-6 text-[#E5A93C] animate-spin" />
              ) : (
                <Upload className="w-6 h-6 text-[#E5A93C]" />
              )}
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[#F3F4F6]">
                {preparing
                  ? 'Extracting pixel telemetry and dominant colours...'
                  : 'Drop your movie screenshot here'}
              </h2>
              <p className="text-sm text-[#94A3B8] mt-1.5">
                JPG, JPEG, PNG, or WebP · Maximum 10 MB
              </p>
            </div>
            <div>
              <button
                type="button"
                disabled={preparing}
                onClick={() => fileInputRef.current?.click()}
                className="px-5 py-2.5 rounded-lg bg-[#E5A93C] text-[#0A0B0E] text-sm font-semibold hover:bg-[#EEB955] disabled:opacity-50 transition-colors cursor-pointer"
              >
                Choose Image File
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Frame Preview Monitor */}
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-xl overflow-hidden border border-[#232732] bg-[#07080B]">
              <CinemaImage
                src={processed.thumbnailData}
                alt={processed.file.name}
                className="w-full max-h-[460px] flex items-center justify-center"
                imgClassName="w-full max-h-[460px] object-contain"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-[#94A3B8] tabular-nums px-1">
              <span className="truncate max-w-[320px] text-[#CBD5E1]">
                {processed.file.name}
              </span>
              <span>
                {processed.pixelMetrics.width} × {processed.pixelMetrics.height} · Aspect{' '}
                {processed.pixelMetrics.aspectRatio} ·{' '}
                {formatFileSize(processed.file.size)}
              </span>
            </div>
          </div>

          {/* Pre-Analysis Pixel Telemetry & Trigger Panel */}
          <div className="lg:col-span-5 rounded-xl bg-[#12141A] border border-[#232732] p-6 space-y-6">
            <div>
              <p className="text-xs font-mono text-[#E5A93C]">
                Pre-Analysis Pixel Telemetry
              </p>
              <h2 className="text-xl font-semibold text-[#F3F4F6] mt-1">
                Ready to analyse
              </h2>
              <p className="text-sm text-[#94A3B8] mt-1">
                Review the measured values and choose a shot size if you know it.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-b border-[#232732] py-4">
              <div>
                <p className="text-xs text-[#64748B]">Brightness</p>
                <p className="text-sm font-semibold text-[#F3F4F6] mt-0.5">
                  {processed.pixelMetrics.brightnessLevel}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#64748B]">Saturation</p>
                <p className="text-sm font-semibold text-[#F3F4F6] mt-0.5">
                  {processed.pixelMetrics.saturationLevel}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#64748B]">Contrast</p>
                <p className="text-sm font-semibold text-[#F3F4F6] mt-0.5">
                  {processed.pixelMetrics.contrastLevel}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs text-[#94A3B8] mb-2">
                Extracted K-Means Dominant Colours
              </p>
              <div className="flex h-8 rounded-lg overflow-hidden border border-[#232732]">
                {processed.pixelMetrics.dominantColors.map((c, idx) => (
                  <div
                    key={`${c.hexCode}-${idx}`}
                    style={{
                      backgroundColor: c.hexCode,
                      width: `${c.percentage}%`,
                    }}
                    title={`${c.hexCode} (${c.percentage}%)`}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2 text-xs font-mono text-[#94A3B8] tabular-nums">
                {processed.pixelMetrics.dominantColors.map((c, idx) => (
                  <span key={`${c.hexCode}-label-${idx}`}>
                    {c.hexCode} ({c.percentage}%)
                  </span>
                ))}
              </div>
            </div>

            <label className="block text-sm text-[#CBD5E1]">
              Camera shot <span className="text-[#94A3B8]">(optional)</span>
              <select
                value={shot ?? ''}
                disabled={analyzing || preparing}
                onChange={(event) => setShot(CAMERA_SHOTS.find((label) => label === event.target.value))}
                className="mt-2 w-full rounded-lg border border-[#2B303E] bg-[#0D0F14] px-3 py-2"
              >
                <option value="">Unclassified</option>
                {CAMERA_SHOTS.map((label) => <option key={label}>{label}</option>)}
              </select>
            </label>

            {analyzing ? (
              <div role="status" className="flex items-center gap-2.5 text-sm font-medium text-[#E5A93C]">
                <Loader2 className="w-4 h-4 animate-spin" />
                Preparing your report…
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  disabled={preparing}
                  onClick={() => runAnalysis(processed, shot)}
                  className="flex-1 inline-flex items-center justify-center px-5 py-3 rounded-lg bg-[#E5A93C] text-[#0A0B0E] text-sm font-semibold hover:bg-[#EEB955] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  Run Cinematography Analysis
                </button>
                <button
                  type="button"
                  disabled={preparing}
                  onClick={() => {
                    setProcessed(null);
                    setError(null);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-lg border border-[#2B303E] text-sm font-medium text-[#CBD5E1] hover:bg-[#1A1E28] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Replace
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Curated Sample Stills Strip */}
      <section className="space-y-4 pt-4 border-t border-[#232732]">
        <div>
          <h2 className="text-lg font-semibold text-[#F3F4F6]">
            Or test with a curated cinema still
          </h2>
          <p className="text-sm text-[#94A3B8] mt-0.5">
            Each sample showcases a distinct combination of shot scale, lighting setup, colour grading, and facial visibility.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {CURATED_FRAMES.map((frame) => (
            <button
              key={frame.id}
              type="button"
              disabled={analyzing || preparing}
              onClick={() => handleSampleSelect(frame, false)}
              className="group text-left rounded-xl bg-[#12141A] border border-[#232732] hover:border-[#E5A93C]/70 overflow-hidden transition-colors disabled:opacity-50 cursor-pointer"
            >
              <div className="aspect-video w-full overflow-hidden">
                <CinemaImage
                  src={frame.imageUrl}
                  alt={frame.title}
                  className="w-full h-full"
                  imgClassName="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                />
              </div>
              <div className="p-3 space-y-1">
                <p className="text-sm font-medium text-[#F3F4F6] truncate">
                  {frame.title}
                </p>
                <p className="text-xs text-[#94A3B8] truncate">
                  {frame.shotHint} · {frame.lightingHint.replace(' Lighting', '')}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
