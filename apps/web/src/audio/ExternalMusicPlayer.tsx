import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Disc3, ExternalLink, Pause, Play } from 'lucide-react';
import { LOFI_TRACKS } from '@cafe3d/shared';
import { setRoomMusic, toggleRoomMusicPlay } from '../network/socketClient';
import { useCafeStore } from '../store/useCafeStore';

interface YTPlayerInstance {
  destroy: () => void;
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  setVolume: (volume: number) => void;
  loadVideoById: (opts: { videoId: string; startSeconds?: number }) => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: HTMLElement | string,
        opts: {
          height?: string | number;
          width?: string | number;
          videoId: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (e: { target: YTPlayerInstance }) => void;
          };
        }
      ) => YTPlayerInstance;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<void> | null = null;

function ensureYouTubeApiLoaded(): Promise<void> {
  if (window.YT?.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<void>((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve();
    };
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.async = true;
    document.head.appendChild(tag);
  });
  return ytApiPromise;
}

/**
 * Persistent floating mini-player for synced Spotify Embeds & YouTube IFrame API.
 * Stays mounted outside panels so music never stops when you close HUD drawers!
 */
export function ExternalMusicPlayer() {
  const joined = useCafeStore((s) => s.joined);
  const music = useCafeStore((s) => s.music);
  const serverTimeOffsetMs = useCafeStore((s) => s.serverTimeOffsetMs);
  const musicVolume = useCafeStore((s) => s.volumes.music);

  const [minimized, setMinimized] = useState(false);
  const ytContainerRef = useRef<HTMLDivElement>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const ytLoadedVideoRef = useRef<string | null>(null);

  const isExternal = joined && (music.source === 'spotify' || music.source === 'youtube') && Boolean(music.embedId);

  // Sync YouTube IFrame Player lifecycle & room timestamp
  useEffect(() => {
    if (!joined || music.source !== 'youtube' || !music.embedId) {
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // ignore
        }
        ytPlayerRef.current = null;
        ytLoadedVideoRef.current = null;
      }
      return;
    }

    let cancelled = false;
    const videoId = music.embedId;
    const serverNow = Date.now() + serverTimeOffsetMs;
    const offsetSec = Math.max(0, Math.floor((serverNow - music.startedAtServerMs) / 1000));

    void ensureYouTubeApiLoaded().then(() => {
      if (cancelled || !ytContainerRef.current || !window.YT?.Player) return;

      if (ytPlayerRef.current && ytLoadedVideoRef.current === videoId) {
        ytPlayerRef.current.setVolume(Math.round(musicVolume * 100));
        if (music.isPlaying) {
          ytPlayerRef.current.playVideo();
        } else {
          ytPlayerRef.current.pauseVideo();
        }
        return;
      }

      if (ytPlayerRef.current) {
        ytLoadedVideoRef.current = videoId;
        ytPlayerRef.current.loadVideoById({ videoId, startSeconds: offsetSec });
        ytPlayerRef.current.setVolume(Math.round(musicVolume * 100));
        if (!music.isPlaying) {
          ytPlayerRef.current.pauseVideo();
        }
        return;
      }

      // Mount a dedicated child div for YT.Player so React doesn't conflict with iframe replacement
      ytContainerRef.current.innerHTML = '';
      const mountEl = document.createElement('div');
      ytContainerRef.current.appendChild(mountEl);
      ytLoadedVideoRef.current = videoId;

      ytPlayerRef.current = new window.YT.Player(mountEl, {
        width: '100%',
        height: '158',
        videoId,
        playerVars: {
          autoplay: music.isPlaying ? 1 : 0,
          start: offsetSec,
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
        },
        events: {
          onReady: (e) => {
            e.target.setVolume(Math.round(useCafeStore.getState().volumes.music * 100));
            if (useCafeStore.getState().music.isPlaying) {
              e.target.playVideo();
            }
          },
        },
      });
    });

    return () => {
      cancelled = true;
    };
  }, [joined, music.source, music.embedId, music.isPlaying, music.startedAtServerMs, serverTimeOffsetMs]);

  // Live volume mixer updates for YouTube
  useEffect(() => {
    if (music.source === 'youtube' && ytPlayerRef.current) {
      try {
        ytPlayerRef.current.setVolume(Math.round(musicVolume * 100));
      } catch {
        // ignore before player ready
      }
    }
  }, [musicVolume, music.source]);

  if (!isExternal || !music.embedId) return null;

  const isSpotify = music.source === 'spotify';

  return (
    <div className="fixed right-3 top-16 z-30 w-[290px] overflow-hidden rounded-2xl border border-emerald-200/20 bg-[#141f17]/92 text-amber-50 shadow-2xl backdrop-blur-xl sm:right-4 sm:w-[320px]">
      {/* Mini-player header bar */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3 py-2 text-xs">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="text-sm">{isSpotify ? '🎧' : '▶️'}</span>
          <span className="truncate font-semibold text-emerald-100">
            {music.label || (isSpotify ? 'Spotify' : 'YouTube')}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {!isSpotify && (
            <button
              onClick={() => toggleRoomMusicPlay(!music.isPlaying)}
              title={music.isPlaying ? 'Tạm dừng cả phòng' : 'Phát tiếp cả phòng'}
              className="rounded-lg bg-white/10 p-1 text-amber-100 transition hover:bg-white/20"
            >
              {music.isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
          )}
          {music.externalUrl && (
            <a
              href={music.externalUrl}
              target="_blank"
              rel="noreferrer"
              title="Mở link gốc"
              className="rounded-lg bg-white/10 p-1 text-amber-100/80 transition hover:bg-white/20"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          <button
            onClick={() => setRoomMusic(LOFI_TRACKS[0].id, true)}
            title="Quay lại nhạc Lofi mặc định"
            className="rounded-lg bg-amber-500/20 px-2 py-1 text-[10px] font-semibold text-amber-200 transition hover:bg-amber-500/35"
          >
            <span className="flex items-center gap-1">
              <Disc3 className="h-3 w-3" />
              Lofi
            </span>
          </button>
          <button
            onClick={() => setMinimized((v) => !v)}
            title={minimized ? 'Mở rộng trình phát' : 'Thu gọn (vẫn phát nhạc)'}
            className="rounded-lg bg-white/10 p-1 text-amber-100/80 transition hover:bg-white/20"
          >
            {minimized ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Embedded Player Area (kept mounted with CSS height:0 when minimized so audio keeps playing!) */}
      <div
        className={`transition-all duration-200 ${
          minimized ? 'pointer-events-none h-0 overflow-hidden opacity-0' : 'p-2 opacity-100'
        }`}
      >
        {isSpotify ? (
          <>
            <iframe
              key={music.embedId}
              title="Spotify Player"
              src={`https://open.spotify.com/embed/${music.embedId}?utm_source=generator&theme=0`}
              width="100%"
              height="152"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              className="rounded-xl border-0"
            />
            <p className="mt-1.5 px-1 text-[10px] leading-snug text-emerald-200/65">
              Bấm nút Play trên khung Spotify để nghe chung (đăng nhập Spotify trên trình duyệt để nghe trọn bài).
            </p>
          </>
        ) : (
          <>
            <div ref={ytContainerRef} className="overflow-hidden rounded-xl bg-black/50" />
            <p className="mt-1.5 px-1 text-[10px] leading-snug text-emerald-200/65">
              Đang đồng bộ thời gian phát YouTube với cả phòng · Chỉnh âm lượng trong mục Lofi & Trời.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
