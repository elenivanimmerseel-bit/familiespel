// SPEL 2 - MAMA EN PAPA: de fietsrace door Niel
// Iedereen fietst van het huisje van Mama en Papa naar de Sint-Hubertusschool.
// Onderweg: het rusthuis, de dijk langs het water, de lange straat met bomen,
// het gemeentehuis en de kerk. Papa rijdt mee op zijn koersfiets, Mama met de fietskar.
// Tik op de gsm = trappen. Hoe sneller je tikt, hoe sneller je fietst.
// Niemand raakt achter: wie achterop raakt, wordt een beetje meegetrokken.
// Score: 30 voor meedoen + tot 70 naar hoeveel je getrapt hebt (100 keer = vol).
import { avatarG, CHAR } from './art.js';

const NS = 'http://www.w3.org/2000/svg';
const W = 1600, H = 900;
const GROUND = 610; // stoep / voet van de gebouwen
const ROAD_TOP = 650, ROAD_BOT = 880;
const FINISH = 8600;
const TAP_V = 60; // snelheid erbij per tik
const DRAG = 0.9;
const BASE_V = 110;
const MAX_V = 720;
const TAP_GOAL = 100;
const TIME_S = 55; // daarna fietst iedereen vanzelf naar de meet

const rnd = (a, b) => a + Math.random() * (b - a);

/* ------------------------------------------------------------ fietsen */
function wheel(x, r = 30, thin = false) {
  return `<g transform="translate(${x} -${r})"><circle r="${r}" fill="none" stroke="#333" stroke-width="${thin ? 5 : 7}"/>
    <g class="spokes">${[0, 45, 90, 135].map((a) => `<path d="M${-r + 4} 0 H${r - 4}" stroke="#bbb" stroke-width="2" transform="rotate(${a})"/>`).join('')}</g>
    <circle r="4" fill="#666"/></g>`;
}
// kind: 'race' (Papa), 'kar' (Mama met fietskar), 'steun' (klein fietsje met steuntjes), 'kind', 'gewoon'
function bikeSVG(kind, col) {
  const thin = kind === 'race';
  const s = kind === 'steun' || kind === 'kind' ? 0.8 : 1;
  const frame = `
    <path d="M-48 -30 L-14 -80 L2 -34 Z M2 -34 L34 -78 L-14 -80 M34 -78 L48 -30" fill="none" stroke="${col}" stroke-width="${thin ? 6 : 8}" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="2" cy="-34" r="7" fill="#555"/><g class="crank"><path d="M2 -34 L2 -18" stroke="#555" stroke-width="5" stroke-linecap="round"/><rect x="-6" y="-20" width="16" height="5" rx="2" fill="#333"/></g>
    <path d="M-24 -86 h22" stroke="#333" stroke-width="8" stroke-linecap="round"/>
    ${thin ? `<path d="M34 -78 L40 -92 Q60 -94 58 -78 Q56 -70 50 -72" stroke="#333" stroke-width="5" fill="none" stroke-linecap="round"/>`
      : `<path d="M34 -78 L30 -96 M22 -98 h18" stroke="#333" stroke-width="6" stroke-linecap="round"/>`}
    ${kind === 'gewoon' || kind === 'kar' ? `<path d="M-52 -50 Q-48 -62 -40 -62" stroke="#333" stroke-width="4" fill="none"/><path d="M48 -30 a30 30 0 0 0 -16 -26" stroke="${col}" stroke-width="5" fill="none"/>` : ''}
    ${kind === 'steun' ? `<path d="M50 -70 h24 v20 h-24 Z" fill="#d9a066" stroke="#a5713b" stroke-width="3"/><circle cx="58" cy="-74" r="6" fill="#ff6fae"/><circle cx="68" cy="-76" r="5" fill="#ffd23f"/>` : ''}`;
  const trainers = kind === 'steun' ? `<path d="M-48 -30 l-14 18" stroke="#888" stroke-width="4"/><circle cx="-64" cy="-10" r="10" fill="#fff" stroke="#555" stroke-width="4"/>` : '';
  const trailer = kind === 'kar' ? `
    <path d="M-48 -30 L-96 -30" stroke="#555" stroke-width="5"/>
    <g transform="translate(-150 0)">
      <path d="M-46 -26 V-86 Q-46 -100 -30 -100 H30 Q44 -100 46 -84 L54 -26 Z" fill="#ffd23f" stroke="#c99a00" stroke-width="4" stroke-linejoin="round"/>
      <path d="M-36 -90 H26 Q36 -90 38 -78 L42 -52 H-36 Z" fill="#bfe6ff" opacity=".8"/>
      <g transform="translate(-4 -66)"><circle r="14" fill="#c98a4a"/><circle cx="-11" cy="-11" r="6" fill="#c98a4a"/><circle cx="11" cy="-11" r="6" fill="#c98a4a"/><circle cx="-5" cy="-2" r="2.4" fill="#222"/><circle cx="5" cy="-2" r="2.4" fill="#222"/><ellipse cx="0" cy="5" rx="5" ry="3.5" fill="#f0c890"/></g>
      <path d="M-40 -100 L-56 -170" stroke="#555" stroke-width="3"/><path d="M-56 -170 l26 8 l-26 8 Z" fill="#ff6b35"/>
      ${wheel(4, 24)}
    </g>` : '';
  return `<g transform="scale(${s})">${trailer}${trainers}${wheel(-48, 30, thin)}${wheel(48, 30, thin)}${frame}</g>`;
}
const bikeKind = (c) => (c === 'papa' ? 'race' : c === 'mama' ? 'kar' : c === 'fenne' ? 'steun' : c === 'jokke' ? 'kind' : 'gewoon');

/* ------------------------------------------------------------ Niel (getekend) */
function huisje(x) {
  // rijhuis van Mama en Papa: lichte baksteen, hoge spitse gevel met driehoekig raam
  return `<g transform="translate(${x} ${GROUND})">
    <!-- buur links -->
    <rect x="-330" y="-250" width="200" height="250" fill="#8a5a44"/><path d="M-340 -250 L-330 -330 H-130 L-120 -250 Z" fill="#c4573a"/>
    <rect x="-300" y="-210" width="130" height="70" fill="#e8e8e8" stroke="#5a3a2a" stroke-width="4"/><rect x="-300" y="-110" width="80" height="90" fill="#efe9d8" stroke="#5a3a2a" stroke-width="4"/>
    <!-- het huisje -->
    <rect x="-130" y="-260" width="290" height="260" fill="#cfc5b2"/>
    ${Array.from({ length: 12 }, (_, i) => `<path d="M-130 ${-250 + i * 21} H160" stroke="#bdb29d" stroke-width="2"/>`).join('')}
    <path d="M-140 -258 L-120 -330 H90 L110 -258 Z" fill="#6f6a66"/>
    <rect x="-60" y="-318" width="50" height="16" fill="#cfe3f0" stroke="#555" stroke-width="3"/>
    <path d="M70 -258 V-310 L118 -380 L166 -310 V-258 Z" fill="#cfc5b2" stroke="#a89f8c" stroke-width="3"/>
    <path d="M100 -300 L118 -340 L136 -300 Z" fill="#3a4a5a"/>
    <rect x="-100" y="-220" width="54" height="68" fill="#3a4a5a" stroke="#222" stroke-width="5"/><path d="M-73 -220 v68 M-100 -186 h54" stroke="#222" stroke-width="3"/>
    <rect x="-20" y="-220" width="54" height="68" fill="#3a4a5a" stroke="#222" stroke-width="5"/><path d="M7 -220 v68 M-20 -186 h54" stroke="#222" stroke-width="3"/>
    <rect x="-110" y="-120" width="130" height="104" fill="#5a7080" stroke="#222" stroke-width="6"/>${[-1, 0, 1].map((k) => `<path d="M${-45 + k * 32} -120 v104" stroke="#222" stroke-width="3"/>`).join('')}<path d="M-110 -70 h130" stroke="#222" stroke-width="3"/>
    <rect x="50" y="-124" width="44" height="124" fill="#5a7080" stroke="#222" stroke-width="6"/>
    <path d="M150 -150 V-40" stroke="#888" stroke-width="5"/>
    <!-- buur rechts -->
    <rect x="160" y="-260" width="200" height="260" fill="#8a6450"/><path d="M160 -258 L170 -320 H350 L360 -258 Z" fill="#5f5a58"/>
    <rect x="190" y="-220" width="60" height="80" fill="#e8eef5" stroke="#333" stroke-width="3"/><rect x="176" y="-224" width="14" height="88" fill="#3a3a3a"/><rect x="250" y="-224" width="14" height="88" fill="#3a3a3a"/>
    <!-- haagjes -->
    <ellipse cx="-180" cy="-14" rx="70" ry="30" fill="#4c8c3b"/><ellipse cx="-60" cy="-10" rx="70" ry="26" fill="#5a9c44"/><ellipse cx="240" cy="-14" rx="90" ry="32" fill="#4c8c3b"/>
    <g transform="translate(-20 -40)"><path d="M-20 -14 l40 0 l-6 -12 h-28 Z" fill="#e8323c"/><path d="M-14 -20 q14 -16 28 0" stroke="#e8323c" stroke-width="6" fill="none"/><circle cx="0" cy="-34" r="5" fill="#ff6fae"/></g>
  </g>`;
}
function rusthuis(x) {
  return `<g transform="translate(${x} ${GROUND})">
    ${tree(-330, 0, 1.15)}
    <rect x="-260" y="-300" width="520" height="300" fill="#efe3b0" stroke="#d8c98a" stroke-width="3"/>
    <path d="M-280 -298 L-240 -400 H240 L280 -298 Z" fill="#5d6670"/>
    <path d="M-70 -300 V-400 Q0 -470 70 -400 V-300 Z" fill="#efe3b0" stroke="#c9b468" stroke-width="4"/>
    <rect x="-22" y="-400" width="44" height="56" rx="20" fill="#e8eef5" stroke="#555" stroke-width="3"/>
    <path d="M-16 -440 q16 -14 32 0" stroke="#c9a650" stroke-width="5" fill="none"/>
    <path d="M0 -470 v-40" stroke="#333" stroke-width="3"/>
    <rect x="-190" y="-396" width="40" height="44" rx="18" fill="#efe3b0" stroke="#c9b468" stroke-width="3"/><rect x="-180" y="-386" width="20" height="28" fill="#e8eef5"/>
    ${[-220, -150, -80, 60, 130, 200].map((wx) => `<rect x="${wx - 20}" y="-270" width="40" height="62" fill="#e8eef5" stroke="#333" stroke-width="4"/><rect x="${wx - 20}" y="-160" width="40" height="62" fill="#e8eef5" stroke="#333" stroke-width="4"/>`).join('')}
    <rect x="-40" y="-282" width="80" height="16" fill="#555"/><rect x="-26" y="-270" width="52" height="62" fill="#e8eef5" stroke="#333" stroke-width="4"/>
    <path d="M-34 0 V-110 Q0 -136 34 -110 V0 Z" fill="#fff" stroke="#555" stroke-width="4"/><path d="M0 -122 V0" stroke="#555" stroke-width="3"/>
    <path d="M-260 -230 h520" stroke="#e0d090" stroke-width="5"/>
    <!-- smeedijzeren poort -->
    <g fill="none" stroke="#1d1d1d" stroke-width="5">
      ${Array.from({ length: 8 }, (_, i) => `<path d="M${-400 + i * 18} 0 V-120"/>`).join('')}${Array.from({ length: 8 }, (_, i) => `<path d="M${280 + i * 18} 0 V-120"/>`).join('')}
      <path d="M-400 -100 H-274 M280 -100 H406"/>
    </g>
    <rect x="-286" y="-160" width="24" height="160" fill="#1d1d1d"/><rect x="262" y="-160" width="24" height="160" fill="#1d1d1d"/>
    <circle cx="274" cy="-180" r="18" fill="#fff" stroke="#ccc" stroke-width="2"/>
    ${tree(360, 0, 1.3)}
  </g>`;
}
function dijk(x) {
  return `<g transform="translate(${x} 0)">
    <rect x="-700" y="${GROUND - 170}" width="2100" height="190" fill="#7fb6d9"/>
    ${Array.from({ length: 16 }, (_, i) => `<path d="M${-660 + i * 130} ${GROUND - 120 + (i % 3) * 30} h50" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/>`).join('')}
    <path d="M-700 ${GROUND - 170} Q-400 ${GROUND - 200} 0 ${GROUND - 178} T700 ${GROUND - 182} T1400 ${GROUND - 172} V${GROUND - 165} H-700 Z" fill="#8fbf7a"/>
    ${[-500, 200, 900].map((px) => pylon(px, GROUND - 180)).join('')}
    <path d="M-500 ${GROUND - 436} Q-150 ${GROUND - 380} 200 ${GROUND - 436} Q550 ${GROUND - 380} 900 ${GROUND - 436} M-500 ${GROUND - 396} Q-150 ${GROUND - 340} 200 ${GROUND - 396} Q550 ${GROUND - 340} 900 ${GROUND - 396}" stroke="#555" stroke-width="2" fill="none"/>
    ${Array.from({ length: 26 }, (_, i) => `<g transform="translate(${-680 + i * 80 + (i % 2) * 20} ${GROUND})"><path d="M0 0 Q-4 -50 -8 -90 M6 0 Q10 -40 16 -76 M-6 0 Q-14 -30 -24 -56" stroke="#a68a4a" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="-12" y="-104" width="8" height="24" rx="4" fill="#7a5a2a"/></g>`).join('')}
    <g transform="translate(400 ${GROUND - 160})"><path d="M-40 0 Q0 20 40 0 L30 -10 H-30 Z" fill="#fff" stroke="#888" stroke-width="2"/><path d="M0 -10 V-50 L24 -14 Z" fill="#ff6b35"/></g>
  </g>`;
}
function pylon(x, y) {
  return `<g transform="translate(${x} ${y})" stroke="#666" stroke-width="4" fill="none">
    <path d="M-30 0 L-8 -270 L8 -270 L30 0 M-24 -60 L24 -60 M-18 -130 L18 -130 M-12 -200 L12 -200 M-24 -60 L18 -130 M24 -60 L-18 -130 M-18 -130 L12 -200 M18 -130 L-12 -200"/>
    <path d="M-60 -250 H60 M-44 -210 H44"/>
  </g>`;
}
function tree(x, y, s = 1, c = '#4caf50') {
  return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-12" y="-110" width="24" height="112" fill="#7a5a3a"/>
    <circle cx="0" cy="-160" r="70" fill="${c}"/><circle cx="-50" cy="-120" r="48" fill="#5ab04a"/><circle cx="52" cy="-124" r="50" fill="#45a045"/></g>`;
}
function platanen(x0, x1) {
  // lange straat met platanen: stammen en een groen dak
  const n = Math.floor((x1 - x0) / 170);
  let out = '';
  for (let i = 0; i <= n; i++) {
    const x = x0 + i * 170;
    out += `<path d="M${x} ${GROUND + 4} Q${x - 6} ${GROUND - 140} ${x + 10} ${GROUND - 260} M${x + 4} ${GROUND - 200} Q${x - 40} ${GROUND - 260} ${x - 70} ${GROUND - 300} M${x + 8} ${GROUND - 220} Q${x + 50} ${GROUND - 280} ${x + 80} ${GROUND - 310}" stroke="#8a7a6a" stroke-width="22" fill="none" stroke-linecap="round"/>
      <path d="M${x - 4} ${GROUND - 60} q10 -20 4 -40" stroke="#c9bfa8" stroke-width="7" fill="none" opacity=".7"/>`;
  }
  out += `<path d="M${x0 - 180} 0 V${GROUND - 330} ${Array.from({ length: n + 3 }, (_, i) => `Q${x0 - 120 + i * 170} ${GROUND - 420} ${x0 - 40 + i * 170} ${GROUND - 330}`).join(' ')} V0 Z" fill="#6cbf4a"/>`;
  out += Array.from({ length: n * 3 }, (_, i) => `<circle cx="${x0 + rnd(-100, x1 - x0 + 100)}" cy="${rnd(20, GROUND - 330)}" r="${rnd(30, 70)}" fill="${['#5aae3c', '#7fcf55', '#4a9c34'][i % 3]}"/>`).join('');
  // zachte randen aan het begin en einde van het bladerdak
  const xEnd = x0 - 180 + (n + 3) * 170 - 140;
  out += [x0 - 180, xEnd].map((ex) => Array.from({ length: 6 }, (_, i) => `<circle cx="${ex + (i % 2 ? 30 : -30)}" cy="${30 + i * 50}" r="${70 - i * 4}" fill="${['#5aae3c', '#6cbf4a', '#4a9c34'][i % 3]}"/>`).join('')).join('');
  // huizen achter de bomen
  out = Array.from({ length: Math.floor((x1 - x0) / 420) }, (_, i) => {
    const hx = x0 + 80 + i * 420;
    return `<g transform="translate(${hx} ${GROUND})"><rect x="0" y="-200" width="240" height="200" fill="${['#9a6a52', '#e8e2d6', '#b5805e'][i % 3]}"/><path d="M-12 -198 L120 -290 L252 -198 Z" fill="#4a4a5a"/><rect x="30" y="-160" width="50" height="60" fill="#dfefff" stroke="#fff" stroke-width="5"/><rect x="150" y="-160" width="50" height="60" fill="#dfefff" stroke="#fff" stroke-width="5"/><rect x="100" y="-90" width="40" height="90" fill="#5a3a2a"/></g>`;
  }).join('') + out;
  return out;
}
function gemeentehuis(x) {
  const band = (y) => `<path d="M-300 ${y} H300" stroke="#f4efe6" stroke-width="7"/>`;
  return `<g transform="translate(${x} ${GROUND})">
    <rect x="-300" y="-320" width="600" height="320" fill="#c45a3a"/>
    ${band(-300)}${band(-210)}${band(-120)}${band(-30)}
    <!-- trapgevel links -->
    <path d="M-300 -320 V-400 H-280 V-430 H-260 V-460 H-240 V-490 H-180 V-460 H-160 V-430 H-140 V-400 H-120 V-320 Z" fill="#c45a3a" stroke="#f4efe6" stroke-width="5"/>
    <rect x="-230" y="-460" width="40" height="50" fill="#dfefff" stroke="#f4efe6" stroke-width="5"/>
    <path d="M-120 -320 L-90 -400 H280 L300 -320 Z" fill="#4e5560"/>
    ${[-20, 100, 220].map((dx) => `<rect x="${dx - 22}" y="-392" width="44" height="50" fill="#c45a3a" stroke="#f4efe6" stroke-width="4"/><rect x="${dx - 12}" y="-382" width="24" height="32" fill="#dfefff"/>`).join('')}
    ${[-250, -170, -60, 40, 140, 240].map((wx) => [-280, -190, -100].map((wy) => `<rect x="${wx - 24}" y="${wy}" width="48" height="66" fill="#3a5f8a" stroke="#f4efe6" stroke-width="5"/>`).join('')).join('')}
    ${[-170, 40, 140, 240].map((wx) => `<g transform="translate(${wx} -100)"><rect x="-30" y="66" width="60" height="12" fill="#6b4a2a"/>${[-20, -8, 4, 16].map((fx) => `<circle cx="${fx}" cy="62" r="8" fill="${fx % 8 ? '#ff4f9a' : '#e85aff'}"/>`).join('')}</g>`).join('')}
    <path d="M-120 0 V-80 Q-80 -110 -40 -80 V0 Z" fill="#5a3418" stroke="#f4efe6" stroke-width="5"/>
    <path d="M-140 -96 L-80 -130 L-20 -96 Z" fill="#3a6a5a"/>
    <!-- tuintje met grassen -->
    ${Array.from({ length: 22 }, (_, i) => `<path d="M${-320 + i * 30} 0 q-6 -30 -14 -40 M${-316 + i * 30} 0 q4 -30 12 -42" stroke="#6a9a3a" stroke-width="4" fill="none"/>`).join('')}
  </g>`;
}
function kerk(x) {
  return `<g transform="translate(${x} ${GROUND})">
    <rect x="-80" y="-520" width="160" height="520" fill="#b86a4a" stroke="#8a4a32" stroke-width="4"/>
    <path d="M-92 -516 L0 -700 L92 -516 Z" fill="#4e5560"/>
    <path d="M0 -700 v-60 M-22 -738 h44" stroke="#c9a650" stroke-width="8" stroke-linecap="round"/>
    <circle cx="0" cy="-440" r="36" fill="#fff" stroke="#8a4a32" stroke-width="5"/><path d="M0 -440 V-466 M0 -440 L18 -432" stroke="#333" stroke-width="5" stroke-linecap="round"/>
    <path d="M-30 -330 V-380 Q0 -410 30 -380 V-330 Z" fill="#3a5f8a" stroke="#8a4a32" stroke-width="4"/>
    <path d="M-40 0 V-120 Q0 -170 40 -120 V0 Z" fill="#5a3418"/>
    <rect x="80" y="-300" width="360" height="300" fill="#c47a5a" stroke="#8a4a32" stroke-width="4"/>
    <path d="M70 -300 L130 -400 H400 L450 -300 Z" fill="#4e5560"/>
    ${[150, 250, 350].map((wx) => `<path d="M${wx - 22} -80 V-220 Q${wx} -250 ${wx + 22} -220 V-80 Z" fill="#7aa8d8" stroke="#8a4a32" stroke-width="4"/><path d="M${wx} -240 V-80 M${wx - 22} -160 H${wx + 22}" stroke="#ffd86b" stroke-width="2"/>`).join('')}
  </g>`;
}
function school(x) {
  return `<g transform="translate(${x} ${GROUND})">
    <!-- schoolgebouw -->
    <rect x="-200" y="-330" width="620" height="330" fill="#b5553a"/>
    <path d="M-210 -328 L-180 -410 H390 L430 -328 Z" fill="#5a2a22"/>
    ${[-160, -90, -20, 50, 120, 190, 260, 330, 390].map((wx) => [-300, -170].map((wy) => `<path d="M${wx - 20} ${wy + 100} V${wy + 14} Q${wx} ${wy - 6} ${wx + 20} ${wy + 14} V${wy + 100} Z" fill="#dfe8f0" stroke="#f0e0d0" stroke-width="5"/>`).join('')).join('')}
    <path d="M-200 -196 H420" stroke="#d9a080" stroke-width="5"/>
    <!-- kapel op de speelplaats -->
    <g transform="translate(-420 0)">
      <rect x="-130" y="-300" width="260" height="300" fill="#c0583a" stroke="#8a3a22" stroke-width="4"/>
      <path d="M-150 -296 L0 -470 L150 -296 Z" fill="#c0583a" stroke="#8a3a22" stroke-width="5"/>
      <path d="M0 -470 v-50 M-20 -500 h40" stroke="#555" stroke-width="7" stroke-linecap="round"/>
      <path d="M100 -296 L170 -320 L170 -10 L130 0" fill="#4e5560"/>
      ${[-40, 0, 40].map((wx, i) => `<path d="M${wx - 14} -200 V${i === 1 ? -330 : -300} Q${wx} ${i === 1 ? -350 : -320} ${wx + 14} ${i === 1 ? -330 : -300} V-200 Z" fill="#7aa8d8" stroke="#8a3a22" stroke-width="4"/>`).join('')}
      <path d="M-50 0 V-110 Q0 -170 50 -110 V0 Z" fill="#7a3a1a" stroke="#8a3a22" stroke-width="5"/>
      <rect x="-110" y="-180" width="44" height="54" fill="#e8c060" stroke="#8a6a2a" stroke-width="3"/>
    </g>
    <!-- hek en speelplaats -->
    <g stroke="#ddd" stroke-width="4">${Array.from({ length: 44 }, (_, i) => `<path d="M${-620 + i * 24} 0 V-70"/>`).join('')}<path d="M-620 -64 H436 M-620 -30 H436"/></g>
    <g transform="translate(240 -110)"><rect x="-70" y="-50" width="140" height="70" fill="#fff" stroke="#3a6a9a" stroke-width="4"/><path d="M-50 -20 h100 M-50 0 h70" stroke="#3a6a9a" stroke-width="6" stroke-linecap="round"/><path d="M-30 -36 l14 -8 l14 8 l14 -8 l14 8" stroke="#e8323c" stroke-width="5" fill="none"/></g>
  </g>`;
}
function finishLine(x) {
  return `<g transform="translate(${x} 0)">
    <rect x="-14" y="${ROAD_TOP - 10}" width="28" height="${ROAD_BOT - ROAD_TOP + 10}" fill="url(#checker)"/>
    <rect x="-200" y="${ROAD_TOP - 330}" width="16" height="330" fill="#888"/><rect x="184" y="${ROAD_TOP - 330}" width="16" height="330" fill="#888"/>
    <rect x="-200" y="${ROAD_TOP - 360}" width="400" height="60" rx="10" fill="#fff" stroke="#e8323c" stroke-width="6"/>
    <rect x="-180" y="${ROAD_TOP - 350}" width="360" height="40" fill="url(#checker)"/>
    ${[-160, -80, 0, 80, 160].map((bx, i) => `<circle cx="${bx}" cy="${ROAD_TOP - 400 + (i % 2) * 14}" r="26" fill="${['#ff4f9a', '#ffd23f', '#3fa2ff', '#4cc35b', '#ff8c1a'][i]}"/><path d="M${bx} ${ROAD_TOP - 374 + (i % 2) * 14} V${ROAD_TOP - 360}" stroke="#555" stroke-width="2"/>`).join('')}
  </g>`;
}

function scene() {
  return `
  <svg viewBox="0 0 ${W} ${H}" xmlns="${NS}" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="fsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ec6ff"/><stop offset="1" stop-color="#d8f1ff"/></linearGradient>
      <pattern id="checker" width="28" height="28" patternUnits="userSpaceOnUse"><rect width="28" height="28" fill="#fff"/><rect width="14" height="14" fill="#222"/><rect x="14" y="14" width="14" height="14" fill="#222"/></pattern>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#fsky)"/>
    <g id="sun" transform="translate(1420 110)"><circle r="56" fill="#ffe14d"/><circle cx="-16" cy="-6" r="5" fill="#a77b00"/><circle cx="16" cy="-6" r="5" fill="#a77b00"/><path d="M-18 12 q18 16 36 0" stroke="#a77b00" stroke-width="5" fill="none" stroke-linecap="round"/></g>
    <g id="clouds"></g>
    <g id="world">
      <g id="town"></g>
      <rect x="-2000" y="${GROUND}" width="${FINISH + 5000}" height="${ROAD_TOP - GROUND}" fill="#cfc8bc"/>
      <path d="M-2000 ${GROUND + 2} H${FINISH + 3000}" stroke="#a9a193" stroke-width="4"/>
      <rect x="-2000" y="${ROAD_TOP}" width="${FINISH + 5000}" height="${ROAD_BOT - ROAD_TOP}" fill="#6d6d72"/>
      <g id="dashes"></g>
      <rect x="-2000" y="${ROAD_BOT}" width="${FINISH + 5000}" height="${H - ROAD_BOT}" fill="#7fbf5a"/>
      <g id="finish"></g>
      <g id="riders"></g>
      <g id="front"></g>
    </g>
    <g id="lights" transform="translate(800 200)"></g>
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
  const timers = [];
  const later = (ms, fn) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  const tweens = [];
  const tween = (ms, fn, done) => tweens.push({ t0: performance.now(), ms, fn, done });

  // het dorp, van links naar rechts
  const LM = { huis: 300, rust: 1500, dijk: 2900, platanen: [4300, 5900], gemeente: 6300, kerk: 7200, school: 8400 };
  q('#town').innerHTML = `${tree(-200, GROUND, 1.2)}${huisje(LM.huis)}${rusthuis(LM.rust)}${dijk(LM.dijk)}${platanen(LM.platanen[0], LM.platanen[1])}${gemeentehuis(LM.gemeente)}${tree(6750, GROUND, 1.1)}${kerk(LM.kerk)}${tree(7750, GROUND, 1.25)}${school(LM.school)}${tree(9200, GROUND, 1.2)}${tree(9600, GROUND, 1)}`;
  q('#dashes').innerHTML = Array.from({ length: Math.ceil((FINISH + 3000) / 160) }, (_, i) => `<rect x="${-400 + i * 160}" y="${(ROAD_TOP + ROAD_BOT) / 2 - 4}" width="80" height="8" fill="#fff" opacity=".7"/>`).join('');
  q('#finish').innerHTML = finishLine(FINISH);
  // stammen vooraan in de bomenstraat, voor wat diepte
  q('#front').innerHTML = Array.from({ length: Math.floor((LM.platanen[1] - LM.platanen[0]) / 340) + 1 }, (_, i) => `<rect x="${LM.platanen[0] + 60 + i * 340}" y="${ROAD_BOT}" width="30" height="40" rx="6" fill="#8a7a6a"/>`).join('');
  q('#clouds').innerHTML = Array.from({ length: 8 }, (_, i) => `<g transform="translate(${i * 400 + rnd(0, 200)} ${rnd(60, 220)}) scale(${rnd(0.5, 0.9)})"><ellipse rx="110" ry="36" fill="#fff"/><circle cx="-46" cy="-22" r="40" fill="#fff"/><circle cx="20" cy="-40" r="52" fill="#fff"/><circle cx="70" cy="-16" r="34" fill="#fff"/></g>`).join('');

  /* -------------------------------------------- fietsers */
  const chars = [...ctx.players];
  const riders = [];
  // Mama en Papa rijden mee als ze zelf niet spelen
  const npc = ['papa', 'mama'].filter((c) => !chars.includes(c));
  const all = [...npc.map((c) => ({ c, npc: true })), ...chars.map((c) => ({ c, npc: false }))];
  const N = all.length;
  const laneH = (ROAD_BOT - ROAD_TOP - 20) / N;
  const sc = Math.max(0.55, Math.min(1.1, laneH / 50));
  all.forEach((r, i) => {
    const g = el('g', {});
    const col = CHAR[r.c].color;
    const kind = bikeKind(r.c);
    const small = kind === 'steun' || kind === 'kind';
    const k = small ? 0.62 : 0.72;
    const seatY = small ? -66 : -82;
    g.innerHTML = `<ellipse cx="0" cy="2" rx="70" ry="9" fill="#000" opacity=".2"/>
      <g class="body"><g transform="translate(${-10 - 50 * k} ${seatY - 112 * k}) scale(${k})">${avatarG(r.c, 'happy')}</g></g>
      ${bikeSVG(kind, col)}`;
    q('#riders').appendChild(g);
    riders.push({
      ...r, g, x: 120 - i * 8, y: ROAD_TOP + 20 + laneH * (i + 0.7), v: 0, taps: 0, done: false, place: 0,
      spokes: [...g.querySelectorAll('.spokes')], crank: g.querySelector('.crank'), body: g.querySelector('.body'), mood: 'happy',
      pace: r.c === 'papa' ? 235 : 205,
    });
  });
  const P = Object.fromEntries(riders.filter((r) => !r.npc).map((r) => [r.c, r]));
  let place = 0;
  let cam = 0;

  /* -------------------------------------------- toestand */
  let phase = 'intro'; // intro | race | finale | done
  let raceT = 0;
  const t0 = performance.now();
  let last = t0;
  let raf = 0;

  function setMood(r, m) {
    if (r.mood === m) return;
    r.mood = m;
    const inner = r.body.firstElementChild;
    inner.innerHTML = avatarG(r.c, m);
  }

  function countdown() {
    const L = q('#lights');
    L.innerHTML = `<rect x="-170" y="-60" width="340" height="120" rx="30" fill="#333"/>${[-100, 0, 100].map((x, i) => `<circle class="lamp" data-i="${i}" cx="${x}" cy="0" r="40" fill="#555"/>`).join('')}`;
    const lamps = [...L.querySelectorAll('.lamp')];
    [0, 1, 2].forEach((i) => later(600 + i * 800, () => { lamps[i].setAttribute('fill', i < 2 ? '#e8323c' : '#e8323c'); sfx.beep(); }));
    later(600 + 3 * 800, () => {
      lamps.forEach((l) => l.setAttribute('fill', '#3ad15a'));
      sfx.go();
      sfx.bell();
      phase = 'race';
      ctx.startMusic('fiesta');
      ctx.refresh();
      later(900, () => tween(400, (p) => L.setAttribute('opacity', 1 - p), () => (L.innerHTML = '')));
    });
  }
  countdown();

  function crossFinish(r) {
    r.done = true;
    r.place = ++place;
    setMood(r, 'joy');
    if (!r.npc) { sfx.ding(); ctx.refresh(); }
    // confetti
    const sx = r.x - cam, sy = r.y - 120;
    for (let i = 0; i < 18; i++) {
      const c = el('rect', { width: 10, height: 6, fill: ['#ff4f9a', '#ffd23f', '#3fa2ff', '#4cc35b'][i % 4] });
      q('#fx').appendChild(c);
      const a = rnd(-Math.PI * 0.95, -Math.PI * 0.05), v = rnd(200, 420);
      tween(1100, (t) => {
        c.setAttribute('x', sx + Math.cos(a) * v * t);
        c.setAttribute('y', sy + Math.sin(a) * v * t + 500 * t * t);
        c.setAttribute('transform', `rotate(${t * 500} ${sx} ${sy})`);
        c.setAttribute('opacity', 1 - t);
      }, () => c.remove());
    }
  }

  function finale() {
    phase = 'finale';
    ctx.refresh();
    ctx.stopMusic();
    sfx.cheer();
    later(500, () => sfx.fanfare());
    later(800, () => sfx.bell());
    riders.forEach((r) => setMood(r, 'joy'));
    later(4200, () => {
      phase = 'done';
      const scores = {};
      for (const r of riders) if (!r.npc) scores[r.c] = Math.round(30 + 70 * Math.min(1, r.taps / TAP_GOAL));
      ctx.finish(scores);
    });
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = (now - t0) / 1000;
    if (phase === 'race') raceT += dt;
    const auto = raceT > TIME_S;

    // snelheden
    const racing = phase === 'race';
    const lead = Math.max(...riders.map((r) => r.x));
    for (const r of riders) {
      if (r.done) {
        // na de meet rustig uitbollen
        r.v = Math.max(0, r.v - 600 * dt);
        r.x = Math.min(r.x + r.v * dt, FINISH + 120 + r.place * 90);
        continue;
      }
      if (racing) {
        if (r.npc) r.v = r.pace + Math.sin(t * 0.7 + r.pace) * 40;
        else {
          r.v = Math.max(BASE_V, r.v - r.v * DRAG * dt);
          if (auto) r.v = Math.max(r.v, 420);
          // wie ver achterop raakt, krijgt een duwtje
          const gap = lead - r.x;
          if (gap > 600) r.v = Math.max(r.v, BASE_V + (gap - 600) * 0.6);
        }
        r.x += r.v * dt;
        if (r.x >= FINISH) crossFinish(r);
      }
    }
    // camera: volgt de groep, de achterste blijft altijd in beeld
    const xs = riders.map((r) => r.x);
    const minX = Math.min(...xs), maxX = Math.max(...xs);
    let target = Math.max(maxX - 1250, Math.min(minX - 180, (minX + maxX) / 2 - 700));
    target = Math.max(-200, Math.min(target, FINISH + 400 - W));
    cam += (target - cam) * Math.min(1, dt * 3);
    q('#world').setAttribute('transform', `translate(${-cam} 0)`);
    q('#clouds').setAttribute('transform', `translate(${-cam * 0.15} 0)`);

    // fietsers tekenen
    for (const r of riders) {
      const wheelA = (r.x / 30) * 57.3;
      r.spokes.forEach((s) => s.setAttribute('transform', `rotate(${wheelA})`));
      r.crank.setAttribute('transform', `rotate(${wheelA * 0.6} 2 -34)`);
      const bob = r.v > 30 ? Math.sin(r.x / 18) * 2.5 : 0;
      r.body.setAttribute('transform', `translate(0 ${bob})`);
      r.g.setAttribute('transform', `translate(${r.x} ${r.y}) scale(${sc})`);
    }

    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i];
      const p = Math.min(1, (now - tw.t0) / tw.ms);
      tw.fn(p);
      if (p >= 1) { tweens.splice(i, 1); tw.done && tw.done(); }
    }
    if (phase === 'race' && riders.every((r) => r.done)) finale();
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  return {
    view(char) {
      const r = P[char];
      if (phase === 'race' && r && !r.done) return { screen: 'button', icon: 'pedaal' };
      return { screen: 'watch' };
    },
    input(char, msg) {
      if (msg.a !== 'tap' || phase !== 'race') return;
      const r = P[char];
      if (!r || r.done) return;
      r.taps++;
      r.v = Math.min(MAX_V, r.v + TAP_V);
      if (r.taps % 3 === 0) sfx.tick();
      if (r.taps % 25 === 0) sfx.bell();
    },
    playerLeft() {},
    _debug: () => ({ riders, phase, cam, raceT, end: () => { raceT = TIME_S; } }),
    stop() {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
    },
  };
}
