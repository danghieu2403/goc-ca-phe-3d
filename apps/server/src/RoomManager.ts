import {
  type ActivityType,
  type AvatarConfig,
  type ChatMessage,
  type DrinkType,
  type EmoteType,
  type JoinRoomPayload,
  type PlayerDelta,
  type PlayerState,
  type RoomState,
  type WeatherMode,
  ACTIVITY_CATALOG,
  CAFE_SEATS,
  DRINK_CATALOG,
  LOFI_TRACKS,
  SEAT_MAP,
  SPAWN_POINTS,
  WEATHER_CATALOG,
  createInitialSeatsRecord,
  isNearBarCounter,
  parseExternalMusicUrl,
  resolveCafeCollision,
  sanitizeRoomId,
} from '@cafe3d/shared';

const MAX_PLAYERS_PER_ROOM = 16;
const MAX_STORED_MESSAGES = 60;
const EMPTY_ROOM_TTL_MS = 5 * 60 * 1000;
const WEATHER_COOLDOWN_MS = 2500;
const CHAT_WINDOW_MS = 5000;
const CHAT_MAX_IN_WINDOW = 5;

export interface InternalRoom {
  state: RoomState;
  messages: ChatMessage[];
  dirtyPlayers: Set<string>;
  lastWeatherChangeAt: number;
  cleanupTimer?: ReturnType<typeof setTimeout>;
}

interface PlayerMeta {
  roomId: string;
  chatTimestamps: number[];
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function clampName(raw: string): string {
  const trimmed = raw.trim().replace(/\s+/g, ' ').slice(0, 20);
  return trimmed || 'Khách Chill';
}

export class RoomManager {
  private rooms = new Map<string, InternalRoom>();
  private playerMeta = new Map<string, PlayerMeta>();

  getRoomInfo(rawRoomId: string) {
    const roomId = sanitizeRoomId(rawRoomId);
    const room = this.rooms.get(roomId);
    if (!room) {
      return {
        roomId,
        exists: false,
        playerCount: 0,
        maxPlayers: MAX_PLAYERS_PER_ROOM,
        weather: 'sunset' as WeatherMode,
      };
    }
    return {
      roomId,
      exists: true,
      playerCount: Object.keys(room.state.players).length,
      maxPlayers: room.state.maxPlayers,
      weather: room.state.weather,
    };
  }

  getGlobalStats() {
    let totalPlayers = 0;
    for (const room of this.rooms.values()) {
      totalPlayers += Object.keys(room.state.players).length;
    }
    return {
      rooms: this.rooms.size,
      players: totalPlayers,
    };
  }

  getPlayerRoomId(playerId: string): string | null {
    return this.playerMeta.get(playerId)?.roomId ?? null;
  }

  private getOrCreateRoom(roomId: string, hostId: string): InternalRoom {
    let room = this.rooms.get(roomId);
    if (room) {
      if (room.cleanupTimer) {
        clearTimeout(room.cleanupTimer);
        room.cleanupTimer = undefined;
      }
      return room;
    }

    const now = Date.now();
    room = {
      state: {
        roomId,
        hostId,
        maxPlayers: MAX_PLAYERS_PER_ROOM,
        weather: 'sunset',
        music: {
          source: 'lofi',
          trackId: LOFI_TRACKS[0].id,
          isPlaying: true,
          startedAtServerMs: now,
        },
        seats: createInitialSeatsRecord(),
        players: {},
      },
      messages: [],
      dirtyPlayers: new Set(),
      lastWeatherChangeAt: 0,
    };
    this.rooms.set(roomId, room);
    return room;
  }

  joinRoom(
    playerId: string,
    payload: JoinRoomPayload
  ):
    | { ok: false; error: string }
    | { ok: true; room: InternalRoom; player: PlayerState; systemMsg: ChatMessage } {
    // Leave previous room if any
    if (this.playerMeta.has(playerId)) {
      this.leaveRoom(playerId);
    }

    const roomId = sanitizeRoomId(payload.roomId);
    const room = this.getOrCreateRoom(roomId, playerId);
    const currentCount = Object.keys(room.state.players).length;
    if (currentCount >= room.state.maxPlayers) {
      return {
        ok: false,
        error: `Quán này đang đầy (${room.state.maxPlayers}/${room.state.maxPlayers} khách). Bạn thử tạo bàn mới nhé!`,
      };
    }

    if (!room.state.hostId || !room.state.players[room.state.hostId]) {
      room.state.hostId = playerId;
    }

    const spawn = SPAWN_POINTS[currentCount % SPAWN_POINTS.length];
    const jitterX = (Math.random() - 0.5) * 0.45;
    const jitterZ = (Math.random() - 0.5) * 0.45;
    const [sx, sz] = resolveCafeCollision(spawn[0] + jitterX, spawn[2] + jitterZ);

    // Newcomers enter empty-handed and walk to the Barista counter to order their drink!
    const player: PlayerState = {
      id: playerId,
      name: clampName(payload.name),
      avatar: payload.avatar,
      position: [sx, 0, sz],
      rotationY: Math.PI, // face into the café
      isMoving: false,
      seatId: null,
      drink: null,
      activity: 'chill',
      isMuted: true,
      isSpeaking: false,
      isBroadcasting: false,
    };

    room.state.players[playerId] = player;
    this.playerMeta.set(playerId, { roomId, chatTimestamps: [] });

    const systemMsg = this.pushMessage(room, {
      id: makeId('sys'),
      playerId: null,
      name: 'Hệ thống',
      text: `${player.name} vừa bước vào quán ☕`,
      timestamp: Date.now(),
    });

    return { ok: true, room, player, systemMsg };
  }

  leaveRoom(playerId: string): {
    roomId: string;
    hostId: string;
    freedSeatId: string | null;
    systemMsg?: ChatMessage;
  } | null {
    const meta = this.playerMeta.get(playerId);
    if (!meta) return null;
    this.playerMeta.delete(playerId);

    const room = this.rooms.get(meta.roomId);
    if (!room) return null;

    const player = room.state.players[playerId];
    let freedSeatId: string | null = null;

    if (player?.seatId && room.state.seats[player.seatId] === playerId) {
      freedSeatId = player.seatId;
      room.state.seats[player.seatId] = null;
    }

    delete room.state.players[playerId];
    room.dirtyPlayers.delete(playerId);

    const remainingIds = Object.keys(room.state.players);
    if (room.state.hostId === playerId) {
      room.state.hostId = remainingIds[0] ?? '';
    }

    let systemMsg: ChatMessage | undefined;
    if (player) {
      systemMsg = this.pushMessage(room, {
        id: makeId('sys'),
        playerId: null,
        name: 'Hệ thống',
        text: `${player.name} đã rời quán`,
        timestamp: Date.now(),
      });
    }

    if (remainingIds.length === 0) {
      room.cleanupTimer = setTimeout(() => {
        const current = this.rooms.get(meta.roomId);
        if (current && Object.keys(current.state.players).length === 0) {
          this.rooms.delete(meta.roomId);
        }
      }, EMPTY_ROOM_TTL_MS);
    }

    return {
      roomId: meta.roomId,
      hostId: room.state.hostId,
      freedSeatId,
      systemMsg,
    };
  }

  movePlayer(
    playerId: string,
    pos: [number, number, number],
    rotY: number,
    isMoving: boolean
  ): { roomId: string; freedSeatId: string | null } | null {
    const meta = this.playerMeta.get(playerId);
    if (!meta) return null;
    const room = this.rooms.get(meta.roomId);
    if (!room) return null;
    const player = room.state.players[playerId];
    if (!player) return null;

    let freedSeatId: string | null = null;
    if (player.seatId && isMoving) {
      if (room.state.seats[player.seatId] === playerId) {
        room.state.seats[player.seatId] = null;
        freedSeatId = player.seatId;
      }
      player.seatId = null;
      player.activity = 'chill';
    }

    const [cx, cz] = resolveCafeCollision(pos[0], pos[2]);
    player.position = [
      Math.round(cx * 100) / 100,
      0,
      Math.round(cz * 100) / 100,
    ];
    player.rotationY = Math.round(rotY * 1000) / 1000;
    player.isMoving = isMoving;

    room.dirtyPlayers.add(playerId);
    return { roomId: meta.roomId, freedSeatId };
  }

  sitPlayer(
    playerId: string,
    seatId: string
  ):
    | { ok: false; reason: string }
    | {
        ok: true;
        roomId: string;
        previousSeatId: string | null;
        seatId: string;
        player: PlayerState;
      } {
    const meta = this.playerMeta.get(playerId);
    if (!meta) return { ok: false, reason: 'Chưa vào phòng' };
    const room = this.rooms.get(meta.roomId);
    if (!room) return { ok: false, reason: 'Không tìm thấy phòng' };
    const player = room.state.players[playerId];
    if (!player) return { ok: false, reason: 'Không tìm thấy người chơi' };

    const seat = SEAT_MAP[seatId];
    if (!seat) return { ok: false, reason: 'Ghế không hợp lệ' };

    const occupant = room.state.seats[seatId];
    if (occupant && occupant !== playerId) {
      return { ok: false, reason: 'Ghế này đã có người ngồi rồi!' };
    }

    let previousSeatId: string | null = null;
    if (player.seatId && player.seatId !== seatId) {
      previousSeatId = player.seatId;
      if (room.state.seats[previousSeatId] === playerId) {
        room.state.seats[previousSeatId] = null;
      }
    }

    room.state.seats[seatId] = playerId;
    player.seatId = seatId;
    player.position = [...seat.position];
    player.rotationY = seat.rotationY;
    player.isMoving = false;
    room.dirtyPlayers.delete(playerId);

    return { ok: true, roomId: meta.roomId, previousSeatId, seatId, player };
  }

  standPlayer(
    playerId: string
  ): { roomId: string; freedSeatId: string; player: PlayerState } | null {
    const meta = this.playerMeta.get(playerId);
    if (!meta) return null;
    const room = this.rooms.get(meta.roomId);
    if (!room) return null;
    const player = room.state.players[playerId];
    if (!player || !player.seatId) return null;

    const freedSeatId = player.seatId;
    const seat = SEAT_MAP[freedSeatId];
    if (room.state.seats[freedSeatId] === playerId) {
      room.state.seats[freedSeatId] = null;
    }
    player.seatId = null;
    player.activity = 'chill';

    if (seat) {
      const [sx, sz] = resolveCafeCollision(seat.standPosition[0], seat.standPosition[2]);
      player.position = [sx, 0, sz];
    } else {
      player.position[1] = 0;
    }
    player.isMoving = false;
    return { roomId: meta.roomId, freedSeatId, player };
  }

  setPlayerDrink(
    playerId: string,
    drink: DrinkType | null
  ):
    | { ok: false; reason: string }
    | { ok: true; roomId: string; player: PlayerState } {
    if (drink !== null && !(drink in DRINK_CATALOG)) {
      return { ok: false, reason: 'Món nước không hợp lệ' };
    }
    const meta = this.playerMeta.get(playerId);
    if (!meta) return { ok: false, reason: 'Chưa vào phòng' };
    const room = this.rooms.get(meta.roomId);
    const player = room?.state.players[playerId];
    if (!room || !player) return { ok: false, reason: 'Không tìm thấy phòng' };

    if (drink !== null && !isNearBarCounter(player.position[0], player.position[2])) {
      return {
        ok: false,
        reason: 'Hãy đi lại gần quầy Bar gặp Barista để order đồ uống nhé ☕!',
      };
    }

    player.drink = drink;
    return { ok: true, roomId: meta.roomId, player };
  }

  setPlayerActivity(
    playerId: string,
    activity: ActivityType
  ):
    | { ok: false; reason: string }
    | { ok: true; roomId: string; player: PlayerState } {
    if (!(activity in ACTIVITY_CATALOG)) {
      return { ok: false, reason: 'Hoạt động không hợp lệ' };
    }
    const meta = this.playerMeta.get(playerId);
    if (!meta) return { ok: false, reason: 'Chưa vào phòng' };
    const room = this.rooms.get(meta.roomId);
    const player = room?.state.players[playerId];
    if (!room || !player) return { ok: false, reason: 'Không tìm thấy phòng' };
    if (activity !== 'chill' && !player.seatId) {
      return {
        ok: false,
        reason: 'Hãy ngồi vào ghế tại bàn trước khi dùng Máy tính, Đọc sách hay Viết bài nhé!',
      };
    }
    player.activity = activity;
    return { ok: true, roomId: meta.roomId, player };
  }

  setPlayerAvatar(
    playerId: string,
    avatar: AvatarConfig,
    name?: string
  ): { roomId: string; player: PlayerState } | null {
    const meta = this.playerMeta.get(playerId);
    if (!meta) return null;
    const room = this.rooms.get(meta.roomId);
    const player = room?.state.players[playerId];
    if (!room || !player) return null;
    player.avatar = avatar;
    if (name !== undefined) {
      player.name = clampName(name);
    }
    return { roomId: meta.roomId, player };
  }

  setPlayerVoiceState(
    playerId: string,
    isMuted: boolean,
    isSpeaking: boolean,
    isBroadcasting = false
  ): { roomId: string; player: PlayerState } | null {
    const meta = this.playerMeta.get(playerId);
    if (!meta) return null;
    const room = this.rooms.get(meta.roomId);
    const player = room?.state.players[playerId];
    if (!room || !player) return null;
    player.isMuted = isMuted;
    player.isSpeaking = isMuted ? false : isSpeaking;
    player.isBroadcasting = isMuted ? false : Boolean(isBroadcasting);
    return { roomId: meta.roomId, player };
  }

  addChatMessage(
    playerId: string,
    rawText: string
  ): { ok: false; reason: string } | { ok: true; roomId: string; message: ChatMessage } {
    const meta = this.playerMeta.get(playerId);
    if (!meta) return { ok: false, reason: 'Chưa vào phòng' };
    const room = this.rooms.get(meta.roomId);
    const player = room?.state.players[playerId];
    if (!room || !player) return { ok: false, reason: 'Không tìm thấy phòng' };

    const text = rawText.trim().slice(0, 180);
    if (!text) return { ok: false, reason: 'Tin nhắn trống' };

    const now = Date.now();
    meta.chatTimestamps = meta.chatTimestamps.filter((t) => now - t < CHAT_WINDOW_MS);
    if (meta.chatTimestamps.length >= CHAT_MAX_IN_WINDOW) {
      return { ok: false, reason: 'Bạn gửi tin hơi nhanh, đợi chút nhé!' };
    }
    meta.chatTimestamps.push(now);

    const message = this.pushMessage(room, {
      id: makeId('msg'),
      playerId,
      name: player.name,
      text,
      timestamp: now,
    });
    return { ok: true, roomId: meta.roomId, message };
  }

  setWeather(
    playerId: string,
    weather: WeatherMode
  ):
    | { ok: false; reason: string }
    | {
        ok: true;
        roomId: string;
        room: InternalRoom;
        changedByName: string;
        systemMsg: ChatMessage;
      } {
    if (!(weather in WEATHER_CATALOG)) return { ok: false, reason: 'Thời tiết không hợp lệ' };
    const meta = this.playerMeta.get(playerId);
    if (!meta) return { ok: false, reason: 'Chưa vào phòng' };
    const room = this.rooms.get(meta.roomId);
    const player = room?.state.players[playerId];
    if (!room || !player) return { ok: false, reason: 'Không tìm thấy phòng' };

    const now = Date.now();
    if (now - room.lastWeatherChangeAt < WEATHER_COOLDOWN_MS) {
      return { ok: false, reason: 'Vui lòng chờ vài giây trước khi đổi thời tiết tiếp.' };
    }

    room.lastWeatherChangeAt = now;
    room.state.weather = weather;

    const label = WEATHER_CATALOG[weather].label;
    const systemMsg = this.pushMessage(room, {
      id: makeId('sys'),
      playerId: null,
      name: 'Hệ thống',
      text: `${player.name} đã đổi bầu trời sang "${label}"`,
      timestamp: now,
    });

    return { ok: true, roomId: meta.roomId, room, changedByName: player.name, systemMsg };
  }

  setMusic(
    playerId: string,
    trackId: string,
    isPlaying: boolean
  ): {
    roomId: string;
    room: InternalRoom;
    changedByName: string;
    systemMsg?: ChatMessage;
  } | null {
    const track = LOFI_TRACKS.find((t) => t.id === trackId) ?? LOFI_TRACKS[0];
    if (!track) return null;
    const meta = this.playerMeta.get(playerId);
    if (!meta) return null;
    const room = this.rooms.get(meta.roomId);
    const player = room?.state.players[playerId];
    if (!room || !player) return null;

    const sourceChanged = room.state.music.source !== 'lofi';
    const trackChanged = room.state.music.trackId !== track.id;
    const playChanged = room.state.music.isPlaying !== isPlaying;
    room.state.music = {
      source: 'lofi',
      trackId: track.id,
      isPlaying,
      startedAtServerMs:
        sourceChanged || trackChanged || (!room.state.music.isPlaying && isPlaying)
          ? Date.now()
          : room.state.music.startedAtServerMs,
    };

    let systemMsg: ChatMessage | undefined;
    if (sourceChanged || trackChanged || playChanged) {
      systemMsg = this.pushMessage(room, {
        id: makeId('sys'),
        playerId: null,
        name: 'Hệ thống',
        text: isPlaying
          ? `${player.name} mở đĩa Lofi "${track.title}" 🎵`
          : `${player.name} tạm dừng nhạc Lofi`,
        timestamp: Date.now(),
      });
    }

    return { roomId: meta.roomId, room, changedByName: player.name, systemMsg };
  }

  setExternalMusic(
    playerId: string,
    rawUrl: string,
    customLabel?: string
  ):
    | { ok: false; reason: string }
    | {
        ok: true;
        roomId: string;
        room: InternalRoom;
        changedByName: string;
        systemMsg: ChatMessage;
      } {
    const parsed = parseExternalMusicUrl(rawUrl);
    if (!parsed) {
      return {
        ok: false,
        reason: 'Link chưa hợp lệ! Hãy dán link bài hát/playlist Spotify hoặc video YouTube nhé.',
      };
    }

    const meta = this.playerMeta.get(playerId);
    if (!meta) return { ok: false, reason: 'Chưa vào phòng' };
    const room = this.rooms.get(meta.roomId);
    const player = room?.state.players[playerId];
    if (!room || !player) return { ok: false, reason: 'Không tìm thấy phòng' };

    const safeLabel = customLabel?.trim().slice(0, 42) || parsed.defaultLabel;
    room.state.music = {
      source: parsed.source,
      trackId: '',
      externalUrl: parsed.canonicalUrl,
      embedId: parsed.embedId,
      label: safeLabel,
      isPlaying: true,
      startedAtServerMs: Date.now(),
    };

    const platformIcon = parsed.source === 'spotify' ? '🎧' : '▶️';
    const systemMsg = this.pushMessage(room, {
      id: makeId('sys'),
      playerId: null,
      name: 'Hệ thống',
      text: `${player.name} đã phát ${safeLabel} ${platformIcon}`,
      timestamp: Date.now(),
    });

    return { ok: true, roomId: meta.roomId, room, changedByName: player.name, systemMsg };
  }

  toggleMusicPlay(
    playerId: string,
    isPlaying: boolean
  ): {
    roomId: string;
    room: InternalRoom;
    changedByName: string;
  } | null {
    const meta = this.playerMeta.get(playerId);
    if (!meta) return null;
    const room = this.rooms.get(meta.roomId);
    const player = room?.state.players[playerId];
    if (!room || !player) return null;

    room.state.music = {
      ...room.state.music,
      isPlaying,
      startedAtServerMs: isPlaying ? Date.now() : room.state.music.startedAtServerMs,
    };
    return { roomId: meta.roomId, room, changedByName: player.name };
  }

  flushDirtyDeltas(): Array<{ roomId: string; deltas: PlayerDelta[] }> {
    const batches: Array<{ roomId: string; deltas: PlayerDelta[] }> = [];
    for (const [roomId, room] of this.rooms.entries()) {
      if (room.dirtyPlayers.size === 0) continue;
      const deltas: PlayerDelta[] = [];
      for (const pid of room.dirtyPlayers) {
        const p = room.state.players[pid];
        if (!p) continue;
        deltas.push({
          id: p.id,
          pos: p.position,
          rotY: p.rotationY,
          isMoving: p.isMoving,
        });
      }
      room.dirtyPlayers.clear();
      if (deltas.length > 0) {
        batches.push({ roomId, deltas });
      }
    }
    return batches;
  }

  private pushMessage(room: InternalRoom, msg: ChatMessage): ChatMessage {
    room.messages.push(msg);
    if (room.messages.length > MAX_STORED_MESSAGES) {
      room.messages.shift();
    }
    return msg;
  }
}

export const TOTAL_SEATS = CAFE_SEATS.length;
export type { EmoteType };
