import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import { Server } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents } from '@cafe3d/shared';
import { RoomManager } from './RoomManager.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 3001);
const CORS_ORIGIN = process.env.CORS_ORIGIN ?? '*';

const app = express();
app.set('trust proxy', 1);
app.use(cors({ origin: CORS_ORIGIN }));
app.use(express.json());

const httpServer = http.createServer(app);
const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  cors: {
    origin: CORS_ORIGIN,
    methods: ['GET', 'POST'],
  },
  pingInterval: 15000,
  pingTimeout: 20000,
});

const roomManager = new RoomManager();

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    ...roomManager.getGlobalStats(),
    timestamp: Date.now(),
  });
});

app.get('/api/rooms/:roomId', (req, res) => {
  res.json(roomManager.getRoomInfo(req.params.roomId));
});

// Serve built web client in production when available
const webDistDir = path.resolve(__dirname, '../../web/dist');
if (fs.existsSync(path.join(webDistDir, 'index.html'))) {
  app.use(express.static(webDistDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(webDistDir, 'index.html'));
  });
}

io.on('connection', (socket) => {
  socket.on('room:join', (payload, ack) => {
    const result = roomManager.joinRoom(socket.id, payload);
    if (!result.ok) {
      ack({ ok: false, error: result.error });
      return;
    }

    const { room, player, systemMsg } = result;
    const roomId = room.state.roomId;

    // Leave any previous Socket.IO rooms except own socket.id
    for (const r of socket.rooms) {
      if (r !== socket.id && r !== roomId) {
        socket.leave(r);
      }
    }
    socket.join(roomId);

    ack({
      ok: true,
      playerId: socket.id,
      serverTimeMs: Date.now(),
      room: room.state,
      recentMessages: room.messages,
    });

    socket.to(roomId).emit('player:joined', player);
    socket.to(roomId).emit('chat:message', systemMsg);
  });

  socket.on('player:move', ({ pos, rotY, isMoving }) => {
    const res = roomManager.movePlayer(socket.id, pos, rotY, isMoving);
    if (!res) return;
    if (res.freedSeatId) {
      io.to(res.roomId).emit('seat:updated', { seatId: res.freedSeatId, playerId: null });
      io.to(res.roomId).emit('player:updated', {
        id: socket.id,
        seatId: null,
        activity: 'chill',
      });
    }
  });

  socket.on('player:sit', ({ seatId }) => {
    const res = roomManager.sitPlayer(socket.id, seatId);
    if (!res.ok) {
      socket.emit('system:toast', { text: res.reason });
      return;
    }
    if (res.previousSeatId) {
      io.to(res.roomId).emit('seat:updated', { seatId: res.previousSeatId, playerId: null });
    }
    io.to(res.roomId).emit('seat:updated', { seatId: res.seatId, playerId: socket.id });
    io.to(res.roomId).emit('player:updated', {
      id: socket.id,
      seatId: res.seatId,
      position: res.player.position,
      rotationY: res.player.rotationY,
      isMoving: false,
    });
  });

  socket.on('player:stand', () => {
    const res = roomManager.standPlayer(socket.id);
    if (!res) return;
    io.to(res.roomId).emit('seat:updated', { seatId: res.freedSeatId, playerId: null });
    io.to(res.roomId).emit('player:updated', {
      id: socket.id,
      seatId: null,
      activity: 'chill',
      position: res.player.position,
      isMoving: false,
    });
  });

  socket.on('player:drink', ({ drink }) => {
    const res = roomManager.setPlayerDrink(socket.id, drink);
    if (!res.ok) {
      socket.emit('system:toast', { text: res.reason });
      return;
    }
    io.to(res.roomId).emit('player:updated', { id: socket.id, drink });
  });

  socket.on('player:activity', ({ activity }) => {
    const res = roomManager.setPlayerActivity(socket.id, activity);
    if (!res.ok) {
      socket.emit('system:toast', { text: res.reason });
      return;
    }
    io.to(res.roomId).emit('player:updated', { id: socket.id, activity });
  });

  socket.on('player:avatar', ({ avatar, name }) => {
    const res = roomManager.setPlayerAvatar(socket.id, avatar, name);
    if (!res) return;
    io.to(res.roomId).emit('player:updated', {
      id: socket.id,
      avatar: res.player.avatar,
      name: res.player.name,
    });
  });

  socket.on('player:emote', ({ emote }) => {
    const roomId = roomManager.getPlayerRoomId(socket.id);
    if (!roomId) return;
    io.to(roomId).emit('player:emote', {
      id: `em_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      playerId: socket.id,
      emote,
      timestamp: Date.now(),
    });
  });

  socket.on('player:voice_state', ({ isMuted, isSpeaking, isBroadcasting }) => {
    const res = roomManager.setPlayerVoiceState(socket.id, isMuted, isSpeaking, isBroadcasting);
    if (!res) return;
    socket.to(res.roomId).emit('player:updated', {
      id: socket.id,
      isMuted: res.player.isMuted,
      isSpeaking: res.player.isSpeaking,
      isBroadcasting: res.player.isBroadcasting,
    });
  });

  socket.on('chat:send', ({ text }) => {
    const res = roomManager.addChatMessage(socket.id, text);
    if (!res.ok) {
      socket.emit('system:toast', { text: res.reason });
      return;
    }
    io.to(res.roomId).emit('chat:message', res.message);
  });

  socket.on('env:set_weather', ({ weather }) => {
    const res = roomManager.setWeather(socket.id, weather);
    if (!res.ok) {
      socket.emit('system:toast', { text: res.reason });
      return;
    }
    io.to(res.roomId).emit('env:updated', {
      weather: res.room.state.weather,
      music: res.room.state.music,
      serverTimeMs: Date.now(),
      changedByName: res.changedByName,
    });
    io.to(res.roomId).emit('chat:message', res.systemMsg);
  });

  socket.on('env:set_music', ({ trackId, isPlaying }) => {
    const res = roomManager.setMusic(socket.id, trackId, isPlaying);
    if (!res) return;
    io.to(res.roomId).emit('env:updated', {
      weather: res.room.state.weather,
      music: res.room.state.music,
      serverTimeMs: Date.now(),
      changedByName: res.changedByName,
    });
    if (res.systemMsg) {
      io.to(res.roomId).emit('chat:message', res.systemMsg);
    }
  });

  socket.on('env:set_external_music', ({ url, label }) => {
    const res = roomManager.setExternalMusic(socket.id, url, label);
    if (!res.ok) {
      socket.emit('system:toast', { text: res.reason });
      return;
    }
    io.to(res.roomId).emit('env:updated', {
      weather: res.room.state.weather,
      music: res.room.state.music,
      serverTimeMs: Date.now(),
      changedByName: res.changedByName,
    });
    io.to(res.roomId).emit('chat:message', res.systemMsg);
  });

  socket.on('env:toggle_music_play', ({ isPlaying }) => {
    const res = roomManager.toggleMusicPlay(socket.id, isPlaying);
    if (!res) return;
    io.to(res.roomId).emit('env:updated', {
      weather: res.room.state.weather,
      music: res.room.state.music,
      serverTimeMs: Date.now(),
      changedByName: res.changedByName,
    });
  });

  socket.on('voice:signal', (payload) => {
    const senderRoom = roomManager.getPlayerRoomId(socket.id);
    const targetRoom = roomManager.getPlayerRoomId(payload.targetId);
    if (!senderRoom || senderRoom !== targetRoom) return;
    io.to(payload.targetId).emit('voice:signal', {
      ...payload,
      fromId: socket.id,
    });
  });

  // Automatic WSS binary PCM voice relay fallback when 4G/5G symmetric NAT blocks P2P WebRTC
  socket.on('voice:pcm', (payload) => {
    if (!payload || !payload.pcm || !Array.isArray(payload.targetIds)) return;
    const rawPcm: unknown = payload.pcm;
    const byteLen =
      rawPcm instanceof ArrayBuffer
        ? rawPcm.byteLength
        : Buffer.isBuffer(rawPcm)
        ? rawPcm.byteLength
        : ArrayBuffer.isView(rawPcm)
        ? rawPcm.byteLength
        : 0;
    if (byteLen === 0 || byteLen > 16384) return;

    const senderRoom = roomManager.getPlayerRoomId(socket.id);
    if (!senderRoom) return;

    const sampleRate =
      typeof payload.sampleRate === 'number' && payload.sampleRate >= 8000 && payload.sampleRate <= 48000
        ? payload.sampleRate
        : 12000;

    for (const targetId of payload.targetIds.slice(0, 8)) {
      if (targetId === socket.id) continue;
      if (roomManager.getPlayerRoomId(targetId) === senderRoom) {
        io.to(targetId).emit('voice:pcm', {
          fromId: socket.id,
          sampleRate,
          pcm: payload.pcm,
        });
      }
    }
  });

  socket.on('disconnect', () => {
    const res = roomManager.leaveRoom(socket.id);
    if (!res) return;
    if (res.freedSeatId) {
      io.to(res.roomId).emit('seat:updated', { seatId: res.freedSeatId, playerId: null });
    }
    io.to(res.roomId).emit('player:left', {
      playerId: socket.id,
      hostId: res.hostId,
    });
    if (res.systemMsg) {
      io.to(res.roomId).emit('chat:message', res.systemMsg);
    }
  });
});

// Broadcast batched movement deltas at ~15Hz
setInterval(() => {
  const batches = roomManager.flushDirtyDeltas();
  for (const batch of batches) {
    io.to(batch.roomId).emit('room:players_delta', batch.deltas);
  }
}, 66);

const HOST = process.env.HOST ?? '0.0.0.0';
httpServer.listen(PORT, HOST, () => {
  console.log(`[cafe-3d-server] Listening on http://${HOST}:${PORT}`);
});
