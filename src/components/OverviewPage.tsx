import React, { useState } from 'react';
import { ArrowRight, Upload, Clock } from 'lucide-react';
import { CURATED_FRAMES, CuratedFrame } from '../data/curatedFrames';
import { CinemaImage } from './CinemaImage';
import { useAuth } from '../context/AuthContext';
import type { HistorySummaryItem } from '../types/cinematography';
import type { AppPage } from './Navbar';

interface OverviewPageProps {
  recentHistory: HistorySummaryItem[];
  onNavigate: (page: AppPage) => void;
  onAnalyzeSample: (frame: CuratedFrame) => void;
  onOpenSavedResult: (id: number) => void;
  onOpenAuth: () => void;
}

export function OverviewPage({
  recentHistory,
  onNavigate,
  onAnalyzeSample,
  onOpenSavedResult,
  onOpenAuth,
}: OverviewPageProps) {
  const { firebaseUser, profile } = useAuth();
  const [selectedShowcase, setSelectedShowcase] = useState<CuratedFrame>(
    CURATED_FRAMES[0]
  );

  return (
    <div className="space-y-20 pb-20">
      {/* Split-Screen Hero */}
      <section className="pt-10 lg:pt-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center space-y-6">
            <p className="text-sm font-medium text-[#E5A93C] tracking-wide">
              Visual Cinematography Analysis
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#F3F4F6] leading-[1.1]">
              Understand the art behind every frame.
            </h1>
            <p className="text-base text-[#94A3B8] leading-relaxed max-w-[52ch]">
              Upload a movie screenshot to measure its dominant colours, lighting
              and contrast. Explore framing with composition guides and keep a report in your browser.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('analyze')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#E5A93C] text-[#0A0B0E] text-sm font-semibold hover:bg-[#EEB955] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Analyse a Frame
              </button>
              <button
                type="button"
                onClick={() => onNavigate('learn')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-[#2B303E] text-[#F3F4F6] text-sm font-medium hover:bg-[#141720] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Learn Techniques
                <ArrowRight className="w-4 h-4 text-[#94A3B8]" />
              </button>
            </div>
            {!firebaseUser && (
              <p className="text-xs text-[#64748B]">
                Save reports in this browser or{' '}
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="text-[#CBD5E1] underline underline-offset-4 hover:text-[#E5A93C] cursor-pointer"
                >
                  sign in with Google
                </button>{' '}
                to use an account archive when available.
              </p>
            )}
          </div>

          <div className="lg:col-span-7 flex flex-col">
            <div className="relative flex-1 min-h-[340px] lg:min-h-[430px] rounded-xl overflow-hidden border border-[#232732]">
              <CinemaImage
                src={CURATED_FRAMES[0].imageUrl}
                alt="Anamorphic wide shot cinema frame on rain-slicked midnight street"
                className="w-full h-full"
                imgClassName="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#07080B]/95 via-[#07080B]/60 to-transparent p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-mono text-[#CBD5E1] tabular-nums">
                      midnight_rain_wide.jpg · 16:9 · Teal &amp; Orange · Low-Key
                    </p>
                    <p className="text-sm text-[#F3F4F6] mt-1 font-medium">
                      Long Shot framing with complementary tungsten highlights emphasizes urban solitude.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onAnalyzeSample(CURATED_FRAMES[0])}
                    className="px-3.5 py-2 rounded-lg bg-[#12141A]/90 border border-[#323848] text-xs font-medium text-[#F3F4F6] hover:border-[#E5A93C] hover:text-[#E5A93C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Inspect Live
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Analysis Pillars Strip */}
        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-b border-[#232732] divide-y sm:divide-y-0 sm:divide-x divide-[#232732]">
          <div className="py-6 sm:pr-6">
            <p className="text-xs font-mono text-[#94A3B8]">01 · Framing</p>
            <h2 className="text-base font-semibold text-[#F3F4F6] mt-1.5">
              Camera Framing
            </h2>
            <p className="text-sm text-[#94A3B8] mt-1.5 leading-relaxed">
              Compare the frame with centre and thirds guides, and label the shot size for your report.
            </p>
          </div>
          <div className="py-6 sm:px-6">
            <p className="text-xs font-mono text-[#94A3B8]">02 · Chromatics</p>
            <h2 className="text-base font-semibold text-[#F3F4F6] mt-1.5">
              Colour Grading &amp; Palette
            </h2>
            <p className="text-sm text-[#94A3B8] mt-1.5 leading-relaxed">
              Measures dominant colours, RGB histograms, saturation, contrast, and apparent grading style.
            </p>
          </div>
          <div className="py-6 sm:px-6">
            <p className="text-xs font-mono text-[#94A3B8]">03 · Illumination</p>
            <h2 className="text-base font-semibold text-[#F3F4F6] mt-1.5">
              Lighting Analysis
            </h2>
            <p className="text-sm text-[#94A3B8] mt-1.5 leading-relaxed">
              Measures shadows, midtones and highlights to estimate high-key, low-key or balanced lighting.
            </p>
          </div>
          <div className="py-6 sm:pl-6">
            <p className="text-xs font-mono text-[#94A3B8]">04 · Reports</p>
            <h2 className="text-base font-semibold text-[#F3F4F6] mt-1.5">
              Analysis Archive
            </h2>
            <p className="text-sm text-[#94A3B8] mt-1.5 leading-relaxed">
              Reopen a saved frame in History or export its measurements as HTML and JSON.
            </p>
          </div>
        </div>
      </section>

      {/* Signed-In Personal Dashboard Strip */}
      {firebaseUser && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-mono text-[#E5A93C]">Studio Dashboard</p>
              <h2 className="text-2xl font-semibold text-[#F3F4F6] mt-1">
                Welcome back, {profile?.name ?? firebaseUser.displayName ?? 'Filmmaker'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-sm text-[#CBD5E1] hover:text-[#E5A93C] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              View full archive
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl bg-[#12141A] border border-[#232732] p-5">
              <p className="text-xs text-[#94A3B8]">Frames Analysed</p>
              <p className="text-2xl font-mono font-semibold text-[#F3F4F6] tabular-nums mt-2">
                {profile?.stats.totalAnalyses ?? recentHistory.length}
              </p>
            </div>
            <div className="rounded-xl bg-[#12141A] border border-[#232732] p-5">
              <p className="text-xs text-[#94A3B8]">Most Frequent Shot</p>
              <p className="text-lg font-semibold text-[#F3F4F6] mt-2 truncate">
                {profile?.stats.favoriteShot ?? 'No data yet'}
              </p>
            </div>
            <div className="rounded-xl bg-[#12141A] border border-[#232732] p-5">
              <p className="text-xs text-[#94A3B8]">Primary Lighting</p>
              <p className="text-lg font-semibold text-[#F3F4F6] mt-2 truncate">
                {profile?.stats.favoriteLighting ?? 'No data yet'}
              </p>
            </div>
            <div className="rounded-xl bg-[#12141A] border border-[#232732] p-5">
              <p className="text-xs text-[#94A3B8]">Avg. Analysis Speed</p>
              <p className="text-2xl font-mono font-semibold text-[#F3F4F6] tabular-nums mt-2">
                {profile?.stats.avgProcessingMs
                  ? `${(profile.stats.avgProcessingMs / 1000).toFixed(1)}s`
                  : '—'}
              </p>
            </div>
          </div>

          {recentHistory.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {recentHistory.slice(0, 3).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenSavedResult(item.id)}
                  className="group text-left rounded-xl bg-[#12141A] border border-[#232732] hover:border-[#3A4154] overflow-hidden transition-colors cursor-pointer"
                >
                  <div className="aspect-video w-full overflow-hidden">
                    <CinemaImage
                      src={item.thumbnailData}
                      alt={item.fileName}
                      className="w-full h-full"
                      imgClassName="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                    />
                  </div>
                  <div className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#F3F4F6] truncate">
                        {item.fileName}
                      </p>
                      <span className="text-xs font-mono text-[#94A3B8] tabular-nums shrink-0">
                        {item.aspectRatio}
                      </span>
                    </div>
                    <p className="text-xs text-[#94A3B8] truncate">
                      {item.cameraShot} · {item.colourStyle} · {item.lightingStyle}
                    </p>
                    <div className="flex items-center justify-between pt-1">
                      <div className="flex items-center gap-1">
                        {item.palette.slice(0, 5).map((swatch, idx) => (
                          <span
                            key={`${item.id}-${idx}`}
                            className="w-4 h-4 rounded-sm border border-white/10"
                            style={{ backgroundColor: swatch.hexCode }}
                            title={`${swatch.colorName} (${swatch.hexCode})`}
                          />
                        ))}
                      </div>
                      <span className="text-xs text-[#64748B] inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(item.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#2B303E] bg-[#12141A]/60 p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-[#F3F4F6]">
                  Your personal frame archive is ready
                </h3>
                <p className="text-sm text-[#94A3B8] mt-1">
                  Upload your first movie still or test a reference frame below to save a report to your account.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('analyze')}
                className="px-4 py-2.5 rounded-lg bg-[#E5A93C] text-[#0A0B0E] text-sm font-semibold hover:bg-[#EEB955] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Upload First Frame
              </button>
            </div>
          )}
        </section>
      )}

      {/* Interactive Reference Frame Showcase */}
      <section className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#F3F4F6]">
              Explore cinematic techniques across reference stills
            </h2>
            <p className="text-sm text-[#94A3B8] mt-2 max-w-2xl">
              Preview a curated still or run the same pixel analysis used for your own uploads.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#12141A] border border-[#232732]">
            {CURATED_FRAMES.slice(0, 4).map((frame) => {
              const active = selectedShowcase.id === frame.id;
              return (
                <button
                  key={frame.id}
                  type="button"
                  onClick={() => setSelectedShowcase(frame)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#232732] text-[#F3F4F6]'
                      : 'text-[#94A3B8] hover:text-[#F3F4F6]'
                  }`}
                >
                  {frame.title}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch rounded-xl bg-[#12141A] border border-[#232732] p-6">
          <div className="lg:col-span-7">
            <CinemaImage
              src={selectedShowcase.imageUrl}
              alt={selectedShowcase.title}
              className="aspect-video w-full rounded-lg border border-[#232732]"
            />
          </div>
          <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div>
                <p className="text-xs font-mono text-[#E5A93C]">
                  {selectedShowcase.fileName} · {selectedShowcase.mood}
                </p>
                <h3 className="text-xl font-semibold text-[#F3F4F6] mt-1">
                  {selectedShowcase.title}
                </h3>
                <p className="text-sm text-[#94A3B8] mt-2 leading-relaxed">
                  {selectedShowcase.caption}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-x-6 gap-y-4 pt-3 border-t border-[#232732]">
                <div>
                  <p className="text-xs text-[#64748B]">Camera Shot</p>
                  <p className="text-sm font-semibold text-[#F3F4F6] mt-0.5">
                    {selectedShowcase.shotHint}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Colour Style</p>
                  <p className="text-sm font-semibold text-[#F3F4F6] mt-0.5">
                    {selectedShowcase.colourHint}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Lighting</p>
                  <p className="text-sm font-semibold text-[#F3F4F6] mt-0.5">
                    {selectedShowcase.lightingHint}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Expression</p>
                  <p className="text-sm font-semibold text-[#F3F4F6] mt-0.5">
                    {selectedShowcase.expressionHint}
                  </p>
                </div>
              </div>

              <div className="pt-2">
                <p className="text-xs text-[#64748B] mb-2">Reference Palette</p>
                <div className="flex h-7 rounded-md overflow-hidden border border-[#232732]">
                  {selectedShowcase.samplePalette.map((hex) => (
                    <div
                      key={hex}
                      className="flex-1"
                      style={{ backgroundColor: hex }}
                      title={hex}
                    />
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onAnalyzeSample(selectedShowcase)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#E5A93C] text-[#0A0B0E] text-sm font-semibold hover:bg-[#EEB955] transition-colors cursor-pointer"
            >
              Run Live Analysis on This Frame
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
