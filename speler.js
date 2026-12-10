// De gsm als controller. Toont wat het grote scherm vraagt (een "view").
import { createClient, randomId, isLocal } from './net.js';
import { CHARACTERS, CHAR, avatarSVG, gameIconSVG, starsRow, ICONS } from './art.js';
import { unlockAudio, sfx } from './sound.js';

const $ = (s) => document.querySelector(s);
const app = $('#app');
const code = new URLSearchParams(location.search).get('k') || '';

// Vaste id per tabblad, zodat je na herladen of slaapstand dezelfde speler blijft.
// (Per tabblad, zodat je om te testen meerdere spelers in één browser kan openen.)
const store = sessionStorage;
let pid = store.getItem('fennespel-pid');
if (!pid) { pid = randomId(); store.setItem('fennespel-pid', pid); }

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

function onTap(el, fn) {
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); fn(e); });
}

function render(v) {
  if ((v.screen === 'button' || v.screen === 'choice') && (!view || view.screen !== v.screen)) { buzz([120, 60, 120]); sfx.ding(); }
  view = v;
  document.body.style.setProperty('--pc', v.char ? CHAR[v.char].color : '#ff7a1a');
  // Niet opnieuw tekenen als er niets wezenlijks veranderde (knoppen blijven dan "warm").
  const key = JSON.stringify(v);
  if (key === lastKey) return;
  lastKey = key;
  const fn = SCREENS[v.screen] || SCREENS.watch;
  fn(v);
}

const me = (v, cls = '') => `<div class="me ${cls}">${avatarSVG(v.char)}</div>`;
const swapBtn = () => `<button class="swap" id="swap">${ICONS.swap}</button>`;
const bindSwap = () => { const b = $('#swap'); if (b) onTap(b, () => { buzz(); send({ t: 'unpick' }); }); };

const SCREENS = {
  pick(v) {
    app.className = 'pick';
    app.innerHTML = `<div class="grid">${CHARACTERS.map((c) => `
      <button class="char ${v.taken.includes(c.id) ? 'taken' : ''}" data-c="${c.id}" style="--cc:${c.color}">${avatarSVG(c)}</button>`).join('')}</div>`;
    for (const b of app.querySelectorAll('.char:not(.taken)')) onTap(b, () => {
      buzz(40);
      sfx.join();
      b.classList.add('chosen');
      send({ t: 'pick', char: b.dataset.c });
    });
  },
  lobby(v) {
    app.className = 'lobby';
    app.innerHTML = `${swapBtn()}${me(v)}
      <div class="games">${v.games.map((g) => `
        <button class="g ${g.ready ? '' : 'sleeping'} ${v.vote === g.id ? 'on' : ''}" data-g="${g.id}">
          ${gameIconSVG(g.id, g.family)}
          ${g.ready ? '' : `<span class="z">${ICONS.sleep}</span>`}
          ${v.vote === g.id ? `<span class="ok">${ICONS.check}</span>` : ''}
        </button>`).join('')}</div>`;
    bindSwap();
    for (const b of app.querySelectorAll('.g:not(.sleeping)')) onTap(b, () => { buzz(30); sfx.vote(); send({ t: 'vote', game: b.dataset.g }); });
    for (const b of app.querySelectorAll('.g.sleeping')) onTap(b, () => { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); });
  },
  watch(v) {
    app.className = 'watch';
    app.innerHTML = `${me(v, 'small')}<div class="look">${ICONS.tv}</div>`;
  },
  // Algemene grote knop (piñata en later andere tik-spellen)
  button(v) {
    app.className = 'button';
    const left = v.left != null ? `<div class="left">${Array.from({ length: v.left }, () => '<i></i>').join('')}</div>` : '';
    app.innerHTML = `${me(v, 'small')}<button class="big" id="big">${ICONS[v.icon] || ICONS.play}</button>${left}`;
    const big = $('#big');
    onTap(big, () => {
      buzz(30);
      sfx.tap();
      big.classList.remove('hit'); void big.offsetWidth; big.classList.add('hit');
      send({ t: 'input', a: 'tap' });
    });
  },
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

const client = createClient(code, {
  message(msg) { if (msg.t === 'view') render(msg.v); },
  status,
});
client.onOpen = (raw) => raw({ t: 'hello', pid });

if (!code) {
  app.className = 'watch';
  app.innerHTML = `<div class="look">${ICONS.tv}</div>`;
}
$('#netdot').innerHTML = '';
