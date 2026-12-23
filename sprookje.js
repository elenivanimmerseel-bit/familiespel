// SPEL 5 - TANTE NENI: het sprookje van de verdwenen maan
// Tante Neni vertelt (opname, of anders de voorleesstem van de browser).
// Drie keer kiest iedereen tussen twee plaatjes op de gsm: de meeste stemmen winnen.
// Twee keer helpt iedereen met een beweging (wrijven, zwaaien, vasthouden) of door snel te tikken. Altijd een blij einde.
// Score: 30 voor meedoen + tot 35 voor meestemmen + tot 35 voor meehelpen.
import { avatarG, CHAR, ICONS } from './art.js';
import { LINES } from './sprookje-tekst.js';
import { los, veld, haalOp } from './beeld.js';

const NS = 'http://www.w3.org/2000/svg';
const W = 1600, H = 900;
const rnd = (a, b) => a + Math.random() * (b - a);
const ease = (p) => 1 - (1 - p) ** 3;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const VOTE_MS = 12000;
const TAP_MS = 9000;
const TAP_GOAL = 8; // tikken per speler die meetellen per hulpmoment

/* ------------------------------------------------------------ voorlezen */
let FAST = false; // alleen om te testen: zinnen overslaan
const recorded = {}; // id -> 'mp3' | 'm4a' | false
let currentAudio = null;
function playFile(src) {
  return new Promise((resolve) => {
    const a = new Audio(src);
    currentAudio = a;
    let started = false;
    a.addEventListener('error', () => resolve(false), { once: true });
    a.addEventListener('ended', () => resolve(true), { once: true });
    a.play().then(() => { started = true; }).catch(() => resolve(false));
    setTimeout(() => { if (!started) resolve(false); }, 2500);
  });
}
let voice = null;
function pickVoice() {
  if (!('speechSynthesis' in window)) return null;
  const vs = speechSynthesis.getVoices().filter((v) => v.lang && v.lang.toLowerCase().startsWith('nl'));
  return vs.find((v) => /be/i.test(v.lang)) || vs.find((v) => /google|premium|enhanced|xander|ellen|claire/i.test(v.name)) || vs[0] || null;
}
if ('speechSynthesis' in window) {
  voice = pickVoice();
  speechSynthesis.onvoiceschanged = () => { voice = pickVoice(); };
}
function speakTTS(text) {
  const est = Math.max(2500, text.length * 75 + 800);
  if (!('speechSynthesis' in window)) return sleep(est);
  return new Promise((resolve) => {
    let done = false;
    const fin = () => { if (!done) { done = true; resolve(); } };
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = voice ? voice.lang : 'nl-BE';
      if (voice) u.voice = voice;
      u.rate = 0.92;
      u.pitch = 1.08;
      u.onend = fin;
      u.onerror = fin;
      speechSynthesis.speak(u);
    } catch (e) { fin(); }
    setTimeout(fin, est + 4000); // vangnet als er geen stem is
  });
}
async function say(id) {
  const text = LINES[id];
  if (FAST) { await sleep(300); return; }
  if (recorded[id] !== false) {
    for (const ext of recorded[id] ? [recorded[id]] : ['m4a', 'mp3']) {
      if (await playFile(`sp-${id}.${ext}`)) { recorded[id] = ext; await sleep(250); return; }
    }
    recorded[id] = false;
  }
  await speakTTS(text);
  await sleep(250);
}
function hush() {
  try { currentAudio && currentAudio.pause(); } catch (e) {}
  try { 'speechSynthesis' in window && speechSynthesis.cancel(); } catch (e) {}
}

/* ------------------------------------------------------------ figuren */
// Alle figuren en decors zijn 3D-beelden (zie beeld.js en tools/sprook.py).
haalOp(['dorp', 'bos', 'brug', 'kruis', 'kasteel', 'uilboom'], ['wolly-sad', 'wolly-happy', 'wolly-howl', 'vleer-wakker', 'vleer-slaap', 'tandje', 'uil', 'uil-praat', 'maan-slaap', 'maan-wakker', 'elf', 'elfvleugel', 'wolk'], ['bos', 'brug', 'kasteel', 'uil']);
const schim = (rx, y = 4) => `<ellipse cx="0" cy="${y}" rx="${rx}" ry="${rx * 0.16}" fill="#0a1030" opacity=".32"/>`;
const elfSVG = () => `
    <circle r="84" fill="url(#gloed)"/>
    <g class="wing">${los('elfvleugel')}</g><g class="wing" transform="scale(-1 1)">${los('elfvleugel')}</g>
    ${los('elf')}`;
const wollySVG = (mood) => `${schim(110)}${los(`wolly-${mood}`)}`;
const batSVG = (awake) => los(awake ? 'vleer-wakker' : 'vleer-slaap');
const tandjeSVG = () => `${schim(84)}${los('tandje')}`;
const owlSVG = (talk = false) => los(talk ? 'uil-praat' : 'uil');
const moonSVG = (awake) => `<circle r="${awake ? 230 : 170}" fill="url(#gloed)" opacity="${awake ? 1 : 0.6}"/>${los(awake ? 'maan-wakker' : 'maan-slaap')}`;
const cloud = (x, y, s, o = 1) => `<g transform="translate(${x} ${y}) scale(${s})" opacity="${o}">${los('wolk')}</g>`;

/* ------------------------------------------------------------ decors */
const BACKDROPS = {
  village: () => veld('dorp'),
  forest: () => veld('bos'),
  bridge: () => veld('brug'),
  cross: () => veld('kruis') + `<g transform="translate(1260 470) scale(.55)">${owlSVG()}</g>`,
  castle: () => veld('kasteel'),
  owltree: () => veld('uilboom'),
  clouds: () => `
    ${cloud(1300, 260, 0.8, 0.7)}${cloud(250, 200, 0.6, 0.6)}${cloud(700, 340, 0.5, 0.5)}
    <g transform="translate(560 820)">${cloud(0, 0, 3.2)}</g>
    ${cloud(1350, 860, 2.2)}`,
};

function scene() {
  return `
  <svg viewBox="0 0 ${W} ${H}" xmlns="${NS}" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="nsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#151a4a"/><stop offset="1" stop-color="#4a3f9a"/></linearGradient>
      <linearGradient id="dsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a4fa8"/><stop offset="1" stop-color="#9a7fe0"/></linearGradient>
      <radialGradient id="gloed"><stop offset=".2" stop-color="#fff3a8" stop-opacity=".6"/><stop offset="1" stop-color="#fff3a8" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#nsky)"/>
    <rect id="brighter" width="${W}" height="${H}" fill="url(#dsky)" opacity="0"/>
    <g id="stars">${Array.from({ length: 90 }, () => `<circle cx="${rnd(0, W)}" cy="${rnd(0, 560)}" r="${rnd(1.2, 3.6)}" fill="#fff" opacity="${rnd(0.4, 1)}"/>`).join('')}</g>
    <g id="moonspot" transform="translate(1250 150)"></g>
    <g id="bg"></g>
    <g id="cast"></g>
    <g id="party"></g>
    <g id="elf"></g>
    <g id="ui"></g>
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
  let alive = true;
  const tweens = [];
  const tween = (ms, fn) => new Promise((res) => tweens.push({ t0: performance.now(), ms, fn, done: res }));
  const wait = async (ms) => { await sleep(ms); if (!alive) throw new Error('stop'); };

  const players = [...ctx.players];
  const votes = Object.fromEntries(players.map((c) => [c, 0]));
  const taps = Object.fromEntries(players.map((c) => [c, []]));
  let mode = 'story'; // story | choice | tap
  let choiceOpts = null;
  let myVote = {};
  let tapIdx = -1;
  let tapCount = 0, tapGoal = 1, tapTarget = null, tapIcon = 'play';

  /* -------------------------------------------- de groep kinderen */
  const party = q('#party');
  const n = players.length;
  const step = Math.min(120, 620 / Math.max(1, n - 1 || 1));
  const psc = n > 6 ? 0.85 : 1;
  const P = {};
  players.forEach((c, i) => {
    const g = el('g', {}, avatarG(c, 'happy'));
    party.appendChild(g);
    P[c] = { c, g, x: 140 + i * step, y: 870, mood: 'happy', hop: 0 };
  });
  let partyDY = 0;
  const friendG = el('g', {});
  party.appendChild(friendG);
  let friend = null;
  const setPartyMood = (m) => { for (const p of Object.values(P)) if (p.mood !== m) { p.mood = m; p.g.innerHTML = avatarG(p.c, m); } };

  /* -------------------------------------------- het elfje */
  const elf = el('g', { opacity: 0 }, elfSVG());
  q('#elf').appendChild(elf);
  const elfPos = { x: 1700, y: 300, tx: 1700, ty: 300 };

  /* -------------------------------------------- decor wisselen */
  async function backdrop(key, castHTML = '') {
    const bg = q('#bg'), cast = q('#cast');
    await tween(450, (p) => { bg.setAttribute('opacity', 1 - p); cast.setAttribute('opacity', 1 - p); });
    bg.innerHTML = BACKDROPS[key]();
    cast.innerHTML = castHTML;
    sfx.whoosh();
    await tween(550, (p) => { bg.setAttribute('opacity', p); cast.setAttribute('opacity', p); });
  }

  /* -------------------------------------------- kiezen */
  async function choose(a, b) {
    mode = 'choice';
    choiceOpts = [a, b];
    myVote = {};
    const ui = q('#ui');
    const card = (x, key, i) => `
      <g class="card" data-i="${i}" transform="translate(${x} 380)">
        <circle r="190" fill="#fff" opacity=".18"/>
        <circle r="166" fill="#fff" stroke="#ffd23f" stroke-width="10"/>
        ${ICONS[key].replace('<svg ', '<svg x="-150" y="-150" width="300" height="300" ')}
        <g class="voters" transform="translate(0 230)"></g>
      </g>`;
    ui.innerHTML = `<rect width="${W}" height="${H}" fill="#0b0d2a" opacity=".45"/>${card(470, a, 0)}${card(1130, b, 1)}
      <g transform="translate(800 380)"><circle r="46" fill="#fff"/><circle id="vring" r="38" fill="none" stroke="#ffd23f" stroke-width="10" stroke-dasharray="239" stroke-dashoffset="0" transform="rotate(-90)"/></g>`;
    ui.setAttribute('opacity', 0);
    await tween(350, (p) => ui.setAttribute('opacity', p));
    ctx.refresh();
    sfx.ding();
    const t0 = performance.now();
    let doneAt = 0;
    while (alive) {
      const el2 = performance.now() - t0;
      const ring = q('#vring');
      if (ring) ring.setAttribute('stroke-dashoffset', 239 * Math.min(1, el2 / VOTE_MS));
      const online = players.filter((c) => ctx.isOnline(c));
      const all = online.length > 0 && online.every((c) => myVote[c] != null);
      if (all && !doneAt) doneAt = performance.now() + 1200;
      if (el2 > VOTE_MS || (doneAt && performance.now() > doneAt)) break;
      await sleep(100);
    }
    if (!alive) throw new Error('stop');
    const count = [0, 0];
    for (const v of Object.values(myVote)) count[v]++;
    const win = count[0] === count[1] ? (Math.random() < 0.5 ? 0 : 1) : count[0] > count[1] ? 0 : 1;
    mode = 'story';
    ctx.refresh();
    // winnaar groeit, verliezer verdwijnt
    const cards = ui.querySelectorAll('.card');
    const ringG = q('#vring'); if (ringG) ringG.parentNode.remove();
    sfx.fanfare();
    const xs = [470, 1130];
    await tween(800, (p) => {
      const e = ease(p);
      cards[win].setAttribute('transform', `translate(${xs[win] + (800 - xs[win]) * e} 380) scale(${1 + 0.15 * Math.sin(p * Math.PI)})`);
      cards[1 - win].setAttribute('opacity', 1 - p);
    });
    await wait(700);
    await tween(400, (p) => ui.setAttribute('opacity', 1 - p));
    ui.innerHTML = '';
    return win;
  }
  function drawVoters() {
    const ui = q('#ui');
    [0, 1].forEach((i) => {
      const g = ui.querySelector(`.card[data-i="${i}"] .voters`);
      if (!g) return;
      const who = Object.entries(myVote).filter(([, v]) => v === i).map(([c]) => c);
      const s = 0.55, w = 62;
      g.innerHTML = who.map((c, k) => `<g transform="translate(${(k - (who.length - 1) / 2) * w - 50 * s} ${-60 * s}) scale(${s})"><circle cx="50" cy="60" r="58" fill="#fff"/>${avatarG(c, 'joy')}</g>`).join('');
    });
  }

  /* -------------------------------------------- samen tikken */
  async function tapTogether(target, icon) {
    tapIdx++;
    for (const c of players) taps[c][tapIdx] = 0;
    tapCount = 0;
    const online = Math.max(1, players.filter((c) => ctx.isOnline(c)).length);
    tapGoal = Math.round(10 + online * 6);
    tapTarget = target;
    tapIcon = icon;
    mode = 'tap';
    const ui = q('#ui');
    ui.innerHTML = `<g transform="translate(${target.x} ${target.y})"><circle r="${target.r}" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="22"/>
      <circle id="tring" r="${target.r}" fill="none" stroke="#ffd23f" stroke-width="22" stroke-linecap="round" stroke-dasharray="${2 * Math.PI * target.r}" stroke-dashoffset="${2 * Math.PI * target.r}" transform="rotate(-90)"/></g>`;
    ui.setAttribute('opacity', 1);
    ctx.refresh();
    const t0 = performance.now();
    while (alive && tapCount < tapGoal && performance.now() - t0 < TAP_MS) await sleep(80);
    if (!alive) throw new Error('stop');
    // altijd gelukt: wat nog ontbreekt, vult het elfje aan
    tapCount = tapGoal;
    updateRing();
    mode = 'story';
    ctx.refresh();
    sfx.cheer();
    burst(target.x, target.y, 40);
    await wait(900);
    await tween(300, (p) => ui.setAttribute('opacity', 1 - p));
    ui.innerHTML = '';
  }
  function updateRing() {
    const r = q('#tring');
    if (!r || !tapTarget) return;
    const L = 2 * Math.PI * tapTarget.r;
    r.setAttribute('stroke-dashoffset', L * (1 - Math.min(1, tapCount / tapGoal)));
  }
  function sparkFrom(c) {
    const p = P[c];
    if (!p || !tapTarget) return;
    const col = CHAR[c].color;
    const s = tapIcon === 'knuffel' ? el('path', { d: 'M0 10 C-22 -6 -15 -24 0 -12 C15 -24 22 -6 0 10 Z', fill: '#ff4f9a', stroke: '#fff', 'stroke-width': 2 }) : el('polygon', { points: '0,-14 4,-4 14,-4 6,3 9,13 0,7 -9,13 -6,3 -14,-4 -4,-4', fill: col, stroke: '#fff', 'stroke-width': 2 });
    q('#fx').appendChild(s);
    const x0 = p.x, y0 = p.y - 120 * psc + partyDY;
    const tx = tapTarget.x + rnd(-40, 40), ty = tapTarget.y + rnd(-40, 40);
    tween(600, (t) => {
      const e = ease(t);
      s.setAttribute('transform', `translate(${x0 + (tx - x0) * e} ${y0 + (ty - y0) * e - Math.sin(t * Math.PI) * 160}) rotate(${t * 400}) scale(${1.3 - t * 0.6})`);
      if (t >= 1) s.remove();
    });
  }
  function burst(x, y, nr) {
    for (let i = 0; i < nr; i++) {
      const col = ['#ffd23f', '#ff8fcf', '#7fd0ff', '#9be15d', '#ffffff'][i % 5];
      const s = el('circle', { r: rnd(5, 11), fill: col });
      q('#fx').appendChild(s);
      const a = rnd(0, Math.PI * 2), v = rnd(200, 520);
      tween(rnd(900, 1400), (t) => {
        s.setAttribute('cx', x + Math.cos(a) * v * t);
        s.setAttribute('cy', y + Math.sin(a) * v * t + 300 * t * t);
        s.setAttribute('opacity', 1 - t);
        if (t >= 1) s.remove();
      });
    }
  }

  /* -------------------------------------------- het verhaal */
  async function story() {
    const cast = () => q('#cast');
    await backdrop('village');
    await wait(500);
    await say('intro1');
    // waar was de maan? een vraagteken in de lucht
    q('#moonspot').innerHTML = `<circle r="90" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="14 16" opacity=".5"/><path d="M-24 -28 q0 -32 26 -32 q28 0 28 26 q0 18 -24 28 v18" stroke="#fff" stroke-width="12" fill="none" stroke-linecap="round" opacity=".7"/><circle cx="6" cy="46" r="8" fill="#fff" opacity=".7"/>`;
    sfx.boing();
    await say('intro2');
    setPartyMood('happy');
    await say('intro3');
    // Lichtje komt aangevlogen
    elf.setAttribute('opacity', 1);
    elfPos.tx = 860; elfPos.ty = 420;
    sfx.magic();
    await say('elf1');
    await say('elf2');
    await say('elf3');
    const c1 = await choose('bos', 'brug');
    elfPos.tx = 820; elfPos.ty = 380;

    if (c1 === 0) {
      await backdrop('forest', `<g id="wolly" transform="translate(1080 800) scale(1.05)">${wollySVG('sad')}</g>`);
      await say('bos1');
      sfx.howl(true);
      await say('bos2');
      await say('bos3');
      await tapTogether({ x: 1080, y: 600, r: 230 }, 'wolf');
      const w = q('#wolly');
      w.innerHTML = wollySVG('howl');
      sfx.howl(false);
      await wait(1500);
      w.innerHTML = wollySVG('happy');
      await say('bos4');
      friend = 'wolly';
      friendG.innerHTML = `<g transform="scale(.42)">${wollySVG('happy')}</g>`;
      await tween(700, (p) => w.setAttribute('opacity', 1 - p));
    } else {
      const batsHTML = [0, 1, 2, 3].map((i) => `<g class="bat" transform="translate(${640 + i * 110} ${500 + (i % 2) * 22}) rotate(180)">${batSVG(false)}<path d="M0 22 v${(i % 2) * 22 + 46}" stroke="#4a3590" stroke-width="3"/></g>`).join('');
      await backdrop('bridge', `<g id="bats">${batsHTML}</g>`);
      await say('brug1');
      await say('brug2');
      await tapTogether({ x: 800, y: 580, r: 230 }, 'vleermuis');
      sfx.squeak();
      const bats = [...cast().querySelectorAll('.bat')];
      bats.forEach((b) => (b.innerHTML = batSVG(true)));
      await tween(1400, (p) => bats.forEach((b, i) => b.setAttribute('transform', `translate(${640 + i * 110 + Math.sin(p * 8 + i) * 40} ${500 + (i % 2) * 22 - p * 260 + Math.sin(p * 12 + i) * 20}) rotate(${180 - 180 * Math.min(1, p * 2)})`)));
      await say('brug3');
      friend = 'bats';
      friendG.innerHTML = [0, 1, 2].map((i) => `<g class="fbat" transform="translate(${i * 60} ${-i * 30}) scale(.7)">${batSVG(true)}</g>`).join('');
    }

    await backdrop('cross');
    await say('mid1');
    await say('mid2');
    const c2 = await choose('kasteel', 'uil');
    if (c2 === 0) {
      await backdrop('castle', `<g id="tandje" transform="translate(800 860) scale(1.25)" opacity="0">${tandjeSVG()}</g>`);
      sfx.knock();
      await wait(900);
      const t = q('#tandje');
      await tween(700, (p) => t.setAttribute('opacity', p));
      await say('kas1');
      await say('kas2');
      await say('kas3');
    } else {
      await backdrop('owltree', `<g id="owl" transform="translate(1080 560) scale(.95)">${owlSVG()}</g>`);
      sfx.hoot();
      await say('uil1');
      q('#owl').innerHTML = owlSVG(true);
      sfx.hoot();
      await say('uil2');
      q('#owl').innerHTML = owlSVG(false);
    }

    // naar boven, naar de wolken
    q('#moonspot').innerHTML = '';
    await backdrop('clouds', `<g id="moon" transform="translate(1120 360)">${moonSVG(false)}</g><g id="zzz"></g>`);
    partyTarget = -60;
    await say('wolk1');
    sfx.snore();
    await say('wolk2');
    await say('wolk3');
    const c3 = await choose('lied', 'veer');
    if (c3 === 0) {
      await say('lied1');
      singing = true;
      await tapTogether({ x: 1120, y: 360, r: 190 }, 'lied');
      singing = false;
    } else {
      await say('kiet1');
      tickling = true;
      await tapTogether({ x: 1120, y: 360, r: 190 }, 'veer');
      tickling = false;
    }
    // de maan wordt wakker
    snoring = false;
    q('#zzz').innerHTML = '';
    q('#moon').innerHTML = moonSVG(true);
    sfx.magic();
    setPartyMood('joy');
    await say('end1');
    await say('end2');
    // terug naar het dorp, nu met de maan
    partyTarget = 0;
    await backdrop('village');
    q('#moonspot').innerHTML = `<g transform="scale(.9)">${moonSVG(true)}</g>`;
    await tween(1200, (p) => q('#brighter').setAttribute('opacity', p * 0.55));
    dancing = true;
    ctx.startMusic('maan');
    await say('end3');
    await say('end4');
    ctx.stopMusic();
    await say('end5');
    sfx.fanfare();
    for (let i = 0; i < 4; i++) { burst(rnd(300, 1300), rnd(150, 400), 30); await wait(350); }
    await wait(1800);
    finish();
  }

  function finish() {
    const nVotes = 3, nTaps = Math.max(1, tapIdx + 1);
    const scores = {};
    for (const c of players) {
      const v = votes[c] / nVotes;
      const t = taps[c].reduce((a, k) => a + Math.min(1, (k || 0) / TAP_GOAL), 0) / nTaps;
      scores[c] = Math.round(30 + 35 * Math.min(1, v) + 35 * Math.min(1, t));
    }
    ctx.finish(scores);
  }

  /* -------------------------------------------- animatie */
  let partyTarget = 0;
  let singing = false, tickling = false, snoring = true, dancing = false;
  let last = performance.now();
  const t0 = last;
  let raf = 0;
  let zT = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = (now - t0) / 1000;

    // sterren twinkelen
    q('#stars').setAttribute('opacity', 0.85 + Math.sin(t * 2) * 0.15);
    // groep
    partyDY += (partyTarget - partyDY) * Math.min(1, dt * 2);
    Object.values(P).forEach((p, i) => {
      const hop = dancing ? Math.abs(Math.sin(t * 5 + i)) * 40 : Math.abs(Math.sin(t * 2.2 + i * 0.8)) * 6;
      const s = psc;
      p.g.setAttribute('transform', `translate(${p.x - 50 * s} ${p.y - 120 * s - hop + partyDY}) scale(${s})`);
    });
    const lastX = 140 + (n - 1) * step;
    if (friend === 'wolly') friendG.setAttribute('transform', `translate(${lastX + 130} ${880 + partyDY - (dancing ? Math.abs(Math.sin(t * 5)) * 30 : 0)})`);
    if (friend === 'bats') friendG.setAttribute('transform', `translate(${lastX + 90 + Math.sin(t * 2) * 20} ${700 + partyDY + Math.sin(t * 3) * 20})`);

    // elfje zweeft
    elfPos.x += (elfPos.tx - elfPos.x) * Math.min(1, dt * 1.5);
    elfPos.y += (elfPos.ty - elfPos.y) * Math.min(1, dt * 1.5);
    elf.setAttribute('transform', `translate(${elfPos.x + Math.sin(t * 1.3) * 30} ${elfPos.y + Math.sin(t * 2.1) * 18})`);
    elf.querySelectorAll('.wing').forEach((w, i) => w.setAttribute('opacity', 0.55 + Math.abs(Math.sin(t * 14 + i)) * 0.4));

    // vuurvliegjes in het bos
    svg.querySelectorAll('#bg .flies circle').forEach((c, i) => c.setAttribute('opacity', 0.3 + Math.abs(Math.sin(t * 1.5 + i)) * 0.7));

    // zzz van de slapende maan
    const zz = q('#zzz');
    if (zz && snoring) {
      zT += dt;
      if (zT > 1.1) {
        zT = 0;
        const z = el('text', { x: 1220, y: 260, 'font-size': 54, 'font-weight': 900, fill: '#fff', 'font-family': 'system-ui' });
        z.textContent = 'z';
        zz.appendChild(z);
        tween(2600, (p) => { z.setAttribute('x', 1220 + p * 120 + Math.sin(p * 8) * 14); z.setAttribute('y', 260 - p * 200); z.setAttribute('opacity', 1 - p); if (p >= 1) z.remove(); });
      }
    }
    const moon = q('#moon');
    if (moon) {
      const wig = tickling ? Math.sin(t * 30) * 4 : singing ? Math.sin(t * 6) * 3 : Math.sin(t) * 2;
      moon.setAttribute('transform', `translate(1120 ${360 + Math.sin(t * 1.4) * 8}) rotate(${wig})`);
    }

    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i];
      const p = Math.min(1, (now - tw.t0) / tw.ms);
      tw.fn(p);
      if (p >= 1) { tweens.splice(i, 1); tw.done(); }
    }
    if (alive) raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  story().catch((e) => { if (e.message !== 'stop') console.error(e); });

  return {
    view(char) {
      if (!P[char]) return { screen: 'watch' };
      if (mode === 'choice') return { screen: 'choice', opts: choiceOpts, vote: myVote[char] ?? null };
      if (mode === 'tap') return { screen: 'doe', icon: tapIcon };
      return { screen: 'watch' };
    },
    input(char, msg) {
      if (!P[char]) return;
      if (mode === 'choice' && msg.a === 'pick' && (msg.v === 0 || msg.v === 1)) {
        if (myVote[char] == null) votes[char]++;
        myVote[char] = msg.v;
        sfx.vote();
        drawVoters();
        ctx.refresh();
      }
      if (mode === 'tap' && msg.a === 'tap') {
        taps[char][tapIdx] = (taps[char][tapIdx] || 0) + 1;
        tapCount++;
        updateRing();
        sparkFrom(char);
        if (tapIcon === 'lied') sfx.note('maan'); else if (tapIcon === 'veer') sfx.tickle(); else if (tapIcon === 'knuffel') sfx.heart(); else if (tapIcon === 'blaas') sfx.toss(); else sfx.pop();
      }
    },
    playerLeft() {},
    _debug: () => ({ mode, votes, taps, fast: () => { FAST = true; hush(); } }),
    stop() {
      alive = false;
      hush();
      cancelAnimationFrame(raf);
    },
  };
}
