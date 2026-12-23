// Gsm-scherm "sling": een katapult. Sleep naar beneden, mik, en laat los.
// De tv krijgt tijdens het slepen steeds de stand door (a: 'aim') en bij het
// loslaten de worp (a: 'throw'). x en y lopen van -1 tot 1: zo ver is het
// elastiek uitgerekt, naar rechts en naar beneden.
import { sfx } from './sound.js';

const REST = { x: 150, y: 112 }; // het zakje in rust
const MAX = 185; // zo ver kan het elastiek uitrekken
const MIN_PULL = 0.18; // korter dan dit is een tik, geen worp
const SEND_MS = 100; // hoogstens 10 berichten per seconde
const RELOAD_MS = 600; // even wachten tot het zakje weer vol is
const DOTS = [1, 2, 3, 4, 5];

const POUCH = `
  <path d="M-30 -12 Q0 -2 30 -12 Q34 24 0 30 Q-34 24 -30 -12 Z" fill="#a5713b" stroke="#6b431c" stroke-width="4" stroke-linejoin="round"/>
  <g fill="#f5c542" stroke="#c99a00" stroke-width="2"><circle cx="-16" cy="-12" r="8"/><circle cx="16" cy="-12" r="8"/><circle cx="-6" cy="-20" r="8"/><circle cx="8" cy="-21" r="8"/><circle cx="0" cy="-10" r="8"/></g>`;

export const HAND = `<path d="M-9 0 V-34 a8 8 0 0 1 16 0 V-12 l18 4 q10 3 9 14 l-3 20 q-2 12 -14 12 H2 q-8 0 -13 -7 L-26 10 q-5 -8 2 -12 q6 -3 11 3 Z" transform="translate(0 34)" fill="#fff" stroke="#444" stroke-width="4" stroke-linejoin="round"/>`;

const seeds = (n) => {
  let s = '';
  for (let i = 0; i < n; i++) s += '<i></i>';
  return s;
};

export function slingScreen(app, v, tools) {
  // Alleen het aantal handjes is veranderd: de katapult zelf laten staan,
  // want misschien is de speler al aan de volgende worp bezig.
  const old = app.querySelector('.slingbox');
  if (old && old.dataset.char === v.char) {
    app.querySelector('.left').innerHTML = seeds(v.left);
    return;
  }

  app.className = 'sling';
  app.innerHTML = `
    <div class="slingbox hint" data-char="${v.char}">
      <div class="slinghead">${tools.me}<div class="left">${seeds(v.left)}</div></div>
      <svg class="slingsvg" viewBox="0 0 300 380">
        <g class="shot" fill="var(--pc)">${DOTS.map((i) => `<circle r="${11 - i}"/>`).join('')}</g>
        <path d="M150 372 V210 Q150 172 100 158 Q84 152 84 112 M150 210 Q150 172 200 158 Q216 152 216 112" fill="none" stroke="#6b431c" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M150 372 V210 Q150 172 100 158 Q84 152 84 112 M150 210 Q150 172 200 158 Q216 152 216 112" fill="none" stroke="#a5713b" stroke-width="21" stroke-linecap="round" stroke-linejoin="round"/>
        <path class="band" fill="none" stroke="var(--pc)" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
        <g class="pouch"><g class="pouchin">${POUCH}</g></g>
        <g class="hand"><g>${HAND}</g></g>
      </svg>
    </div>`;

  const box = app.querySelector('.slingbox');
  const svg = box.querySelector('.slingsvg');
  const band = box.querySelector('.band');
  const pouch = box.querySelector('.pouch');
  const dots = box.querySelectorAll('.shot circle');
  let finger = null; // vinger die aan het slepen is: { id, x, y }
  let pull = { x: 0, y: 0 };
  let aimTimer = null;
  let lastAim = '';
  let notch = 0;
  let readyAt = 0;

  function draw() {
    const x = REST.x + pull.x * MAX;
    const y = REST.y + pull.y * MAX;
    band.setAttribute('d', `M84 108 L${x - 26} ${y} M216 108 L${x + 26} ${y}`);
    pouch.setAttribute('transform', `translate(${x} ${y})`);
    const show = Math.hypot(pull.x, pull.y) >= MIN_PULL;
    for (let i = 0; i < dots.length; i++) {
      // stippen wijzen de kant op waar het graan heen vliegt
      const k = 0.24 * (i + 1);
      dots[i].setAttribute('cx', REST.x - pull.x * MAX * k);
      dots[i].setAttribute('cy', REST.y - 20 - pull.y * MAX * k * 0.55);
      dots[i].setAttribute('opacity', show ? 1 - i * 0.14 : 0);
    }
  }
  draw();

  function setPull(e) {
    const scale = Math.min(svg.clientWidth / 300, svg.clientHeight / 380) || 1;
    let x = (e.clientX - finger.x) / scale / MAX;
    let y = Math.max(0, (e.clientY - finger.y) / scale / MAX); // alleen naar achter trekken
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    pull = { x, y };
    // elastiek voelt strakker: een klein trilletje per stap
    const step = Math.floor(Math.min(1, len) * 5);
    if (step > notch) tools.buzz(8 + step * 3);
    notch = step;
  }
  const packed = (a) => ({ t: 'input', a, x: Math.round(pull.x * 1000) / 1000, y: Math.round(pull.y * 1000) / 1000 });

  function sendAim() {
    aimTimer = null;
    const msg = packed('aim');
    const key = msg.x + ',' + msg.y;
    if (key === lastAim) return;
    lastAim = key;
    tools.send(msg);
  }

  function letGo() {
    clearTimeout(aimTimer);
    aimTimer = null;
    lastAim = '';
    finger = null;
    pull = { x: 0, y: 0 };
    notch = 0;
    box.classList.remove('pulling');
    draw();
  }

  box.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (finger || Date.now() < readyAt) return;
    finger = { id: e.pointerId, x: e.clientX, y: e.clientY };
    try { box.setPointerCapture(e.pointerId); } catch (err) {}
    box.classList.remove('hint');
    box.classList.add('pulling');
    tools.buzz(15);
  });
  box.addEventListener('pointermove', (e) => {
    if (!finger || e.pointerId !== finger.id) return;
    setPull(e);
    draw();
    // de laatste stand gaat altijd door, ook als de vinger plots stilhoudt
    if (!aimTimer) aimTimer = setTimeout(sendAim, SEND_MS);
  });
  box.addEventListener('pointerup', (e) => {
    if (!finger || e.pointerId !== finger.id) return;
    setPull(e);
    if (Math.hypot(pull.x, pull.y) < MIN_PULL) {
      // alleen getikt: het handje toont nog eens hoe het moet
      tools.send({ t: 'input', a: 'cancel' });
      letGo();
      box.classList.add('hint');
      return;
    }
    tools.send(packed('throw'));
    tools.buzz(45);
    sfx.toss();
    readyAt = Date.now() + RELOAD_MS;
    letGo();
    box.classList.remove('reload');
    void box.offsetWidth;
    box.classList.add('reload');
  });
  box.addEventListener('pointercancel', (e) => {
    if (!finger || e.pointerId !== finger.id) return;
    tools.send({ t: 'input', a: 'cancel' });
    letGo();
  });
}
