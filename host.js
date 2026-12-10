// Het grote scherm: startscherm, stemrad, spellen starten, scores.
import { createHost } from './net.js';
import { CHAR, CHARACTERS, avatarSVG, gameIconSVG, starsRow, starSVG, ICONS } from './art.js';
import { GAMES, GAME } from './games.js';
import { unlockAudio, sfx, startMusic, stopMusic } from './sound.js';
import { storage } from './storage.js';

const $ = (s) => document.querySelector(s);
const RESULTS_MS = 10000;

const state = {
  players: new Map(), // pid -> { pid, cid, char, online, vote }
  cidToPid: new Map(),
  scores: JSON.parse(sessionStorage.getItem('fennespel-scores') || '{}'), // char -> { game: 0..100 }
  order: JSON.parse(sessionStorage.getItem('fennespel-order') || '[]'), // volgorde op scorebord
  phase: 'lobby',
  game: null,
  gamePlayers: [],
  lastResult: {},
};
let net = null;

const saveSession = () => {
  sessionStorage.setItem('fennespel-scores', JSON.stringify(state.scores));
  sessionStorage.setItem('fennespel-order', JSON.stringify(state.order));
};
const onlinePlayers = () => [...state.players.values()].filter((p) => p.online && p.char);
const holderOf = (char) => [...state.players.values()].find((p) => p.char === char && p.online);

/* ------------------------------------------------------------ telefoons */
function viewFor(p) {
  if (!p.char) {
    const taken = onlinePlayers().filter((o) => o !== p).map((o) => o.char);
    return { screen: 'pick', taken };
  }
  switch (state.phase) {
    case 'lobby':
      return { screen: 'lobby', char: p.char, vote: p.vote || null, games: GAMES.map((g) => ({ id: g.id, ready: g.ready, family: g.family })) };
    case 'game': {
      if (state.game && state.gamePlayers.includes(p.char)) {
        const v = state.game.view(p.char);
        if (v) return { char: p.char, ...v };
      }
      return { screen: 'watch', char: p.char };
    }
    case 'results':
      return { screen: 'result', char: p.char, score: state.lastResult[p.char] ?? null };
    default:
      return { screen: 'watch', char: p.char };
  }
}
function refresh() {
  for (const p of state.players.values()) if (p.online && p.cid) net.send(p.cid, { t: 'view', v: viewFor(p) });
  if (state.phase === 'lobby') renderLobby();
}

function onMessage(cid, msg) {
  if (msg.t === 'hello') {
    let p = state.players.get(msg.pid);
    if (!p) { p = { pid: msg.pid, char: null, vote: null }; state.players.set(msg.pid, p); }
    // oude verbinding van dezelfde gsm vergeten
    for (const [c, pid] of state.cidToPid) if (pid === msg.pid && c !== cid) state.cidToPid.delete(c);
    p.cid = cid;
    p.online = true;
    state.cidToPid.set(cid, msg.pid);
    // figuurtje intussen door iemand anders gekozen?
    if (p.char && holderOf(p.char) && holderOf(p.char) !== p) p.char = null;
    refresh();
    return;
  }
  const pid = state.cidToPid.get(cid);
  const p = pid && state.players.get(pid);
  if (!p) return;

  switch (msg.t) {
    case 'pick': {
      if (!CHAR[msg.char]) return;
      const h = holderOf(msg.char);
      if (h && h !== p) return refresh();
      // offline houder verliest het figuurtje
      for (const o of state.players.values()) if (o !== p && o.char === msg.char) o.char = null;
      p.char = msg.char;
      p.vote = null;
      if (!state.order.includes(p.char)) state.order.push(p.char);
      saveSession();
      sfx.join();
      bounceRow(p.char);
      refresh();
      break;
    }
    case 'unpick':
      if (state.phase === 'game' && state.gamePlayers.includes(p.char)) return;
      p.char = null;
      p.vote = null;
      refresh();
      break;
    case 'vote':
      if (state.phase !== 'lobby' || !p.char) return;
      if (!GAME[msg.game] || !GAME[msg.game].ready) return;
      p.vote = p.vote === msg.game ? null : msg.game;
      sfx.vote();
      refresh();
      maybeAutoSpin();
      break;
    case 'input':
      if (state.phase === 'game' && state.game && p.char) state.game.input(p.char, msg);
      break;
  }
}
function onJoin(cid) { /* wacht op hello */ }
function onLeave(cid) {
  const pid = state.cidToPid.get(cid);
  state.cidToPid.delete(cid);
  const p = pid && state.players.get(pid);
  if (!p || p.cid !== cid) return;
  p.online = false;
  if (state.phase === 'game' && state.game && p.char && state.game.playerLeft) state.game.playerLeft(p.char);
  refresh();
}

/* ------------------------------------------------------------ startscherm */
function boardChars() {
  const online = new Set(onlinePlayers().map((p) => p.char));
  return state.order.filter((c) => online.has(c) || state.scores[c]);
}

function renderLobby() {
  const chars = boardChars();
  const online = new Set(onlinePlayers().map((p) => p.char));
  const votes = {};
  for (const p of onlinePlayers()) if (p.vote) (votes[p.vote] ||= []).push(p.char);

  const head = GAMES.map((g) => `
    <div class="tile ${g.ready ? '' : 'sleeping'} ${votes[g.id] ? 'voted' : ''}">
      ${gameIconSVG(g.id, g.family)}
      ${g.ready ? '' : `<div class="sleep">${ICONS.sleep}</div>`}
      <div class="voters">${(votes[g.id] || []).map((c) => avatarSVG(c, { cls: 'mini pop' })).join('')}</div>
    </div>`).join('');

  const totals = chars.map((c) => GAMES.reduce((s, g) => s + (state.scores[c]?.[g.id] || 0), 0));
  const best = Math.max(0, ...totals);
  const rows = chars.map((c, i) => `
    <div class="row ${online.has(c) ? '' : 'away'}" data-char="${c}" style="--pc:${CHAR[c].color}">
      <div class="who">${avatarSVG(c)}</div>
      ${GAMES.map((g) => `<div class="cell">${state.scores[c]?.[g.id] != null ? starsRow(state.scores[c][g.id]) : ''}</div>`).join('')}
      <div class="total">${totals[i] > 0 ? `<div class="bigstar ${totals[i] === best ? 'leader' : ''}">${starSVG(1)}<b>${totals[i]}</b></div>` : ''}</div>
    </div>`).join('');

  $('#board').innerHTML = `
    <div class="row head"><div class="who"></div>${head}<div class="total">${trophySVG()}</div></div>
    ${rows}`;
  $('#board').classList.toggle('empty', chars.length === 0);
  $('#spin').classList.toggle('hidden', !Object.keys(votes).length);
}
const trophySVG = () => `<svg viewBox="0 0 100 100" class="trophy"><path d="M28 14 h44 v22 a22 22 0 0 1 -44 0 Z" fill="#ffd23f" stroke="#e0a800" stroke-width="4"/><path d="M28 20 h-14 a14 14 0 0 0 16 20 M72 20 h14 a14 14 0 0 1 -16 20" fill="none" stroke="#e0a800" stroke-width="5"/><rect x="44" y="56" width="12" height="16" fill="#e0a800"/><rect x="30" y="72" width="40" height="12" rx="4" fill="#c58b00"/></svg>`;

function bounceRow(char) {
  requestAnimationFrame(() => {
    const el = document.querySelector(`.row[data-char="${char}"] .who`);
    if (el) { el.classList.remove('bounce'); void el.offsetWidth; el.classList.add('bounce'); }
  });
}

let autoSpinTimer = null;
function maybeAutoSpin() {
  clearTimeout(autoSpinTimer);
  const ps = onlinePlayers();
  if (ps.length && ps.every((p) => p.vote)) autoSpinTimer = setTimeout(() => { if (state.phase === 'lobby') spinWheel(); }, 1500);
}

function showScreen(id) {
  for (const s of document.querySelectorAll('.screen')) s.classList.toggle('hidden', s.id !== id);
}

/* -------------------------------------------------------------- het rad */
function spinWheel() {
  const slices = onlinePlayers().filter((p) => p.vote).map((p) => ({ char: p.char, game: p.vote }));
  if (!slices.length || state.phase !== 'lobby') return;
  clearTimeout(autoSpinTimer);
  state.phase = 'wheel';
  refresh();
  showScreen('wheel');
  stopMusic();

  const n = slices.length;
  const R = 300;
  const seg = 360 / n;
  const pt = (a, r) => [R + r * Math.sin((a * Math.PI) / 180), R - r * Math.cos((a * Math.PI) / 180)];
  let parts = '';
  slices.forEach((s, i) => {
    const a0 = i * seg, a1 = (i + 1) * seg, mid = a0 + seg / 2;
    const col = CHAR[s.char].color;
    if (n === 1) parts += `<circle cx="${R}" cy="${R}" r="${R - 6}" fill="${col}"/>`;
    else {
      const [x0, y0] = pt(a0, R - 6), [x1, y1] = pt(a1, R - 6);
      parts += `<path d="M${R} ${R} L${x0} ${y0} A${R - 6} ${R - 6} 0 ${seg > 180 ? 1 : 0} 1 ${x1} ${y1} Z" fill="${col}" stroke="#fff" stroke-width="6"/>`;
    }
    const [cx, cy] = pt(mid, n === 1 ? 0 : R * 0.58);
    const size = Math.min(170, n === 1 ? 260 : 170 * Math.min(1, 3.2 / n * 1.2));
    parts += `<g transform="translate(${cx} ${cy}) rotate(${mid}) translate(${-size / 2} ${-size / 2 * 1.15})"><svg width="${size}" height="${size * 1.15}" viewBox="0 0 200 230">${gameIconSVG(s.game, GAME[s.game].family).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg></g>`;
  });

  const winner = Math.floor(Math.random() * n);
  const target = 360 * 6 + (360 - (winner * seg + seg / 2)) + (Math.random() - 0.5) * seg * 0.6;
  $('#wheel').innerHTML = `
    <div class="wheel-wrap">
      <svg class="pointer" viewBox="0 0 100 100"><path d="M20 10 L80 10 L50 90 Z" fill="#ff3d3d" stroke="#fff" stroke-width="6" stroke-linejoin="round"/></svg>
      <svg class="wheel" viewBox="0 0 600 600"><circle cx="300" cy="300" r="298" fill="#fff"/><g id="spinner">${parts}</g><circle cx="300" cy="300" r="34" fill="#fff" stroke="#ddd" stroke-width="6"/>${starSVG(1).replace('<svg', '<svg x="270" y="270" width="60" height="60"')}</svg>
    </div>`;
  const spinner = $('#spinner');
  spinner.style.transformOrigin = '300px 300px';
  spinner.style.transform = 'rotate(0deg)';
  const DUR = 5200;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    spinner.style.transition = `transform ${DUR}ms cubic-bezier(.12,.75,.15,1)`;
    spinner.style.transform = `rotate(${target}deg)`;
  }));
  // tik-geluidjes die vertragen
  let lastSlice = -1;
  const t0 = performance.now();
  const tickLoop = () => {
    const el = performance.now() - t0;
    if (el > DUR) return;
    const m = new DOMMatrix(getComputedStyle(spinner).transform);
    const ang = ((Math.atan2(m.b, m.a) * 180) / Math.PI + 360) % 360;
    const sl = Math.floor(ang / (n === 1 ? 30 : seg));
    if (sl !== lastSlice) { sfx.tick(); lastSlice = sl; }
    requestAnimationFrame(tickLoop);
  };
  requestAnimationFrame(tickLoop);

  setTimeout(() => {
    sfx.fanfare();
    $('.wheel-wrap').classList.add('landed');
    setTimeout(() => startGame(slices[winner].game), 2000);
  }, DUR + 200);
}

/* ------------------------------------------------------------- spel draaien */
async function startGame(gameId) {
  const def = GAME[gameId];
  const mod = await def.load();
  state.phase = 'game';
  state.gamePlayers = onlinePlayers().map((p) => p.char);
  const stage = $('#stage');
  stage.innerHTML = '';
  showScreen('stage');
  let finished = false;
  state.game = mod.createGame({
    stage,
    players: [...state.gamePlayers],
    isOnline: (c) => !!holderOf(c),
    sfx,
    startMusic,
    stopMusic,
    refresh,
    finish: (scores) => { if (!finished) { finished = true; finishGame(gameId, scores); } },
  });
  refresh();
}

function finishGame(gameId, scores) {
  try { state.game && state.game.stop && state.game.stop(); } catch (e) { console.error(e); }
  state.game = null;
  stopMusic();
  state.phase = 'results';
  state.lastResult = {};
  for (const [c, s] of Object.entries(scores)) {
    const v = Math.max(0, Math.min(100, Math.round(s)));
    state.lastResult[c] = v;
    state.scores[c] ||= {};
    state.scores[c][gameId] = Math.max(state.scores[c][gameId] || 0, v); // beste score telt
  }
  saveSession();
  storage.saveResult({ gameId, at: Date.now(), scores: { ...state.lastResult } });
  showResults(gameId);
  refresh();
  setTimeout(backToLobby, RESULTS_MS);
}

function showResults(gameId) {
  const list = Object.entries(state.lastResult).sort((a, b) => b[1] - a[1]);
  const top = list.length ? list[0][1] : 0;
  const confetti = Array.from({ length: 70 }, (_, i) => `<i style="left:${Math.random() * 100}%;animation-delay:${Math.random() * 3}s;background:${['#ff4f9a', '#ffd23f', '#3fd2c7', '#9b5de5', '#4cc35b', '#ff7a1a'][i % 6]}"></i>`).join('');
  $('#results').innerHTML = `
    <div class="confetti">${confetti}</div>
    <div class="res-game">${gameIconSVG(gameId, GAME[gameId].family)}</div>
    <div class="podium">
      ${list.map(([c, s], i) => `
        <div class="pod" style="--pc:${CHAR[c].color};--h:${20 + s * 0.6}%;animation-delay:${0.3 + i * 0.25}s">
          ${s === top && s > 0 ? `<svg class="crown" viewBox="0 0 100 60"><path d="M8 52 L14 12 L34 32 L50 4 L66 32 L86 12 L92 52 Z" fill="#ffd23f" stroke="#e0a800" stroke-width="5" stroke-linejoin="round"/></svg>` : ''}
          ${avatarSVG(c, { mood: 'joy' })}
          <div class="bar">${starsRow(s)}<b>${s}</b></div>
        </div>`).join('')}
    </div>
    <svg class="countdown" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="12"/><circle class="cd" cx="50" cy="50" r="40" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" style="animation-duration:${RESULTS_MS}ms"/></svg>`;
  showScreen('results');
  sfx.cheer();
  setTimeout(() => sfx.fanfare(), 400);
}

function backToLobby() {
  state.phase = 'lobby';
  for (const p of state.players.values()) p.vote = null;
  showScreen('lobby');
  startMusic('lobby');
  refresh();
}

/* ------------------------------------------------------------------ start */
function renderQR() {
  const url = net.joinUrl();
  const qr = qrcode(0, 'M');
  qr.addData(url);
  qr.make();
  let svg;
  try { svg = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); } catch (e) { svg = qr.createImgTag(6, 8); }
  $('#qr').innerHTML = svg;
  $('#qr').title = url;
  // Klik op de QR-code = extra speler openen in een nieuw tabblad (om te testen).
  $('#qr').onclick = () => window.open(url, '_blank');
}

function setNetStatus(s) {
  $('#net').className = 'net ' + s;
}

async function boot() {
  $('#join-phone').innerHTML = ICONS.phone;
  $('#spin').innerHTML = ICONS.play;
  $('#spin').onclick = () => spinWheel();
  $('#fs').innerHTML = ICONS.fullscreen;
  $('#fs').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.());
  $('#unlock').innerHTML = `<button class="unlock-btn">${ICONS.speaker}</button>`;
  $('#unlock').onclick = () => {
    unlockAudio();
    $('#unlock').classList.add('hidden');
    try { document.documentElement.requestFullscreen?.(); } catch (e) {}
    startMusic('lobby');
  };
  renderLobby();
  net = await createHost({ join: onJoin, leave: onLeave, message: onMessage, status: setNetStatus });
  renderQR();
  refresh();
}
boot();

// handig om te testen in de console
window._fennespel = { state, spinWheel, startGame, backToLobby };
