// Gsm-scherm "stuur": de gsm is een fietsstuur. Je houdt hem dwars, met twee handen.
// Stappen: tonen hoe je hem vasthoudt ('hou'), links en rechts oefenen ('oefen'), rijden ('rij').
// Hoe de gsm in de hand ligt, meten we zelf. Staat de schermrotatie van het toestel vast, dan
// draait het scherm niet mee: daarom tekenen we het stuur zelf een kwartslag gedraaid.
// Een voorwerp gebruik je met de knop, of door even met de gsm te schudden.
// Geen bewegingssensor of geen toestemming? Dan stuur je door met de vinger te slepen.
// Berichten naar de tv: { a: 'oefen', n: 0..2 }, { a: 'klaar' }, { a: 'stuur', v: -1..1 }, { a: 'voorwerp' }.
import { avatarSVG, ICONS, CHAR } from './art.js';
import { sfx } from './sound.js';
import { VOORWERP, KANTEL } from './fiets-plaatjes.js';
import { onHou } from './vast.js';
import { DRAAI, KANTEL_NAAR } from './houvast.js';

const VOL = 34; // graden kantelen voor helemaal links of rechts
const DOOD = 2.5; // zoveel graden doen nog niets, zodat rechtdoor makkelijk is
const STUUR_MS = 100; // hoogstens 10 berichten per seconde, de tv maakt het vloeiend
const SCHUD = 17; // zo hard moet je schudden (m/s2)
const OEFEN = 0.45; // zover moet je sturen om de oefening te halen
const OEFEN_MS = 400; // en zo lang
const HOU_MAX = 12000; // lukt dwars houden niet, dan gaan we na zoveel tijd toch verder
const FOUT_MS = 1800; // zo lang rechtop tijdens het rijden: dan tonen we opnieuw hoe het moet
const rad = Math.PI / 180;

const VINGER = `<svg viewBox="0 0 100 100"><path d="M40 60 V24 a8 8 0 0 1 16 0 V50 l18 4 q10 3 9 13 l-3 16 q-2 11 -13 11 H48 q-8 0 -13 -7 L20 66 q-5 -8 3 -12 q6 -2 11 3 Z" fill="#fff" stroke="#444" stroke-width="5" stroke-linejoin="round"/><path d="M12 22 h18 M18 14 l-8 8 l8 8 M70 22 h18 M82 14 l8 8 l-8 8" fill="none" stroke="#ff7a1a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const wielSVG = (kl) => `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="86" fill="none" stroke="#2b2b33" stroke-width="24"/><circle cx="100" cy="100" r="86" fill="none" stroke="${kl}" stroke-width="14"/>
  <path d="M16 100 H60 M140 100 H184 M100 140 V184" stroke="#2b2b33" stroke-width="20"/><path d="M18 100 H60 M140 100 H182 M100 140 V182" stroke="${kl}" stroke-width="11"/><rect x="88" y="4" width="24" height="20" rx="5" fill="#fff"/></svg>`;

const SLEEP = (kant) => `<svg viewBox="0 0 100 100"><g>
  <animateTransform attributeName="transform" type="translate" values="0 0;${kant * 24} 0;${kant * 24} 0;0 0" keyTimes="0;.45;.75;1" dur="1.6s" repeatCount="indefinite"/>
  <path transform="translate(24 34) scale(.55)" d="M40 60 V24 a8 8 0 0 1 16 0 V50 l18 4 q10 3 9 13 l-3 16 q-2 11 -13 11 H48 q-8 0 -13 -7 L20 66 q-5 -8 3 -12 q6 -2 11 3 Z" fill="#ffd3b0" stroke="#8a5434" stroke-width="5" stroke-linejoin="round"/></g>
  <path transform="translate(50 24) scale(${kant} 1)" d="M-26 0 H24 M10 -13 L25 0 L10 13" fill="none" stroke="#ff7a1a" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const schermHoek = () => {
  const o = window.screen && screen.orientation;
  if (o && typeof o.angle === 'number') return o.angle;
  return typeof window.orientation === 'number' ? window.orientation : 0;
};
// Hoeveel graden helt de rechterkant van het scherm naar beneden?
export function helling(beta, gamma, hoek) {
  const x = -Math.cos(beta * rad) * Math.sin(gamma * rad), y = Math.sin(beta * rad);
  const rechts = x * Math.cos(hoek * rad) - y * Math.sin(hoek * rad);
  return -Math.asin(Math.max(-1, Math.min(1, rechts))) / rad;
}
// Welke richting van het toestel wijst naar boven? Geeft per draaihoek (0, 90, 180, 270) een getal
// van -1 tot 1, en hoe duidelijk de gsm rechtop gehouden wordt (0 = plat op tafel).
export function stand(beta, gamma) {
  const x = -Math.cos(beta * rad) * Math.sin(gamma * rad), y = Math.sin(beta * rad);
  return { op: { 0: y, 90: x, 180: -y, 270: -x }, m: Math.hypot(x, y) };
}
// De twee hoeken waarbij dit toestel dwars ligt. Sommige tablets zijn van zichzelf al dwars.
const dwarsHoeken = () => ((innerWidth > innerHeight) === (schermHoek() % 180 === 0) ? [0, 180] : [90, 270]);
export function stuurWaarde(graden) {
  const g = Math.max(0, Math.abs(graden) - DOOD) / (VOL - DOOD);
  return Math.sign(graden) * Math.min(1, g) ** 1.15;
}

let actief = null; // het stuur dat nu op het scherm staat
let sensorOk = false; // blijft waar tot de pagina herlaadt

export function stuurScherm(app, v, tools) {
  if (!actief || !actief.el.isConnected) actief = maakStuur(app, v, tools);
  actief.nieuw(v);
}

function maakStuur(app, v, { buzz, send }) {
  const kleur = CHAR[v.char].color;
  app.className = 'stuur wacht';
  app.innerHTML = `
    <div class="vlak">
      <div class="pijl links"><i></i><span></span><b>${ICONS.check}</b></div>
      <div class="wiel">${wielSVG(kleur)}<div class="gezicht">${avatarSVG(v.char, { mood: 'joy' })}</div></div>
      <div class="pijl rechts"><i></i><span></span><b>${ICONS.check}</b></div>
      <button class="voorwerp"></button>
      <button class="wissel"></button>
      <div class="goed">${ICONS.check}</div>
    </div>
    <div class="zohou">${DRAAI(kleur)}</div>
    <button class="begin"><span>${DRAAI(kleur)}${ICONS.play}</span></button>`;
  const $ = (s) => app.querySelector(s);
  const vlak = $('.vlak'), wiel = $('.wiel'), knop = $('.voorwerp'), wissel = $('.wissel'), begin = $('.begin');
  const pijlen = [$('.pijl.links'), $('.pijl.rechts')];
  let modus = null; // 'kantel' | 'vinger'
  let stap = ''; // '' | hou | oefen | goed | rij
  let kant = null; // de draaihoek waarmee het kind de gsm vasthoudt
  let oefenN = 0, vol = 0, stapVan = 0; // welke pijl, hoe ver gevuld (0..1), begin van deze stap
  let dwarsVan = 0, foutVan = 0, omVan = 0; // sinds wanneer dwars, rechtop of ondersteboven
  let plat = false;
  let waarde = 0, verstuurd = 9, laatst = 0;
  let sleep = null;
  let zicht = v, vorig = {};
  let schudKlaar = 0;

  const input = (msg) => send({ t: 'input', ...msg });
  function naar(s) {
    stap = s;
    stapVan = performance.now();
    vol = 0;
    app.dataset.stap = s;
    if (s === 'hou') input({ a: 'oefen', n: 0 });
    if (s === 'oefen') { oefenN = 0; toonPijl(); }
    if (s === 'goed') { buzz([60, 50, 120]); sfx.ding(); }
    if (s === 'rij') input({ a: 'klaar' });
  }
  function toonPijl() {
    vol = 0;
    pijlen.forEach((p, i) => { p.classList.toggle('nu', i === oefenN); p.classList.toggle('af', i < oefenN); });
    input({ a: 'oefen', n: oefenN + 1 });
  }
  function kies(m) {
    modus = m;
    waarde = 0;
    app.classList.remove('wacht', 'fout');
    app.dataset.modus = m;
    wissel.innerHTML = m === 'kantel' ? VINGER : KANTEL;
    pijlen.forEach((p, i) => { p.children[1].innerHTML = m === 'kantel' ? KANTEL_NAAR(i ? 1 : -1, kleur) : SLEEP(i ? 1 : -1); });
    // Wie midden in de race binnenkomt of al geoefend heeft, rijdt meteen verder.
    if (zicht.klaar || zicht.fase !== 'wacht' || stap === 'rij') naar('rij');
    else naar(m === 'kantel' ? 'hou' : 'oefen');
  }

  /* kantelen */
  function opStand(e) {
    if (e.beta == null || e.gamma == null) return;
    sensorOk = true;
    if (!modus) kies('kantel');
    if (modus !== 'kantel') return;
    const nu = performance.now();
    const { op, m } = stand(e.beta, e.gamma);
    const hoeken = dwarsHoeken();
    if (!hoeken.includes(kant)) kant = null;
    const beste = op[hoeken[0]] >= op[hoeken[1]] ? hoeken[0] : hoeken[1];
    plat = m < 0.45;
    const dwars = !plat && op[beste] > 0.8 * m, rechtop = !plat && op[beste] < 0.35 * m;
    dwarsVan = dwars ? dwarsVan || nu : 0;
    foutVan = rechtop ? foutVan || nu : 0;
    if (kant == null) { if (dwars) kant = beste; } else {
      // helemaal omgedraaid (de andere lange kant boven): na een tel volgen
      omVan = op[kant] < -0.7 * m && !plat ? omVan || nu : 0;
      if (omVan && nu - omVan > 400) { kant = beste; omVan = 0; }
    }
    if (stap === 'rij') {
      if (foutVan && nu - foutVan > FOUT_MS) app.classList.add('fout');
      else if (dwars && nu - dwarsVan > 200) app.classList.remove('fout');
    }
    waarde = stap === 'hou' || app.classList.contains('fout') ? 0 : stuurWaarde(helling(e.beta, e.gamma, kant ?? standaardKant()));
  }
  // Nog niet gezien hoe de gsm ligt: dan geldt de manier waarop het scherm getekend is.
  const standaardKant = () => (innerWidth > innerHeight ? schermHoek() : dwarsHoeken()[0]);

  /* één keer per beeld: de stappen voor de start */
  function volg(nu, dt) {
    const sinds = nu - stapVan;
    if (stap === 'hou') {
      const ligt = (dwarsVan && nu - dwarsVan > 500) || (plat && innerWidth > innerHeight);
      if ((ligt && sinds > 900) || sinds > HOU_MAX) naar('oefen');
    } else if (stap === 'oefen') {
      const raak = (oefenN ? waarde : -waarde) > OEFEN;
      vol = Math.max(0, Math.min(1, vol + (raak ? dt / OEFEN_MS : -dt / 900)));
      pijlen[oefenN].style.setProperty('--vol', vol);
      if (vol >= 1) {
        oefenN++;
        if (oefenN > 1) { pijlen[1].classList.add('af'); naar('goed'); } else { buzz(50); sfx.ding(); toonPijl(); }
      }
    } else if (stap === 'goed' && sinds > 900) naar('rij');
    if ((stap === 'hou' || stap === 'oefen' || stap === 'goed') && zicht.fase !== 'wacht') naar('rij');
  }
  // Het vlak ligt bij het kantelen altijd dwars, ook als het scherm van de gsm rechtop blijft staan.
  let maten = '';
  function leg() {
    const w = innerWidth, h = innerHeight;
    const draai = modus === 'kantel' && h > w ? ((kant ?? 90) - schermHoek() + 360) % 360 : 0;
    const nieuw = `${w} ${h} ${draai} ${modus}`;
    if (nieuw === maten) return;
    maten = nieuw;
    const om = draai % 180 !== 0;
    vlak.style.width = `${om ? h : w}px`;
    vlak.style.height = `${om ? w : h}px`;
    vlak.style.transform = `translate(-50%, -50%) rotate(${draai}deg)`;
    vlak.classList.toggle('staand', !om && h > w);
  }

  /* schudden */
  function opSchok(e) {
    const a = e.acceleration;
    if (!a || a.x == null) return;
    const nu = performance.now();
    if (Math.hypot(a.x, a.y, a.z) > SCHUD && nu > schudKlaar) { schudKlaar = nu + 900; gebruik(); }
  }
  function gebruik() {
    if (!zicht.voorwerp) return;
    buzz(60);
    sfx.whoosh();
    input({ a: 'voorwerp' });
  }

  /* toestemming: iPhone en iPad vragen dat, en enkel na een tik */
  begin.addEventListener('click', async () => {
    buzz(40);
    try {
      const vraag = [window.DeviceOrientationEvent, window.DeviceMotionEvent].filter((D) => D && D.requestPermission).map((D) => D.requestPermission());
      await Promise.all(vraag);
    } catch (e) {}
    setTimeout(() => { if (!modus && app.contains(wiel)) kies('vinger'); }, 700);
  });
  onHou(wissel, () => { buzz(40); if (modus === 'kantel') kies('vinger'); else if (sensorOk) kies('kantel'); });
  knop.addEventListener('pointerdown', (e) => { e.preventDefault(); gebruik(); });

  /* slepen met de vinger (of de muis) */
  wiel.addEventListener('pointerdown', (e) => { e.preventDefault(); if (modus !== 'vinger') return; sleep = { id: e.pointerId, x: e.clientX }; try { wiel.setPointerCapture(e.pointerId); } catch (q) {} });
  wiel.addEventListener('pointermove', (e) => { if (sleep && e.pointerId === sleep.id) waarde = Math.max(-1, Math.min(1, (e.clientX - sleep.x) / (Math.min(innerWidth, innerHeight) * 0.3))); });
  const los = () => { sleep = null; if (modus === 'vinger') waarde = 0; };
  wiel.addEventListener('pointerup', los);
  wiel.addEventListener('pointercancel', los);
  /* pijltjes en spatie, om op de laptop te testen */
  const toets = (e, neer) => {
    const k = { ArrowLeft: -0.7, ArrowRight: 0.7 }[e.key];
    if (k) waarde = neer ? k : 0;
    else if (e.key === ' ' && neer) gebruik();
  };
  const neer = (e) => toets(e, true), op = (e) => toets(e, false);

  window.addEventListener('deviceorientation', opStand);
  window.addEventListener('devicemotion', opSchok);
  window.addEventListener('keydown', neer);
  window.addEventListener('keyup', op);

  let raf = 0, toen = performance.now();
  function lus(nu) {
    if (!wiel.isConnected) {
      window.removeEventListener('deviceorientation', opStand);
      window.removeEventListener('devicemotion', opSchok);
      window.removeEventListener('keydown', neer);
      window.removeEventListener('keyup', op);
      return;
    }
    leg();
    volg(performance.now(), Math.min(100, Math.max(0, nu - toen)));
    toen = nu;
    wiel.style.transform = `rotate(${waarde * 75}deg)`;
    const v2 = Math.round(waarde * 40) / 40;
    // ook als er niets verandert af en toe sturen: zo weet de tv dat je er nog bent
    if (modus && ((v2 !== verstuurd && nu - laatst > STUUR_MS) || nu - laatst > 1000)) {
      verstuurd = v2;
      laatst = nu;
      input({ a: 'stuur', v: v2 });
    }
    raf = requestAnimationFrame(lus);
  }
  raf = requestAnimationFrame(lus);

  const TRIL = { turbo: [30, 30, 80], ster: 15, plas: [120, 60, 120], doos: 40, bots: 60, land: 40, start: 200, finish: [80, 60, 80, 60, 200] };
  return {
    el: wiel,
    nieuw(n) {
      zicht = n;
      if (stap === 'rij' && !n.klaar) input({ a: 'klaar' });
      if (n.voorwerp !== vorig.voorwerp) {
        knop.innerHTML = n.voorwerp ? VOORWERP[n.voorwerp] : '';
        knop.classList.toggle('vol', !!n.voorwerp);
      }
      if (n.fx && vorig.fx && n.fx.n !== vorig.fx.n) {
        if (TRIL[n.fx.k]) buzz(TRIL[n.fx.k]);
        if (n.fx.k === 'doos') sfx.ding();
      }
      vorig = n;
    },
  };
}
