// De muziek van het spel: instrumenten, liedjes en het "orkest" dat ze live speelt.
// Alles wordt in de browser zelf gemaakt, er zijn geen geluidsbestanden nodig.
//
// Een liedje aanpassen: zie LIEDJES. Melodieën staan per maat, gescheiden door |.
//   c5:1    noot c in octaaf 5, 1 tel lang (.5 = halve tel, bb4 = si mol, f#5 = fa kruis)
//   -:1     1 tel rust
// `akk` geeft per maat het akkoord (twee akkoorden in één maat: "F/G").

/* --------------------------------------------------------- noten lezen */
const TOON = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
export function midi(naam) {
  const m = /^([a-g])(#|b)?(\d)$/.exec(naam);
  if (!m) throw new Error('Onbekende noot: ' + naam);
  return 12 * (Number(m[3]) + 1) + TOON[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
const hz = (n) => 440 * 2 ** ((n - 69) / 12);

export function leesMelodie(tekst, tellen) {
  const noten = [];
  tekst.split('|').forEach((maat, i) => {
    let t = 0;
    for (const w of maat.trim().split(/\s+/)) {
      const [n, d] = w.split(':');
      if (n !== '-') noten.push({ t: i * tellen + t, n: midi(n), d: Number(d) });
      t += Number(d);
    }
    if (Math.abs(t - tellen) > 0.001) throw new Error(`Maat ${i + 1} telt ${t} in plaats van ${tellen}: ${maat}`);
  });
  return noten;
}
function leesAkkoord(naam) {
  const m = /^([A-G])(#|b)?(m)?(7)?$/.exec(naam);
  if (!m) throw new Error('Onbekend akkoord: ' + naam);
  const grond = (midi(m[1].toLowerCase() + (m[2] || '') + 4)) % 12;
  const tonen = [0, m[3] ? 3 : 4, 7, ...(m[4] ? [10] : [])];
  return {
    bas: 40 + ((grond - 40 + 120) % 12), // tussen mi 2 en mi mol 3: ook hoorbaar op een kleine tv
    kwint: 40 + ((grond + 7 - 40 + 120) % 12),
    tonen: tonen.map((x) => 55 + ((grond + x - 55 + 120) % 12)).sort((a, b) => a - b),
  };
}

/* --------------------------------------------------------- instrumenten */
// Een "orkest" is een AudioContext met een uitgang en een galm (de ruimte van het eiland).
export function maakOrkest(ctx, uit) {
  const galm = ctx.createConvolver();
  galm.buffer = galmBuffer(ctx);
  const galmUit = ctx.createGain();
  galmUit.gain.value = 0.5;
  galm.connect(galmUit).connect(uit);
  return { ctx, uit, galm, snaren: new Map(), sporen: new Map(), ruis: ruisBuffer(ctx) };
}
function ruisBuffer(ctx) {
  const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
function galmBuffer(ctx) {
  const n = Math.floor(ctx.sampleRate * 1.5), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let k = 0; k < 2; k++) {
    const d = b.getChannelData(k);
    let laag = 0, som = 0;
    for (let i = 0; i < n; i++) {
      // hoge tonen sterven sneller uit, zoals tussen mos en bomen
      const p = i / n;
      laag += (Math.random() * 2 - 1 - laag) * (0.55 - 0.45 * p);
      d[i] = laag * (1 - p) ** 3 * Math.min(1, i / (ctx.sampleRate * 0.012));
      som += d[i] * d[i];
    }
    const schaal = 0.9 / Math.sqrt(som);
    for (let i = 0; i < n; i++) d[i] *= schaal;
  }
  return b;
}

// Uitgang voor één noot. Noten met dezelfde plaats en galm delen één spoor: dat spaart de tv.
function kanaal(o, { pan = 0, galm = 0.25 }) {
  const sleutel = pan + '/' + galm;
  let spoor = o.sporen.get(sleutel);
  if (!spoor) {
    spoor = pan && o.ctx.createStereoPanner ? o.ctx.createStereoPanner() : o.ctx.createGain();
    if (spoor.pan) spoor.pan.value = pan;
    spoor.connect(o.uit);
    if (galm) { const s = o.ctx.createGain(); s.gain.value = galm; spoor.connect(s).connect(o.galm); }
    o.sporen.set(sleutel, spoor);
  }
  const g = o.ctx.createGain();
  g.connect(spoor);
  return g;
}
function golf(o, uit, type, f, t, stop, ontstem = 0) {
  const x = o.ctx.createOscillator();
  x.type = type;
  x.frequency.value = f;
  x.detune.value = ontstem;
  x.connect(uit);
  x.start(t);
  x.stop(stop);
  return x;
}
// Aangeslagen klank: elke deeltoon [verhouding, sterkte, uitsterftijd] dooft apart uit.
function slag(o, t, n, v, delen, opt) {
  const uit = kanaal(o, opt), f = hz(n);
  uit.gain.value = v;
  for (const [r, a, tijd] of delen) {
    if (f * r > 14000) continue;
    const g = o.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(a, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + tijd);
    g.connect(uit);
    golf(o, g, 'sine', f * r, t, t + tijd + 0.02);
  }
}
// Aangehouden klank met zachte inzet en einde.
function adem(o, t, d, v, { inzet = 0.05, los = 0.12, ...opt }) {
  const g = kanaal(o, opt), eind = t + Math.max(d, inzet + 0.03);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(v, t + inzet);
  g.gain.linearRampToValueAtTime(v * 0.75, eind);
  g.gain.linearRampToValueAtTime(0.0001, eind + los);
  return [g, eind + los + 0.02];
}
function filter(o, uit, type, f, q = 0.7) {
  const x = o.ctx.createBiquadFilter();
  x.type = type; x.frequency.value = f; x.Q.value = q;
  x.connect(uit);
  return x;
}
function trilling(o, doel, t, stop, snelheid, cent, wacht = 0.15) {
  const g = o.ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0, t + wacht);
  g.gain.linearRampToValueAtTime(cent, t + wacht + 0.2);
  golf(o, g, 'sine', snelheid, t, stop);
  for (const x of doel) g.connect(x.detune);
}
// Een echte snaar nagerekend (Karplus-Strong). Elke toonhoogte wordt één keer berekend en onthouden.
function snaarBuffer(o, n) {
  if (o.snaren.has(n)) return o.snaren.get(n);
  const sr = o.ctx.sampleRate, f = hz(n), per = sr / f - 0.5, N = Math.floor(per), rest = per - N;
  const len = Math.floor(sr * 1.6), b = o.ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
  const ring = new Float32Array(N + 2);
  let laag = 0, gem = 0;
  for (let i = 0; i < N + 2; i++) { laag += (Math.random() * 2 - 1 - laag) * 0.45; ring[i] = laag; gem += laag / (N + 2); }
  for (let i = 0; i < N + 2; i++) ring[i] -= gem;
  const demp = 0.001 ** (1 / (f * 1.7)); // na 1,7 seconde is de snaar stil
  let top = 0;
  for (let i = 0; i < len; i++) {
    const lees = (k) => (i - k < 0 ? ring[(i - k + (N + 2) * 2) % (N + 2)] : d[i - k]);
    const a = lees(N) * (1 - rest) + lees(N + 1) * rest;
    const c = lees(N + 1) * (1 - rest) + lees(N + 2) * rest;
    d[i] = (a + c) * 0.5 * demp;
    top = Math.max(top, Math.abs(d[i]));
  }
  for (let i = 0; i < len; i++) d[i] *= Math.min(1, (len - i) / (sr * 0.1)) / top;
  o.snaren.set(n, b);
  return b;
}
function ruisje(o, t, d, v, type, f, q, opt) {
  const g = kanaal(o, opt);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(v, t + (opt.inzet || 0.002));
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  const s = o.ctx.createBufferSource();
  s.buffer = o.ruis;
  s.connect(filter(o, g, type, f, q));
  s.start(t, Math.random() * 0.5);
  s.stop(t + d + 0.02);
}

// Elk instrument: (orkest, tijd, midinoot, duur in seconden, sterkte 0..1, plaats)
export const SPEEL = {
  marimba: (o, t, n, d, v, pan) => slag(o, t, n, v * 0.5, [[1, 1, 0.75], [3.93, 0.22, 0.16], [9.2, 0.07, 0.05]], { pan, galm: 0.25 }),
  kalimba: (o, t, n, d, v, pan) => slag(o, t, n, v * 0.46, [[1, 1, 1.3], [2, 0.14, 0.7], [5.4, 0.12, 0.14], [8.2, 0.05, 0.05]], { pan, galm: 0.4 }),
  speeldoos: (o, t, n, d, v, pan) => slag(o, t, n, v * 0.34, [[1, 1, 1.8], [2, 0.3, 1.1], [3.01, 0.16, 0.7], [6.2, 0.08, 0.2]], { pan, galm: 0.5 }),
  klokje: (o, t, n, d, v, pan) => slag(o, t, n, v * 0.24, [[1, 1, 1.3], [2.76, 0.35, 0.5], [5.4, 0.15, 0.22]], { pan, galm: 0.45 }),
  snaar(o, t, n, d, v, pan) {
    const g = kanaal(o, { pan, galm: 0.25 }), s = o.ctx.createBufferSource();
    s.buffer = snaarBuffer(o, n);
    g.gain.setValueAtTime(v * 0.42, t);
    g.gain.setValueAtTime(v * 0.42, t + d);
    g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.25);
    s.connect(g);
    s.start(t);
    s.stop(t + Math.min(1.6, d + 0.27));
  },
  fluit(o, t, n, d, v, pan) {
    const [g, stop] = adem(o, t, d * 0.94, v * 0.3, { inzet: 0.045, los: 0.1, pan, galm: 0.45 });
    const f = hz(n), zacht = o.ctx.createGain();
    zacht.gain.value = 0.16;
    zacht.connect(g);
    trilling(o, [golf(o, g, 'sine', f, t, stop), golf(o, zacht, 'sine', f * 2, t, stop)], t, stop, 5.2, 14);
    ruisje(o, t, 0.09, v * 0.05, 'bandpass', Math.min(9000, f * 2), 1.5, { pan, galm: 0.3 });
  },
  accordeon(o, t, n, d, v, pan) {
    const [g, stop] = adem(o, t, d * 0.9, v * 0.13, { inzet: 0.035, los: 0.07, pan, galm: 0.22 });
    const uit = filter(o, g, 'lowpass', 2300, 0.5), f = hz(n);
    golf(o, uit, 'sawtooth', f, t, stop, -7);
    golf(o, uit, 'sawtooth', f, t, stop, 7);
  },
  klarinet(o, t, n, d, v, pan) {
    const [g, stop] = adem(o, t, d * 0.85, v * 0.17, { inzet: 0.03, los: 0.06, pan, galm: 0.3 });
    const f = hz(n);
    trilling(o, [golf(o, filter(o, g, 'lowpass', Math.min(2600, f * 4), 0.6), 'square', f, t, stop)], t, stop, 4.8, 8, 0.25);
  },
  hoorn(o, t, n, d, v, pan) {
    const [g, stop] = adem(o, t, d * 0.9, v * 0.22, { inzet: 0.03, los: 0.12, pan, galm: 0.45 });
    const lp = filter(o, g, 'lowpass', 500, 0.8), f = hz(n);
    lp.frequency.setValueAtTime(500, t);
    lp.frequency.linearRampToValueAtTime(Math.min(3200, f * 4.5), t + 0.07);
    lp.frequency.linearRampToValueAtTime(Math.min(2000, f * 3), t + Math.max(0.12, d));
    golf(o, lp, 'sawtooth', f, t, stop, -4);
    golf(o, lp, 'sawtooth', f, t, stop, 5);
  },
  nevel(o, t, n, d, v, pan) { // zachte klankwolk op de achtergrond
    const [g, stop] = adem(o, t, d, v * 0.1, { inzet: Math.min(0.7, d * 0.4), los: 0.7, pan, galm: 0.6 });
    const f = hz(n);
    golf(o, g, 'triangle', f, t, stop, -6);
    golf(o, g, 'triangle', f, t, stop, 6);
  },
  bas(o, t, n, d, v) {
    const g = kanaal(o, { galm: 0.05 }), f = hz(n), l = Math.max(0.18, d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v * 0.5, t + 0.012);
    g.gain.exponentialRampToValueAtTime(v * 0.18, t + l);
    g.gain.exponentialRampToValueAtTime(0.0001, t + l + 0.1);
    golf(o, g, 'sine', f, t, t + l + 0.12);
    golf(o, filter(o, g, 'lowpass', 700), 'triangle', f, t, t + l + 0.12);
  },
  // slagwerk
  trom(o, t, n, d, v) {
    const g = kanaal(o, { galm: 0.08 });
    g.gain.setValueAtTime(v * 0.75, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    const x = golf(o, g, 'sine', 130, t, t + 0.26);
    x.frequency.setValueAtTime(130, t);
    x.frequency.exponentialRampToValueAtTime(52, t + 0.12);
  },
  schud: (o, t, n, d, v) => ruisje(o, t, 0.07, v * 0.16, 'highpass', 6000, 0.7, { pan: 0.35, galm: 0.1, inzet: 0.012 }),
  borstel: (o, t, n, d, v) => ruisje(o, t, 0.16, v * 0.2, 'bandpass', 2600, 0.6, { pan: -0.15, galm: 0.2, inzet: 0.006 }),
  klap(o, t, n, d, v) { for (const w of [0, 0.011, 0.023]) ruisje(o, t + w, w ? 0.13 : 0.03, v * 0.28, 'bandpass', 1500, 1.2, { pan: 0.1, galm: 0.3 }); },
  hout: (o, t, n, d, v) => slag(o, t, n || 84, v * 0.22, [[1, 1, 0.07], [2.6, 0.4, 0.035]], { pan: -0.35, galm: 0.2 }),
  koebel: (o, t, n, d, v) => slag(o, t, n || 77, v * 0.13, [[1, 1, 0.35], [1.51, 0.6, 0.25], [2.67, 0.3, 0.12]], { pan: 0.45, galm: 0.4 }),
  belletjes(o, t, n, d, v) { ruisje(o, t, 0.12, v * 0.1, 'highpass', 7500, 0.7, { pan: 0.3, galm: 0.3 }); slag(o, t, 103, v * 0.035, [[1, 1, 0.2], [1.34, 0.8, 0.16]], { pan: 0.3, galm: 0.3 }); },
};

/* --------------------------------------------------------- begeleiding */
// Eén maat begeleiding: geeft [instrument, tel, noten, duur, sterkte, plaats] terug.
const BEGELEIDING = {
  // rustig getokkeld, met nevel eronder
  eiland: (a, b) => [
    ['bas', 0, [a.bas], 1.8, 0.7], ['bas', 2, [b.kwint], 1.6, 0.5],
    ...[0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].map((t, i) => {
      const k = i < 4 ? a : b;
      return ['snaar', t, [k.tonen[[0, 1, 2, 1][i % 4]] + (i % 4 === 2 ? 12 : 0)], 0.9, i % 4 ? 0.4 : 0.55, -0.3];
    }),
    ['nevel', 0, a.tonen, a === b ? 3.8 : 1.9, 0.5], ...(a === b ? [] : [['nevel', 2, b.tonen, 1.9, 0.5]]),
  ],
  feest: (a, b) => [
    ['bas', 0, [a.bas], 0.9, 0.9], ['bas', 1.5, [a.kwint], 0.4, 0.6], ['bas', 2, [b.bas], 0.9, 0.85], ['bas', 3, [b.kwint], 0.7, 0.7],
    ...[0.5, 1.5, 2.5, 3.5].map((t) => ['snaar', t, (t < 2 ? a : b).tonen, 0.25, 0.42, -0.3]),
  ],
  race: (a, b) => [
    ...[0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].map((t, i) => ['bas', t, [(i < 4 ? a : b)[i % 4 === 3 ? 'kwint' : 'bas']], 0.35, i % 2 ? 0.55 : 0.85]),
    ...[0, 0.75, 1.5, 2.5, 3].map((t) => ['snaar', t, (t < 2 ? a : b).tonen, 0.35, 0.4, -0.35]),
  ],
  wals: (a) => [['bas', 0, [a.bas], 0.8, 0.95], ['snaar', 1, a.tonen, 0.35, 0.45, -0.3], ['snaar', 2, a.tonen, 0.35, 0.4, -0.3]],
  tuin: (a, b) => [
    ['bas', 0, [a.bas], 0.5, 0.85], ['bas', 2, [b.kwint], 0.5, 0.75],
    ['snaar', 1, a.tonen, 0.2, 0.42, -0.3], ['snaar', 3, b.tonen, 0.2, 0.42, -0.3],
  ],
  zee: (a, b) => [ // zes achtsten, wiegend als een bootje
    ['bas', 0, [a.bas], 1.1, 0.9], ['bas', 1.5, [b.kwint], 1.1, 0.7],
    ['snaar', 1, a.tonen, 0.4, 0.42, -0.3], ['snaar', 2.5, b.tonen, 0.4, 0.42, -0.3],
    ['nevel', 0, a.tonen, 1.4, 0.35], ['nevel', 1.5, b.tonen, 1.4, 0.35],
  ],
  maan: (a) => [
    ['bas', 0, [a.bas], 2.4, 0.55], ['nevel', 0, a.tonen, 2.9, 0.55],
    ...[0, 1, 2].map((t) => ['snaar', t, [a.tonen[t % 3]], 1.2, 0.35, -0.3]),
  ],
  // op kousenvoeten door het kasteel
  sluip: (a, b) => [
    ['bas', 0, [a.bas], 0.7, 0.7], ['bas', 1.5, [a.kwint], 0.35, 0.4], ['bas', 2, [b.bas], 0.7, 0.55],
    ['snaar', 1, [a.tonen[1]], 0.3, 0.35, -0.3], ['snaar', 3, [b.tonen[2]], 0.3, 0.3, 0.3], ['snaar', 3.5, [b.tonen[1]], 0.3, 0.25, -0.3],
    ['nevel', 0, a.tonen, 3.8, 0.55],
  ],
  jacht: (a, b) => [
    ...[0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].map((t, i) => ['bas', t, [(i < 4 ? a : b)[i % 4 === 2 ? 'kwint' : 'bas']], 0.3, i % 2 ? 0.5 : 0.8]),
    ['snaar', 0.5, a.tonen, 0.2, 0.4, -0.3], ['snaar', 1.5, a.tonen, 0.2, 0.35, 0.3], ['snaar', 2.5, b.tonen, 0.2, 0.4, -0.3], ['snaar', 3.5, b.tonen, 0.2, 0.35, 0.3],
    ['nevel', 0, a.tonen, 3.8, 0.5],
  ],
};
// Slagwerk per maat: [instrument, tellen, sterkte]
const SLAGWERK = {
  eiland: [['schud', [0.5, 1.5, 2.5, 3.5], 0.6], ['trom', [0, 2.5], 0.35], ['hout', [1, 3], 0.35]],
  feest: [['schud', [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], 0.8], ['trom', [0, 2], 0.6], ['klap', [1, 3], 0.45], ['hout', [1.5, 2.5, 3.5], 0.5]],
  race: [['trom', [0, 1.5, 2], 0.8], ['klap', [1, 3], 0.6], ['schud', [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], 0.7]],
  wals: [['trom', [0], 0.45], ['borstel', [1, 2], 0.5], ['koebel', [2], 0.3]],
  tuin: [['hout', [0, 1, 2, 3], 0.4], ['borstel', [1, 3], 0.55], ['trom', [0, 2], 0.35]],
  zee: [['trom', [0, 1.5], 0.55], ['borstel', [1, 2.5], 0.45], ['schud', [0.5, 1, 2, 2.5], 0.5]],
  sluip: [['hout', [0, 1, 2, 3], 0.25]], // de grote klok tikt
  jacht: [['trom', [0, 0.5, 2, 2.5], 0.6], ['hout', [1, 1.5, 3, 3.5], 0.4], ['schud', [0.5, 1.5, 2.5, 3.5], 0.5]],
  maan: [],
};

/* ------------------------------------------------------------- liedjes */
// delen: stukjes muziek (melodie + akkoorden). vorm: in welke volgorde en door wie gespeeld.
//   mel: instrumenten van de melodie [naam, sterkte, plaats, octaven hoger of lager]
//   tegen: zachte tweede stem op de akkoordtoon onder de melodie
//   slag: met slagwerk of niet
export const LIEDJES = {
  // Startscherm: het eiland wordt wakker
  lobby: {
    bpm: 94, tellen: 4, stijl: 'eiland', luid: 1.05,
    delen: {
      intro: { akk: 'C Am' },
      A: { akk: 'C Am F G C Em F/G C',
        mel: 'e5:1.5 g5:.5 c6:1 g5:1 | a5:1.5 g5:.5 e5:2 | f5:1 a5:.5 g5:.5 f5:1 e5:1 | d5:3 -:1 | e5:1.5 g5:.5 c6:1 g5:1 | b5:1 g5:.5 a5:.5 b5:2 | a5:1 c6:1 b5:.5 a5:.5 g5:1 | c6:3 -:1' },
      B: { akk: 'F G Em Am F Dm G G7',
        mel: 'a5:1 a5:.5 c6:.5 a5:1 f5:1 | g5:1 g5:.5 b5:.5 g5:1 d5:1 | e5:1 g5:1 b5:1.5 a5:.5 | a5:3 e5:1 | f5:1 g5:.5 a5:.5 c6:2 | f5:1 a5:1 d6:1 c6:1 | b5:1.5 a5:.5 g5:1 f5:1 | d5:2 g5:2' },
    },
    vorm: [
      { deel: 'intro' },
      { deel: 'A', mel: [['kalimba', 0.9, 0.15]] },
      { deel: 'A', mel: [['fluit', 0.8, 0.1]], tegen: ['kalimba', 0.35, -0.2], slag: true },
      { deel: 'B', mel: [['kalimba', 0.7, 0.2], ['fluit', 0.6, 0]], slag: true },
      { deel: 'A', mel: [['fluit', 0.8, 0.1], ['klokje', 0.4, 0.3, 1]], tegen: ['kalimba', 0.4, -0.2], slag: true },
    ],
  },
  // Oma en Opa: feest rond de piñata
  fiesta: {
    bpm: 126, tellen: 4, stijl: 'feest', luid: 0.93,
    delen: {
      intro: { akk: 'C G7' },
      A: { akk: 'C C G7 G7 G7 G7 C C',
        mel: 'g5:.5 g5:.5 e5:.5 g5:.5 c6:1 g5:1 | e5:.5 f5:.5 g5:.5 e5:.5 c5:1 -:1 | d5:.5 d5:.5 e5:.5 f5:.5 g5:1 f5:1 | b5:.5 a5:.5 g5:.5 f5:.5 d5:1 -:1 | g5:.5 g5:.5 f5:.5 g5:.5 b5:1 g5:1 | f5:.5 g5:.5 f5:.5 d5:.5 b4:1 -:1 | c5:.5 e5:.5 g5:.5 c6:.5 e6:1 c6:1 | g5:1 b5:1 c6:1 -:1' },
      B: { akk: 'F C G7 C F C D7 G7',
        mel: 'a5:1.5 c6:.5 a5:1 f5:1 | g5:1.5 c6:.5 g5:1 e5:1 | f5:.5 e5:.5 d5:.5 f5:.5 b5:1 a5:1 | g5:2 e5:1 -:1 | a5:1.5 c6:.5 a5:1 f5:1 | g5:1.5 c6:.5 e6:1 c6:1 | d6:.5 c6:.5 a5:.5 f#5:.5 a5:1 d6:1 | b5:2 g5:1 -:1' },
    },
    vorm: [
      { deel: 'intro', slag: true },
      { deel: 'A', mel: [['marimba', 1, 0.15]], slag: true },
      { deel: 'A', mel: [['marimba', 0.9, 0.15]], tegen: ['marimba', 0.5, -0.2], slag: true },
      { deel: 'B', mel: [['hoorn', 0.75, 0.1]], tegen: ['marimba', 0.4, -0.2], slag: true },
      { deel: 'A', mel: [['marimba', 0.9, 0.2], ['fluit', 0.55, 0, 0]], tegen: ['marimba', 0.45, -0.2], slag: true },
    ],
  },
  // Mama en Papa: met de fiets door het dorp
  race: {
    bpm: 146, tellen: 4, stijl: 'race', luid: 0.92,
    delen: {
      intro: { akk: 'F C' },
      A: { akk: 'F C Dm Bb F C Bb/C F',
        mel: 'c5:.5 f5:.5 a5:.5 c6:1 a5:.5 f5:1 | g5:.5 g5:.5 a5:.5 g5:1 e5:.5 c5:1 | d5:.5 f5:.5 a5:.5 d6:1 a5:.5 f5:1 | d6:.5 c6:.5 bb5:.5 a5:.5 bb5:1 -:1 | c5:.5 f5:.5 a5:.5 c6:1 a5:.5 f5:1 | g5:.5 a5:.5 bb5:.5 g5:1 a5:.5 c6:1 | d6:1 bb5:.5 d6:.5 c6:.5 bb5:.5 g5:1 | f5:1.5 c6:.5 f6:1 -:1' },
      B: { akk: 'Bb C Am Dm Bb C F C7',
        mel: 'f5:1 bb5:1 d6:1 bb5:1 | g5:1 c6:1 e6:1 c6:1 | e6:.5 d6:.5 c6:.5 a5:.5 c6:2 | d6:.5 c6:.5 a5:.5 f5:.5 a5:2 | f5:1 bb5:1 d6:1 f6:1 | e6:.5 d6:.5 c6:.5 d6:.5 e6:1 g5:1 | f6:1 c6:1 a5:1 f5:1 | g5:.5 a5:.5 bb5:.5 b5:.5 c6:1 -:1' },
    },
    vorm: [
      { deel: 'intro', slag: true },
      { deel: 'A', mel: [['marimba', 0.95, 0.15]], slag: true },
      { deel: 'A', mel: [['fluit', 0.7, 0.1], ['marimba', 0.6, 0.2]], tegen: ['marimba', 0.4, -0.25], slag: true },
      { deel: 'B', mel: [['hoorn', 0.75, 0.05]], tegen: ['marimba', 0.45, -0.25], slag: true },
      { deel: 'A', mel: [['fluit', 0.7, 0.1], ['klokje', 0.55, 0.3]], tegen: ['marimba', 0.45, -0.25], slag: true },
    ],
  },
  // Moeke en Vake: een bergwals op de latten
  alpen: {
    bpm: 168, tellen: 3, stijl: 'wals', luid: 1.17,
    delen: {
      intro: { akk: 'F F C7 F' },
      A: { akk: 'F F C7 C7 C7 C7 F F F F Bb Bb F C7 F F',
        mel: 'c5:1 f5:1 a5:1 | c6:2 a5:1 | g5:1 e5:1 g5:1 | bb5:2 g5:1 | c5:1 e5:1 g5:1 | bb5:1 a5:1 g5:1 | a5:1 c6:1 a5:1 | f5:2 -:1 | c5:1 f5:1 a5:1 | c6:2 c6:1 | d6:2 bb5:1 | d6:1 c6:1 bb5:1 | a5:1 c6:1 a5:1 | g5:1 a5:.5 g5:.5 e5:1 | f5:1 a5:1 c6:1 | f6:2 -:1' },
      B: { akk: 'C7 F C7 F Bb F C7 F',
        mel: 'g5:.5 e5:.5 bb5:1 g5:1 | a5:.5 f5:.5 c6:1 a5:1 | g5:.5 e5:.5 bb5:1 g5:1 | a5:3 | d6:.5 bb5:.5 f6:1 d6:1 | c6:.5 a5:.5 f6:1 c6:1 | bb5:1 a5:1 g5:1 | f5:2 -:1' },
    },
    vorm: [
      { deel: 'intro', slag: true },
      { deel: 'A', mel: [['accordeon', 1, 0.1]], slag: true },
      { deel: 'B', mel: [['fluit', 0.85, 0.15]], slag: true },
      { deel: 'B', mel: [['fluit', 0.75, 0.15], ['klokje', 0.5, 0.3]], tegen: ['accordeon', 0.4, -0.2], slag: true },
      { deel: 'A', mel: [['accordeon', 0.95, 0.1], ['klokje', 0.4, 0.3]], slag: true },
    ],
  },
  // Nonkel Witse: de eendjes waggelen door de tuin
  tuin: {
    bpm: 112, tellen: 4, stijl: 'tuin', luid: 1.4, swing: 0.12,
    delen: {
      intro: { akk: 'C G7' },
      A: { akk: 'C C F C Dm C G7 C',
        mel: 'c5:.5 d5:.5 e5:.5 c5:.5 g5:1 e5:1 | c5:.5 d5:.5 e5:.5 c5:.5 g5:1 -:1 | a5:.5 g5:.5 f5:.5 a5:.5 c6:1 a5:1 | g5:2 e5:1 -:1 | f5:.5 e5:.5 d5:.5 f5:.5 a5:1 f5:1 | e5:.5 d5:.5 c5:.5 e5:.5 g5:1 e5:1 | d5:.5 e5:.5 f5:.5 d5:.5 b5:1 a5:1 | c6:1 g5:1 c5:1 -:1' },
      B: { akk: 'F C G7 C F C D7 G7',
        mel: 'c6:1 a5:.5 c6:.5 a5:1 f5:1 | g5:1 e5:.5 g5:.5 e5:1 c5:1 | d5:.5 e5:.5 f5:.5 g5:.5 a5:1 b5:1 | c6:1 g5:1 e5:1 -:1 | c6:1 a5:.5 c6:.5 d6:1 c6:1 | g5:1 e5:.5 g5:.5 c6:1 g5:1 | a5:.5 g5:.5 f#5:.5 a5:.5 d5:1 f#5:1 | g5:2 -:2' },
    },
    vorm: [
      { deel: 'intro', slag: true },
      { deel: 'A', mel: [['klarinet', 1, 0.1, -1]], slag: true },
      { deel: 'A', mel: [['fluit', 0.7, 0.15], ['klarinet', 0.6, -0.15, -1]], slag: true },
      { deel: 'B', mel: [['marimba', 0.9, 0.2]], tegen: ['klarinet', 0.35, -0.2], slag: true },
      { deel: 'A', mel: [['klarinet', 0.9, 0.1, -1], ['marimba', 0.6, 0.25]], slag: true },
    ],
  },
  // Bompa: zeemanslied, zes achtsten per maat
  zee: {
    bpm: 148, tellen: 3, stijl: 'zee', luid: 0.92,
    delen: {
      intro: { akk: 'G C D7 G' },
      A: { akk: 'G G C G Em C D7 G',
        mel: 'g5:1 b5:.5 d6:1 b5:.5 | g5:1 a5:.5 b5:1.5 | c6:1 e6:.5 c6:1 a5:.5 | b5:1 g5:.5 d5:1.5 | e5:1 g5:.5 b5:1 g5:.5 | c6:1 b5:.5 a5:1 g5:.5 | a5:1 b5:.5 a5:1 f#5:.5 | g5:2.5 -:.5' },
      B: { akk: 'Em D C G Em D C/D G',
        mel: 'b5:1.5 e6:1.5 | d6:1 c6:.5 a5:1.5 | c6:1 b5:.5 a5:1 g5:.5 | b5:1 a5:.5 g5:1 d5:.5 | b5:1.5 e6:1.5 | f#6:1 e6:.5 d6:1.5 | e6:1 c6:.5 d6:1 a5:.5 | g5:2.5 -:.5' },
    },
    vorm: [
      { deel: 'intro', slag: true },
      { deel: 'A', mel: [['accordeon', 1, 0.1]], slag: true },
      { deel: 'A', mel: [['fluit', 0.7, 0.15], ['accordeon', 0.6, -0.1]], slag: true },
      { deel: 'B', mel: [['accordeon', 0.95, 0.1]], tegen: ['accordeon', 0.4, -0.2], slag: true },
      { deel: 'A', mel: [['kalimba', 0.9, 0.2], ['fluit', 0.55, 0.1]], slag: true },
      { deel: 'B', mel: [['fluit', 0.7, 0.15], ['accordeon', 0.7, 0]], tegen: ['accordeon', 0.4, -0.2], slag: true },
    ],
  },
  // Tante Neni, verhaal 1: dansen onder de maan (zacht, want er wordt over gepraat)
  maan: {
    bpm: 116, tellen: 3, stijl: 'maan', luid: 0.6,
    delen: {
      intro: { akk: 'C G7' },
      A: { akk: 'C Am F G7 C Am G7 C',
        mel: 'e5:2 g5:1 | c6:2 a5:1 | a5:1 g5:1 f5:1 | d5:2 g5:1 | e5:2 g5:1 | c6:1 d6:1 e6:1 | d6:1 b5:1 g5:1 | c6:3' },
      B: { akk: 'F C G7 C F Am D7 G7',
        mel: 'f5:1 a5:1 c6:1 | c6:2 g5:1 | f5:1 g5:1 b5:1 | c6:2 g5:1 | a5:1 c6:1 f6:1 | e6:2 c6:1 | d6:1 c6:1 a5:1 | b5:2 g5:1' },
    },
    vorm: [
      { deel: 'intro' },
      { deel: 'A', mel: [['speeldoos', 0.95, 0.15]] },
      { deel: 'B', mel: [['fluit', 0.6, 0.1], ['speeldoos', 0.5, 0.2]] },
      { deel: 'A', mel: [['speeldoos', 0.9, 0.15]], tegen: ['kalimba', 0.35, -0.2] },
    ],
  },
  // Tante Neni, het speurspel: zoeken in het donkere kasteel (stil, er wordt over gepraat)
  kasteel: {
    bpm: 80, tellen: 4, stijl: 'sluip', luid: 0.8,
    delen: {
      klok: { akk: 'Am Am', mel: 'a4:4 | a4:4' }, // verre klokslag
      A: { akk: 'Am Am Dm Am F Dm E7 Am',
        mel: '-:1 a4:.5 c5:.5 e5:1 -:1 | e5:.5 d#5:.5 e5:1 c5:1 -:1 | -:1 d5:.5 f5:.5 a5:1 -:1 | g#5:.5 a5:.5 e5:2 -:1 | -:1 a5:.5 g5:.5 f5:1 c5:1 | d5:1.5 e5:.5 f5:2 | e5:1 d5:.5 b4:.5 g#4:2 | a4:3 -:1' },
      B: { akk: 'F C Bb E7 Dm Am E7 E7',
        mel: 'c6:2 a5:1 f5:1 | g5:2 e5:2 | f5:1.5 d5:.5 bb4:2 | b4:1 d5:1 g#5:2 | a5:1.5 f5:.5 d5:2 | c5:1 e5:1 a5:2 | g#5:1 b5:1 e5:2 | -:4' },
      stil: { akk: 'Am F Dm E7' },
    },
    vorm: [
      { deel: 'klok', mel: [['klokje', 0.8, 0.2, -1]], slag: true },
      { deel: 'A', mel: [['klarinet', 0.9, 0.1, -1]], slag: true },
      { deel: 'stil', slag: true },
      { deel: 'B', mel: [['fluit', 0.55, 0.15]], slag: true },
      { deel: 'A', mel: [['speeldoos', 0.7, 0.2]], slag: true },
    ],
  },
  // Zelfde wijsje, maar nu staat de dader in de gang
  dader: {
    bpm: 126, tellen: 4, stijl: 'jacht', luid: 0.9,
    delen: {
      intro: { akk: 'Am Am' },
      A: { akk: 'Am Am Dm Am F Dm E7 Am',
        mel: '-:1 a4:.5 c5:.5 e5:1 -:1 | e5:.5 d#5:.5 e5:1 c5:1 -:1 | -:1 d5:.5 f5:.5 a5:1 -:1 | g#5:.5 a5:.5 e5:2 -:1 | -:1 a5:.5 g5:.5 f5:1 c5:1 | d5:1.5 e5:.5 f5:2 | e5:1 d5:.5 b4:.5 g#4:2 | a4:3 -:1' },
      B: { akk: 'F C Bb E7 Dm Am E7 E7',
        mel: 'c6:2 a5:1 f5:1 | g5:2 e5:2 | f5:1.5 d5:.5 bb4:2 | b4:1 d5:1 g#5:2 | a5:1.5 f5:.5 d5:2 | c5:1 e5:1 a5:2 | g#5:1 b5:1 e5:2 | -:4' },
    },
    vorm: [
      { deel: 'intro', slag: true },
      { deel: 'A', mel: [['hoorn', 0.7, 0.1, -1], ['marimba', 0.6, 0.2]], slag: true },
      { deel: 'B', mel: [['fluit', 0.6, 0.15], ['marimba', 0.6, -0.15]], slag: true },
      { deel: 'A', mel: [['hoorn', 0.75, 0.1, -1], ['fluit', 0.5, 0.2]], tegen: ['marimba', 0.4, -0.2], slag: true },
    ],
  },
};

// Liedjes om zelf te "zingen" in het sprookje: elke tik speelt de volgende noot.
export const MEEZING = {
  // Altijd is Kortjakje ziek (volksliedje)
  maan: 'c5 c5 g5 g5 a5 a5 g5 f5 f5 e5 e5 d5 d5 c5 g5 g5 f5 f5 e5 e5 d5 g5 g5 f5 f5 e5 e5 d5 c5 c5 g5 g5 a5 a5 g5 f5 f5 e5 e5 d5 d5 c5',
};

/* --------------------------------------------- van liedje naar noten */
const klaar = {};
export function zetOm(naam) {
  if (klaar[naam]) return klaar[naam];
  const l = LIEDJES[naam], T = l.tellen, lijst = [];
  let maat0 = 0;
  const zet = (inst, t, n, d, v, pan = 0) => {
    const s = l.swing && Math.abs((t % 1) - 0.5) < 0.01 ? l.swing : 0;
    lijst.push({ inst, t: t + s, n, d, v, pan });
  };
  for (const stuk of l.vorm) {
    const deel = l.delen[stuk.deel];
    const akk = deel.akk.split(' ').map((a) => { const [x, y] = a.split('/').map(leesAkkoord); return [x, y || x]; });
    akk.forEach(([a, b], i) => {
      const t0 = (maat0 + i) * T;
      for (const [inst, t, noten, d, v, pan] of BEGELEIDING[l.stijl](a, b)) {
        // akkoorden licht geveegd, zoals met een duim over de snaren
        noten.forEach((n, k) => zet(inst, t0 + t + (inst === 'snaar' ? k * 0.02 : 0), n, d, v * (noten.length > 1 && inst === 'snaar' ? 0.75 : 1), pan));
      }
      if (stuk.slag) for (const [inst, tellen, v] of SLAGWERK[l.stijl]) for (const t of tellen) zet(inst, t0 + t, 0, 0.1, v);
    });
    if (stuk.mel) {
      const noten = leesMelodie(deel.mel, T);
      if (noten.length && deel.mel.split('|').length !== akk.length) throw new Error(`${naam} ${stuk.deel}: aantal maten klopt niet`);
      for (const { t, n, d } of noten) {
        const accent = t % T === 0 ? 1 : 0.88;
        for (const [inst, v, pan, oct = 0] of stuk.mel) zet(inst, maat0 * T + t, n + 12 * oct, d, v * accent, pan);
        if (stuk.tegen && d >= 1) {
          const [a, b] = akk[Math.floor(t / T)], k = t % T >= T / 2 ? b : a;
          // hoogste akkoordtoon die minstens een kleine terts onder de melodie ligt
          const onder = [...k.tonen, ...k.tonen.map((x) => x + 12)].filter((x) => x <= n - 3).sort((x, y) => y - x)[0];
          if (onder) zet(stuk.tegen[0], maat0 * T + t, onder, d, stuk.tegen[1], stuk.tegen[2]);
        }
      }
    }
    maat0 += akk.length;
  }
  lijst.sort((x, y) => x.t - y.t);
  return (klaar[naam] = { lijst, tellen: maat0 * T, sec: 60 / l.bpm, luid: l.luid });
}

export function speelNoot(orkest, e, tijd, sec) {
  SPEEL[e.inst](orkest, tijd, e.n, e.d * sec, e.v * (0.94 + Math.random() * 0.12), e.pan);
}

// De eerste maten van een liedje, als welkomstwijsje: enkel de melodie, met een zachte bas.
export function wijsje(naam, tellen) {
  const l = LIEDJES[naam], stuk = l.vorm.find((s) => s.mel), deel = l.delen[stuk.deel];
  const noten = leesMelodie(deel.mel, l.tellen).filter((x) => x.t < tellen);
  const bas = deel.akk.split(' ').slice(0, Math.ceil(tellen / l.tellen)).map((a, i) => ({ inst: 'bas', t: i * l.tellen, n: leesAkkoord(a.split('/')[0]).bas, d: 1.5, v: 0.7, pan: 0 }));
  return { sec: 60 / l.bpm, lijst: [...bas, ...noten.flatMap(({ t, n, d }) => stuk.mel.map(([inst, v, pan, oct = 0]) => ({ inst, t, n: n + 12 * oct, d, v, pan })))] };
}
