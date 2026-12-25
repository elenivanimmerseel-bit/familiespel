// De gsm als controller. Toont wat het grote scherm vraagt (een "view").
import { createClient, randomId, store, isLocal } from './net.js';
import { CHARACTERS, CHAR, avatarSVG, gameIconSVG, starsRow, ICONS } from './art.js';
import { unlockAudio, sfx } from './sound.js';
import { wiens } from './games.js';
import { stuurScherm } from './stuur.js';
import { uitlegSVG } from './uitleg.js';
import { haalZin, zegZin, stopZin } from './stem/stem.js';
import { slingScreen } from './katapult.js';
import { zetVast, magDraaien, onHou } from './vast.js';
import { SPEUR } from './kasteel/gsm.js';
import { veegScherm, springScherm, visScherm, doeScherm } from './gebaren.js';

const $ = (s) => document.querySelector(s);
const app = $('#app');
const params = new URLSearchParams(location.search);
const code = params.get('k') || '';

// Vaste id, zodat je na herladen, slaapstand of opnieuw scannen dezelfde speler blijft en
// meteen terug in je spel zit. Bij het testen op de laptop (klik op de QR-code, of ?local=1)
// geldt de id enkel per tabblad, zodat je meerdere spelers in één browser kan openen.
const perTabblad = params.has('extra') || isLocal();
const KAART_KEY = 'feestspel-gsm';
const sleutel = `${code}-${params.get('s') || ''}`; // hoort bij één groot scherm
function onthoudenPid() {
  try {
    const k = JSON.parse(localStorage.getItem(KAART_KEY));
    return k && k.sleutel === sleutel ? k.pid : null;
  } catch (e) { return null; }
}
const pid = store.get('feestspel-pid') || (!perTabblad && onthoudenPid()) || randomId();
store.set('feestspel-pid', pid);
if (!perTabblad) try { localStorage.setItem(KAART_KEY, JSON.stringify({ sleutel, pid })); } catch (e) {}

// schermen waarop de speler iets moet doen: die melden zich met een trilling en een belletje
const AAN_DE_BEURT = ['button', 'choice', 'sling', 'veeg', 'spring', 'vis', 'doe', 'k_kaart', 'k_verdacht'];
let view = null;
let lastKey = '';

const buzz = (ms = 25) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
const send = (msg) => client.send(msg);

// Scherm wakker houden waar dat kan.
let wakeLock = null;
async function keepAwake() {
  try { if ('wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.onrelease = () => (wakeLock = null); } } catch (e) {}
}
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && keepAwake());
document.addEventListener('pointerdown', () => { unlockAudio(); keepAwake(); }, { capture: true });
zetVast();

function onTap(el, fn) {
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); fn(e); });
}

// Rustig tikken, voor de keuzeschermen: telt pas bij het loslaten, en niet als de
// vinger schoof (scrollen) of als het scherm net veranderde (doortikken).
// Spelknoppen gebruiken onTap, die reageren meteen.
const SCHUIF_PX = 14;
const RUST_MS = 450;
let rustTot = 0;
const evenRust = () => { rustTot = performance.now() + RUST_MS; };
function onCalmTap(el, fn) {
  let start = null;
  el.addEventListener('pointerdown', (e) => {
    if (performance.now() >= rustTot) start = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  el.addEventListener('pointermove', (e) => {
    if (start && e.pointerId === start.id && Math.hypot(e.clientX - start.x, e.clientY - start.y) > SCHUIF_PX) start = null;
  });
  el.addEventListener('pointercancel', () => { start = null; });
  el.addEventListener('pointerup', (e) => {
    const ok = start && e.pointerId === start.id && performance.now() >= rustTot;
    start = null;
    if (ok) { unlockAudio(); fn(e); }
  });
}

// Tussenkaart over het hele scherm: eerst kijken, dan pas bevestigen of terug.
const kaart = document.createElement('div');
kaart.className = 'kaart';
kaart.hidden = true;
document.body.appendChild(kaart);
let kaartVoor = null; // { screen, id } waarvoor de kaart openstaat

function openKaart(voor, html, { color, luister, ja }) {
  kaartVoor = voor;
  kaart.style.setProperty('--pc', color);
  kaart.innerHTML = `${html}
    <div class="knoppen">
      <button class="terug">${ICONS.terug}</button>
      <button class="ja">${ICONS.check}</button>
      ${luister ? `<button class="luister">${ICONS.speaker}</button>` : ''}
    </div>`;
  kaart.hidden = false;
  evenRust();
  onCalmTap(kaart.querySelector('.terug'), () => { buzz(); sfx.tap(); sluitKaart(); });
  onCalmTap(kaart.querySelector('.ja'), () => { buzz(40); sluitKaart(); ja(); });
  if (luister) onCalmTap(kaart.querySelector('.luister'), luister);
}
function sluitKaart() {
  if (!kaartVoor) return;
  kaartVoor = null;
  kaart.hidden = true;
  kaart.innerHTML = '';
  stopZin();
  evenRust();
}

function render(v) {
  if (AAN_DE_BEURT.includes(v.screen) && (!view || view.screen !== v.screen)) { buzz([120, 60, 120]); sfx.ding(); }
  if (!view || view.screen !== v.screen) evenRust();
  // Kaart sluiten als het scherm wisselt, of als iemand anders net dat figuurtje koos.
  if (kaartVoor && (kaartVoor.screen !== v.screen || (v.taken && v.taken.includes(kaartVoor.id)))) sluitKaart();
  view = v;
  magDraaien(v.screen === 'stuur');
  document.body.style.setProperty('--pc', v.char ? CHAR[v.char].color : '#ff7a1a');
  // Niet opnieuw tekenen als er niets wezenlijks veranderde (knoppen blijven dan "warm").
  const key = JSON.stringify(v);
  if (key === lastKey) return;
  lastKey = key;
  const fn = SCREENS[v.screen] || (SPEUR[v.screen] ? (w) => SPEUR[w.screen](app, w, { send, buzz }) : SCREENS.watch);
  fn(v);
}

const me = (v, cls = '') => `<div class="me ${cls}">${avatarSVG(v.char)}</div>`;
const swapBtn = () => `<button class="swap" id="swap">${ICONS.swap}</button>`;
const bindSwap = () => { const b = $('#swap'); if (b) onHou(b, () => { buzz(); send({ t: 'unpick' }); }); };

const SCREENS = {
  pick(v) {
    app.className = 'pick';
    app.innerHTML = `<div class="grid">${CHARACTERS.map((c) => `
      <button class="char ${v.taken.includes(c.id) ? 'taken' : ''}" data-c="${c.id}" style="--cc:${c.color}">${avatarSVG(c)}</button>`).join('')}</div>`;
    for (const b of app.querySelectorAll('.char:not(.taken)')) onCalmTap(b, () => {
      const id = b.dataset.c;
      buzz();
      sfx.tap();
      openKaart({ screen: 'pick', id }, `<div class="figuur">${avatarSVG(id, { mood: 'joy' })}</div>`, {
        color: CHAR[id].color,
        ja() { sfx.join(); b.classList.add('chosen'); send({ t: 'pick', char: id }); },
      });
    });
  },
  lobby(v) {
    app.className = 'lobby';
    app.innerHTML = `${swapBtn()}${me(v)}
      <div class="games">${v.games.map((g) => `
        <button class="g ${g.ready ? '' : 'sleeping'} ${v.vote === g.id ? 'on' : ''}" data-g="${g.id}">
          ${gameIconSVG(g.id, g.family)}
          <span class="bord">${wiens(g.id)}</span>
          ${g.ready ? '' : `<span class="z">${ICONS.sleep}</span>`}
          ${v.vote === g.id ? `<span class="ok">${ICONS.check}</span>` : ''}
        </button>`).join('')}</div>`;
    bindSwap();
    for (const b of app.querySelectorAll('.g:not(.sleeping)')) onCalmTap(b, () => {
      const id = b.dataset.g;
      buzz();
      sfx.tap();
      haalZin(`${id}_gsm`); // alvast ophalen
      openKaart({ screen: 'lobby', id }, `<span class="bord">Het spel van ${wiens(id)}</span>${uitlegSVG(id, v.char)}`, {
        color: CHAR[v.char].color,
        luister() { buzz(); zegZin(`${id}_gsm`); },
        // Opnieuw stemmen op hetzelfde spel zou de stem wissen, dus dan niets sturen.
        ja() { sfx.vote(); if (v.vote !== id) send({ t: 'vote', game: id }); },
      });
    });
    for (const b of app.querySelectorAll('.g.sleeping')) onCalmTap(b, () => { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); });
  },
  watch(v) {
    app.className = 'watch';
    app.innerHTML = `${me(v, 'small')}<div class="look">${ICONS.tv}</div>`;
  },
  // gsm als fietsstuur (race door het dorp)
  stuur(v) { stuurScherm(app, v, { buzz, send }); },
  // Algemene grote knop (piñata en later andere tik-spellen)
  button(v) {
    app.className = 'button';
    const uit = v.uit ? `<div class="uit ${v.uit.raak ? 'raak' : 'mis'}">${ICONS[v.uit.raak ? 'raak' : 'mis']}</div>` : '';
    const left = v.left != null ? `<div class="left">${Array.from({ length: v.left }, () => '<i></i>').join('')}</div>` : '';
    app.innerHTML = `${me(v, 'small')}<button class="big" id="big">${ICONS[v.icon] || ICONS.play}${uit}</button>${left}`;
    const big = $('#big');
    if (v.uit && v.uit.raak) buzz([80, 40, 120]);
    onTap(big, () => {
      buzz(30);
      sfx.tap();
      big.classList.remove('hit'); void big.offsetWidth; big.classList.add('hit');
      send({ t: 'input', a: 'tap' });
    });
  },
  // katapult: slepen, mikken en loslaten (eendjes)
  sling(v) {
    slingScreen(app, v, { me: me(v, 'small'), send, buzz });
  },
  // eigen beweging per spel, zie gebaren.js
  veeg(v) { veegScherm(app, v, { me: me(v, 'small'), send, buzz }); },
  spring(v) { springScherm(app, v, { me: me(v, 'small'), send, buzz }); },
  vis(v) { visScherm(app, v, { me: me(v, 'small'), send, buzz }); },
  doe(v) { doeScherm(app, v, { me: me(v, 'small'), send, buzz }); },
  // twee plaatjes, kies er één (sprookje)
  choice(v) {
    app.className = 'choice' + (v.vote != null ? ' voted' : '');
    app.innerHTML = `${me(v, 'small')}<div class="opts">${v.opts.map((o, i) => `<button class="opt ${v.vote === i ? 'on' : ''}" data-i="${i}">${ICONS[o] || ''}</button>`).join('')}</div>`;
    for (const b of app.querySelectorAll('.opt')) onTap(b, () => { buzz(40); sfx.vote(); send({ t: 'input', a: 'pick', v: +b.dataset.i }); });
  },
  wait(v) {
    app.className = 'wait';
    app.innerHTML = `${me(v, 'small')}
      <div class="turn">${v.who ? avatarSVG(v.who) : ''}<div class="dots">${ICONS.hourglass}</div></div>
      <div class="look">${ICONS.tv}</div>`;
  },
  result(v) {
    app.className = 'result';
    app.innerHTML = `${me(v, 'joy')}${v.score != null ? `<div class="score">${starsRow(v.score)}</div>` : ''}<div class="look">${ICONS.tv}</div>`;
    app.querySelector('.me').innerHTML = avatarSVG(v.char, { mood: 'joy' });
    buzz([60, 60, 60]);
  },
};

function status(s) {
  document.body.dataset.net = s;
  if (s !== 'online') lastKey = '';
}

const client = createClient(code, params.get('s'), {
  message(msg) { if (msg.t === 'view') render(msg.v); },
  status,
});
// Na opnieuw scannen staat het vorige tabblad soms nog open op de achtergrond, met dezelfde id.
// Enkel het tabblad dat je ziet, meldt zich aan.
const inBeeld = () => perTabblad || document.visibilityState === 'visible';
client.onOpen = (raw) => { if (inBeeld()) raw({ t: 'hello', pid }); };
document.addEventListener('visibilitychange', () => { if (inBeeld()) send({ t: 'hello', pid }); });

if (!code) {
  app.className = 'watch';
  app.innerHTML = `<div class="look">${ICONS.tv}</div>`;
}
$('#netdot').innerHTML = '';
