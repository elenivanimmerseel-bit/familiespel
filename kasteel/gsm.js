// Speurspel in het kasteel, de schermen op de gsm: kamer kiezen, zaklamp, de geheime deur, verdachten wegstrepen.
// Elk scherm krijgt (app, v, { send, buzz }).
import { KAMERS } from './kamers.js';
import { VERDACHT, teken, figuur, inhoud, kamer } from './delen.js';

const SEND_MS = 100; // hoogstens 10 berichten per seconde
const HAND = '<svg class="kg-hand" viewBox="-30 -14 80 90"><path d="M-9 4 V-2 a9 9 0 0 1 18 0 V26 l22 5 q12 3 11 16 l-3 28 q-2 12 -14 12 H8 q-9 0 -14 -8 L-24 52 q-5 -9 3 -13 q6 -3 12 4 Z" fill="#ffd9b8" stroke="#8a5a3c" stroke-width="4" stroke-linejoin="round"/></svg>';
const stuur = (send, a, x) => send(Object.assign({ t: 'input', a }, x));

function volg(el, { neer, sleep, los }) {
  let id = null;
  el.addEventListener('pointerdown', (e) => { if (id !== null) return; e.preventDefault(); id = e.pointerId; try { el.setPointerCapture(id); } catch (x) {} neer(e); });
  el.addEventListener('pointermove', (e) => { if (e.pointerId === id) sleep(e); });
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, (e) => { if (e.pointerId === id) { id = null; los(e); } });
}

/* zaklamp: de vinger verschuift het licht, zoals op het muisvlak van een laptop */
export function lampScherm(app, v, { send }) {
  if (app.querySelector('.kg-lamp')) return;
  app.className = 'kg';
  app.innerHTML = `<div class="kg-lamp hint"><div class="kg-licht"></div>${HAND}</div>`;
  const box = app.querySelector('.kg-lamp'), licht = app.querySelector('.kg-licht');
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

/* de geheime deur: tik op het teken dat je gevonden hebt, of trek het naar beneden */
export function poortScherm(app, v, { send, buzz }) {
  let box = app.querySelector('.kg-ding');
  if (!box) {
    const [x, y, b] = KAMERS[v.k].dingen[v.ding].vak;
    app.className = 'kg';
    app.innerHTML = `<div class="kg-ding doe-poort" data-n="${v.fout ? v.fout.n : 0}">
      <div class="kg-raam"><div class="kg-beeld"><img src="${kamer(v.k)}" alt="" draggable="false" style="width:${1600 / b * 100}%;left:${-x / b * 100}%;top:${-y / b * 100}%"></div>
        <div class="kg-boeken">${v.tekens.map((t, i) => `<button data-t="${t}" style="--k:${['#a8324a', '#2f6db0', '#3f8a55'][i]}">${teken(t)}</button>`).join('')}</div></div>
      <button class="kg-terug"><svg viewBox="0 0 100 100"><path d="M62 18 L28 50 L62 82" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>`;
    box = app.querySelector('.kg-ding');
    box.querySelector('.kg-terug').addEventListener('click', () => stuur(send, 'terug'));
    for (const k of box.querySelectorAll('.kg-boeken button')) {
      let y0 = 0;
      volg(k, {
        neer(e) { y0 = e.clientY; },
        sleep(e) { k.style.transform = `translateY(${Math.max(0, Math.min(60, e.clientY - y0))}px)`; },
        los(e) { k.style.transform = ''; if (e.type === 'pointerup') { buzz(30); stuur(send, 'teken', { v: k.dataset.t }); } },
      });
    }
  }
  if (v.fout && +box.dataset.n !== v.fout.n) {
    box.dataset.n = v.fout.n;
    const k = box.querySelector(`[data-t="${v.fout.v}"]`);
    if (k) { k.classList.remove('nee'); void k.offsetWidth; k.classList.add('nee'); }
  }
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
    b.classList.toggle('hulp', v.hulp.includes(b.dataset.v));
    if (v.fout && +box.dataset.n !== v.fout.n && v.fout.v === b.dataset.v) { b.classList.remove('nee'); void b.offsetWidth; b.classList.add('nee'); }
  }
  if (v.fout) box.dataset.n = v.fout.n;
}

export const SPEUR = { k_intro: introScherm, k_kaart: kaartScherm, k_lamp: lampScherm, k_ding: poortScherm, k_verdacht: verdachtScherm };
