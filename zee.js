// SPEL 6 - BOMPA: vissen aan zee
// Iedereen staat met een hengel op de steiger. Bompa zit in zijn bootje.
// Onder water zwemmen visjes heen en weer. Tik op de gsm = je haakje zakt recht
// naar beneden. Raakt het een visje (of een zeester, of een laars met een krabbetje),
// dan haal je het binnen. Iedereen heeft 12 wormpjes: goed wachten tot er een
// visje onder je zwemt loont.
// Score: 30 voor meedoen + tot 70 naar het aantal vangsten (10 vangsten = vol).
import { avatarG, CHAR } from './art.js';

const NS = 'http://www.w3.org/2000/svg';
const W = 1600, H = 900;
const SURF = 372; // waterlijn
const DECK = 330; // hoogte van de steiger
const BOTTOM = 850;
const GAME_S = 55;
const WORMS = 12;
const TARGET = 10;
const DOWN_V = 720; // haakje zakt (px/s)
const UP_V = 620; // haakje komt op (px/s)
const CATCH_X = 40, CATCH_Y = 34;

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];

/* ------------------------------------------------------------ tekeningen */
function fishSVG(kind) {
  if (kind === 'star') return `
    <polygon points="0,-34 9,-11 33,-10 14,5 21,29 0,15 -21,29 -14,5 -33,-10 -9,-11" fill="#ff8a5c" stroke="#d9572a" stroke-width="3" stroke-linejoin="round"/>
    ${[[0, -18], [12, -4], [-12, -4], [7, 12], [-7, 12]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="#ffd0b8"/>`).join('')}
    <circle cx="-5" cy="-3" r="3" fill="#222"/><circle cx="5" cy="-3" r="3" fill="#222"/>
    <path d="M-5 5 q5 4 10 0" stroke="#222" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  if (kind === 'boot') return `
    <path d="M-30 -36 h30 v40 h26 q12 0 12 14 v8 h-68 Z" fill="#6b4a2a" stroke="#3e2a16" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-34 -40 h38 v8 h-38 Z" fill="#8a6440" stroke="#3e2a16" stroke-width="3"/>
    <path d="M-30 18 h68" stroke="#3e2a16" stroke-width="5"/>
    <path d="M-12 -20 h10 M-12 -10 h10 M-12 0 h10" stroke="#c9a06a" stroke-width="3"/>
    <g class="crab" transform="translate(-14 -44)">
      <ellipse cx="0" cy="0" rx="16" ry="11" fill="#e8323c" stroke="#a51f26" stroke-width="2"/>
      <path d="M-14 -4 q-14 -12 -6 -22 M14 -4 q14 -12 6 -22" stroke="#e8323c" stroke-width="5" fill="none" stroke-linecap="round"/>
      <circle cx="-20" cy="-26" r="6" fill="#e8323c"/><circle cx="20" cy="-26" r="6" fill="#e8323c"/>
      <path d="M-6 -10 v-8 M6 -10 v-8" stroke="#a51f26" stroke-width="2"/>
      <circle cx="-6" cy="-19" r="4" fill="#fff"/><circle cx="6" cy="-19" r="4" fill="#fff"/><circle cx="-6" cy="-19" r="2" fill="#222"/><circle cx="6" cy="-19" r="2" fill="#222"/>
      <path d="M-5 3 q5 4 10 0" stroke="#7a1015" stroke-width="2" fill="none"/>
    </g>`;
  if (kind === 'puffer') return `
    <circle r="30" fill="#ffd23f" stroke="#d9a400" stroke-width="3"/>
    ${Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return `<path d="M${Math.cos(a) * 28} ${Math.sin(a) * 28} L${Math.cos(a) * 38} ${Math.sin(a) * 38}" stroke="#d9a400" stroke-width="3" stroke-linecap="round"/>`; }).join('')}
    <path d="M-28 0 l-16 -12 v24 Z" fill="#ffb21a" stroke="#d9a400" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="4" cy="10" rx="18" ry="12" fill="#fff3c2"/>
    <circle cx="12" cy="-8" r="8" fill="#fff"/><circle cx="14" cy="-8" r="4.5" fill="#222"/>
    <ellipse cx="28" cy="6" rx="4" ry="5" fill="#d9572a"/>
    <circle cx="4" cy="4" r="5" fill="#ff9aa8" opacity=".5"/>`;
  const C = {
    orange: ['#ff8c1a', '#d96a00', '#fff'],
    blue: ['#3fa2ff', '#1f6fc4', '#bfe2ff'],
    pink: ['#ff6fae', '#d93f85', '#ffd1e6'],
    green: ['#4cc35b', '#2e8a3a', '#d6f5d0'],
  }[kind];
  return `
    <path d="M-36 0 L-58 -20 Q-52 0 -58 20 Z" fill="${C[0]}" stroke="${C[1]}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-6 -24 Q6 -40 20 -22 Z" fill="${C[0]}" stroke="${C[1]}" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="0" cy="0" rx="42" ry="25" fill="${C[0]}" stroke="${C[1]}" stroke-width="3"/>
    ${kind === 'orange' ? `<path d="M-8 -24 q-8 24 0 48 M-24 -18 q-6 18 0 36" stroke="#fff" stroke-width="7" fill="none"/>` : `<path d="M-20 -8 q6 -6 12 0 M-20 6 q6 -6 12 0 M-4 -2 q6 -6 12 0" stroke="${C[2]}" stroke-width="3" fill="none"/>`}
    <ellipse cx="6" cy="10" rx="22" ry="10" fill="${C[2]}" opacity=".55"/>
    <circle cx="22" cy="-6" r="9" fill="#fff"/><circle cx="24" cy="-6" r="5" fill="#222"/><circle cx="25.5" cy="-8" r="1.8" fill="#fff"/>
    <path d="M32 8 q5 3 8 -1" stroke="${C[1]}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="16" cy="8" r="5" fill="#ff9aa8" opacity=".45"/>`;
}

function boatSVG() {
  return `
    <path d="M-120 0 Q-110 50 -70 56 H80 Q120 50 130 0 Z" fill="#e8323c" stroke="#a51f26" stroke-width="4" stroke-linejoin="round"/>
    <path d="M-118 10 H128" stroke="#fff" stroke-width="8"/>
    <g transform="translate(-20 34)" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".85"><circle cx="0" cy="-12" r="4"/><path d="M0 -8 v18 M-8 -2 h16 M-10 4 q10 12 20 0"/></g>
    <path d="M-120 0 H130" stroke="#a51f26" stroke-width="6" stroke-linecap="round"/>`;
}

function whaleSVG() {
  return `
    <path d="M-170 10 Q-180 -90 -40 -100 Q120 -104 150 -20 Q170 30 120 40 L-150 40 Q-176 34 -170 10 Z" fill="#4a86d6" stroke="#2c5fa8" stroke-width="5"/>
    <path d="M150 -20 Q200 -70 230 -60 Q206 -30 220 0 Q190 -10 150 -10 Z" fill="#4a86d6" stroke="#2c5fa8" stroke-width="5" stroke-linejoin="round"/>
    <path d="M-160 14 Q-40 50 120 22 L120 40 L-150 40 Z" fill="#cfe4ff"/>
    ${[0, 1, 2, 3, 4].map((i) => `<path d="M${-130 + i * 30} ${24 + (i % 2) * 2} h20" stroke="#9cc0ec" stroke-width="3"/>`).join('')}
    <circle cx="-100" cy="-40" r="12" fill="#fff"/><circle cx="-98" cy="-40" r="7" fill="#222"/><circle cx="-95" cy="-44" r="2.5" fill="#fff"/>
    <path d="M-150 -6 Q-120 18 -84 -2" stroke="#2c5fa8" stroke-width="5" fill="none" stroke-linecap="round"/>
    <circle cx="-76" cy="-14" r="10" fill="#ff9aa8" opacity=".5"/>
    <ellipse cx="-30" cy="-98" rx="8" ry="4" fill="#2c5fa8"/>`;
}

const gull = () => `<path d="M-30 0 Q-15 -16 0 0 Q15 -16 30 0" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M-30 0 Q-15 -16 0 0 Q15 -16 30 0" stroke="#555" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M0 0 l4 4" stroke="#ffb21a" stroke-width="3"/>`;

function scene() {
  return `
  <svg viewBox="0 0 ${W} ${H}" xmlns="${NS}" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="zsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ec6ff"/><stop offset="1" stop-color="#d4f0ff"/></linearGradient>
      <linearGradient id="zsea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2fb3e0"/><stop offset=".5" stop-color="#1a86c4"/><stop offset="1" stop-color="#0f5f9a"/></linearGradient>
      <linearGradient id="zdusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9a6b"/><stop offset="1" stop-color="#ffd59a"/></linearGradient>
      <clipPath id="seaclip"><rect x="0" y="${SURF}" width="${W}" height="${H - SURF}"/></clipPath>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#zsky)"/>
    <rect id="dusk" width="${W}" height="${SURF}" fill="url(#zdusk)" opacity="0"/>
    <g id="sun" transform="translate(300 90)"><circle r="62" fill="#ffe14d"/><circle r="80" fill="#ffe14d" opacity=".25"/>
      <circle cx="-18" cy="-6" r="6" fill="#a77b00"/><circle cx="18" cy="-6" r="6" fill="#a77b00"/><path d="M-20 14 q20 18 40 0" stroke="#a77b00" stroke-width="6" fill="none" stroke-linecap="round"/></g>
    <g id="zclouds">${[[200, 160, 0.6], [760, 90, 0.8], [1240, 170, 0.55]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse rx="110" ry="36" fill="#fff"/><circle cx="-46" cy="-22" r="40" fill="#fff"/><circle cx="20" cy="-40" r="52" fill="#fff"/><circle cx="70" cy="-16" r="34" fill="#fff"/></g>`).join('')}</g>
    <!-- vuurtoren in de verte -->
    <g transform="translate(1530 ${SURF}) scale(.8)"><path d="M-30 0 L-20 -170 H20 L30 0 Z" fill="#fff" stroke="#c9c9c9" stroke-width="3"/>
      <path d="M-27 -40 H27 L25 -70 H-25 Z M-23 -110 H23 L21 -140 H-21 Z" fill="#e8323c"/>
      <rect x="-24" y="-200" width="48" height="32" fill="#ffe680" stroke="#555" stroke-width="3"/><path d="M-30 -200 L0 -230 L30 -200 Z" fill="#e8323c"/></g>
    <path d="M0 ${SURF - 4} Q200 ${SURF - 30} 420 ${SURF - 6} L0 ${SURF} Z" fill="#7fb36a"/>
    <g id="gulls"></g>
    <rect x="0" y="${SURF}" width="${W}" height="${H - SURF}" fill="url(#zsea)"/>
    <g clip-path="url(#seaclip)">
      <g id="rays">${[200, 520, 900, 1250].map((x) => `<path d="M${x} ${SURF} L${x - 60} ${H} L${x + 40} ${H} Z" fill="#fff" opacity=".07"/>`).join('')}</g>
      <path d="M0 ${H} V${BOTTOM + 10} Q200 ${BOTTOM - 20} 420 ${BOTTOM + 6} T860 ${BOTTOM} T1300 ${BOTTOM + 4} T1600 ${BOTTOM - 6} V${H} Z" fill="#f2d79b"/>
      ${[[120, 0], [360, 1], [700, 0], [1080, 1], [1380, 0]].map(([x, k]) => `<g transform="translate(${x} ${BOTTOM + 6})">${k ? `<path d="M0 0 Q-10 -50 4 -90 M10 0 Q24 -40 16 -70 M-8 0 Q-26 -30 -20 -60" stroke="#3aa655" stroke-width="8" fill="none" stroke-linecap="round" class="weed"/>` : `<path d="M-20 0 Q-26 -30 -10 -34 Q0 -60 14 -34 Q30 -30 22 0 Z" fill="#ff8fb0" stroke="#d9527e" stroke-width="3"/><circle cx="0" cy="-28" r="5" fill="#ffd1e0"/>`}</g>`).join('')}
      <g transform="translate(560 ${BOTTOM + 4})"><path d="M-22 0 a22 18 0 0 1 44 0 Z" fill="#ffd1e6" stroke="#d98fb3" stroke-width="3"/>${[-12, -4, 4, 12].map((x) => `<path d="M0 0 L${x} -16" stroke="#d98fb3" stroke-width="2"/>`).join('')}</g>
      <g id="bubbles"></g>
      <g id="fish"></g>
      <g id="lines"></g>
      <g id="whaleg"></g>
    </g>
    <g id="waves">${Array.from({ length: 18 }, (_, i) => `<path d="M${i * 100 - 50} ${SURF} q25 -14 50 0 q25 14 50 0" stroke="#bfeaff" stroke-width="5" fill="none"/>`).join('')}</g>
    <!-- steiger -->
    <g id="pier">
      ${Array.from({ length: 9 }, (_, i) => `<rect x="${330 + i * 152}" y="${DECK}" width="18" height="${SURF + 40 - DECK}" fill="#7a4a24"/>`).join('')}
      <rect x="300" y="${DECK - 6}" width="${W - 300}" height="22" rx="4" fill="#b07a45" stroke="#7a4a24" stroke-width="3"/>
      ${Array.from({ length: 26 }, (_, i) => `<path d="M${306 + i * 50} ${DECK - 6} v22" stroke="#7a4a24" stroke-width="2"/>`).join('')}
    </g>
    <g id="bompa"></g>
    <g id="players"></g>
    <g id="caught"></g>
    <g id="fx"></g>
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

  /* -------------------------------------------- Bompa in zijn bootje */
  const bompa = q('#bompa');
  const boat = { x: 160, y: SURF + 6 };
  function drawBompa(mood) {
    bompa.innerHTML = `<g class="b-in"><g transform="translate(-75 -170) scale(1.5)">${avatarG('bompa', mood)}</g>
      <path d="M40 -120 L120 -230" stroke="#6b3e18" stroke-width="6" stroke-linecap="round"/>
      <path d="M120 -230 Q170 -150 150 ${SURF - boat.y + 140}" stroke="#555" stroke-width="2" fill="none"/>
      <g transform="translate(150 ${SURF - boat.y + 16})"><circle r="9" fill="#e8323c" stroke="#fff" stroke-width="3"/></g></g>
      <g transform="translate(0 0)">${boatSVG()}</g>`;
  }
  drawBompa('happy');

  /* -------------------------------------------- spelers op de steiger */
  const chars = [...ctx.players];
  const n = chars.length;
  const sc = n > 8 ? 0.72 : n > 5 ? 0.85 : 1;
  const x0 = 450, x1 = 1350;
  const P = {};
  chars.forEach((c, i) => {
    const x = n === 1 ? (x0 + x1) / 2 : x0 + ((x1 - x0) * i) / (n - 1);
    const g = el('g', {}, avatarG(c, 'happy'));
    q('#players').appendChild(g);
    const col = CHAR[c].color;
    const rod = el('path', { d: '', stroke: '#6b3e18', 'stroke-width': 6, 'stroke-linecap': 'round', fill: 'none' });
    q('#players').appendChild(rod);
    const line = el('path', { d: '', stroke: '#fff', 'stroke-width': 2.5, fill: 'none', opacity: 0.9 });
    q('#lines').appendChild(line);
    const lineTop = el('path', { d: '', stroke: '#fff', 'stroke-width': 2.5, fill: 'none', opacity: 0.9 });
    q('#players').appendChild(lineTop);
    const hook = el('g', {}, `
      <path d="M0 -4 v18 a9 9 0 0 1 -18 0" stroke="#9aa0a8" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M-18 14 l-5 -6" stroke="#9aa0a8" stroke-width="4" stroke-linecap="round"/>
      <path class="worm" d="M-16 18 q-6 8 0 14 q6 6 0 12" stroke="#ff7aa8" stroke-width="6" fill="none" stroke-linecap="round"/>`);
    q('#lines').appendChild(hook);
    const bob = el('g', {}, `<circle r="11" fill="${col}" stroke="#fff" stroke-width="3"/><path d="M-11 0 a11 11 0 0 0 22 0 Z" fill="#fff"/>`);
    q('#players').appendChild(bob);
    const stack = el('g', {});
    q('#caught').appendChild(stack);
    P[c] = {
      c, x, g, rod, line, lineTop, hook, bob, stack, col,
      tipX: x + 60 * sc, hy: SURF + 30, state: 'idle', // idle | down | up
      left: WORMS, got: 0, carry: null, hop: 0,
    };
  });

  /* -------------------------------------------- vissen */
  const fish = [];
  const fishG = q('#fish');
  const KINDS = ['orange', 'orange', 'blue', 'blue', 'pink', 'green', 'puffer'];
  const targetCount = Math.min(11, 5 + Math.ceil(n * 0.5));
  let bootsLeft = Math.max(1, Math.round(n / 3));
  function spawnFish(initial = false) {
    let kind = pick(KINDS);
    if (!initial && bootsLeft > 0 && Math.random() < 0.08) { kind = 'boot'; bootsLeft--; }
    if (Math.random() < 0.12) kind = 'star';
    const dir = Math.random() < 0.5 ? 1 : -1;
    const slow = kind === 'star' || kind === 'boot';
    const f = {
      kind, dir,
      x: initial ? rnd(100, 1500) : dir > 0 ? -80 : W + 80,
      y: slow ? BOTTOM - 26 : rnd(SURF + 110, BOTTOM - 80),
      v: slow ? rnd(25, 45) : rnd(70, 150) * (kind === 'puffer' ? 0.7 : 1),
      ph: rnd(0, 6), s: slow ? 1 : rnd(0.85, 1.1), caught: false,
    };
    if (slow) f.y = BOTTOM - (kind === 'boot' ? 20 : 30);
    f.g = el('g', {});
    f.inner = el('g', {}, fishSVG(kind));
    f.g.appendChild(f.inner);
    fishG.appendChild(f.g);
    fish.push(f);
  }
  for (let i = 0; i < targetCount; i++) spawnFish(true);

  /* -------------------------------------------- vangen */
  function cast(p) {
    if (phase !== 'play' || p.state !== 'idle' || p.left <= 0) return;
    p.left--;
    p.state = 'down';
    p.hy = SURF + 10;
    sfx.toss();
    later(200, () => sfx.plop());
    p.hop = 0.3;
    ctx.refresh();
  }
  function landCatch(p) {
    const f = p.carry;
    p.carry = null;
    if (!f) return;
    // visje vliegt in de emmer boven het hoofd van de speler
    const sx = p.x + 60 * sc, sy = SURF - 10;
    const k = p.got - 1;
    const tx = p.x + ((k % 3) - 1) * 34 * sc, ty = DECK - 140 * sc - 30 - Math.floor(k / 3) * 30;
    f.g.remove();
    const flyer = el('g', {}, fishSVG(f.kind));
    q('#fx').appendChild(flyer);
    tween(650, (t) => {
      const x = sx + (tx - sx) * t;
      const y = sy + (ty - sy) * t - Math.sin(t * Math.PI) * 160;
      flyer.setAttribute('transform', `translate(${x} ${y}) rotate(${t * 360}) scale(${(1 - t * 0.6) * f.s})`);
    }, () => {
      flyer.remove();
      p.stack.appendChild(el('g', { transform: `translate(${tx} ${ty}) scale(.38)` }, fishSVG(f.kind)));
      sfx.ding();
    });
    if (f.kind === 'boot') { sfx.boing(); later(300, () => sfx.laugh()); } else sfx.splash();
    p.g.innerHTML = avatarG(p.c, 'joy');
    later(900, () => { if (phase === 'play') p.g.innerHTML = avatarG(p.c, 'happy'); });
    p.hop = 1;
    splashAt(sx, SURF);
  }
  function splashAt(x, y) {
    for (let i = 0; i < 10; i++) {
      const d = el('circle', { r: rnd(4, 9), fill: '#bfeaff' });
      q('#fx').appendChild(d);
      const a = rnd(-Math.PI * 0.9, -Math.PI * 0.1), v = rnd(120, 300);
      tween(700, (t) => {
        d.setAttribute('cx', x + Math.cos(a) * v * t);
        d.setAttribute('cy', y + Math.sin(a) * v * t + 500 * t * t);
        d.setAttribute('opacity', 1 - t);
      }, () => d.remove());
    }
  }

  /* -------------------------------------------- toestand */
  let phase = 'intro'; // intro | play | finale | done
  let playT = 0;
  let idleAll = 0;
  const t0 = performance.now();
  let last = t0;
  let raf = 0;
  const sun = q('#sun'), dusk = q('#dusk');
  const gullsG = q('#gulls');
  const gulls = [0, 1].map((i) => { const g = el('g', {}, gull()); gullsG.appendChild(g); return { g, x: rnd(200, 1400), y: 120 + i * 70, v: rnd(40, 70) * (i ? -1 : 1) }; });

  function finale() {
    phase = 'finale';
    ctx.refresh();
    ctx.stopMusic();
    drawBompa('joy');
    for (const p of Object.values(P)) p.g.innerHTML = avatarG(p.c, 'joy');
    sfx.cheer();
    later(600, () => sfx.fanfare());
    // een vriendelijke walvis komt dag zeggen en spuit een fontein
    const wg = q('#whaleg');
    const whale = el('g', {}, whaleSVG());
    wg.appendChild(whale);
    tween(2200, (t) => whale.setAttribute('transform', `translate(${1900 - t * 1000} ${SURF + 150 - Math.sin(t * Math.PI) * 30}) scale(1.1)`));
    later(2100, () => {
      sfx.spout();
      for (let i = 0; i < 30; i++) {
        const d = el('circle', { r: rnd(6, 12), fill: '#d6f3ff' });
        q('#fx').appendChild(d);
        const a = rnd(-Math.PI * 0.75, -Math.PI * 0.25), v = rnd(250, 520);
        tween(1400, (t) => {
          d.setAttribute('cx', 950 + Math.cos(a) * v * t);
          d.setAttribute('cy', SURF + 40 + Math.sin(a) * v * t + 420 * t * t);
          d.setAttribute('opacity', 1 - t * 0.8);
        }, () => d.remove());
      }
      const rb = el('g', { opacity: 0 }, ['#ff4f4f', '#ff9a1a', '#ffd23f', '#4cc35b', '#3fa2ff', '#9b5de5'].map((c, i) => `<path d="M${600 + i * 12} ${SURF} A${350 - i * 12} ${280 - i * 12} 0 0 1 ${1300 - i * 12} ${SURF}" stroke="${c}" stroke-width="12" fill="none"/>`).join(''));
      q('#zclouds').after(rb);
      tween(900, (t) => rb.setAttribute('opacity', t * 0.75));
      sfx.twinkle();
    });
    later(5600, () => {
      phase = 'done';
      const scores = {};
      for (const p of Object.values(P)) scores[p.c] = Math.round(30 + 70 * Math.min(1, p.got / TARGET));
      ctx.finish(scores);
    });
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = (now - t0) / 1000;

    if (phase === 'play') {
      playT += dt;
      const allDone = Object.values(P).every((p) => p.left <= 0 && p.state === 'idle');
      idleAll = allDone ? idleAll + dt : 0;
      if (playT >= GAME_S || idleAll > 1.2) finale();
    }
    // zon zakt langzaam: dat is de klok
    const k = Math.min(1, playT / GAME_S);
    sun.setAttribute('transform', `translate(${300 + k * 900} ${90 + Math.sin(k * Math.PI * 0.5) * 210})`);
    dusk.setAttribute('opacity', k * 0.7);

    // Bompa dobbert
    bompa.setAttribute('transform', `translate(${boat.x} ${boat.y + Math.sin(t * 1.6) * 6}) rotate(${Math.sin(t * 1.2) * 2.5})`);
    // golfjes
    q('#waves').setAttribute('transform', `translate(${Math.sin(t * 0.8) * 30} ${Math.sin(t * 1.3) * 3})`);
    svg.querySelectorAll('.weed').forEach((w, i) => w.setAttribute('transform', `rotate(${Math.sin(t * 1.4 + i) * 6})`));
    // meeuwen
    for (const gl of gulls) {
      gl.x += gl.v * dt;
      if (gl.x > W + 60) gl.x = -60;
      if (gl.x < -60) gl.x = W + 60;
      gl.g.setAttribute('transform', `translate(${gl.x} ${gl.y + Math.sin(t * 2 + gl.v) * 10}) scale(${1 + Math.sin(t * 7 + gl.v) * 0.12} 1)`);
    }

    // vissen zwemmen
    for (let i = fish.length - 1; i >= 0; i--) {
      const f = fish[i];
      if (f.caught) continue;
      f.x += f.dir * f.v * dt;
      const wob = f.kind === 'star' || f.kind === 'boot' ? 0 : Math.sin(t * 2 + f.ph) * 10;
      f.g.setAttribute('transform', `translate(${f.x} ${f.y + wob}) scale(${f.dir * f.s} ${f.s})`);
      if (f.kind === 'boot') f.inner.querySelector('.crab').setAttribute('transform', `translate(-14 ${-44 + Math.abs(Math.sin(t * 4)) * -4})`);
      if ((f.dir > 0 && f.x > W + 100) || (f.dir < 0 && f.x < -100)) { f.g.remove(); fish.splice(i, 1); }
    }
    while (fish.filter((f) => !f.caught).length < targetCount && phase !== 'finale' && phase !== 'done') spawnFish(false);

    // hengels
    for (const p of Object.values(P)) {
      p.hop = Math.max(0, p.hop - dt * 2.5);
      const jump = Math.sin(p.hop * Math.PI) * 18;
      p.g.setAttribute('transform', `translate(${p.x - 50 * sc} ${DECK - 120 * sc - jump}) scale(${sc})`);
      const handX = p.x + 30 * sc, handY = DECK - 50 * sc - jump;
      p.tipX = p.x + 95 * sc;
      const tipY = DECK - 150 * sc - jump;
      p.rod.setAttribute('d', `M${handX} ${handY} Q${handX + 30 * sc} ${tipY + 30} ${p.tipX} ${tipY}`);

      if (p.state === 'down') {
        p.hy += DOWN_V * dt;
        // raakt het haakje iets?
        for (const f of fish) {
          if (f.caught) continue;
          if (Math.abs(f.x - p.tipX) < CATCH_X * f.s && Math.abs(f.y - p.hy) < CATCH_Y) {
            f.caught = true;
            p.carry = f;
            p.got++;
            p.state = 'up';
            sfx.reel();
            break;
          }
        }
        if (p.state === 'down' && p.hy >= BOTTOM - 10) { p.state = 'up'; sfx.bubble(); }
      } else if (p.state === 'up') {
        p.hy -= UP_V * dt * (p.carry ? 0.85 : 1);
        if (p.hy <= SURF + 30) {
          p.hy = SURF + 30;
          p.state = 'idle';
          if (p.carry) landCatch(p);
          if (phase === 'play') ctx.refresh();
        }
      }
      const hy = p.hy;
      if (p.carry) {
        const f = p.carry;
        f.g.setAttribute('transform', `translate(${p.tipX - 10} ${hy + 48}) rotate(${-80 + Math.sin(t * 18) * 14}) scale(${f.s})`);
      }
      const bobY = p.state === 'idle' ? SURF + Math.sin(t * 2 + p.x) * 4 : SURF + 2;
      p.bob.setAttribute('transform', `translate(${p.tipX} ${bobY})`);
      p.lineTop.setAttribute('d', `M${p.tipX} ${tipY} L${p.tipX} ${bobY}`);
      p.line.setAttribute('d', `M${p.tipX} ${bobY} L${p.tipX} ${hy}`);
      p.hook.setAttribute('transform', `translate(${p.tipX} ${hy})`);
      p.hook.setAttribute('opacity', p.left > 0 || p.state !== 'idle' ? 1 : 0.35);
      const worm = p.hook.querySelector('.worm');
      worm.setAttribute('opacity', p.left > 0 || p.state !== 'idle' ? 1 : 0);
      worm.setAttribute('transform', `rotate(${Math.sin(t * 6 + p.x) * 12} -16 18)`);
    }

    // belletjes
    if (Math.random() < dt * 3) {
      const b = el('circle', { cx: rnd(50, 1550), cy: BOTTOM, r: rnd(3, 7), fill: 'none', stroke: '#d6f3ff', 'stroke-width': 2 });
      q('#bubbles').appendChild(b);
      const bx = +b.getAttribute('cx');
      tween(rnd(2500, 4000), (tt) => { b.setAttribute('cy', BOTTOM - tt * (BOTTOM - SURF)); b.setAttribute('cx', bx + Math.sin(tt * 12) * 8); }, () => b.remove());
    }

    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i];
      const pr = Math.min(1, (now - tw.t0) / tw.ms);
      tw.fn(pr);
      if (pr >= 1) { tweens.splice(i, 1); tw.done && tw.done(); }
    }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  ctx.startMusic('zee');
  later(400, () => sfx.gull());
  later(1800, () => { phase = 'play'; ctx.refresh(); sfx.ding(); });

  return {
    view(char) {
      const p = P[char];
      if (phase === 'play' && p && p.left > 0) return { screen: 'button', icon: 'hengel', left: p.left };
      return { screen: 'watch' };
    },
    input(char, msg) {
      if (msg.a !== 'tap') return;
      if (P[char]) cast(P[char]);
    },
    playerLeft() {},
    _debug: () => ({ P, phase, fish, end: () => { playT = GAME_S; } }),
    stop() {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
    },
  };
}
