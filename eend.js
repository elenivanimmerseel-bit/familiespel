// SPEL 4 - NONKEL WITSE: de eendjes voederen
// Een vijver in de tuin van Nonkel Witse. Iedereen tegelijk.
// Elke speler heeft een katapult met graan. Sleep op de gsm het zakje naar
// achter: op de tv zie je een boog van stippen en een mikpunt waar het landt.
// Verder trekken = verder schieten, schuin trekken = schuin schieten. Loslaten
// = schieten. Het graan valt altijd in het water, nooit op een eend: de eendjes
// zwemmen er snel naartoe.
// Elke eend die jouw graan opeet = een hartje voor jou.
// Iedereen heeft een emmertje met 15 handjes graan: goed mikken loont.
// Score: 30 voor meedoen + tot 70 naar het aantal gevoerde eendjes (alle 15 handjes opgegeten = vol).
import { avatarG, CHAR } from './art.js';
import { los, veld, haalOp } from './beeld.js';

haalOp(['eend'], ['eend-white', 'eend-brown', 'eend-green', 'eend-chick', 'emmer']);

const NS = 'http://www.w3.org/2000/svg';
const W = 1600, H = 900;
const POND = { x: 800, y: 455, rx: 650, ry: 265 };
const GAME_S = 45; // speelduur in seconden
const COOLDOWN = 0.35; // seconden tussen twee worpen (de gsm wacht zelf al even)
const REACH_X = 950, REACH_Y = 560; // zo ver schiet een volledig uitgerekte katapult
const ARC_DOTS = 12; // stippen van de mikboog
const SEEDS = 15; // handjes graan per speler
const FLOAT_S = 3.5; // zo lang drijft graan, daarna zinkt het

const rnd = (a, b) => a + Math.random() * (b - a);
const ease = (p) => 1 - (1 - p) ** 3;
const inPond = (x, y, m = 0) => ((x - POND.x) / (POND.rx - m)) ** 2 + ((y - POND.y) / (POND.ry - m)) ** 2 < 1;

/* ------------------------------------------------------------ tekeningen */
// soort: wit (Pekingeend), bruin (vrouwtje wilde eend), groen (woerd), kuiken
const duckSVG = (kind) => `<ellipse cx="0" cy="8" rx="${kind === 'chick' ? 26 : 54}" ry="${kind === 'chick' ? 6 : 11}" fill="#0c5a70" opacity=".3"/>${los(`eend-${kind}`)}`;

function scene() {
  return `
  <svg viewBox="0 0 ${W} ${H}" xmlns="${NS}" preserveAspectRatio="xMidYMid slice">
    <defs>
      <clipPath id="pondclip"><ellipse cx="${POND.x}" cy="${POND.y}" rx="${POND.rx}" ry="${POND.ry}"/></clipPath>
    </defs>
    ${veld('eend')}
    <g clip-path="url(#pondclip)">
      <g id="ripples"></g>
      <g id="sparkles">${Array.from({ length: 14 }, () => `<path d="M${rnd(200, 1400)} ${rnd(230, 690)} h18" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"/>`).join('')}</g>
    </g>
    <g id="foods"></g>
    <g id="ducks"></g>
    <g id="splash"></g>
    <g id="aims"></g>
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

  /* -------------------------------------------- Nonkel Witse met emmer */
  const witse = q('#witse');
  const drawWitse = (mood) => {
    witse.innerHTML = `<g transform="translate(150 650) scale(1.55)">${avatarG('witse', mood)}</g>
      <g transform="translate(306 838) scale(1.1)">${los('emmer')}</g>`;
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
    // katapult in de hand, met elastiek en zakje
    const col = CHAR[c].color;
    const sling = el('g', { transform: `translate(${x + 42 * sc} ${y - 62 * sc}) scale(${sc})` }, `
      <path d="M0 46 V20 Q0 8 -14 4 V-10 M0 20 Q0 8 14 4 V-10" fill="none" stroke="#6b431c" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
      <path class="band" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round"/>
      <g class="pouch"><circle r="8" fill="#a5713b" stroke="#6b431c" stroke-width="2"/><circle cx="-3" cy="-5" r="4" fill="#f5c542"/><circle cx="4" cy="-5" r="4" fill="#f5c542"/></g>`);
    bank.appendChild(sling);
    // mikboog en mikpunt: alleen te zien terwijl je trekt
    const arc = el('g', { opacity: 0 }, Array.from({ length: ARC_DOTS }, (_, k) => `<circle r="${11 - k * 0.4}" fill="${col}" stroke="#fff" stroke-width="3"/>`).join(''));
    q('#aims').appendChild(arc);
    const aim = el('g', { opacity: 0 }, `
      <circle r="44" fill="${col}" opacity=".18"/>
      <circle r="40" fill="none" stroke="#fff" stroke-width="9"/>
      <circle r="40" fill="none" stroke="${col}" stroke-width="6" stroke-dasharray="20 11"/>
      <g transform="translate(-17 -21) scale(.34)">${avatarG(c, 'happy')}</g>`);
    q('#aims').appendChild(aim);
    P[c] = {
      c, x, y, g, hearts, aim, col, fed: 0, cool: 0, left: SEEDS,
      arc, arcDots: [...arc.children], band: sling.querySelector('.band'), pouch: sling.querySelector('.pouch'),
      hx: x + 42 * sc, hy: y - 72 * sc, // hier vertrekt het graan
      pull: null, // stand van de vinger op de gsm, null = niet aan het trekken
      sx: 0, sy: 0, // dezelfde stand, vloeiend gemaakt voor op het scherm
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

  // stand van de vinger (-1..1) uit een bericht van de gsm
  function readPull(msg) {
    let x = Number(msg.x), y = Number(msg.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    y = Math.max(0, y);
    const len = Math.max(1, Math.hypot(x, y));
    return { x: x / len, y: y / len };
  }
  // waar landt het? Altijd in het water, ook als je te ver mikt.
  function landing(p, px, py) {
    const x = p.x - px * REACH_X, y = POND.y + POND.ry + 20 - py * REACH_Y;
    const rx = POND.rx - 60, ry = POND.ry - 40;
    const over = Math.max(1, Math.hypot((x - POND.x) / rx, (y - POND.y) / ry));
    return { x: POND.x + (x - POND.x) / over, y: POND.y + (y - POND.y) / over };
  }
  // punt op de vluchtbaan, t van 0 (katapult) tot 1 (water)
  function flightAt(p, to, t) {
    const peak = Math.min(p.hy, to.y) - 160;
    return { x: p.hx + (to.x - p.hx) * t, y: (1 - t) ** 2 * p.hy + 2 * (1 - t) * t * peak + t * t * to.y };
  }

  function throwFood(p, pull) {
    p.pull = null;
    if (!pull || phase !== 'play' || p.cool > 0 || p.left <= 0) return;
    p.cool = COOLDOWN;
    p.left--;
    flying++;
    ctx.refresh(); // gsm toont hoeveel handjes er nog zijn
    sfx.toss();
    const to = landing(p, pull.x, pull.y);
    const fly = el('g', {}, Array.from({ length: 7 }, () => `<circle cx="${rnd(-10, 10)}" cy="${rnd(-8, 8)}" r="5" fill="#f5c542" stroke="#c99a00" stroke-width="1.5"/>`).join(''));
    q('#throws').appendChild(fly);
    // klein sprongetje van de speler
    tween(300, (t) => p.g.setAttribute('transform', `translate(${p.x - 50 * sc} ${p.y - 120 * sc - Math.sin(t * Math.PI) * 18}) scale(${sc})`));
    tween(650, (t) => {
      const { x, y } = flightAt(p, to, t);
      fly.setAttribute('transform', `translate(${x} ${y}) scale(${1 - 0.3 * t}) rotate(${t * 300})`);
    }, () => {
      fly.remove();
      flying--;
      land(p, to.x, to.y);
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
    for (const p of Object.values(P)) p.pull = null;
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


    if (phase === 'play') {
      playT += dt;
      const left = Math.max(0, 1 - playT / GAME_S);
      const showN = Math.ceil(left * PETALS);
      petals.forEach((pe, i) => pe.setAttribute('opacity', i < showN ? 1 : 0.12));
      const allOut = Object.values(P).every((p) => p.left <= 0) && flying === 0 && foods.every((f) => f.gone);
      if (allOut) emptyT += dt; else emptyT = 0;
      if (playT >= GAME_S || emptyT > 1.2) finale();
    }

    // katapulten: elastiek volgt de vinger, boog en mikpunt tonen waar het landt
    for (const p of Object.values(P)) {
      p.cool = Math.max(0, p.cool - dt);
      const k = Math.min(1, dt * (p.pull ? 12 : 30));
      p.sx += ((p.pull ? p.pull.x : 0) - p.sx) * k;
      p.sy += ((p.pull ? p.pull.y : 0) - p.sy) * k;
      const bx = p.sx * 34, by = -8 + p.sy * 34;
      p.band.setAttribute('d', `M-14 -10 L${bx} ${by} L14 -10`);
      p.pouch.setAttribute('transform', `translate(${bx} ${by})`);
      p.pouch.setAttribute('opacity', p.left > 0 && p.cool <= 0 ? 1 : 0);
      const aiming = p.pull && p.left > 0 && phase === 'play';
      p.aim.setAttribute('opacity', aiming ? 1 : 0);
      p.arc.setAttribute('opacity', aiming ? 0.9 : 0);
      if (!aiming) continue;
      const to = landing(p, p.sx, p.sy);
      p.aim.setAttribute('transform', `translate(${to.x} ${to.y}) scale(${1 + Math.sin(t * 6) * 0.04})`);
      p.arcDots.forEach((dot, i) => {
        const at = flightAt(p, to, (i + 1 + ((t * 2) % 1)) / (ARC_DOTS + 2));
        dot.setAttribute('cx', at.x);
        dot.setAttribute('cy', at.y);
      });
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
      if (phase === 'play' && P[char] && P[char].left > 0) return { screen: 'sling', left: P[char].left };
      return { screen: 'watch' };
    },
    input(char, msg) {
      const p = P[char];
      if (!p || phase !== 'play') return;
      if (msg.a === 'aim') p.pull = readPull(msg);
      else if (msg.a === 'throw') throwFood(p, readPull(msg));
      else if (msg.a === 'cancel') p.pull = null;
    },
    playerLeft(char) { if (P[char]) P[char].pull = null; },
    _debug: () => ({ P, phase, ducks, foods, end: () => { playT = GAME_S; } }),
    stop() {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
    },
  };
}
