import { create } from 'zustand';
import {
  type ActivityType,
  type AvatarConfig,
  type ChatMessage,
  type DrinkType,
  type EmoteType,
  type MusicState,
  type PlayerState,
  type RoomState,
  type WeatherMode,
  DEFAULT_ROOM_ID,
  LOFI_TRACKS,
  createInitialSeatsRecord,
  createRandomAvatar,
  sanitizeRoomId,
} from '@cafe3d/shared';
import { runtimeRefs } from './runtimeRefs';

export type ActivePanel = null | 'chat' | 'env' | 'drink' | 'activity' | 'players' | 'avatar' | 'qr';

export interface ActiveBubble {
  text: string;
  expiresAt: number;
}

export interface ActiveEmote {
  id: string;
  emote: EmoteType;
  expiresAt: number;
}

export interface ToastItem {
  id: string;
  text: string;
}

export interface UserProfile {
  name: string;
  avatar: AvatarConfig;
  drink: DrinkType | null;
  activity: ActivityType;
}

const PROFILE_STORAGE_KEY = 'cafe3d_profile_v1';

function loadSavedProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserProfile>;
      if (parsed.avatar) {
        return {
          name: parsed.name || '',
          avatar: parsed.avatar,
          drink: null,
          activity: 'chill',
        };
      }
    }
  } catch {
    // ignore storage failures
  }
  return {
    name: '',
    avatar: createRandomAvatar(),
    drink: null,
    activity: 'chill',
  };
}

function saveProfile(profile: UserProfile) {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore
  }
}

export function getRoomIdFromUrl(): string {
  const match = window.location.pathname.match(/^\/room\/([^/?#]+)/i);
  if (match && match[1]) {
    const parsed = sanitizeRoomId(decodeURIComponent(match[1]));
    return parsed === 'saigon-chill' ? DEFAULT_ROOM_ID : parsed;
  }
  const params = new URLSearchParams(window.location.search);
  const qRoom = params.get('room');
  if (qRoom) {
    const parsed = sanitizeRoomId(qRoom);
    return parsed === 'saigon-chill' ? DEFAULT_ROOM_ID : parsed;
  }
  return '';
}

export function syncUrlToRoom(roomId: string) {
  const safe = sanitizeRoomId(roomId);
  const nextPath = `/room/${safe}`;
  if (window.location.pathname !== nextPath) {
    window.history.replaceState({}, '', nextPath);
  }
}

interface CafeStoreState {
  connected: boolean;
  joined: boolean;
  joining: boolean;
  joinError: string | null;
  roomId: string;
  myId: string | null;
  hostId: string;
  maxPlayers: number;
  players: Record<string, PlayerState>;
  seats: Record<string, string | null>;
  weather: WeatherMode;
  music: MusicState;
  serverTimeOffsetMs: number;
  messages: ChatMessage[];
  unreadChatCount: number;
  activeBubbles: Record<string, ActiveBubble>;
  activeEmotes: Record<string, ActiveEmote>;
  toasts: ToastItem[];
  activePanel: ActivePanel;
  profile: UserProfile;

  // Audio & Spatial Voice
  voiceConnected: boolean;
  isMuted: boolean;
  isSpeaking: boolean;
  isBroadcasting: boolean;
  voiceError: string | null;
  mutedPeers: Record<string, boolean>;
  peerVoiceModes: Record<string, 'p2p' | 'relay' | 'connecting'>;
  volumes: {
    music: number;
    rain: number;
    voice: number;
  };
  mobileJoystickEnabled: boolean;
  cameraMode: 'third' | 'first';
  nearBar: boolean;

  // Actions
  setConnected: (connected: boolean) => void;
  setRoomIdInput: (roomId: string) => void;
  setJoining: (joining: boolean, error?: string | null) => void;
  setProfile: (patch: Partial<UserProfile>) => void;
  setAvatarPatch: (patch: Partial<AvatarConfig>) => void;
  randomizeAvatar: () => void;
  setActivePanel: (panel: ActivePanel) => void;
  togglePanel: (panel: Exclude<ActivePanel, null>) => void;
  hydrateRoom: (
    playerId: string,
    room: RoomState,
    recentMessages: ChatMessage[],
    serverTimeMs: number
  ) => void;
  leaveLocalRoom: () => void;
  addPlayer: (player: PlayerState) => void;
  removePlayer: (playerId: string, hostId: string) => void;
  updatePlayer: (patch: Partial<PlayerState> & { id: string }) => void;
  updateSeat: (seatId: string, playerId: string | null) => void;
  addChatMessage: (msg: ChatMessage) => void;
  triggerEmote: (playerId: string, emote: EmoteType, id: string) => void;
  updateEnvironment: (weather: WeatherMode, music: MusicState, serverTimeMs: number) => void;
  pushToast: (text: string) => void;
  setVoiceStatus: (patch: {
    voiceConnected?: boolean;
    isMuted?: boolean;
    isSpeaking?: boolean;
    isBroadcasting?: boolean;
    voiceError?: string | null;
  }) => void;
  toggleMutePeer: (peerId: string) => void;
  setPeerVoiceMode: (peerId: string, mode: 'p2p' | 'relay' | 'connecting' | null) => void;
  setVolume: (channel: 'music' | 'rain' | 'voice', value: number) => void;
  setMobileJoystickEnabled: (enabled: boolean) => void;
  toggleCameraMode: () => void;
  setNearBar: (near: boolean) => void;
}

const initialUrlRoom = getRoomIdFromUrl();
const isTouchDevice =
  typeof window !== 'undefined' &&
  ('ontouchstart' in window || navigator.maxTouchPoints > 0);

export const useCafeStore = create<CafeStoreState>((set, get) => ({
  connected: false,
  joined: false,
  joining: false,
  joinError: null,
  roomId: initialUrlRoom || DEFAULT_ROOM_ID,
  myId: null,
  hostId: '',
  maxPlayers: 8,
  players: {},
  seats: createInitialSeatsRecord(),
  weather: 'sunset',
  music: {
    source: 'lofi',
    trackId: LOFI_TRACKS[0].id,
    isPlaying: true,
    startedAtServerMs: Date.now(),
  },
  serverTimeOffsetMs: 0,
  messages: [],
  unreadChatCount: 0,
  activeBubbles: {},
  activeEmotes: {},
  toasts: [],
  activePanel: null,
  profile: loadSavedProfile(),

  voiceConnected: false,
  isMuted: true,
  isSpeaking: false,
  isBroadcasting: false,
  voiceError: null,
  mutedPeers: {},
  peerVoiceModes: {},
  volumes: {
    music: 0.45,
    rain: 0.5,
    voice: 0.9,
  },
  mobileJoystickEnabled: isTouchDevice,
  cameraMode: 'third',
  nearBar: false,

  setConnected: (connected) => set({ connected }),
  setRoomIdInput: (roomId) => set({ roomId }),
  setJoining: (joining, error = null) => set({ joining, joinError: error }),

  setProfile: (patch) =>
    set((state) => {
      const next = { ...state.profile, ...patch };
      saveProfile(next);
      return { profile: next };
    }),

  setAvatarPatch: (patch) =>
    set((state) => {
      const next: UserProfile = {
        ...state.profile,
        avatar: { ...state.profile.avatar, ...patch },
      };
      saveProfile(next);
      return { profile: next };
    }),

  randomizeAvatar: () =>
    set((state) => {
      const next: UserProfile = {
        ...state.profile,
        avatar: createRandomAvatar(),
      };
      saveProfile(next);
      return { profile: next };
    }),

  setActivePanel: (panel) =>
    set((state) => ({
      activePanel: panel,
      unreadChatCount: panel === 'chat' ? 0 : state.unreadChatCount,
    })),

  togglePanel: (panel) => {
    const current = get().activePanel;
    get().setActivePanel(current === panel ? null : panel);
  },

  hydrateRoom: (playerId, room, recentMessages, serverTimeMs) => {
    syncUrlToRoom(room.roomId);

    // Sync runtime movement refs
    const me = room.players[playerId];
    if (me) {
      runtimeRefs.localPos = [...me.position];
      runtimeRefs.localRotY = me.rotationY;
      runtimeRefs.localIsMoving = false;
    }
    runtimeRefs.remoteTargets = {};
    runtimeRefs.remoteLivePos = {};
    for (const p of Object.values(room.players)) {
      if (p.id !== playerId) {
        runtimeRefs.remoteTargets[p.id] = {
          pos: [...p.position],
          rotY: p.rotationY,
          isMoving: p.isMoving,
        };
        runtimeRefs.remoteLivePos[p.id] = [...p.position];
      }
    }
    runtimeRefs.walkTarget = null;

    set({
      joined: true,
      joining: false,
      joinError: null,
      roomId: room.roomId,
      myId: playerId,
      hostId: room.hostId,
      maxPlayers: room.maxPlayers,
      players: room.players,
      seats: room.seats,
      weather: room.weather,
      music: room.music,
      serverTimeOffsetMs: serverTimeMs - Date.now(),
      messages: recentMessages,
      unreadChatCount: 0,
      activeBubbles: {},
      activeEmotes: {},
    });
  },

  leaveLocalRoom: () => {
    runtimeRefs.remoteTargets = {};
    runtimeRefs.remoteLivePos = {};
    runtimeRefs.walkTarget = null;
    set({
      joined: false,
      myId: null,
      players: {},
      seats: createInitialSeatsRecord(),
      activePanel: null,
      voiceConnected: false,
      isMuted: true,
      isSpeaking: false,
      isBroadcasting: false,
      peerVoiceModes: {},
    });
  },

  addPlayer: (player) => {
    runtimeRefs.remoteTargets[player.id] = {
      pos: [...player.position],
      rotY: player.rotationY,
      isMoving: player.isMoving,
    };
    runtimeRefs.remoteLivePos[player.id] = [...player.position];

    set((state) => ({
      players: { ...state.players, [player.id]: player },
    }));
  },

  removePlayer: (playerId, hostId) => {
    delete runtimeRefs.remoteTargets[playerId];
    delete runtimeRefs.remoteLivePos[playerId];
    set((state) => {
      const nextPlayers = { ...state.players };
      delete nextPlayers[playerId];
      const nextBubbles = { ...state.activeBubbles };
      delete nextBubbles[playerId];
      const nextEmotes = { ...state.activeEmotes };
      delete nextEmotes[playerId];
      return {
        players: nextPlayers,
        hostId,
        activeBubbles: nextBubbles,
        activeEmotes: nextEmotes,
      };
    });
  },

  updatePlayer: (patch) => {
    const myId = get().myId;
    if (patch.id === myId && patch.position) {
      runtimeRefs.localPos = [...patch.position];
      if (patch.rotationY !== undefined) {
        runtimeRefs.localRotY = patch.rotationY;
      }
      if (patch.seatId) {
        runtimeRefs.walkTarget = null;
      }
    } else if (patch.id !== myId && patch.position) {
      const prev = runtimeRefs.remoteTargets[patch.id];
      runtimeRefs.remoteTargets[patch.id] = {
        pos: [...patch.position],
        rotY: patch.rotationY ?? prev?.rotY ?? 0,
        isMoving: patch.isMoving ?? false,
      };
    }

    set((state) => {
      const existing = state.players[patch.id];
      if (!existing) return state;
      return {
        players: {
          ...state.players,
          [patch.id]: { ...existing, ...patch },
        },
      };
    });
  },

  updateSeat: (seatId, playerId) =>
    set((state) => ({
      seats: { ...state.seats, [seatId]: playerId },
    })),

  addChatMessage: (msg) => {
    set((state) => {
      const nextMessages = [...state.messages, msg].slice(-80);
      const nextBubbles = { ...state.activeBubbles };
      if (msg.playerId) {
        const duration = Math.min(9500, Math.max(5500, msg.text.length * 75));
        nextBubbles[msg.playerId] = {
          text: msg.text,
          expiresAt: Date.now() + duration,
        };
      }
      const unread =
        state.activePanel === 'chat' || msg.playerId === state.myId
          ? state.unreadChatCount
          : state.unreadChatCount + 1;
      return {
        messages: nextMessages,
        activeBubbles: nextBubbles,
        unreadChatCount: unread,
      };
    });

    if (msg.playerId) {
      const pid = msg.playerId;
      const duration = Math.min(9500, Math.max(5500, msg.text.length * 75));
      setTimeout(() => {
        const cur = get().activeBubbles[pid];
        if (cur && cur.expiresAt <= Date.now() + 100) {
          set((state) => {
            const next = { ...state.activeBubbles };
            delete next[pid];
            return { activeBubbles: next };
          });
        }
      }, duration + 150);
    }
  },

  triggerEmote: (playerId, emote, id) => {
    const durationMs = 2900;
    const expiresAt = Date.now() + durationMs;
    set((state) => ({
      activeEmotes: {
        ...state.activeEmotes,
        [playerId]: { id, emote, expiresAt },
      },
    }));

    setTimeout(() => {
      const cur = get().activeEmotes[playerId];
      if (cur && cur.id === id) {
        set((state) => {
          const next = { ...state.activeEmotes };
          delete next[playerId];
          return { activeEmotes: next };
        });
      }
    }, durationMs + 100);
  },

  updateEnvironment: (weather, music, serverTimeMs) =>
    set({
      weather,
      music,
      serverTimeOffsetMs: serverTimeMs - Date.now(),
    }),

  pushToast: (text) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    set((state) => ({
      toasts: [...state.toasts.slice(-3), { id, text }],
    }));
    setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
    }, 3400);
  },

  setVoiceStatus: (patch) =>
    set((state) => {
      const nextMuted = patch.isMuted ?? state.isMuted;
      const nextSpeaking = nextMuted ? false : (patch.isSpeaking ?? state.isSpeaking);
      const nextBroadcasting = nextMuted
        ? false
        : (patch.isBroadcasting ?? state.isBroadcasting);
      const players = { ...state.players };
      if (state.myId && players[state.myId]) {
        players[state.myId] = {
          ...players[state.myId],
          isMuted: nextMuted,
          isSpeaking: nextSpeaking,
          isBroadcasting: nextBroadcasting,
        };
      }
      return {
        voiceConnected: patch.voiceConnected ?? state.voiceConnected,
        isMuted: nextMuted,
        isSpeaking: nextSpeaking,
        isBroadcasting: nextBroadcasting,
        voiceError: patch.voiceError !== undefined ? patch.voiceError : state.voiceError,
        players,
      };
    }),

  toggleMutePeer: (peerId) =>
    set((state) => ({
      mutedPeers: {
        ...state.mutedPeers,
        [peerId]: !state.mutedPeers[peerId],
      },
    })),

  setPeerVoiceMode: (peerId, mode) =>
    set((state) => {
      const next = { ...state.peerVoiceModes };
      if (mode === null) {
        delete next[peerId];
      } else {
        next[peerId] = mode;
      }
      return { peerVoiceModes: next };
    }),

  setVolume: (channel, value) =>
    set((state) => ({
      volumes: {
        ...state.volumes,
        [channel]: Math.max(0, Math.min(1, value)),
      },
    })),

  setMobileJoystickEnabled: (enabled) => set({ mobileJoystickEnabled: enabled }),
  toggleCameraMode: () =>
    set((state) => ({
      cameraMode: state.cameraMode === 'third' ? 'first' : 'third',
    })),
  setNearBar: (nearBar) => set({ nearBar }),
}));
