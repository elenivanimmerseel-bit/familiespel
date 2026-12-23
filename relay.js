// Reserveverbinding: als een gsm het grote scherm niet rechtstreeks kan bereiken
// (bv. op 4G/5G of gastenwifi), lopen de berichten via een gratis openbare doorgeefserver (MQTT).
// Alles wordt versleuteld met een geheime sleutel die enkel in de QR-code staat.

const BROKERS = [
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://broker.emqx.io:8084/mqtt',
];
const KEEPALIVE_S = 30;
const enc = new TextEncoder();
const dec = new TextDecoder();

export const relayPossible = (secret) => !!(secret && window.WebSocket && window.crypto && crypto.subtle);

/* ------------------------------------------------ versleutelen en adres */
async function openRoom(secret) {
  const hash = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)));
  const key = await crypto.subtle.importKey('raw', await hash('sleutel:' + secret), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const room = [...(await hash('kamer:' + secret))].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
  return {
    base: 'feestspel/' + room,
    async seal(obj) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(obj))));
      const out = new Uint8Array(12 + data.length);
      out.set(iv);
      out.set(data, 12);
      return out;
    },
    async unseal(bytes) {
      const data = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, key, bytes.slice(12));
      return JSON.parse(dec.decode(data));
    },
  };
}

/* --------------------------------------------- heel kleine MQTT-client */
const str = (s) => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
function packet(type, head, body = new Uint8Array(0)) {
  const len = [];
  let n = head.length + body.length;
  do { let b = n % 128; n = Math.floor(n / 128); if (n) b |= 128; len.push(b); } while (n);
  const out = new Uint8Array(1 + len.length + head.length + body.length);
  out.set([type, ...len, ...head]);
  out.set(body, 1 + len.length + head.length);
  return out;
}

// on: { open(), close(), data(bytes) }
function mqtt(url, topic, on) {
  const ws = new WebSocket(url, 'mqtt');
  ws.binaryType = 'arraybuffer';
  let buf = new Uint8Array(0);
  let open = false;
  let closed = false;
  let beat = null;
  const end = () => {
    if (closed) return;
    closed = true;
    clearInterval(beat);
    clearTimeout(giveUp);
    try { ws.close(); } catch (e) {}
    on.close();
  };
  const giveUp = setTimeout(end, 10000);
  ws.onopen = () => ws.send(packet(0x10, [...str('MQTT'), 4, 2, 0, KEEPALIVE_S, ...str('fs' + Math.random().toString(36).slice(2, 14))]));
  ws.onclose = end;
  ws.onerror = end;
  ws.onmessage = (ev) => {
    const add = new Uint8Array(ev.data);
    const all = new Uint8Array(buf.length + add.length);
    all.set(buf);
    all.set(add, buf.length);
    buf = all;
    while (buf.length >= 2) {
      let len = 0, mul = 1, i = 1, b;
      do {
        if (i >= buf.length) return; // lengte nog niet volledig binnen
        if (i > 4) return end(); // ongeldig bericht
        b = buf[i++];
        len += (b & 127) * mul;
        mul *= 128;
      } while (b & 128);
      if (buf.length < i + len) return;
      const type = buf[0] >> 4;
      const body = buf.slice(i, i + len);
      buf = buf.slice(i + len);
      if (type === 2) {
        if (body[1] !== 0) return end();
        ws.send(packet(0x82, [0, 1, ...str(topic), 0]));
      } else if (type === 9) {
        if (body[2] === 128) return end();
        open = true;
        clearTimeout(giveUp);
        beat = setInterval(() => { if (ws.readyState === 1) ws.send(packet(0xc0, [])); }, (KEEPALIVE_S * 1000) / 2);
        on.open();
      } else if (type === 3) {
        on.data(body.slice(2 + (body[0] << 8) + body[1]));
      }
    }
  };
  return {
    publish(to, bytes) { if (open && ws.readyState === 1) ws.send(packet(0x30, str(to), bytes)); },
    close: end,
  };
}

// Berichten één voor één verwerken, zodat de volgorde altijd klopt.
function queue() {
  let last = Promise.resolve();
  return (job) => { last = last.then(job).catch(() => {}); };
}

/* ---------------------------------------------------- het grote scherm */
// Luistert op alle doorgeefservers tegelijk. on: { message(cid, msg, reply), status(aantalOpen) }
export async function relayHost(secret, on) {
  const room = await openRoom(secret);
  let count = 0;
  for (const url of BROKERS) {
    const incoming = queue();
    const outgoing = queue();
    let wait = 2000;
    const start = () => {
      let wasOpen = false;
      const link = mqtt(url, room.base + '/h', {
        open() { wasOpen = true; wait = 2000; on.status(++count); },
        close() {
          if (wasOpen) on.status(--count);
          setTimeout(start, wait);
          wait = Math.min(wait * 2, 60000);
        },
        data: (bytes) => incoming(async () => {
          const { f, m } = await room.unseal(bytes);
          on.message('r-' + f, m, reply(f));
        }),
      });
      const reply = (f) => (m) => outgoing(async () => link.publish(`${room.base}/c/${f}`, await room.seal(m)));
    };
    start();
  }
}

/* -------------------------------------------------------------- de gsm */
// Probeert de doorgeefservers om de beurt tot het grote scherm antwoordt.
// on: { open(send), message(msg), close() }   geeft { stop() } terug
export function relayClient(secret, id, on) {
  let stopped = false;
  let link = null;
  let turn = 0;
  let failed = 0;
  (async () => {
    const room = await openRoom(secret);
    const attempt = () => {
      if (stopped) return;
      const incoming = queue();
      const outgoing = queue();
      let answered = false;
      let knock = null;
      let noAnswer = null;
      const send = (m) => outgoing(async () => my.publish(room.base + '/h', await room.seal({ f: id, m })));
      const my = mqtt(BROKERS[turn++ % BROKERS.length], `${room.base}/c/${id}`, {
        open() {
          send({ t: 'ping' });
          knock = setInterval(() => send({ t: 'ping' }), 1000);
          noAnswer = setTimeout(() => my.close(), 4000);
        },
        close() {
          clearInterval(knock);
          clearTimeout(noAnswer);
          if (answered && !stopped) on.close();
          failed = answered ? 0 : failed + 1;
          setTimeout(attempt, Math.min(500 * 2 ** Math.floor(failed / BROKERS.length), 15000));
        },
        data: (bytes) => incoming(async () => {
          const msg = await room.unseal(bytes);
          if (stopped) return;
          if (!answered) {
            answered = true;
            clearInterval(knock);
            clearTimeout(noAnswer);
            on.open(send, () => my.close());
          }
          on.message(msg);
        }),
      });
      link = my;
    };
    attempt();
  })();
  return { stop() { stopped = true; if (link) link.close(); } };
}
