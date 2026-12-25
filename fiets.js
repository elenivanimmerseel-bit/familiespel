// SPEL 2 - MAMA EN PAPA: de 3D-race door het dorp
// Iedereen fietst van het huisje van Mama en Papa naar de school,
// langs het rusthuis, de dijk, de platanen, het gemeentehuis en de kerk.
// De gsm is het stuur: kantelen = sturen, de fiets trapt vanzelf.
// Pak sterren, rij over de turbostroken, spring over de schansen en pak een cadeau:
// een raket (turbo), een modderplas (achter je laten vallen) of een zeepbel (schild).
// Iedere speler krijgt een eigen stuk van het scherm. De familie die niet speelt, fietst mee.
// Kleine kindjes krijgen stuurhulp, en wie achterop raakt, fietst wat sneller.
// Score: 45 voor meedoen + tot 35 voor je plaats + tot 20 voor je sterren.
//
// Kan de tv geen 3D aan? Dan start vanzelf de oude tekenversie (fiets-2d.js).
import * as THREE from './vendor/three.min.js';
import { avatarSVG, starSVG, ICONS, CHAR, CHARACTERS } from './art.js';
import { Bak, M, V, clamp, lerp, smooth } from './fiets-kit.js';
import { baan, HALF, RAND, DOZEN, EENDEN, PIJLEN, STERREN, schansHoogte } from './fiets-baan.js';
import { maakWereld, ZON } from './fiets-wereld.js';
import { maakFietser, isKind } from './fiets-figuur.js';
import { VOORWERP } from './fiets-plaatjes.js';
import { DRAAI, KANTEL_NAAR } from './houvast.js';
import { haalZin, zegZin } from './stem/stem.js';
import { createGame as createGame2D } from './fiets-2d.js';

const TOP = 19; // gewone snelheid (meter per seconde)
const TURBO = 1.5; // zoveel keer sneller met turbo
const MIN_RIJDERS = 6; // aangevuld met familie die niet speelt
const WACHT_MIN = 5, WACHT_MAX = 45; // seconden wachten tot iedereen zijn stuur vast heeft en geoefend heeft
const NA_EERSTE = 22; // seconden na de eerste speler: de rest krijgt een duwtje
const STER_VOL = 25; // zoveel sterren = volle punten
const rnd = (a, b) => a + Math.random() * (b - a);

const CSS = `
.r3 { position: absolute; inset: 0; overflow: hidden; background: #8fd0fa; }
.r3 canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.r3 .vak { position: absolute; overflow: hidden; }
.r3 .vak .plek { position: absolute; display: block; transform: none; transition: none; left: 3em; bottom: 2em; font-weight: 900; font-size: 1em; color: #fff; }
.r3 .plek b { font-size: 15em; line-height: .85; display: block; -webkit-text-stroke: .035em #3a2a10; paint-order: stroke fill; color: #ffe14d; text-shadow: 0 .05em 0 rgba(0,0,0,.35); }
.r3 .plek.een b { color: #ffd23f; } .r3 .plek.pop b { animation: r3pop .45s; }
.r3 .ik { position: absolute; left: 2.5em; top: 2.5em; width: 13em; height: 13em; border-radius: 50%; background: #fff; box-shadow: 0 0 0 .9em var(--pc); padding: .8em; }
.r3 .ik svg { width: 100%; height: 100%; }
.r3 .sterren { position: absolute; right: 3em; bottom: 3em; display: flex; align-items: center; gap: 1em; }
.r3 .sterren svg { width: 9em; } .r3 .sterren b { font-size: 8em; color: #fff; -webkit-text-stroke: .05em #3a2a10; paint-order: stroke fill; min-width: 1.1em; }
.r3 .ding { position: absolute; right: 2.5em; top: 2.5em; width: 17em; height: 17em; border-radius: 4em; background: rgba(255,255,255,.35); box-shadow: inset 0 0 0 .7em rgba(255,255,255,.8); padding: 1.8em; }
.r3 .ding.vol { background: rgba(255,255,255,.92); animation: r3pop .4s; }
.r3 .snel { position: absolute; inset: 0; opacity: 0; transition: opacity .25s; background: repeating-conic-gradient(from 0deg at 50% 48%, rgba(255,255,255,.55) 0deg .5deg, transparent .5deg 5deg, rgba(255,255,255,.4) 5deg 5.3deg, transparent 5.3deg 11deg); -webkit-mask: radial-gradient(ellipse at 50% 48%, transparent 48%, #000 85%); mask: radial-gradient(ellipse at 50% 48%, transparent 48%, #000 85%); }
.r3 .snel.aan { opacity: 1; animation: r3draai .22s steps(3) infinite; }
.r3 .aankomst { position: absolute; inset: 0; display: grid; place-items: center; }
.r3 .aankomst b { font-size: 40em; color: #ffd23f; -webkit-text-stroke: .03em #3a2a10; paint-order: stroke fill; animation: r3pop .6s; text-shadow: 0 .04em 0 rgba(0,0,0,.35); }
.r3 .plek b { background: linear-gradient(#ffc04a, #f29a24); color: #a34a12; -webkit-text-stroke: 0; text-shadow: 0 .03em 0 #ffe0a0; font-size: 10em; line-height: 1; padding: .12em .42em .16em; border-radius: .36em .42em .38em .46em; box-shadow: 0 .11em 0 #b2541a, 0 .2em .3em rgba(30,20,10,.4), inset 0 .04em 0 rgba(255,255,255,.6); }
.r3 .plek.een b { color: #8a3c0c; background: linear-gradient(#ffe07a, #ffb728); }
.r3 .sterren { background: #4a2218; border-radius: 3.4em; padding: 1em 2.4em 1em 1.6em; box-shadow: 0 .9em 0 #2b110b, 0 1.8em 2.4em rgba(30,20,10,.4), inset 0 .3em 0 rgba(255,255,255,.12); }
.r3 .sterren svg { width: 7em; } .r3 .sterren b { font-size: 6.4em; color: #ffc23c; -webkit-text-stroke: 0; }
.r3 .ding { border-radius: 5em 4.4em 5.2em 4.2em; background: linear-gradient(rgba(255,255,255,.75), rgba(214,218,212,.6)); box-shadow: 0 1em 0 rgba(120,126,120,.75), 0 1.9em 2.4em rgba(30,20,10,.3), inset 0 .5em 0 rgba(255,255,255,.8); }
.r3 .ding.vol { background: linear-gradient(#ffffff, #dfe3de); }
.r3 .weg { background: linear-gradient(#ffffff, #dfe3de); box-shadow: 0 .45em 0 #8d948d, 0 .9em 1.2em rgba(30,20,10,.35); }
.r3 .rand { position: absolute; background: #fff; }
.r3 .weg { position: absolute; left: 50%; width: 44%; height: 1.4em; margin-left: -22%; border-radius: 1em; background: rgba(255,255,255,.85); box-shadow: 0 0 0 .4em rgba(40,40,60,.35); font-size: 1vmin; }
.r3 .weg i { position: absolute; left: 0; top: 50%; width: 5.4em; height: 5.4em; margin: -2.7em 0 0 -2.7em; border-radius: 50%; background: #fff; box-shadow: 0 0 0 .5em var(--pc); }
.r3 .weg i svg { width: 100%; height: 100%; }
.r3 .weg i.npc { width: 3em; height: 3em; margin: -1.5em 0 0 -1.5em; opacity: .8; }
.r3 .lampen { position: absolute; left: 50%; top: 22%; transform: translateX(-50%); display: flex; gap: 2vmin; background: #2b2b33; padding: 2vmin 3vmin; border-radius: 4vmin; transition: opacity .4s, transform .4s; }
.r3 .lampen i { width: 11vmin; height: 11vmin; border-radius: 50%; background: #55555f; }
.r3 .lampen i.rood { background: #ff3b3b; box-shadow: 0 0 4vmin #ff3b3b; } .r3 .lampen i.groen { background: #3ad15a; box-shadow: 0 0 5vmin #3ad15a; }
.r3 .lampen.weg2 { opacity: 0; transform: translateX(-50%) translateY(-20vmin); }
.r3 .klaar { position: absolute; left: 0; right: 0; bottom: 4vmin; display: flex; justify-content: center; align-items: flex-end; flex-wrap: wrap; gap: 3vmin; }
.r3 .klaar .p { position: relative; display: flex; align-items: center; justify-content: center; gap: 1vmin; width: 39vmin; height: 24vmin; background: rgba(255,255,255,.92); border-radius: 3vmin; padding: 1.4vmin; box-shadow: 0 0 0 .9vmin var(--pc), 0 2vmin 0 .4vmin rgba(0,0,0,.18); }
.r3 .klaar.veel .p { width: 27vmin; height: 17vmin; }
.r3 .klaar .p > svg { width: 36%; height: 100%; flex: none; transition: transform .08s linear; }
.r3 .klaar .p .kant { width: 62%; } .r3 .klaar .p .kant svg { width: 100%; } .r3 .klaar .p.ok .kant { display: none; } .r3 .klaar .p.ok > svg { width: 60%; }
.r3 .klaar .p .vink { display: none; position: absolute; right: -2.5vmin; top: -2.5vmin; width: 7vmin; } .r3 .klaar .p.ok .vink { display: block; animation: r3pop .4s; }
@keyframes r3pop { 0% { transform: scale(.3); } 60% { transform: scale(1.25); } 100% { transform: scale(1); } }
@keyframes r3draai { to { transform: rotate(5deg) scale(1.05); } }`;

export function createGame(ctx) {
  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    console.warn('Geen 3D mogelijk, we spelen de tekenversie', e);
    return createGame2D(ctx);
  }
  return race(ctx, renderer);
}

function race(ctx, renderer) {
  const { stage, sfx } = ctx;
  stage.innerHTML = `<style>${CSS}</style><div class="r3"><div class="hud"></div></div>`;
  const doos = stage.querySelector('.r3'), hud = stage.querySelector('.hud');
  doos.insertBefore(renderer.domElement, hud);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.autoClear = false;

  const timers = [];
  const later = (ms, fn) => { const t = setTimeout(fn, ms); timers.push(t); return t; };

  /* ------------------------------------------------ wereld en licht */
  const scene = new THREE.Scene();
  const wereld = maakWereld(scene);
  scene.add(new THREE.HemisphereLight('#dff1ff', '#8aa05a', 1.75));
  const zon = new THREE.DirectionalLight('#fff0d0', 2.7);
  zon.castShadow = true;
  zon.shadow.bias = -0.0006; zon.shadow.normalBias = 0.05;
  Object.assign(zon.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 10, far: 260 });
  scene.add(zon, zon.target);

  /* ------------------------------------------------ rijders */
  const spelers = [...ctx.players];
  const vrij = ['papa', 'mama', ...CHARACTERS.map((c) => c.id).filter((c) => !/^(papa|mama|gast)/.test(c))].filter((c) => !spelers.includes(c));
  const npcs = vrij.slice(0, Math.max(spelers.length > 5 ? 2 : 0, MIN_RIJDERS - spelers.length));
  const rijders = [...npcs.map((c) => ({ c, npc: true })), ...spelers.map((c) => ({ c, npc: false }))];
  const N = rijders.length;
  rijders.forEach((r, i) => {
    r.fig = maakFietser(r.c);
    scene.add(r.fig.g);
    // de spelers starten achteraan: zo zie je iedereen voor je en kan je inhalen
    const rij = Math.floor(i / 4), kol = i % 4;
    Object.assign(r, {
      i, kind: isKind(r.c), s: baan.START - rij * 4.4, d: -3.6 + kol * 2.4, phi: 0, v: 0, y: 0, vy: 0, lucht: false,
      stuur: 0, doel: 0, stuurT: -9, turbo: 0, tol: 0, bel: 0, bots: 0, ster: 0, voorwerp: null, vwT: 0,
      klaar: false, af: false, plaats: 0, rang: i + 1, fx: { n: 0, k: '' }, juich: 0, leun: 0, vlak: rnd(-3, 3), vlakT: 0,
      cam: null, fov: 62, schud: 0,
    });
  });
  const P = Object.fromEntries(rijders.filter((r) => !r.npc).map((r) => [r.c, r]));
  const mensen = Object.values(P);

  /* ------------------------------------------------ sterren, cadeaus, eendjes, plassen */
  const { mats } = wereld;
  const kit = maakDingen();
  const sterren = STERREN.map((q) => ({ ...q, p: baan.plek(q.s, q.d), weg: 0, h: schansHoogte(q.s, q.d) }));
  const sterM = new THREE.InstancedMesh(kit.ster, mats.goud, sterren.length); sterM.frustumCulled = false; sterM.castShadow = true; scene.add(sterM);
  const dozen = DOZEN.map((q, i) => ({ ...q, p: baan.plek(q.s, q.d), weg: 0, i }));
  const doosM = new THREE.InstancedMesh(kit.doos, mats.vlak, dozen.length); doosM.frustumCulled = false; doosM.castShadow = true; scene.add(doosM);
  const eenden = EENDEN.flatMap((q) => Array.from({ length: 5 }, (_, i) => ({ s: q.s + (i ? 1.1 + (i % 2) * 0.5 : 0), i, f: q.s * 0.7, weg: 0, d: 0 })));
  const eendM = new THREE.InstancedMesh(wereld.eendG, mats.vlak, eenden.length); eendM.frustumCulled = false; eendM.castShadow = true; scene.add(eendM);
  const PLASSEN = 24;
  const plassen = [];
  const plasM = new THREE.InstancedMesh(kit.plas, new THREE.MeshStandardMaterial({ color: '#6b4020', roughness: 0.25, metalness: 0.1 }), PLASSEN); plasM.frustumCulled = false; plasM.receiveShadow = true; scene.add(plasM);
  const vlekM = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 0.01, 20), new THREE.MeshBasicMaterial({ color: '#1c2430', transparent: true, opacity: 0.28, depthWrite: false }), N); vlekM.frustumCulled = false; scene.add(vlekM);
  const WEG = M(0, -50, 0, 0, 0, 0, 0.0001);
  const stof = maakDeeltjes(scene);

  /* ------------------------------------------------ vakken op het scherm */
  const n = Math.max(1, mensen.length);
  const kol = n <= 1 ? 1 : n <= 4 ? 2 : n <= 6 ? 3 : n <= 8 ? 4 : n === 9 ? 3 : n <= 12 ? 4 : 5, rijen = Math.ceil(n / kol);
  const vakken = mensen.map((r, i) => ({ r, x: (i % kol) / kol, y: Math.floor(i / kol) / rijen, w: 1 / kol, h: 1 / rijen }));
  if (kol * rijen > n) vakken.push({ r: null, x: (n % kol) / kol, y: (rijen - 1) / rijen, w: (kol * rijen - n) / kol, h: 1 / rijen });
  hud.innerHTML = `<div class="rijhud" hidden>${vakken.map((k) => `
      <div class="vak" style="left:${k.x * 100}%;top:${k.y * 100}%;width:${k.w * 100}%;height:${k.h * 100}%;${k.r ? `--pc:${CHAR[k.r.c].color}` : ''}">
        ${k.r ? `<div class="snel"></div><div class="ik">${avatarSVG(k.r.c)}</div><div class="ding"></div><div class="plek"><b></b></div><div class="sterren">${starSVG(1)}<b>0</b></div>` : ''}
      </div>`).join('')}
      ${Array.from({ length: kol - 1 }, (_, i) => `<div class="rand" style="left:calc(${((i + 1) / kol) * 100}% - 3px);top:0;width:6px;height:100%"></div>`).join('')}
      ${Array.from({ length: rijen - 1 }, (_, i) => `<div class="rand" style="top:calc(${((i + 1) / rijen) * 100}% - 3px);left:0;height:6px;width:100%"></div>`).join('')}
      <div class="weg" style="top:${rijen > 1 ? `calc(${100 / rijen}% - .7em)` : '4.5em'}">${rijders.map((r) => `<i class="${r.npc ? 'npc' : ''}" style="--pc:${CHAR[r.c].color}">${avatarSVG(r.c)}</i>`).join('')}</div>
    </div>
    <div class="klaar ${mensen.length > 4 ? 'veel' : ''}">${mensen.map((r) => `<div class="p" style="--pc:${CHAR[r.c].color}">${avatarSVG(r.c)}<div class="kant">${DRAAI(CHAR[r.c].color)}</div><div class="vink">${ICONS.check}</div></div>`).join('')}</div>
    <div class="lampen weg2"><i></i><i></i><i></i></div>`;
  const vakEl = [...hud.querySelectorAll('.vak')], wegI = [...hud.querySelectorAll('.weg i')], wegEl = hud.querySelector('.weg');
  mensen.forEach((r, i) => {
    const q = (s) => vakEl[i].querySelector(s);
    r.ui = { snel: q('.snel'), ding: q('.ding'), plek: q('.plek'), plekB: q('.plek b'), ster: q('.sterren b'), p: hud.querySelectorAll('.klaar .p')[i], el: vakEl[i] };
  });
  const cam = new THREE.PerspectiveCamera(62, 1, 0.3, 620);

  /* ------------------------------------------------ kwaliteit past zich aan */
  let kwal = n <= 2 ? 0 : n <= 4 ? 1 : 2, W = 0, H = 0;
  function kwaliteit() {
    for (const r of rijders) r.fig.sober(kwal >= 3);
    const maxPix = [2.4e6, 1.9e6, 1.5e6, 1.0e6, 0.6e6][kwal];
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, Math.sqrt(maxPix / Math.max(1, W * H)), 2));
    zon.castShadow = kwal < 3;
    const maat = kwal === 0 ? 2048 : 1024;
    if (zon.shadow.mapSize.x !== maat) { zon.shadow.mapSize.set(maat, maat); if (zon.shadow.map) { zon.shadow.map.dispose(); zon.shadow.map = null; } }
  }
  function maat() {
    const w = doos.clientWidth, h = doos.clientHeight;
    if (w === W && h === H) return;
    W = w; H = h;
    kwaliteit();
    renderer.setSize(W, H, false);
    vakken.forEach((k, i) => { vakEl[i].style.fontSize = `${Math.min(k.w * W, k.h * H) / 100}px`; });
  }
  let traagT = 0, traagN = 0, meetVan = 0;
  function meet(ms, nu) {
    if (nu < meetVan || ms > 400) return;
    traagT += ms; traagN++;
    if (traagT < 2000) return;
    if (traagT / traagN > 30 && kwal < 4) { kwal++; kwaliteit(); renderer.setSize(W, H, false); meetVan = nu + 1000; }
    traagT = traagN = 0;
  }

  /* ------------------------------------------------ verloop */
  let fase = 'wacht'; // wacht | start | race | finale | klaar
  let gezegd = false;
  haalZin('fiets_gsm');
  let t = 0, raceT = 0, eersteT = null, plaats = 0;
  const fx = (r, k) => { if (!r.npc) { r.fx = { n: r.fx.n + 1, k }; ctx.refresh(); } };

  function naarStart() {
    fase = 'start';
    ctx.refresh();
    hud.querySelector('.klaar').remove();
    hud.querySelector('.rijhud').hidden = false;
    const L = hud.querySelector('.lampen'), lampen = [...L.children];
    L.classList.remove('weg2');
    lampen.forEach((l, i) => later(900 + i * 800, () => { l.className = 'rood'; sfx.beep(); }));
    later(900 + 3 * 800, () => {
      lampen.forEach((l) => (l.className = 'groen'));
      sfx.go(); sfx.bell();
      fase = 'race';
      ctx.startMusic('race');
      for (const r of mensen) fx(r, 'start');
      ctx.refresh();
      later(900, () => L.classList.add('weg2'));
    });
  }
  function aankomst(r) {
    r.af = true;
    r.plaats = ++plaats;
    konfetti(r.s + 3, 26);
    if (r.npc) return;
    if (eersteT == null) eersteT = raceT;
    sfx.ding(); sfx.cheer();
    r.ui.el.insertAdjacentHTML('beforeend', `<div class="aankomst"><b>${r.plaats}</b></div>`);
    fx(r, 'finish');
  }
  function finale() {
    fase = 'finale';
    for (const r of [...rijders].sort((a, b) => b.s - a.s)) if (!r.af) { r.af = true; r.plaats = ++plaats; }
    hud.querySelector('.rijhud').hidden = true;
    ctx.refresh();
    ctx.stopMusic();
    sfx.cheer();
    later(500, () => sfx.fanfare());
    later(900, () => sfx.bell());
    for (let i = 0; i < 9; i++) later(i * 600, () => konfetti(baan.FINISH + rnd(4, 22), 40, rnd(-6, 6)));
    later(6500, () => {
      fase = 'klaar';
      const scores = {};
      for (const r of mensen) scores[r.c] = Math.round(45 + 35 * ((N - r.plaats) / Math.max(1, N - 1)) + 20 * Math.min(1, r.ster / STER_VOL));
      ctx.finish(scores);
    });
  }
  function konfetti(s, aantal, d = 0) {
    const p = baan.plek(s, d);
    const K = ['#ff4f9a', '#ffd23f', '#3fa2ff', '#4cc35b', '#ff8c1a', '#ffffff'];
    for (let i = 0; i < aantal; i++) stof.nieuw(p.x + rnd(-3, 3), p.y + rnd(1, 4), p.z + rnd(-3, 3), rnd(-5, 5), rnd(6, 13), rnd(-5, 5), K[i % 6], rnd(0.16, 0.32), rnd(1.6, 3), 9, 1.4);
  }

  /* ------------------------------------------------ voorwerpen */
  function geefVoorwerp(r) {
    if (r.voorwerp) return;
    const achter = (r.rang - 1) / Math.max(1, N - 1), k = Math.random();
    r.voorwerp = k < 0.35 + achter * 0.4 ? 'turbo' : k < 0.7 + achter * 0.2 ? 'bel' : 'plas';
    r.vwT = t + rnd(1.5, 5);
    if (!r.npc) sfx.ding();
    fx(r, 'doos');
  }
  function gebruik(r) {
    if (!r.voorwerp || r.tol > 0 || r.af || fase !== 'race') return;
    const w = r.voorwerp;
    r.voorwerp = null;
    if (w === 'turbo') turbo(r, 2);
    else if (w === 'bel') { r.bel = 6; r.turbo = Math.max(r.turbo, 0.6); if (!r.npc) sfx.magic(); }
    else {
      if (plassen.length >= PLASSEN) plassen.shift();
      plassen.push({ s: r.s - 2.4, d: r.d, t: t, van: r });
      if (!r.npc) sfx.plop();
    }
    if (!r.npc) ctx.refresh();
  }
  function turbo(r, sec) {
    if (r.turbo < 0.2 && !r.npc) { sfx.whoosh(); sfx.whee(); fx(r, 'turbo'); }
    r.turbo = Math.max(r.turbo, sec);
  }
  function tollen(r) {
    if (r.tol > 0 || r.lucht) return false;
    if (r.bel > 0) { r.bel = 0; if (!r.npc) sfx.pop(); return true; }
    r.tol = 1; r.turbo = 0;
    if (!r.npc) { sfx.boing(); fx(r, 'plas'); }
    return true;
  }

  /* ------------------------------------------------ rijden */
  function zelfSturen(r, doelD) {
    const wil = clamp((doelD - r.d) * 0.16, -0.45, 0.45);
    return clamp((wil - r.phi) * 2.6, -1, 1);
  }
  function rij(r, dt) {
    const krom = baan.krom(r.s);
    const online = !r.npc && t - r.stuurT < 3;
    const zelf = r.npc || r.af || !online;
    r.turbo = Math.max(0, r.turbo - dt); r.bel = Math.max(0, r.bel - dt); r.bots = Math.max(0, r.bots - dt); r.schud = Math.max(0, r.schud - dt * 3);
    if (r.tol > 0) r.tol = Math.max(0, r.tol - dt);

    // stuur
    if (zelf) {
      if (t > r.vlakT) { r.vlakT = t + rnd(1.5, 4); r.vlak = rnd(-3.6, 3.6); }
      let d = r.vlak;
      for (const p of plassen) if (p.s > r.s && p.s < r.s + 16 && Math.abs(p.d - r.d) < 1.8 && r.i % 3) d = p.d > 0 ? p.d - 3 : p.d + 3;
      // niet tegen anderen aan plakken
      for (const q of rijders) if (q !== r && !q.af && Math.abs(q.s - r.s) < 4 && Math.abs(q.d - r.d) < 1.9) d = clamp(r.d + (r.d >= q.d ? 2.4 : -2.4), -4.6, 4.6);
      if (r.af) d = ((r.plaats % 4) - 1.5) * 2.4;
      r.stuur = zelfSturen(r, d);
    } else r.stuur += (r.doel - r.stuur) * Math.min(1, dt * 10);

    // snelheid
    const naast = Math.abs(r.d) > HALF + 0.3 && !r.lucht;
    let v = TOP;
    if (r.npc && !r.af) {
      const ref = mensen.length ? Math.max(...mensen.map((m) => m.s)) : r.s;
      const plek = ref + [6, -3, -12, -22, -30, -38][npcs.indexOf(r.c) % 6];
      v *= clamp(1 + (plek - r.s) / 130, 0.8, 1.1) * (r.s > baan.FINISH - 260 ? 0.96 : 0.985);
    } else if (!r.af) {
      const kop = Math.max(...rijders.map((q) => q.s));
      v *= 1 + clamp((kop - r.s - 12) / 260, 0, 0.24);
    }
    if (r.duw) v *= 1.3;
    if (naast) v *= 0.62;
    if (r.turbo > 0) v *= naast ? 1.25 : TURBO;
    if (r.bel > 0) v *= 1.08;
    if (r.tol > 0) v *= 0.25;
    if (r.af) {
      const stop = baan.FINISH + 34 - Math.floor((r.plaats - 1) / 4) * 4.2;
      v = Math.min(r.v, Math.max(0, (stop - r.s) * 0.9));
    }
    const versnel = v > r.v ? (r.turbo > 0 ? 34 : 11) : r.af ? 60 : 16;
    r.v += clamp(v - r.v, -versnel * dt, versnel * dt);

    // koers: phi = hoek tegenover de weg, + is naar rechts
    const draai = r.kind && !r.npc ? 1.35 : 1.75;
    const hulp = zelf ? 1 : r.kind ? 0.72 : 0.1; // zoveel van de bocht gaat vanzelf
    let dphi = r.stuur * draai * (r.lucht ? 0.4 : 1) - r.phi * 2 - krom * r.v * (1 - hulp);
    if (!zelf && Math.abs(r.d) > HALF - (r.kind ? 1.4 : 0.2)) dphi -= Math.sign(r.d) * (r.kind ? 1.1 : 0.2); // zachtjes terug de weg op
    r.phi = clamp(r.phi + dphi * dt, -0.72, 0.72);
    const ds = (r.v * Math.cos(r.phi) * dt) / Math.max(0.5, 1 - krom * r.d);
    r.s += ds;
    r.d += r.v * Math.sin(r.phi) * dt;
    if (Math.abs(r.d) > RAND) {
      r.d = Math.sign(r.d) * RAND;
      if (r.phi * r.d > 0) {
        if (Math.abs(r.phi) > 0.25 && r.bots <= 0) { r.bots = 0.6; r.v *= 0.8; r.schud = 0.5; if (!r.npc) { sfx.land(); fx(r, 'bots'); } }
        r.phi *= -0.35;
      }
    }

    // hoogte: schansen en springen
    const p = baan.plek(r.s, r.d), grond = p.y + schansHoogte(r.s, r.d);
    if (r.lucht) {
      r.vy -= 17 * dt;
      r.y += r.vy * dt;
      if (r.y <= grond) {
        r.y = grond; r.lucht = false; r.vy = 0; r.schud = 0.35;
        turbo(r, 0.7);
        if (!r.npc) { sfx.land(); }
        for (let i = 0; i < 10; i++) stof.nieuw(p.x, r.y + 0.1, p.z, rnd(-3, 3), rnd(0.5, 2), rnd(-3, 3), '#e8dcc0', rnd(0.2, 0.45), 0.5, 1, 2);
      }
    } else if (r.y - grond > 0.5 && r.v > 6) {
      r.lucht = true; r.vy = 6.2 * clamp(r.v / TOP, 0.7, 1.35);
      if (!r.npc) { sfx.skijump(); fx(r, 'land'); }
    } else r.y = grond;

    if (!r.af && r.s >= baan.FINISH && fase === 'race') aankomst(r);
    if (r.af || fase !== 'race') return;

    // wat ligt er op de weg?
    const h = r.y - p.y, bij = (q, a, b) => Math.abs(q.s - r.s) < a && Math.abs(q.d - r.d) < b;
    for (const q of sterren) if (!q.weg && bij(q, 1.1, 1.15) && Math.abs(h - q.h) < 2) {
      q.weg = t + 4; r.ster++;
      if (!r.npc) { sfx.twinkle(); r.ui.ster.textContent = r.ster; }
      for (let i = 0; i < 6; i++) stof.nieuw(q.p.x, q.p.y + 1, q.p.z, rnd(-2, 2), rnd(1, 4), rnd(-2, 2), '#ffe680', 0.2, 0.5, 4, 1);
    }
    for (const q of dozen) if (!q.weg && bij(q, 1.2, 1.2) && h < 2) {
      q.weg = t + 5; geefVoorwerp(r);
      for (let i = 0; i < 14; i++) stof.nieuw(q.p.x, q.p.y + 1, q.p.z, rnd(-5, 5), rnd(1, 6), rnd(-5, 5), ['#ff4f9a', '#ffd23f', '#3fa2ff', '#4cc35b'][i % 4], 0.24, 0.7, 9, 1);
    }
    if (h < 0.4) {
      for (const q of PIJLEN) if (r.s > q.s && r.s < q.s + q.len && Math.abs(r.d - q.d) < q.w + 0.3) turbo(r, 1.1);
      for (let i = plassen.length - 1; i >= 0; i--) { const q = plassen[i]; if ((q.van !== r || t - q.t > 2) && bij(q, 1, 1.25) && tollen(r)) plassen.splice(i, 1); }
      for (const q of eenden) if (!q.weg && bij(q, 0.9, 0.75)) { q.weg = t + 3.5; q.t0 = t; q.r = Math.sign(q.d - r.d || 1); if (!r.npc) { sfx.quack(q.i > 0); fx(r, 'bots'); } if (r.turbo <= 0) r.v *= 0.72; }
    }
    if (r.npc && r.voorwerp && t > r.vwT) gebruik(r);
  }
  function duwtjes() {
    for (let i = 0; i < N; i++) for (let k = i + 1; k < N; k++) {
      const a = rijders[i], b = rijders[k], ds = a.s - b.s, dd = a.d - b.d;
      // achter Mama hangt de fietskar
      const lang = (ds > 0 ? a : b).c === 'mama' ? 3.5 : 1.8;
      if (Math.abs(ds) > lang || Math.abs(dd) > 1.05 || Math.abs(a.y - b.y) > 1.2) continue;
      const q = (1.05 - Math.abs(dd)) / 2, kant = dd >= 0 ? 1 : -1;
      a.d = clamp(a.d + kant * q, -RAND, RAND); b.d = clamp(b.d - kant * q, -RAND, RAND);
      if (a.bots <= 0 && b.bots <= 0 && fase === 'race') { a.bots = b.bots = 1.6; if (!a.npc) { sfx.knock(); fx(a, 'bots'); } if (!b.npc) { if (a.npc) sfx.knock(); fx(b, 'bots'); } }
    }
  }

  function stap(dt) {
    t += dt;
    if (fase === 'wacht') {
      if (!gezegd && t > 3) { gezegd = true; zegZin('fiets_gsm'); } // "Kantel je gsm naar links en rechts"
      mensen.forEach((r) => { r.stuur += (r.doel - r.stuur) * Math.min(1, dt * 12); r.ui.p.classList.toggle('ok', r.klaar); r.ui.p.firstElementChild.style.transform = `rotate(${r.stuur * 28}deg)`; });
      const wachten = mensen.filter((r) => !r.klaar && ctx.isOnline(r.c));
      if ((t > WACHT_MIN && !wachten.length) || t > WACHT_MAX) naarStart();
    } else if (fase === 'race' || fase === 'finale' || fase === 'klaar') {
      raceT += dt;
      for (const r of rijders) rij(r, dt);
      duwtjes();
      if (fase === 'race') {
        [...rijders].sort((a, b) => (a.af && b.af ? a.plaats - b.plaats : b.s - a.s)).forEach((r, i) => (r.rang = i + 1));
        if (eersteT != null && raceT > eersteT + NA_EERSTE) for (const r of mensen) if (!r.af) r.duw = true;
        const klaar = mensen.every((r) => r.af);
        if (klaar && !finale.t) finale.t = t + 2.2;
        if ((klaar && t > finale.t) || (eersteT != null && raceT > eersteT + 45) || raceT > 240) finale();
      }
    }
    for (const r of rijders) {
      const wilLeun = clamp(r.stuur * 0.32 + baan.krom(r.s) * r.v * 0.35, -0.5, 0.5) * clamp(r.v / 8, 0, 1);
      r.leun += (wilLeun - r.leun) * Math.min(1, dt * 8);
      r.juich += (((r.af && r.v < 5) || (fase === 'wacht' && Math.sin(t * 0.9 + r.i * 2) > 0.8) ? 1 : 0) - r.juich) * Math.min(1, dt * 5);
      if (r.turbo > 0 && !r.lucht) { const p = baan.plek(r.s - 0.9, r.d); stof.nieuw(p.x + rnd(-0.2, 0.2), r.y + 0.35, p.z + rnd(-0.2, 0.2), rnd(-1, 1), rnd(0.5, 2.5), rnd(-1, 1), Math.random() < 0.5 ? '#ffb21a' : '#ff5a36', rnd(0.3, 0.6), 0.4, 0, -1); }
      else if (Math.abs(r.d) > HALF + 0.3 && r.v > 5 && !r.lucht && Math.random() < 0.5) { const p = baan.plek(r.s - 0.8, r.d); stof.nieuw(p.x, r.y + 0.15, p.z, rnd(-1, 1), rnd(1, 2.5), rnd(-1, 1), '#cbb98a', rnd(0.25, 0.5), 0.5, 3, 1); }
    }
    for (const q of [...sterren, ...dozen, ...eenden]) if (q.weg && t > q.weg) q.weg = 0;
    stof.stap(dt);
  }

  /* ------------------------------------------------ tekenen */
  function plaatsAlles(dt) {
    wereld.update(t, rijders.filter((r) => !r.npc).map((r) => r.s), kwal >= 3);
    rijders.forEach((r, i) => {
      const p = baan.plek(r.s, r.d), helt = Math.atan2(baan.plek(r.s + 1).y - baan.plek(r.s - 1).y, 2);
      const g = r.fig.g;
      g.position.set(p.x, r.y, p.z);
      const tol = r.tol > 0 ? (1 - r.tol) * Math.PI * 4 : 0;
      const nu = r.lucht ? clamp(-r.vy * 0.05, -0.3, 0.25) : -helt - (schansHoogte(r.s, r.d) ? 0.2 : 0);
      g.rotation.set(nu, p.h - r.phi + tol, 0, 'YXZ');
      r.fig.beweeg({ t, dt, v: r.v, leunen: r.leun, kijk: r.stuur * 0.8 + baan.krom(r.s) * 14, juich: r.juich, lucht: r.lucht });
      r.fig.bel.visible = r.bel > 0 && (r.bel > 1.2 || Math.sin(t * 24) > 0);
      const gr = p.y + schansHoogte(r.s, r.d), k = 1 / (1 + (r.y - gr) * 0.4);
      vlekM.setMatrixAt(i, M(p.x, gr + 0.075, p.z, -helt, p.h - r.phi, 0, 0.42 * k, 1, 1.05 * k));
    });
    vlekM.instanceMatrix.needsUpdate = true;
    sterren.forEach((q, i) => sterM.setMatrixAt(i, q.weg ? WEG : M(q.p.x, q.p.y + q.h + 0.95 + Math.sin(t * 3 + i * 0.6) * 0.12, q.p.z, 0, t * 2.6 + i * 0.35, 0, 0.52)));
    sterM.instanceMatrix.needsUpdate = true;
    dozen.forEach((q, i) => doosM.setMatrixAt(i, q.weg ? WEG : M(q.p.x, q.p.y + 1 + Math.sin(t * 2.4 + i) * 0.14, q.p.z, 0.12, t * 1.4 + i, 0.12, 0.62)));
    doosM.instanceMatrix.needsUpdate = true;
    eenden.forEach((q, i) => {
      // moedereend met kuikens steekt waggelend over, heen en weer
      const fase2 = t * 0.32 + q.f - q.i * 0.16, d = Math.sin(fase2) * 6.4, richting = Math.cos(fase2) > 0 ? 1 : -1;
      const p = baan.plek(q.s, d); q.d = d;
      let y = p.y + Math.abs(Math.sin(t * 9 + i)) * 0.06, rz = Math.sin(t * 9 + i) * 0.12, schaal = q.i ? 0.95 : 1.7, zij = 0;
      if (q.weg) { const u = t - q.t0; y += Math.max(0, u * 7 - u * u * 2.6); zij = q.r * u * 3; rz = u * 5; }
      const p2 = zij ? baan.plek(q.s + (q.weg ? (t - q.t0) * 9 : 0), d + zij) : p;
      eendM.setMatrixAt(i, M(p2.x, y, p2.z, 0, p.h - (richting * Math.PI) / 2, rz, schaal));
    });
    eendM.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < PLASSEN; i++) { const q = plassen[i]; if (!q) plasM.setMatrixAt(i, WEG); else { const p = baan.plek(q.s, q.d); plasM.setMatrixAt(i, M(p.x, p.y + 0.09, p.z, 0, p.h + q.t, 0, smooth(0, 0.3, t - q.t))); } }
    plasM.instanceMatrix.needsUpdate = true;
    stof.zet();
  }

  // zet de camera en geef de plek waar de schaduw moet vallen
  const kijk = V();
  function camSpeler(r, dt, breed) {
    const p = baan.plek(r.s, r.d), h = p.h - r.phi * 0.55;
    r.cam ||= { h, y: r.y };
    const k = 1 - Math.exp(-dt * 7);
    r.cam.h += (h - r.cam.h) * k;
    r.cam.y += (r.y - r.cam.y) * (1 - Math.exp(-dt * 9));
    const wilFov = 60 + (r.turbo > 0 ? 13 : 0) + (r.v / TOP) * 3;
    r.fov += (wilFov - r.fov) * (1 - Math.exp(-dt * 5));
    const af = r.af && r.v < 6 ? 1 : 0;
    r.camAf = lerp(r.camAf || 0, af, 1 - Math.exp(-dt * 2));
    const hh = r.cam.h + r.camAf * 2.6, ver = 6.1 - r.camAf * 1.2;
    const sx = Math.sin(t * 60) * r.schud * 0.12;
    cam.position.set(p.x - Math.sin(hh) * ver + sx, r.cam.y + 2.9 - r.camAf * 0.8 + sx, p.z - Math.cos(hh) * ver);
    const land = wereld.landhoogte(cam.position.x, cam.position.z);
    cam.position.y = Math.max(cam.position.y, land + 1);
    const vooruit = 5 * (1 - r.camAf);
    kijk.set(p.x + Math.sin(r.cam.h) * vooruit, r.cam.y + 1.35, p.z + Math.cos(r.cam.h) * vooruit);
    cam.lookAt(kijk);
    cam.fov = breed < 1.2 ? clamp(r.fov * (1 + (1.2 - breed) * 0.35), 40, 88) : r.fov;
  }
  // rond punt p, maar altijd boven de straat, zodat de camera niet in een huis belandt
  function camRond(p, y, a, ver) {
    const langs = Math.cos(a) * ver, opzij = clamp(Math.sin(a) * ver, -7.5, 7.5);
    if (fase === 'wacht') y = lerp(y, Math.min(y, p.y + 3.2), smooth(1, 7, langs)); // onder de startboog door kijken
    cam.position.set(p.x + Math.sin(p.h) * langs + Math.cos(p.h) * opzij, y, p.z + Math.cos(p.h) * langs - Math.sin(p.h) * opzij);
  }
  function camVrij(breed) {
    if (fase === 'wacht') { // rondje om de start
      const u = smooth(0, WACHT_MIN + 3, t), a = lerp(-2.6, 0.5, u) + Math.sin(t * 0.25) * 0.12, p = baan.plek(baan.START - 2, 0), v = lerp(24, 11.5, u);
      camRond(p, p.y + lerp(11, 2.8, u), a, v);
      kijk.set(p.x, p.y + 0.9, p.z);
    } else if (fase === 'finale' || fase === 'klaar') {
      const p = baan.plek(baan.FINISH + 31), a = p.h + 0.25 + Math.sin(t * 0.35) * 0.35;
      cam.position.set(p.x + Math.sin(a) * 11.5, p.y + 3, p.z + Math.cos(a) * 11.5);
      kijk.set(p.x, p.y + 1.5, p.z);
    } else { // helikopter boven de koploper
      const r = rijders.reduce((a, b) => (b.s > a.s && !b.af ? b : a)), p = baan.plek(r.s, 0), a = 2.5 + Math.sin(t * 0.2) * 0.5;
      camRond(p, r.y + 8, a, 15);
      kijk.set(p.x, r.y + 1, p.z);
    }
    cam.position.y = Math.max(cam.position.y, wereld.landhoogte(cam.position.x, cam.position.z) + 1.2);
    cam.lookAt(kijk);
    cam.fov = breed < 1.2 ? 62 : 48;
  }
  const zonR = ZON.clone();
  function beeld(x, y, w, h, zetCam, ik) {
    const px = Math.round(x * W), py = Math.round((1 - y - h) * H), pw = Math.round(w * W), ph = Math.round(h * H);
    zetCam(pw / ph);
    cam.aspect = pw / ph;
    cam.far = [620, 520, 440, 380, 320][kwal];
    cam.updateProjectionMatrix();
    wereld.lucht.position.copy(cam.position);
    wereld.lucht.scale.setScalar(cam.far / 640);
    // schaduw rond wat we bekijken, een stuk vooruit; afgerond zodat hij niet flikkert
    const vx = kijk.x - cam.position.x, vz = kijk.z - cam.position.z, l = Math.hypot(vx, vz) || 1;
    const sx = Math.round((kijk.x + (vx / l) * 26) / 3) * 3, sz = Math.round((kijk.z + (vz / l) * 26) / 3) * 3;
    zon.target.position.set(sx, 0, sz);
    zon.position.set(sx + zonR.x, zonR.y, sz + zonR.z);
    // wie vlak voor de camera fietst, verbergen we even in dit beeld
    for (const r of rijders) r.fig.g.visible = !ik || r === ik || r.fig.g.position.distanceTo(cam.position) > 4.6 + r.v * 0.02;
    renderer.setViewport(px, py, pw, ph);
    renderer.setScissor(px, py, pw, ph);
    renderer.render(scene, cam);
  }
  function teken(dt) {
    maat();
    plaatsAlles(dt);
    renderer.setScissorTest(true);
    renderer.setViewport(0, 0, W, H); renderer.setScissor(0, 0, W, H);
    renderer.clear();
    if (fase === 'start' || fase === 'race') for (const k of vakken) beeld(k.x, k.y, k.w, k.h, k.r ? (b) => camSpeler(k.r, dt, b) : camVrij, k.r);
    else beeld(0, 0, 1, 1, camVrij);
    if (fase !== 'start' && fase !== 'race') return;
    for (const r of mensen) {
      const u = r.ui;
      if (u.rang !== r.rang) { u.rang = r.rang; u.plekB.textContent = r.rang; u.plek.classList.toggle('een', r.rang === 1); u.plek.classList.remove('pop'); void u.plek.offsetWidth; u.plek.classList.add('pop'); }
      if (u.vw !== r.voorwerp) { u.vw = r.voorwerp; u.ding.innerHTML = r.voorwerp ? VOORWERP[r.voorwerp] : ''; u.ding.classList.toggle('vol', !!r.voorwerp); }
      const sn = r.turbo > 0; if (u.sn !== sn) { u.sn = sn; u.snel.classList.toggle('aan', sn); }
    }
    const b = wegEl.clientWidth;
    rijders.forEach((r, i) => { wegI[i].style.transform = `translateX(${clamp((r.s - baan.START) / (baan.FINISH - baan.START), 0, 1) * b}px)`; });
  }

  let raf = 0, vorige = performance.now(), gestopt = false;
  function lus(nu) {
    if (gestopt) return;
    raf = requestAnimationFrame(lus);
    const ms = nu - vorige;
    vorige = nu;
    meet(ms, nu);
    const dt = clamp(ms / 1000, 0, 0.1);
    // vaste kleine stapjes, zodat ook een trage tv juist rekent
    const k = Math.max(1, Math.ceil(dt / 0.02));
    for (let i = 0; i < k && !gestopt; i++) stap(dt / k);
    if (!gestopt) teken(dt);
  }
  maat();
  renderer.compile(scene, cam);
  meetVan = performance.now() + 3000;
  raf = requestAnimationFrame(lus);

  return {
    view(char) {
      const r = P[char];
      if (r && !r.af && (fase === 'wacht' || fase === 'start' || fase === 'race')) return { screen: 'stuur', fase, klaar: r.klaar, voorwerp: r.voorwerp, fx: r.fx };
      return { screen: 'watch' };
    },
    input(char, msg) {
      const r = P[char];
      if (!r) return;
      if (msg.a === 'stuur') { const v = Number(msg.v); if (Number.isFinite(v)) { r.doel = clamp(v, -1, 1); r.stuurT = t; } }
      else if (msg.a === 'oefen') { // de gsm toont een stap van de oefening: op de tv hetzelfde plaatje
        const n = clamp(Number(msg.n) || 0, 0, 2) | 0;
        if (fase !== 'wacht' || n === r.oefen) return;
        if (n > (r.oefen || 0)) sfx.pop();
        r.oefen = n;
        r.ui.p.querySelector('.kant').innerHTML = n ? KANTEL_NAAR(n === 1 ? -1 : 1, CHAR[r.c].color) : DRAAI(CHAR[r.c].color);
      } else if (msg.a === 'klaar' && !r.klaar) { r.klaar = true; if (fase === 'wacht') sfx.pop(); ctx.refresh(); }
      else if (msg.a === 'voorwerp') gebruik(r);
    },
    playerLeft(char) { if (P[char]) { P[char].doel = 0; P[char].stuurT = -9; } },
    _debug: {
      rijders, scene, renderer, stap, teken, baan, turbo, plassen, vakken,
      get fase() { return fase; }, get t() { return t; }, get raceT() { return raceT; }, get kwal() { return kwal; },
      pauze() { cancelAnimationFrame(raf); gestopt = true; }, camVrij, cam, beeld, zetKwal(k) { kwal = k; kwaliteit(); renderer.setSize(W, H, false); },
    },
    stop() {
      gestopt = true;
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      const weg = new Set();
      scene.traverse((o) => { if (o.geometry) weg.add(o.geometry); for (const m of [].concat(o.material || [])) { weg.add(m); if (m.map) weg.add(m.map); } if (o.isInstancedMesh) weg.add(o); });
      for (const x of weg) x.dispose();
      if (zon.shadow.map) zon.shadow.map.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

/* ------------------------------------------------------------ losse vormen */
function maakDingen() {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.46 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  s.closePath();
  const ster = new Bak().vorm('x', new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.14, bevelSegments: 3 }), '#ffc91f', M(0, 0, -0.08)).geo('x');
  const d = new Bak();
  d.blok('x', '#ff4f9a', 0, -1, 0, 2, 2, 2); d.blok('x', '#ff7ab4', 0, 0.55, 0, 2.2, 0.5, 2.2);
  d.blok('x', '#ffe14d', 0, -1.02, 0, 0.42, 2.1, 2.24); d.blok('x', '#ffe14d', 0, -1.02, 0, 2.24, 2.1, 0.42);
  for (const k of [-1, 1]) d.vorm('x', new THREE.TorusGeometry(0.36, 0.13, 8, 16), '#ffe14d', M(k * 0.38, 1.35, 0, 0, 0, k * 0.5));
  d.bol('x', '#ffc91f', 0, 1.16, 0, 0.2);
  const p = new THREE.Shape();
  for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, r = 1.15 + Math.sin(a * 5) * 0.14 + Math.sin(a * 3 + 1) * 0.12; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  return { ster, doos: d.geo('x'), plas: new THREE.ExtrudeGeometry(p, { depth: 0.02, bevelEnabled: false }).rotateX(-Math.PI / 2) };
}

function maakDeeltjes(scene) {
  const MAX = 700, pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 3), dat = new Float32Array(MAX * 2);
  const q = Array.from({ length: MAX }, () => ({ l: 0 }));
  const g = new THREE.BufferGeometry();
  const aP = new THREE.BufferAttribute(pos, 3), aC = new THREE.BufferAttribute(col, 3), aD = new THREE.BufferAttribute(dat, 2);
  for (const a of [aP, aC, aD]) a.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', aP); g.setAttribute('kl', aC); g.setAttribute('dat', aD);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `attribute vec3 kl; attribute vec2 dat; varying vec3 k; varying float a;
      void main(){ k = kl; a = dat.y; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = dat.x * projectionMatrix[1][1] * 420. / max(.5, -p.z); }`,
    fragmentShader: `varying vec3 k; varying float a; void main(){ float r = length(gl_PointCoord - .5); if (r > .5) discard; gl_FragColor = vec4(k, a * smoothstep(.5, .3, r)); 
      #include <colorspace_fragment>
    }`,
  });
  const pt = new THREE.Points(g, m); pt.frustumCulled = false; scene.add(pt);
  const c = new THREE.Color();
  let i = 0;
  return {
    nieuw(x, y, z, vx, vy, vz, kl, r, leven, zwaar = 9, rem = 1) {
      c.set(kl);
      q[i] = { x, y, z, vx, vy, vz, r, l: leven, l0: leven, zwaar, rem };
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      i = (i + 1) % MAX;
    },
    stap(dt) {
      for (const p of q) if (p.l > 0) { p.l -= dt; p.vy -= p.zwaar * dt; const f = Math.exp(-Math.max(0, p.rem) * dt); p.vx *= f; p.vz *= f; p.vy *= f; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
    },
    zet() {
      q.forEach((p, k) => { const aan = p.l > 0; pos[k * 3] = aan ? p.x : 0; pos[k * 3 + 1] = aan ? p.y : -99; pos[k * 3 + 2] = aan ? p.z : 0; dat[k * 2] = aan ? p.r : 0; dat[k * 2 + 1] = aan ? Math.min(1, (p.l / p.l0) * 2) : 0; });
      aP.needsUpdate = aC.needsUpdate = aD.needsUpdate = true;
    },
  };
}
