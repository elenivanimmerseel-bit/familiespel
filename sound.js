// Alle geluiden worden live gemaakt met de Web Audio API: geen geluidsbestanden nodig.
import { LIEDJES, MEEZING, midi, maakOrkest, speelNoot, wijsje, zetOm } from './music.js';

let ctx = null;
let master = null;
let musicGain = null;
let orkest = null; // voor korte wijsjes en belletjes

export function unlockAudio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.8;
    master.connect(ctx.destination);
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.22;
    musicGain.connect(master);
    orkest = maakOrkest(ctx, master);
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

// Kort wijsje met de instrumenten van music.js: [noot, begin, duur] in seconden.
function speel(inst, noten, vol = 0.5, pan = 0) {
  if (!ready()) return;
  for (const [n, t, d = 0.3] of noten) speelNoot(orkest, { inst, n: midi(n), d, v: vol, pan }, ctx.currentTime + 0.01 + t, 1);
}
const trapje = (noten, stap, d) => noten.split(' ').map((n, i) => [n, i * stap, d]);
// Meezingen: elke tik is de volgende noot van het liedje.
let zing = { lied: '', i: 0, vrij: 0, laatst: 0 };
// Welk liedje hoort bij welk spel (voor het welkomstwijsje).
const LIED_VAN = { pinata: 'fiesta', fiets: 'race', ski: 'alpen', eend: 'tuin', sprookje: 'kasteel', zee: 'zee' };

export const sfx = {
  tap() { tone(660, 0.08, { type: 'triangle', vol: 0.2 }); },
  pop() { tone(500, 0.12, { type: 'sine', vol: 0.35, slide: 600 }); },
  ding() { speel('klokje', [['c6', 0], ['g6', 0.12]], 0.9); },
  join() { speel('marimba', trapje('c5 e5 g5 c6', 0.08), 0.7); speel('klokje', [['g6', 0.32]], 0.5); },
  vote() { speel('kalimba', [['g5', 0], ['d6', 0.09]], 0.7); },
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
    const n = [['g4', 0, 0.12], ['c5', 0.14, 0.12], ['e5', 0.28, 0.12], ['g5', 0.42, 0.28], ['e5', 0.72, 0.12], ['g5', 0.86, 0.75]];
    speel('hoorn', n, 0.75, -0.1);
    speel('hoorn', [['c4', 0, 0.36], ['e4', 0.42, 0.28], ['c4', 0.86, 0.75], ['e4', 0.86, 0.75], ['c5', 0.86, 0.75]], 0.5, 0.15);
    speel('trom', [['c4', 0], ['c4', 0.42], ['c4', 0.86]], 0.5);
    speel('klokje', trapje('c6 e6 g6 c7', 0.07).map(([x, t]) => [x, t + 0.9]), 0.6, 0.25);
  },
  // Begin van het liedje van dit spel, terwijl de familie in beeld komt.
  welkom(gameId) {
    if (!ready()) return;
    const w = wijsje(LIED_VAN[gameId] || 'lobby', 6);
    for (const e of w.lijst) speelNoot(orkest, { ...e, v: e.v * 0.6 }, ctx.currentTime + 0.02 + e.t * w.sec, w.sec);
  },
  skijump() { tone(330, 0.25, { type: 'triangle', vol: 0.25, slide: 500 }); noise(0.18, { vol: 0.2, filter: 3000, q: 0.7 }); },
  land() { noise(0.14, { vol: 0.25, filter: 1800, q: 0.6, type: 'lowpass' }); },
  poof() { noise(0.35, { vol: 0.5, filter: 900, q: 0.5, type: 'lowpass', sweep: -500 }); tone(260, 0.25, { type: 'sine', vol: 0.3, slide: -120 }); },
  slurp() { tone(300, 0.18, { type: 'sine', vol: 0.3, slide: 500 }); tone(900, 0.15, { type: 'triangle', vol: 0.15, when: 0.15 }); },
  twinkle() { speel('klokje', trapje('e6 g6 c7', 0.06), 0.6, 0.2); },
  whee() { tone(660, 0.18, { type: 'triangle', vol: 0.14, slide: 400 }); },
  beep() { speel('marimba', [['g4', 0], ['g5', 0]], 0.8); },
  go() { speel('hoorn', [['c5', 0, 0.45], ['e5', 0, 0.45], ['g5', 0, 0.45]], 0.55); speel('klokje', [['c6', 0], ['c7', 0.05]], 0.8); },
  toss() { noise(0.16, { vol: 0.18, filter: 1500, sweep: 2000, q: 1 }); },
  plop() { tone(520, 0.14, { type: 'sine', vol: 0.3, slide: -320 }); noise(0.12, { vol: 0.12, filter: 2500, q: 1 }); },
  bubble() { [0, 0.08, 0.16].forEach((w) => tone(600 + Math.random() * 300, 0.06, { type: 'sine', vol: 0.12, slide: 400, when: w })); },
  heart() { speel('kalimba', [['b5', 0], ['e6', 0.09]], 0.6); },
  quack(small = false) {
    const f = small ? 900 : 420;
    [0, 0.17].forEach((w) => {
      tone(f, 0.14, { type: 'sawtooth', vol: small ? 0.06 : 0.1, slide: -f * 0.35, when: w, attack: 0.01 });
      tone(f * 1.5, 0.12, { type: 'square', vol: small ? 0.03 : 0.05, slide: -f * 0.5, when: w, attack: 0.01 });
    });
  },
  magic() { speel('speeldoos', trapje('e6 g6 a6 c7 e7', 0.08), 0.6, 0.15); },
  howl(sad = false) { tone(sad ? 300 : 380, 1.4, { type: 'sine', vol: 0.25, slide: sad ? -80 : 320, attack: 0.25 }); tone(sad ? 450 : 570, 1.4, { type: 'triangle', vol: 0.08, slide: sad ? -120 : 480, attack: 0.25 }); },
  squeak() { [0, 0.12, 0.3, 0.42].forEach((w) => tone(2200 + Math.random() * 600, 0.07, { type: 'sine', vol: 0.12, slide: 600, when: w })); },
  knock() { [0, 0.3].forEach((w) => { noise(0.08, { vol: 0.6, filter: 400, q: 1, type: 'lowpass', when: w }); tone(140, 0.1, { type: 'sine', vol: 0.5, when: w }); }); },
  hoot() { [0, 0.45].forEach((w) => tone(380, 0.35, { type: 'sine', vol: 0.3, slide: -60, when: w, attack: 0.05 })); },
  snore() { noise(0.9, { vol: 0.22, filter: 300, q: 2, sweep: 200 }); tone(90, 0.9, { type: 'sawtooth', vol: 0.05, slide: 20 }); },
  note(lied = 'maan') {
    if (!ready()) return;
    const noten = (MEEZING[lied] || MEEZING.maan).split(' '), nu = ctx.currentTime;
    if (zing.lied !== lied || nu - zing.laatst > 5) zing = { lied, i: 0, vrij: 0, laatst: 0 };
    zing.laatst = nu;
    // tikken er veel kinderen tegelijk, dan blijft het toch een liedje en geen brij
    if (zing.vrij - nu > 0.4) return;
    const t = Math.max(nu, zing.vrij);
    zing.vrij = t + 0.2;
    speel('speeldoos', [[noten[zing.i++ % noten.length], t - nu]], 0.9);
  },
  tickle() { tone(900 + Math.random() * 400, 0.08, { type: 'triangle', vol: 0.14, slide: 300 }); },
  splash() { noise(0.35, { vol: 0.35, filter: 1800, q: 0.6, sweep: -1200 }); tone(700, 0.12, { type: 'sine', vol: 0.15, slide: -300, when: 0.05 }); },
  reel() { for (let i = 0; i < 8; i++) tone(1800, 0.025, { type: 'square', vol: 0.05, when: i * 0.06 }); },
  spout() { noise(1.0, { vol: 0.35, filter: 2500, q: 0.4, sweep: 1500 }); },
  gull() { [0, 0.25, 0.42].forEach((w) => tone(1300, 0.18, { type: 'triangle', vol: 0.1, slide: -500, when: w })); },
  bell() { [0, 0.16].forEach((w) => { tone(2350, 0.35, { type: 'sine', vol: 0.14, when: w }); tone(3100, 0.25, { type: 'sine', vol: 0.06, when: w }); }); },
  yodel() {
    const n = [['c5', 0, 0.16], ['a5', 0.17, 0.3], ['f5', 0.5, 0.16], ['c5', 0.67, 0.16], ['a5', 0.84, 0.16], ['f5', 1.01, 0.16], ['a5', 1.18, 0.16], ['c6', 1.35, 0.7]];
    speel('fluit', n, 0.85);
    speel('accordeon', [['f4', 0, 0.45], ['a4', 0, 0.45], ['f4', 1.35, 0.7], ['a4', 1.35, 0.7]], 0.6, -0.2);
  },
  cheer() {
    noise(1.2, { vol: 0.25, filter: 1500, q: 0.4 });
    speel('marimba', trapje('g5 c6 e6 g6', 0.09), 0.5);
  },
};

/* --------------------------------------------------------------- muziek */
// De liedjes en instrumenten staan in music.js. Hier worden ze op tijd ingepland.
const VOORUIT = 1.3; // seconden vooruit plannen, zodat de muziek niet hapert als het scherm het druk heeft
let speelt = null;
export function startMusic(song = 'fiesta') {
  if (!ctx) return;
  const naam = LIEDJES[song] ? song : 'fiesta';
  if (speelt && speelt.naam === naam) return; // speelt al: gewoon doorspelen
  stopMusic();
  const lied = zetOm(naam);
  const uit = ctx.createGain();
  uit.gain.value = lied.luid;
  uit.connect(musicGain);
  const dit = { naam, uit, orkest: maakOrkest(ctx, uit) };
  let i = 0;
  let begin = null;
  const plan = () => {
    if (!ready()) return;
    if (begin === null) begin = ctx.currentTime + 0.12;
    for (;;) {
      const e = lied.lijst[i % lied.lijst.length];
      const t = begin + (Math.floor(i / lied.lijst.length) * lied.tellen + e.t) * lied.sec;
      if (t > ctx.currentTime + VOORUIT) return;
      // te laat (tabblad sliep even)? Dan overslaan in plaats van alles tegelijk spelen.
      if (t > ctx.currentTime - 0.03) speelNoot(dit.orkest, e, Math.max(t, ctx.currentTime), lied.sec);
      i++;
    }
  };
  dit.timer = setInterval(plan, 150);
  speelt = dit;
  plan();
}
export function stopMusic() {
  if (!speelt) return;
  const { uit, timer } = speelt;
  speelt = null;
  clearInterval(timer);
  // zacht wegdraaien, ook de noten die al ingepland stonden
  uit.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
  setTimeout(() => uit.disconnect(), 1000);
}
