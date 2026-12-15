import React, { useState } from 'react';
import { Film } from 'lucide-react';

export type CompositionOverlay = 'none' | 'thirds' | 'golden' | 'crosshair';

interface CinemaImageProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  overlay?: CompositionOverlay;
  style?: React.CSSProperties;
}

export function CinemaImage({
  src,
  alt,
  className = '',
  imgClassName = 'w-full h-full object-cover',
  overlay = 'none',
  style,
}: CinemaImageProps) {
  const [failedSource, setFailedSource] = useState<string>();
  const visible = Boolean(src && failedSource !== src);

  return (
    <div className={`relative overflow-hidden bg-[#07080B] ${className}`} style={style}>
      {visible ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailedSource(src)}
          className={imgClassName}
        />
      ) : (
        <div className="w-full h-full min-h-[180px] flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#141720] to-[#0B0D12] text-[#94A3B8] p-6 text-center">
          <Film className="w-7 h-7 text-[#E5A93C]/70" />
          <span className="text-xs font-medium text-[#CBD5E1] max-w-[220px] truncate">
            {alt}
          </span>
        </div>
      )}

      {overlay === 'thirds' && visible && (
        <svg
          className="pointer-events-none absolute inset-0 w-full h-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <line x1="33.33" y1="0" x2="33.33" y2="100" stroke="rgba(229,169,60,0.65)" strokeWidth="0.35" />
          <line x1="66.66" y1="0" x2="66.66" y2="100" stroke="rgba(229,169,60,0.65)" strokeWidth="0.35" />
          <line x1="0" y1="33.33" x2="100" y2="33.33" stroke="rgba(229,169,60,0.65)" strokeWidth="0.35" />
          <line x1="0" y1="66.66" x2="100" y2="66.66" stroke="rgba(229,169,60,0.65)" strokeWidth="0.35" />
          <circle cx="33.33" cy="33.33" r="0.9" fill="#E5A93C" />
          <circle cx="66.66" cy="33.33" r="0.9" fill="#E5A93C" />
          <circle cx="33.33" cy="66.66" r="0.9" fill="#E5A93C" />
          <circle cx="66.66" cy="66.66" r="0.9" fill="#E5A93C" />
        </svg>
      )}

      {overlay === 'golden' && visible && (
        <svg
          className="pointer-events-none absolute inset-0 w-full h-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <line x1="38.2" y1="0" x2="38.2" y2="100" stroke="rgba(229,169,60,0.65)" strokeWidth="0.35" />
          <line x1="61.8" y1="0" x2="61.8" y2="100" stroke="rgba(229,169,60,0.65)" strokeWidth="0.35" />
          <line x1="0" y1="38.2" x2="100" y2="38.2" stroke="rgba(229,169,60,0.65)" strokeWidth="0.35" />
          <line x1="0" y1="61.8" x2="100" y2="61.8" stroke="rgba(229,169,60,0.65)" strokeWidth="0.35" />
        </svg>
      )}

      {overlay === 'crosshair' && visible && (
        <svg
          className="pointer-events-none absolute inset-0 w-full h-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <line x1="50" y1="0" x2="50" y2="100" stroke="rgba(243,244,246,0.55)" strokeWidth="0.3" strokeDasharray="1.5 1.5" />
          <line x1="0" y1="50" x2="100" y2="50" stroke="rgba(243,244,246,0.55)" strokeWidth="0.3" strokeDasharray="1.5 1.5" />
          <rect x="10" y="10" width="80" height="80" fill="none" stroke="rgba(229,169,60,0.45)" strokeWidth="0.3" />
        </svg>
      )}
    </div>
  );
}
