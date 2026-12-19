import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { ExternalLink, AlertTriangle, Pause, Play, Maximize2, Volume2, VolumeX } from 'lucide-react';
import { ApprovedYouTubeVideo, GameSettings, Language } from '../types/game';
import { formatVideoDuration } from '../game/rules';

export interface PersistentYouTubeStageHandle {
  play: () => void;
  pause: () => void;
  togglePlayPause: () => void;
  stopAndDestroy: () => void;
}

export interface PersistentYouTubeSlotRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface YTPlayerInstance {
  playVideo?: () => void;
  pauseVideo?: () => void;
  stopVideo?: () => void;
  mute?: () => void;
  unMute?: () => void;
  setVolume?: (volume: number) => void;
  getDuration?: () => number;
  getPlayerState?: () => number;
  loadVideoById?: (videoId: string) => void;
  destroy?: () => void;
}

interface YTNamespace {
  Player: new (
    el: HTMLElement | string,
    opts: {
      videoId: string;
      width?: string | number;
      height?: string | number;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (ev: { target: YTPlayerInstance }) => void;
        onStateChange?: (ev: { data: number; target: YTPlayerInstance }) => void;
        onError?: (ev: { data: number }) => void;
      };
    },
  ) => YTPlayerInstance;
  PlayerState?: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
    __lgYtApiQueue?: (() => void)[];
    __lgYtApiRequested?: boolean;
  }
}

function loadYouTubeIframeApi(): Promise<YTNamespace | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.YT && typeof window.YT.Player === 'function') {
    return Promise.resolve(window.YT);
  }
  return new Promise((resolve) => {
    window.__lgYtApiQueue = window.__lgYtApiQueue || [];
    window.__lgYtApiQueue.push(() => resolve(window.YT ?? null));

    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      try {
        prevReady?.();
      } catch {
        // ignore previous handler failure
      }
      const q = window.__lgYtApiQueue || [];
      window.__lgYtApiQueue = [];
      q.forEach((cb) => cb());
    };

    if (!window.__lgYtApiRequested) {
      window.__lgYtApiRequested = true;
      const existingScript = document.querySelector('script[src*="youtube.com/iframe_api"]');
      if (!existingScript) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        tag.async = true;
        tag.onerror = () => {
          const q = window.__lgYtApiQueue || [];
          window.__lgYtApiQueue = [];
          q.forEach((cb) => cb());
        };
        document.head.appendChild(tag);
      }
    }

    // Safety timeout in offline environments so UI still shows playable card / fallback link cleanly
    window.setTimeout(() => {
      if (!window.YT?.Player) {
        const q = window.__lgYtApiQueue || [];
        window.__lgYtApiQueue = [];
        q.forEach((cb) => cb());
      }
    }, 5000);
  });
}

interface PersistentYouTubeStageProps {
  video: ApprovedYouTubeVideo | null;
  slotRect: PersistentYouTubeSlotRect | null;
  settings: GameSettings;
  lang: Language;
  isPlaying: boolean;
  onPlaybackChange: (playing: boolean) => void;
  onDurationResolved?: (videoId: string, durationSec: number) => void;
  onErrorChange?: (errorMsg: string | null) => void;
}

export const PersistentYouTubeStage = forwardRef<PersistentYouTubeStageHandle, PersistentYouTubeStageProps>(
  function PersistentYouTubeStage(
    {
      video,
      slotRect,
      settings,
      lang,
      isPlaying,
      onPlaybackChange,
      onDurationResolved,
      onErrorChange,
    },
    ref,
  ) {
    const isAr = lang === 'ar';
    const hostContainerRef = useRef<HTMLDivElement | null>(null);
    const playerMountRef = useRef<HTMLDivElement | null>(null);
    const playerRef = useRef<YTPlayerInstance | null>(null);
    const activeVideoIdRef = useRef<string | null>(null);
    const [embedError, setEmbedError] = useState<string | null>(null);
    const [apiReady, setApiReady] = useState<boolean>(
      () => typeof window !== 'undefined' && Boolean(window.YT?.Player),
    );

    const onPlaybackChangeRef = useRef(onPlaybackChange);
    onPlaybackChangeRef.current = onPlaybackChange;
    const onDurationResolvedRef = useRef(onDurationResolved);
    onDurationResolvedRef.current = onDurationResolved;
    const onErrorChangeRef = useRef(onErrorChange);
    onErrorChangeRef.current = onErrorChange;
    const settingsRef = useRef(settings);
    settingsRef.current = settings;

    const destroyPlayer = () => {
      if (playerRef.current) {
        try {
          playerRef.current.stopVideo?.();
          playerRef.current.mute?.();
          playerRef.current.destroy?.();
        } catch {
          // ignore YouTube API teardown exceptions
        }
        playerRef.current = null;
      }
      if (playerMountRef.current) {
        playerMountRef.current.innerHTML = '';
      }
      activeVideoIdRef.current = null;
    };

    useImperativeHandle(ref, () => ({
      play: () => {
        if (!playerRef.current) return;
        try {
          playerRef.current.playVideo?.();
          onPlaybackChangeRef.current(true);
        } catch {
          // ignore
        }
      },
      pause: () => {
        if (!playerRef.current) return;
        try {
          playerRef.current.pauseVideo?.();
          onPlaybackChangeRef.current(false);
        } catch {
          // ignore
        }
      },
      togglePlayPause: () => {
        if (!playerRef.current) return;
        try {
          const state = playerRef.current.getPlayerState?.();
          const playingState = window.YT?.PlayerState?.PLAYING ?? 1;
          if (state === playingState || isPlaying) {
            playerRef.current.pauseVideo?.();
            onPlaybackChangeRef.current(false);
          } else {
            playerRef.current.playVideo?.();
            onPlaybackChangeRef.current(true);
          }
        } catch {
          // ignore
        }
      },
      stopAndDestroy: () => {
        destroyPlayer();
        setEmbedError(null);
        onErrorChangeRef.current?.(null);
        onPlaybackChangeRef.current(false);
      },
    }));

    // Load or switch active video in the singleton YT.Player
    useEffect(() => {
      let cancelled = false;
      if (!video) {
        destroyPlayer();
        setEmbedError(null);
        onErrorChangeRef.current?.(null);
        onPlaybackChangeRef.current(false);
        return;
      }

      setEmbedError(null);
      onErrorChangeRef.current?.(null);

      void loadYouTubeIframeApi().then((YT) => {
        if (cancelled) return;
        if (!YT || typeof YT.Player !== 'function') {
          setApiReady(false);
          return;
        }
        setApiReady(true);

        if (playerRef.current && activeVideoIdRef.current !== video.videoId) {
          try {
            playerRef.current.loadVideoById?.(video.videoId);
            activeVideoIdRef.current = video.videoId;
            onPlaybackChangeRef.current(true);
            return;
          } catch {
            destroyPlayer();
          }
        }

        if (playerRef.current && activeVideoIdRef.current === video.videoId) {
          return;
        }

        if (!playerMountRef.current) return;
        playerMountRef.current.innerHTML = '';
        const targetEl = document.createElement('div');
        targetEl.style.width = '100%';
        targetEl.style.height = '100%';
        playerMountRef.current.appendChild(targetEl);

        activeVideoIdRef.current = video.videoId;
        const player = new YT.Player(targetEl, {
          videoId: video.videoId,
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: 1,
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            fs: 1,
            enablejsapi: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (ev) => {
              if (cancelled) return;
              const s = settingsRef.current;
              try {
                if (s.muted) ev.target.mute?.();
                else ev.target.unMute?.();
                ev.target.setVolume?.(Math.round((s.masterVolume ?? 0.7) * 100));
                const dur = ev.target.getDuration?.() ?? 0;
                if (dur > 0) {
                  onDurationResolvedRef.current?.(video.videoId, Math.round(dur));
                }
                ev.target.playVideo?.();
                onPlaybackChangeRef.current(true);
              } catch {
                // ignore
              }
            },
            onStateChange: (ev) => {
              if (cancelled) return;
              const playingCode = window.YT?.PlayerState?.PLAYING ?? 1;
              const pausedCode = window.YT?.PlayerState?.PAUSED ?? 2;
              const endedCode = window.YT?.PlayerState?.ENDED ?? 0;
              if (ev.data === playingCode) {
                onPlaybackChangeRef.current(true);
                const dur = ev.target.getDuration?.() ?? 0;
                if (dur > 0) {
                  onDurationResolvedRef.current?.(video.videoId, Math.round(dur));
                }
              } else if (ev.data === pausedCode || ev.data === endedCode) {
                onPlaybackChangeRef.current(false);
              }
            },
            onError: (ev) => {
              if (cancelled) return;
              const code = ev.data;
              const msg =
                code === 101 || code === 150
                  ? isAr
                    ? 'مالك هذا الفيديو قيّد التشغيل المضمن خارج يوتيوب. يمكنك فتحه مباشرة على YouTube.'
                    : 'Embedding is restricted by the video owner (YouTube error ' + code + '). Open directly on YouTube:'
                  : isAr
                    ? 'تعذر تشغيل هذا الفيديو داخل الإطار المضمن. جرب فتحه على YouTube.'
                    : 'Unable to play this video in embedded mode (error ' + code + '). Try opening on YouTube:';
              setEmbedError(msg);
              onErrorChangeRef.current?.(msg);
              onPlaybackChangeRef.current(false);
            },
          },
        });
        playerRef.current = player;
      });

      return () => {
        cancelled = true;
      };
    }, [video?.videoId, isAr]);

    // Sync game volume / mute state into live YouTube player
    useEffect(() => {
      if (!playerRef.current) return;
      try {
        if (settings.muted) playerRef.current.mute?.();
        else playerRef.current.unMute?.();
        playerRef.current.setVolume?.(Math.round((settings.masterVolume ?? 0.7) * 100));
      } catch {
        // ignore
      }
    }, [settings.muted, settings.masterVolume]);

    // Sync OS / Browser MediaSession metadata for background playback integration
    useEffect(() => {
      if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
      try {
        if (!video) {
          navigator.mediaSession.metadata = null;
          navigator.mediaSession.playbackState = 'none';
          return;
        }
        if (typeof MediaMetadata !== 'undefined') {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: video.title,
            artist: video.authorName || 'YouTube',
            album: 'LIFE GAMER YouTube',
            artwork: [{ src: video.thumbnail, sizes: '480x360', type: 'image/jpeg' }],
          });
        }
        navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
        navigator.mediaSession.setActionHandler('play', () => {
          playerRef.current?.playVideo?.();
          onPlaybackChangeRef.current(true);
        });
        navigator.mediaSession.setActionHandler('pause', () => {
          playerRef.current?.pauseVideo?.();
          onPlaybackChangeRef.current(false);
        });
        navigator.mediaSession.setActionHandler('stop', () => {
          destroyPlayer();
          onPlaybackChangeRef.current(false);
        });
      } catch {
        // MediaSession unsupported in headless or restricted contexts
      }
    }, [video, isPlaying]);

    // Clean teardown on unmount
    useEffect(() => {
      return () => {
        destroyPlayer();
      };
    }, []);

    if (!video) return null;

    const isVisible = Boolean(slotRect && slotRect.width > 20 && slotRect.height > 20);
    const durLabel = video.durationLabel || formatVideoDuration(video.durationSec);

    return (
      <div
        ref={hostContainerRef}
        data-testid="persistent-youtube-stage"
        data-playing={isPlaying ? 'true' : 'false'}
        data-visible={isVisible ? 'true' : 'false'}
        style={
          isVisible && slotRect
            ? {
                position: 'fixed',
                left: `${slotRect.left}px`,
                top: `${slotRect.top}px`,
                width: `${slotRect.width}px`,
                height: `${slotRect.height}px`,
                zIndex: 42,
                opacity: 1,
                pointerEvents: 'auto',
              }
            : {
                // Keep off-screen rather than display:none so browser audio keeps playing uninterrupted
                position: 'fixed',
                left: '-9999px',
                top: '-9999px',
                width: '320px',
                height: '180px',
                zIndex: -1,
                opacity: 0.01,
                pointerEvents: 'none',
              }
        }
        className="bg-black rounded-t-xl overflow-hidden flex flex-col"
      >
        {/* Official YouTube IFrame API mount container (imperative-only, never contains React children) */}
        <div className="w-full h-full relative flex-1 bg-black">
          <div
            ref={playerMountRef}
            className="w-full h-full"
            style={{ display: apiReady ? 'block' : 'none' }}
          />
          {!apiReady && (
            <iframe
              key={`fallback_${video.videoId}`}
              title={video.title}
              src={video.embedUrl}
              className="w-full h-full border-0 bg-black"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            />
          )}
        </div>

        {/* Embed restriction overlay */}
        {embedError && isVisible && (
          <div
            data-testid="youtube-embed-error"
            className="absolute inset-0 z-20 bg-slate-950/95 flex flex-col items-center justify-center p-4 text-center gap-3"
          >
            <AlertTriangle className="w-8 h-8 text-amber-400" />
            <div className="text-xs font-semibold text-white max-w-sm">{embedError}</div>
            <a
              href={video.watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              {isAr ? 'فتح على YouTube' : 'Open on YouTube'}
            </a>
          </div>
        )}

        {/* Quick fullscreen / playback control strip in top-right when visible */}
        {isVisible && !embedError && (
          <div className="absolute top-2 right-2 z-10 flex items-center gap-1.5">
            {durLabel && (
              <span className="px-2 py-0.5 rounded bg-black/75 border border-white/15 text-[10px] font-mono-num text-white">
                {durLabel}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                if (isPlaying) {
                  playerRef.current?.pauseVideo?.();
                  onPlaybackChange(false);
                } else {
                  playerRef.current?.playVideo?.();
                  onPlaybackChange(true);
                }
              }}
              aria-label={isPlaying ? 'Pause YouTube' : 'Play YouTube'}
              className="px-2 py-1 rounded bg-black/80 hover:bg-red-600 border border-white/15 text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 fill-current" />}
            </button>
            <button
              type="button"
              onClick={() => {
                const el = hostContainerRef.current;
                if (!el) return;
                if (document.fullscreenElement === el) {
                  void document.exitFullscreen().catch(() => {});
                } else {
                  void el.requestFullscreen?.().catch(() => {});
                }
              }}
              aria-label={isAr ? 'ملء الشاشة' : 'Fullscreen video'}
              className="px-2 py-1 rounded bg-black/80 hover:bg-red-600 border border-white/15 text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer"
            >
              <Maximize2 className="w-3 h-3" />
            </button>
            <span className="px-1.5 py-1 rounded bg-black/75 border border-white/15 text-slate-200">
              {settings.muted ? <VolumeX className="w-3 h-3 text-rose-400" /> : <Volume2 className="w-3 h-3 text-emerald-400" />}
            </span>
          </div>
        )}
      </div>
    );
  },
);
