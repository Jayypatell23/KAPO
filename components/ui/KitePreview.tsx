"use client";

import type { KiteColors, KiteDesignId, KitePatternId } from "@/types/game";

interface KitePreviewProps {
  designId: KiteDesignId;
  colors: KiteColors;
  pattern: KitePatternId;
  className?: string;
}

/**
 * Lightweight SVG kite preview used in Profile, Lobby, Landing Showcase, and Room setup
 * so we never spin up extra WebGL contexts.
 */
export function KitePreview({
  designId,
  colors,
  pattern,
  className = "w-24 h-28",
}: KitePreviewProps) {
  const isButterfly = designId === "butterfly";
  const isFighter = designId === "fighter";
  const leftX = isButterfly ? 10 : isFighter ? 20 : 16;
  const rightX = isButterfly ? 110 : isFighter ? 100 : 104;

  const idSuffix = `${designId}-${pattern}-${colors.primary.slice(1)}`;

  return (
    <svg viewBox="0 0 120 140" className={className} aria-label={`${designId} kite preview`}>
      <defs>
        <clipPath id={`clip-${idSuffix}`}>
          <polygon points={`60,10 ${rightX},54 60,104 ${leftX},54`} />
        </clipPath>
      </defs>

      {/* Main sail */}
      <polygon
        points={`60,10 ${rightX},54 60,104 ${leftX},54`}
        fill={colors.primary}
        stroke="#0B1D3A"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />

      {/* Pattern overlays clipped to diamond */}
      <g clipPath={`url(#clip-${idSuffix})`}>
        {pattern === "diamond" && (
          <>
            <polygon
              points="60,26 86,54 60,82 34,54"
              fill={colors.secondary}
              stroke={colors.accent}
              strokeWidth="4"
            />
            <circle cx="60" cy="48" r="8" fill={colors.accent} />
          </>
        )}
        {pattern === "stripe" && (
          <>
            <rect x="0" y="38" width="120" height="18" fill={colors.secondary} />
            <rect x="0" y="56" width="120" height="10" fill={colors.accent} />
          </>
        )}
        {pattern === "sunburst" && (
          <>
            <polygon points="60,50 10,12 36,10" fill={colors.secondary} />
            <polygon points="60,50 84,10 112,12" fill={colors.secondary} />
            <polygon points="60,50 18,98 46,106" fill={colors.accent} />
            <polygon points="60,50 74,106 102,98" fill={colors.accent} />
            <circle cx="60" cy="50" r="11" fill={colors.primary} stroke={colors.secondary} strokeWidth="3" />
          </>
        )}
        {pattern === "checker" && (
          <>
            <rect x="10" y="10" width="50" height="44" fill={colors.secondary} />
            <rect x="60" y="54" width="50" height="50" fill={colors.secondary} />
            <rect x="26" y="24" width="68" height="58" fill="none" stroke={colors.accent} strokeWidth="4" />
          </>
        )}
        {pattern === "mandala" && (
          <>
            <circle cx="60" cy="52" r="24" fill={colors.secondary} />
            <circle cx="60" cy="52" r="14" fill={colors.accent} />
            <circle cx="60" cy="52" r="7" fill={colors.primary} />
          </>
        )}
      </g>

      {/* Bamboo spine & curved cross-bow */}
      <line x1="60" y1="10" x2="60" y2="104" stroke="#6F4518" strokeWidth="2.2" />
      <path
        d={`M ${leftX + 1} 54 Q 60 32 ${rightX - 1} 54`}
        fill="none"
        stroke="#6F4518"
        strokeWidth="2.2"
      />

      {/* Tail tassel & streamers */}
      <polygon points="60,104 51,118 69,118" fill={colors.tail} stroke="#0B1D3A" strokeWidth="1.5" />
      <path
        d="M60 118 Q54 128 62 137"
        fill="none"
        stroke={colors.tail}
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      {(designId === "butterfly" || designId === "premium") && (
        <>
          <path
            d="M52 114 Q42 126 48 136"
            fill="none"
            stroke={colors.secondary}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M68 114 Q78 126 72 136"
            fill="none"
            stroke={colors.secondary}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}
