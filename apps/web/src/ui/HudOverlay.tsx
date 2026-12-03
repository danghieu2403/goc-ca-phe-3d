import { useEffect, useRef, useState } from 'react';
import {
  Armchair,
  Check,
  CloudRain,
  Coffee,
  Copy,
  Eye,
  Gamepad2,
  Glasses,
  Megaphone,
  MessageCircle,
  Mic,
  MicOff,
  Moon,
  Music,
  Pause,
  Play,
  QrCode,
  Send,
  Smile,
  Sun,
  Sunset,
  User,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ACTIVITY_CATALOG,
  ACTIVITY_LIST,
  BAR_ORDER_POINT,
  DRINK_CATALOG,
  EMOTE_LIST,
  EXTERNAL_MUSIC_PRESETS,
  HAIR_COLORS,
  HAIR_STYLES,
  LOFI_TRACKS,
  SHIRT_COLORS,
  SKIN_COLORS,
  SPATIAL_VOICE_MAX_DIST,
  WEATHER_CATALOG,
  parseExternalMusicUrl,
  type DrinkType,
  type WeatherMode,
} from '@cafe3d/shared';
import { spatialVoiceManager } from '../audio/spatialVoiceManager';
import {
  changeActivity,
  changeDrink,
  requestStand,
  sendChatMessage,
  sendEmote,
  setExternalMusic,
  setRoomMusic,
  setRoomWeather,
  toggleRoomMusicPlay,
  updateMyAvatar,
} from '../network/socketClient';
import { runtimeRefs } from '../store/runtimeRefs';
import { useCafeStore } from '../store/useCafeStore';
import { InviteQrModal, getPublicShareUrl } from './InviteQrModal';
import { MobileJoystick } from './MobileJoystick';

function WeatherIcon({ weather, className = 'h-4 w-4' }: { weather: WeatherMode; className?: string }) {
  if (weather === 'sunny') return <Sun className={className} />;
  if (weather === 'sunset') return <Sunset className={className} />;
  if (weather === 'night') return <Moon className={className} />;
  return <CloudRain className={className} />;
}

export function HudOverlay() {
  const joined = useCafeStore((s) => s.joined);
  const roomId = useCafeStore((s) => s.roomId);
  const myId = useCafeStore((s) => s.myId);
  const hostId = useCafeStore((s) => s.hostId);
  const maxPlayers = useCafeStore((s) => s.maxPlayers);
  const players = useCafeStore((s) => s.players);
  const weather = useCafeStore((s) => s.weather);
  const music = useCafeStore((s) => s.music);
  const messages = useCafeStore((s) => s.messages);
  const unreadChatCount = useCafeStore((s) => s.unreadChatCount);
  const toasts = useCafeStore((s) => s.toasts);
  const activePanel = useCafeStore((s) => s.activePanel);
  const isMuted = useCafeStore((s) => s.isMuted);
  const isSpeaking = useCafeStore((s) => s.isSpeaking);
  const isBroadcasting = useCafeStore((s) => s.isBroadcasting);
  const mutedPeers = useCafeStore((s) => s.mutedPeers);
  const volumes = useCafeStore((s) => s.volumes);
  const profile = useCafeStore((s) => s.profile);
  const mobileJoystickEnabled = useCafeStore((s) => s.mobileJoystickEnabled);
  const cameraMode = useCafeStore((s) => s.cameraMode);
  const nearBar = useCafeStore((s) => s.nearBar);

  const togglePanel = useCafeStore((s) => s.togglePanel);
  const setActivePanel = useCafeStore((s) => s.setActivePanel);
  const pushToast = useCafeStore((s) => s.pushToast);
  const toggleMutePeer = useCafeStore((s) => s.toggleMutePeer);
  const setVolume = useCafeStore((s) => s.setVolume);
  const setAvatarPatch = useCafeStore((s) => s.setAvatarPatch);
  const setProfile = useCafeStore((s) => s.setProfile);
  const setMobileJoystickEnabled = useCafeStore((s) => s.setMobileJoystickEnabled);
  const toggleCameraMode = useCafeStore((s) => s.toggleCameraMode);

  const [copied, setCopied] = useState(false);
  const [showEmotes, setShowEmotes] = useState(false);
  const [chatText, setChatText] = useState('');
  const [musicLinkInput, setMusicLinkInput] = useState('');
  const [peerDistances, setPeerDistances] = useState<Record<string, number>>({});
  const chatInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const myPlayer = myId ? players[myId] : null;
  const playerList = Object.values(players);
  const activeBroadcasters = playerList.filter((p) => p.isBroadcasting && !p.isMuted);
  const currentTrack = LOFI_TRACKS.find((t) => t.id === music.trackId) ?? LOFI_TRACKS[0];
  const musicDisplayTitle =
    music.source === 'lofi'
      ? currentTrack.title
      : music.label || (music.source === 'spotify' ? 'Spotify' : 'YouTube');

  // Auto-scroll chat
  useEffect(() => {
    if (activePanel === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      chatInputRef.current?.focus();
    }
  }, [activePanel, messages.length]);

  // Periodically update spatial distances when Players drawer is open
  useEffect(() => {
    if (activePanel !== 'players') return;
    const update = () => {
      const [lx, , lz] = runtimeRefs.localPos;
      const next: Record<string, number> = {};
      for (const p of Object.values(useCafeStore.getState().players)) {
        if (p.id === myId) continue;
        const pos = runtimeRefs.remoteLivePos[p.id] ?? p.position;
        next[p.id] = Math.hypot(pos[0] - lx, pos[2] - lz);
      }
      setPeerDistances(next);
    };
    update();
    const id = setInterval(update, 400);
    return () => clearInterval(id);
  }, [activePanel, myId]);

  // Keyboard shortcuts when inside the café
  useEffect(() => {
    if (!joined) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (e.key === 'Escape') {
        setActivePanel(null);
        setShowEmotes(false);
        return;
      }
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'Enter') {
        e.preventDefault();
        setActivePanel('chat');
      } else if (e.key.toLowerCase() === 'm') {
        void spatialVoiceManager.toggleMicrophone();
      } else if (e.key.toLowerCase() === 'b') {
        void spatialVoiceManager.toggleBroadcast();
      } else if (e.key.toLowerCase() === 'v') {
        toggleCameraMode();
      } else if (['1', '2', '3', '4', '5'].includes(e.key)) {
        const em = EMOTE_LIST[Number(e.key) - 1];
        if (em) sendEmote(em.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [joined, setActivePanel, toggleCameraMode]);

  if (!joined) return null;

  const handleCopyInviteLink = async () => {
    const shareUrl = getPublicShareUrl(roomId);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      pushToast('Đã sao chép link mời! Gửi cho bạn bè để vào cùng bàn nhé ☕');
      setTimeout(() => setCopied(false), 2200);
    } catch {
      pushToast(`Link phòng: ${shareUrl}`);
    }
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    sendChatMessage(chatText);
    setChatText('');
  };

  return (
    <>
      {/* ================= TOP BAR ================= */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-2 p-3 sm:p-4">
        {/* Top-Left: Room info + Copy Link + Guest Count */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-2xl border border-amber-200/15 bg-[#1b130f]/80 px-3 py-2 text-xs text-amber-100 shadow-lg backdrop-blur-md">
            <Coffee className="h-4 w-4 text-amber-400" />
            <span className="font-bold tracking-tight">#{roomId}</span>
            <button
              onClick={handleCopyInviteLink}
              className="ml-1 inline-flex items-center gap-1 rounded-xl bg-amber-500/20 px-2.5 py-1 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-500/35 active:scale-95"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Đã copy' : 'Mời bạn'}</span>
            </button>
            <button
              onClick={() => togglePanel('qr')}
              title="Hiện mã QR mời bạn bè quét vào phòng"
              className={`inline-flex items-center gap-1 rounded-xl px-2 py-1 text-[11px] font-semibold transition active:scale-95 ${
                activePanel === 'qr'
                  ? 'bg-emerald-500 text-[#0c1d13]'
                  : 'bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/35'
              }`}
            >
              <QrCode className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">QR</span>
            </button>
          </div>

          <button
            onClick={() => togglePanel('players')}
            className={`flex items-center gap-1.5 rounded-2xl border px-3 py-2 text-xs font-semibold shadow-lg backdrop-blur-md transition ${
              activePanel === 'players'
                ? 'border-amber-400/60 bg-amber-500/25 text-amber-100'
                : 'border-amber-200/15 bg-[#1b130f]/80 text-amber-100/90 hover:bg-[#2a1f19]/90'
            }`}
          >
            <Users className="h-3.5 w-3.5 text-emerald-300" />
            <span>
              {playerList.length}/{maxPlayers}
            </span>
          </button>
        </div>

        {/* Top-Right: Weather & Lofi Status Pill */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={() => togglePanel('env')}
            className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-xs font-medium shadow-lg backdrop-blur-md transition ${
              activePanel === 'env'
                ? 'border-amber-400/60 bg-amber-500/25 text-amber-100'
                : 'border-amber-200/15 bg-[#1b130f]/80 text-amber-100/90 hover:bg-[#2a1f19]/90'
            }`}
          >
            <WeatherIcon weather={weather} className="h-3.5 w-3.5 text-amber-300" />
            <span className="hidden sm:inline">{WEATHER_CATALOG[weather].label}</span>
            <span className="text-amber-200/30">·</span>
            <Music
              className={`h-3.5 w-3.5 ${
                music.isPlaying ? 'animate-pulse text-emerald-300' : 'text-amber-200/50'
              }`}
            />
            <span className="hidden max-w-[140px] truncate md:inline">{musicDisplayTitle}</span>
          </button>

          <button
            onClick={() => {
              toggleCameraMode();
              pushToast(
                cameraMode === 'third'
                  ? 'Chuyển sang Góc nhìn thứ nhất 360° (Kéo chuột để nhìn xung quanh)'
                  : 'Chuyển sang Góc nhìn thứ ba 360° (Kéo chuột để xoay quanh quán)'
              );
            }}
            title="Đổi góc nhìn 360° (Thứ 3 / Thứ nhất — Phím V)"
            className={`flex items-center gap-1.5 rounded-2xl border px-3 py-2 text-xs font-semibold shadow-lg backdrop-blur-md transition ${
              cameraMode === 'first'
                ? 'border-emerald-300/70 bg-emerald-800/85 text-emerald-50'
                : 'border-emerald-200/15 bg-[#152018]/85 text-amber-100/90 hover:bg-[#1e2d22]/90'
            }`}
          >
            <Eye className="h-3.5 w-3.5 text-amber-300" />
            <span className="hidden md:inline">
              {cameraMode === 'first' ? 'Nhập vai 360°' : 'Góc nhìn 360°'}
            </span>
          </button>

          <button
            onClick={() => togglePanel('avatar')}
            title="Đổi nhân vật"
            className={`flex h-9 w-9 items-center justify-center rounded-2xl border shadow-lg backdrop-blur-md transition ${
              activePanel === 'avatar'
                ? 'border-amber-400/60 bg-amber-500/25 text-amber-100'
                : 'border-amber-200/15 bg-[#1b130f]/80 text-amber-100/90 hover:bg-[#2a1f19]/90'
            }`}
          >
            <User className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* ================= ACTIVE MEGAPHONE BANNER & TOASTS ================= */}
      <div className="pointer-events-none fixed left-1/2 top-16 z-40 flex -translate-x-1/2 flex-col items-center gap-1.5 px-3">
        {activeBroadcasters.length > 0 && (
          <div className="animate-bubble-pop flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-amber-950/90 px-3.5 py-1 text-center text-xs font-semibold text-amber-100 shadow-xl backdrop-blur-md">
            <Megaphone className="h-3.5 w-3.5 animate-pulse text-amber-300" />
            <span>
              {activeBroadcasters.length === 1
                ? `${activeBroadcasters[0].id === myId ? 'Bạn' : activeBroadcasters[0].name} đang phát Loa toàn thuyền`
                : `${activeBroadcasters.map((b) => (b.id === myId ? 'Bạn' : b.name)).join(', ')} đang phát Loa toàn thuyền`}
            </span>
          </div>
        )}
        {toasts.map((t) => (
          <div
            key={t.id}
            className="animate-bubble-pop rounded-full border border-amber-300/25 bg-[#1e1510]/90 px-4 py-1.5 text-center text-xs font-medium text-amber-100 shadow-xl backdrop-blur-md"
          >
            {t.text}
          </div>
        ))}
      </div>

      {/* ================= SIDE DRAWERS ================= */}
      {/* 1. Chat Drawer */}
      {activePanel === 'chat' && (
        <div className="fixed bottom-24 left-3 right-3 z-30 flex max-h-[55vh] flex-col rounded-3xl border border-amber-200/20 bg-[#141f17]/96 shadow-2xl sm:left-4 sm:right-auto sm:w-88">
          <div className="flex items-center justify-between border-b border-amber-200/10 px-4 py-2.5">
            <span className="flex items-center gap-1.5 text-xs font-bold text-amber-100">
              <MessageCircle className="h-3.5 w-3.5 text-amber-400" />
              Trò chuyện trong quán
            </span>
            <button
              onClick={() => setActivePanel(null)}
              className="rounded-lg p-1 text-amber-200/60 hover:bg-white/10 hover:text-amber-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="cafe-scroll flex-1 space-y-2 overflow-y-auto px-3.5 py-3 text-xs">
            {messages.length === 0 && (
              <p className="py-6 text-center text-amber-200/45">
                Chưa có tin nhắn nào. Gửi lời chào đến mọi người nhé!
              </p>
            )}
            {messages.map((m) =>
              m.playerId === null ? (
                <div key={m.id} className="text-center text-[11px] italic text-amber-300/65">
                  {m.text}
                </div>
              ) : (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.playerId === myId ? 'items-end' : 'items-start'}`}
                >
                  <span className="mb-0.5 px-1 text-[10px] font-semibold text-amber-200/65">
                    {m.name}
                  </span>
                  <div
                    className={`max-w-[85%] break-words rounded-2xl px-3 py-1.5 leading-relaxed ${
                      m.playerId === myId
                        ? 'bg-amber-500/90 font-medium text-[#21130b]'
                        : 'bg-white/10 text-amber-50'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              )
            )}
            <div ref={chatEndRef} />
          </div>

          <form onSubmit={handleChatSubmit} className="flex gap-2 border-t border-amber-200/10 p-2.5">
            <input
              ref={chatInputRef}
              type="text"
              maxLength={160}
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder="Nhắn tin hiện trên đầu nhân vật..."
              className="flex-1 rounded-xl border border-amber-200/15 bg-black/35 px-3 py-2 text-xs text-amber-50 outline-none focus:border-amber-400/60 placeholder:text-amber-200/35"
            />
            <button
              type="submit"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-[#21130b] transition hover:bg-amber-400 active:scale-95"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* 2. Weather, Lofi Music & Audio Mixer Panel */}
      {activePanel === 'env' && (
        <div className="cafe-scroll fixed bottom-24 right-3 left-3 z-30 max-h-[65vh] overflow-y-auto rounded-3xl border border-amber-200/20 bg-[#141f17]/96 p-4 text-amber-50 shadow-2xl sm:left-auto sm:right-4 sm:w-88">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Không gian & Nhạc Lofi
            </span>
            <button
              onClick={() => setActivePanel(null)}
              className="rounded-lg p-1 text-amber-200/60 hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Synced Weather */}
          <div className="mb-4">
            <div className="mb-2 text-[11px] font-semibold text-amber-200/75">
              Thời tiết cả phòng (đồng bộ tất cả mọi người)
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(['sunny', 'sunset', 'night', 'rain'] as WeatherMode[]).map((w) => {
                const active = weather === w;
                return (
                  <button
                    key={w}
                    onClick={() => setRoomWeather(w)}
                    className={`flex flex-col items-center gap-1 rounded-2xl border p-2.5 text-xs font-semibold transition ${
                      active
                        ? 'border-amber-400/70 bg-amber-500/25 text-amber-100'
                        : 'border-white/10 bg-white/5 text-amber-100/70 hover:bg-white/10'
                    }`}
                  >
                    <WeatherIcon weather={w} className="h-5 w-5" />
                    <span>{WEATHER_CATALOG[w].label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Synced Lofi Vinyl Station */}
          <div className="mb-4">
            <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-amber-200/75">
              <span>Đĩa nhạc Lofi có sẵn</span>
              <button
                onClick={() =>
                  music.source === 'lofi'
                    ? setRoomMusic(music.trackId || LOFI_TRACKS[0].id, !music.isPlaying)
                    : toggleRoomMusicPlay(!music.isPlaying)
                }
                className="inline-flex items-center gap-1 rounded-lg bg-amber-500/20 px-2 py-0.5 text-amber-200 hover:bg-amber-500/35"
              >
                {music.isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                {music.isPlaying ? 'Tạm dừng' : 'Phát nhạc'}
              </button>
            </div>
            <div className="space-y-1.5">
              {LOFI_TRACKS.map((t) => {
                const selected = music.source === 'lofi' && music.trackId === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setRoomMusic(t.id, true)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition ${
                      selected
                        ? 'border-amber-400/60 bg-amber-500/20 text-amber-50'
                        : 'border-white/10 bg-white/5 text-amber-100/75 hover:bg-white/10'
                    }`}
                  >
                    <div>
                      <div className="font-semibold">{t.title}</div>
                      <div className="text-[10px] text-amber-200/60">{t.subtitle}</div>
                    </div>
                    {selected && music.isPlaying && (
                      <span className="h-2 w-2 animate-ping rounded-full bg-emerald-400" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Play from Spotify / YouTube Link (Synced for Entire Room!) */}
          <div className="mb-4 rounded-2xl border border-emerald-300/15 bg-black/25 p-3">
            <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-emerald-200/90">
              <span>🎧 Phát nhạc từ Spotify / YouTube</span>
              {music.source !== 'lofi' && (
                <span className="rounded-full bg-emerald-500/25 px-2 py-0.5 text-[10px] text-emerald-200">
                  Đang mở {music.source === 'spotify' ? 'Spotify' : 'YouTube'}
                </span>
              )}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = parseExternalMusicUrl(musicLinkInput);
                if (!parsed) {
                  pushToast('Hãy dán link bài hát/playlist Spotify hoặc video YouTube hợp lệ nhé!');
                  return;
                }
                setExternalMusic(musicLinkInput);
                setMusicLinkInput('');
                setActivePanel(null);
              }}
              className="mb-2 flex gap-1.5"
            >
              <input
                type="text"
                value={musicLinkInput}
                onChange={(e) => setMusicLinkInput(e.target.value)}
                placeholder="Dán link Spotify hoặc YouTube..."
                className="min-w-0 flex-1 rounded-xl border border-emerald-200/15 bg-[#101813] px-2.5 py-1.5 text-xs text-amber-50 outline-none focus:border-emerald-400/60 placeholder:text-amber-200/35"
              />
              <button
                type="submit"
                className="shrink-0 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-[#0c1d13] transition hover:bg-emerald-400 active:scale-95"
              >
                Phát
              </button>
            </form>
            <div className="space-y-1.5">
              {EXTERNAL_MUSIC_PRESETS.map((preset) => {
                const isActivePreset =
                  music.source === preset.source && music.externalUrl === preset.url;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setExternalMusic(preset.url, preset.label);
                      setActivePanel(null);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl border px-2.5 py-1.5 text-left text-[11px] transition ${
                      isActivePreset
                        ? 'border-emerald-400/60 bg-emerald-500/25 text-emerald-50'
                        : 'border-white/10 bg-white/5 text-amber-100/80 hover:bg-white/10'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate font-semibold">{preset.label}</div>
                      <div className="truncate text-[10px] text-amber-200/55">{preset.subtitle}</div>
                    </div>
                    <Play className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Personal Audio Mixer */}
          <div className="space-y-2.5 rounded-2xl border border-amber-200/10 bg-black/25 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-200/80">
              <Volume2 className="h-3.5 w-3.5 text-amber-400" />
              Âm lượng cá nhân (chỉ bạn nghe)
            </div>

            {[
              { key: 'music' as const, label: 'Nhạc Lofi' },
              { key: 'rain' as const, label: 'Tiếng mưa' },
              { key: 'voice' as const, label: 'Giọng nói (3D)' },
            ].map((item) => (
              <div key={item.key} className="flex items-center gap-3 text-[11px]">
                <span className="w-24 text-amber-100/80">{item.label}</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={volumes[item.key]}
                  onChange={(e) => setVolume(item.key, Number(e.target.value))}
                  className="h-1.5 flex-1 cursor-pointer accent-amber-400"
                />
                <span className="w-8 text-right text-amber-200/60">
                  {Math.round(volumes[item.key] * 100)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Drink Menu Panel (Chỉ order được khi lại gần quầy Bar gặp Barista!) */}
      {activePanel === 'drink' && (
        <div className="fixed bottom-24 left-1/2 z-30 w-[92vw] max-w-sm -translate-x-1/2 rounded-3xl border border-emerald-200/20 bg-[#141f17]/96 p-4 text-amber-50 shadow-2xl">
          <div className="mb-3 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
              <Coffee className="h-4 w-4" />
              Quầy Pha Chế — Order với Barista
            </span>
            <button
              onClick={() => setActivePanel(null)}
              className="rounded-lg p-1 text-amber-200/60 hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {!nearBar && (
            <div className="mb-3 space-y-2 rounded-2xl border border-amber-300/30 bg-amber-500/15 p-3 text-xs text-amber-100">
              <p className="leading-snug">
                ☕ Bạn cần đi lại gần <strong>quầy Bar gặp Barista</strong> để order ly nước cầm trên tay!
              </p>
              <button
                onClick={() => {
                  runtimeRefs.walkTarget = {
                    x: BAR_ORDER_POINT[0],
                    z: BAR_ORDER_POINT[1],
                    openDrinkOnArrival: true,
                    createdAt: Date.now(),
                  };
                  setActivePanel(null);
                  pushToast('Đang bước tới quầy Bar gặp Barista để order ☕...');
                }}
                className="w-full rounded-xl bg-amber-500 py-2 text-xs font-bold text-[#1f130b] transition hover:bg-amber-400 active:scale-[0.98]"
              >
                Đi tới quầy Bar order ngay
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(DRINK_CATALOG) as DrinkType[]).map((key) => {
              const item = DRINK_CATALOG[key];
              const active = myPlayer?.drink === key;
              const locked = !nearBar;
              return (
                <button
                  key={key}
                  disabled={locked}
                  onClick={() => {
                    const ok = changeDrink(key);
                    if (ok) {
                      pushToast(`Barista vừa pha cho bạn 1 ly ${item.name} ${item.emoji}`);
                      setActivePanel(null);
                    }
                  }}
                  className={`flex items-center gap-2.5 rounded-2xl border p-3 text-left text-xs transition ${
                    locked
                      ? 'cursor-not-allowed border-white/5 bg-white/[0.03] text-amber-100/40'
                      : active
                      ? 'border-amber-400/70 bg-amber-500/25 font-semibold text-amber-50'
                      : 'border-white/10 bg-white/5 text-amber-100/80 hover:bg-white/10'
                  }`}
                >
                  <span className={`text-2xl ${locked ? 'opacity-45' : ''}`}>{item.emoji}</span>
                  <div className="min-w-0">
                    <div className="truncate font-semibold">{item.name}</div>
                    <div className="text-[10px] text-amber-200/60">
                      {item.isHot ? 'Thức uống ấm' : 'Mát lạnh'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {myPlayer?.drink && (
            <button
              onClick={() => {
                changeDrink(null);
                pushToast('Bạn đã đặt ly nước xuống.');
                setActivePanel(null);
              }}
              className="mt-2.5 w-full rounded-xl border border-white/10 bg-white/5 py-1.5 text-[11px] font-medium text-amber-200/75 transition hover:bg-white/10"
            >
              Đặt ly nước xuống (tay không)
            </button>
          )}
        </div>
      )}

      {/* 3b. Activity Selector Panel (Dùng máy tính / Đọc sách / Viết bài — chỉ dùng khi ngồi ghế) */}
      {activePanel === 'activity' && (
        <div className="fixed bottom-24 left-1/2 z-30 w-[92vw] max-w-md -translate-x-1/2 rounded-3xl border border-emerald-200/20 bg-[#141f17]/96 p-4 text-amber-50 shadow-2xl">
          <div className="mb-3 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
              <span>✨</span>
              <span>Chọn hoạt động tại bàn</span>
            </span>
            <button
              onClick={() => setActivePanel(null)}
              className="rounded-lg p-1 text-amber-200/60 hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {!myPlayer?.seatId && (
            <div className="mb-3 rounded-2xl border border-amber-300/30 bg-amber-500/15 px-3 py-2 text-[11px] font-medium text-amber-100">
              🪑 Hãy click chọn một chiếc ghế tại bàn trước để mở Máy tính, Đọc sách hoặc Viết bài nhé!
            </div>
          )}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ACTIVITY_LIST.map((act) => {
              const isSeatedNow = Boolean(myPlayer?.seatId);
              const locked = !isSeatedNow && act.id !== 'chill';
              const active = (isSeatedNow ? myPlayer?.activity ?? 'chill' : 'chill') === act.id;
              return (
                <button
                  key={act.id}
                  onClick={() => {
                    if (locked) {
                      pushToast('Hãy ngồi vào ghế tại bàn trước khi chọn hoạt động này nhé!');
                      return;
                    }
                    const ok = changeActivity(act.id);
                    if (ok) {
                      pushToast(`Bạn đang chuyển sang: ${act.label} ${act.emoji}`);
                      setActivePanel(null);
                    }
                  }}
                  className={`flex items-center gap-3 rounded-2xl border p-3 text-left text-xs transition ${
                    locked
                      ? 'cursor-not-allowed border-white/5 bg-white/[0.03] text-amber-100/40'
                      : active
                      ? 'border-emerald-400/75 bg-emerald-500/25 font-semibold text-emerald-50 active:scale-[0.98]'
                      : 'border-white/10 bg-white/5 text-amber-100/85 hover:bg-white/10 active:scale-[0.98]'
                  }`}
                >
                  <span className={`text-2xl leading-none ${locked ? 'opacity-45' : ''}`}>
                    {act.emoji}
                  </span>
                  <div className="min-w-0">
                    <div className="font-semibold">{act.label}</div>
                    <div className="mt-0.5 text-[10px] text-amber-200/65">{act.description}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Players & Spatial Audio Distance Drawer */}
      {activePanel === 'players' && (
        <div className="cafe-scroll fixed bottom-24 left-3 right-3 z-30 max-h-[60vh] overflow-y-auto rounded-3xl border border-amber-200/20 bg-[#141f17]/96 p-4 text-amber-50 shadow-2xl sm:left-4 sm:right-auto sm:w-80">
          <div className="mb-3 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
              <Users className="h-4 w-4" />
              Khách trong quán ({playerList.length}/{maxPlayers})
            </span>
            <button
              onClick={() => setActivePanel(null)}
              className="rounded-lg p-1 text-amber-200/60 hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="mb-3 text-[11px] leading-relaxed text-amber-200/70">
            Nói chuyện theo bàn trong phạm vi <strong>{SPATIAL_VOICE_MAX_DIST}m</strong> (xa hơn tự ngắt để mỗi nhóm riêng tư). Bật{' '}
            <strong className="text-amber-300">Loa thuyền</strong> để phát rõ toàn tàu!
          </p>
          <div className="space-y-2">
            {playerList.map((p) => {
              const isMe = p.id === myId;
              const dist = peerDistances[p.id];
              const isPeerMuted = Boolean(mutedPeers[p.id]);
              const isPeerBroadcast = Boolean(p.isBroadcasting && !p.isMuted);
              return (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 font-semibold text-amber-50">
                      <span>{p.drink ? DRINK_CATALOG[p.drink]?.emoji : '🙂'}</span>
                      <span className="truncate">{p.name}</span>
                      {p.id === hostId && <span className="text-[10px]">👑</span>}
                      {isPeerBroadcast && (
                        <span
                          title="Đang phát loa toàn thuyền"
                          className="rounded bg-amber-400/25 px-1.5 py-0.5 text-[10px] text-amber-200"
                        >
                          📢 Loa thuyền
                        </span>
                      )}
                      {isMe && (
                        <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                          Bạn
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[10px] text-amber-200/60">
                      {ACTIVITY_CATALOG[p.activity ?? 'chill']?.emoji}{' '}
                      {ACTIVITY_CATALOG[p.activity ?? 'chill']?.label} ·{' '}
                      {isMe
                        ? isPeerBroadcast
                          ? 'Đang phát loa toàn thuyền'
                          : p.seatId
                          ? 'Đang ngồi ghế'
                          : 'Đang dạo thuyền'
                        : isPeerBroadcast
                        ? 'Cả thuyền nghe rõ 📢'
                        : dist !== undefined
                        ? `${dist.toFixed(1)}m · ${
                            dist <= 2.8
                              ? 'Cùng bàn · Nghe rõ'
                              : dist <= SPATIAL_VOICE_MAX_DIST
                              ? 'Nghe nhỏ dần'
                              : `Ngoài tầm nghe (>${SPATIAL_VOICE_MAX_DIST}m)`
                          }`
                        : 'Đang kết nối...'}
                    </div>
                  </div>
                  {!isMe && (
                    <button
                      onClick={() => toggleMutePeer(p.id)}
                      title={isPeerMuted ? 'Bật lại tiếng người này' : 'Tắt tiếng người này'}
                      className={`rounded-xl p-2 transition ${
                        isPeerMuted
                          ? 'bg-rose-500/25 text-rose-300'
                          : p.isSpeaking
                          ? 'bg-emerald-500/25 text-emerald-300'
                          : 'bg-white/5 text-amber-200/70 hover:bg-white/15'
                      }`}
                    >
                      {isPeerMuted ? (
                        <VolumeX className="h-3.5 w-3.5" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. Live Avatar Customizer Panel */}
      {activePanel === 'avatar' && (
        <div className="cafe-scroll fixed bottom-24 right-3 left-3 z-30 max-h-[65vh] overflow-y-auto rounded-3xl border border-amber-200/20 bg-[#141f17]/96 p-4 text-amber-50 shadow-2xl sm:left-auto sm:right-4 sm:w-80">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-bold text-amber-300">Chỉnh nhân vật trực tiếp</span>
            <button
              onClick={() => setActivePanel(null)}
              className="rounded-lg p-1 text-amber-200/60 hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-[11px] text-amber-200/70">Tên hiển thị</label>
              <input
                type="text"
                maxLength={20}
                value={profile.name}
                onChange={(e) => {
                  setProfile({ name: e.target.value });
                  updateMyAvatar(profile.avatar, e.target.value);
                }}
                className="w-full rounded-xl border border-amber-200/15 bg-black/35 px-3 py-1.5 text-xs text-amber-50 outline-none"
              />
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {HAIR_STYLES.map((st) => (
                <button
                  key={st.id}
                  onClick={() => {
                    const next = { ...profile.avatar, hairStyle: st.id };
                    setAvatarPatch({ hairStyle: st.id });
                    updateMyAvatar(next);
                  }}
                  className={`rounded-lg py-1.5 text-[11px] font-medium ${
                    profile.avatar.hairStyle === st.id
                      ? 'bg-amber-500 font-bold text-[#1e130d]'
                      : 'bg-white/5 text-amber-100/75'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[11px] text-amber-200/70">Đeo kính</span>
              <button
                onClick={() => {
                  const next = { ...profile.avatar, hasGlasses: !profile.avatar.hasGlasses };
                  setAvatarPatch({ hasGlasses: next.hasGlasses });
                  updateMyAvatar(next);
                }}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs ${
                  profile.avatar.hasGlasses
                    ? 'bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/50'
                    : 'bg-white/5 text-amber-200/60'
                }`}
              >
                <Glasses className="h-3.5 w-3.5" />
                {profile.avatar.hasGlasses ? 'Đang đeo' : 'Không'}
              </button>
            </div>

            {[
              { label: 'Màu áo', key: 'shirtColor' as const, palette: SHIRT_COLORS },
              { label: 'Màu tóc / mũ', key: 'hairColor' as const, palette: HAIR_COLORS },
              { label: 'Màu da', key: 'skinColor' as const, palette: SKIN_COLORS },
            ].map((row) => (
              <div key={row.key}>
                <div className="mb-1 text-[11px] text-amber-200/70">{row.label}</div>
                <div className="flex flex-wrap gap-1.5">
                  {row.palette.map((c) => (
                    <button
                      key={c}
                      onClick={() => {
                        const next = { ...profile.avatar, [row.key]: c };
                        setAvatarPatch({ [row.key]: c });
                        updateMyAvatar(next);
                      }}
                      style={{ backgroundColor: c }}
                      className={`h-6 w-6 rounded-full ${
                        profile.avatar[row.key] === c
                          ? 'scale-110 ring-2 ring-amber-300 ring-offset-2 ring-offset-[#1a130f]'
                          : 'opacity-80 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= INVITE QR MODAL ================= */}
      {activePanel === 'qr' && (
        <InviteQrModal
          roomId={roomId}
          onClose={() => setActivePanel(null)}
          onCopied={(msg) => pushToast(msg)}
        />
      )}

      {/* ================= MOBILE VIRTUAL JOYSTICK ================= */}
      {mobileJoystickEnabled && <MobileJoystick />}

      {/* ================= BOTTOM ACTION DOCK ================= */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center gap-2 p-3 sm:p-4">
        {/* Stand up pill when seated */}
        {myPlayer?.seatId && (
          <button
            onClick={() => requestStand()}
            className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-[#261a14]/90 px-4 py-1.5 text-xs font-semibold text-amber-200 shadow-lg backdrop-blur-md transition hover:bg-amber-500 hover:text-[#1f120a]"
          >
            <Armchair className="h-3.5 w-3.5" />
            <span>Đứng dậy khỏi ghế</span>
          </button>
        )}

        {/* Emote Popover Strip */}
        {showEmotes && (
          <div className="pointer-events-auto animate-bubble-pop flex items-center gap-1.5 rounded-2xl border border-amber-200/20 bg-[#1c1410]/92 px-2.5 py-2 shadow-2xl backdrop-blur-xl">
            {EMOTE_LIST.map((em) => (
              <button
                key={em.id}
                onClick={() => {
                  sendEmote(em.id);
                  setShowEmotes(false);
                }}
                title={`${em.label} (Phím ${em.shortcut})`}
                className="flex flex-col items-center rounded-xl px-2.5 py-1.5 transition hover:bg-white/10 active:scale-90"
              >
                <span className="text-xl">{em.emoji}</span>
                <span className="mt-0.5 text-[10px] text-amber-200/75">{em.label}</span>
              </button>
            ))}
          </div>
        )}

        {/* Main Floating Dock */}
        <div className="pointer-events-auto flex max-w-full items-center gap-1 rounded-3xl border border-emerald-200/20 bg-[#141f17]/95 p-1.5 shadow-2xl sm:gap-2 sm:p-2">
          {/* Mic Toggle (Private Table Spatial Voice 6m) */}
          <button
            onClick={() => void spatialVoiceManager.toggleMicrophone()}
            title={`Bật/tắt Mic nói theo bàn trong phạm vi ${SPATIAL_VOICE_MAX_DIST}m (Phím M)`}
            className={`flex items-center gap-1.5 rounded-2xl px-2.5 py-2 text-xs font-semibold transition active:scale-95 sm:px-3 sm:py-2.5 ${
              !isMuted
                ? isSpeaking
                  ? 'bg-emerald-500 text-[#0b1f14] shadow-lg shadow-emerald-500/30'
                  : 'bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/60'
                : 'bg-white/5 text-amber-100/80 hover:bg-white/12'
            }`}
          >
            {isMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            <span className="hidden sm:inline">{isMuted ? 'Tắt mic' : 'Đang mở mic'}</span>
          </button>

          {/* Ship Megaphone Broadcast Toggle (Global Voice across the whole ship!) */}
          <button
            onClick={() => void spatialVoiceManager.toggleBroadcast()}
            title="Bật/tắt Loa toàn thuyền — cả tàu đều nghe rõ giọng bạn (Phím B)"
            className={`flex items-center gap-1.5 rounded-2xl px-2.5 py-2 text-xs font-semibold transition active:scale-95 sm:px-3 sm:py-2.5 ${
              !isMuted && isBroadcasting
                ? 'bg-amber-400 text-[#1e1209] shadow-lg shadow-amber-500/35 ring-1 ring-amber-200'
                : 'bg-white/5 text-amber-100/80 hover:bg-white/12'
            }`}
          >
            <Megaphone className={`h-4 w-4 ${!isMuted && isBroadcasting ? 'animate-pulse' : ''}`} />
            <span className="hidden md:inline">
              {!isMuted && isBroadcasting ? 'Loa toàn thuyền' : 'Loa thuyền'}
            </span>
          </button>

          {/* Chat Button */}
          <button
            onClick={() => togglePanel('chat')}
            title="Mở khung chat (Phím Enter)"
            className={`relative flex items-center gap-1.5 rounded-2xl px-2.5 py-2 text-xs font-semibold transition active:scale-95 sm:px-3 sm:py-2.5 ${
              activePanel === 'chat'
                ? 'bg-amber-500 text-[#1e130d]'
                : 'bg-white/5 text-amber-100/85 hover:bg-white/12'
            }`}
          >
            <MessageCircle className="h-4 w-4" />
            <span className="hidden sm:inline">Chat</span>
            {unreadChatCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                {unreadChatCount > 9 ? '9+' : unreadChatCount}
              </span>
            )}
          </button>

          {/* Emote Button */}
          <button
            onClick={() => setShowEmotes((v) => !v)}
            title="Biểu cảm (Phím 1-5)"
            className={`flex items-center gap-1.5 rounded-2xl px-2.5 py-2 text-xs font-semibold transition active:scale-95 sm:px-3 sm:py-2.5 ${
              showEmotes
                ? 'bg-amber-500 text-[#1e130d]'
                : 'bg-white/5 text-amber-100/85 hover:bg-white/12'
            }`}
          >
            <Smile className="h-4 w-4" />
            <span className="hidden sm:inline">Cảm xúc</span>
          </button>

          {/* Activity Selector Button (chỉ kích hoạt khi ngồi tại bàn) */}
          <button
            onClick={() => togglePanel('activity')}
            title="Chọn hoạt động tại bàn (Dùng máy tính, Đọc sách, Viết bài)"
            className={`flex items-center gap-1.5 rounded-2xl px-2.5 py-2 text-xs font-semibold transition active:scale-95 sm:px-3 sm:py-2.5 ${
              activePanel === 'activity'
                ? 'bg-emerald-500 text-[#0c1d13]'
                : myPlayer?.seatId && myPlayer.activity !== 'chill'
                ? 'bg-emerald-500/25 text-emerald-100 ring-1 ring-emerald-400/50 hover:bg-emerald-500/35'
                : 'bg-white/5 text-amber-100/85 hover:bg-white/12'
            }`}
          >
            <span className="text-sm leading-none">
              {myPlayer?.seatId && myPlayer.activity !== 'chill'
                ? ACTIVITY_CATALOG[myPlayer.activity]?.emoji
                : '💻'}
            </span>
            <span className="hidden sm:inline">
              {myPlayer?.seatId && myPlayer.activity !== 'chill'
                ? ACTIVITY_CATALOG[myPlayer.activity]?.shortLabel
                : 'Hoạt động'}
            </span>
          </button>

          {/* Drink / Order Button */}
          <button
            onClick={() => togglePanel('drink')}
            title={
              myPlayer?.drink
                ? 'Đổi đồ uống tại quầy Bar'
                : 'Lại quầy Bar order đồ uống với Barista'
            }
            className={`flex items-center gap-1.5 rounded-2xl px-2.5 py-2 text-xs font-semibold transition active:scale-95 sm:px-3 sm:py-2.5 ${
              activePanel === 'drink'
                ? 'bg-amber-500 text-[#1e130d]'
                : !myPlayer?.drink && nearBar
                ? 'bg-amber-500/25 text-amber-100 ring-1 ring-amber-400/60 hover:bg-amber-500/35'
                : 'bg-white/5 text-amber-100/85 hover:bg-white/12'
            }`}
          >
            <span className="text-sm leading-none">
              {myPlayer?.drink ? DRINK_CATALOG[myPlayer.drink]?.emoji : '☕'}
            </span>
            <span className="hidden sm:inline">
              {myPlayer?.drink ? 'Đồ uống' : 'Order nước'}
            </span>
          </button>

          {/* Music & Weather Button */}
          <button
            onClick={() => togglePanel('env')}
            title="Nhạc Lofi & Thời tiết"
            className={`flex items-center gap-1.5 rounded-2xl px-2.5 py-2 text-xs font-semibold transition active:scale-95 sm:px-3 sm:py-2.5 ${
              activePanel === 'env'
                ? 'bg-amber-500 text-[#1e130d]'
                : 'bg-white/5 text-amber-100/85 hover:bg-white/12'
            }`}
          >
            <Music className="h-4 w-4" />
            <span className="hidden sm:inline">Lofi & Trời</span>
          </button>

          {/* Mobile Joystick Toggle */}
          <button
            onClick={() => setMobileJoystickEnabled(!mobileJoystickEnabled)}
            title="Bật/tắt cần điều khiển cảm ứng"
            className={`flex items-center justify-center rounded-2xl p-2 text-xs transition active:scale-95 sm:p-2.5 ${
              mobileJoystickEnabled
                ? 'bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/50'
                : 'bg-white/5 text-amber-100/65 hover:bg-white/12'
            }`}
          >
            <Gamepad2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </>
  );
}
