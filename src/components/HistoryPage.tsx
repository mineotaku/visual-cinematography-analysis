import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Download,
  ExternalLink,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { CinemaImage } from './CinemaImage';
import type { HistorySummaryItem } from '../types/cinematography';

interface HistoryPageProps {
  items: HistorySummaryItem[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onOpenResult: (id: number) => void;
  onDeleteResult: (id: number) => Promise<void>;
  onDownloadResult: (id: number) => Promise<void>;
  onNavigateAnalyze: () => void;
}

type FilterKey = 'all' | 'wide' | 'closeup' | 'lowkey' | 'highkey';

export function HistoryPage({
  items,
  loading,
  error,
  onRetry,
  onOpenResult,
  onDeleteResult,
  onDownloadResult,
  onNavigateAnalyze,
}: HistoryPageProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterKey>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (filter === 'wide') {
        const s = item.cameraShot.toLowerCase();
        if (!s.includes('wide') && !s.includes('long')) return false;
      } else if (filter === 'closeup') {
        if (!item.cameraShot.toLowerCase().includes('close-up')) return false;
      } else if (filter === 'lowkey') {
        if (!item.lightingStyle.toLowerCase().includes('low-key')) return false;
      } else if (filter === 'highkey') {
        if (!item.lightingStyle.toLowerCase().includes('high-key')) return false;
      }

      if (!q) return true;
      return (
        item.fileName.toLowerCase().includes(q) ||
        item.cameraShot.toLowerCase().includes(q) ||
        item.colourStyle.toLowerCase().includes(q) ||
        item.lightingStyle.toLowerCase().includes(q) ||
        item.visualMood.toLowerCase().includes(q)
      );
    });
  }, [items, query, filter]);

  const handleConfirmDelete = async (id: number) => {
    setDeletingId(id);
    setActionError(null);
    try {
      await onDeleteResult(id);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not delete the report.');
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  const handleQuickDownload = async (item: HistorySummaryItem) => {
    setDownloadingId(item.id);
    setActionError(null);
    try {
      await onDownloadResult(item.id);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not download the report.');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="py-10 space-y-8 max-w-[1200px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#232732] pb-6">
        <div>
          <p className="text-xs font-mono text-[#E5A93C]">Personal Archive</p>
          <h1 className="text-3xl font-semibold text-[#F3F4F6] mt-1">
            Analysis History
          </h1>
          <p className="text-sm text-[#94A3B8] mt-1">
            <span className="font-mono tabular-nums text-[#CBD5E1]">
              {items.length}
            </span>{' '}
            saved frame {items.length === 1 ? 'report' : 'reports'}.
          </p>
        </div>
        <button
          type="button"
          onClick={onNavigateAnalyze}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#E5A93C] text-[#0A0B0E] text-sm font-semibold hover:bg-[#EEB955] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Upload className="w-4 h-4" />
          Analyse New Frame
        </button>
      </div>

      {/* Search & Filter Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by filename, shot type, colour, lighting..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#12141A] border border-[#232732] text-sm text-[#F3F4F6] placeholder:text-[#64748B] focus:border-[#E5A93C]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#12141A] border border-[#232732]">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'wide', label: 'Wide / Long' },
              { id: 'closeup', label: 'Close-Up' },
              { id: 'lowkey', label: 'Low-Key' },
              { id: 'highkey', label: 'High-Key' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#232732] text-[#F3F4F6]'
                  : 'text-[#94A3B8] hover:text-[#F3F4F6]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#7F1D1D] bg-[#241114] px-5 py-4 flex items-center justify-between gap-4 text-sm text-[#FECACA]"
        >
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-[#F87171] shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="text-xs font-semibold text-[#FEE2E2] underline underline-offset-4 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {actionError && (
        <p role="alert" className="rounded-lg border border-[#7F1D1D] bg-[#241114] px-4 py-3 text-sm text-[#FECACA]">
          {actionError}
        </p>
      )}

      {loading && items.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="rounded-xl bg-[#12141A] border border-[#232732] overflow-hidden animate-pulse"
            >
              <div className="aspect-video bg-[#1A1D26]" />
              <div className="p-5 space-y-3">
                <div className="h-4 w-2/3 rounded bg-[#1E222D]" />
                <div className="h-3 w-4/5 rounded bg-[#1A1D26]" />
                <div className="h-5 w-full rounded bg-[#1A1D26]" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#2B303E] bg-[#12141A]/70 p-12 text-center space-y-4">
          <h2 className="text-lg font-semibold text-[#F3F4F6]">
            {items.length === 0
              ? 'No saved frame analyses yet'
              : 'No matching analyses found'}
          </h2>
          <p className="text-sm text-[#94A3B8] max-w-md mx-auto">
            {items.length === 0
              ? 'Upload your first cinematic screenshot to inspect camera framing, colour grading, and lighting contrast.'
              : 'Try adjusting your search keywords or switching back to the All filter.'}
          </p>
          {items.length === 0 ? (
            <button
              type="button"
              onClick={onNavigateAnalyze}
              className="px-5 py-2.5 rounded-lg bg-[#E5A93C] text-[#0A0B0E] text-sm font-semibold hover:bg-[#EEB955] transition-colors cursor-pointer"
            >
              Analyse First Frame
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFilter('all');
              }}
              className="px-4 py-2 rounded-lg border border-[#2B303E] text-xs font-medium text-[#CBD5E1] hover:bg-[#1A1E28] cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item) => (
            <article
              key={item.id}
              className="rounded-xl bg-[#12141A] border border-[#232732] hover:border-[#3A4154] overflow-hidden flex flex-col transition-colors"
            >
              <button
                type="button"
                onClick={() => onOpenResult(item.id)}
                className="aspect-video w-full overflow-hidden block text-left cursor-pointer group"
              >
                <CinemaImage
                  src={item.thumbnailData}
                  alt={item.fileName}
                  className="w-full h-full"
                  imgClassName="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                />
              </button>

              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenResult(item.id)}
                      className="text-sm font-semibold text-[#F3F4F6] hover:text-[#E5A93C] text-left truncate transition-colors cursor-pointer"
                    >
                      {item.fileName}
                    </button>
                    <span className="text-xs text-[#94A3B8] shrink-0">
                      {item.id < 0 ? 'This browser' : 'Account'} · {item.aspectRatio}
                    </span>
                  </div>

                  <p className="text-xs text-[#CBD5E1]">
                    {item.cameraShot} · {item.colourStyle}
                  </p>
                  <p className="text-xs text-[#94A3B8]">
                    {item.lightingStyle} ·{' '}
                    {item.emotionPrediction ?? item.emotionStatus}
                  </p>

                  {item.palette.length > 0 && (
                    <div className="flex h-3 rounded overflow-hidden border border-[#232732] pt-0">
                      {item.palette.slice(0, 5).map((p, i) => (
                        <div
                          key={`${item.id}-swatch-${i}`}
                          style={{
                            backgroundColor: p.hexCode,
                            width: `${p.percentage}%`,
                          }}
                          title={`${p.colorName} (${p.hexCode})`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[#232732] flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-[#64748B] tabular-nums">
                    {new Date(item.createdAt).toLocaleDateString()} ·{' '}
                    {item.width}×{item.height}
                  </span>

                  {confirmDeleteId === item.id ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={deletingId === item.id}
                        onClick={() => handleConfirmDelete(item.id)}
                        className="text-xs font-semibold text-[#F87171] hover:underline cursor-pointer"
                      >
                        {deletingId === item.id ? 'Deleting...' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-xs text-[#94A3B8] hover:text-[#F3F4F6] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onOpenResult(item.id)}
                        aria-label={`Open report for ${item.fileName}`}
                        className="p-2 rounded-md text-[#94A3B8] hover:text-[#F3F4F6] hover:bg-[#1B1F2A] transition-colors cursor-pointer"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={downloadingId === item.id}
                        onClick={() => handleQuickDownload(item)}
                        aria-label={`Download report for ${item.fileName}`}
                        className="p-2 rounded-md text-[#94A3B8] hover:text-[#E5A93C] hover:bg-[#1B1F2A] transition-colors cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        aria-label={`Delete report for ${item.fileName}`}
                        className="p-2 rounded-md text-[#94A3B8] hover:text-[#F87171] hover:bg-[#1B1F2A] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
