import React from 'react';

export type CompassLoaderSize = 'inline' | 'card' | 'page';
export type CompassLoaderTone = 'green' | 'light' | 'dark' | 'amber';

interface VromonCompassLoaderProps {
  size?: CompassLoaderSize;
  tone?: CompassLoaderTone;
  label?: string;
  sublabel?: string;
  className?: string;
}

const TONE_MAP: Record<CompassLoaderTone, { ring: string; needleA: string; needleB: string; text: string }> = {
  green: {
    ring: '#2F6B2F',
    needleA: '#145219',
    needleB: '#FFCB3D',
    text: 'text-[#557945]',
  },
  light: {
    ring: '#FFFFFF',
    needleA: '#FFFFFF',
    needleB: '#FFCB3D',
    text: 'text-white',
  },
  dark: {
    ring: '#1F2A1F',
    needleA: '#1F2A1F',
    needleB: '#2F6B2F',
    text: 'text-[#1F2A1F]',
  },
  amber: {
    ring: '#FFCB3D',
    needleA: '#FFCB3D',
    needleB: '#FFFFFF',
    text: 'text-[#1F2A1F]',
  },
};

/** Compact GPU-composited VROMON compass icon for buttons, tabs, and inline feedback. */
export function VromonCompassIcon({
  size = 18,
  tone = 'green',
  className = '',
}: {
  size?: number;
  tone?: CompassLoaderTone;
  className?: string;
}) {
  const palette = TONE_MAP[tone];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={`inline-block shrink-0 ${className}`}
    >
      {/* Subtle outer track */}
      <circle cx="16" cy="16" r="13" stroke={palette.ring} strokeOpacity="0.22" strokeWidth="2.5" />
      {/* Rotating sweep arc */}
      <g className="vromon-compass-spin" style={{ transformOrigin: '16px 16px' }}>
        <circle
          cx="16"
          cy="16"
          r="13"
          stroke={palette.ring}
          strokeWidth="2.5"
          strokeDasharray="34 82"
          strokeLinecap="round"
        />
        <circle cx="16" cy="3" r="2.2" fill={palette.needleB} />
      </g>
      {/* Rotating compass needle diamond */}
      <g className="vromon-needle-sweep" style={{ transformOrigin: '16px 16px' }}>
        <path d="M16 6.5L19.2 16L16 14.2L12.8 16L16 6.5Z" fill={palette.needleB} />
        <path d="M16 25.5L12.8 16L16 17.8L19.2 16L16 25.5Z" fill={palette.needleA} />
        <circle cx="16" cy="16" r="1.6" fill="#FFFFFF" />
      </g>
    </svg>
  );
}

/** Unified custom VROMON Compass Loader (`inline` | `card` | `page` — Stitch #30/#59 emblem). */
export function VromonCompassLoader({
  size = 'card',
  tone = 'green',
  label = 'Loading...',
  sublabel,
  className = '',
}: VromonCompassLoaderProps) {
  if (size === 'inline') {
    return <VromonCompassIcon size={17} tone={tone} className={className} />;
  }

  if (size === 'card') {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`flex min-h-[220px] w-full flex-col items-center justify-center gap-4 py-10 text-center ${className}`}
      >
        <div className="relative flex h-20 w-20 items-center justify-center">
          <svg
            viewBox="0 0 88 88"
            fill="none"
            className="vromon-compass-spin-slow absolute inset-0 h-full w-full"
          >
            <circle cx="44" cy="44" r="40" stroke="#2F6B2F" strokeOpacity="0.14" strokeWidth="4" />
            <circle
              cx="44"
              cy="44"
              r="40"
              stroke="#2F6B2F"
              strokeDasharray="110 260"
              strokeLinecap="round"
              strokeWidth="4"
            />
            <circle cx="44" cy="4" r="3.5" fill="#FFCB3D" />
          </svg>
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white shadow-soft">
            <svg
              viewBox="0 0 48 48"
              fill="none"
              className="vromon-needle-sweep h-9 w-9"
              style={{ transformOrigin: '24px 24px' }}
            >
              <circle cx="24" cy="24" r="20" stroke="#2F6B2F" strokeOpacity="0.2" strokeWidth="1.5" />
              <path d="M24 7L29.5 24L24 21.5L18.5 24L24 7Z" fill="#FFCB3D" />
              <path d="M24 41L18.5 24L24 26.5L29.5 24L24 41Z" fill="#145219" />
              <circle cx="24" cy="24" r="3" fill="#2F6B2F" />
              <circle cx="24" cy="24" r="1.3" fill="#FFFFFF" />
            </svg>
          </div>
        </div>
        {label && (
          <div>
            <p className="text-[15px] font-semibold text-[#1F2A1F]">{label}</p>
            {sublabel && <p className="mt-1 text-[14px] text-[#557945]">{sublabel}</p>}
          </div>
        )}
      </div>
    );
  }

  return (
    <main
      role="status"
      aria-live="polite"
      className={`relative flex min-h-[calc(100vh-160px)] w-full select-none flex-col items-center justify-between overflow-hidden px-4 py-12 ${className}`}
    >
      {/* Zero-cost radial ambient glows (no heavy GPU CSS blur filter) */}
      <div className="vromon-glow-green pointer-events-none absolute -left-32 -top-32 h-[480px] w-[480px]" />
      <div className="vromon-glow-amber pointer-events-none absolute -bottom-36 -right-36 h-[520px] w-[520px]" />

      {/* Top Brand Eyebrow */}
      <div className="relative z-10 flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-[#FFCB3D]" />
        <span className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#145219]">
          Curated Bengal Expeditions
        </span>
      </div>

      {/* Primary Orbital Compass Centerpiece (Stitch #30 & #59) */}
      <div className="relative z-10 my-auto flex flex-col items-center justify-center py-8">
        <div className="relative flex h-[208px] w-[208px] items-center justify-center">
          <svg
            className="vromon-compass-spin-slow absolute inset-0 h-full w-full"
            fill="none"
            viewBox="0 0 208 208"
          >
            <defs>
              <linearGradient id="vromonPageCompassArc" x1="0%" x2="100%" y1="0%" y2="100%">
                <stop offset="0%" stopColor="#2F6B2F" />
                <stop offset="65%" stopColor="#5D9253" />
                <stop offset="100%" stopColor="#FFCB3D" />
              </linearGradient>
            </defs>
            <circle cx="104" cy="104" r="98" stroke="#1F2A1F" strokeOpacity="0.10" strokeWidth="6" />
            <circle
              cx="104"
              cy="104"
              r="98"
              stroke="url(#vromonPageCompassArc)"
              strokeDasharray="461.81"
              strokeDashoffset="115.45"
              strokeLinecap="round"
              strokeWidth="6"
            />
            <circle cx="104" cy="6" r="5" fill="#FFCB3D" />
          </svg>

          <svg
            className="vromon-compass-spin-reverse pointer-events-none absolute inset-0 h-full w-full"
            fill="none"
            viewBox="0 0 208 208"
          >
            <circle cx="164" cy="184" r="4" fill="#5D9253" />
          </svg>

          {/* Center Tactile White Pod (160px diameter) */}
          <div className="relative z-10 flex h-40 w-40 items-center justify-center rounded-full bg-white shadow-xl">
            <svg
              className="h-[88px] w-[88px]"
              fill="none"
              viewBox="0 0 88 88"
              xmlns="http://www.w3.org/2000/svg"
            >
              <circle
                cx="44"
                cy="44"
                r="38"
                stroke="#FFCB3D"
                strokeDasharray="2 6"
                strokeOpacity="0.9"
                strokeWidth="1.2"
              />
              <circle cx="44" cy="44" r="32" stroke="#2F6B2F" strokeOpacity="0.22" strokeWidth="1.5" />
              {/* Rotating Emerald Leaf & Amber Compass Needle */}
              <g className="vromon-needle-sweep" style={{ transformOrigin: '44px 44px' }}>
                <path
                  d="M44 12C44 12 52 25 52 44C52 59 44 76 44 76C44 76 36 59 36 44C36 25 44 12 44 12Z"
                  fill="#2F6B2F"
                />
                <path d="M44 12L52 44H44V12Z" fill="#FFCB3D" />
                <path d="M44 12C39 21 36 32 36 44C36 59 44 76 44 76V12Z" fill="#145219" fillOpacity="0.4" />
                <path d="M44 44L68 44L48 47L44 44Z" fill="#2F6B2F" />
                <path d="M44 44L20 44L40 41L44 44Z" fill="#5D9253" />
                <circle cx="44" cy="44" fill="#FFFFFF" r="5.5" />
                <circle cx="44" cy="44" fill="#FFCB3D" r="3" />
              </g>
            </svg>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center text-center">
          <img src="/vromon_logo.png" alt="VROMON" className="h-10 w-auto object-contain" />
          <p className="mt-3 text-[16px] font-medium text-[#557945]">{label}</p>
          {sublabel && <p className="mt-1 text-[14px] text-[#41493E]">{sublabel}</p>}
        </div>
      </div>

      {/* Smooth Indeterminate Progress Track */}
      <div className="relative z-10 flex w-full max-w-xs flex-col items-center gap-2.5">
        <div className="relative h-1.5 w-60 overflow-hidden rounded-full bg-[#1F2A1F]/10 p-[1px]">
          <div className="vromon-indeterminate h-full w-1/2 rounded-full bg-gradient-to-r from-[#2F6B2F] via-[#5D9253] to-[#FFCB3D]" />
        </div>
        <div className="flex w-60 items-center justify-between px-1 text-[14px]">
          <span className="text-[#557945]">64 Districts • Bangladesh</span>
          <span className="font-semibold text-[#145219]">Syncing</span>
        </div>
      </div>
    </main>
  );
}
