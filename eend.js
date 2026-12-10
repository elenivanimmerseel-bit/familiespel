// SPEL 4 - NONKEL WITSE: de eendjes voederen
// Een vijver in de tuin van Nonkel Witse. Iedereen tegelijk.
// Elke speler heeft een eigen gekleurd mikpunt dat rustig over de vijver zweeft.
// Tik op de gsm = een handje graan gooien naar je mikpunt. Het graan valt
// altijd in het water, nooit op een eend: de eendjes zwemmen er snel naartoe.
// Elke eend die jouw graan opeet = een hartje voor jou.
// Iedereen heeft een emmertje met 15 handjes graan: goed mikken loont.
// Score: 30 voor meedoen + tot 70 naar het aantal gevoerde eendjes (alle 15 handjes opgegeten = vol).
import { avatarG, CHAR } from './art.js';

const NS = 'http://www.w3.org/2000/svg';
const W = 1600, H = 900;
const POND = { x: 800, y: 455, rx: 650, ry: 265 };
const GAME_S = 45; // speelduur in seconden
const COOLDOWN = 1.1; // seconden tussen twee worpen
const SEEDS = 15; // handjes graan per speler
const FLOAT_S = 3.5; // zo lang drijft graan, daarna zinkt het

const rnd = (a, b) => a + Math.random() * (b - a);
const ease = (p) => 1 - (1 - p) ** 3;
const inPond = (x, y, m = 0) => ((x - POND.x) / (POND.rx - m)) ** 2 + ((y - POND.y) / (POND.ry - m)) ** 2 < 1;

/* ------------------------------------------------------------ tekeningen */
// soort: wit (Pekingeend), bruin (vrouwtje wilde eend), groen (woerd), kuiken
function duckSVG(kind) {
  if (kind === 'chick') return `
    <ellipse cx="0" cy="4" rx="26" ry="7" fill="#2f86c9" opacity=".35"/>
    <ellipse cx="-2" cy="-6" rx="20" ry="13" fill="#ffd93d" stroke="#e0b000" stroke-width="2"/>
    <circle cx="12" cy="-22" r="11" fill="#ffd93d" stroke="#e0b000" stroke-width="2"/>
    <path d="M21 -22 l10 2 l-10 4 Z" fill="#ff8c1a"/>
    <circle cx="15" cy="-25" r="2.4" fill="#222"/>
    <path d="M10 -33 q2 -6 6 -2" stroke="#e0b000" stroke-width="2" fill="none"/>`;
  const C = {
    white: { body: '#ffffff', edge: '#cfd8e0', head: '#ffffff', wing: '#eef2f5', beak: '#ff9a1a' },
    brown: { body: '#b58252', edge: '#7a5230', head: '#a2703f', wing: '#8a5a30', beak: '#e08a1a' },
    green: { body: '#cfc6b8', edge: '#8a8070', head: '#1f8a4c', wing: '#7b6a58', beak: '#f2c21a' },
  }[kind];
  return `
    <ellipse cx="0" cy="6" rx="52" ry="11" fill="#2f86c9" opacity=".35"/>
    <path d="M-46 -10 Q-58 -26 -44 -30 Q-40 -18 -30 -16 Z" fill="${C.body}" stroke="${C.edge}" stroke-width="2.5"/>
    <ellipse cx="-4" cy="-10" rx="44" ry="22" fill="${C.body}" stroke="${C.edge}" stroke-width="2.5"/>
    <path d="M-30 -14 Q-6 -34 20 -14 Q-4 -4 -30 -14 Z" fill="${C.wing}" stroke="${C.edge}" stroke-width="2"/>
    ${kind === 'green' ? `<path d="M22 -22 q8 -2 12 4" stroke="#fff" stroke-width="4" fill="none"/>` : ''}
    <path d="M24 -20 Q28 -38 30 -44" stroke="${C.head}" stroke-width="16" fill="none" stroke-linecap="round"/>
    <circle cx="32" cy="-52" r="17" fill="${C.head}" stroke="${kind === 'white' ? C.edge : 'rgba(0,0,0,.25)'}" stroke-width="2.5"/>
    <path d="M44 -52 q16 0 20 5 q-6 6 -20 4 Z" fill="${C.beak}" stroke="rgba(0,0,0,.2)" stroke-width="1.5"/>
    <circle class="eye" cx="37" cy="-57" r="3.6" fill="#222"/><circle cx="38.2" cy="-58.4" r="1.2" fill="#fff"/>
    <circle cx="30" cy="-46" r="5" fill="#ff8a8a" opacity=".35"/>`;
}

const flower = (x, y, c, s = 1) => `
  <g transform="translate(${x} ${y}) scale(${s})">
    <path d="M0 0 v-34" stroke="#3a8f3a" stroke-width="4"/><path d="M0 -14 q-12 -4 -14 -14 q10 0 14 10" fill="#4caf50"/>
    ${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-44" rx="7" ry="11" fill="${c}" transform="rotate(${a} 0 -36)"/>`).join('')}
    <circle cx="0" cy="-36" r="6" fill="#ffd23f"/>
  </g>`;

const reed = (x, y, s = 1) => `
  <g transform="translate(${x} ${y}) scale(${s})">
    <path d="M0 0 Q-4 -60 -10 -110 M8 0 Q12 -50 22 -96 M-8 0 Q-16 -40 -30 -70" stroke="#4c8c2b" stroke-width="5" fill="none" stroke-linecap="round"/>
    <rect x="-16" y="-132" width="12" height="34" rx="6" fill="#8b5a2b"/><rect x="16" y="-118" width="11" height="30" rx="5.5" fill="#8b5a2b"/>
  </g>`;

const lily = (x, y, s = 1, bloom = false) => `
  <g transform="translate(${x} ${y}) scale(${s})">
    <path d="M0 0 m-34 0 a34 16 0 1 0 68 0 a34 16 0 1 0 -68 0 M0 0 L28 -8 L30 4 Z" fill="#4caf50" stroke="#2e7d32" stroke-width="2" fill-rule="evenodd"/>
    ${bloom ? `<g transform="translate(-6 -4)">${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="0" cy="-10" rx="5" ry="10" fill="#ffc1dc" transform="rotate(${a})"/>`).join('')}<circle r="4" fill="#ffd23f"/></g>` : ''}
  </g>`;

function scene() {
  return `
  <svg viewBox="0 0 ${W} ${H}" xmlns="${NS}" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="esky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc8ff"/><stop offset="1" stop-color="#d9f1ff"/></linearGradient>
      <radialGradient id="water" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#6fd0f5"/><stop offset=".7" stop-color="#3aa9e0"/><stop offset="1" stop-color="#2a8fc9"/></radialGradient>
      <linearGradient id="grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd462"/><stop offset="1" stop-color="#5fb43c"/></linearGradient>
      <clipPath id="pondclip"><ellipse cx="${POND.x}" cy="${POND.y}" rx="${POND.rx}" ry="${POND.ry}"/></clipPath>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#esky)"/>
    <g id="sun" transform="translate(140 80)"><circle r="56" fill="#ffe14d"/><circle cx="-16" cy="-6" r="5" fill="#a77b00"/><circle cx="16" cy="-6" r="5" fill="#a77b00"/><path d="M-18 12 q18 16 36 0" stroke="#a77b00" stroke-width="5" fill="none" stroke-linecap="round"/></g>
    <g id="eclouds"></g>
    <!-- huis van Witse en de tuin -->
    <g transform="translate(1330 150)">
      <rect x="-120" y="-60" width="240" height="110" fill="#d9774a" stroke="#a5532c" stroke-width="3"/>
      ${Array.from({ length: 6 }, (_, i) => `<path d="M-120 ${-42 + i * 18} h240" stroke="#c0653b" stroke-width="2"/>`).join('')}
      <path d="M-140 -56 L0 -140 L140 -56 Z" fill="#5a4a6a"/>
      <rect x="-90" y="-36" width="46" height="42" fill="#cfefff" stroke="#fff" stroke-width="5"/>
      <rect x="44" y="-36" width="46" height="42" fill="#cfefff" stroke="#fff" stroke-width="5"/>
      <rect x="-20" y="-4" width="40" height="54" fill="#2f6f4f"/>
    </g>
    <rect x="0" y="150" width="${W}" height="${H - 150}" fill="url(#grass)"/>
    <g>${Array.from({ length: 34 }, (_, i) => `<g transform="translate(${i * 50} 176)"><rect x="-6" y="-44" width="12" height="60" rx="2" fill="#fff6e6" stroke="#d9c8a8" stroke-width="2"/><path d="M-6 -44 l6 -8 l6 8" fill="#fff6e6" stroke="#d9c8a8" stroke-width="2"/></g>`).join('')}
      <rect x="0" y="146" width="${W}" height="8" fill="#fff6e6"/><rect x="0" y="170" width="${W}" height="8" fill="#fff6e6"/></g>
    <g transform="translate(480 180)"><rect x="-14" y="-80" width="28" height="90" fill="#8b5a2b"/><circle cx="0" cy="-120" r="70" fill="#3f9b3f"/><circle cx="-50" cy="-90" r="50" fill="#4caf50"/><circle cx="50" cy="-92" r="52" fill="#46a846"/><circle cx="-20" cy="-140" r="8" fill="#e8323c"/><circle cx="30" cy="-110" r="8" fill="#e8323c"/><circle cx="-46" cy="-80" r="8" fill="#e8323c"/></g>
    <ellipse cx="${POND.x}" cy="${POND.y + 10}" rx="${POND.rx + 26}" ry="${POND.ry + 22}" fill="#b9a27a"/>
    ${Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2; return `<ellipse cx="${POND.x + Math.cos(a) * (POND.rx + 14)}" cy="${POND.y + 8 + Math.sin(a) * (POND.ry + 14)}" rx="${rnd(16, 26)}" ry="${rnd(10, 15)}" fill="${['#a9a9a9', '#bdbdbd', '#9a9a9a'][i % 3]}" stroke="#7d7d7d" stroke-width="2"/>`; }).join('')}
    <ellipse cx="${POND.x}" cy="${POND.y}" rx="${POND.rx}" ry="${POND.ry}" fill="url(#water)"/>
    <g clip-path="url(#pondclip)">
      <g id="ripples"></g>
      ${lily(420, 330, 1.1, true)}${lily(1160, 560, 1, false)}${lily(560, 610, 0.9, false)}${lily(1050, 300, 0.8, true)}
      <g id="sparkles">${Array.from({ length: 14 }, () => `<path d="M${rnd(200, 1400)} ${rnd(230, 690)} h18" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"/>`).join('')}</g>
    </g>
    <!-- eendenhuisje op palen -->
    <g transform="translate(1250 360)">
      <path d="M-40 70 v-40 M40 70 v-40" stroke="#7a4a24" stroke-width="8"/>
      <rect x="-60" y="-30" width="120" height="70" fill="#ffd23f" stroke="#c99a00" stroke-width="3"/>
      <path d="M-74 -26 L0 -80 L74 -26 Z" fill="#e8323c" stroke="#a52a20" stroke-width="3"/>
      <path d="M-20 40 v-34 a20 20 0 0 1 40 0 v34 Z" fill="#5a3418"/>
      <path d="M-60 40 L-110 96" stroke="#a5713b" stroke-width="12" stroke-linecap="round"/>
      ${[0, 1, 2, 3].map((i) => `<path d="M${-66 - i * 12} ${50 + i * 13} l10 -6" stroke="#7a4a24" stroke-width="3"/>`).join('')}
    </g>
    ${reed(170, 470, 1.2)}${reed(1450, 520, 1.1)}${reed(260, 640, 0.9)}${reed(1360, 680, 1)}
    <g id="foods"></g>
    <g id="ducks"></g>
    <g id="splash"></g>
    <g id="aims"></g>
    ${flower(60, 820, '#ff4f9a', 1.2)}${flower(1540, 800, '#9b5de5', 1.2)}${flower(1490, 860, '#ffd23f')}${flower(100, 880, '#ff8c42')}
    <g id="witse"></g>
    <g id="bank"></g>
    <g id="throws"></g>
    <g id="hearts"></g>
    <g id="clock" transform="translate(1500 70)"></g>
  </svg>`;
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

  // wolkjes
  const clouds = [0, 1, 2].map((i) => {
    const g = el('g', {}, `<ellipse rx="60" ry="22" fill="#fff"/><ellipse cx="-36" cy="8" rx="38" ry="16" fill="#fff"/><ellipse cx="40" cy="8" rx="42" ry="16" fill="#fff"/>`);
    q('#eclouds').appendChild(g);
    return { g, x: 400 + i * 420, y: 50 + i * 22, v: rnd(8, 16) };
  });

  /* -------------------------------------------- Nonkel Witse met emmer */
  const witse = q('#witse');
  const drawWitse = (mood) => {
    witse.innerHTML = `<g transform="translate(150 650) scale(1.55)">${avatarG('witse', mood)}</g>
      <g transform="translate(300 838)"><path d="M-34 -60 L34 -60 L26 0 L-26 0 Z" fill="#9aa7b4" stroke="#66737f" stroke-width="3"/><path d="M-34 -60 q34 -44 68 0" fill="none" stroke="#66737f" stroke-width="4"/>
      ${Array.from({ length: 12 }, () => `<circle cx="${rnd(-26, 26)}" cy="${rnd(-66, -56)}" r="5" fill="#f5c542" stroke="#c99a00"/>`).join('')}</g>`;
  };
  drawWitse('happy');

  /* -------------------------------------------- spelers op de oever */
  const players = [...ctx.players];
  const n = Math.max(1, players.length);
  const span = 1000;
  const step = n > 1 ? Math.min(170, span / (n - 1)) : 0;
  const sc = n > 6 ? 0.85 : 1.05;
  const x0 = 860 - ((n - 1) * step) / 2;
  const bank = q('#bank');
  const P = {};
  players.forEach((c, i) => {
    const x = x0 + i * step, y = 890;
    const g = el('g', { transform: `translate(${x - 50 * sc} ${y - 120 * sc}) scale(${sc})` }, avatarG(c, 'happy'));
    bank.appendChild(g);
    const hearts = el('g', { transform: `translate(${x} ${y - 140 * sc})` });
    bank.appendChild(hearts);
    // mikpunt
    const col = CHAR[c].color;
    const aim = el('g', {}, `
      <circle r="44" fill="${col}" opacity=".18"/>
      <circle r="40" fill="none" stroke="#fff" stroke-width="9"/>
      <circle r="40" fill="none" stroke="${col}" stroke-width="6" stroke-dasharray="20 11"/>
      <g transform="translate(-17 -21) scale(.34)">${avatarG(c, 'happy')}</g>`);
    q('#aims').appendChild(aim);
    P[c] = {
      c, x, y, g, hearts, aim, col, fed: 0, cool: 0, left: SEEDS,
      ph1: rnd(0, 6), ph2: rnd(0, 6), w1: rnd(0.32, 0.42), w2: rnd(0.5, 0.66), ax: POND.x, ay: POND.y,
    };
  });

  /* -------------------------------------------- eenden */
  const ducks = [];
  const ducksG = q('#ducks');
  const kinds = ['white', 'white', 'brown', 'green', 'white', 'brown', 'green'];
  kinds.forEach((k, i) => {
    const a = (i / kinds.length) * Math.PI * 2;
    ducks.push({ kind: k, x: POND.x + Math.cos(a) * 380, y: POND.y + Math.sin(a) * 140, s: 1 });
  });
  // kuikentjes volgen een bruine eend
  for (let i = 0; i < 4; i++) ducks.push({ kind: 'chick', x: POND.x - 100 - i * 40, y: POND.y + 60, s: 1, mom: ducks[2], idx: i });
  for (const d of ducks) {
    d.g = el('g', {});
    d.inner = el('g', {}, duckSVG(d.kind));
    d.g.appendChild(d.inner);
    ducksG.appendChild(d.g);
    d.vx = 0; d.vy = 0; d.dir = Math.random() < 0.5 ? -1 : 1;
    d.wx = d.x; d.wy = d.y; d.wait = rnd(0, 2);
    d.target = null; d.bob = rnd(0, 6); d.eat = 0; d.full = 0;
    d.speed = d.kind === 'chick' ? 150 : 240;
  }

  /* -------------------------------------------- graan */
  const foods = [];
  let flying = 0;
  function throwFood(p) {
    if (phase !== 'play' || p.cool > 0 || p.left <= 0) return;
    p.cool = COOLDOWN;
    p.left--;
    flying++;
    ctx.refresh(); // gsm toont hoeveel handjes er nog zijn
    sfx.toss();
    const tx = p.ax, ty = p.ay;
    const sx = p.x + 20, sy = p.y - 90 * sc;
    const fly = el('g', {}, Array.from({ length: 7 }, () => `<circle cx="${rnd(-10, 10)}" cy="${rnd(-8, 8)}" r="5" fill="#f5c542" stroke="#c99a00" stroke-width="1.5"/>`).join(''));
    q('#throws').appendChild(fly);
    // werpende arm: klein sprongetje van de speler
    tween(300, (t) => p.g.setAttribute('transform', `translate(${p.x - 50 * sc} ${p.y - 120 * sc - Math.sin(t * Math.PI) * 18}) scale(${sc})`));
    const peak = Math.min(sy, ty) - 160;
    tween(650, (t) => {
      const x = sx + (tx - sx) * t;
      const y = (1 - t) ** 2 * sy + 2 * (1 - t) * t * peak + t * t * ty;
      fly.setAttribute('transform', `translate(${x} ${y}) scale(${1 - 0.3 * t}) rotate(${t * 300})`);
    }, () => {
      fly.remove();
      flying--;
      land(p, tx, ty);
    });
  }

  function land(p, x, y) {
    sfx.plop();
    ripple(x, y, p.col);
    const g = el('g', { transform: `translate(${x} ${y})` }, Array.from({ length: 6 }, () => `<circle cx="${rnd(-14, 14)}" cy="${rnd(-6, 6)}" r="4.5" fill="#f5c542" stroke="#c99a00" stroke-width="1.5"/>`).join(''));
    q('#foods').appendChild(g);
    foods.push({ p, x, y, g, t: 0, taken: null, gone: false });
  }

  function ripple(x, y, col = '#fff') {
    for (let i = 0; i < 2; i++) {
      const r = el('ellipse', { cx: x, cy: y, rx: 6, ry: 3, fill: 'none', stroke: i ? col : '#fff', 'stroke-width': 4, opacity: 0.9 });
      q('#ripples').appendChild(r);
      tween(900 + i * 300, (t) => { r.setAttribute('rx', 6 + t * 70); r.setAttribute('ry', 3 + t * 26); r.setAttribute('opacity', 0.9 * (1 - t)); }, () => r.remove());
    }
    const sp = el('g', { transform: `translate(${x} ${y})` });
    q('#splash').appendChild(sp);
    const drops = Array.from({ length: 6 }, (_, i) => {
      const c = el('circle', { r: 5, fill: '#d9f4ff' });
      sp.appendChild(c);
      return { c, vx: Math.cos((i / 6) * Math.PI) * -120, vy: -rnd(120, 220) };
    });
    tween(500, (t) => drops.forEach((d) => { d.c.setAttribute('cx', d.vx * t); d.c.setAttribute('cy', d.vy * t + 500 * t * t); }), () => sp.remove());
  }

  function fed(d, f) {
    f.gone = true;
    f.g.remove();
    d.eat = 0.6;
    d.full = 3; // even verteren: deze eend zwemt 3 seconden rustig rond
    d.target = null;
    sfx.quack(d.kind === 'chick');
    const p = f.p;
    if (phase === 'play') {
      p.fed++;
      addHeart(p, d.x, d.y - 60);
    }
  }

  function addHeart(p, x, y) {
    const hg = el('g', {}, `<path d="M0 8 C-20 -6 -14 -22 0 -12 C14 -22 20 -6 0 8 Z" fill="${p.col}" stroke="#fff" stroke-width="3"/>`);
    q('#hearts').appendChild(hg);
    const i = p.fed - 1;
    const tx = p.x + ((i % 6) - 2.5) * 18, ty = p.y - 140 * sc - Math.floor(i / 6) * 18;
    sfx.heart();
    tween(900, (t) => {
      const e = ease(t);
      hg.setAttribute('transform', `translate(${x + (tx - x) * e} ${y + (ty - y) * e - Math.sin(t * Math.PI) * 120}) scale(${1.6 - 0.9 * e})`);
    }, () => {
      hg.remove();
      p.hearts.appendChild(el('path', { d: 'M0 6 C-14 -4 -10 -16 0 -9 C10 -16 14 -4 0 6 Z', fill: p.col, stroke: '#fff', 'stroke-width': 2, transform: `translate(${((i % 6) - 2.5) * 18} ${-Math.floor(i / 6) * 18}) scale(.75)` }));
    });
  }

  /* -------------------------------------------- klok: een zonnebloem die zijn blaadjes verliest */
  const clock = q('#clock');
  const PETALS = 12;
  clock.innerHTML = `<circle r="62" fill="#fff" opacity=".6"/>` + Array.from({ length: PETALS }, (_, i) => `<ellipse class="petal" cx="0" cy="-36" rx="11" ry="20" fill="#ffd23f" stroke="#e0a800" stroke-width="2" transform="rotate(${(i * 360) / PETALS})"/>`).join('') + `<circle r="24" fill="#7a4a24"/><circle cx="-8" cy="-4" r="3" fill="#2b1a0c"/><circle cx="8" cy="-4" r="3" fill="#2b1a0c"/><path d="M-8 6 q8 7 16 0" stroke="#2b1a0c" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  const petals = [...clock.querySelectorAll('.petal')];

  /* -------------------------------------------- toestand */
  let phase = 'intro'; // intro | play | finale | done
  let playT = 0;
  let emptyT = 0;
  const t0 = performance.now();
  let last = t0;
  let raf = 0;

  function finale() {
    phase = 'finale';
    ctx.refresh();
    ctx.stopMusic();
    drawWitse('joy');
    for (const p of Object.values(P)) p.aim.setAttribute('opacity', 0);
    // alle eendjes zwemmen naar de oever bij de spelers en kwaken mee
    ducks.forEach((d, i) => {
      if (d.kind === 'chick') return;
      d.target = { x: 330 + (i * 940) / 6, y: POND.y + POND.ry - 70, final: true };
    });
    for (const p of Object.values(P)) p.g.innerHTML = avatarG(p.c, 'joy');
    later(800, () => sfx.cheer());
    [1100, 1500, 1800, 2300].forEach((ms, i) => later(ms, () => sfx.quack(i % 2 === 1)));
    later(1300, () => sfx.fanfare());
    later(1500, () => {
      for (const d of ducks) addFloatHeart(d.x, d.y - 70);
    });
    later(4200, () => {
      phase = 'done';
      const scores = {};
      for (const p of Object.values(P)) scores[p.c] = Math.round(30 + 70 * Math.min(1, p.fed / SEEDS));
      ctx.finish(scores);
    });
  }
  function addFloatHeart(x, y) {
    const h = el('path', { d: 'M0 8 C-20 -6 -14 -22 0 -12 C14 -22 20 -6 0 8 Z', fill: '#ff4f9a', stroke: '#fff', 'stroke-width': 3 });
    q('#hearts').appendChild(h);
    const dx = rnd(-40, 40);
    tween(1800, (t) => { h.setAttribute('transform', `translate(${x + dx * t} ${y - 160 * t}) scale(${1 + t * 0.5})`); h.setAttribute('opacity', 1 - t); }, () => h.remove());
  }

  /* -------------------------------------------- hoofdlus */
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = (now - t0) / 1000;

    for (const c of clouds) { c.x += c.v * dt; if (c.x > W + 120) c.x = -120; c.g.setAttribute('transform', `translate(${c.x} ${c.y})`); }
    q('#sun').setAttribute('transform', `translate(140 80) rotate(${Math.sin(t) * 6})`);

    if (phase === 'play') {
      playT += dt;
      const left = Math.max(0, 1 - playT / GAME_S);
      const showN = Math.ceil(left * PETALS);
      petals.forEach((pe, i) => pe.setAttribute('opacity', i < showN ? 1 : 0.12));
      const allOut = Object.values(P).every((p) => p.left <= 0) && flying === 0 && foods.every((f) => f.gone);
      if (allOut) emptyT += dt; else emptyT = 0;
      if (playT >= GAME_S || emptyT > 1.2) finale();
    }

    // mikpunten zweven rustig over de vijver
    for (const p of Object.values(P)) {
      p.cool = Math.max(0, p.cool - dt);
      p.ax = POND.x + (POND.rx - 150) * Math.sin(t * p.w1 + p.ph1);
      p.ay = POND.y + (POND.ry - 80) * Math.sin(t * p.w2 + p.ph2);
      const pulse = 1 + Math.sin(t * 6) * 0.04 - p.cool * 0.15;
      if (p.left <= 0 && phase === 'play') p.aim.setAttribute('opacity', 0.25);
      p.aim.setAttribute('transform', `translate(${p.ax} ${p.ay}) scale(${pulse})`);
    }

    // graan drijft en zinkt na een tijdje (een visje happt het weg)
    for (const f of foods) {
      if (f.gone) continue;
      f.t += dt;
      f.g.setAttribute('transform', `translate(${f.x} ${f.y + Math.sin(t * 3 + f.x) * 2})`);
      if (f.t > FLOAT_S) {
        f.gone = true;
        sfx.bubble();
        const g = f.g;
        tween(500, (k) => g.setAttribute('opacity', 1 - k), () => g.remove());
      }
    }

    // eenden kiezen het dichtstbijzijnde graan dat nog vrij is
    const live = foods.filter((f) => !f.gone);
    for (const d of ducks) {
      if (d.target && d.target.food && d.target.food.gone) d.target = null;
      d.full = Math.max(0, d.full - dt);
      if (phase === 'play' && d.full <= 0 && (!d.target || !d.target.food)) {
        let best = null, bd = 1e9;
        for (const f of live) {
          if (f.taken && f.taken !== d && !f.taken.target) f.taken = null;
          if (f.taken && f.taken !== d) continue;
          const dd = Math.hypot(f.x - d.x, (f.y - d.y) * 1.6);
          if (dd < bd && dd < (d.kind === 'chick' ? 150 : 240)) { bd = dd; best = f; }
        }
        if (best) { best.taken = d; d.target = { x: best.x, y: best.y, food: best }; }
      }
    }
    for (const d of ducks) {
      let tx, ty, sp;
      if (d.target) { tx = d.target.x; ty = d.target.y; sp = d.target.final ? 160 : d.speed; }
      else if (d.mom && phase !== 'finale') {
        const m = d.mom;
        tx = m.x - m.dir * (60 + d.idx * 42); ty = m.y + 18 + Math.sin(t * 2 + d.idx) * 6; sp = 170;
      } else {
        d.wait -= dt;
        if (d.wait <= 0 || Math.hypot(d.wx - d.x, d.wy - d.y) < 10) {
          let nx, ny;
          do { nx = POND.x + rnd(-1, 1) * (POND.rx - 80); ny = POND.y + rnd(-1, 1) * (POND.ry - 50); } while (!inPond(nx, ny, 70));
          d.wx = nx; d.wy = ny; d.wait = rnd(3, 6);
        }
        tx = d.wx; ty = d.wy; sp = 55;
      }
      const dx = tx - d.x, dy = ty - d.y, dist = Math.hypot(dx, dy);
      if (dist > 2) {
        const v = Math.min(sp, dist * 3);
        d.x += (dx / dist) * v * dt;
        d.y += (dy / dist) * v * dt;
        if (Math.abs(dx) > 4) d.dir = dx > 0 ? 1 : -1;
      }
      if (d.target && d.target.food && dist < 26) fed(d, d.target.food);
      if (!inPond(d.x, d.y, 40)) { d.x += (POND.x - d.x) * 0.02; d.y += (POND.y - d.y) * 0.02; }
      d.eat = Math.max(0, d.eat - dt);
      const dip = d.eat > 0 ? Math.sin((0.6 - d.eat) * 16) * 10 : 0;
      const bob = Math.sin(t * 2.4 + d.bob) * 3;
      const persp = 0.8 + 0.35 * ((d.y - (POND.y - POND.ry)) / (2 * POND.ry));
      d.g.setAttribute('transform', `translate(${d.x} ${d.y + bob}) scale(${d.dir * persp} ${persp})`);
      d.inner.setAttribute('transform', `rotate(${dip})`);
    }
    // eenden die lager staan vooraan tekenen
    ducks.slice().sort((a, b) => a.y - b.y).forEach((d) => ducksG.appendChild(d.g));

    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i];
      const p = Math.min(1, (now - tw.t0) / tw.ms);
      tw.fn(p);
      if (p >= 1) { tweens.splice(i, 1); tw.done && tw.done(); }
    }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  ctx.startMusic('tuin');
  [600, 1000].forEach((ms, i) => later(ms, () => sfx.quack(i === 1)));
  later(1800, () => { phase = 'play'; ctx.refresh(); sfx.ding(); });

  return {
    view(char) {
      if (phase === 'play' && P[char] && P[char].left > 0) return { screen: 'button', icon: 'seed', left: P[char].left };
      return { screen: 'watch' };
    },
    input(char, msg) {
      if (msg.a !== 'tap') return;
      if (P[char]) throwFood(P[char]);
    },
    playerLeft() {},
    _debug: () => ({ P, phase, ducks, foods, end: () => { playT = GAME_S; } }),
    stop() {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
    },
  };
}
