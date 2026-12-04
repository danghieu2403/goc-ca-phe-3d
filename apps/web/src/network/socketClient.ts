import { io, type Socket } from 'socket.io-client';
import {
  isNearBarCounter,
  type ActivityType,
  type AvatarConfig,
  type ClientToServerEvents,
  type DrinkType,
  type EmoteType,
  type ServerToClientEvents,
  type VoiceSignalPayload,
  type WeatherMode,
} from '@cafe3d/shared';
import { runtimeRefs } from '../store/runtimeRefs';
import { useCafeStore } from '../store/useCafeStore';

type CafeSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let socket: CafeSocket | null = null;
let voiceSignalListener: ((payload: VoiceSignalPayload & { fromId: string }) => void) | null = null;
let voicePcmListener:
  | ((payload: { fromId: string; sampleRate: number; pcm: ArrayBuffer }) => void)
  | null = null;
let peerJoinedListener: ((peerId: string) => void) | null = null;
let peerLeftListener: ((peerId: string) => void) | null = null;
const pendingEarlySignals: Array<VoiceSignalPayload & { fromId: string }> = [];

export function registerVoiceHandlers(handlers: {
  onSignal: (payload: VoiceSignalPayload & { fromId: string }) => void;
  onPcm?: (payload: { fromId: string; sampleRate: number; pcm: ArrayBuffer }) => void;
  onPeerJoined: (peerId: string) => void;
  onPeerLeft: (peerId: string) => void;
}) {
  voiceSignalListener = handlers.onSignal;
  voicePcmListener = handlers.onPcm ?? null;
  peerJoinedListener = handlers.onPeerJoined;
  peerLeftListener = handlers.onPeerLeft;
  while (pendingEarlySignals.length > 0) {
    const queued = pendingEarlySignals.shift();
    if (queued) voiceSignalListener(queued);
  }
}

export function getSocket(): CafeSocket {
  if (socket) return socket;

  const serverUrl = (import.meta.env.VITE_SERVER_URL as string | undefined) || undefined;
  socket = io(serverUrl, {
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: 20,
  });

  socket.on('connect', () => {
    useCafeStore.getState().setConnected(true);
  });

  socket.on('disconnect', () => {
    useCafeStore.getState().setConnected(false);
  });

  socket.on('room:players_delta', (deltas) => {
    const myId = useCafeStore.getState().myId;
    for (const d of deltas) {
      if (d.id === myId) continue;
      runtimeRefs.remoteTargets[d.id] = {
        pos: d.pos,
        rotY: d.rotY,
        isMoving: d.isMoving,
      };
    }
  });

  socket.on('player:joined', (player) => {
    useCafeStore.getState().addPlayer(player);
    peerJoinedListener?.(player.id);
  });

  socket.on('player:left', ({ playerId, hostId }) => {
    useCafeStore.getState().removePlayer(playerId, hostId);
    peerLeftListener?.(playerId);
  });

  socket.on('player:updated', (patch) => {
    useCafeStore.getState().updatePlayer(patch);
  });

  socket.on('seat:updated', ({ seatId, playerId }) => {
    useCafeStore.getState().updateSeat(seatId, playerId);
  });

  socket.on('chat:message', (msg) => {
    useCafeStore.getState().addChatMessage(msg);
  });

  socket.on('player:emote', (event) => {
    useCafeStore.getState().triggerEmote(event.playerId, event.emote, event.id);
  });

  socket.on('env:updated', ({ weather, music, serverTimeMs }) => {
    useCafeStore.getState().updateEnvironment(weather, music, serverTimeMs);
  });

  socket.on('voice:signal', (payload) => {
    if (voiceSignalListener) {
      voiceSignalListener(payload);
    } else {
      pendingEarlySignals.push(payload);
    }
  });

  socket.on('voice:pcm', (payload) => {
    voicePcmListener?.(payload);
  });

  socket.on('system:toast', ({ text }) => {
    useCafeStore.getState().pushToast(text);
  });

  return socket;
}

export function joinCafeRoom(
  roomId: string,
  name: string,
  avatar: AvatarConfig,
  drink: DrinkType | null = null,
  activity: ActivityType = 'chill'
) {
  return new Promise<{ ok: boolean; error?: string }>((resolve) => {
    const s = getSocket();
    const store = useCafeStore.getState();
    store.setJoining(true, null);

    const doEmit = () => {
      s.emit('room:join', { roomId, name, avatar, drink, activity }, (ack) => {
        if (!ack.ok || !ack.room || !ack.playerId) {
          store.setJoining(false, ack.error || 'Không thể vào quán lúc này.');
          resolve({ ok: false, error: ack.error });
          return;
        }
        store.hydrateRoom(
          ack.playerId,
          ack.room,
          ack.recentMessages ?? [],
          ack.serverTimeMs ?? Date.now()
        );
        resolve({ ok: true });
      });
    };

    if (s.connected) {
      doEmit();
    } else {
      const timeout = setTimeout(() => {
        store.setJoining(false, 'Không kết nối được tới máy chủ quán cà phê.');
        resolve({ ok: false, error: 'Connection timeout' });
      }, 6000);
      s.once('connect', () => {
        clearTimeout(timeout);
        doEmit();
      });
      s.connect();
    }
  });
}

export function sendMove(pos: [number, number, number], rotY: number, isMoving: boolean) {
  socket?.emit('player:move', { pos, rotY, isMoving });
}

export function requestSit(seatId: string) {
  socket?.emit('player:sit', { seatId });
}

export function requestStand() {
  socket?.emit('player:stand');
}

export function changeDrink(drink: DrinkType | null): boolean {
  const store = useCafeStore.getState();
  const [lx, ly, lz] = runtimeRefs.localPos;
  if (drink !== null && !isNearBarCounter(lx, lz)) {
    store.pushToast('Hãy đi lại gần quầy Bar gặp Barista để order đồ uống nhé ☕!');
    return false;
  }
  // Sync exact current position right before ordering so server proximity check matches immediately
  socket?.emit('player:move', { pos: [lx, ly, lz], rotY: runtimeRefs.localRotY, isMoving: false });
  store.setProfile({ drink });
  if (store.myId) {
    store.updatePlayer({ id: store.myId, drink });
  }
  socket?.emit('player:drink', { drink });
  return true;
}

export function changeActivity(activity: ActivityType): boolean {
  const store = useCafeStore.getState();
  const me = store.myId ? store.players[store.myId] : null;
  if (activity !== 'chill' && !me?.seatId) {
    store.pushToast('Hãy ngồi vào ghế tại bàn trước khi chọn hoạt động này nhé!');
    return false;
  }
  store.setProfile({ activity });
  if (store.myId) {
    store.updatePlayer({ id: store.myId, activity });
  }
  socket?.emit('player:activity', { activity });
  return true;
}

export function updateMyAvatar(avatar: AvatarConfig, name?: string) {
  socket?.emit('player:avatar', { avatar, name });
}

export function sendEmote(emote: EmoteType) {
  socket?.emit('player:emote', { emote });
}

export function sendChatMessage(text: string) {
  const cleaned = text.trim();
  if (!cleaned) return;
  socket?.emit('chat:send', { text: cleaned });
}

export function setRoomWeather(weather: WeatherMode) {
  socket?.emit('env:set_weather', { weather });
}

export function setRoomMusic(trackId: string, isPlaying: boolean) {
  socket?.emit('env:set_music', { trackId, isPlaying });
}

export function setExternalMusic(url: string, label?: string) {
  socket?.emit('env:set_external_music', { url, label });
}

export function toggleRoomMusicPlay(isPlaying: boolean) {
  socket?.emit('env:toggle_music_play', { isPlaying });
}

export function sendVoiceSignal(payload: VoiceSignalPayload) {
  socket?.emit('voice:signal', payload);
}

export function sendVoicePcm(payload: {
  targetIds: string[];
  sampleRate: number;
  pcm: ArrayBuffer;
}) {
  socket?.emit('voice:pcm', payload);
}

export function sendVoiceState(
  isMuted: boolean,
  isSpeaking: boolean,
  isBroadcasting = false
) {
  socket?.emit('player:voice_state', { isMuted, isSpeaking, isBroadcasting });
}
