// SPEL 6 - BOMPA: vissen aan zee
// Iedereen staat met een hengel op de steiger. Bompa zit in zijn bootje.
// Onder water zwemmen visjes heen en weer. Sleep op de gsm naar beneden = je haakje
// zakt zo diep als je wil. Komt er een visje tegen (of een zeester, of een laars met
// een krabbetje), dan draai je op de gsm rondjes om het binnen te halen. Iedereen
// heeft 12 wormpjes, één per vangst.
// Score: 30 voor meedoen + tot 70 naar het aantal vangsten (10 vangsten = vol).
import { avatarG, CHAR } from './art.js';
import { los, veld, haalOp } from './beeld.js';

haalOp(['zee'], ['vis-orange', 'vis-blue', 'vis-pink', 'vis-green', 'vis-puffer', 'vis-star', 'vis-boot', 'krab', 'bootje', 'walvis']);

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
const TOER = 150; // zoveel px haalt één rondje draaien binnen
const VANZELF = 45; // zo snel komt een visje ook zonder draaien (px/s)
const CATCH_X = 40, CATCH_Y = 38;
const RUIK_X = 260, RUIK_Y = 130, RUIK_V = 75; // zo ver ruikt een visje het wormpje, en zo snel zwemt het ernaartoe (px/s)

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];

/* ------------------------------------------------------------ tekeningen */
const fishSVG = (kind) => (kind === 'boot' ? `${los('vis-boot')}<g class="crab" transform="translate(-14 -44)">${los('krab')}</g>` : los(`vis-${kind}`));
const boatSVG = () => los('bootje', 0.94);
const whaleSVG = () => los('walvis');

const gull = () => `<path d="M-30 0 Q-15 -16 0 0 Q15 -16 30 0" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M-30 0 Q-15 -16 0 0 Q15 -16 30 0" stroke="#555" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M0 0 l4 4" stroke="#ffb21a" stroke-width="3"/>`;

function scene() {
  return `
  <svg viewBox="0 0 ${W} ${H}" xmlns="${NS}" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="zdusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9a6b"/><stop offset="1" stop-color="#ffd59a"/></linearGradient>
      <clipPath id="seaclip"><rect x="0" y="${SURF}" width="${W}" height="${H - SURF}"/></clipPath>
    </defs>
    ${veld('zee')}
    <rect id="dusk" width="${W}" height="${SURF}" fill="url(#zdusk)" opacity="0"/>
    <radialGradient id="zon"><stop offset=".35" stop-color="#fffbe0"/><stop offset=".45" stop-color="#ffe88a" stop-opacity=".75"/><stop offset="1" stop-color="#ffe88a" stop-opacity="0"/></radialGradient>
    <circle id="sun" r="110" fill="url(#zon)"/>
    <g id="gulls"></g>
    <g clip-path="url(#seaclip)">
      <g id="rays">${[200, 520, 900, 1250].map((x) => `<path d="M${x} ${SURF} L${x - 60} ${H} L${x + 40} ${H} Z" fill="#fff" opacity=".07"/>`).join('')}</g>
      <g id="bubbles"></g>
      <g id="fish"></g>
      <g id="lines"></g>
      <g id="whaleg"></g>
    </g>
    <g id="waves">${Array.from({ length: 18 }, (_, i) => `<path d="M${i * 100 - 50} ${SURF} q25 -14 50 0 q25 14 50 0" stroke="#bfeaff" stroke-width="5" fill="none"/>`).join('')}</g>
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
      tipX: x + 60 * sc, hy: SURF + 30, state: 'idle', // idle | up (er hangt iets aan)
      diep: 0, trek: 0, nat: false, // gewenste diepte (0..1), nog binnen te halen px, zit het haakje in het water?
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
  function hookFish(p, f) {
    f.caught = true;
    p.carry = f;
    p.got++;
    p.left--;
    p.state = 'up';
    p.trek = 0;
    p.hop = 0.3;
    sfx.reel();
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
      q('#gulls').before(rb);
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
    sun.setAttribute('transform', `translate(${300 + k * 900} ${85 + Math.sin(k * Math.PI * 0.5) * 60})`);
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
      // een visje dat het wormpje ruikt, zwemt ernaartoe
      if (phase === 'play' && f.kind !== 'star' && f.kind !== 'boot') {
        for (const p of Object.values(P)) {
          const dx = (p.tipX - f.x) * f.dir, dy = p.hy - f.y;
          if (p.state !== 'idle' || !p.nat || p.left <= 0 || dx < 0 || dx > RUIK_X || Math.abs(dy) > RUIK_Y) continue;
          f.y += Math.sign(dy) * Math.min(Math.abs(dy), RUIK_V * dt);
          break;
        }
      }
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

      if (p.state === 'idle') {
        // haakje volgt de vinger
        const wil = SURF + 30 + (phase === 'play' ? p.diep : 0) * (BOTTOM - 40 - SURF);
        const stap = (wil > p.hy ? DOWN_V : UP_V) * dt;
        p.hy += Math.max(-stap, Math.min(stap, wil - p.hy));
        const nat = p.hy > SURF + 60;
        if (nat && !p.nat) sfx.plop();
        p.nat = nat;
        // raakt het haakje iets?
        if (nat && phase === 'play' && p.left > 0) {
          const f = fish.find((v) => !v.caught && Math.abs(v.x - p.tipX) < CATCH_X * v.s && Math.abs(v.y - p.hy) < CATCH_Y);
          if (f) hookFish(p, f);
        }
      } else {
        const binnen = Math.min(p.trek, UP_V * dt);
        p.trek -= binnen;
        p.hy -= binnen + (phase === 'play' ? VANZELF : UP_V) * dt;
        if (p.hy <= SURF + 30) {
          p.hy = SURF + 30;
          p.state = 'idle';
          p.diep = 0;
          p.nat = false;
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
      if (phase === 'play' && p && (p.left > 0 || p.carry)) return { screen: 'vis', left: p.left, beet: !!p.carry };
      return { screen: 'watch' };
    },
    input(char, msg) {
      const p = P[char];
      const v = Number(msg.v);
      if (!p || phase !== 'play' || !Number.isFinite(v)) return;
      if (msg.a === 'diep' && p.state === 'idle') p.diep = Math.max(0, Math.min(1, v));
      if (msg.a === 'draai' && p.state === 'up') p.trek += Math.max(0, Math.min(2, v)) * TOER;
    },
    playerLeft() {},
    _debug: () => ({ P, phase, fish, end: () => { playT = GAME_S; } }),
    stop() {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
    },
  };
}
