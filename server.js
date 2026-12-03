const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: true } });
const PORT = process.env.PORT || 3000;
const rooms = new Map();
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public'), {
  setHeaders: (res, filePath) => {
    if (filePath.toLowerCase().endsWith('.html')) {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
    }
  }
}));

// Keep the PixelLab secret on the server; never expose it to browser code.
app.post('/api/pixel-art', async (req, res) => {
  try {
    const apiKey = process.env.PIXELLAB_API_KEY;
    if (!apiKey) return res.status(503).json({ error: 'PixelLab is not configured on the server yet.' });
    const { name, universe, powerTier, summary } = req.body || {};
    if (!name || typeof name !== 'string') return res.status(400).json({ error: 'A character name is required.' });
    const description = `Polished modern 16-bit RPG pixel-art character portrait of ${name}, from ${universe || 'a fantasy multiverse'}. ${powerTier || ''}. ${summary || ''} Bust portrait, centered single character, expressive recognizable silhouette, crisp pixel clusters, restrained detailed shading, dramatic but clean background, consistent collectible video-game card art, no text, no letters, no watermark.`.slice(0, 1800);
    const apiResponse = await fetch('https://api.pixellab.ai/v2/create-image-pixen', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ description, image_size: { width: 128, height: 128 }, seed: Math.floor(Math.random() * 2147483647) })
    });
    const data = await apiResponse.json().catch(() => ({}));
    if (!apiResponse.ok) {
      const message = data.detail || data.error || data.message || `PixelLab returned ${apiResponse.status}`;
      return res.status(apiResponse.status).json({ error: String(message).slice(0, 400) });
    }
    const raw = data.image?.base64 || data.image?.data || data.base64 || data.image;
    if (typeof raw !== 'string') return res.status(502).json({ error: 'PixelLab responded, but no image data was found.' });
    const image = raw.startsWith('data:') ? raw : `data:image/png;base64,${raw}`;
    return res.json({ image });
  } catch (error) {
    console.error('PixelLab generation failed:', error);
    return res.status(500).json({ error: 'The image service could not complete the request. Please try again.' });
  }
});
app.get('/health', (_req, res) => res.json({ ok: true, service: 'Multiverse Draft Arena' }));
function makeCode() { const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let code; do { code=Array.from({length:6},()=>chars[Math.floor(Math.random()*chars.length)]).join(''); } while(rooms.has(code)); return code; }
function blankSnapshot(name) { return { game:{1:[],2:[],scores:{1:0,2:0},phase:1,hideDebuffs:false,sound:true}, names:[name||'Player 1','Player 2'], arena:'', victoryHtml:'', victoryDisplay:'none' }; }
function notifyCount(room) { const r=rooms.get(room); if(r) io.to(room).emit('player-count',r.players.size); }
function joinRoom(socket, roomCode, token, name) { const room=String(roomCode||'').toUpperCase(); if(!rooms.has(room)) return socket.emit('room-error','Room not found. Check the code and try again.'); const data=rooms.get(room); let slot=data.tokens.get(token); if(!slot) { const occupied=new Set(data.tokens.values()); slot=!occupied.has(1)?1:!occupied.has(2)?2:3; data.tokens.set(token,slot); } socket.join(room); data.players.add(socket.id); socket.data.room=room; socket.data.token=token; socket.data.slot=slot; if(slot===2 && name && data.snapshot.names[1]==='Player 2') data.snapshot.names[1]=name; socket.emit('room-joined',{room,slot,snapshot:data.snapshot}); notifyCount(room); }
io.on('connection',socket=>{
 socket.on('create-room',({token,name}={})=>{ if(!token)return socket.emit('room-error','Could not identify this browser. Refresh and try again.'); const code=makeCode(); rooms.set(code,{tokens:new Map([[token,1]]),snapshot:blankSnapshot(name),players:new Set([socket.id])}); socket.join(code); socket.data.room=code; socket.data.token=token; socket.data.slot=1; socket.emit('room-joined',{room:code,slot:1,snapshot:rooms.get(code).snapshot}); notifyCount(code); });
 socket.on('join-room',({room,token,name}={})=>{ if(!room||!token)return socket.emit('room-error','Enter a valid room code.'); joinRoom(socket,room,token,name); });
 socket.on('state-update',({room,token,snapshot}={})=>{ const code=String(room||'').toUpperCase(); const data=rooms.get(code); if(!data||socket.data.room!==code||socket.data.token!==token||!snapshot||!snapshot.game)return; data.snapshot=snapshot; socket.to(code).emit('state-update',snapshot); });
 socket.on('leave-room',({room}={})=>{ const code=String(room||'').toUpperCase(); socket.leave(code); if(rooms.has(code)){rooms.get(code).players.delete(socket.id);notifyCount(code);} socket.data.room=null; });
 socket.on('disconnect',()=>{const code=socket.data.room;if(code&&rooms.has(code)){rooms.get(code).players.delete(socket.id);notifyCount(code);}});
});
server.listen(PORT,()=>console.log(`Multiverse Draft Arena running on port ${PORT}`));