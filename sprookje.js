// SPEL 5 - TANTE NENI: het sprookje van de verdwenen maan
// Tante Neni vertelt (opname, of anders de voorleesstem van de browser).
// Drie keer kiest iedereen tussen twee plaatjes op de gsm: de meeste stemmen winnen.
// Twee keer helpt iedereen door snel te tikken. Altijd een blij einde.
// Score: 30 voor meedoen + tot 35 voor meestemmen + tot 35 voor meehelpen.
import { avatarG, CHAR, ICONS } from './art.js';
import { LINES } from './sprookje-tekst.js';

const NS = 'http://www.w3.org/2000/svg';
const W = 1600, H = 900;
const rnd = (a, b) => a + Math.random() * (b - a);
const ease = (p) => 1 - (1 - p) ** 3;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const VOTE_MS = 12000;
const TAP_MS = 9000;
const TAP_GOAL = 8; // tikken per speler die meetellen per hulpmoment

/* ------------------------------------------------------------ voorlezen */
let FAST = false; // alleen om te testen: zinnen overslaan
const recorded = {}; // id -> 'mp3' | 'm4a' | false
let currentAudio = null;
function playFile(src) {
  return new Promise((resolve) => {
    const a = new Audio(src);
    currentAudio = a;
    let started = false;
    a.addEventListener('error', () => resolve(false), { once: true });
    a.addEventListener('ended', () => resolve(true), { once: true });
    a.play().then(() => { started = true; }).catch(() => resolve(false));
    setTimeout(() => { if (!started) resolve(false); }, 2500);
  });
}
let voice = null;
function pickVoice() {
  if (!('speechSynthesis' in window)) return null;
  const vs = speechSynthesis.getVoices().filter((v) => v.lang && v.lang.toLowerCase().startsWith('nl'));
  return vs.find((v) => /be/i.test(v.lang)) || vs.find((v) => /google|premium|enhanced|xander|ellen|claire/i.test(v.name)) || vs[0] || null;
}
if ('speechSynthesis' in window) {
  voice = pickVoice();
  speechSynthesis.onvoiceschanged = () => { voice = pickVoice(); };
}
function speakTTS(text) {
  const est = Math.max(2500, text.length * 75 + 800);
  if (!('speechSynthesis' in window)) return sleep(est);
  return new Promise((resolve) => {
    let done = false;
    const fin = () => { if (!done) { done = true; resolve(); } };
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = voice ? voice.lang : 'nl-BE';
      if (voice) u.voice = voice;
      u.rate = 0.92;
      u.pitch = 1.08;
      u.onend = fin;
      u.onerror = fin;
      speechSynthesis.speak(u);
    } catch (e) { fin(); }
    setTimeout(fin, est + 4000); // vangnet als er geen stem is
  });
}
async function say(id) {
  const text = LINES[id];
  if (FAST) { await sleep(300); return; }
  if (recorded[id] !== false) {
    for (const ext of recorded[id] ? [recorded[id]] : ['m4a', 'mp3']) {
      if (await playFile(`sp-${id}.${ext}`)) { recorded[id] = ext; await sleep(250); return; }
    }
    recorded[id] = false;
  }
  await speakTTS(text);
  await sleep(250);
}
function hush() {
  try { currentAudio && currentAudio.pause(); } catch (e) {}
  try { 'speechSynthesis' in window && speechSynthesis.cancel(); } catch (e) {}
}

/* ------------------------------------------------------------ figuren */
function elfSVG() {
  return `
    <circle r="62" fill="#fff7b0" opacity=".28"/><circle r="38" fill="#fff7b0" opacity=".35"/>
    <ellipse cx="-24" cy="-8" rx="24" ry="13" fill="#d6f3ff" opacity=".85" transform="rotate(-30 -24 -8)" class="wing"/>
    <ellipse cx="24" cy="-8" rx="24" ry="13" fill="#d6f3ff" opacity=".85" transform="rotate(30 24 -8)" class="wing"/>
    <path d="M-14 26 L0 -4 L14 26 Z" fill="#ff8fcf" stroke="#d9529e" stroke-width="2"/>
    <circle cx="0" cy="-16" r="13" fill="#ffe0c7" stroke="#e8b89a" stroke-width="1.5"/>
    <path d="M-13 -18 q2 -14 13 -14 q11 0 13 14 q-6 -8 -13 -6 q-7 -2 -13 6 Z" fill="#ffd23f"/>
    <circle cx="0" cy="-33" r="6" fill="#ffd23f"/>
    <circle cx="-4.5" cy="-15" r="2" fill="#333"/><circle cx="4.5" cy="-15" r="2" fill="#333"/>
    <path d="M-4 -9 q4 4 8 0" stroke="#c0392b" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <path d="M14 6 L34 -20" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    <polygon points="34,-30 37,-23 44,-22 39,-17 40,-10 34,-14 28,-10 29,-17 24,-22 31,-23" fill="#ffd23f"/>`;
}

function wollySVG(mood) {
  const sad = mood === 'sad', howl = mood === 'howl';
  const head = howl ? 'translate(0 -10) rotate(-22 0 -150)' : '';
  return `
    <ellipse cx="0" cy="8" rx="120" ry="18" fill="#000" opacity=".18"/>
    <path d="M70 -20 Q160 -40 140 -110 Q120 -60 64 -60 Z" fill="#9aa3b5" stroke="#6b7486" stroke-width="4"/>
    <ellipse cx="0" cy="-60" rx="88" ry="72" fill="#b4bccd" stroke="#6b7486" stroke-width="4"/>
    <ellipse cx="0" cy="-48" rx="50" ry="48" fill="#eef1f7"/>
    <ellipse cx="-52" cy="0" rx="30" ry="16" fill="#9aa3b5" stroke="#6b7486" stroke-width="4"/>
    <ellipse cx="52" cy="0" rx="30" ry="16" fill="#9aa3b5" stroke="#6b7486" stroke-width="4"/>
    <g transform="${head}">
      <path d="M-62 -170 L-52 -236 L-10 -186 Z M62 -170 L52 -236 L10 -186 Z" fill="#9aa3b5" stroke="#6b7486" stroke-width="4" stroke-linejoin="round"/>
      <path d="M-50 -186 L-46 -220 L-22 -192 Z M50 -186 L46 -220 L22 -192 Z" fill="#ffb6c9"/>
      <circle cx="0" cy="-150" r="70" fill="#b4bccd" stroke="#6b7486" stroke-width="4"/>
      <path d="M-70 -150 l-14 10 l14 4 M70 -150 l14 10 l-14 4" stroke="#6b7486" stroke-width="4" fill="#b4bccd"/>
      <ellipse cx="0" cy="-118" rx="40" ry="30" fill="#eef1f7"/>
      <ellipse cx="0" cy="-132" rx="14" ry="10" fill="#333"/>
      <circle cx="-28" cy="-166" r="15" fill="#fff"/><circle cx="28" cy="-166" r="15" fill="#fff"/>
      ${howl ? `<path d="M-38 -166 q10 -8 20 0 M18 -166 q10 -8 20 0" stroke="#333" stroke-width="5" fill="none" stroke-linecap="round"/>`
        : `<circle cx="-26" cy="-164" r="8" fill="#222"/><circle cx="26" cy="-164" r="8" fill="#222"/><circle cx="-23" cy="-168" r="3" fill="#fff"/><circle cx="29" cy="-168" r="3" fill="#fff"/>`}
      ${sad ? `<path d="M-46 -182 l26 -10 M46 -182 l-26 -10" stroke="#6b7486" stroke-width="5" stroke-linecap="round"/><path d="M-30 -146 q-6 14 0 18 q6 -4 0 -18" fill="#7fd0ff"/>` : ''}
      ${howl ? `<ellipse cx="0" cy="-104" rx="14" ry="18" fill="#6b2d3a"/><ellipse cx="0" cy="-96" rx="8" ry="6" fill="#ff8fb0"/>`
        : sad ? `<path d="M-14 -102 q14 -10 28 0" stroke="#333" stroke-width="4" fill="none" stroke-linecap="round"/>`
        : `<path d="M-18 -112 q18 22 36 0" stroke="#333" stroke-width="4" fill="#ff8fb0" stroke-linecap="round"/>`}
      <circle cx="-44" cy="-128" r="9" fill="#ff9aa8" opacity=".5"/><circle cx="44" cy="-128" r="9" fill="#ff9aa8" opacity=".5"/>
    </g>`;
}

function batSVG(awake) {
  return `
    <path d="M0 -6 Q-22 -26 -46 -12 Q-36 -2 -38 10 Q-26 2 -18 12 Q-12 2 0 10 Q12 2 18 12 Q26 2 38 10 Q36 -2 46 -12 Q22 -26 0 -6 Z" fill="#7b5cd6" stroke="#4a3590" stroke-width="3" stroke-linejoin="round" class="wings"/>
    <circle cx="0" cy="-2" r="15" fill="#8a6be0" stroke="#4a3590" stroke-width="3"/>
    <path d="M-10 -12 l2 -12 l7 9 M10 -12 l-2 -12 l-7 9" fill="#8a6be0" stroke="#4a3590" stroke-width="3" stroke-linejoin="round"/>
    ${awake ? `<circle cx="-5.5" cy="-4" r="4" fill="#fff"/><circle cx="5.5" cy="-4" r="4" fill="#fff"/><circle cx="-5.5" cy="-4" r="2" fill="#222"/><circle cx="5.5" cy="-4" r="2" fill="#222"/><path d="M-5 5 q5 5 10 0" stroke="#fff" stroke-width="2" fill="none"/>`
      : `<path d="M-9 -4 q4 3 7 0 M2 -4 q4 3 7 0" stroke="#fff" stroke-width="2" fill="none"/>`}`;
}

function tandjeSVG() {
  return `
    <ellipse cx="0" cy="6" rx="80" ry="14" fill="#000" opacity=".2"/>
    <path d="M-80 0 Q-90 -150 -40 -190 L40 -190 Q90 -150 80 0 Z" fill="#1d1d2b"/>
    <path d="M-60 0 Q-66 -130 -30 -170 L30 -170 Q66 -130 60 0 Z" fill="#c2185b"/>
    <path d="M-34 0 Q-38 -120 0 -160 Q38 -120 34 0 Z" fill="#2b2b3d"/>
    <path d="M-12 -150 L0 -136 L12 -150 L0 -142 Z" fill="#fff"/><path d="M-12 -144 l-8 -6 l0 12 Z M12 -144 l8 -6 l0 12 Z" fill="#c2185b"/>
    <path d="M-78 -196 L-40 -160 L-30 -196 Z M78 -196 L40 -160 L30 -196 Z" fill="#1d1d2b"/>
    <circle cx="0" cy="-206" r="46" fill="#e6ecf7" stroke="#b9c3d6" stroke-width="3"/>
    <path d="M-46 -214 Q-44 -262 0 -258 Q44 -262 46 -214 Q30 -236 0 -222 Q-30 -236 -46 -214 Z" fill="#1d1d2b"/>
    <circle cx="-16" cy="-210" r="7" fill="#222"/><circle cx="16" cy="-210" r="7" fill="#222"/>
    <circle cx="-14" cy="-213" r="2.4" fill="#fff"/><circle cx="18" cy="-213" r="2.4" fill="#fff"/>
    <path d="M-24 -224 l14 -4 M24 -224 l-14 -4" stroke="#1d1d2b" stroke-width="4" stroke-linecap="round"/>
    <path d="M-20 -190 Q0 -170 20 -190 Z" fill="#7a1f2a"/>
    <path d="M-10 -189 l3 8 l3 -8 Z M4 -189 l3 8 l3 -8 Z" fill="#fff"/>
    <circle cx="-28" cy="-194" r="7" fill="#ff9aa8" opacity=".55"/><circle cx="28" cy="-194" r="7" fill="#ff9aa8" opacity=".55"/>
    <g transform="translate(70 -90)"><rect x="-4" y="0" width="8" height="40" fill="#8b5a2b"/><path d="M-14 0 h28 l-6 -24 h-16 Z" fill="#ffd23f" stroke="#c99a00" stroke-width="2"/><circle cx="0" cy="-12" r="8" fill="#fff38a"/></g>`;
}

function owlSVG(talk = false) {
  return `
    <ellipse cx="0" cy="-60" rx="62" ry="72" fill="#a0703f" stroke="#7a4f26" stroke-width="4"/>
    <ellipse cx="0" cy="-42" rx="38" ry="46" fill="#e8c99a"/>
    ${[0, 1, 2].map((r) => [-1, 0, 1].map((c) => `<path d="M${c * 18 - 6} ${-60 + r * 18} q6 6 12 0" stroke="#c9a06a" stroke-width="3" fill="none"/>`).join('')).join('')}
    <path d="M-50 -110 L-40 -150 L-16 -122 Z M50 -110 L40 -150 L16 -122 Z" fill="#a0703f" stroke="#7a4f26" stroke-width="4" stroke-linejoin="round"/>
    <circle cx="-24" cy="-92" r="22" fill="#fff" stroke="#7a4f26" stroke-width="3"/><circle cx="24" cy="-92" r="22" fill="#fff" stroke="#7a4f26" stroke-width="3"/>
    <circle cx="-22" cy="-90" r="11" fill="#222"/><circle cx="22" cy="-90" r="11" fill="#222"/>
    <circle cx="-18" cy="-95" r="4" fill="#fff"/><circle cx="26" cy="-95" r="4" fill="#fff"/>
    <path d="M-10 -72 L0 ${talk ? -52 : -60} L10 -72 Z" fill="#ffb21a"/>
    <path d="M-58 -70 Q-84 -30 -50 -10 M58 -70 Q84 -30 50 -10" stroke="#7a4f26" stroke-width="10" fill="none" stroke-linecap="round"/>
    <path d="M-20 10 h12 M8 10 h12" stroke="#ffb21a" stroke-width="7" stroke-linecap="round"/>`;
}

function moonSVG(awake) {
  return `
    <circle r="150" fill="#fff6c2" opacity="${awake ? 0.35 : 0.12}"/>
    <circle r="100" fill="#ffe98a" stroke="#e8c84a" stroke-width="5"/>
    <circle cx="-40" cy="30" r="14" fill="#f2d665"/><circle cx="36" cy="46" r="9" fill="#f2d665"/><circle cx="50" cy="-30" r="11" fill="#f2d665"/>
    ${awake
      ? `<circle cx="-32" cy="-10" r="11" fill="#5a4a1a"/><circle cx="32" cy="-10" r="11" fill="#5a4a1a"/><circle cx="-28" cy="-14" r="4" fill="#fff"/><circle cx="36" cy="-14" r="4" fill="#fff"/><path d="M-36 24 Q0 60 36 24 Z" fill="#c0392b"/>`
      : `<path d="M-46 -8 q14 12 28 0 M18 -8 q14 12 28 0" stroke="#5a4a1a" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="0" cy="34" rx="10" ry="7" fill="#7a5a1a"/>`}
    <circle cx="-56" cy="20" r="13" fill="#ff9a8a" opacity=".5"/><circle cx="56" cy="20" r="13" fill="#ff9a8a" opacity=".5"/>
    ${awake ? '' : `<g transform="rotate(-18)"><path d="M-80 -70 Q0 -170 90 -60 Q20 -90 -80 -70 Z" fill="#5b7bd5" stroke="#3a56a5" stroke-width="4"/><circle cx="96" cy="-56" r="16" fill="#fff"/><path d="M-82 -70 Q0 -96 90 -60" stroke="#fff" stroke-width="12" fill="none" stroke-linecap="round"/></g>`}`;
}

const house = (x, y, s, c, lit = true) => `
  <g transform="translate(${x} ${y}) scale(${s})">
    <rect x="-50" y="-70" width="100" height="70" fill="${c}"/>
    <path d="M-62 -66 L0 -118 L62 -66 Z" fill="#3a3263"/>
    <rect x="-34" y="-52" width="22" height="22" fill="${lit ? '#ffd86b' : '#3a4a7a'}"/><rect x="12" y="-52" width="22" height="22" fill="${lit ? '#ffd86b' : '#3a4a7a'}"/>
    <rect x="-10" y="-30" width="20" height="30" fill="#3a2a1a"/>
  </g>`;
const tree = (x, y, s, c = '#2e7d57') => `
  <g transform="translate(${x} ${y}) scale(${s})">
    <rect x="-12" y="-60" width="24" height="64" fill="#5a3a22"/>
    <circle cx="0" cy="-110" r="62" fill="${c}"/><circle cx="-44" cy="-80" r="40" fill="${c}"/><circle cx="44" cy="-82" r="42" fill="${c}"/>
    <circle cx="-20" cy="-130" r="14" fill="#fff" opacity=".08"/>
  </g>`;
const mushroom = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-7" y="-24" width="14" height="24" rx="5" fill="#f4ead8"/><path d="M-26 -22 Q0 -56 26 -22 Z" fill="#e8323c"/><circle cx="-8" cy="-36" r="4" fill="#fff"/><circle cx="9" cy="-32" r="3.5" fill="#fff"/></g>`;
const cloud = (x, y, s, o = 1) => `<g transform="translate(${x} ${y}) scale(${s})" opacity="${o}"><ellipse rx="150" ry="52" fill="#e8ecff"/><circle cx="-70" cy="-30" r="56" fill="#f1f3ff"/><circle cx="20" cy="-56" r="74" fill="#f4f6ff"/><circle cx="96" cy="-24" r="52" fill="#eef1ff"/></g>`;

/* ------------------------------------------------------------ decors */
const BACKDROPS = {
  village: () => `
    <path d="M0 620 Q300 540 620 600 T1200 580 T1600 610 V900 H0 Z" fill="#26406b"/>
    <path d="M0 700 Q400 640 800 690 T1600 680 V900 H0 Z" fill="#2f5a4a"/>
    ${house(260, 690, 1.1, '#c9774a')}${house(470, 670, 0.9, '#8e7cc3')}${house(1180, 680, 1.05, '#4aa3a0')}${house(1390, 700, 1.2, '#d6a43a')}
    <g transform="translate(820 660)"><rect x="-36" y="-150" width="72" height="150" fill="#9a8fb8"/><path d="M-46 -146 L0 -250 L46 -146 Z" fill="#3a3263"/><circle cx="0" cy="-110" r="20" fill="#fff7d6"/><rect x="-14" y="-44" width="28" height="44" rx="14" fill="#3a2a1a"/></g>
    ${tree(640, 720, 0.7)}${tree(1000, 720, 0.6, '#2a6e4e')}
    <path d="M0 900 V790 Q800 760 1600 790 V900 Z" fill="#356b52"/>`,
  forest: () => `
    <path d="M0 640 Q400 600 800 640 T1600 630 V900 H0 Z" fill="#1f4a3c"/>
    ${[80, 260, 450, 1150, 1330, 1520].map((x, i) => tree(x, 720 + (i % 2) * 20, 1.1 + (i % 3) * 0.15, i % 2 ? '#2a6e4e' : '#2e7d57')).join('')}
    ${tree(700, 640, 0.8, '#245e44')}${tree(940, 640, 0.75, '#245e44')}
    <path d="M0 900 V790 Q800 760 1600 790 V900 Z" fill="#2f6b4c"/>
    ${mushroom(380, 820, 1.4)}${mushroom(1240, 830, 1.2)}${mushroom(1300, 810, 0.9)}
    <g class="flies">${Array.from({ length: 16 }, () => `<circle cx="${rnd(100, 1500)}" cy="${rnd(300, 760)}" r="5" fill="#fff38a"/>`).join('')}</g>`,
  bridge: () => `
    <path d="M0 600 Q400 560 800 600 T1600 590 V900 H0 Z" fill="#26406b"/>
    <rect x="0" y="720" width="1600" height="180" fill="#2f78b8"/>
    ${Array.from({ length: 9 }, (_, i) => `<path d="M${100 + i * 170} ${760 + (i % 3) * 40} h60" stroke="#9fd6ff" stroke-width="4" stroke-linecap="round" opacity=".6"/>`).join('')}
    <path d="M0 720 Q120 690 260 720 V900 H0 Z M1600 720 Q1480 690 1340 720 V900 H1600 Z" fill="#356b52"/>
    <path d="M200 720 Q800 420 1400 720" fill="none" stroke="#a5713b" stroke-width="34" stroke-linecap="round"/>
    <path d="M200 700 Q800 380 1400 700" fill="none" stroke="#7a4a24" stroke-width="8"/>
    ${Array.from({ length: 11 }, (_, i) => { const t = (i + 0.5) / 11; const x = 200 + 1200 * t; const y = 720 - 300 * 4 * t * (1 - t) * 0.98; return `<path d="M${x} ${y} v-50" stroke="#7a4a24" stroke-width="7" stroke-linecap="round"/>`; }).join('')}
    <path d="M200 670 Q800 350 1400 670" fill="none" stroke="#7a4a24" stroke-width="7"/>`,
  cross: () => `
    <path d="M0 600 Q400 560 800 600 T1600 590 V900 H0 Z" fill="#26406b"/>
    <path d="M0 560 Q200 420 480 520 Q560 560 560 640 L0 700 Z" fill="#2a4f6e"/>
    <g transform="translate(300 520) scale(.9)">
      <rect x="-120" y="-140" width="240" height="140" fill="#8e7cc3" stroke="#5a4a8a" stroke-width="5"/>
      <rect x="-170" y="-220" width="80" height="220" fill="#a593d8" stroke="#5a4a8a" stroke-width="5"/><rect x="90" y="-220" width="80" height="220" fill="#a593d8" stroke="#5a4a8a" stroke-width="5"/>
      <path d="M-180 -214 L-130 -300 L-80 -214 Z M80 -214 L130 -300 L180 -214 Z" fill="#e8323c"/>
      <rect x="-145" y="-180" width="26" height="36" rx="13" fill="#ffd86b"/><rect x="119" y="-180" width="26" height="36" rx="13" fill="#ffd86b"/>
      <path d="M-34 0 v-70 a34 34 0 0 1 68 0 v70 Z" fill="#5a3418"/>
    </g>
    ${tree(1260, 700, 1.5, '#2a6e4e')}
    <g transform="translate(1260 470) scale(.55)">${owlSVG()}</g>
    <path d="M800 900 Q760 760 800 700 Q700 660 520 640 M800 700 Q900 660 1120 680" stroke="#c9b27a" stroke-width="60" fill="none" stroke-linecap="round" opacity=".55"/>
    <path d="M0 900 V800 Q800 770 1600 800 V900 Z" fill="#2f6b4c"/>`,
  castle: () => `
    <rect x="300" y="160" width="1000" height="700" fill="#8e7cc3" stroke="#5a4a8a" stroke-width="6"/>
    ${Array.from({ length: 10 }, (_, i) => `<rect x="${300 + i * 100}" y="120" width="60" height="50" fill="#8e7cc3" stroke="#5a4a8a" stroke-width="6"/>`).join('')}
    ${Array.from({ length: 6 }, (_, r) => Array.from({ length: 8 }, (_, c) => `<rect x="${310 + c * 125 + (r % 2) * 60}" y="${190 + r * 110}" width="110" height="50" rx="6" fill="#9b8ace" opacity=".5"/>`).join('')).join('')}
    <path d="M620 860 v-300 a180 180 0 0 1 360 0 v300 Z" fill="#3a2a1a" stroke="#5a4a8a" stroke-width="8"/>
    <g transform="translate(500 420)"><rect x="-8" y="0" width="16" height="60" fill="#5a3418"/><path d="M-22 0 h44 l-10 -40 h-24 Z" fill="#555"/><path d="M0 -40 q-20 -30 0 -60 q20 30 0 60" fill="#ffb21a"/></g>
    <g transform="translate(1100 420)"><rect x="-8" y="0" width="16" height="60" fill="#5a3418"/><path d="M-22 0 h44 l-10 -40 h-24 Z" fill="#555"/><path d="M0 -40 q-20 -30 0 -60 q20 30 0 60" fill="#ffb21a"/></g>
    <path d="M0 900 V840 Q800 820 1600 840 V900 Z" fill="#2f6b4c"/>`,
  owltree: () => `
    <path d="M0 640 Q400 600 800 640 T1600 630 V900 H0 Z" fill="#1f4a3c"/>
    <rect x="980" y="200" width="200" height="660" rx="40" fill="#6b4426"/>
    <path d="M1000 300 Q900 220 760 230 M1160 260 Q1300 160 1460 190" stroke="#6b4426" stroke-width="40" fill="none" stroke-linecap="round"/>
    <circle cx="1080" cy="140" r="200" fill="#2a6e4e"/><circle cx="880" cy="200" r="120" fill="#2e7d57"/><circle cx="1300" cy="180" r="130" fill="#2e7d57"/>
    <ellipse cx="1080" cy="470" rx="70" ry="90" fill="#3a2414"/>
    <path d="M0 900 V800 Q800 770 1600 800 V900 Z" fill="#2f6b4c"/>`,

  snowvillage: () => `
    <path d="M0 620 Q300 560 620 600 T1200 580 T1600 610 V900 H0 Z" fill="#c9d8f0"/>
    <path d="M0 700 Q400 650 800 690 T1600 680 V900 H0 Z" fill="#e6eefb"/>
    ${snowHouse(230, 700, 1.1, '#c9774a')}${snowHouse(440, 680, 0.9, '#8e7cc3')}${snowHouse(1170, 690, 1.05, '#4aa3a0')}${snowHouse(1390, 710, 1.2, '#d6a43a')}
    ${snowPine(600, 720, 0.7)}${snowPine(1010, 720, 0.65)}
    <path d="M0 900 V800 Q800 770 1600 800 V900 Z" fill="#fff"/>
    ${xmasTree(false)}`,
  snowfield: () => `
    <path d="M0 620 Q400 570 800 610 T1600 600 V900 H0 Z" fill="#c9d8f0"/>
    ${[90, 300, 500, 1180, 1400, 1540].map((x, i) => snowPine(x, 740 + (i % 2) * 20, 1.2 + (i % 3) * 0.15)).join('')}
    ${snowPine(720, 650, 0.7)}${snowPine(900, 650, 0.6)}
    <path d="M0 900 V780 Q800 740 1600 780 V900 Z" fill="#fff"/>
    ${Array.from({ length: 10 }, (_, i) => `<ellipse cx="${200 + i * 70}" cy="${860 - (i % 2) * 14}" rx="14" ry="7" fill="#dce8f5"/>`).join('')}`,
  icepond: () => `
    <path d="M0 600 Q400 560 800 600 T1600 590 V900 H0 Z" fill="#c9d8f0"/>
    ${[100, 320, 1250, 1480].map((x, i) => snowPine(x, 700 + (i % 2) * 20, 1.1)).join('')}
    <path d="M0 900 V700 Q800 660 1600 700 V900 Z" fill="#fff"/>
    <ellipse cx="800" cy="760" rx="640" ry="120" fill="#a9dcf5" stroke="#fff" stroke-width="10"/>
    <ellipse cx="800" cy="750" rx="560" ry="90" fill="#c4e8fa"/>
    <path d="M500 740 l60 20 l40 -14 M1000 780 l50 -20 l50 12 M780 800 l30 -16" stroke="#fff" stroke-width="4" fill="none" opacity=".8"/>`,
  flight: () => `
    ${cloud(1300, 300, 0.7, 0.6)}${cloud(260, 240, 0.55, 0.5)}
    <g opacity=".8">${Array.from({ length: 30 }, () => `<circle cx="${rnd(0, 1600)}" cy="${rnd(790, 880)}" r="${rnd(2, 4)}" fill="#ffd86b"/>`).join('')}</g>
    <g transform="translate(400 900)">${cloud(0, 0, 2.6, 0.95)}</g>${cloud(1300, 920, 2.2, 0.95)}`,
  heaven: () => `
    ${[[200, 160, 0.4], [420, 300, 0.3], [1320, 140, 0.45], [1480, 360, 0.3], [260, 520, 0.32], [1180, 520, 0.36], [640, 120, 0.28], [1000, 100, 0.3]].map(([x, y, sc]) => `<g class="hstar" transform="translate(${x} ${y}) scale(${sc})">${starKidSVG('happy')}</g>`).join('')}
    <g transform="translate(400 930)">${cloud(0, 0, 2.8, 0.9)}</g>${cloud(1300, 950, 2.3, 0.9)}`,
  clouds: () => `
    ${cloud(1300, 260, 0.8, 0.7)}${cloud(250, 200, 0.6, 0.6)}${cloud(700, 340, 0.5, 0.5)}
    <g transform="translate(560 820)">${cloud(0, 0, 3.2)}</g>
    ${cloud(1350, 860, 2.2)}`,
};


/* ------------------------------------------------------------ verhaal 2: figuren */
function starPts(ro, ri) {
  return Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? ri : ro;
    return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`;
  }).join(' ');
}
// Sterretje: 'sad' (moe), 'happy', 'shine' (straalt)
function starKidSVG(mood) {
  const fill = mood === 'sad' ? '#efe3a8' : '#ffe14d';
  const edge = mood === 'sad' ? '#c9b878' : '#e8b400';
  return `
    ${mood === 'shine' ? `<circle class="sglow" r="110" fill="#fff6a8" opacity=".35"/>${Array.from({ length: 8 }, (_, i) => `<path d="M0 -78 V-104" stroke="#fff6a8" stroke-width="8" stroke-linecap="round" transform="rotate(${i * 45 + 22})"/>`).join('')}` : `<circle r="70" fill="#fff6a8" opacity="${mood === 'sad' ? 0.12 : 0.3}"/>`}
    <polygon points="${starPts(66, 30)}" fill="${fill}" stroke="${edge}" stroke-width="6" stroke-linejoin="round"/>
    ${mood === 'sad'
      ? `<path d="M-20 -2 q7 6 14 0 M6 -2 q7 6 14 0" stroke="#5a4a1a" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M-8 18 q8 -6 16 0" stroke="#5a4a1a" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M-16 6 q-4 9 0 12 q4 -3 0 -12" fill="#7fd0ff"/>`
      : `<circle cx="-13" cy="-2" r="6" fill="#5a4a1a"/><circle cx="13" cy="-2" r="6" fill="#5a4a1a"/><circle cx="-11" cy="-4" r="2" fill="#fff"/><circle cx="15" cy="-4" r="2" fill="#fff"/><path d="M-12 12 Q0 26 12 12 Z" fill="#c0392b"/>`}
    <circle cx="-24" cy="12" r="6" fill="#ff9a8a" opacity=".5"/><circle cx="24" cy="12" r="6" fill="#ff9a8a" opacity=".5"/>`;
}
function moundSVG() {
  return `
    <ellipse cx="0" cy="4" rx="250" ry="22" fill="#000" opacity=".12"/>
    <path d="M-240 0 Q-230 -130 -60 -170 Q40 -200 140 -150 Q240 -100 240 0 Z" fill="#fff" stroke="#cfe3f5" stroke-width="5"/>
    <path d="M-180 -40 Q-120 -100 -40 -110 M60 -140 Q140 -120 180 -60" stroke="#dcebf8" stroke-width="10" fill="none" stroke-linecap="round"/>
    <g class="glint" transform="translate(30 -150)"><polygon points="${starPts(18, 7)}" fill="#ffe14d" stroke="#e8b400" stroke-width="3"/></g>`;
}
function iceBlockSVG() {
  return `
    <rect x="-130" y="-120" width="260" height="210" rx="26" fill="#bfe9ff" opacity=".75" stroke="#fff" stroke-width="6"/>
    <g transform="scale(.75)" opacity=".75">${starKidSVG('sad')}</g>
    <rect x="-130" y="-120" width="260" height="210" rx="26" fill="#dff5ff" opacity=".35"/>
    <path d="M-100 -96 l40 0 M-104 -80 l20 0 M70 40 l30 -30" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".8"/>`;
}
function tandjeFlySVG() {
  const wing = `<path d="M0 -150 Q-170 -250 -300 -150 Q-240 -140 -236 -96 Q-180 -126 -150 -76 Q-100 -116 -60 -66 Q-30 -100 0 -60 Z" fill="#1d1d2b"/><path d="M0 -140 Q-150 -220 -260 -150 Q-150 -160 0 -90 Z" fill="#c2185b" opacity=".85"/>`;
  return `<g class="flap">${wing}</g><g class="flap" transform="scale(-1 1)">${wing}</g><g transform="scale(.9)">${tandjeSVG()}</g>`;
}
function owlFlySVG() {
  const wing = `<path d="M-40 -90 Q-200 -200 -300 -100 Q-230 -90 -230 -50 Q-170 -80 -150 -30 Q-100 -70 -40 -30 Z" fill="#a0703f" stroke="#7a4f26" stroke-width="4" stroke-linejoin="round"/><path d="M-90 -90 q-40 -10 -80 10 M-80 -60 q-40 -6 -90 20" stroke="#c9a06a" stroke-width="4" fill="none"/>`;
  return `<g class="flap">${wing}</g><g class="flap" transform="scale(-1 1)">${wing}</g><g transform="scale(1.3)">${owlSVG()}</g>`;
}
const snowHouse = (x, y, s, c) => `${house(x, y, s, c)}<g transform="translate(${x} ${y}) scale(${s})"><path d="M-66 -62 Q-40 -50 -20 -96 L0 -122 L20 -96 Q40 -50 66 -62 L62 -70 L0 -122 L-62 -70 Z" fill="#fff"/><path d="M-50 -2 h100" stroke="#fff" stroke-width="6" stroke-linecap="round"/></g>`;
const snowPine = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-10" y="-30" width="20" height="34" fill="#5a3a22"/><path d="M0 -200 L-70 -30 H70 Z" fill="#2a6e4e"/><path d="M0 -200 L-30 -128 Q0 -112 30 -128 Z M-44 -96 Q0 -80 44 -96 L56 -64 Q0 -48 -56 -64 Z" fill="#fff"/></g>`;
function xmasTree(withStar) {
  const balls = [[-40, -90, '#e8323c'], [30, -120, '#ffd23f'], [-10, -170, '#3fa2ff'], [50, -60, '#ff6fae'], [-60, -40, '#ffd23f'], [10, -40, '#4cc35b'], [-30, -130, '#ff8c1a']];
  return `<g transform="translate(800 790)">
    <rect x="-22" y="-20" width="44" height="40" fill="#6b4426"/>
    <path d="M0 -300 L-90 -170 H-50 L-130 -70 H-80 L-160 20 H160 L80 -70 H130 L50 -170 H90 Z" fill="#1f7a4a" stroke="#155c37" stroke-width="5" stroke-linejoin="round"/>
    <path d="M-70 -150 Q0 -120 70 -160 M-110 -50 Q0 -10 110 -60 M-140 10 Q0 40 140 0" stroke="#ffd86b" stroke-width="5" fill="none" stroke-dasharray="2 14" stroke-linecap="round"/>
    ${balls.map(([bx, by, c]) => `<circle class="ball" cx="${bx}" cy="${by}" r="11" fill="${c}" stroke="#fff" stroke-width="2"/>`).join('')}
    ${withStar ? '' : `<circle cx="0" cy="-318" r="20" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="6 8" opacity=".5"/>`}
    <rect x="-80" y="20" width="44" height="34" fill="#e8323c" stroke="#a51f26" stroke-width="3"/><path d="M-58 20 v34 M-80 37 h44" stroke="#ffd23f" stroke-width="6"/>
    <rect x="40" y="24" width="38" height="30" fill="#3fa2ff" stroke="#1f6fc4" stroke-width="3"/><path d="M59 24 v30 M40 39 h38" stroke="#fff" stroke-width="6"/>
  </g>`;
}

function scene() {
  return `
  <svg viewBox="0 0 ${W} ${H}" xmlns="${NS}" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="nsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#151a4a"/><stop offset="1" stop-color="#4a3f9a"/></linearGradient>
      <linearGradient id="dsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a4fa8"/><stop offset="1" stop-color="#9a7fe0"/></linearGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#nsky)"/>
    <rect id="brighter" width="${W}" height="${H}" fill="url(#dsky)" opacity="0"/>
    <g id="stars">${Array.from({ length: 90 }, () => `<circle cx="${rnd(0, W)}" cy="${rnd(0, 560)}" r="${rnd(1.2, 3.6)}" fill="#fff" opacity="${rnd(0.4, 1)}"/>`).join('')}</g>
    <g id="moonspot" transform="translate(1250 150)"></g>
    <g id="bg"></g>
    <g id="cast"></g>
    <g id="ster"></g>
    <g id="party"></g>
    <g id="elf"></g>
    <g id="snow"></g>
    <g id="ui"></g>
    <g id="fx"></g>
  </svg>`;
}

/* ------------------------------------------------------------ het spel */
export function createGame(ctx) {
  const { stage, sfx } = ctx;
  stage.innerHTML = scene();
  const svg = stage.querySelector('svg');
  const q = (s) => svg.querySelector(s);
  const el = (tag, attrs = {}, html = '') => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (html) e.innerHTML = html;
    return e;
  };
  let alive = true;
  const tweens = [];
  const tween = (ms, fn) => new Promise((res) => tweens.push({ t0: performance.now(), ms, fn, done: res }));
  const wait = async (ms) => { await sleep(ms); if (!alive) throw new Error('stop'); };

  const players = [...ctx.players];
  const votes = Object.fromEntries(players.map((c) => [c, 0]));
  const taps = Object.fromEntries(players.map((c) => [c, []]));
  let mode = 'story'; // story | choice | tap
  let choiceOpts = null;
  let myVote = {};
  let tapIdx = -1;
  let tapCount = 0, tapGoal = 1, tapTarget = null, tapIcon = 'play';

  /* -------------------------------------------- de groep kinderen */
  const party = q('#party');
  const n = players.length;
  const step = Math.min(120, 620 / Math.max(1, n - 1 || 1));
  const psc = n > 6 ? 0.85 : 1;
  const P = {};
  players.forEach((c, i) => {
    const g = el('g', {}, avatarG(c, 'happy'));
    party.appendChild(g);
    P[c] = { c, g, x: 140 + i * step, y: 870, mood: 'happy', hop: 0 };
  });
  let partyDY = 0;
  const friendG = el('g', {});
  party.appendChild(friendG);
  let friend = null;
  const setPartyMood = (m) => { for (const p of Object.values(P)) if (p.mood !== m) { p.mood = m; p.g.innerHTML = avatarG(p.c, m); } };

  /* -------------------------------------------- het elfje */
  const elf = el('g', { opacity: 0 }, elfSVG());
  q('#elf').appendChild(elf);
  const elfPos = { x: 1700, y: 300, tx: 1700, ty: 300 };

  /* -------------------------------------------- decor wisselen */
  async function backdrop(key, castHTML = '') {
    const bg = q('#bg'), cast = q('#cast');
    await tween(450, (p) => { bg.setAttribute('opacity', 1 - p); cast.setAttribute('opacity', 1 - p); });
    bg.innerHTML = BACKDROPS[key]();
    cast.innerHTML = castHTML;
    sfx.whoosh();
    await tween(550, (p) => { bg.setAttribute('opacity', p); cast.setAttribute('opacity', p); });
  }

  /* -------------------------------------------- kiezen */
  async function choose(a, b) {
    mode = 'choice';
    choiceOpts = [a, b];
    myVote = {};
    const ui = q('#ui');
    const card = (x, key, i) => `
      <g class="card" data-i="${i}" transform="translate(${x} 380)">
        <circle r="190" fill="#fff" opacity=".18"/>
        <circle r="166" fill="#fff" stroke="#ffd23f" stroke-width="10"/>
        ${ICONS[key].replace('<svg ', '<svg x="-150" y="-150" width="300" height="300" ')}
        <g class="voters" transform="translate(0 230)"></g>
      </g>`;
    ui.innerHTML = `<rect width="${W}" height="${H}" fill="#0b0d2a" opacity=".45"/>${card(470, a, 0)}${card(1130, b, 1)}
      <g transform="translate(800 380)"><circle r="46" fill="#fff"/><circle id="vring" r="38" fill="none" stroke="#ffd23f" stroke-width="10" stroke-dasharray="239" stroke-dashoffset="0" transform="rotate(-90)"/></g>`;
    ui.setAttribute('opacity', 0);
    await tween(350, (p) => ui.setAttribute('opacity', p));
    ctx.refresh();
    sfx.ding();
    const t0 = performance.now();
    let doneAt = 0;
    while (alive) {
      const el2 = performance.now() - t0;
      const ring = q('#vring');
      if (ring) ring.setAttribute('stroke-dashoffset', 239 * Math.min(1, el2 / VOTE_MS));
      const online = players.filter((c) => ctx.isOnline(c));
      const all = online.length > 0 && online.every((c) => myVote[c] != null);
      if (all && !doneAt) doneAt = performance.now() + 1200;
      if (el2 > VOTE_MS || (doneAt && performance.now() > doneAt)) break;
      await sleep(100);
    }
    if (!alive) throw new Error('stop');
    const count = [0, 0];
    for (const v of Object.values(myVote)) count[v]++;
    const win = count[0] === count[1] ? (Math.random() < 0.5 ? 0 : 1) : count[0] > count[1] ? 0 : 1;
    mode = 'story';
    ctx.refresh();
    // winnaar groeit, verliezer verdwijnt
    const cards = ui.querySelectorAll('.card');
    const ringG = q('#vring'); if (ringG) ringG.parentNode.remove();
    sfx.fanfare();
    const xs = [470, 1130];
    await tween(800, (p) => {
      const e = ease(p);
      cards[win].setAttribute('transform', `translate(${xs[win] + (800 - xs[win]) * e} 380) scale(${1 + 0.15 * Math.sin(p * Math.PI)})`);
      cards[1 - win].setAttribute('opacity', 1 - p);
    });
    await wait(700);
    await tween(400, (p) => ui.setAttribute('opacity', 1 - p));
    ui.innerHTML = '';
    return win;
  }
  function drawVoters() {
    const ui = q('#ui');
    [0, 1].forEach((i) => {
      const g = ui.querySelector(`.card[data-i="${i}"] .voters`);
      if (!g) return;
      const who = Object.entries(myVote).filter(([, v]) => v === i).map(([c]) => c);
      const s = 0.55, w = 62;
      g.innerHTML = who.map((c, k) => `<g transform="translate(${(k - (who.length - 1) / 2) * w - 50 * s} ${-60 * s}) scale(${s})"><circle cx="50" cy="60" r="58" fill="#fff"/>${avatarG(c, 'joy')}</g>`).join('');
    });
  }

  /* -------------------------------------------- samen tikken */
  async function tapTogether(target, icon) {
    tapIdx++;
    for (const c of players) taps[c][tapIdx] = 0;
    tapCount = 0;
    const online = Math.max(1, players.filter((c) => ctx.isOnline(c)).length);
    tapGoal = Math.round(10 + online * 6);
    tapTarget = target;
    tapIcon = icon;
    mode = 'tap';
    const ui = q('#ui');
    ui.innerHTML = `<g transform="translate(${target.x} ${target.y})"><circle r="${target.r}" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="22"/>
      <circle id="tring" r="${target.r}" fill="none" stroke="#ffd23f" stroke-width="22" stroke-linecap="round" stroke-dasharray="${2 * Math.PI * target.r}" stroke-dashoffset="${2 * Math.PI * target.r}" transform="rotate(-90)"/></g>`;
    ui.setAttribute('opacity', 1);
    ctx.refresh();
    const t0 = performance.now();
    while (alive && tapCount < tapGoal && performance.now() - t0 < TAP_MS) await sleep(80);
    if (!alive) throw new Error('stop');
    // altijd gelukt: wat nog ontbreekt, vult het elfje aan
    tapCount = tapGoal;
    updateRing();
    mode = 'story';
    ctx.refresh();
    sfx.cheer();
    burst(target.x, target.y, 40);
    await wait(900);
    await tween(300, (p) => ui.setAttribute('opacity', 1 - p));
    ui.innerHTML = '';
  }
  function updateRing() {
    const r = q('#tring');
    if (!r || !tapTarget) return;
    const L = 2 * Math.PI * tapTarget.r;
    r.setAttribute('stroke-dashoffset', L * (1 - Math.min(1, tapCount / tapGoal)));
  }
  function sparkFrom(c) {
    const p = P[c];
    if (!p || !tapTarget) return;
    const col = CHAR[c].color;
    const s = tapIcon === 'knuffel' ? el('path', { d: 'M0 10 C-22 -6 -15 -24 0 -12 C15 -24 22 -6 0 10 Z', fill: '#ff4f9a', stroke: '#fff', 'stroke-width': 2 }) : el('polygon', { points: '0,-14 4,-4 14,-4 6,3 9,13 0,7 -9,13 -6,3 -14,-4 -4,-4', fill: col, stroke: '#fff', 'stroke-width': 2 });
    q('#fx').appendChild(s);
    const x0 = p.x, y0 = p.y - 120 * psc + partyDY;
    const tx = tapTarget.x + rnd(-40, 40), ty = tapTarget.y + rnd(-40, 40);
    tween(600, (t) => {
      const e = ease(t);
      s.setAttribute('transform', `translate(${x0 + (tx - x0) * e} ${y0 + (ty - y0) * e - Math.sin(t * Math.PI) * 160}) rotate(${t * 400}) scale(${1.3 - t * 0.6})`);
      if (t >= 1) s.remove();
    });
  }
  function burst(x, y, nr) {
    for (let i = 0; i < nr; i++) {
      const col = ['#ffd23f', '#ff8fcf', '#7fd0ff', '#9be15d', '#ffffff'][i % 5];
      const s = el('circle', { r: rnd(5, 11), fill: col });
      q('#fx').appendChild(s);
      const a = rnd(0, Math.PI * 2), v = rnd(200, 520);
      tween(rnd(900, 1400), (t) => {
        s.setAttribute('cx', x + Math.cos(a) * v * t);
        s.setAttribute('cy', y + Math.sin(a) * v * t + 300 * t * t);
        s.setAttribute('opacity', 1 - t);
        if (t >= 1) s.remove();
      });
    }
  }

  /* -------------------------------------------- het verhaal */
  async function story() {
    const cast = () => q('#cast');
    await backdrop('village');
    await wait(500);
    await say('intro1');
    // waar was de maan? een vraagteken in de lucht
    q('#moonspot').innerHTML = `<circle r="90" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="14 16" opacity=".5"/><path d="M-24 -28 q0 -32 26 -32 q28 0 28 26 q0 18 -24 28 v18" stroke="#fff" stroke-width="12" fill="none" stroke-linecap="round" opacity=".7"/><circle cx="6" cy="46" r="8" fill="#fff" opacity=".7"/>`;
    sfx.boing();
    await say('intro2');
    setPartyMood('happy');
    await say('intro3');
    // Lichtje komt aangevlogen
    elf.setAttribute('opacity', 1);
    elfPos.tx = 860; elfPos.ty = 420;
    sfx.magic();
    await say('elf1');
    await say('elf2');
    await say('elf3');
    const c1 = await choose('bos', 'brug');
    elfPos.tx = 820; elfPos.ty = 380;

    if (c1 === 0) {
      await backdrop('forest', `<g id="wolly" transform="translate(1080 800) scale(1.05)">${wollySVG('sad')}</g>`);
      await say('bos1');
      sfx.howl(true);
      await say('bos2');
      await say('bos3');
      await tapTogether({ x: 1080, y: 600, r: 230 }, 'wolf');
      const w = q('#wolly');
      w.innerHTML = wollySVG('howl');
      sfx.howl(false);
      await wait(1500);
      w.innerHTML = wollySVG('happy');
      await say('bos4');
      friend = 'wolly';
      friendG.innerHTML = `<g transform="scale(.42)">${wollySVG('happy')}</g>`;
      await tween(700, (p) => w.setAttribute('opacity', 1 - p));
    } else {
      const batsHTML = [0, 1, 2, 3].map((i) => `<g class="bat" transform="translate(${640 + i * 110} ${500 + (i % 2) * 22}) rotate(180)">${batSVG(false)}<path d="M0 22 v${(i % 2) * 22 + 46}" stroke="#4a3590" stroke-width="3"/></g>`).join('');
      await backdrop('bridge', `<g id="bats">${batsHTML}</g>`);
      await say('brug1');
      await say('brug2');
      await tapTogether({ x: 800, y: 580, r: 230 }, 'vleermuis');
      sfx.squeak();
      const bats = [...cast().querySelectorAll('.bat')];
      bats.forEach((b) => (b.innerHTML = batSVG(true)));
      await tween(1400, (p) => bats.forEach((b, i) => b.setAttribute('transform', `translate(${640 + i * 110 + Math.sin(p * 8 + i) * 40} ${500 + (i % 2) * 22 - p * 260 + Math.sin(p * 12 + i) * 20}) rotate(${180 - 180 * Math.min(1, p * 2)})`)));
      await say('brug3');
      friend = 'bats';
      friendG.innerHTML = [0, 1, 2].map((i) => `<g class="fbat" transform="translate(${i * 60} ${-i * 30}) scale(.7)">${batSVG(true)}</g>`).join('');
    }

    await backdrop('cross');
    await say('mid1');
    await say('mid2');
    const c2 = await choose('kasteel', 'uil');
    if (c2 === 0) {
      await backdrop('castle', `<g id="tandje" transform="translate(800 860) scale(1.25)" opacity="0">${tandjeSVG()}</g>`);
      sfx.knock();
      await wait(900);
      const t = q('#tandje');
      await tween(700, (p) => t.setAttribute('opacity', p));
      await say('kas1');
      await say('kas2');
      await say('kas3');
    } else {
      await backdrop('owltree', `<g id="owl" transform="translate(1080 560) scale(.95)">${owlSVG()}</g>`);
      sfx.hoot();
      await say('uil1');
      q('#owl').innerHTML = owlSVG(true);
      sfx.hoot();
      await say('uil2');
      q('#owl').innerHTML = owlSVG(false);
    }

    // naar boven, naar de wolken
    q('#moonspot').innerHTML = '';
    await backdrop('clouds', `<g id="moon" transform="translate(1120 360)">${moonSVG(false)}</g><g id="zzz"></g>`);
    partyTarget = -60;
    await say('wolk1');
    sfx.snore();
    await say('wolk2');
    await say('wolk3');
    const c3 = await choose('lied', 'veer');
    if (c3 === 0) {
      await say('lied1');
      singing = true;
      await tapTogether({ x: 1120, y: 360, r: 190 }, 'lied');
      singing = false;
    } else {
      await say('kiet1');
      tickling = true;
      await tapTogether({ x: 1120, y: 360, r: 190 }, 'veer');
      tickling = false;
    }
    // de maan wordt wakker
    snoring = false;
    q('#zzz').innerHTML = '';
    q('#moon').innerHTML = moonSVG(true);
    sfx.magic();
    setPartyMood('joy');
    await say('end1');
    await say('end2');
    // terug naar het dorp, nu met de maan
    partyTarget = 0;
    await backdrop('village');
    q('#moonspot').innerHTML = `<g transform="scale(.9)">${moonSVG(true)}</g>`;
    await tween(1200, (p) => q('#brighter').setAttribute('opacity', p * 0.55));
    dancing = true;
    ctx.startMusic('lobby');
    await say('end3');
    await say('end4');
    ctx.stopMusic();
    await say('end5');
    sfx.fanfare();
    for (let i = 0; i < 4; i++) { burst(rnd(300, 1300), rnd(150, 400), 30); await wait(350); }
    await wait(1800);
    finish();
  }


  /* -------------------------------------------- verhaal 2: het gevallen sterretje */
  const sterG = q('#ster');
  const ST = { x: 0, y: 0, tx: 0, ty: 0, s: 0.8, ts: 0.8, on: false, mood: '' };
  function sterMood(m) { if (ST.mood !== m) { ST.mood = m; sterG.innerHTML = `<g class="sin">${starKidSVG(m)}</g>`; } }
  function sterAt(x, y, s) { ST.x = ST.tx = x; ST.y = ST.ty = y; ST.s = ST.ts = s; ST.on = true; }
  let carrier = null;
  const flakes = [];
  function startSnow() {
    const g = q('#snow');
    for (let i = 0; i < 70; i++) {
      const c = el('circle', { r: rnd(3, 7), fill: '#fff', opacity: rnd(0.5, 0.95) });
      g.appendChild(c);
      flakes.push({ c, x: rnd(0, W), y: rnd(-H, H), v: rnd(40, 90), ph: rnd(0, 6) });
    }
  }
  async function story2() {
    startSnow();
    await backdrop('snowvillage');
    await wait(500);
    await say('sterintro1');
    await say('sterintro2');
    // een sterretje tuimelt uit de hemel
    const fall = el('g', {}, starKidSVG('sad'));
    q('#fx').appendChild(fall);
    sfx.whee();
    await tween(1600, (p) => fall.setAttribute('transform', `translate(${1250 - p * 900} ${120 + p * 640 - Math.sin(p * Math.PI) * 80}) scale(${0.45 - p * 0.2}) rotate(${p * 620})`));
    fall.remove();
    sfx.plop();
    await say('sterintro3');
    elf.setAttribute('opacity', 1);
    elfPos.tx = 860; elfPos.ty = 420;
    sfx.magic();
    await say('sterelf1');
    await say('sterelf2');
    const c1 = await choose('sneeuw', 'vijver');
    elfPos.tx = 820; elfPos.ty = 360;

    if (c1 === 0) {
      await backdrop('snowfield', `<g id="mound" transform="translate(1000 830)">${moundSVG()}</g><g id="wolly" transform="translate(1370 810) scale(.85)">${wollySVG('happy')}</g>`);
      await say('sneeuw1');
      await say('sneeuw2');
      await say('sneeuw3');
      await tapTogether({ x: 1000, y: 680, r: 210 }, 'wolf');
      const m = q('#mound');
      sfx.poof();
      await tween(700, (p) => m.setAttribute('transform', `translate(1000 830) scale(${1 + 0.25 * p} ${1 - 0.85 * p})`));
      sterMood('sad');
      sterAt(1000, 720, 0.2);
      ST.ts = 1; ST.ty = 600;
      sfx.magic();
      q('#wolly').innerHTML = wollySVG('howl');
      sfx.howl(false);
      await say('sneeuw4');
      const w = q('#wolly');
      w.innerHTML = wollySVG('happy');
      friend = 'wolly';
      friendG.innerHTML = `<g transform="scale(.42)">${wollySVG('happy')}</g>`;
      await tween(700, (p) => w.setAttribute('opacity', 1 - p));
    } else {
      const bats = [0, 1, 2].map((i) => `<g class="skater" data-i="${i}">${batSVG(true)}</g>`).join('');
      await backdrop('icepond', `<g id="ice" transform="translate(800 640)">${iceBlockSVG()}</g><g id="skaters">${bats}</g>`);
      await say('vijver1');
      await say('vijver2');
      await tapTogether({ x: 800, y: 620, r: 200 }, 'blaas');
      const ice = q('#ice');
      sfx.poof();
      sterMood('sad');
      sterAt(800, 640, 0.75);
      await tween(900, (p) => { ice.setAttribute('opacity', 1 - p); ice.setAttribute('transform', `translate(800 ${640 + p * 40}) scale(${1 + p * 0.2} ${1 - p * 0.6})`); });
      ice.remove();
      ST.ts = 1; ST.ty = 560;
      sfx.magic();
      await say('vijver3');
      friend = 'bats';
      friendG.innerHTML = [0, 1, 2].map((i) => `<g transform="translate(${i * 60} ${-i * 30}) scale(.7)">${batSVG(true)}</g>`).join('');
    }
    await say('ster1');
    await say('ster2');
    const c2 = await choose('vampier', 'uil');
    // Sterretje gaat mee met de groep
    ST.tx = 560; ST.ty = 640; ST.ts = 0.6;
    if (c2 === 0) {
      await backdrop('flight', `<g id="carrier">${tandjeFlySVG()}</g>`);
      carrier = 'tandje';
      sfx.whoosh();
      await say('tandje1');
      await say('tandje2');
    } else {
      await backdrop('flight', `<g id="carrier">${owlFlySVG()}</g>`);
      carrier = 'owl';
      sfx.hoot();
      await say('oehoe1');
      await say('oehoe2');
    }
    carrier = null;
    partyTarget = -60;
    await backdrop('heaven');
    ST.tx = 800; ST.ty = 400; ST.ts = 1.6;
    await say('hemel1');
    await say('hemel2');
    const c3 = await choose('lied', 'knuffel');
    if (c3 === 0) {
      await say('klied1');
      singing = true;
      await tapTogether({ x: 800, y: 400, r: 200 }, 'lied');
      singing = false;
    } else {
      await say('knuffel1');
      await tapTogether({ x: 800, y: 400, r: 200 }, 'knuffel');
    }
    sterMood('shine');
    sfx.magic();
    setPartyMood('joy');
    await say('sterend1');
    await say('sterend2');
    partyTarget = 0;
    ST.on = false;
    sterG.setAttribute('opacity', 0);
    await backdrop('snowvillage');
    sterAt(800, 300, 1.2);
    ST.tx = 800; ST.ty = 445; ST.ts = 0.55;
    sterG.setAttribute('opacity', 1);
    sfx.twinkle();
    await tween(1200, (p) => q('#brighter').setAttribute('opacity', p * 0.45));
    dancing = true;
    ctx.startMusic('lobby');
    await say('sterend3');
    await say('sterend4');
    ctx.stopMusic();
    await say('sterend5');
    sfx.fanfare();
    for (let i = 0; i < 4; i++) { burst(rnd(300, 1300), rnd(150, 400), 30); await wait(350); }
    await wait(1800);
    finish();
  }

  function finish() {
    const nVotes = 3, nTaps = Math.max(1, tapIdx + 1);
    const scores = {};
    for (const c of players) {
      const v = votes[c] / nVotes;
      const t = taps[c].reduce((a, k) => a + Math.min(1, (k || 0) / TAP_GOAL), 0) / nTaps;
      scores[c] = Math.round(30 + 35 * Math.min(1, v) + 35 * Math.min(1, t));
    }
    ctx.finish(scores);
  }

  /* -------------------------------------------- animatie */
  let partyTarget = 0;
  let singing = false, tickling = false, snoring = true, dancing = false;
  let last = performance.now();
  const t0 = last;
  let raf = 0;
  let zT = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = (now - t0) / 1000;

    // verhaal 2: sterretje volgt zijn doel
    if (ST.on) {
      ST.x += (ST.tx - ST.x) * Math.min(1, dt * 2);
      ST.y += (ST.ty - ST.y) * Math.min(1, dt * 2);
      ST.s += (ST.ts - ST.s) * Math.min(1, dt * 2);
      const pulse = ST.mood === 'shine' ? 1 + Math.sin(t * 4) * 0.05 : 1;
      sterG.setAttribute('transform', `translate(${ST.x} ${ST.y + Math.sin(t * 2) * 8 + (ST.ty > 600 ? partyDY : 0)}) scale(${ST.s * pulse}) rotate(${Math.sin(t * 1.5) * 8})`);
    }
    for (const f of flakes) {
      f.y += f.v * dt;
      if (f.y > H + 10) { f.y = -10; f.x = rnd(0, W); }
      f.c.setAttribute('cx', f.x + Math.sin(t + f.ph) * 20);
      f.c.setAttribute('cy', f.y);
    }
    const car = q('#carrier');
    if (car && carrier) {
      car.setAttribute('transform', `translate(${800 + Math.sin(t * 0.6) * 160} ${400 + Math.sin(t * 1.2) * 30}) rotate(${Math.sin(t * 0.6) * 6})`);
      car.querySelectorAll('.flap').forEach((w, i) => w.setAttribute('transform', `${i ? 'scale(-1 1) ' : ''}translate(0 -80) scale(1 ${0.75 + Math.sin(t * 6) * 0.25}) translate(0 80)`));
    }
    svg.querySelectorAll('#cast .skater').forEach((b, i) => {
      const a = t * 0.9 + i * 2.1;
      b.setAttribute('transform', `translate(${800 + Math.cos(a) * 470} ${760 + Math.sin(a) * 70}) rotate(${Math.sin(a * 2) * 15}) scale(${Math.cos(a) > 0 ? 1 : -1} 1)`);
    });
    svg.querySelectorAll('#bg .hstar').forEach((h, i) => h.setAttribute('opacity', 0.6 + Math.abs(Math.sin(t * 1.4 + i)) * 0.4));
    svg.querySelectorAll('#bg .glint').forEach((g) => g.setAttribute('opacity', 0.4 + Math.abs(Math.sin(t * 3)) * 0.6));

    // sterren twinkelen
    q('#stars').setAttribute('opacity', 0.85 + Math.sin(t * 2) * 0.15);
    // groep
    partyDY += (partyTarget - partyDY) * Math.min(1, dt * 2);
    Object.values(P).forEach((p, i) => {
      const hop = dancing ? Math.abs(Math.sin(t * 5 + i)) * 40 : Math.abs(Math.sin(t * 2.2 + i * 0.8)) * 6;
      const s = psc;
      p.g.setAttribute('transform', `translate(${p.x - 50 * s} ${p.y - 120 * s - hop + partyDY}) scale(${s})`);
    });
    const lastX = 140 + (n - 1) * step;
    if (friend === 'wolly') friendG.setAttribute('transform', `translate(${lastX + 130} ${880 + partyDY - (dancing ? Math.abs(Math.sin(t * 5)) * 30 : 0)})`);
    if (friend === 'bats') friendG.setAttribute('transform', `translate(${lastX + 90 + Math.sin(t * 2) * 20} ${700 + partyDY + Math.sin(t * 3) * 20})`);

    // elfje zweeft
    elfPos.x += (elfPos.tx - elfPos.x) * Math.min(1, dt * 1.5);
    elfPos.y += (elfPos.ty - elfPos.y) * Math.min(1, dt * 1.5);
    elf.setAttribute('transform', `translate(${elfPos.x + Math.sin(t * 1.3) * 30} ${elfPos.y + Math.sin(t * 2.1) * 18})`);
    elf.querySelectorAll('.wing').forEach((w, i) => w.setAttribute('opacity', 0.55 + Math.abs(Math.sin(t * 14 + i)) * 0.4));

    // vuurvliegjes in het bos
    svg.querySelectorAll('#bg .flies circle').forEach((c, i) => c.setAttribute('opacity', 0.3 + Math.abs(Math.sin(t * 1.5 + i)) * 0.7));

    // zzz van de slapende maan
    const zz = q('#zzz');
    if (zz && snoring) {
      zT += dt;
      if (zT > 1.1) {
        zT = 0;
        const z = el('text', { x: 1220, y: 260, 'font-size': 54, 'font-weight': 900, fill: '#fff', 'font-family': 'system-ui' });
        z.textContent = 'z';
        zz.appendChild(z);
        tween(2600, (p) => { z.setAttribute('x', 1220 + p * 120 + Math.sin(p * 8) * 14); z.setAttribute('y', 260 - p * 200); z.setAttribute('opacity', 1 - p); if (p >= 1) z.remove(); });
      }
    }
    const moon = q('#moon');
    if (moon) {
      const wig = tickling ? Math.sin(t * 30) * 4 : singing ? Math.sin(t * 6) * 3 : Math.sin(t) * 2;
      moon.setAttribute('transform', `translate(1120 ${360 + Math.sin(t * 1.4) * 8}) rotate(${wig})`);
    }

    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i];
      const p = Math.min(1, (now - tw.t0) / tw.ms);
      tw.fn(p);
      if (p >= 1) { tweens.splice(i, 1); tw.done(); }
    }
    if (alive) raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  // Verhaal 2 (het gevallen sterretje) staat uit. Zet op true om af te wisselen.
  const TWEE_VERHALEN = false;
  let which = 1;
  if (TWEE_VERHALEN) try {
    which = +(localStorage.getItem('sprookje-nr') || 1) === 2 ? 2 : 1;
    localStorage.setItem('sprookje-nr', which === 1 ? 2 : 1);
  } catch (e) {}
  if (window._sprookjeKies) which = window._sprookjeKies; // alleen om te testen
  (which === 2 ? story2() : story()).catch((e) => { if (e.message !== 'stop') console.error(e); });

  return {
    view(char) {
      if (!P[char]) return { screen: 'watch' };
      if (mode === 'choice') return { screen: 'choice', opts: choiceOpts, vote: myVote[char] ?? null };
      if (mode === 'tap') return { screen: 'button', icon: tapIcon };
      return { screen: 'watch' };
    },
    input(char, msg) {
      if (!P[char]) return;
      if (mode === 'choice' && msg.a === 'pick' && (msg.v === 0 || msg.v === 1)) {
        if (myVote[char] == null) votes[char]++;
        myVote[char] = msg.v;
        sfx.vote();
        drawVoters();
        ctx.refresh();
      }
      if (mode === 'tap' && msg.a === 'tap') {
        taps[char][tapIdx] = (taps[char][tapIdx] || 0) + 1;
        tapCount++;
        updateRing();
        sparkFrom(char);
        if (tapIcon === 'lied') sfx.note(); else if (tapIcon === 'veer') sfx.tickle(); else if (tapIcon === 'knuffel') sfx.heart(); else if (tapIcon === 'blaas') sfx.toss(); else sfx.pop();
      }
    },
    playerLeft() {},
    _debug: () => ({ mode, votes, taps, fast: () => { FAST = true; hush(); } }),
    stop() {
      alive = false;
      hush();
      cancelAnimationFrame(raf);
    },
  };
}
