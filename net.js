// Verbinding tussen het grote scherm (host) en de gsm's (spelers).
// Standaard via PeerJS (WebRTC, rechtstreeks tussen toestellen).
// Met ?local=1 in de adresbalk via BroadcastChannel: handig om op één laptop
// te testen met meerdere tabbladen, zonder internet.

const PREFIX = 'fennespel-v1-';
const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ';
const HEARTBEAT_MS = 2000;
const TIMEOUT_MS = 7000;

export const isLocal = () => new URLSearchParams(location.search).has('local');

function randomCode() {
  let s = '';
  for (let i = 0; i < 4; i++) s += LETTERS[Math.floor(Math.random() * LETTERS.length)];
  return s;
}
export function randomId(n = 10) {
  let s = '';
  const a = 'abcdefghijklmnopqrstuvwxyz0123456789';
  for (let i = 0; i < n; i++) s += a[Math.floor(Math.random() * a.length)];
  return s;
}

/* ---------------------------------------------------------------- HOST */
// handlers: { join(cid), leave(cid), message(cid, msg), status(s) }
export function createHost(handlers) {
  const conns = new Map(); // cid -> { send(msg), lastSeen, close() }

  const touch = (cid) => { const c = conns.get(cid); if (c) c.lastSeen = Date.now(); };
  const drop = (cid) => {
    const c = conns.get(cid);
    if (!c) return;
    conns.delete(cid);
    try { c.close(); } catch (e) {}
    handlers.leave(cid);
  };
  const receive = (cid, msg) => {
    touch(cid);
    if (msg && msg.t === 'ping') return;
    handlers.message(cid, msg);
  };

  setInterval(() => {
    const now = Date.now();
    for (const [cid, c] of conns) if (now - c.lastSeen > TIMEOUT_MS) drop(cid);
  }, 1000);

  const api = {
    code: null,
    send(cid, msg) { const c = conns.get(cid); if (c) try { c.send(msg); } catch (e) {} },
    joinUrl() {
      const base = location.href.replace(/[^/]*([?#].*)?$/, '');
      return `${base}speler.html?k=${api.code}${isLocal() ? '&local=1' : ''}`;
    },
  };

  if (isLocal()) {
    api.code = 'TEST';
    const bc = new BroadcastChannel('fennespel-' + api.code);
    bc.onmessage = (ev) => {
      const { kind, cid, msg } = ev.data || {};
      if (kind !== 'c2h') return;
      if (!conns.has(cid)) {
        conns.set(cid, {
          lastSeen: Date.now(),
          send: (m) => bc.postMessage({ kind: 'h2c', cid, msg: m }),
          close: () => {},
        });
        handlers.join(cid);
      }
      receive(cid, msg);
    };
    setTimeout(() => handlers.status('online'), 0);
    return Promise.resolve(api);
  }

  // PeerJS
  return new Promise((resolve) => {
    let code = sessionStorage.getItem('fennespel-code') || randomCode();
    let resolved = false;
    const start = () => {
      const peer = new Peer(PREFIX + code, { debug: 1 });
      peer.on('open', () => {
        api.code = code;
        sessionStorage.setItem('fennespel-code', code);
        handlers.status('online');
        if (!resolved) { resolved = true; resolve(api); }
      });
      peer.on('connection', (conn) => {
        const cid = conn.connectionId;
        conn.on('open', () => {
          conns.set(cid, {
            lastSeen: Date.now(),
            send: (m) => conn.send(m),
            close: () => conn.close(),
          });
          handlers.join(cid);
        });
        conn.on('data', (d) => receive(cid, d));
        conn.on('close', () => drop(cid));
        conn.on('error', () => drop(cid));
      });
      peer.on('disconnected', () => {
        handlers.status('reconnecting');
        setTimeout(() => { try { peer.reconnect(); } catch (e) {} }, 1000);
      });
      peer.on('error', (err) => {
        if (err.type === 'unavailable-id') {
          // Code al in gebruik (bv. ander tabblad): nieuwe code kiezen.
          peer.destroy();
          code = randomCode();
          start();
        } else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(err.type)) {
          handlers.status('offline');
          peer.destroy();
          setTimeout(start, 3000);
        } else {
          console.warn('PeerJS fout', err.type, err);
        }
      });
    };
    start();
  });
}

/* -------------------------------------------------------------- CLIENT */
// handlers: { message(msg), status(s) }   status: 'connecting' | 'online' | 'lost'
export function createClient(code, handlers) {
  let sendFn = null;
  let online = false;
  const setOnline = (v) => {
    if (online === v) return;
    online = v;
    handlers.status(v ? 'online' : 'lost');
  };

  const api = {
    send(msg) { if (sendFn && online) try { sendFn(msg); } catch (e) {} },
    onOpen: null,
  };

  setInterval(() => api.send({ t: 'ping' }), HEARTBEAT_MS);
  handlers.status('connecting');

  if (isLocal()) {
    const cid = randomId();
    const bc = new BroadcastChannel('fennespel-' + code);
    let lastHeard = 0;
    bc.onmessage = (ev) => {
      const d = ev.data || {};
      if (d.kind !== 'h2c' || d.cid !== cid) return;
      lastHeard = Date.now();
      setOnline(true);
      handlers.message(d.msg);
    };
    sendFn = (m) => bc.postMessage({ kind: 'c2h', cid, msg: m });
    // In lokale modus is er geen "open" event: we sturen hello tot het scherm antwoordt.
    const hello = () => { if (!online) { sendFn({ t: 'ping' }); api.onOpen && api.onOpen(sendFn); } };
    setInterval(() => {
      if (online && Date.now() - lastHeard > TIMEOUT_MS) setOnline(false);
      hello();
    }, 1500);
    setTimeout(hello, 50);
    return api;
  }

  let peer = null;
  let conn = null;
  let connecting = false;

  const connect = () => {
    if (connecting || !peer || peer.destroyed) return;
    if (peer.disconnected) { try { peer.reconnect(); } catch (e) {} return; }
    connecting = true;
    conn = peer.connect(PREFIX + code, { reliable: true });
    const thisConn = conn;
    conn.on('open', () => {
      connecting = false;
      sendFn = (m) => thisConn.send(m);
      setOnline(true);
      api.onOpen && api.onOpen(sendFn);
    });
    conn.on('data', (d) => handlers.message(d));
    const lost = () => {
      if (conn !== thisConn) return;
      connecting = false;
      setOnline(false);
      setTimeout(connect, 1500);
    };
    conn.on('close', lost);
    conn.on('error', lost);
    // Als het openen te lang duurt, opnieuw proberen.
    setTimeout(() => { if (connecting && conn === thisConn) { try { thisConn.close(); } catch (e) {} lost(); } }, 8000);
  };

  const startPeer = () => {
    peer = new Peer({ debug: 1 });
    peer.on('open', connect);
    peer.on('disconnected', () => setTimeout(() => { try { peer.reconnect(); } catch (e) {} }, 1000));
    peer.on('error', (err) => {
      if (err.type === 'peer-unavailable') {
        connecting = false;
        setTimeout(connect, 2000);
      } else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(err.type)) {
        connecting = false;
        setOnline(false);
        try { peer.destroy(); } catch (e) {}
        setTimeout(startPeer, 2500);
      }
    });
  };
  startPeer();

  // Gsm komt terug uit slaapstand: meteen opnieuw verbinden.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && !online) connect();
  });

  return api;
}
