import React, { useState } from 'react';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { MusicCircleButton, type SoundtrackTrackMode } from './MusicCircleButton';

interface RsvpSectionProps {
  onBackToFlyer: () => void;
  isPlaying: boolean;
  trackMode: SoundtrackTrackMode;
  needsAudioUnlock: boolean;
  onToggleMusic: () => void;
}

const FULL_RSVP_PORTAL_URL = 'https://36candles.netlify.app/';

export const RsvpSection: React.FC<RsvpSectionProps> = ({
  onBackToFlyer,
  isPlaying,
  trackMode,
  needsAudioUnlock,
  onToggleMusic,
}) => {
  const [portalLoaded, setPortalLoaded] = useState(false);

  return (
    <section
      aria-label="Full RSVP Portal"
      className="relative z-10 w-full max-w-6xl mx-auto px-3 sm:px-6 pt-4 pb-6 flex flex-col min-h-screen"
    >
      {/* Top Bar: Back to Flyer & Direct External Portal Link */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-10">
        <button
          type="button"
          onClick={onBackToFlyer}
          className="inline-flex items-center gap-2 px-4 py-2 min-h-[42px] rounded-xl border border-[#D4AF37]/45 bg-[#0D2B22]/90 text-xs sm:text-sm font-medium text-[#FFF8C4] hover:border-[#F5B800] hover:bg-[#11382C] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B800]"
        >
          <ArrowLeft className="w-4 h-4 text-[#F5B800]" />
          <span>Back to Flyer</span>
        </button>

        <a
          href={FULL_RSVP_PORTAL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-xl border border-[#D4AF37]/30 bg-[#060908]/75 text-xs font-medium text-[#D4AF37] hover:text-[#FFF8C4] hover:border-[#F5B800]/65 transition-colors"
        >
          <span>Open Portal in New Tab</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {/* Full RSVP Portal Frame with Small Apple Music Player staged right above the Golden Apple border */}
      <div className="relative flex-1 flex flex-col rounded-2xl border border-[#D4AF37]/65 bg-[#060908] shadow-[0_28px_80px_rgba(0,0,0,0.9),0_0_40px_rgba(245,184,0,0.14)]">
        {/* Small Apple Circular Music Icon staged right above the Golden Apple border */}
        <div className="absolute -top-[70px] left-1/2 -translate-x-1/2 z-40">
          <MusicCircleButton
            isPlaying={isPlaying}
            trackMode={trackMode}
            needsUnlock={needsAudioUnlock}
            onToggle={onToggleMusic}
          />
        </div>

        {/* Animated Golden Apple Crest anchored on the Portal Top Border */}
        <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 -translate-y-[52%] z-30">
          <div
            aria-hidden="true"
            className="animate-gold-pulse absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full bg-radial from-[#FFF8C4]/75 via-[#F5B800]/35 to-transparent blur-md"
          />
          <span
            aria-hidden="true"
            className="stardust-dot"
            style={{ top: '4px', left: '16px', animationDelay: '0s' }}
          />
          <span
            aria-hidden="true"
            className="stardust-dot"
            style={{ top: '2px', right: '18px', animationDelay: '0.9s' }}
          />
          <svg
            width="136"
            height="56"
            viewBox="0 0 180 76"
            aria-hidden="true"
            className="relative drop-shadow-[0_5px_12px_rgba(0,0,0,0.65)] animate-float-apple"
          >
            <defs>
              <radialGradient id="portalAppleGold" cx="35%" cy="28%" r="68%">
                <stop offset="0%" stopColor="#FFFDE8" />
                <stop offset="28%" stopColor="#F5B800" />
                <stop offset="68%" stopColor="#D4AF37" />
                <stop offset="100%" stopColor="#6B480A" />
              </radialGradient>
              <linearGradient id="portalAppleLeaf" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFF8C4" />
                <stop offset="100%" stopColor="#A87A20" />
              </linearGradient>
            </defs>
            <g stroke="url(#portalAppleLeaf)" strokeWidth="1.9" fill="none" strokeLinecap="round">
              <path d="M 68 58 C 48 60, 32 52, 26 40 C 23 34, 30 29, 34 34 C 37 38, 34 42, 31 40" />
              <path d="M 112 58 C 132 60, 148 52, 154 40 C 157 34, 150 29, 146 34 C 143 38, 146 42, 149 40" />
            </g>
            <path
              d="M90 21 C90 13, 94 8, 98 5"
              stroke="#7D5210"
              strokeWidth="3.2"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M91 16 C97 7, 110 7, 112 14 C105 20, 96 20, 91 16 Z"
              fill="url(#portalAppleLeaf)"
              stroke="#7D5611"
              strokeWidth="1"
            />
            <path
              d="M90 24 C81 18, 66 22, 65 38 C64 54, 76 68, 86 68 C88.5 68, 90 66.2, 90 66.2 C90 66.2, 91.5 68, 94 68 C104 68, 116 54, 115 38 C114 22, 99 18, 90 24 Z"
              fill="url(#portalAppleGold)"
              stroke="#734808"
              strokeWidth="1.3"
            />
            <ellipse
              cx="78"
              cy="35"
              rx="4.4"
              ry="8.8"
              transform="rotate(-18 78 35)"
              fill="rgba(255, 253, 240, 0.62)"
            />
          </svg>
        </div>

        {/* Loading Shimmer before iframe resolves */}
        {!portalLoaded && (
          <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#060908]/90 rounded-2xl">
            <p className="font-display text-lg font-bold text-[#FFF8C4] animate-pulse">
              Opening 36 Candles RSVP Portal…
            </p>
            <p className="text-xs text-[#D4AF37] mt-1">
              Whitney’s Golden Apple Birthday Mystery
            </p>
          </div>
        )}

        {/* Embedded Full RSVP Portal (36candles.netlify.app) as the initial RSVP screen */}
        <iframe
          src={FULL_RSVP_PORTAL_URL}
          title="36 Candles & A Cold Case — Full RSVP Portal"
          onLoad={() => setPortalLoaded(true)}
          allow="clipboard-write"
          className="w-full flex-1 min-h-[76vh] rounded-2xl border-0 bg-[#070709]"
        />
      </div>
    </section>
  );
};
