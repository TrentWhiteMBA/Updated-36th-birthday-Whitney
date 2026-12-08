import { useCallback, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { CalendarPlus, Check, Copy, MapPin, Sparkles } from 'lucide-react';
import { AmbientStageCanvas } from './components/AmbientStageCanvas';
import { AnimatedFlyer } from './components/AnimatedFlyer';
import { CountdownStrip } from './components/CountdownStrip';
import { GoldenAppleOverlay } from './components/GoldenAppleOverlay';
import type { SoundtrackTrackMode } from './components/MusicCircleButton';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RsvpSection } from './components/RsvpSection';
import {
  SoundtrackPlayer,
  type SoundtrackPlayerHandle,
} from './components/SoundtrackPlayer';

type AppStage = 'intro' | 'flyer' | 'rsvp';

function downloadCalendarInvite() {
  const summary = '36 Candles & A Cold Case: Whitney’s Golden Apple Birthday Mystery';
  const description =
    'A Murder Mystery Dinner honoring Whitney White’s 36th Birthday & 12-Year Teaching MVP Milestone. Please keep the murder mystery confidential—it is a surprise to Whitney until the very last minute leading up to the dinner by the Host. Dress Code: Vintage Southern Prep & Faculty Chic (Accented in Yellow!). RSVP to Trent by January 20th.';

  const icsLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//36 Candles & A Cold Case//EN',
    'BEGIN:VEVENT',
    'UID:whitney-36-candles-cold-case-20270206@idaclaire',
    'DTSTAMP:20261207T150000Z',
    'DTSTART:20270207T003000Z',
    'DTEND:20270207T033000Z',
    `SUMMARY:${summary}`,
    'LOCATION:Ida Claire, 7300 Jones Maltsberger Rd, San Antonio, TX',
    `DESCRIPTION:${description}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsLines], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'whitney-golden-apple-mystery.ics';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function App() {
  const [stage, setStage] = useState<AppStage>('intro');
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isLive, setIsLive] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [trackMode, setTrackMode] = useState<SoundtrackTrackMode>('vocal');
  const [needsAudioUnlock, setNeedsAudioUnlock] = useState(false);
  const [clueLensActive, setClueLensActive] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);

  const soundtrackRef = useRef<SoundtrackPlayerHandle | null>(null);
  const pendingTransitionActionRef = useRef<(() => void) | null>(null);

  const handleToggleMusic = useCallback(() => {
    soundtrackRef.current?.togglePlay();
  }, []);

  const enterFlyerFromIntro = useCallback(() => {
    flushSync(() => {
      setStage('flyer');
    });
    // Swap from Fever lyrics (knF-VcqW5kk) to Fever Instrumental (enWFLpjzMJk) on entry gesture
    soundtrackRef.current?.switchToInstrumental();
  }, []);

  const runWithGoldenAppleTransition = useCallback((action: () => void) => {
    pendingTransitionActionRef.current = action;
    setIsTransitioning(true);
  }, []);

  const navigateWithGoldenApple = useCallback(
    (nextStage: Exclude<AppStage, 'intro'>) => {
      runWithGoldenAppleTransition(() => {
        setStage(nextStage);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    },
    [runWithGoldenAppleTransition]
  );

  const handleOverlayDismiss = useCallback(() => {
    if (stage === 'intro' && !isTransitioning) {
      enterFlyerFromIntro();
      return;
    }

    if (isTransitioning) {
      setIsTransitioning(false);
      const pendingAction = pendingTransitionActionRef.current;
      pendingTransitionActionRef.current = null;
      if (pendingAction) {
        pendingAction();
      }
    }
  }, [enterFlyerFromIntro, isTransitioning, stage]);

  const handleTransitionToUrl = useCallback(
    (targetUrl: string) => {
      runWithGoldenAppleTransition(() => {
        window.location.assign(targetUrl);
      });
    },
    [runWithGoldenAppleTransition]
  );

  const handleActivateLive = useCallback(() => {
    flushSync(() => {
      setIsLive(true);
    });
    soundtrackRef.current?.playFromGesture();
  }, []);

  const handleResetStatic = useCallback(() => {
    setIsLive(false);
    setClueLensActive(false);
    setShowOriginal(false);
  }, []);

  const handleToggleClueLens = useCallback(() => {
    setClueLensActive((v) => !v);
  }, []);

  const handleToggleOriginal = useCallback(() => {
    setShowOriginal((v) => !v);
    setClueLensActive(false);
  }, []);

  const handleDownloadCalendarWithTransition = useCallback(() => {
    runWithGoldenAppleTransition(() => {
      downloadCalendarInvite();
    });
  }, [runWithGoldenAppleTransition]);

  const handleCopyAddress = useCallback(() => {
    const copyPromise = navigator.clipboard
      ?.writeText('Ida Claire, 7300 Jones Maltsberger Rd, San Antonio, TX')
      .catch(() => undefined);

    runWithGoldenAppleTransition(() => {
      void Promise.resolve(copyPromise).then(() => {
        setCopiedAddress(true);
        window.setTimeout(() => setCopiedAddress(false), 2400);
      });
    });
  }, [runWithGoldenAppleTransition]);

  const overlayMode = isTransitioning
    ? 'transition'
    : stage === 'intro'
    ? 'intro'
    : null;

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-[#0D2B22] via-[#071611] to-[#060908] text-[#F5EFE0] overflow-x-hidden flex flex-col justify-between">
      {/* Main Apple Video Screen (indefinite until touch/click) & 5s Transition Apple Video */}
      <GoldenAppleOverlay
        mode={overlayMode}
        onDismiss={handleOverlayDismiss}
        isPlaying={musicPlaying}
        trackMode={trackMode}
        needsAudioUnlock={needsAudioUnlock}
        onToggleMusic={handleToggleMusic}
      />

      {/* Ambient Stage Canvas — Gold Dust floating everywhere across the screen */}
      <AmbientStageCanvas isLive density="lush" className="z-0" />

      {stage === 'rsvp' ? (
        <RsvpSection
          onBackToFlyer={() => navigateWithGoldenApple('flyer')}
          isPlaying={musicPlaying}
          trackMode={trackMode}
          needsAudioUnlock={needsAudioUnlock}
          onToggleMusic={handleToggleMusic}
        />
      ) : stage === 'flyer' ? (
        <main className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 lg:py-10 my-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Primary Focal Anchor: Interactive Flyer */}
            <div className="lg:col-span-5 flex flex-col items-center">
              <AnimatedFlyer
                isLive={isLive}
                onActivateLive={handleActivateLive}
                onResetStatic={handleResetStatic}
                onOpenRsvp={() => navigateWithGoldenApple('rsvp')}
                clueLensActive={clueLensActive}
                onToggleClueLens={handleToggleClueLens}
                showOriginal={showOriginal}
                onToggleOriginal={handleToggleOriginal}
                isPlaying={musicPlaying}
                trackMode={trackMode}
                needsAudioUnlock={needsAudioUnlock}
                onToggleMusic={handleToggleMusic}
              />
            </div>

            {/* Right Column: Concise Single-Screen Evening Dossier */}
            <div className="lg:col-span-7 space-y-5 pb-10 lg:pb-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#D4AF37]">
                <span>A Murder Mystery Dinner</span>
                <span aria-hidden="true">·</span>
                <span>Saturday, Feb 6, 2027</span>
                <span aria-hidden="true">·</span>
                <span>6:30 PM</span>
                <span aria-hidden="true">·</span>
                <span>San Antonio, TX</span>
              </div>

              <h1 className="font-display font-bold text-[clamp(2rem,3.6vw,3.15rem)] leading-[1.08] tracking-tight text-[#FFF8C4] [text-wrap:balance]">
                Whitney’s Golden Apple Birthday Mystery
              </h1>

              <p className="text-sm sm:text-base leading-relaxed text-[#D8CFAF] max-w-2xl">
                In honor of{' '}
                <span className="text-[#FFF8C4] font-medium">Whitney White’s 36th Birthday</span> &amp;{' '}
                <span className="text-[#FFF8C4] font-medium">12-Year Teaching MVP Milestone</span>.{' '}
                A botched sabotage, a missing grant, and 35 suspects... who is trying to ruin
                Whitney’s big night?
              </p>

              {/* Host's Confidential Note */}
              <div className="rounded-xl border border-[#D4AF37]/30 bg-[#060908]/65 px-4 py-3 text-xs sm:text-sm leading-relaxed text-[#F5DF97] max-w-2xl">
                <span className="font-semibold text-[#FFF8C4]">Host’s Confidential Note:</span>{' '}
                The murder mystery is a surprise to Whitney until the very last minute leading up to
                the dinner by the Host—please keep it under wraps.
              </div>

              {/* Compact 2x2 Key Event Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0D2B22]/55 px-4 py-3">
                  <span className="text-[11px] font-medium text-[#B8AE90]">Venue</span>
                  <p className="font-display font-bold text-base text-[#FFF8C4] mt-0.5">
                    Ida Claire
                  </p>
                  <p className="text-xs text-[#D8CFAF]">
                    7300 Jones Maltsberger Rd, San Antonio, TX
                  </p>
                </div>

                <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0D2B22]/55 px-4 py-3">
                  <span className="text-[11px] font-medium text-[#B8AE90]">Dress Code</span>
                  <p className="font-display font-bold text-base text-[#F5B800] mt-0.5">
                    Vintage Southern Prep &amp; Faculty Chic
                  </p>
                  <p className="text-xs text-[#FFF8C4]">Accented in Yellow</p>
                </div>
              </div>

              {/* Real-time Countdown */}
              <CountdownStrip />

              {/* Touch-Friendly Single-Screen Actions */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={!isLive}
                  onClick={() => navigateWithGoldenApple('rsvp')}
                  title={
                    isLive
                      ? 'Open RSVP Dossier'
                      : 'Click or tap the flyer to go live and enable RSVP'
                  }
                  className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#F5B800] to-[#D4AF37] text-[#060908] text-xs sm:text-sm font-bold hover:brightness-110 transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF8C4]"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{isLive ? 'RSVP Now' : 'Go Live to RSVP'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadCalendarWithTransition}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#D4AF37]/35 bg-[#0D2B22]/75 text-xs sm:text-sm font-medium text-[#FFF8C4] hover:border-[#F5B800]/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B800]"
                >
                  <CalendarPlus className="w-4 h-4 text-[#F5B800]" />
                  <span>Add to Calendar</span>
                </button>

                <a
                  href="https://maps.google.com/?q=7300+Jones+Maltsberger+Rd,+San+Antonio,+TX"
                  onClick={(e) => {
                    e.preventDefault();
                    handleTransitionToUrl(
                      'https://maps.google.com/?q=7300+Jones+Maltsberger+Rd,+San+Antonio,+TX'
                    );
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#D4AF37]/35 bg-[#0D2B22]/75 text-xs sm:text-sm font-medium text-[#FFF8C4] hover:border-[#F5B800]/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B800]"
                >
                  <MapPin className="w-4 h-4 text-[#F5B800]" />
                  <span>Directions</span>
                </a>

                <button
                  type="button"
                  onClick={handleCopyAddress}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#D4AF37]/30 bg-[#060908]/60 text-xs sm:text-sm font-medium text-[#D8CFAF] hover:border-[#F5B800]/60 hover:text-[#FFF8C4] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B800]"
                >
                  {copiedAddress ? (
                    <>
                      <Check className="w-4 h-4 text-[#F5B800]" />
                      <span>Address Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-[#D4AF37]" />
                      <span>Copy Address</span>
                    </>
                  )}
                </button>

                <PWAInstallButton onRunTransition={runWithGoldenAppleTransition} />
              </div>
            </div>
          </div>
        </main>
      ) : null}

      {/* Persistent Root Audio Engine: Fever Lyrics (knF-VcqW5kk) on Intro -> Fever 2003 Instrumental (VO6ZfFuc8MM) across Flyer & RSVP */}
      <SoundtrackPlayer
        ref={soundtrackRef}
        onPlayingChange={setMusicPlaying}
        onTrackModeChange={setTrackMode}
        onNeedsUnlockChange={setNeedsAudioUnlock}
      />
    </div>
  );
}
