import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AmbientStageCanvas } from './AmbientStageCanvas';
import { MusicCircleButton, type SoundtrackTrackMode } from './MusicCircleButton';

export type GoldenAppleOverlayMode = 'intro' | 'transition' | null;

interface GoldenAppleOverlayProps {
  mode: GoldenAppleOverlayMode;
  onDismiss: () => void;
  isPlaying: boolean;
  trackMode: SoundtrackTrackMode;
  needsAudioUnlock: boolean;
  onToggleMusic: () => void;
}

// Transition apple videos are timed between 4-6 seconds (5.0s, dismissible on tap); main intro stays indefinitely until user clicks it
const TRANSITION_DURATION_MS = 5000;
const APPLE_VIDEO_SRC = '/assets/aistudio/gemini_generated_video_810FDAF4_fa548a6a.mp4';

interface IntroPhraseSlide {
  id: string;
  text: string;
  italic?: boolean;
  durationMs: number;
}

const INTRO_ROTATION: IntroPhraseSlide[] = [
  { id: 'apple-solo', text: '', durationMs: 4500 },
  { id: '36-candles', text: '36 Candles', durationMs: 5500 },
  { id: 'cold-case', text: 'A Cold Case', durationMs: 5500 },
  {
    id: 'welcome',
    text: 'Welcome to Whitney’s Murder Mystery Invitation',
    italic: true,
    durationMs: 6500,
  },
];

const TRANSITION_ROTATION: IntroPhraseSlide[] = [
  { id: '36-candles', text: '36 Candles', durationMs: 2500 },
  { id: 'cold-case', text: 'A Cold Case', durationMs: 2500 },
];

export const GoldenAppleOverlay: React.FC<GoldenAppleOverlayProps> = ({
  mode,
  onDismiss,
  isPlaying,
  trackMode,
  needsAudioUnlock,
  onToggleMusic,
}) => {
  const [videoFailed, setVideoFailed] = useState(false);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const dismissedRef = useRef(false);
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  useEffect(() => {
    if (!mode) {
      dismissedRef.current = false;
      setPhraseIndex(0);
      return;
    }

    dismissedRef.current = false;
    setPhraseIndex(0);

    const videoEl = videoRef.current;
    if (videoEl) {
      try {
        videoEl.currentTime = 0;
        const playPromise = videoEl.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            // Browser prevented autoplay; fallback visual remains visible.
          });
        }
      } catch {
        // ignore
      }
    }

    // Only transition apple videos auto-advance after 4-6 seconds; intro holds indefinitely until tap/click
    if (mode === 'transition') {
      const timer = window.setTimeout(() => {
        if (!dismissedRef.current) {
          dismissedRef.current = true;
          onDismissRef.current();
        }
      }, TRANSITION_DURATION_MS);

      return () => window.clearTimeout(timer);
    }

    return undefined;
  }, [mode]);

  // Rotate phrases ("36 Candles", "A Cold Case", "Welcome to Whitney's Murder Mystery Invitation") in sync with the Golden Apple
  useEffect(() => {
    if (!mode) return;
    const sequence = mode === 'intro' ? INTRO_ROTATION : TRANSITION_ROTATION;
    const currentSlide = sequence[phraseIndex % sequence.length];

    const stepTimer = window.setTimeout(() => {
      setPhraseIndex((prev) => (prev + 1) % sequence.length);
    }, currentSlide.durationMs);

    return () => window.clearTimeout(stepTimer);
  }, [mode, phraseIndex]);

  const handleUserDismiss = () => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    onDismissRef.current();
  };

  const sequence = mode === 'intro' ? INTRO_ROTATION : TRANSITION_ROTATION;
  const activeSlide = sequence[phraseIndex % sequence.length];
  const hasActivePhrase = Boolean(activeSlide?.text);

  return (
    <AnimatePresence>
      {mode && (
        <motion.div
          key={mode}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9, ease: 'easeInOut' }}
          role="button"
          tabIndex={0}
          aria-label={
            mode === 'intro'
              ? 'Click the Golden Apple to enter'
              : 'Golden Apple transition, tap to continue'
          }
          onClick={handleUserDismiss}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleUserDismiss();
            }
          }}
          className="fixed inset-0 z-[65] flex flex-col items-center justify-center bg-[radial-gradient(circle_at_center,#0D2B22_0%,#071510_42%,#050706_88%)] select-none cursor-pointer focus-visible:outline-none overflow-hidden"
        >
          {/* Gold Dust floating everywhere across the screen */}
          <AmbientStageCanvas isLive density="lush" className="z-20" />

          {/* Large breathing 24k Gold ambient halo behind the Golden Apple video */}
          <motion.div
            aria-hidden="true"
            animate={{ scale: [0.96, 1.08, 0.96], opacity: [0.55, 0.92, 0.55] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute w-[min(92vw,540px)] h-[min(92vw,540px)] rounded-full bg-radial from-[#F5B800]/32 via-[#0D2B22]/35 to-transparent blur-3xl z-10"
          />

          {/* Centered Large Animated Golden Apple Video + Small Apple Circular Music Icon right above the apple border */}
          <div className="relative z-30 flex flex-col items-center justify-center px-3 pt-12 pb-16">
            <motion.div
              animate={{ y: [0, -7, 0] }}
              transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
              whileHover={mode === 'intro' ? { scale: 1.015 } : undefined}
              whileTap={mode === 'intro' ? { scale: 0.985 } : undefined}
              className="relative inline-flex items-center justify-center"
            >
              {/* Small Apple circular music player icon staged right above the apple video border */}
              <div className="absolute -top-12 left-1/2 -translate-x-1/2 z-40">
                <MusicCircleButton
                  isPlaying={isPlaying}
                  trackMode={trackMode}
                  needsUnlock={needsAudioUnlock}
                  onToggle={onToggleMusic}
                />
              </div>

              {/* Rotating 4-Point Starburst Glints around the Golden Apple border */}
              <div
                aria-hidden="true"
                className="starburst-glint z-30"
                style={{ top: '-10px', left: '14%', animationDelay: '0s' }}
              />
              <div
                aria-hidden="true"
                className="starburst-glint z-30"
                style={{ top: '12%', right: '-10px', animationDelay: '1.1s' }}
              />
              <div
                aria-hidden="true"
                className="starburst-glint z-30"
                style={{ bottom: '10%', left: '-10px', animationDelay: '2.2s' }}
              />
              <div
                aria-hidden="true"
                className="starburst-glint z-30"
                style={{ bottom: '-10px', right: '18%', animationDelay: '0.6s' }}
              />

              <div className="relative rounded-3xl overflow-hidden bg-transparent">
                {!videoFailed ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="auto"
                    onError={() => setVideoFailed(true)}
                    className={`apple-video-feather block w-auto max-w-[92vw] max-h-[75vh] object-contain transition-all duration-[2000ms] ease-in-out ${
                      hasActivePhrase ? 'brightness-[0.78] scale-[1.025]' : 'brightness-100 scale-100'
                    }`}
                  >
                    <source src={APPLE_VIDEO_SRC} type="video/mp4" />
                  </video>
                ) : (
                  <div className="relative flex flex-col items-center justify-center w-72 h-96 sm:w-96 sm:h-[30rem]">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-8 rounded-full bg-radial from-[#FFF8C4]/35 via-[#F5B800]/18 to-transparent blur-2xl animate-gold-pulse"
                    />
                    <img
                      src="/pwa-512x512.png"
                      alt="Golden Apple Emblem"
                      className="w-56 h-56 sm:w-64 sm:h-64 object-cover rounded-[36px] animate-float-apple"
                    />
                  </div>
                )}

                {/* Soft radial emerald-noir scrim + bold 24k gold phrases rotating slowly in flow with the Golden Apple */}
                <AnimatePresence mode="wait">
                  {hasActivePhrase && (
                    <motion.div
                      key={activeSlide.id}
                      initial={{ opacity: 0, y: 16, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -12, scale: 1.02 }}
                      transition={{ duration: 1.8, ease: 'easeInOut' }}
                      className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center px-5 text-center bg-[radial-gradient(circle_at_center,rgba(5,7,6,0.58)_0%,rgba(5,7,6,0.22)_58%,transparent_85%)]"
                    >
                      <motion.div
                        animate={{ y: [0, -6, 0] }}
                        transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
                        className="relative max-w-[92%]"
                      >
                        <p
                          className={`font-display ${
                            activeSlide.italic
                              ? 'italic font-bold text-[clamp(1.25rem,3.8vw,1.95rem)] leading-snug'
                              : 'font-black uppercase tracking-[0.05em] text-[clamp(1.75rem,5.4vw,2.85rem)] leading-[1.08]'
                          } gold-foil-text drop-shadow-[0_6px_24px_rgba(0,0,0,0.95)]`}
                        >
                          {activeSlide.text}
                        </p>
                        <p
                          aria-hidden="true"
                          className={`font-display ${
                            activeSlide.italic
                              ? 'italic font-bold text-[clamp(1.25rem,3.8vw,1.95rem)] leading-snug'
                              : 'font-black uppercase tracking-[0.05em] text-[clamp(1.75rem,5.4vw,2.85rem)] leading-[1.08]'
                          } gold-shimmer-overlay absolute inset-0 pointer-events-none`}
                        >
                          {activeSlide.text}
                        </p>
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </div>

          {/* Subtle gold prompt */}
          <div className="pointer-events-none fixed bottom-6 sm:bottom-7 inset-x-0 z-30 flex flex-col items-center gap-2 px-4">
            {mode === 'intro' ? (
              <div className="inline-flex items-center gap-2 rounded-full border border-[#FFF8C4]/80 bg-gradient-to-r from-[#D4AF37] via-[#F5B800] to-[#D4AF37] px-5 py-2.5 text-xs sm:text-sm font-bold text-[#050706] shadow-[0_6px_28px_rgba(245,184,0,0.48)] animate-pulse">
                <span>✨ Touch Golden Apple to Enter</span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/65 bg-[#050706]/85 px-4 py-1.5 text-[11px] sm:text-xs font-medium text-[#FFF8C4] shadow-[0_4px_18px_rgba(0,0,0,0.75)] backdrop-blur-md">
                <span>✨ Tap to Continue</span>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
