// Serveur de "Dernier Rappel" : fichiers statiques + salles temps réel (WebSocket)
const http = require('http'), fs = require('fs'), path = require('path');
const { WebSocketServer } = require('ws');
const PORT = process.env.PORT || 3000, PUB = __dirname, MAXP = 8;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.glb': 'model/gltf-binary', '.json': 'application/json', '.png': 'image/png' };
const PRIVES = new Set(['/server.js', '/package.json', '/package-lock.json', '/render.yaml', '/README.md']);

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  if (p.startsWith('/models/')) p = p.slice(7);
  if (PRIVES.has(p)) { res.writeHead(403); return res.end(); }
  const f = path.normalize(path.join(PUB, p));
  if (!f.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (e, d) => {
    if (e) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'public, max-age=3600' });
    res.end(d);
  });
});

const wss = new WebSocketServer({ server, maxPayload: 8192 });
const rooms = new Map();   // nom -> Map(id -> { ws, pres })
const dirty = new Set();
const rid = () => Math.random().toString(36).slice(2, 10);

function leave(ws, name) {
  const r = rooms.get(name); if (!r) return;
  r.delete(ws.id); ws.rooms.delete(name);
  if (!r.size) rooms.delete(name); else dirty.add(name);
}

wss.on('connection', ws => {
  ws.id = rid(); ws.alive = true; ws.rooms = new Set();
  ws.on('pong', () => { ws.alive = true; });
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m.room !== 'string' || !/^[a-z0-9][a-z0-9_.-]{0,47}$/.test(m.room)) return;
    if (m.t === 'join') {
      let r = rooms.get(m.room);
      if (!r) { r = new Map(); rooms.set(m.room, r); }
      if (!r.has(ws.id) && r.size >= MAXP) return ws.send(JSON.stringify({ t: 'error', room: m.room, code: 'full' }));
      if (ws.rooms.size >= 4 && !ws.rooms.has(m.room)) return;
      r.set(ws.id, { ws, pres: {} }); ws.rooms.add(m.room);
      ws.send(JSON.stringify({ t: 'joined', room: m.room })); dirty.add(m.room);
    } else if (m.t === 'pres') {
      const r = rooms.get(m.room), c = r && r.get(ws.id);
      if (!c || !m.patch || typeof m.patch !== 'object') return;
      Object.assign(c.pres, m.patch);
      for (const k in c.pres) if (c.pres[k] === null) delete c.pres[k];
      if (JSON.stringify(c.pres).length > 6000) c.pres = {};
      dirty.add(m.room);
    } else if (m.t === 'leave') leave(ws, m.room);
  });
  ws.on('close', () => { for (const n of [...ws.rooms]) leave(ws, n); });
});

// Diffusion groupée (10 fois par seconde)
setInterval(() => {
  for (const n of dirty) {
    const r = rooms.get(n); if (!r) continue;
    const peers = [...r].map(([id, c]) => ({ id, pres: c.pres }));
    for (const [id, c] of r) if (c.ws.readyState === 1) c.ws.send(JSON.stringify({ t: 'peers', room: n, you: id, peers }));
  }
  dirty.clear();
}, 100);
setInterval(() => wss.clients.forEach(ws => { if (!ws.alive) return ws.terminate(); ws.alive = false; ws.ping(); }), 30000);

server.listen(PORT, () => console.log('Dernier Rappel : http://localhost:' + PORT));
