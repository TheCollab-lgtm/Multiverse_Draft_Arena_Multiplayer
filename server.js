const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: true } });
const PORT = process.env.PORT || 3000;
const rooms = new Map();

app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (_req, res) => res.json({ ok: true, service: 'Multiverse Draft Arena' }));

function makeCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code;
  do { code = Array.from({length: 6}, () => chars[Math.floor(Math.random()*chars.length)]).join(''); }
  while (rooms.has(code));
  return code;
}
function blankSnapshot(name) {
  return {
    game: { 1: [], 2: [], scores: {1:0,2:0}, phase: 1, hideDebuffs: false, sound: true },
    names: [name || 'Player 1', 'Player 2'],
    arena: '',
    victoryHtml: '',
    victoryDisplay: 'none'
  };
}
function roomCount(room) {
  const r = rooms.get(room);
  return r ? r.players.size : 0;
}
function notifyCount(room) {
  io.to(room).emit('player-count', roomCount(room));
}
function joinRoom(socket, roomCode, token, name, create) {
  const room = String(roomCode || '').toUpperCase();
  if (!rooms.has(room)) {
    socket.emit('room-error', 'Room not found. Check the code and try again.');
    return;
  }
  const data = rooms.get(room);
  let slot = data.tokens.get(token);
  if (!slot) {
    const occupied = new Set(data.tokens.values());
    slot = !occupied.has(1) ? 1 : !occupied.has(2) ? 2 : 3;
    data.tokens.set(token, slot);
  }
  socket.join(room);
  data.players.add(socket.id);
  socket.data.room = room;
  socket.data.token = token;
  socket.data.slot = slot;
  if (slot === 2 && name && data.snapshot.names[1] === 'Player 2') data.snapshot.names[1] = name;
  socket.emit('room-joined', { room, slot, snapshot: data.snapshot });
  notifyCount(room);
}

io.on('connection', socket => {
  socket.on('create-room', ({token, name} = {}) => {
    if (!token) return socket.emit('room-error', 'Could not identify this browser. Refresh and try again.');
    const code = makeCode();
    rooms.set(code, { tokens: new Map([[token, 1]]), snapshot: blankSnapshot(name), players: new Set([socket.id]) });
    socket.join(code);
    socket.data.room = code; socket.data.token = token; socket.data.slot = 1;
    socket.emit('room-joined', { room: code, slot: 1, snapshot: rooms.get(code).snapshot });
    notifyCount(code);
  });
  socket.on('join-room', ({room, token, name} = {}) => {
    if (!room || !token) return socket.emit('room-error', 'Enter a valid room code.');
    joinRoom(socket, room, token, name, false);
  });
  socket.on('state-update', ({room, token, snapshot} = {}) => {
    const code = String(room || '').toUpperCase();
    const data = rooms.get(code);
    if (!data || socket.data.room !== code || socket.data.token !== token || !snapshot || !snapshot.game) return;
    data.snapshot = snapshot;
    socket.to(code).emit('state-update', snapshot);
  });
  socket.on('leave-room', ({room} = {}) => {
    const code = String(room || '').toUpperCase();
    socket.leave(code);
    if (rooms.has(code)) { rooms.get(code).players.delete(socket.id); notifyCount(code); }
    socket.data.room = null;
  });
  socket.on('disconnect', () => {
    const code = socket.data.room;
    if (code && rooms.has(code)) { rooms.get(code).players.delete(socket.id); notifyCount(code); }
  });
});

server.listen(PORT, () => console.log(`Multiverse Draft Arena running on port ${PORT}`));
