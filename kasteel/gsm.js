// Speurspel in het kasteel, de schermen op de gsm: kamer kiezen, zaklamp, iets opendoen, verdachten wegstrepen.
// Elk scherm krijgt (app, v, { send, buzz }).
import { KAMERS } from './kamers.js';
import { TEKENS, VERDACHT, SLEUTEL, LOEP, teken, figuur, inhoud, kamer, open } from './delen.js';

const SEND_MS = 100; // hoogstens 10 berichten per seconde
const HAND = '<svg class="kg-hand" viewBox="-30 -14 80 90"><path d="M-9 4 V-2 a9 9 0 0 1 18 0 V26 l22 5 q12 3 11 16 l-3 28 q-2 12 -14 12 H8 q-9 0 -14 -8 L-24 52 q-5 -9 3 -13 q6 -3 12 4 Z" fill="#ffd9b8" stroke="#8a5a3c" stroke-width="4" stroke-linejoin="round"/></svg>';
const TUIG = { sleutel: SLEUTEL, loep: LOEP };
const stuur = (send, a, x) => send(Object.assign({ t: 'input', a }, x));

function volg(el, { neer, sleep, los }) {
  let id = null;
  el.addEventListener('pointerdown', (e) => { if (id !== null) return; e.preventDefault(); id = e.pointerId; try { el.setPointerCapture(id); } catch (x) {} neer(e); });
  el.addEventListener('pointermove', (e) => { if (e.pointerId === id) sleep(e); });
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, (e) => { if (e.pointerId === id) { id = null; los(e); } });
}

function zak(box, tas) {
  if (tas) box.querySelector('.kg-zak').innerHTML = TUIG[tas];
  box.classList.toggle('heeft', !!tas);
}

/* zaklamp: de vinger verschuift het licht, zoals op het muisvlak van een laptop */
export function lampScherm(app, v, { send }) {
  const er = app.querySelector('.kg-lamp');
  if (er) { zak(er, v.tas); return; }
  app.className = 'kg';
  app.innerHTML = `<div class="kg-lamp hint "><div class="kg-licht"></div>${HAND}<div class="kg-zak"></div></div>`;
  const box = app.querySelector('.kg-lamp'), licht = app.querySelector('.kg-licht');
  zak(box, v.tas);
  let { x, y } = v, vorig = null, timer = null;
  const gaat = () => { timer = null; if (box.isConnected) stuur(send, 'lamp', { x: +x.toFixed(3), y: +y.toFixed(3) }); };
  volg(box, {
    neer(e) { box.classList.remove('hint'); vorig = e; zet(e); },
    sleep(e) {
      const s = 1.5 / box.clientWidth;
      x = Math.max(0, Math.min(1, x + (e.clientX - vorig.clientX) * s));
      y = Math.max(0, Math.min(1, y + (e.clientY - vorig.clientY) * s * 16 / 9));
      vorig = e; zet(e);
      if (!timer) timer = setTimeout(gaat, SEND_MS);
    },
    los() { box.classList.remove('vast'); },
  });
  function zet(e) {
    const r = box.getBoundingClientRect();
    box.classList.add('vast');
    licht.style.transform = `translate(${e.clientX - r.left}px, ${e.clientY - r.top}px)`;
  }
}

/* iets opendoen: elk ding heeft zijn eigen gebaar */
const uitsnede = (ding, src, cls, [px, py, pb] = [0, 0, 1600]) => {
  const [x, y, b] = ding.vak;
  return `<img class="${cls}" src="${src}" alt="" draggable="false" style="width:${pb / b * 100}%;left:${(px - x) / b * 100}%;top:${(py - y) / b * 100}%">`;
};
export function dingScherm(app, v, { send, buzz }) {
  const er = app.querySelector('.kg-ding');
  if (er && er.dataset.d === `${v.k}-${v.ding}` && er.dataset.mist === (v.mist || '')) { er._bij(v); return; }
  const D = KAMERS[v.k].dingen[v.ding], kleur = KAMERS[v.k].kleur;
  // dicht = je mist nog iets, poort = de geheime deur met vijf tekens, sleutel = het slot opendraaien
  const doe = v.mist ? 'dicht' : v.poort ? 'poort' : v.met === 'sleutel' && !v.vond ? 'sleutel' : D.doe;
  app.className = 'kg';
  app.innerHTML = `<div class="kg-ding doe-${doe} hint" data-d="${v.k}-${v.ding}" data-mist="${v.mist || ''}">
    <div class="kg-raam"><div class="kg-beeld">${uitsnede(D, kamer(v.k), 'dicht')}${!v.poort && D.plek ? uitsnede(D, open(v.k, v.ding), 'dan', D.plek) : ''}</div>
      ${D.doe === 'wrijf' ? `<div class="kg-as" style="--a:${kleur[0]};--b:${kleur[1]};--c:${kleur[2]}"></div>` : ''}
      ${v.mist === 'loep' ? `<div class="kg-mist">${LOEP}</div>` : ''}
      ${doe === 'sleutel' || v.mist === 'sleutel' ? `<div class="kg-gat">${v.mist ? '' : SLEUTEL}</div>` : ''}
      ${doe === 'poort' ? `<div class="kg-boeken">${Object.keys(TEKENS).map((t, i) => `<button data-t="${t}" style="--k:${['#a8324a', '#2f6db0', '#3f8a55', '#8a5fb8', '#b5752a'][i]}">${teken(t)}</button>`).join('')}</div>` : ''}
      ${doe === 'poort' || doe === 'dicht' ? '' : HAND}<div class="kg-vond"></div></div>
    <button class="kg-terug"><svg viewBox="0 0 100 100"><path d="M62 18 L28 50 L62 82" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>`;
  const box = app.querySelector('.kg-ding'), raam = app.querySelector('.kg-raam');
  let p = 0, begin = null, hoek = null, klaar = !!v.vond, foutNr = v.fout ? v.fout.n : 0;
  const zet = (n) => { p = Math.max(0, Math.min(1, n)); box.style.setProperty('--p', p); if (p >= 1 && !klaar) { klaar = true; buzz([40, 40, 80]); stuur(send, 'open'); } };
  const hoekVan = (e) => { const r = raam.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); };
  box._bij = (n) => {
    if (n.vond) { p = 1; klaar = true; box.style.setProperty('--p', 1); box.classList.add('open'); box.classList.remove('hint'); const h = inhoud(n.vond), el = app.querySelector('.kg-vond'); if (el.innerHTML === '') el.innerHTML = h; }
    if (n.fout && n.fout.n !== foutNr) { foutNr = n.fout.n; const b = app.querySelector(`[data-t="${n.fout.v}"]`); if (b) { b.classList.remove('nee'); void b.offsetWidth; b.classList.add('nee'); } }
  };
  box._bij(v);
  app.querySelector('.kg-terug').addEventListener('click', () => stuur(send, 'terug'));
  if (doe === 'dicht') { buzz([60, 60, 60]); return; }
  if (doe === 'poort') {
    for (const b of app.querySelectorAll('.kg-boeken button')) {
      let y0 = 0;
      volg(b, {
        neer(e) { y0 = e.clientY; },
        sleep(e) { b.style.transform = `translateY(${Math.max(0, Math.min(60, e.clientY - y0))}px)`; },
        los(e) { b.style.transform = ''; if (e.clientY - y0 > 30) { buzz(30); stuur(send, 'teken', { v: b.dataset.t }); } },
      });
    }
    return;
  }
  volg(raam, {
    neer(e) { box.classList.remove('hint'); begin = { x: e.clientX, y: e.clientY, p }; hoek = hoekVan(e); },
    sleep(e) {
      if (klaar) return;
      const b = raam.clientWidth;
      if (doe === 'opzij') zet(begin.p + Math.abs(e.clientX - begin.x) / (b * 0.6));
      if (doe === 'omlaag') zet(begin.p + Math.max(0, e.clientY - begin.y) / (b * 0.45));
      if (doe === 'wrijf') { zet(p + Math.hypot(e.clientX - begin.x, e.clientY - begin.y) / (b * 4)); begin = { x: e.clientX, y: e.clientY, p }; }
      if (doe === 'draai' || doe === 'sleutel') { let d = hoekVan(e) - hoek; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; hoek = hoekVan(e); zet(p + Math.abs(d) / (2 * Math.PI)); }
    },
    los() { if (!klaar && (doe === 'opzij' || doe === 'omlaag')) zet(0); },
  });
}

/* tijdens de intro: kijk naar de tv. Wie het verhaal al kent, slaat het over door de knop even in te houden. */
export function introScherm(app, v, { send, buzz }) {
  if (app.querySelector('.kg-intro')) return;
  app.className = 'kg';
  app.innerHTML = `<div class="kg-intro"><svg class="kg-tv" viewBox="-60 -50 120 100"><rect x="-52" y="-40" width="104" height="68" rx="10" fill="#ffe28a"/><rect x="-43" y="-31" width="86" height="50" rx="5" fill="#23285a"/><path d="M-24 40 H24" stroke="#ffe28a" stroke-width="9" stroke-linecap="round"/><path d="M12 -20 A17 17 0 1 0 18 8 A14 14 0 1 1 12 -20 Z" fill="#fff6d8"/></svg>
    <button class="kg-verder"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="none" stroke="#fff" stroke-width="8" pathLength="100"/><path d="M28 30 L50 50 L28 70 Z M52 30 L74 50 L52 70 Z" fill="#fff"/></svg></button></div>`;
  const b = app.querySelector('.kg-verder');
  let t = null;
  volg(b, {
    neer() { b.classList.add('in'); t = setTimeout(() => { buzz(40); stuur(send, 'verder'); }, 800); },
    sleep() {},
    los() { b.classList.remove('in'); clearTimeout(t); },
  });
}

/* de plattegrond: welke kamer gaan we in? */
export function kaartScherm(app, v, { send, buzz }) {
  let box = app.querySelector('.kg-kaart');
  if (!box) {
    app.className = 'kg';
    app.innerHTML = `<div class="kg-kaart" data-n="${v.fout ? v.fout.n : 0}">${v.kamers.map((k) => `<button data-k="${k}"><img src="${kamer(k)}" alt="" draggable="false"></button>`).join('')}</div>`;
    box = app.querySelector('.kg-kaart');
    for (const b of box.querySelectorAll('button')) b.addEventListener('click', () => { if (b.classList.contains('gedaan')) return; buzz(30); stuur(send, 'kamer', { v: b.dataset.k }); });
  }
  for (const b of box.querySelectorAll('button')) {
    b.classList.toggle('gedaan', v.gedaan.includes(b.dataset.k));
    if (v.fout && +box.dataset.n !== v.fout.n && v.fout.v === b.dataset.k) { b.classList.remove('nee'); void b.offsetWidth; b.classList.add('nee'); }
  }
  if (v.fout) box.dataset.n = v.fout.n;
}

/* wegstrepen wie het niet geweest kan zijn */
export function verdachtScherm(app, v, { send, buzz }) {
  let box = app.querySelector('.kg-verdacht');
  if (!box) {
    app.className = 'kg';
    app.innerHTML = `<div class="kg-verdacht" data-n="${v.fout ? v.fout.n : 0}"><div class="kg-spoor">${inhoud(v.i)}</div><div class="kg-wie">${VERDACHT.map((w) => `<button data-v="${w}">${figuur(w)}<s></s></button>`).join('')}</div></div>`;
    box = app.querySelector('.kg-verdacht');
    for (const b of box.querySelectorAll('button')) b.addEventListener('click', () => { buzz(25); stuur(send, 'weg', { v: b.dataset.v }); });
  }
  for (const b of box.querySelectorAll('button')) {
    b.classList.toggle('weg', v.weg.includes(b.dataset.v));
    if (v.fout && +box.dataset.n !== v.fout.n && v.fout.v === b.dataset.v) { b.classList.remove('nee'); void b.offsetWidth; b.classList.add('nee'); }
  }
  if (v.fout) box.dataset.n = v.fout.n;
}

export const SPEUR = { k_intro: introScherm, k_kaart: kaartScherm, k_lamp: lampScherm, k_ding: dingScherm, k_verdacht: verdachtScherm };
