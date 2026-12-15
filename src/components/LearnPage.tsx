import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  CURATED_FRAMES,
  CuratedFrame,
  LEARN_SECTIONS,
} from '../data/curatedFrames';
import { CinemaImage } from './CinemaImage';

interface LearnPageProps {
  onAnalyzeSample: (frame: CuratedFrame) => void;
}

type LearnTab = keyof typeof LEARN_SECTIONS;

export function LearnPage({ onAnalyzeSample }: LearnPageProps) {
  const [activeTab, setActiveTab] = useState<LearnTab>('shots');
  const section = LEARN_SECTIONS[activeTab];

  const findFrame = (id?: string) =>
    id ? CURATED_FRAMES.find((f) => f.id === id) : undefined;

  return (
    <div className="py-10 space-y-10 max-w-[1200px] mx-auto">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#232732] pb-6">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-mono text-[#E5A93C]">
            Cinematography Reference Guide
          </p>
          <h1 className="text-3xl font-semibold text-[#F3F4F6]">
            Learn visual filmmaking techniques
          </h1>
          <p className="text-sm text-[#94A3B8] leading-relaxed">
            Explore how directors and cinematographers combine camera scale, colour grading, lighting ratios, and facial performance to shape emotion.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#12141A] border border-[#232732]">
          {(
            [
              { id: 'shots', label: 'Camera Shots' },
              { id: 'colour', label: 'Colour Grading' },
              { id: 'lighting', label: 'Lighting' },
              { id: 'expression', label: 'Expression & Framing' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#232732] text-[#F3F4F6]'
                  : 'text-[#94A3B8] hover:text-[#F3F4F6]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <h2 className="text-2xl font-semibold text-[#F3F4F6]">{section.title}</h2>
        <p className="text-sm text-[#94A3B8] max-w-2xl">{section.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {section.items.map((item) => {
          const sampleFrame = findFrame(item.sampleFrameId);
          return (
            <article
              key={item.name}
              className="rounded-xl bg-[#12141A] border border-[#232732] overflow-hidden flex flex-col justify-between"
            >
              <div>
                {sampleFrame && (
                  <div className="aspect-video w-full overflow-hidden border-b border-[#232732]">
                    <CinemaImage
                      src={sampleFrame.imageUrl}
                      alt={`${item.name} reference frame`}
                      className="w-full h-full"
                    />
                  </div>
                )}

                <div className="p-6 space-y-4">
                  <div>
                    {item.code && (
                      <p className="text-xs font-mono text-[#E5A93C] mb-1">
                        {item.code}
                      </p>
                    )}
                    <h3 className="text-lg font-semibold text-[#F3F4F6]">
                      {item.name}
                    </h3>
                    <p className="text-sm text-[#CBD5E1] mt-1.5 leading-relaxed">
                      {item.summary}
                    </p>
                  </div>

                  {item.swatches && (
                    <div className="flex h-6 rounded-md overflow-hidden border border-[#232732]">
                      {item.swatches.map((hex) => (
                        <div
                          key={hex}
                          className="flex-1"
                          style={{ backgroundColor: hex }}
                          title={hex}
                        />
                      ))}
                    </div>
                  )}

                  <div className="pt-3 border-t border-[#232732] space-y-1.5">
                    <p className="text-xs font-medium text-[#94A3B8]">
                      Storytelling Effect
                    </p>
                    <p className="text-sm text-[#94A3B8] leading-relaxed">
                      {item.storytellingRole}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#232732] space-y-1.5">
                    <p className="text-xs font-medium text-[#94A3B8]">
                      Visual Cues to Look For
                    </p>
                    <ul className="space-y-1 text-xs text-[#CBD5E1]">
                      {item.visualCues.map((cue) => (
                        <li key={cue} className="leading-relaxed">
                          · {cue}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {sampleFrame && (
                <div className="px-6 py-4 border-t border-[#232732] bg-[#0F1117] flex items-center justify-between gap-4">
                  <span className="text-xs font-mono text-[#94A3B8] truncate">
                    Reference: {sampleFrame.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => onAnalyzeSample(sampleFrame)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5A93C] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Analyse This Frame
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
