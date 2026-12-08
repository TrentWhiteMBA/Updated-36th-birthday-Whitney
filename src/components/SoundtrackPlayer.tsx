import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import type { SoundtrackTrackMode } from './MusicCircleButton';

const YOUTUBE_VOCAL_ID = 'knF-VcqW5kk';
const YOUTUBE_INSTRUMENTAL_ID = 'VO6ZfFuc8MM';
const TARGET_VOLUME = 85;

interface YTPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  loadVideoById: (options: { videoId: string; startSeconds?: number }) => void;
  mute: () => void;
  unMute: () => void;
  isMuted?: () => boolean;
  setVolume: (volume: number) => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getPlayerState: () => number;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    elementId: string | HTMLElement,
    options: {
      width?: string | number;
      height?: string | number;
      videoId?: string;
      playerVars?: Record<string, number | string>;
      events?: {
        onReady?: (event: { target: YTPlayer }) => void;
        onStateChange?: (event: { data: number; target: YTPlayer }) => void;
        onError?: (event: { data: number }) => void;
      };
    }
  ) => YTPlayer;
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export interface SoundtrackPlayerHandle {
  playFromGesture: () => void;
  switchToInstrumental: () => void;
  togglePlay: () => void;
  stop: () => void;
}

interface SoundtrackPlayerProps {
  onPlayingChange: (playing: boolean) => void;
  onTrackModeChange: (mode: SoundtrackTrackMode) => void;
  onNeedsUnlockChange: (needsUnlock: boolean) => void;
}

export const SoundtrackPlayer = forwardRef<
  SoundtrackPlayerHandle,
  SoundtrackPlayerProps
>(({ onPlayingChange, onTrackModeChange, onNeedsUnlockChange }, ref) => {
  const playerHostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const readyRef = useRef(false);

  const activeDeckRef = useRef<SoundtrackTrackMode>('vocal');
  const loadedVideoIdRef = useRef<string>(YOUTUBE_VOCAL_ID);
  const shouldPlayRef = useRef(true);
  const checkTimerRef = useRef<number | null>(null);
  const nudgeTimerRef = useRef<number | null>(null);

  const [isPlayingState, setIsPlayingState] = useState(false);

  const onPlayingChangeRef = useRef(onPlayingChange);
  onPlayingChangeRef.current = onPlayingChange;
  const onTrackModeChangeRef = useRef(onTrackModeChange);
  onTrackModeChangeRef.current = onTrackModeChange;
  const onNeedsUnlockChangeRef = useRef(onNeedsUnlockChange);
  onNeedsUnlockChangeRef.current = onNeedsUnlockChange;

  const updatePlaying = useCallback((playing: boolean) => {
    setIsPlayingState(playing);
    onPlayingChangeRef.current(playing);
    if (playing) {
      onNeedsUnlockChangeRef.current(false);
    }
  }, []);

  const setActiveDeck = useCallback((mode: SoundtrackTrackMode) => {
    activeDeckRef.current = mode;
    onTrackModeChangeRef.current(mode);
  }, []);

  const clearTimers = useCallback(() => {
    if (checkTimerRef.current !== null) {
      window.clearTimeout(checkTimerRef.current);
      checkTimerRef.current = null;
    }
    if (nudgeTimerRef.current !== null) {
      window.clearTimeout(nudgeTimerRef.current);
      nudgeTimerRef.current = null;
    }
  }, []);

  const scheduleAutoplayVerification = useCallback(
    (player: YTPlayer, delayMs: number) => {
      if (checkTimerRef.current !== null) {
        window.clearTimeout(checkTimerRef.current);
      }
      checkTimerRef.current = window.setTimeout(() => {
        if (!shouldPlayRef.current) return;
        try {
          const state = player.getPlayerState();
          const muted = typeof player.isMuted === 'function' ? player.isMuted() : false;

          if (state === 1 && !muted) {
            updatePlaying(true);
            return;
          }

          if (state === 3) {
            scheduleAutoplayVerification(player, 1400);
            return;
          }

          // Browser deferred unmuted autoplay until first user gesture:
          // pre-buffer muted so any tap/key anywhere unmutes immediately
          try {
            player.mute();
            player.playVideo();
          } catch {
            // ignore
          }
          onNeedsUnlockChangeRef.current(true);
          updatePlaying(false);
        } catch {
          onNeedsUnlockChangeRef.current(true);
        }
      }, delayMs);
    },
    [updatePlaying]
  );

  const startActivePlayback = useCallback(
    (fromUserGesture: boolean) => {
      shouldPlayRef.current = true;
      const targetVideoId =
        activeDeckRef.current === 'vocal'
          ? YOUTUBE_VOCAL_ID
          : YOUTUBE_INSTRUMENTAL_ID;
      const player = playerRef.current;

      if (!player || !readyRef.current) {
        return;
      }

      try {
        player.unMute();
        player.setVolume(TARGET_VOLUME);

        if (loadedVideoIdRef.current !== targetVideoId) {
          loadedVideoIdRef.current = targetVideoId;
          player.loadVideoById({ videoId: targetVideoId, startSeconds: 0 });
        } else {
          const state = player.getPlayerState();
          const muted = typeof player.isMuted === 'function' ? player.isMuted() : false;
          if (state === 1 && !muted) {
            updatePlaying(true);
            return;
          }
          player.playVideo();
        }
      } catch {
        if (!fromUserGesture) {
          onNeedsUnlockChangeRef.current(true);
        }
      }

      if (fromUserGesture) {
        clearTimers();
        onNeedsUnlockChangeRef.current(false);
        updatePlaying(true);
      } else {
        if (nudgeTimerRef.current !== null) {
          window.clearTimeout(nudgeTimerRef.current);
        }
        nudgeTimerRef.current = window.setTimeout(() => {
          if (!shouldPlayRef.current) return;
          try {
            const state = player.getPlayerState();
            if (state === -1 || state === 5) {
              player.unMute();
              player.setVolume(TARGET_VOLUME);
              player.playVideo();
            }
          } catch {
            // ignore
          }
        }, 350);

        scheduleAutoplayVerification(player, 1800);
      }
    },
    [clearTimers, scheduleAutoplayVerification, updatePlaying]
  );

  const switchToInstrumental = useCallback(() => {
    clearTimers();
    shouldPlayRef.current = true;
    setActiveDeck('instrumental');

    const player = playerRef.current;
    if (player && readyRef.current) {
      try {
        player.unMute();
        player.setVolume(TARGET_VOLUME);
        if (loadedVideoIdRef.current !== YOUTUBE_INSTRUMENTAL_ID) {
          loadedVideoIdRef.current = YOUTUBE_INSTRUMENTAL_ID;
          player.loadVideoById({
            videoId: YOUTUBE_INSTRUMENTAL_ID,
            startSeconds: 0,
          });
        }
        player.playVideo();
        updatePlaying(true);
      } catch {
        onNeedsUnlockChangeRef.current(true);
      }

      checkTimerRef.current = window.setTimeout(() => {
        if (!shouldPlayRef.current) return;
        try {
          const state = player.getPlayerState();
          const muted = typeof player.isMuted === 'function' ? player.isMuted() : false;
          if ((state !== 1 && state !== 3) || muted) {
            onNeedsUnlockChangeRef.current(true);
            updatePlaying(false);
          }
        } catch {
          onNeedsUnlockChangeRef.current(true);
        }
      }, 1500);
    }
  }, [clearTimers, setActiveDeck, updatePlaying]);

  const pauseAll = useCallback(() => {
    shouldPlayRef.current = false;
    clearTimers();
    try {
      playerRef.current?.pauseVideo();
    } catch {
      // ignore
    }
    updatePlaying(false);
    onNeedsUnlockChangeRef.current(false);
  }, [clearTimers, updatePlaying]);

  useImperativeHandle(
    ref,
    () => ({
      playFromGesture: () => {
        startActivePlayback(true);
      },
      switchToInstrumental: () => {
        switchToInstrumental();
      },
      togglePlay: () => {
        if (isPlayingState) {
          pauseAll();
        } else {
          startActivePlayback(true);
        }
      },
      stop: () => {
        pauseAll();
      },
    }),
    [isPlayingState, pauseAll, startActivePlayback, switchToInstrumental]
  );

  // Unlock music automatically on the very first interaction anywhere on the page
  useEffect(() => {
    if (isPlayingState) return;

    const handleGlobalGesture = (event: Event) => {
      if (!shouldPlayRef.current) return;
      const target = event.target;
      if (target instanceof Element && target.closest('[data-music-toggle="true"]')) {
        return;
      }
      startActivePlayback(true);
    };

    window.addEventListener('pointerdown', handleGlobalGesture, { capture: true });
    window.addEventListener('touchstart', handleGlobalGesture, { capture: true });
    window.addEventListener('keydown', handleGlobalGesture, { capture: true });

    return () => {
      window.removeEventListener('pointerdown', handleGlobalGesture, { capture: true });
      window.removeEventListener('touchstart', handleGlobalGesture, { capture: true });
      window.removeEventListener('keydown', handleGlobalGesture, { capture: true });
    };
  }, [isPlayingState, startActivePlayback]);

  // Mount YouTube IFrame Player directly into a host div inside the visible stacking layer (z-[70], 0.002 opacity)
  // so onReady is guaranteed to fire and autoplay is never suppressed by background occlusion
  useEffect(() => {
    let cancelled = false;

    const mountPlayer = () => {
      if (cancelled || !window.YT?.Player || !playerHostRef.current || playerRef.current) {
        return;
      }

      const initialVideoId =
        activeDeckRef.current === 'vocal'
          ? YOUTUBE_VOCAL_ID
          : YOUTUBE_INSTRUMENTAL_ID;
      loadedVideoIdRef.current = initialVideoId;

      playerRef.current = new window.YT.Player(playerHostRef.current, {
        width: 200,
        height: 113,
        videoId: initialVideoId,
        playerVars: {
          autoplay: 1,
          mute: 0,
          playsinline: 1,
          controls: 0,
          rel: 0,
          modestbranding: 1,
          enablejsapi: 1,
          origin: typeof window !== 'undefined' ? window.location.origin : '',
        },
        events: {
          onReady: ({ target }) => {
            if (cancelled) return;
            readyRef.current = true;
            playerRef.current = target;
            if (shouldPlayRef.current) {
              startActivePlayback(false);
            }
          },
          onStateChange: (event) => {
            if (cancelled) return;
            const player = event.target ?? playerRef.current;
            const muted =
              player && typeof player.isMuted === 'function' ? player.isMuted() : false;

            if (event.data === 1 && !muted) {
              clearTimers();
              updatePlaying(true);
            } else if (event.data === 0 && shouldPlayRef.current) {
              try {
                player?.seekTo(0, true);
                player?.playVideo();
              } catch {
                // ignore
              }
            } else if (event.data === 2) {
              updatePlaying(false);
            }
          },
          onError: () => {
            if (cancelled) return;
            if (activeDeckRef.current === 'vocal' && shouldPlayRef.current) {
              switchToInstrumental();
            }
          },
        },
      });
    };

    if (window.YT?.Player) {
      mountPlayer();
    } else {
      const existing = document.querySelector<HTMLScriptElement>(
        'script[src="https://www.youtube.com/iframe_api"]'
      );
      if (!existing) {
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        document.body.appendChild(script);
      }
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prev?.();
        mountPlayer();
      };
    }

    return () => {
      cancelled = true;
      clearTimers();
      readyRef.current = false;
      try {
        playerRef.current?.destroy();
      } catch {
        // ignore
      }
      playerRef.current = null;
    };
  }, [clearTimers, startActivePlayback, switchToInstrumental, updatePlaying]);

  return (
    <div
      aria-hidden="true"
      className="fixed bottom-0 right-0 w-[200px] h-[113px] opacity-[0.002] pointer-events-none overflow-hidden z-[70]"
    >
      <div ref={playerHostRef} id="yt-soundtrack-player" className="w-[200px] h-[113px]" />
    </div>
  );
});

SoundtrackPlayer.displayName = 'SoundtrackPlayer';
