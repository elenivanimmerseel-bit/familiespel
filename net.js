// Verbinding tussen het grote scherm (host) en de gsm's (spelers).
// Standaard via PeerJS (WebRTC, rechtstreeks tussen toestellen). Lukt dat niet,
// dan neemt de reserveverbinding in relay.js het over.
// Met ?local=1 in de adresbalk via BroadcastChannel: handig om op één laptop
// te testen met meerdere tabbladen, zonder internet.

import { relayPossible, relayHost, relayClient } from './relay.js';

const PREFIX = 'feestspel-v1-';
const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ';
const HEARTBEAT_MS = 2000;
const TIMEOUT_MS = 7000;
const RELAY_AFTER_MS = 3500; // zo lang krijgt de rechtstreekse verbinding een voorsprong
// De standaardlijst van PeerJS bevat doorgeefservers die niet meer bestaan.
const PEER_OPTIONS = {
  debug: 1,
  config: { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] },
};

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

// Sommige browsers blokkeren opslag volledig: dan onthouden we het enkel zolang de pagina open is.
const memory = {};
export const store = {
  get(k) { try { return sessionStorage.getItem(k); } catch (e) { return memory[k] || null; } },
  set(k, v) { memory[k] = v; try { sessionStorage.setItem(k, v); } catch (e) {} },
};
function randomSecret() {
  return [...crypto.getRandomValues(new Uint8Array(16))].map((b) => 'abcdefghijklmnopqrstuvwxyz234567'[b % 32]).join('');
}

/* ---------------------------------------------------------------- HOST */
// handlers: { join(cid), leave(cid), message(cid, msg), status(s), url() }
// url() wordt geroepen als de link in de QR-code verandert.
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
    if (msg && msg.t === 'ping') return api.send(cid, { t: 'pong' });
    handlers.message(cid, msg);
  };

  setInterval(() => {
    const now = Date.now();
    for (const [cid, c] of conns) if (now - c.lastSeen > TIMEOUT_MS) drop(cid);
  }, 1000);

  const api = {
    code: null,
    secret: null,
    send(cid, msg) { const c = conns.get(cid); if (c) try { c.send(msg); } catch (e) {} },
    joinUrl() {
      const base = location.href.replace(/[^/]*([?#].*)?$/, '');
      return `${base}speler.html?k=${api.code}${api.secret ? '&s=' + api.secret : ''}${isLocal() ? '&local=1' : ''}`;
    },
  };

  if (isLocal()) {
    api.code = 'TEST';
    const bc = new BroadcastChannel('feestspel-' + api.code);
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

  api.code = store.get('feestspel-code') || randomCode();
  api.secret = store.get('feestspel-secret') || randomSecret();
  store.set('feestspel-code', api.code);
  store.set('feestspel-secret', api.secret);

  let peerUp = false;
  let relayUp = false;
  const showStatus = () => handlers.status(peerUp || relayUp ? 'online' : 'reconnecting');

  if (relayPossible(api.secret)) {
    relayHost(api.secret, {
      status(count) { relayUp = count > 0; showStatus(); },
      message(cid, msg, reply) {
        const known = conns.get(cid);
        if (known) known.send = reply;
        else {
          conns.set(cid, { lastSeen: Date.now(), send: reply, close: () => {} });
          handlers.join(cid);
          // Een gsm die we (niet meer) kennen: vragen wie het is.
          if (!msg || msg.t !== 'hello') reply({ t: 'who' });
        }
        receive(cid, msg);
      },
    }).catch((e) => console.warn('Reserveverbinding lukt niet', e));
  }

  // PeerJS
  const start = () => {
    const peer = new Peer(PREFIX + api.code, PEER_OPTIONS);
    let everOpen = false;
    let taken = 0;
    let timer = null;
    // Nooit te snel opgeven: lopende verbindingen met gsm's blijven werken zonder PeerJS-server.
    const again = (ms) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (peer.destroyed) start();
        else if (peer.disconnected) try { peer.reconnect(); } catch (e) {}
      }, ms);
    };
    peer.on('open', () => { everOpen = true; taken = 0; peerUp = true; showStatus(); });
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
    peer.on('disconnected', () => { peerUp = false; showStatus(); again(everOpen ? 2000 : 3000); });
    peer.on('error', (err) => {
      if (err.type === 'unavailable-id') {
        // Na een onderbreking houdt de server onze eigen code nog even bezet: eerst wachten.
        // Blijft ze bezet (bv. ander tabblad), dan een nieuwe code én een nieuwe QR-code.
        if (++taken < (everOpen ? 40 : 1)) return again(3000);
        clearTimeout(timer);
        peer.destroy();
        clearTimeout(timer);
        api.code = randomCode();
        store.set('feestspel-code', api.code);
        if (handlers.url) handlers.url();
        start();
      } else {
        console.warn('PeerJS fout', err.type, err);
      }
    });
  };
  if (window.Peer) start();
  else console.warn('PeerJS is niet geladen');
  return Promise.resolve(api);
}

/* -------------------------------------------------------------- CLIENT */
// handlers: { message(msg), status(s) }   status: 'connecting' | 'online' | 'lost'
// secret: de sleutel uit de QR-code, voor de reserveverbinding.
export function createClient(code, secret, handlers) {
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

  handlers.status('connecting');

  if (isLocal()) {
    const cid = randomId();
    const bc = new BroadcastChannel('feestspel-' + code);
    let lastHeard = 0;
    setInterval(() => api.send({ t: 'ping' }), HEARTBEAT_MS);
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

  // Twee mogelijke wegen naar het grote scherm. Rechtstreeks (p2p) is het snelst en krijgt voorrang.
  const links = { p2p: null, relay: null }; // { send, close, lastHeard, answers }
  let current = null;
  const choose = () => {
    const best = links.p2p || links.relay;
    if (best === current) return;
    current = best;
    sendFn = best && best.send;
    setOnline(!!best);
    if (best && api.onOpen) api.onOpen(best.send);
  };
  const heard = (name, msg) => {
    const link = links[name];
    if (link) link.lastHeard = Date.now();
    if (!msg) return;
    if (msg.t === 'pong') { if (link) link.answers = true; return; }
    if (msg.t === 'who') { if (link && link === current && api.onOpen) api.onOpen(link.send); return; }
    if (link === current) handlers.message(msg);
  };
  setInterval(() => {
    if (!current) return;
    // Het scherm antwoordt niet meer, ook al lijkt de verbinding nog open.
    if (current.answers && Date.now() - current.lastHeard > TIMEOUT_MS) current.close();
    else api.send({ t: 'ping' });
  }, HEARTBEAT_MS);

  // Weg 1: de reserveverbinding, enkel zolang rechtstreeks niet lukt.
  let relay = null;
  const startRelay = () => {
    if (relay || links.p2p || !relayPossible(secret)) return;
    relay = relayClient(secret, randomId(), {
      open(send, close) { links.relay = { send, close, lastHeard: Date.now(), answers: true }; choose(); },
      message: (msg) => heard('relay', msg),
      close() { links.relay = null; choose(); },
    });
  };
  const stopRelay = () => {
    if (relay) relay.stop();
    relay = null;
    links.relay = null;
  };
  setTimeout(startRelay, RELAY_AFTER_MS);

  // Weg 2: rechtstreeks via PeerJS.
  let peer = null;
  let conn = null;
  let connecting = false;
  let tries = 0;
  let retryTimer = null;
  const retry = () => {
    clearTimeout(retryTimer);
    retryTimer = setTimeout(connect, Math.min(1500 * 2 ** tries++, 30000));
  };

  function connect() {
    if (connecting || links.p2p || !peer || peer.destroyed) return;
    if (peer.disconnected) { try { peer.reconnect(); } catch (e) {} return; }
    if (!peer.open) return; // 'open' roept ons straks zelf
    const mine = peer.connect(PREFIX + code, { reliable: true });
    if (!mine) return retry();
    connecting = true;
    conn = mine;
    const lost = () => {
      if (conn !== mine) return;
      conn = null;
      connecting = false;
      clearTimeout(tooLong);
      const was = links.p2p;
      links.p2p = null;
      try { mine.close(); } catch (e) {}
      if (was) startRelay();
      choose();
      retry();
    };
    const tooLong = setTimeout(lost, 12000);
    mine.on('open', () => {
      if (conn !== mine) return;
      clearTimeout(tooLong);
      connecting = false;
      tries = 0;
      links.p2p = { send: (m) => mine.send(m), close: lost, lastHeard: Date.now(), answers: false };
      choose();
      stopRelay();
    });
    mine.on('data', (d) => { if (conn === mine) heard('p2p', d); });
    mine.on('close', lost);
    mine.on('error', lost);
  }

  const startPeer = () => {
    peer = new Peer(PEER_OPTIONS);
    const mine = peer;
    peer.on('open', connect);
    peer.on('disconnected', () => setTimeout(() => {
      if (mine.destroyed) startPeer();
      else if (mine.disconnected) try { mine.reconnect(); } catch (e) {}
    }, 2500));
    peer.on('error', (err) => {
      // Het scherm is (nog) niet gevonden: deze poging stoppen en later opnieuw.
      if (err.type === 'peer-unavailable' && connecting) {
        const c = conn;
        conn = null;
        connecting = false;
        try { c.close(); } catch (e) {}
        retry();
      } else console.warn('PeerJS fout', err.type, err);
    });
  };
  // Zonder WebRTC of PeerJS blijft de reserveverbinding over.
  if (window.Peer && window.RTCPeerConnection) startPeer();
  else startRelay();

  // Gsm komt terug uit slaapstand: meteen opnieuw verbinden.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && !online) { tries = 0; connect(); }
  });

  return api;
}
