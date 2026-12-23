// Gsm-schermen met een eigen beweging per spel:
//   veeg   : hard over het scherm vegen om te slaan (piñata)
//   spring : ingedrukt houden en loslaten om te springen (skiën)
//   vis    : haakje laten zakken door te slepen, dan rondjes draaien (vissen)
//   doe    : wrijven, zwaaien of vasthouden (sprookje); gewoon tikken telt ook
// Elk scherm krijgt (app, v, tools) met tools = { me, buzz, send }.
import { ICONS } from './art.js';
import { sfx } from './sound.js';
import { HAND } from './katapult.js';

const SEND_MS = 100; // hoogstens 10 berichten per seconde, de tv maakt het vloeiend
const hand = `<svg class="gb-hand" viewBox="-40 -10 80 90">${HAND}</svg>`;
const kant = () => Math.min(window.innerWidth, window.innerHeight) || 1;
const input = (a, extra) => Object.assign({ t: 'input', a }, extra);
const afgerond = (x) => Math.round(x * 1000) / 1000;
const rondjes = (n) => {
  let s = '';
  for (let i = 0; i < n; i++) s += '<i></i>';
  return s;
};

// Staat dit scherm er al? Dan alleen het aantal beurten bijwerken, want de
// speler kan midden in een beweging zitten.
function bestaand(app, soort, v) {
  const box = app.querySelector('.gebaar');
  if (!box || box.dataset.soort !== soort || box.dataset.char !== v.char) return null;
  const left = box.querySelector('.left');
  if (left) left.innerHTML = rondjes(v.left);
  return box;
}
function nieuw(app, soort, v, tools, inhoud) {
  app.className = 'gebaren';
  app.innerHTML = `<div class="gebaar hint gb-${soort}" data-soort="${soort}" data-char="${v.char}">
    <div class="gb-kop">${tools.me}${v.left != null ? `<div class="left">${rondjes(v.left)}</div>` : ''}</div>
    <div class="gb-vlak">${inhoud}</div></div>`;
  return app.querySelector('.gebaar');
}

// Volgt één vinger. neer(p), sleep(p), los(p) krijgen { x, y } op het scherm;
// weg() komt als het toestel de aanraking afbreekt.
function volgVinger(box, { neer, sleep, los, weg }) {
  let id = null;
  const punt = (e) => ({ x: e.clientX, y: e.clientY });
  box.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (id !== null) return;
    id = e.pointerId;
    try { box.setPointerCapture(id); } catch (err) {}
    neer(punt(e));
  });
  box.addEventListener('pointermove', (e) => { if (e.pointerId === id && sleep) sleep(punt(e)); });
  box.addEventListener('pointerup', (e) => { if (e.pointerId === id) { id = null; los(punt(e)); } });
  box.addEventListener('pointercancel', (e) => { if (e.pointerId === id) { id = null; (weg || los)(punt(e)); } });
}

/* ------------------------------------------------------------ piñata */
export function veegScherm(app, v, tools) {
  if (bestaand(app, 'veeg', v)) return;
  const box = nieuw(app, 'veeg', v, tools, `<div class="gb-stok">${ICONS.stick}</div>${hand}`);
  const stok = box.querySelector('.gb-stok');
  let spoor = [];
  const volg = (p) => {
    const t = Date.now();
    spoor.push({ x: p.x, y: p.y, t });
    while (spoor.length > 2 && t - spoor[0].t > 140) spoor.shift(); // alleen het laatste stukje telt
    const r = stok.parentNode.getBoundingClientRect();
    stok.style.transform = `translate(${(p.x - r.left - r.width / 2) * 0.6}px, ${(p.y - r.top - r.height / 2) * 0.6}px)`;
  };
  const klaar = () => { spoor = []; stok.style.transform = ''; };
  volgVinger(box, {
    neer(p) { box.classList.remove('hint'); volg(p); },
    sleep: volg,
    los(p) {
      volg(p);
      const a = spoor[0], b = spoor[spoor.length - 1];
      const weg = Math.hypot(b.x - a.x, b.y - a.y) / kant();
      const snel = weg / Math.max(0.02, (b.t - a.t) / 1000); // schermbreedtes per seconde
      klaar();
      if (weg < 0.08) { box.classList.add('hint'); return; } // te kort: nog eens voordoen
      const k = afgerond(Math.max(0, Math.min(1, (snel - 0.8) / 4)));
      tools.send(input('slag', { k }));
      tools.buzz(25 + 45 * k);
      sfx.whoosh();
      box.classList.remove('raak');
      void box.offsetWidth;
      box.classList.add('raak');
    },
    weg: klaar,
  });
}

/* ------------------------------------------------------------ skiën */
const LAAD_MS = 600; // zo lang inhouden geeft de hoogste sprong
export function springScherm(app, v, tools) {
  if (bestaand(app, 'spring', v)) return;
  const box = nieuw(app, 'spring', v, tools, `
    <div class="gb-knop"><svg class="gb-ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" pathLength="100"/></svg>${ICONS.jump}</div>${hand}`);
  let sinds = 0;
  const stop = () => box.classList.remove('laadt');
  volgVinger(box, {
    neer() {
      sinds = Date.now();
      box.classList.remove('hint');
      box.classList.add('laadt');
      tools.buzz(15);
      tools.send(input('laad'));
    },
    los() {
      stop();
      const k = afgerond(Math.min(1, (Date.now() - sinds) / LAAD_MS));
      tools.send(input('spring', { k }));
      tools.buzz(25 + 30 * k);
      sfx.tap();
    },
    weg() { stop(); tools.send(input('los')); },
  });
}

/* ------------------------------------------------------------ vissen */
const HAAK = '<path d="M50 0 V30 a12 12 0 0 1 -24 0 l-6 7" fill="none" stroke="#7d8790" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M28 36 q-9 10 0 18 q9 8 0 16" fill="none" stroke="#ff7aa8" stroke-width="8" stroke-linecap="round"/>';
const MOLEN = `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="90" fill="#fff" stroke="var(--pc)" stroke-width="12"/><circle cx="100" cy="100" r="46" fill="var(--pc)"/>
  <path d="M100 100 L100 28" stroke="#5a4636" stroke-width="16" stroke-linecap="round"/><circle cx="100" cy="100" r="13" fill="#5a4636"/><circle cx="100" cy="28" r="21" fill="#a5713b" stroke="#5a4636" stroke-width="6"/></svg>`;
export function visScherm(app, v, tools) {
  let box = bestaand(app, 'vis', v);
  if (!box) box = maakVis(app, v, tools);
  box._beet(!!v.beet);
}
function maakVis(app, v, tools) {
  const box = nieuw(app, 'vis', v, tools, `
    <div class="gb-water"><div class="gb-lijn"></div><svg class="gb-haak" viewBox="0 0 70 76">${HAAK}</svg>${hand}</div>
    <div class="gb-molen">${MOLEN}</div>`);
  const water = box.querySelector('.gb-water');
  const molen = box.querySelector('.gb-molen');
  let beet = false;
  let diep = 0, begin = null; // 0 = boven, 1 = bodem
  let hoek = null, stand = 0, toeren = 0, klik = 0;
  let timer = null, laatst = -1;

  const teken = () => water.style.setProperty('--diep', diep);
  function stuur() {
    timer = null;
    if (beet) {
      if (toeren > 0.01) tools.send(input('draai', { v: afgerond(toeren) }));
      toeren = 0;
    } else if (afgerond(diep) !== laatst) {
      laatst = afgerond(diep);
      tools.send(input('diep', { v: laatst }));
    }
  }
  const plan = () => { if (!timer) timer = setTimeout(stuur, SEND_MS); };
  const hoekVan = (p) => {
    const r = molen.getBoundingClientRect();
    return Math.atan2(p.y - r.top - r.height / 2, p.x - r.left - r.width / 2);
  };

  box._beet = (nu) => {
    if (nu === beet) return;
    beet = nu;
    clearTimeout(timer);
    timer = null;
    diep = 0; laatst = -1; begin = null; hoek = null; toeren = 0;
    teken();
    box.classList.toggle('beet', beet);
    if (beet) box.classList.add('hint'); // de molen draait zelf voor tot je hem vastpakt
    if (beet) { tools.buzz([60, 40, 60, 40, 120]); sfx.ding(); }
  };
  volgVinger(box, {
    neer(p) {
      box.classList.remove('hint');
      if (beet) hoek = hoekVan(p);
      else begin = { y: p.y, diep };
    },
    sleep(p) {
      if (beet) {
        const h = hoekVan(p);
        if (hoek !== null) {
          let d = h - hoek;
          if (d > Math.PI) d -= 2 * Math.PI;
          if (d < -Math.PI) d += 2 * Math.PI;
          stand += d;
          toeren += Math.abs(d) / (2 * Math.PI); // allebei de kanten zijn goed
          klik += Math.abs(d);
          if (klik > 1) { klik = 0; tools.buzz(8); sfx.tick(); }
          molen.style.transform = `rotate(${stand}rad)`;
        }
        hoek = h;
      } else if (begin) {
        diep = Math.max(0, Math.min(1, begin.diep + (p.y - begin.y) / (water.clientHeight * 0.72)));
        teken();
      }
      plan();
    },
    los() { begin = null; hoek = null; },
  });
  return box;
}

/* ------------------------------------------------------------ sprookje */
// Welke kant wijst het voorbeeldhandje? Elke beweging telt, ook tikken.
const WIJZE = { wolf: 'op', vleermuis: 'heen', lied: 'heen', veer: 'heen', blaas: 'heen', knuffel: 'hou' };
const STAP = 0.2; // zoveel schermbreedte wrijven telt als één keer helpen
const STAP_MS = 130;
export function doeScherm(app, v, tools) {
  const box0 = bestaand(app, 'doe', v);
  if (box0 && box0.dataset.icon === v.icon) return;
  const box = nieuw(app, 'doe', v, tools, `<div class="gb-ding">${ICONS[v.icon] || ICONS.play}</div>${hand}`);
  box.dataset.icon = v.icon;
  box.classList.add('gb-' + (WIJZE[v.icon] || 'heen'));
  const ding = box.querySelector('.gb-ding');
  let vorig = null, begin = null, weg = 0, laatst = 0, hou = null;
  const help = () => {
    laatst = Date.now();
    weg = 0;
    tools.buzz(20);
    sfx.tap();
    tools.send(input('tap'));
  };
  const stop = () => { clearInterval(hou); vorig = null; ding.style.transform = ''; ding.classList.remove('vast'); };
  volgVinger(box, {
    neer(p) {
      box.classList.remove('hint');
      begin = p;
      vorig = p;
      ding.classList.add('vast');
      help();
      // een knuffel hou je gewoon vast
      if (WIJZE[v.icon] === 'hou') hou = setInterval(() => { if (box.isConnected) help(); else clearInterval(hou); }, 350);
    },
    sleep(p) {
      if (!vorig) return;
      weg += Math.hypot(p.x - vorig.x, p.y - vorig.y) / kant();
      vorig = p;
      ding.style.transform = `translate(${p.x - begin.x}px, ${p.y - begin.y}px) rotate(${(p.x - begin.x) * 0.12}deg)`;
      if (weg >= STAP && Date.now() - laatst >= STAP_MS) help();
    },
    los: stop,
  });
}
