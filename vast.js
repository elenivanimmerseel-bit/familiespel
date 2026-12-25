// Houdt de gsm vast op het spel, zodat een kind er tijdens het spelen niet per ongeluk uit raakt.
// - Android: volledig scherm (geen adresbalk of tabbladen) en rechtop vastgezet. Raakt dat
//   verloren, dan zet de volgende aanraking het terug.
// - iPhone en iPad: de browser laat dat niet toe of sluit het bij vegen, dus daar blijft de balk staan.
// - Overal: de terugknop blijft in het spel, geen zoom, geen menu bij lang duwen, niet vernieuwen door te trekken.
// Uit de browser gaan (thuisknop, melding) kan een webpagina niet tegenhouden. Dat kan enkel de
// gsm zelf: Begeleide toegang (iPhone) of een app vastzetten (Android).

const APPLE = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
const RAND_PX = 24; // vegen vanaf de rand is op iPhone "vorige pagina"
const TERUG_BUFFER = 5; // zoveel keer na elkaar op "terug" duwen blijft zeker in het spel
const HOU_MS = 700;

/* ------------------------------------------------------ volledig scherm */
let vrijDraaien = false; // in de race mag het scherm meedraaien, stuur.js rekent daarop
function draaislot() {
  const o = window.screen && screen.orientation;
  if (!o || !document.fullscreenElement) return;
  try {
    if (vrijDraaien) o.unlock();
    else if (o.lock) o.lock('portrait').catch(() => {});
  } catch (e) {}
}
function volledig() {
  const el = document.documentElement;
  if (APPLE || document.fullscreenElement || !el.requestFullscreen) return;
  try { Promise.resolve(el.requestFullscreen({ navigationUI: 'hide' })).then(draaislot, () => {}); } catch (e) {}
}
export function magDraaien(ja) {
  if (vrijDraaien === ja) return;
  vrijDraaien = ja;
  draaislot();
}

/* ----------------------------------------------------------- terugknop */
// Elke "terug" neemt één stapje van deze buffer in plaats van de pagina te verlaten.
// Browsers tellen zulke stapjes enkel na een aanraking, daarom vullen we hier telkens aan.
function vulTerug() {
  try {
    for (let n = (history.state && history.state.vast) || 0; n < TERUG_BUFFER; n++) history.pushState({ vast: n + 1 }, '');
  } catch (e) {}
}

export function zetVast() {
  document.addEventListener('pointerup', (e) => {
    vulTerug();
    if (e.pointerType === 'touch') volledig(); // niet met de muis, om op de laptop te testen
  }, { capture: true });

  const nee = (e) => e.preventDefault();
  for (const n of ['contextmenu', 'dragstart', 'selectstart', 'gesturestart', 'gesturechange']) document.addEventListener(n, nee);
  if (APPLE) {
    document.addEventListener('touchstart', (e) => {
      const x = e.touches[0].clientX;
      if (x > RAND_PX && x < window.innerWidth - RAND_PX) return;
      // knoppen en lijsten waar je door schuift blijven gewoon werken
      if (e.cancelable && !e.target.closest('button, .pick, .lobby')) e.preventDefault();
    }, { passive: false });
  }
}

/* -------------------------------------------------------- knop inhouden */
// Voor knoppen waarmee je van scherm of besturing wisselt: even inhouden, zodat een
// kind er niet per ongeluk op duwt. Kort tikken laat de knop schudden.
export function onHou(el, fn) {
  let id = null;
  let timer = null;
  el.classList.add('hou');
  const stop = () => { clearTimeout(timer); id = null; el.classList.remove('in'); };
  el.addEventListener('pointerdown', (e) => {
    if (id !== null) return;
    e.preventDefault();
    id = e.pointerId;
    try { el.setPointerCapture(id); } catch (err) {}
    el.classList.remove('nope');
    el.classList.add('in');
    timer = setTimeout(() => { stop(); if (el.isConnected) fn(); }, HOU_MS);
  });
  el.addEventListener('pointerup', (e) => { if (e.pointerId === id) { stop(); el.classList.add('nope'); } });
  el.addEventListener('pointercancel', (e) => { if (e.pointerId === id) stop(); });
}
