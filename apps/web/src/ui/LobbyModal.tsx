import { useEffect, useState } from 'react';
import { Coffee, Dices, Glasses, Link2, QrCode, Sparkles, Users } from 'lucide-react';
import {
  HAIR_COLORS,
  HAIR_STYLES,
  SHIRT_COLORS,
  SKIN_COLORS,
  generateRoomId,
  sanitizeRoomId,
} from '@cafe3d/shared';
import { lofiAmbienceEngine } from '../audio/lofiAmbienceEngine';
import { spatialVoiceManager } from '../audio/spatialVoiceManager';
import { joinCafeRoom } from '../network/socketClient';
import { getRoomIdFromUrl, useCafeStore } from '../store/useCafeStore';
import { InviteQrModal } from './InviteQrModal';

export function LobbyModal() {
  const joined = useCafeStore((s) => s.joined);
  const joining = useCafeStore((s) => s.joining);
  const joinError = useCafeStore((s) => s.joinError);
  const roomId = useCafeStore((s) => s.roomId);
  const profile = useCafeStore((s) => s.profile);
  const setRoomIdInput = useCafeStore((s) => s.setRoomIdInput);
  const setProfile = useCafeStore((s) => s.setProfile);
  const setAvatarPatch = useCafeStore((s) => s.setAvatarPatch);
  const randomizeAvatar = useCafeStore((s) => s.randomizeAvatar);

  const [isInviteLink] = useState(() => Boolean(getRoomIdFromUrl()));
  const [showQr, setShowQr] = useState(false);
  const [roomPreview, setRoomPreview] = useState<{
    exists: boolean;
    playerCount: number;
    maxPlayers: number;
  } | null>(null);

  // Check how many guests are currently in this room
  useEffect(() => {
    if (joined || !roomId.trim()) return;
    let cancelled = false;
    const safe = sanitizeRoomId(roomId);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/rooms/${encodeURIComponent(safe)}`);
        if (!res.ok) return;
        const data = (await res.json()) as {
          exists: boolean;
          playerCount: number;
          maxPlayers: number;
        };
        if (!cancelled) setRoomPreview(data);
      } catch {
        // ignore if offline
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [roomId, joined]);

  if (joined) return null;

  const handleEnter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (joining) return;

    // Unlock Web Audio & register voice signaling handlers BEFORE joining room (zero race conditions!)
    await lofiAmbienceEngine.unlockAndStart();
    spatialVoiceManager.init();

    const safeRoom = sanitizeRoomId(roomId);
    const finalName = profile.name.trim() || `Khách ${Math.floor(100 + Math.random() * 899)}`;
    setProfile({ name: finalName });

    const res = await joinCafeRoom(safeRoom, finalName, profile.avatar, null, 'chill');
    if (res.ok) {
      const st = useCafeStore.getState();
      lofiAmbienceEngine.updateState(st.music, st.weather, st.serverTimeOffsetMs);
      lofiAmbienceEngine.setVolumes(st.volumes.music, st.volumes.rain);
      spatialVoiceManager.startForCurrentRoom();
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0d1510]/40 p-3 sm:p-6">
      <form
        onSubmit={handleEnter}
        className="cafe-scroll relative max-h-[94dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-emerald-200/25 bg-[#141f17]/96 p-5 text-amber-50 shadow-2xl sm:p-7"
      >
        {/* Header */}
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300 ring-1 ring-amber-400/30">
              <Coffee className="h-3.5 w-3.5" />
              <span>Thuyền Cà Phê 3D · Hội Thủy Thủ</span>
            </div>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-amber-50 sm:text-3xl">
              Góc Cà Phê Trên Biển
            </h1>
            <p className="mt-1 text-xs text-amber-200/75 sm:text-sm">
              Lên con thuyền gỗ giữa đại dương xanh ngát, ngắm hải đăng, nghe Lofi & trò chuyện cùng cả đội.
            </p>
          </div>
          <button
            type="button"
            onClick={randomizeAvatar}
            title="Tạo ngoại hình ngẫu nhiên"
            className="flex shrink-0 items-center gap-1.5 rounded-xl border border-amber-200/15 bg-white/5 px-3 py-2 text-xs font-medium text-amber-200 transition hover:bg-white/10 active:scale-95"
          >
            <Dices className="h-4 w-4" />
            <span className="hidden sm:inline">Ngẫu nhiên</span>
          </button>
        </div>

        {/* Room Code & Invite Indicator */}
        <div className="mb-4 rounded-2xl border border-amber-200/15 bg-black/25 p-3.5">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <label className="flex items-center gap-1.5 font-semibold text-amber-200/90">
              <Link2 className="h-3.5 w-3.5 text-amber-400" />
              {isInviteLink ? 'Đang vào quán qua link mời' : 'Mã bàn / Đường dẫn quán'}
            </label>
            {roomPreview && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                <Users className="h-3 w-3" />
                {roomPreview.exists
                  ? `${roomPreview.playerCount}/${roomPreview.maxPlayers} khách đang ngồi`
                  : 'Quán mới sẵn sàng'}
              </span>
            )}
          </div>
          <div className="flex gap-2">
            <div className="flex flex-1 items-center rounded-xl border border-amber-200/15 bg-[#150f0c] px-3 py-2 text-sm">
              <span className="text-amber-200/40">/room/</span>
              <input
                type="text"
                value={roomId}
                onChange={(e) => setRoomIdInput(e.target.value)}
                placeholder="ukvn-cafechill"
                className="w-full bg-transparent pl-0.5 font-semibold text-amber-100 outline-none placeholder:text-amber-200/30"
              />
            </div>
            <button
              type="button"
              onClick={() => setRoomIdInput(generateRoomId())}
              className="rounded-xl border border-amber-200/15 bg-white/5 px-3 text-xs font-medium text-amber-200 transition hover:bg-white/10"
              title="Tạo mã quán mới"
            >
              Đổi mã
            </button>
            <button
              type="button"
              onClick={() => setShowQr(true)}
              className="flex items-center justify-center rounded-xl border border-emerald-300/25 bg-emerald-500/15 px-2.5 text-emerald-200 transition hover:bg-emerald-500/30"
              title="Hiện mã QR của phòng này"
            >
              <QrCode className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Nickname */}
        <div className="mb-4">
          <label className="mb-1.5 block text-xs font-semibold text-amber-200/90">
            Tên hiển thị của bạn
          </label>
          <input
            type="text"
            maxLength={20}
            value={profile.name}
            onChange={(e) => setProfile({ name: e.target.value })}
            placeholder="Ví dụ: Minh, Mèo Béo, An..."
            className="w-full rounded-xl border border-amber-200/15 bg-[#150f0c] px-3.5 py-2.5 text-sm font-medium text-amber-50 outline-none transition focus:border-amber-400/60 placeholder:text-amber-200/35"
          />
        </div>

        {/* Avatar Customization */}
        <div className="mb-4 space-y-3 rounded-2xl border border-amber-200/10 bg-black/20 p-3.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-amber-200/90">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              Tạo hình nhân vật Low-poly
            </span>
            <button
              type="button"
              onClick={() => setAvatarPatch({ hasGlasses: !profile.avatar.hasGlasses })}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                profile.avatar.hasGlasses
                  ? 'bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/50'
                  : 'bg-white/5 text-amber-200/60 hover:bg-white/10'
              }`}
            >
              <Glasses className="h-3.5 w-3.5" />
              Đeo kính
            </button>
          </div>

          {/* Hair styles */}
          <div className="grid grid-cols-4 gap-1.5">
            {HAIR_STYLES.map((style) => (
              <button
                key={style.id}
                type="button"
                onClick={() => setAvatarPatch({ hairStyle: style.id })}
                className={`rounded-xl py-1.5 text-xs font-medium transition ${
                  profile.avatar.hairStyle === style.id
                    ? 'bg-amber-500 text-[#1e130d] font-bold shadow'
                    : 'bg-white/5 text-amber-100/75 hover:bg-white/10'
                }`}
              >
                {style.label}
              </button>
            ))}
          </div>

          {/* Color Swatches */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div>
              <div className="mb-1 text-[11px] text-amber-200/65">Màu da</div>
              <div className="flex flex-wrap gap-1.5">
                {SKIN_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setAvatarPatch({ skinColor: c })}
                    style={{ backgroundColor: c }}
                    className={`h-6 w-6 rounded-full transition ${
                      profile.avatar.skinColor === c
                        ? 'scale-110 ring-2 ring-amber-300 ring-offset-2 ring-offset-[#1e1612]'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1 text-[11px] text-amber-200/65">Màu tóc / mũ</div>
              <div className="flex flex-wrap gap-1.5">
                {HAIR_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setAvatarPatch({ hairColor: c })}
                    style={{ backgroundColor: c }}
                    className={`h-6 w-6 rounded-full transition ${
                      profile.avatar.hairColor === c
                        ? 'scale-110 ring-2 ring-amber-300 ring-offset-2 ring-offset-[#1e1612]'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1 text-[11px] text-amber-200/65">Màu áo</div>
              <div className="flex flex-wrap gap-1.5">
                {SHIRT_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setAvatarPatch({ shirtColor: c })}
                    style={{ backgroundColor: c }}
                    className={`h-6 w-6 rounded-full transition ${
                      profile.avatar.shirtColor === c
                        ? 'scale-110 ring-2 ring-amber-300 ring-offset-2 ring-offset-[#1e1612]'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Friendly Barista order hint */}
        <div className="mb-5 flex items-center gap-2.5 rounded-2xl border border-emerald-300/20 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-100/90">
          <span className="text-lg leading-none">☕</span>
          <span>
            Bước vào quán rồi đi tới <strong>quầy Bar gặp Barista</strong> để order ly cà phê mang về bàn nhé!
          </span>
        </div>

        {joinError && (
          <div className="mb-4 rounded-xl border border-rose-400/30 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
            {joinError}
          </div>
        )}

        <button
          type="submit"
          disabled={joining}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 py-3.5 text-sm font-bold text-[#23140b] shadow-lg shadow-amber-900/30 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
        >
          <Coffee className="h-4 w-4" />
          <span>{joining ? 'Đang lên tàu...' : 'Lên thuyền vào quán cà phê'}</span>
        </button>

        <p className="mt-3 text-center text-[11px] text-amber-200/50">
          Mẹo: WASD hoặc chạm sàn để đi · Chạm ghế để ngồi · Mic tắt mặc định khi vào quán
        </p>
      </form>

      {showQr && (
        <InviteQrModal
          roomId={sanitizeRoomId(roomId)}
          onClose={() => setShowQr(false)}
        />
      )}
    </div>
  );
}
