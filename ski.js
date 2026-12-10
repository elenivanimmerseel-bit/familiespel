// SPEL 3 - MOEKE EN VAKE: skiën in Oostenrijk
// Iedereen skiet tegelijk, elk op een eigen baan. Tik op de gsm = springen.
// Spring over sneeuwmannen, vang sterren in de lucht, en blijf laag voor de
// bekers warme chocomelk. Tegen een sneeuwman rijden is niet erg: poef, een
// koprol, en je skiet verder. Iedereen komt aan bij de hut van Moeke en Vake.
// Score: 30 voor meedoen + tot 70 naar wat je verzamelde.
import { avatarG, CHAR } from './art.js';

const NS = 'http://www.w3.org/2000/svg';
const W = 1600, H = 900;
const TOP = 300, BOTTOM = 892; // gebied voor de banen
const LANE = 230; // hoogte van een baan in eigen eenheden
const GROUND = 210; // grondlijn binnen een baan
const SX = 360; // waar de skiër staat (eigen eenheden)
const SPEED = 640; // eenheden per seconde
const JUMP_T = 0.82; // seconden in de lucht
const JUMP_H = 175;
const G = (8 * JUMP_H) / (JUMP_T * JUMP_T);
const V0 = (G * JUMP_T) / 2;
const SEGMENTS = 24;

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const ease = (p) => 1 - (1 - p) ** 3;

/* ------------------------------------------------------------ tekeningen */
const snowmanSVG = () => `
  <ellipse cx="0" cy="2" rx="34" ry="7" fill="#9ccbe8" opacity=".5"/>
  <circle cx="0" cy="-24" r="26" fill="#fff" stroke="#b8d8ee" stroke-width="3"/>
  <circle cx="0" cy="-64" r="19" fill="#fff" stroke="#b8d8ee" stroke-width="3"/>
  <circle cx="0" cy="-30" r="3" fill="#333"/><circle cx="0" cy="-18" r="3" fill="#333"/>
  <circle cx="-6" cy="-68" r="2.6" fill="#333"/><circle cx="6" cy="-68" r="2.6" fill="#333"/>
  <path d="M0 -63 l-18 3 l18 3 Z" fill="#ff7a1a"/>
  <path d="M-7 -57 q7 5 14 0" stroke="#333" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <path d="M-16 -48 q16 8 32 0 l2 7 q-18 8 -36 0 Z" fill="#e8323c"/>
  <rect x="10" y="-48" width="7" height="20" rx="3" fill="#e8323c" transform="rotate(12 13 -48)"/>
  <path d="M-24 -34 l-22 -16 M-44 -48 l-6 -2 M-44 -48 l-2 -7" stroke="#7a4a24" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M24 -34 l22 -16 M44 -48 l6 -2 M44 -48 l2 -7" stroke="#7a4a24" stroke-width="3.5" stroke-linecap="round"/>
  <g class="hat"><rect x="-15" y="-100" width="30" height="20" rx="3" fill="#2b2b44"/><rect x="-22" y="-84" width="44" height="6" rx="3" fill="#2b2b44"/><rect x="-15" y="-90" width="30" height="5" fill="#e8323c"/></g>`;

const mugSVG = () => `
  <ellipse cx="0" cy="2" rx="22" ry="5" fill="#9ccbe8" opacity=".5"/>
  <path d="M14 -30 q16 0 16 12 q0 12 -16 12" fill="none" stroke="#c0392b" stroke-width="6"/>
  <path d="M-18 -40 L18 -40 L15 0 L-15 0 Z" fill="#e8323c" stroke="#a52a20" stroke-width="3" stroke-linejoin="round"/>
  <path d="M-14 -24 h28" stroke="#fff" stroke-width="4"/><circle cx="0" cy="-14" r="4" fill="#fff"/>
  <ellipse cx="0" cy="-40" rx="18" ry="5" fill="#6b3a1e"/>
  <path d="M-15 -42 q4 -12 10 -6 q4 -10 10 -2 q6 -6 9 4 Z" fill="#fff" stroke="#e6e6e6" stroke-width="2"/>
  <path class="steam" d="M-6 -56 q-6 -8 0 -16 q6 -8 0 -16 M7 -58 q-6 -8 0 -16 q6 -8 0 -16" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>`;

const starSVG = () => `
  <circle r="30" fill="#fff6b0" opacity=".45"/>
  <polygon points="0,-26 7,-9 26,-8 11,4 16,23 0,12 -16,23 -11,4 -26,-8 -7,-9" fill="#ffd23f" stroke="#e0a800" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="-5" cy="-3" r="2.4" fill="#7a5400"/><circle cx="5" cy="-3" r="2.4" fill="#7a5400"/>
  <path d="M-5 4 q5 4 10 0" stroke="#7a5400" stroke-width="2" fill="none" stroke-linecap="round"/>`;

const pine = (x, y, s = 1) => `
  <g transform="translate(${x} ${y}) scale(${s})">
    <rect x="-5" y="-6" width="10" height="16" fill="#6b3e18"/>
    <path d="M0 -90 L-26 -46 L-14 -46 L-34 -12 L34 -12 L14 -46 L26 -46 Z" fill="#2e7d4f"/>
    <path d="M0 -90 L-12 -68 Q0 -62 12 -68 Z M-20 -46 Q0 -38 20 -46 L14 -52 Q0 -46 -14 -52 Z M-28 -12 Q0 -4 28 -12 L22 -20 Q0 -12 -22 -20 Z" fill="#fff"/>
  </g>`;

// Oostenrijkse chalet: houten muur, wit onderstuk, balkon met rode bloembakken
const chalet = (x, y, s = 1, door = false) => `
  <g transform="translate(${x} ${y}) scale(${s})">
    <rect x="-90" y="-70" width="180" height="70" fill="#f4efe6" stroke="#c9bba5" stroke-width="3"/>
    <rect x="-90" y="-150" width="180" height="80" fill="#b5713b" stroke="#7a4a24" stroke-width="3"/>
    ${[-130, -112, -94].map((yy) => `<path d="M-90 ${yy} h180" stroke="#8d5528" stroke-width="2"/>`).join('')}
    <path d="M-118 -146 L0 -222 L118 -146 L104 -140 L0 -206 L-104 -140 Z" fill="#6b3a1e"/>
    <path d="M-110 -150 L0 -220 L110 -150" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="-40" y="-130" width="30" height="30" fill="#ffe9a8" stroke="#6b3a1e" stroke-width="4"/><path d="M-25 -130 v30 M-40 -115 h30" stroke="#6b3a1e" stroke-width="3"/>
    <rect x="10" y="-130" width="30" height="30" fill="#ffe9a8" stroke="#6b3a1e" stroke-width="4"/><path d="M25 -130 v30 M10 -115 h30" stroke="#6b3a1e" stroke-width="3"/>
    <rect x="-96" y="-82" width="192" height="12" fill="#7a4a24"/>
    ${Array.from({ length: 12 }, (_, i) => `<rect x="${-92 + i * 16}" y="-96" width="6" height="16" fill="#7a4a24"/>`).join('')}
    <rect x="-96" y="-100" width="192" height="6" fill="#7a4a24"/>
    ${Array.from({ length: 9 }, (_, i) => `<circle cx="${-80 + i * 20}" cy="-102" r="6" fill="${i % 2 ? '#e8323c' : '#ff4f9a'}"/>`).join('')}
    ${door
      ? `<rect x="-22" y="-60" width="44" height="60" rx="20" fill="#7a4a24" stroke="#5a3418" stroke-width="3"/><circle cx="12" cy="-28" r="3.5" fill="#ffd23f"/>`
      : `<rect x="-60" y="-52" width="26" height="24" fill="#ffe9a8" stroke="#6b3a1e" stroke-width="3"/><rect x="34" y="-52" width="26" height="24" fill="#ffe9a8" stroke="#6b3a1e" stroke-width="3"/>`}
    <path d="M60 -222 v-20 h18 v40" fill="#9c9c9c"/>
  </g>`;

const chicken = (x, y, s = 1, flip = false) => `
  <g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})" class="chick">
    <path d="M-6 0 v10 M6 0 v10" stroke="#ff9a1a" stroke-width="3"/>
    <ellipse cx="0" cy="-14" rx="22" ry="17" fill="#fff" stroke="#d9d9d9" stroke-width="2"/>
    <path d="M-20 -18 q-14 -10 -10 -24 q8 8 14 10" fill="#fff" stroke="#d9d9d9" stroke-width="2"/>
    <circle cx="14" cy="-32" r="11" fill="#fff" stroke="#d9d9d9" stroke-width="2"/>
    <path d="M10 -42 q2 -8 6 -2 q3 -7 6 0 q4 -4 4 4 Z" fill="#e8323c"/>
    <path d="M24 -32 l9 3 l-9 3 Z" fill="#ffb21a"/><path d="M20 -26 q2 6 -2 8 q-3 -3 2 -8" fill="#e8323c"/>
    <circle cx="17" cy="-34" r="2" fill="#333"/>
    <path d="M-8 -16 q8 8 16 0" stroke="#d9d9d9" stroke-width="2" fill="none"/>
  </g>`;

function scene() {
  const peaks = `
    <path d="M-20 330 L180 120 L300 230 L470 60 L640 250 L760 150 L930 290 L1090 90 L1260 240 L1400 130 L1620 300 L1620 360 L-20 360 Z" fill="#9bb7d8"/>
    <path d="M180 120 L215 158 L195 150 L180 168 L162 150 L145 160 Z M470 60 L520 112 L494 104 L470 128 L450 106 L424 112 Z M760 150 L796 186 L772 180 L756 196 L742 182 Z M1090 90 L1140 144 L1112 136 L1090 158 L1070 138 L1044 146 Z M1400 130 L1440 172 L1414 166 L1398 184 L1380 168 L1362 172 Z" fill="#fff"/>
    <path d="M-20 360 Q300 250 640 300 T1620 280 L1620 400 L-20 400 Z" fill="#e9f5ff"/>`;
  return `
  <svg viewBox="0 0 ${W} ${H}" xmlns="${NS}" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fb4f5"/><stop offset="1" stop-color="#d6efff"/></linearGradient>
      <linearGradient id="snowg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dcefff"/></linearGradient>
      <radialGradient id="sunglow"><stop offset="0" stop-color="#fff7c2"/><stop offset="1" stop-color="#fff7c2" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#sky)"/>
    <circle cx="1420" cy="90" r="140" fill="url(#sunglow)"/>
    <circle cx="1420" cy="90" r="52" fill="#ffe14d"/>
    <g id="clouds"></g>
    ${peaks}
    <g id="gondola"><path d="M-20 60 Q800 170 1620 40" stroke="#555" stroke-width="3" fill="none"/><g id="cabin"><path d="M0 0 v22" stroke="#555" stroke-width="3"/><rect x="-26" y="22" width="52" height="40" rx="9" fill="#e8323c" stroke="#a52a20" stroke-width="3"/><rect x="-18" y="30" width="16" height="14" rx="3" fill="#cfefff"/><rect x="2" y="30" width="16" height="14" rx="3" fill="#cfefff"/></g></g>
    <g id="far"></g>
    <rect x="0" y="${TOP - 20}" width="${W}" height="${H - TOP + 20}" fill="url(#snowg)"/>
    <path d="M0 ${TOP - 20} Q400 ${TOP - 44} 800 ${TOP - 24} T1600 ${TOP - 26} L1600 ${TOP} L0 ${TOP} Z" fill="#fff"/>
    <g id="lanes"></g>
    <g id="lights" transform="translate(800 190)"></g>
    <g id="finale" opacity="0"></g>
    <g id="flakes"></g>
  </svg>`;
}

/* ------------------------------------------------------------ parcours */
function makeCourse() {
  const items = [];
  let x = 1100;
  const kinds = [];
  // altijd beginnen met iets makkelijks, daarna afwisselen
  const pool = ['snow', 'snowstar', 'cups', 'stars', 'snow', 'cups', 'snowstar', 'stars'];
  for (let i = 0; i < SEGMENTS; i++) {
    let k = i === 0 ? 'cups' : i === 1 ? 'snow' : pick(pool);
    if (k === kinds[kinds.length - 1] && Math.random() < 0.7) k = pick(pool);
    kinds.push(k);
    if (k === 'snow') { items.push({ t: 'snow', x }); x += rnd(720, 860); }
    if (k === 'snowstar') { items.push({ t: 'snow', x }); items.push({ t: 'star', x, h: 175 }); x += rnd(780, 900); }
    if (k === 'cups') { for (let j = 0; j < 2; j++) items.push({ t: 'cup', x: x + j * 130 }); x += 130 + rnd(640, 780); }
    if (k === 'stars') { [125, 170, 125].forEach((h, j) => items.push({ t: 'star', x: x + j * 130, h })); x += 260 + rnd(640, 760); }
  }
  return { items, end: x + 300 };
}

/* ------------------------------------------------------------ het spel */
export function createGame(ctx) {
  const { stage, sfx } = ctx;
  stage.innerHTML = scene();
  const svg = stage.querySelector('svg');
  const q = (s) => svg.querySelector(s);
  const el = (tag, attrs = {}, html = '') => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (html) e.innerHTML = html;
    return e;
  };
  const timers = [];
  const later = (ms, fn) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  const tweens = [];
  const tween = (ms, fn, done) => tweens.push({ t0: performance.now(), ms, fn, done });

  /* -------------------------------------------- achtergrond: wolken, bomen, chalets */
  const clouds = [0, 1, 2, 3].map((i) => {
    const g = el('g', {}, `<ellipse cx="0" cy="0" rx="70" ry="26" fill="#fff" opacity=".9"/><ellipse cx="-40" cy="8" rx="44" ry="20" fill="#fff" opacity=".9"/><ellipse cx="44" cy="8" rx="50" ry="20" fill="#fff" opacity=".9"/>`);
    q('#clouds').appendChild(g);
    return { g, x: i * 450 + rnd(0, 200), y: rnd(40, 160), v: rnd(10, 22) };
  });
  const far = q('#far');
  const farItems = [];
  for (let i = 0; i < 14; i++) {
    const isChalet = i % 4 === 1;
    const g = el('g', {}, isChalet ? chalet(0, 0, 0.42) : pine(0, 0, rnd(0.55, 0.85)));
    far.appendChild(g);
    farItems.push({ g, x: i * 140 + rnd(-20, 20), y: TOP - 18 + (isChalet ? 4 : rnd(-6, 6)) });
  }
  const FAR_SPAN = 14 * 140;

  /* -------------------------------------------- banen */
  const players = [...ctx.players];
  const n = Math.max(1, players.length);
  const avail = BOTTOM - TOP;
  const s = Math.min(1.45, avail / (n * LANE));
  const laneH = LANE * s;
  const top0 = TOP + (avail - laneH * n) / 2;
  const VW = W / s; // breedte van een baan in eigen eenheden
  const course = makeCourse();
  const W8 = { snow: 2, cup: 1, star: 1 };
  const total = course.items.reduce((a, it) => a + W8[it.t], 0);

  const lanesG = q('#lanes');
  const lanes = players.map((c, i) => {
    const col = CHAR[c].color;
    const g = el('g', { transform: `translate(0 ${top0 + i * laneH}) scale(${s})` });
    g.innerHTML = `
      <path d="M0 ${GROUND + 8} H${VW}" stroke="#c4e2f7" stroke-width="3" stroke-dasharray="30 22" class="track"/>
      <path d="M0 ${GROUND - 4} H${VW}" stroke="#d6ecfb" stroke-width="2" stroke-dasharray="60 30" class="track2"/>
      <g class="posts"></g>
      <g class="items"></g>
      <g class="fx"></g>
      <g class="skier"></g>
      <g class="meter" transform="translate(70 ${GROUND - 10})">
        <circle cx="0" cy="-48" r="58" fill="#fff" stroke="${col}" stroke-width="6" opacity=".95"/>
        <clipPath id="mclip${i}"><path d="M-26 -86 L26 -86 L22 -14 L-22 -14 Z"/></clipPath>
        <path d="M24 -72 q20 0 20 16 q0 16 -20 16" fill="none" stroke="#bbb" stroke-width="7"/>
        <path d="M-26 -86 L26 -86 L22 -14 L-22 -14 Z" fill="#f3f3f3" stroke="#bbb" stroke-width="4"/>
        <rect class="fill" x="-30" y="-14" width="60" height="0" fill="#6b3a1e" clip-path="url(#mclip${i})"/>
        <path class="cream" d="M-24 -86 q6 -14 14 -6 q6 -12 14 -2 q8 -8 12 6 Z" fill="#fff" stroke="#ddd" stroke-width="2" opacity="0"/>
      </g>`;
    lanesG.appendChild(g);
    // paaltjes in de spelerskleur langs de baan
    const posts = [];
    for (let k = 0; k < 6; k++) {
      const p = el('g', {}, `<rect x="-3" y="-60" width="6" height="64" fill="${k % 2 ? col : '#fff'}" stroke="#999" stroke-width="1"/><path d="M3 -60 l26 8 l-26 8 Z" fill="${col}"/>`);
      g.querySelector('.posts').appendChild(p);
      posts.push({ p, x: k * (VW / 5) });
    }
    const skier = g.querySelector('.skier');
    skier.innerHTML = `
      <ellipse class="shadow" cx="${SX}" cy="${GROUND + 4}" rx="58" ry="9" fill="#7fb2d9" opacity=".45"/>
      <g class="body">
        <g class="inner">
          <path d="M-62 0 H56 q16 0 18 -14" stroke="${col}" stroke-width="9" fill="none" stroke-linecap="round"/>
          <path d="M-62 0 H56 q16 0 18 -14" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".6"/>
          <path d="M-30 -60 L-54 -4 M30 -58 L12 -2" stroke="#555" stroke-width="4" stroke-linecap="round"/>
          <circle cx="-52" cy="-8" r="5" fill="none" stroke="#555" stroke-width="2.5"/><circle cx="13" cy="-6" r="5" fill="none" stroke="#555" stroke-width="2.5"/>
          <g class="av" transform="translate(-50 -126)">${avatarG(c, 'happy')}</g>
        </g>
      </g>`;
    const items = course.items.map((it) => {
      const ig = el('g', { class: 'item', display: 'none' }, it.t === 'snow' ? snowmanSVG() : it.t === 'cup' ? mugSVG() : starSVG());
      g.querySelector('.items').appendChild(ig);
      return { ...it, g: ig, state: 'live' };
    });
    return {
      c, g, items, posts,
      body: skier.querySelector('.body'), inner: skier.querySelector('.inner'), av: skier.querySelector('.av'), shadow: skier.querySelector('.shadow'),
      fill: g.querySelector('.fill'), cream: g.querySelector('.cream'), fx: g.querySelector('.fx'),
      y: 0, vy: 0, air: false, spin: 0, dizzy: 0, mood: 'happy', got: 0, jumps: 0, squash: 0,
    };
  });
  const laneOf = Object.fromEntries(lanes.map((l) => [l.c, l]));

  /* -------------------------------------------- sneeuwvlokjes */
  const flakes = [];
  for (let i = 0; i < 70; i++) {
    const r = rnd(2, 5);
    const f = el('circle', { r, fill: '#fff', opacity: rnd(0.6, 0.95) });
    q('#flakes').appendChild(f);
    flakes.push({ f, x: rnd(0, W), y: rnd(0, H), v: 20 + r * 12, ph: rnd(0, 6) });
  }

  /* -------------------------------------------- toestand */
  let phase = 'intro'; // intro | run | stop | finale | done
  let dist = 0;
  let speed = 0;
  let t0 = performance.now();
  let last = t0;
  let raf = 0;

  function setMood(l, m) {
    if (l.mood === m) return;
    l.mood = m;
    l.av.innerHTML = avatarG(l.c, m);
  }

  function jump(l) {
    if (l.air || phase !== 'run') return;
    l.air = true;
    l.vy = V0;
    l.jumps++;
    sfx.skijump();
    // stuifsneeuw bij het afzetten
    puff(l, SX - 30, GROUND, 6, '#fff');
  }

  function puff(l, x, y, nr, color) {
    for (let i = 0; i < nr; i++) {
      const c = el('circle', { r: rnd(5, 11), fill: color, opacity: 0.95 });
      l.fx.appendChild(c);
      const vx = rnd(-260, 120), vy = rnd(-320, -80);
      tween(rnd(450, 800), (p) => {
        c.setAttribute('cx', x + vx * p * 0.8);
        c.setAttribute('cy', y + vy * p + 420 * p * p);
        c.setAttribute('opacity', 0.95 * (1 - p));
      }, () => c.remove());
    }
  }

  function collect(l, it) {
    it.state = 'got';
    l.got += W8[it.t];
    if (it.t === 'cup') sfx.slurp(); else sfx.twinkle();
    const x0 = SX + (it.x - dist), y0 = it.t === 'star' ? GROUND - it.h : GROUND - 20;
    const tx = 70, ty = GROUND - 60;
    tween(520, (p) => {
      const e = ease(p);
      it.g.setAttribute('transform', `translate(${x0 + (tx - x0) * e} ${y0 + (ty - y0) * e - Math.sin(p * Math.PI) * 80}) scale(${1 - 0.6 * p})`);
    }, () => {
      it.g.setAttribute('display', 'none');
      const f = l.got / total;
      l.fill.setAttribute('y', -14 - 72 * f);
      l.fill.setAttribute('height', 72 * f + 2);
      if (f > 0.66) l.cream.setAttribute('opacity', 1);
    });
  }

  function bump(l, it) {
    it.state = 'poof';
    sfx.poof();
    const x = SX + (it.x - dist);
    puff(l, x, GROUND - 40, 14, '#fff');
    // hoed vliegt weg
    const hat = it.g.querySelector('.hat');
    it.g.querySelectorAll(':scope > :not(.hat)').forEach((e) => e.setAttribute('opacity', 0));
    tween(900, (p) => hat.setAttribute('transform', `translate(${p * 180} ${-260 * p + 300 * p * p}) rotate(${p * 540} 0 -90)`), () => it.g.setAttribute('display', 'none'));
    l.spin = 1;
    l.dizzy = 1.1;
    setMood(l, 'dizzy');
    later(250, () => sfx.laugh());
  }

  /* -------------------------------------------- startlichten */
  function countdown() {
    const lg = q('#lights');
    lg.innerHTML = `<rect x="-130" y="-50" width="260" height="100" rx="50" fill="#333" stroke="#fff" stroke-width="6"/>
      ${[-80, 0, 80].map((x, i) => `<circle class="lamp" data-i="${i}" cx="${x}" cy="0" r="32" fill="#555"/>`).join('')}`;
    const lamps = lg.querySelectorAll('.lamp');
    [0, 1, 2].forEach((i) => later(700 + i * 800, () => {
      lamps[i].setAttribute('fill', i < 2 ? '#ff4040' : '#3ddc5a');
      if (i < 2) sfx.beep(); else sfx.go();
      if (i === 2) {
        phase = 'run';
        ctx.refresh();
        ctx.startMusic('alpen');
        later(900, () => tween(500, (p) => lg.setAttribute('opacity', 1 - p), () => (lg.innerHTML = '')));
      }
    }));
  }

  /* -------------------------------------------- aankomst bij de hut */
  function finale() {
    phase = 'finale';
    ctx.refresh();
    ctx.stopMusic();
    sfx.yodel();
    const fg = q('#finale');
    const m = players.length;
    const row = Math.min(150, 1000 / Math.max(1, m));
    const sc = Math.min(1.25, 1.25 * (row / 150) + 0.3);
    fg.innerHTML = `
      <rect y="${TOP - 40}" width="${W}" height="${H - TOP + 40}" fill="url(#snowg)"/>
      <path d="M0 ${TOP - 40} Q400 ${TOP - 64} 800 ${TOP - 44} T1600 ${TOP - 46} L1600 ${TOP} L0 ${TOP} Z" fill="#fff"/>
      ${pine(110, 600, 1.7)}${pine(250, 560, 1.25)}${pine(1490, 600, 1.7)}${pine(1350, 560, 1.2)}
      ${chalet(800, 590, 1.55, true)}
      <g transform="translate(570 452) scale(1.15)">${avatarG('moeke', 'joy')}</g>
      <g transform="translate(915 452) scale(1.15)">${avatarG('vake', 'joy')}</g>
      <g transform="translate(700 596) scale(.9)">${mugSVG()}</g><g transform="translate(1044 596) scale(.9)">${mugSVG()}</g>
      ${chicken(330, 860, 1.5)}${chicken(1270, 870, 1.6, true)}${chicken(1380, 830, 1.2)}
      <g id="crew"></g>`;
    const crew = fg.querySelector('#crew');
    const x0 = 800 - ((m - 1) * row) / 2;
    lanes.forEach((l, i) => {
      const g = el('g', { class: 'crewman', transform: `translate(${x0 + i * row - 50 * sc} ${885 - 120 * sc}) scale(${sc})` }, `${avatarG(l.c, 'joy')}<g transform="translate(78 92) scale(.7)">${mugSVG()}</g>`);
      crew.appendChild(g);
    });
    tween(900, (p) => fg.setAttribute('opacity', p));
    later(900, () => { sfx.cheer(); later(500, () => sfx.fanfare()); });
    const hop = fg.querySelectorAll('.crewman');
    tween(3200, (p) => hop.forEach((h, i) => {
      const b = h.getAttribute('data-b') || h.getAttribute('transform');
      h.setAttribute('data-b', b);
      h.setAttribute('transform', `translate(0 ${-Math.abs(Math.sin(p * Math.PI * 4 + i * 0.7)) * 30}) ${b}`);
    }));
    later(4200, () => {
      phase = 'done';
      const scores = {};
      for (const l of lanes) scores[l.c] = Math.round(30 + 70 * Math.min(1, l.got / total));
      ctx.finish(scores);
    });
  }

  /* -------------------------------------------- hoofdlus */
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = (now - t0) / 1000;

    // snelheid
    if (phase === 'run') speed = Math.min(SPEED, speed + 900 * dt);
    if (phase === 'stop') {
      speed = Math.max(0, speed - 520 * dt);
      if (speed === 0) finale();
    }
    dist += speed * dt;
    if (phase === 'run' && dist > course.end) { phase = 'stop'; sfx.whoosh(); }

    // achtergrond
    for (const c of clouds) {
      c.x -= (c.v + speed * 0.02) * dt;
      if (c.x < -150) { c.x = W + 150; c.y = rnd(40, 160); }
      c.g.setAttribute('transform', `translate(${c.x} ${c.y})`);
    }
    for (const f of farItems) {
      const x = ((((f.x - dist * 0.18) % FAR_SPAN) + FAR_SPAN) % FAR_SPAN) - 100;
      f.g.setAttribute('transform', `translate(${x} ${f.y})`);
    }
    const cab = (t * 0.04) % 1;
    q('#cabin').setAttribute('transform', `translate(${-20 + cab * 1640} ${60 + 110 * 4 * cab * (1 - cab) * 0.95 - 20 * cab})`);
    for (const f of flakes) {
      f.y += f.v * dt;
      f.x += (Math.sin(t + f.ph) * 20 - speed * 0.25) * dt;
      if (f.y > H) { f.y = -10; f.x = rnd(0, W + 200); }
      if (f.x < -10) f.x = W + 10;
      f.f.setAttribute('cx', f.x);
      f.f.setAttribute('cy', f.y);
    }

    for (const l of lanes) {
      // sporen en paaltjes schuiven mee
      const off = -(dist % 52);
      l.g.querySelector('.track').setAttribute('transform', `translate(${off} 0)`);
      l.g.querySelector('.track2').setAttribute('transform', `translate(${-(dist % 90)} 0)`);
      const span = VW + 200;
      for (const p of l.posts) {
        const x = ((((p.x - dist) % span) + span) % span) - 100;
        p.p.setAttribute('transform', `translate(${x} ${GROUND - 30})`);
      }
      // springen
      if (l.air) {
        l.vy -= G * dt;
        l.y += l.vy * dt;
        if (l.y <= 0) { l.y = 0; l.vy = 0; l.air = false; l.squash = 1; sfx.land(); puff(l, SX, GROUND, 4, '#fff'); }
      }
      l.squash = Math.max(0, l.squash - dt * 5);
      if (l.spin > 0) l.spin = Math.max(0, l.spin - dt * 1.6);
      if (l.dizzy > 0) { l.dizzy -= dt; if (l.dizzy <= 0) setMood(l, 'happy'); }
      if (phase === 'finale' || phase === 'stop') setMood(l, l.dizzy > 0 ? 'dizzy' : 'joy');
      const wob = phase === 'run' ? Math.sin(t * 9 + l.got) * 1.5 : 0;
      const rot = (l.air ? -8 + (l.vy / V0) * -6 : 6) + (1 - l.spin) * 0 + (l.spin > 0 ? (1 - l.spin) * 360 : 0) + wob;
      const sq = 1 - l.squash * 0.12;
      l.body.setAttribute('transform', `translate(${SX} ${GROUND - l.y})`);
      l.inner.setAttribute('transform', `rotate(${rot} 0 -60) scale(${2 - sq} ${sq})`);
      const sh = 1 - Math.min(1, l.y / JUMP_H) * 0.5;
      l.shadow.setAttribute('rx', 58 * sh);
      l.shadow.setAttribute('opacity', 0.45 * sh);

      // voorwerpen
      for (const it of l.items) {
        if (it.state === 'got' || it.state === 'gone') continue;
        const x = SX + (it.x - dist);
        if (x < -120) { it.state === 'live' && (it.state = 'gone'); it.g.setAttribute('display', 'none'); continue; }
        if (x > VW + 120) continue;
        if (it.state === 'live') {
          it.g.setAttribute('display', 'inline');
          const y = it.t === 'star' ? GROUND - it.h + Math.sin(t * 4 + it.x) * 6 : GROUND;
          const extra = it.t === 'star' ? ` rotate(${Math.sin(t * 3 + it.x) * 14})` : '';
          it.g.setAttribute('transform', `translate(${x} ${y})${extra}`);
          const dx = Math.abs(x - SX);
          if (it.t === 'snow' && dx < 40 && l.y < 62) bump(l, it);
          else if (it.t === 'cup' && dx < 46 && l.y < 45) collect(l, it);
          else if (it.t === 'star' && dx < 48 && l.y > it.h - 70) collect(l, it);
          else if (it.t === 'snow' && x < SX - 40) { it.state = 'cleared'; l.got += 2; sfx.whee(); const f = l.got / total; l.fill.setAttribute('y', -14 - 72 * f); l.fill.setAttribute('height', 72 * f + 2); if (f > 0.66) l.cream.setAttribute('opacity', 1); }
        } else if (it.state === 'cleared') {
          it.g.setAttribute('transform', `translate(${x} ${GROUND})`);
        }
      }
    }

    // tweens
    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i];
      const p = Math.min(1, (now - tw.t0) / tw.ms);
      tw.fn(p);
      if (p >= 1) { tweens.splice(i, 1); tw.done && tw.done(); }
    }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  ctx.startMusic('alpen');
  later(400, countdown);

  return {
    view(char) {
      if (phase === 'run' && laneOf[char]) return { screen: 'button', icon: 'jump' };
      return { screen: 'watch' };
    },
    input(char, msg) {
      if (msg.a !== 'tap') return;
      const l = laneOf[char];
      if (l) jump(l);
    },
    playerLeft() {},
    _debug: () => ({ lanes, dist, phase, total, skip: () => { dist = course.end - 50; } }),
    stop() {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
    },
  };
}
