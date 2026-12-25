// SPEL 1 - OMA EN OPA: Mexicaanse piñata (ezel)
// Om beurten slaan. Per beurt 6 slagen (of tot de tijd op is).
// Slaan = tikken op de grote knop. De ezel heeft een geheim aantal "levens":
// wie de laatste klap geeft, breekt hem open.
// Score: 30 voor meedoen + tot 30 voor raken + 40 voor de laatste klap.
import { avatarG, CHAR } from './art.js';
import { los, veld, haalOp } from './beeld.js';

haalOp(['pinata'], ['ezel-lijf', 'ezel-kop', 'ezel-poot', 'ezel-staart', 'cactus']);

const SWINGS = 6;
const TURN_MS = 10000;
const RAAP_MS = 5000; // zo lang mag iedereen snoep rapen
const HIT_CHANCE = 0.7; // een zachte klap raakt iets minder, een harde iets meer
const GROUND = 850;
const PIV = { x: 960, y: -20 }; // ophangpunt touw
const ROPE = 390;
const HAND = { x: 715, y: 770 }; // draaipunt van de stok
const STICK = 440;
const ACTIVE = { x: 520, y: 560, s: 2.4 };

const NS = 'http://www.w3.org/2000/svg';
const COLORS = ['#ff4f9a', '#ffd23f', '#3fd2c7', '#ff8c42', '#9b5de5', '#4cc35b'];
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${Math.round(((n >> 16) & 255) * f)},${Math.round(((n >> 8) & 255) * f)},${Math.round((n & 255) * f)})`;
};

function donkeySVG() {
  const legs = [-88, -45, 52, 98].map((x, i) => `<g class="part" data-part="leg${i}"><g transform="translate(${x} 0)">${los('ezel-poot')}</g></g>`);
  const body = (side) => `
    <g class="part" data-part="body${side}" clip-path="url(#clip-${side})">
      ${los('ezel-lijf')}
      <g class="cracks">
        <path d="M-60 10 l14 24 l-12 14 l18 22" />
        <path d="M30 128 l-10 -20 l16 -14 l-8 -24" />
        <path d="M100 30 l-20 10 l6 18 l-16 12" />
        <path d="M-110 70 l22 -4 l8 18 l20 -6" />
        <path d="M0 0 l-6 30 l14 16 l-10 30 l12 24" />
      </g>
    </g>`;
  const tail = `<g class="part" data-part="tail">${los('ezel-staart')}</g>`;
  const head = `<g class="part" data-part="head">${los('ezel-kop')}</g>`;
  return `<g class="donkey">${tail}${legs.join('')}${body('l')}${body('r')}${head}</g>`;
}

function candySVG() {
  const c = pick(COLORS);
  const kind = Math.floor(Math.random() * 4);
  if (kind === 0) return `<path d="M-12 0 L-22 -9 L-22 9 Z M12 0 L22 -9 L22 9 Z" fill="${c}"/><ellipse rx="14" ry="10" fill="${c}" stroke="${shade(c, 0.7)}" stroke-width="2"/><path d="M-6 -4 q6 -4 12 0" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/>`;
  if (kind === 1) return `<rect x="-2" y="0" width="4" height="30" fill="#fff" stroke="#ccc"/><circle r="14" fill="${c}" stroke="${shade(c, 0.7)}" stroke-width="2"/><path d="M0 0 m-8 0 a8 8 0 1 1 8 8 a5 5 0 1 1 -5 -5" stroke="#fff" stroke-width="3" fill="none"/>`;
  if (kind === 2) return `<polygon points="0,-15 4,-5 15,-5 6,2 9,13 0,6 -9,13 -6,2 -15,-5 -4,-5" fill="#ffd23f" stroke="#e0a800" stroke-width="2"/>`;
  return `<circle r="11" fill="${c}" stroke="${shade(c, 0.7)}" stroke-width="2"/><circle cx="-4" cy="-4" r="3" fill="#fff" opacity=".7"/>`;
}

function scene() {
  const cactus = (cx, s) => `
    <g class="cactus" data-x="${cx}" transform="translate(${cx} 800)">
      <ellipse cx="14" cy="4" rx="${70 * s}" ry="${13 * s}" fill="#5a2a10" opacity=".28"/>
      <g class="squash">${los('cactus', s)}</g>
    </g>`;

  return `
  <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="${NS}" class="pinata-scene">
    <defs>
      <clipPath id="clip-l"><rect x="-200" y="-20" width="200" height="200"/></clipPath>
      <clipPath id="clip-r"><rect x="0" y="-20" width="200" height="200"/></clipPath>
    </defs>
    ${veld('pinata')}
    <g id="cacti">${cactus(105, 1)}${cactus(1510, 0.86)}</g>
    <g id="bunting"></g>
    <g id="pin"><line id="rope" x1="0" y1="0" x2="0" y2="${ROPE}" stroke="#8b5a2b" stroke-width="7"/><g id="donkey" transform="translate(0 ${ROPE})">${donkeySVG()}</g></g>
    <g id="waiting"></g>
    <g id="active"></g>
    <g id="stick"></g>
    <g id="hud"></g>
    <g id="candies"></g>
    <g id="fx"></g>
    <g id="confetti"></g>
  </svg>`;
}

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

  /* ---------------------------------------------------- slingers */
  const flags = [];
  const strings = [
    { x0: -20, y0: 40, x1: 1620, y1: 70, sag: 80 },
    { x0: -20, y0: 150, x1: 1620, y1: 120, sag: 70 },
  ];
  const bunting = q('#bunting');
  strings.forEach((s, si) => {
    const mx = (s.x0 + s.x1) / 2, my = (s.y0 + s.y1) / 2 + s.sag * 2;
    bunting.appendChild(el('path', { d: `M${s.x0} ${s.y0} Q${mx} ${my} ${s.x1} ${s.y1}`, stroke: '#555', 'stroke-width': 3, fill: 'none' }));
    const N = 22;
    for (let i = 1; i < N; i++) {
      const t = i / N;
      const x = (1 - t) ** 2 * s.x0 + 2 * (1 - t) * t * mx + t * t * s.x1;
      const y = (1 - t) ** 2 * s.y0 + 2 * (1 - t) * t * my + t * t * s.y1;
      const c = COLORS[(i + si * 3) % COLORS.length];
      const g = el('g', {}, `
        <path d="M-28 0 H28 V62 L21 54 L14 62 L7 54 L0 62 L-7 54 L-14 62 L-21 54 L-28 62 Z" fill="${c}"/>
        <circle cx="0" cy="22" r="9" fill="#fff" opacity=".45"/>
        <path d="M-14 40 l6 -6 l6 6 l-6 6 Z M8 40 l6 -6 l6 6 l-6 6 Z" fill="#fff" opacity=".45"/>`);
      bunting.appendChild(g);
      flags.push({ g, x, y, a: 0, v: 0, ph: Math.random() * 6 });
    }
  });

  /* ---------------------------------------------------- confetti in de lucht */
  const confetti = [];
  const confG = q('#confetti');
  const addConfetti = (n, burst = null) => {
    for (let i = 0; i < n; i++) {
      const r = el('rect', { width: 12, height: 18, rx: 3, fill: pick(COLORS) });
      confG.appendChild(r);
      confetti.push(burst
        ? { r, x: burst.x, y: burst.y, vx: rnd(-700, 700), vy: rnd(-1100, -300), rot: rnd(0, 360), vr: rnd(-600, 600), life: 4 }
        : { r, x: rnd(0, 1600), y: rnd(-900, 0), vx: rnd(-20, 20), vy: rnd(40, 90), rot: rnd(0, 360), vr: rnd(-120, 120), life: Infinity, ambient: true });
    }
  };
  addConfetti(26);

  /* ---------------------------------------------------- spelers */
  const order = [...ctx.players].sort(() => Math.random() - 0.5);
  const hits = Object.fromEntries(order.map((c) => [c, 0]));
  const H = Math.max(5, Math.round(order.length * SWINGS * HIT_CHANCE * rnd(1.2, 2.3)));
  let dmg = 0;
  let turn = -1;
  let rounds = 0;
  let active = null;
  let phase = 'intro'; // intro | between | turn | break | done
  let swingsLeft = 0;
  let deadline = 0;
  let swinging = false;
  let endTimer = null;
  let breaker = null;
  let uitslag = null; // { n, raak }: de gsm toont meteen of de laatste klap raak was
  let rapen = false; // de ezel is open, iedereen mag tikken
  const laatsteRaap = {};
  const pos = {}; // char -> {x,y,s} voor snoep-doelen
  const timers = [];
  const later = (ms, fn) => { const t = setTimeout(fn, ms); timers.push(t); return t; };

  function drawWaiting() {
    const others = order.filter((c) => c !== active);
    const W = 470, n = others.length;
    const step = n > 1 ? Math.min(118, W / (n - 1 || 1)) : 0;
    const s = n > 5 ? 0.85 : 1;
    const wg = q('#waiting');
    wg.innerHTML = '';
    others.forEach((c, i) => {
      const x = 1110 + i * step, y = 880 - 120 * s;
      pos[c] = { x: x + 50 * s, y: y + 50 * s };
      const off = !ctx.isOnline(c);
      wg.appendChild(el('g', { transform: `translate(${x} ${y}) scale(${s})`, opacity: off ? 0.35 : 1, class: 'waiter', 'data-c': c },
        `<ellipse cx="50" cy="122" rx="38" ry="8" fill="#000" opacity=".15"/>${avatarG(c, phase === 'break' || phase === 'done' ? 'joy' : 'happy')}`));
    });
  }

  function drawActive(mood = 'happy') {
    const g = q('#active');
    if (!active) { g.innerHTML = ''; q('#stick').innerHTML = ''; return; }
    g.innerHTML = `<g class="activeAv"><ellipse cx="${ACTIVE.x + 120}" cy="${ACTIVE.y + 292}" rx="95" ry="16" fill="#000" opacity=".15"/>
      <g id="actBody" transform="translate(${ACTIVE.x} ${ACTIVE.y}) scale(${ACTIVE.s})">${avatarG(active, mood)}</g></g>`;
    pos[active] = { x: ACTIVE.x + 120, y: ACTIVE.y + 140 };
    const col = CHAR[active].color, skin = CHAR[active].skin;
    q('#stick').innerHTML = `<g id="stickG" transform="translate(${HAND.x} ${HAND.y}) rotate(-15)">
      <rect x="-9" y="-${STICK}" width="18" height="${STICK + 20}" rx="9" fill="#a0632c" stroke="#6b3e18" stroke-width="4"/>
      ${[0, 1, 2, 3].map((i) => `<rect x="-9" y="${-STICK + 30 + i * 34}" width="18" height="14" fill="${COLORS[i]}"/>`).join('')}
      <path d="M-40 40 L0 -40" stroke="${col}" stroke-width="30" stroke-linecap="round"/>
      <circle cx="0" cy="-44" r="18" fill="${skin}" stroke="${shade('#d9a37a', 0.8)}" stroke-width="3"/>
    </g>`;
  }

  function drawHud() {
    const h = q('#hud');
    if (phase !== 'turn' || !active) { h.innerHTML = ''; return; }
    let s = '';
    for (let i = 0; i < SWINGS; i++) {
      const on = i < swingsLeft;
      s += `<g transform="translate(${ACTIVE.x + 20 + i * 40} ${ACTIVE.y - 40}) scale(${on ? 1 : 0.7})" opacity="${on ? 1 : 0.25}">
        <circle r="16" fill="${on ? CHAR[active].color : '#999'}" stroke="#fff" stroke-width="4"/></g>`;
    }
    s += `<rect x="${ACTIVE.x}" y="${ACTIVE.y - 8}" width="240" height="14" rx="7" fill="#fff" opacity=".5"/>
          <rect id="timebar" x="${ACTIVE.x}" y="${ACTIVE.y - 8}" width="240" height="14" rx="7" fill="${CHAR[active].color}"/>`;
    h.innerHTML = s;
  }

  /* ---------------------------------------------------- tweens */
  const tweens = [];
  const tween = (dur, fn, done) => tweens.push({ t0: performance.now(), dur, fn, done });

  /* ---------------------------------------------------- beurten */
  function nextTurn() {
    clearTimeout(endTimer);
    let tries = 0;
    do {
      turn++;
      if (turn > 0 && turn % order.length === 0) rounds++;
      tries++;
    } while (!ctx.isOnline(order[turn % order.length]) && tries <= order.length);
    if (tries > order.length) { breakPinata(); return; } // niemand meer online
    if (rounds >= 4 && dmg < H) forceBreakSoon = true;
    active = order[turn % order.length];
    phase = 'between';
    swingsLeft = SWINGS;
    uitslag = null;
    drawWaiting();
    drawActive();
    drawHud();
    // binnenwandelen
    const ab = q('.activeAv');
    tween(500, (p) => ab.setAttribute('transform', `translate(${(1 - easeOut(p)) * -600} ${-Math.abs(Math.sin(p * Math.PI * 3)) * 30 * (1 - p)})`));
    const st = q('#stick');
    tween(500, (p) => st.setAttribute('transform', `translate(${(1 - easeOut(p)) * -600} 0)`));
    sfx.ding();
    ctx.refresh();
    later(1200, () => {
      if (phase !== 'between') return;
      phase = 'turn';
      deadline = performance.now() + TURN_MS;
      drawHud();
      ctx.refresh();
    });
  }
  let forceBreakSoon = false;

  function endTurn() {
    if (phase !== 'turn') return;
    phase = 'between';
    drawHud();
    ctx.refresh();
    later(500, nextTurn);
  }

  /* ---------------------------------------------------- slaan */
  let stickAng = -15;
  let kracht = 0.5; // 0 = zachte klap, 1 = heel hard
  function swing(k) {
    kracht = k;
    swinging = true;
    swingsLeft--;
    drawHud();
    ctx.refresh();
    sfx.whoosh();
    const t0 = performance.now();
    tween(520, (p) => {
      const ms = p * 520;
      if (ms < 110) stickAng = -15 - (20 + 30 * k) * easeOut(ms / 110);
      else if (ms < 260) stickAng = -35 - 30 * k + (115 + 30 * k) * easeIn((ms - 110) / 150);
      else stickAng = 80 - 95 * easeOut((ms - 260) / 260);
    }, () => {
      swinging = false;
      stickAng = -15;
      if (phase === 'turn' && swingsLeft <= 0) endTimer = later(700, endTurn);
    });
    later(230, () => impact());
  }

  function impact() {
    if (phase !== 'turn' && phase !== 'between') return;
    const lucky = forceBreakSoon || Math.random() < HIT_CHANCE + (kracht - 0.5) * 0.4;
    uitslag = { n: SWINGS - swingsLeft, raak: lucky };
    ctx.refresh();
    if (lucky) {
      dmg++;
      hits[active]++;
      if (forceBreakSoon) dmg = Math.max(dmg, H);
      pen.omega += rnd(40, 70) * (0.5 + kracht) * (Math.random() < 0.5 ? -1 : 1);
      pen.squash = 0.18;
      sfx.whack();
      if (Math.random() < 0.35) later(120, () => sfx.heehaw());
      const tip = pinWorld(-20, 60);
      burstStar(tip.x, tip.y);
      for (let i = 0; i < 1 + Math.round(kracht * 3); i++) dropCandy(tip.x, tip.y, false);
      kickWorld(0.5 + kracht);
      updateCracks();
      if (dmg >= H) { breaker = active; later(180, breakPinata); }
    } else {
      pen.bobV = -1500;
      pen.omega += rnd(-40, 40);
      sfx.boing();
      later(150, () => sfx.laugh());
      kickWorld(0.4);
    }
  }

  function updateCracks() {
    const k = Math.min(5, Math.floor((dmg / H) * 6));
    svg.querySelectorAll('.cracks path').forEach((p, i) => p.classList.toggle('on', i % 5 < k));
  }

  /* ---------------------------------------------------- slinger-ezel (slinger) */
  const pen = { theta: 0, omega: 0, bob: 0, bobV: 0, squash: 0 };
  const pinWorld = (lx, ly) => {
    const a = (pen.theta * Math.PI) / 180;
    const y = ROPE + ly;
    return { x: PIV.x + lx * Math.cos(a) - y * Math.sin(a), y: PIV.y + pen.bob + lx * Math.sin(a) + y * Math.cos(a) };
  };

  function kickWorld(f) {
    for (const fl of flags) fl.v += rnd(-200, 200) * f;
    svg.querySelectorAll('.cactus .squash').forEach((c) => {
      c.dataset.sq = String(0.12 * f);
    });
  }

  /* ---------------------------------------------------- snoep & effecten */
  const candies = [];
  const candyG = q('#candies');
  function dropCandy(x, y, big) {
    const g = el('g', {}, candySVG());
    candyG.appendChild(g);
    candies.push({ g, x, y, vx: big ? rnd(-650, 650) : rnd(-250, 250), vy: big ? rnd(-1200, -350) : rnd(-500, -150), rot: rnd(0, 360), vr: rnd(-500, 500), s: big ? rnd(1.1, 1.7) : 1, target: null });
  }
  const fx = q('#fx');
  function burstStar(x, y) {
    const g = el('g', { transform: `translate(${x} ${y})` }, `
      <polygon points="0,-70 18,-22 70,-22 28,8 44,60 0,30 -44,60 -28,8 -70,-22 -18,-22" fill="#fff59d" stroke="#ffb300" stroke-width="6" stroke-linejoin="round"/>
      ${Array.from({ length: 8 }, (_, i) => `<path d="M0 -80 L0 -110" stroke="#fff" stroke-width="8" stroke-linecap="round" transform="rotate(${i * 45})"/>`).join('')}`);
    fx.appendChild(g);
    tween(380, (p) => { g.setAttribute('transform', `translate(${x} ${y}) scale(${0.4 + p * 0.9}) rotate(${p * 40})`); g.setAttribute('opacity', 1 - p); }, () => g.remove());
  }

  /* ---------------------------------------------------- openbreken */
  const pieces = [];
  function breakPinata() {
    if (phase === 'break' || phase === 'done') return;
    phase = 'break';
    clearTimeout(endTimer);
    drawHud();
    ctx.refresh();
    sfx.crash();
    later(200, () => sfx.cheer());
    later(300, () => ctx.startMusic('fiesta'));
    const c = pinWorld(0, 60);
    svg.querySelectorAll('.donkey .part').forEach((p) => {
      pieces.push({ g: p, x: 0, y: 0, vx: rnd(-500, 500), vy: rnd(-700, -200), rot: 0, vr: rnd(-400, 400) });
    });
    q('#rope').setAttribute('opacity', 0.4);
    for (let i = 0; i < 80; i++) dropCandy(c.x, c.y, true);
    addConfetti(80, c);
    burstStar(c.x, c.y);
    // iedereen blij
    drawActive('joy');
    if (breaker) {
      const ab = q('.activeAv');
      tween(1600, (p) => ab.setAttribute('transform', `translate(0 ${-Math.abs(Math.sin(p * Math.PI * 4)) * 60})`));
    }
    drawWaiting();
    svg.querySelectorAll('.waiter').forEach((w, i) => {
      const base = w.getAttribute('transform');
      tween(1600, (p) => w.setAttribute('transform', `translate(0 ${-Math.abs(Math.sin(p * Math.PI * 3 + i)) * 40}) ${base}`));
    });
    later(1200, () => { rapen = true; ctx.refresh(); });
    later(1200 + RAAP_MS, () => { rapen = false; ctx.refresh(); shareCandy(); });
  }

  // Eén tik = één snoepje dat naar je figuurtje vliegt. Telt niet voor de score:
  // wat blijft liggen wordt daarna verdeeld, dus ook wie niet tikt krijgt snoep.
  function raap(char) {
    const nu = performance.now();
    if (!pos[char] || nu - (laatsteRaap[char] || 0) < 90) return;
    laatsteRaap[char] = nu;
    let vrij = candies.filter((c) => !c.target);
    if (!vrij.length) { dropCandy(rnd(300, 1300), -30, false); vrij = candies.slice(-1); } // op? dan valt er nog eentje
    naar(pick(vrij), char);
    sfx.candy();
  }
  function naar(cd, ch, wacht = 0) {
    cd.target = { x: pos[ch].x + rnd(-30, 30), y: pos[ch].y + rnd(-20, 30), t0: performance.now() + wacht, fx: cd.x, fy: cd.y };
  }

  function computeScores() {
    const maxHits = Math.max(1, ...Object.values(hits));
    const out = {};
    for (const c of order) out[c] = 30 + 30 * (hits[c] / maxHits) + (c === breaker ? 40 : 0);
    if (!breaker && order.length === 1) out[order[0]] = 100;
    return out;
  }

  function shareCandy() {
    const scores = computeScores();
    const total = Object.values(scores).reduce((a, b) => a + b, 0);
    const ground = candies.filter((c) => !c.target);
    let idx = 0;
    for (const ch of order) {
      if (!pos[ch]) continue;
      const n = Math.round((scores[ch] / total) * ground.length);
      for (let i = 0; i < n && idx < ground.length; i++, idx++) {
        naar(ground[idx], ch, i * 40);
      }
    }
    later(2600, () => {
      phase = 'done';
      ctx.finish(scores);
    });
  }

  /* ---------------------------------------------------- hoofdlus */
  let raf = 0;
  let last = performance.now();
  const easeOut = (t) => 1 - (1 - t) ** 3;
  const easeIn = (t) => t * t;
  const t0 = last;

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const time = (now - t0) / 1000;

    // tweens
    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i];
      const p = Math.min(1, (now - tw.t0) / tw.dur);
      tw.fn(p);
      if (p >= 1) { tweens.splice(i, 1); tw.done && tw.done(); }
    }

    // slingerende piñata
    const drive = Math.sin(time * 1.3) * 18;
    pen.omega += (-14 * (pen.theta - drive) - 1.1 * pen.omega) * dt;
    pen.theta += pen.omega * dt;
    pen.bobV += (-70 * pen.bob - 9 * pen.bobV) * dt;
    pen.bob += pen.bobV * dt;
    pen.squash *= Math.pow(0.02, dt);
    const sq = Math.sin(time * 40) * pen.squash;
    q('#pin').setAttribute('transform', `translate(${PIV.x} ${PIV.y + pen.bob}) rotate(${pen.theta})`);
    q('#donkey').setAttribute('transform', `translate(0 ${ROPE}) scale(${1 + sq} ${1 - sq})`);
    // ogen volgen een beetje de stok

    // stok
    const sg = q('#stickG');
    if (sg) sg.setAttribute('transform', `translate(${HAND.x} ${HAND.y}) rotate(${stickAng})`);

    // zon

    // vlaggetjes
    for (const f of flags) {
      const target = Math.sin(time * 2 + f.ph) * 8;
      f.v += (-30 * (f.a - target) - 3 * f.v) * dt;
      f.a += f.v * dt;
      f.g.setAttribute('transform', `translate(${f.x} ${f.y}) rotate(${f.a})`);
    }
    // cactussen
    svg.querySelectorAll('.cactus .squash').forEach((c, i) => {
      let s = parseFloat(c.dataset.sq || '0');
      s *= Math.pow(0.05, dt);
      c.dataset.sq = String(s);
      const w = Math.sin(time * 18) * s + Math.sin(time * 1.2 + i) * 0.015;
      c.setAttribute('transform', `scale(${1 + w} ${1 - w})`);
    });

    // brokstukken
    for (const p of pieces) {
      p.vy += 1800 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      p.g.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${p.rot})`);
      p.g.setAttribute('opacity', Math.max(0, 1 - p.y / 900));
    }

    // snoep
    for (const c of candies) {
      if (c.target && now >= c.target.t0) {
        const p = Math.min(1, (now - c.target.t0) / 700);
        const e = easeOut(p);
        c.x = c.target.fx + (c.target.x - c.target.fx) * e;
        c.y = c.target.fy + (c.target.y - c.target.fy) * e - Math.sin(p * Math.PI) * 200;
        if (p >= 1 && !c.arrived) { c.arrived = true; if (Math.random() < 0.3) sfx.candy(); }
      } else if (!c.target) {
        c.vy += 1800 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.rot += c.vr * dt;
        const gy = GROUND + (c.x % 37);
        if (c.y > gy) { c.y = gy; c.vy *= -0.35; c.vx *= 0.7; c.vr *= 0.6; if (Math.abs(c.vy) < 60) c.vy = 0; }
        if (c.x < 20 || c.x > 1580) c.vx *= -1;
      }
      c.g.setAttribute('transform', `translate(${c.x} ${c.y}) rotate(${c.rot}) scale(${c.s})`);
    }

    // confetti
    for (let i = confetti.length - 1; i >= 0; i--) {
      const c = confetti[i];
      if (c.ambient) {
        c.y += c.vy * dt;
        c.x += Math.sin(time + i) * 20 * dt;
        if (c.y > 920) { c.y = -20; c.x = rnd(0, 1600); }
      } else {
        c.vy += 900 * dt; c.vx *= 0.99; c.x += c.vx * dt; c.y += c.vy * dt; c.life -= dt;
        if (c.life <= 0 || c.y > 950) { c.r.remove(); confetti.splice(i, 1); continue; }
      }
      c.rot += c.vr * dt;
      c.r.setAttribute('transform', `translate(${c.x} ${c.y}) rotate(${c.rot})`);
    }

    // tijd
    if (phase === 'turn') {
      const left = Math.max(0, deadline - now) / TURN_MS;
      const tb = q('#timebar');
      if (tb) tb.setAttribute('width', 240 * left);
      if (left <= 0 && !swinging) endTurn();
    }

    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  // start
  ctx.startMusic('fiesta');
  drawWaiting();
  later(900, nextTurn);

  return {
    view(char) {
      if (phase === 'turn' && char === active) return { screen: 'button', icon: 'stick', left: swingsLeft, uit: uitslag };
      if (rapen) return { screen: 'button', icon: 'snoep' };
      if (phase === 'break' || phase === 'done') return { screen: 'watch' };
      return { screen: 'wait', who: active };
    },
    input(char, msg) {
      if (msg.a !== 'tap') return;
      if (rapen) { raap(char); return; }
      if (phase === 'turn' && char === active && !swinging && swingsLeft > 0) swing(0.3 + Math.random() * 0.4); // elke klap net iets anders
    },
    playerLeft(char) {
      drawWaiting();
      if (char === active && phase === 'turn') endTurn();
    },
    stop() {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
    },
  };
}
