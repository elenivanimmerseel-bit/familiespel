// Gsm-scherm "stuur": de gsm is een fietsstuur. Kantel naar links of rechts om te sturen.
// Het maakt niet uit hoe je de gsm vasthoudt (rechtop, liggend of plat): we kijken
// alleen welke kant van het scherm het laagst is.
// Een voorwerp gebruik je met de knop, of door even met de gsm te schudden.
// Geen bewegingssensor of geen toestemming? Dan stuur je door met de vinger te slepen.
// Berichten naar de tv: { a: 'klaar' }, { a: 'stuur', v: -1..1 }, { a: 'voorwerp' }.
import { avatarSVG, ICONS, CHAR } from './art.js';
import { sfx } from './sound.js';
import { VOORWERP, KANTEL } from './fiets-plaatjes.js';

const VOL = 34; // graden kantelen voor helemaal links of rechts
const DOOD = 2.5; // zoveel graden doen nog niets, zodat rechtdoor makkelijk is
const STUUR_MS = 100; // hoogstens 10 berichten per seconde, de tv maakt het vloeiend
const SCHUD = 17; // zo hard moet je schudden (m/s2)
const rad = Math.PI / 180;

const VINGER = `<svg viewBox="0 0 100 100"><path d="M40 60 V24 a8 8 0 0 1 16 0 V50 l18 4 q10 3 9 13 l-3 16 q-2 11 -13 11 H48 q-8 0 -13 -7 L20 66 q-5 -8 3 -12 q6 -2 11 3 Z" fill="#fff" stroke="#444" stroke-width="5" stroke-linejoin="round"/><path d="M12 22 h18 M18 14 l-8 8 l8 8 M70 22 h18 M82 14 l8 8 l-8 8" fill="none" stroke="#ff7a1a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const wielSVG = (kl) => `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="86" fill="none" stroke="#2b2b33" stroke-width="24"/><circle cx="100" cy="100" r="86" fill="none" stroke="${kl}" stroke-width="14"/>
  <path d="M16 100 H60 M140 100 H184 M100 140 V184" stroke="#2b2b33" stroke-width="20"/><path d="M18 100 H60 M140 100 H182 M100 140 V182" stroke="${kl}" stroke-width="11"/><rect x="88" y="4" width="24" height="20" rx="5" fill="#fff"/></svg>`;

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
  app.className = 'stuur wacht';
  app.innerHTML = `
    <div class="wiel">${wielSVG(CHAR[v.char].color)}<div class="gezicht">${avatarSVG(v.char, { mood: 'joy' })}</div></div>
    <button class="voorwerp"></button>
    <button class="wissel"></button>
    <button class="begin"><span>${KANTEL}${ICONS.play}</span></button>`;
  const $ = (s) => app.querySelector(s);
  const wiel = $('.wiel'), knop = $('.voorwerp'), wissel = $('.wissel'), begin = $('.begin');
  let modus = null; // 'kantel' | 'vinger'
  let waarde = 0, verstuurd = 9, laatst = 0;
  let hoek = schermHoek();
  let sleep = null;
  let zicht = v, vorig = {};
  let schudKlaar = 0;

  const input = (msg) => send({ t: 'input', ...msg });
  function kies(m) {
    modus = m;
    waarde = 0;
    app.classList.remove('wacht');
    wissel.innerHTML = m === 'kantel' ? VINGER : KANTEL;
    input({ a: 'klaar' });
  }

  /* kantelen */
  function opStand(e) {
    if (e.beta == null || e.gamma == null) return;
    sensorOk = true;
    if (!modus) kies('kantel');
    if (modus !== 'kantel') return;
    // Draait het scherm mee terwijl je hard stuurt, dan houden we de oude stand aan
    // tot de gsm in de nieuwe stand weer recht is.
    const nu = schermHoek();
    if (nu !== hoek && Math.abs(helling(e.beta, e.gamma, nu)) < 12) hoek = nu;
    waarde = stuurWaarde(helling(e.beta, e.gamma, hoek));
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
  wissel.addEventListener('pointerdown', (e) => { e.preventDefault(); if (modus === 'kantel') kies('vinger'); else if (sensorOk) kies('kantel'); });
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

  let raf = 0;
  function lus(nu) {
    if (!wiel.isConnected) {
      window.removeEventListener('deviceorientation', opStand);
      window.removeEventListener('devicemotion', opSchok);
      window.removeEventListener('keydown', neer);
      window.removeEventListener('keyup', op);
      return;
    }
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
      if (modus && !n.klaar) input({ a: 'klaar' });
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
