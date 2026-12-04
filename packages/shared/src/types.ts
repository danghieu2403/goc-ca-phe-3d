export type WeatherMode = 'sunny' | 'sunset' | 'night' | 'rain';

export type DrinkType =
  | 'iced_milk_coffee'
  | 'matcha_latte'
  | 'cold_brew'
  | 'peach_tea';

export type EmoteType = 'wave' | 'heart' | 'cheers' | 'coffee_sip' | 'working';

export type ActivityType = 'chill' | 'laptop' | 'book' | 'writing';

export type HairStyle = 'short' | 'bun' | 'beanie' | 'headphones';

export interface AvatarConfig {
  skinColor: string;
  shirtColor: string;
  pantsColor: string;
  hairStyle: HairStyle;
  hairColor: string;
  hasGlasses: boolean;
}

export interface PlayerState {
  id: string;
  name: string;
  avatar: AvatarConfig;
  position: [number, number, number];
  rotationY: number;
  isMoving: boolean;
  seatId: string | null;
  drink: DrinkType | null;
  activity: ActivityType;
  isMuted: boolean;
  isSpeaking: boolean;
  isBroadcasting?: boolean;
}

export type MusicSource = 'lofi' | 'spotify' | 'youtube';

export interface MusicState {
  source: MusicSource;
  trackId: string;
  externalUrl?: string;
  embedId?: string;
  label?: string;
  isPlaying: boolean;
  startedAtServerMs: number;
}

export interface RoomState {
  roomId: string;
  hostId: string;
  maxPlayers: number;
  weather: WeatherMode;
  music: MusicState;
  seats: Record<string, string | null>;
  players: Record<string, PlayerState>;
}

export interface ChatMessage {
  id: string;
  playerId: string | null; // null = system notification
  name: string;
  text: string;
  timestamp: number;
}

export interface EmoteEvent {
  id: string;
  playerId: string;
  emote: EmoteType;
  timestamp: number;
}

export interface PlayerDelta {
  id: string;
  pos: [number, number, number];
  rotY: number;
  isMoving: boolean;
}

export interface VoiceSignalPayload {
  fromId?: string;
  targetId: string;
  signal: {
    type?: 'offer' | 'answer';
    sdp?: string;
    candidate?: {
      candidate: string;
      sdpMid: string | null;
      sdpMLineIndex: number | null;
    };
  };
}

export interface VoicePcmPayload {
  fromId?: string;
  targetIds?: string[];
  sampleRate: number;
  pcm: ArrayBuffer;
}

export interface JoinRoomPayload {
  roomId: string;
  name: string;
  avatar: AvatarConfig;
  drink?: DrinkType | null;
  activity?: ActivityType;
}

export interface JoinRoomAck {
  ok: boolean;
  error?: string;
  playerId?: string;
  serverTimeMs?: number;
  room?: RoomState;
  recentMessages?: ChatMessage[];
}

export interface ClientToServerEvents {
  'room:join': (payload: JoinRoomPayload, ack: (res: JoinRoomAck) => void) => void;
  'player:move': (payload: { pos: [number, number, number]; rotY: number; isMoving: boolean }) => void;
  'player:sit': (payload: { seatId: string }) => void;
  'player:stand': () => void;
  'player:drink': (payload: { drink: DrinkType | null }) => void;
  'player:activity': (payload: { activity: ActivityType }) => void;
  'player:avatar': (payload: { avatar: AvatarConfig; name?: string }) => void;
  'player:emote': (payload: { emote: EmoteType }) => void;
  'player:voice_state': (payload: {
    isMuted: boolean;
    isSpeaking: boolean;
    isBroadcasting?: boolean;
  }) => void;
  'chat:send': (payload: { text: string }) => void;
  'env:set_weather': (payload: { weather: WeatherMode }) => void;
  'env:set_music': (payload: { trackId: string; isPlaying: boolean }) => void;
  'env:set_external_music': (payload: { url: string; label?: string }) => void;
  'env:toggle_music_play': (payload: { isPlaying: boolean }) => void;
  'voice:signal': (payload: VoiceSignalPayload) => void;
  'voice:pcm': (payload: { targetIds: string[]; sampleRate: number; pcm: ArrayBuffer }) => void;
}

export interface ServerToClientEvents {
  'room:players_delta': (deltas: PlayerDelta[]) => void;
  'player:joined': (player: PlayerState) => void;
  'player:left': (payload: { playerId: string; hostId: string }) => void;
  'player:updated': (player: Partial<PlayerState> & { id: string }) => void;
  'seat:updated': (payload: { seatId: string; playerId: string | null }) => void;
  'chat:message': (msg: ChatMessage) => void;
  'player:emote': (event: EmoteEvent) => void;
  'env:updated': (payload: {
    weather: WeatherMode;
    music: MusicState;
    serverTimeMs: number;
    changedByName: string;
  }) => void;
  'voice:signal': (payload: VoiceSignalPayload & { fromId: string }) => void;
  'voice:pcm': (payload: { fromId: string; sampleRate: number; pcm: ArrayBuffer }) => void;
  'system:toast': (payload: { text: string }) => void;
}
