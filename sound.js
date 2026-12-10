// Alle geluiden worden live gemaakt met de Web Audio API: geen geluidsbestanden nodig.
let ctx = null;
let master = null;
let musicGain = null;

export function unlockAudio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.8;
    master.connect(ctx.destination);
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.22;
    musicGain.connect(master);
  }
  if (ctx.state === 'suspended') ctx.resume();
}
const ready = () => ctx && ctx.state === 'running';

function tone(freq, dur, { type = 'sine', vol = 0.3, when = 0, slide = 0, out = master, attack = 0.005 } = {}) {
  if (!ready()) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.05);
}
function noise(dur, { vol = 0.3, when = 0, filter = 1200, q = 1, type = 'bandpass', sweep = 0 } = {}) {
  if (!ready()) return;
  const t = ctx.currentTime + when;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(filter, t);
  if (sweep) f.frequency.exponentialRampToValueAtTime(filter + sweep, t + dur);
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

export const sfx = {
  tap() { tone(660, 0.08, { type: 'triangle', vol: 0.2 }); },
  pop() { tone(500, 0.12, { type: 'sine', vol: 0.35, slide: 600 }); },
  ding() { tone(1046, 0.3, { type: 'triangle', vol: 0.3 }); tone(1568, 0.4, { type: 'triangle', vol: 0.2, when: 0.12 }); },
  join() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, { type: 'triangle', vol: 0.25, when: i * 0.07 })); },
  vote() { tone(784, 0.1, { type: 'square', vol: 0.12 }); tone(1175, 0.15, { type: 'square', vol: 0.1, when: 0.08 }); },
  tick() { tone(1400, 0.03, { type: 'square', vol: 0.08 }); },
  whoosh() { noise(0.28, { vol: 0.35, filter: 400, sweep: 2500, q: 2 }); },
  whack() {
    noise(0.12, { vol: 0.7, filter: 900, q: 0.8, type: 'lowpass' });
    tone(180, 0.18, { type: 'sine', vol: 0.6, slide: -110 });
  },
  boing() { tone(220, 0.4, { type: 'sine', vol: 0.35, slide: 500 }); tone(330, 0.35, { type: 'triangle', vol: 0.12, slide: -150, when: 0.05 }); },
  heehaw() {
    tone(520, 0.22, { type: 'sawtooth', vol: 0.09, slide: 180 });
    tone(300, 0.3, { type: 'sawtooth', vol: 0.09, slide: -100, when: 0.22 });
  },
  crash() {
    noise(0.7, { vol: 0.8, filter: 2000, q: 0.5, type: 'lowpass', sweep: -1500 });
    tone(110, 0.5, { type: 'sine', vol: 0.7, slide: -60 });
  },
  candy() { tone(1200 + Math.random() * 1200, 0.07, { type: 'sine', vol: 0.08 }); },
  laugh() { [0, 0.13, 0.26].forEach((w, i) => tone(700 - i * 60, 0.1, { type: 'triangle', vol: 0.2, when: w, slide: -200 })); },
  fanfare() {
    const n = [523, 659, 784, 1046, 784, 1046];
    const d = [0.12, 0.12, 0.12, 0.25, 0.12, 0.5];
    let w = 0;
    n.forEach((f, i) => { tone(f, d[i] + 0.1, { type: 'square', vol: 0.12, when: w }); tone(f / 2, d[i] + 0.1, { type: 'triangle', vol: 0.15, when: w }); w += d[i]; });
  },
  cheer() {
    noise(1.2, { vol: 0.25, filter: 1500, q: 0.4 });
    [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.3, { type: 'triangle', vol: 0.15, when: 0.1 + i * 0.09 }));
  },
};

/* --------------------------------------------------------------- muziek */
// Heel eenvoudige vrolijke loop (marimba + oempa-bas).
let musicTimer = null;
export function startMusic(song = 'fiesta') {
  stopMusic();
  if (!ctx) return;
  const SONGS = {
    fiesta: {
      bpm: 132,
      // 16 tellen: melodie (0 = rust)
      mel: [784, 0, 659, 784, 880, 0, 784, 0, 659, 0, 587, 659, 523, 0, 0, 0, 698, 0, 659, 698, 784, 0, 698, 0, 659, 0, 587, 523, 587, 0, 0, 0],
      bass: [131, 0, 196, 0, 131, 0, 196, 0, 131, 0, 196, 0, 131, 0, 196, 0, 175, 0, 262, 0, 175, 0, 262, 0, 196, 0, 247, 0, 196, 0, 247, 0],
    },
    lobby: {
      bpm: 100,
      mel: [523, 0, 659, 0, 784, 0, 659, 0, 698, 0, 880, 0, 784, 0, 0, 0, 659, 0, 784, 0, 1046, 0, 880, 0, 784, 0, 698, 0, 659, 0, 0, 0],
      bass: [131, 0, 0, 0, 196, 0, 0, 0, 175, 0, 0, 0, 196, 0, 0, 0, 131, 0, 0, 0, 220, 0, 0, 0, 175, 0, 0, 0, 196, 0, 0, 0],
    },
  };
  const s = SONGS[song] || SONGS.fiesta;
  const step = 60 / s.bpm / 2;
  let i = 0;
  let next = ctx.currentTime + 0.1;
  musicTimer = setInterval(() => {
    if (!ready()) return;
    while (next < ctx.currentTime + 0.3) {
      const when = next - ctx.currentTime;
      const m = s.mel[i % s.mel.length];
      const b = s.bass[i % s.bass.length];
      if (m) { tone(m, step * 1.6, { type: 'sine', vol: 0.5, when, out: musicGain }); tone(m * 2, step * 0.6, { type: 'sine', vol: 0.12, when, out: musicGain }); }
      if (b) tone(b, step * 1.4, { type: 'triangle', vol: 0.6, when, out: musicGain });
      next += step;
      i++;
    }
  }, 100);
}
export function stopMusic() {
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = null;
}
