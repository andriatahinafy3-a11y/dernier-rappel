// Remplace la "salle temps réel" de Claude par un WebSocket vers server.js
(function () {
  const URL_WS = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host;
  let sock = null, conn = null; const rooms = {};
  function connect() {
    if (conn) return conn;
    conn = new Promise((ok, no) => {
      let s; try { s = new WebSocket(URL_WS); } catch (e) { conn = null; return no({ code: 'upstream_error' }); }
      sock = s;
      s.onopen = () => ok(s);
      s.onerror = () => { if (conn) { conn = null; no({ code: 'upstream_error' }); } };
      s.onclose = () => { conn = null; sock = null; for (const k in rooms) { rooms[k]._conn = false; rooms[k]._peers = []; } };
      s.onmessage = ev => {
        let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
        const r = rooms[m.room]; if (!r) return;
        if (m.t === 'peers') r._peers = m.peers.map(p => ({ peer: p.id, by: null, isMe: p.id === m.you, sameTab: p.id === m.you, kind: 'viewer', guest: false, presence: p.pres || {} }));
        else if (m.t === 'joined') { r._joined = true; r._res && r._res(r); }
        else if (m.t === 'error' && r._rej) r._rej({ code: m.code });
      };
    });
    return conn;
  }
  const send = o => { if (sock && sock.readyState === 1) sock.send(JSON.stringify(o)); };
  async function join(name) {
    await connect();
    if (rooms[name] && rooms[name]._conn) return rooms[name];
    const R = { name, _peers: [], _conn: true, _joined: false,
      peers: () => R._peers,
      presence: p => { send({ t: 'pres', room: name, patch: p }); return Promise.resolve(); },
      connected: () => R._conn && !!sock,
      leave: () => { send({ t: 'leave', room: name }); delete rooms[name]; return Promise.resolve(); } };
    rooms[name] = R;
    return new Promise((ok, no) => {
      R._res = ok; R._rej = e => { delete rooms[name]; no(e); };
      send({ t: 'join', room: name });
      setTimeout(() => { if (rooms[name] === R && !R._joined) { delete rooms[name]; no({ code: 'upstream_error' }); } }, 8000);
    });
  }
  globalThis.claude = { use: async n => (n === 'room' ? { join } : null) };
})();
