// Alle getekende figuurtjes en plaatjes (SVG). Geen foto's, geen tekst.

// kind: kid | girl | man | woman | oldman | oldwoman
// Uiterlijk is een gok: pas haarkleur, kapsel, bril of baard hier gerust aan.
export const CHARACTERS = [
  { id: 'fenne', kind: 'kid', hair: '#f4c542', style: 'short', color: '#ff7a1a', skin: '#ffd9b8' },
  { id: 'jokke', kind: 'kid', hair: '#9a5b2c', style: 'spiky', color: '#2f8cff', skin: '#ffd5b0' },
  { id: 'mama', kind: 'woman', hair: '#7a4320', style: 'long', color: '#ff4fa0', skin: '#ffd8bd' },
  { id: 'papa', kind: 'man', hair: '#3d2a1e', style: 'short', color: '#21b35a', skin: '#f9cfa8', stubble: true },
  { id: 'oma', kind: 'oldwoman', hair: '#dcdcdc', style: 'bun', color: '#9b4dde', skin: '#ffdcc4', glasses: true },
  { id: 'opa', kind: 'oldman', hair: '#cfcfcf', style: 'bald', color: '#13b5a8', skin: '#f7cfae', glasses: true },
  { id: 'moeke', kind: 'oldwoman', hair: '#ececec', style: 'curly', color: '#e8323c', skin: '#ffd9c0' },
  { id: 'vake', kind: 'oldman', hair: '#b9b9b9', style: 'short', color: '#f2a20c', skin: '#f6cba6', mustache: true },
  { id: 'bompa', kind: 'oldman', hair: '#ffffff', style: 'cap', color: '#8a5a3c', skin: '#f5c9a3', beard: true },
  { id: 'witse', kind: 'man', hair: '#b5651d', style: 'curly', color: '#1e4fd6', skin: '#ffd6b3', beard: true },
  { id: 'neni', kind: 'woman', hair: '#2a1a12', style: 'ponytail', color: '#00b8d9', skin: '#ffd9bf' },
  { id: 'gast1', kind: 'girl', hair: '#e0662f', style: 'pigtails', color: '#c6d600', skin: '#ffe0c7' },
  { id: 'gast2', kind: 'kid', hair: '#1c1c1c', style: 'curly', color: '#7a4dff', skin: '#c98c62' },
];
export const CHAR = Object.fromEntries(CHARACTERS.map((c) => [c.id, c]));

const darker = (hex, f = 0.75) => {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * f), g = Math.round(((n >> 8) & 255) * f), b = Math.round((n & 255) * f);
  return `rgb(${r},${g},${b})`;
};

// Binnenkant van een figuurtje in een vak van 100 x 120 (voeten onderaan).
export function avatarG(c, mood = 'happy') {
  if (typeof c === 'string') c = CHAR[c];
  if (!c) return '';
  const small = c.kind === 'kid' || c.kind === 'girl';
  const old = c.kind.startsWith('old');
  const female = c.kind === 'woman' || c.kind === 'oldwoman' || c.kind === 'girl';
  const hx = 50, hy = small ? 52 : 44, hr = small ? 30 : 26;
  const hair = c.hair, hairD = darker(c.hair, 0.8);
  const shirt = c.color, shirtD = darker(c.color, 0.7);
  const back = [], front = [];

  // haar achter het hoofd
  if (c.style === 'long') back.push(`<path d="M${hx - hr - 4} ${hy - 4} Q${hx - hr - 8} ${hy + hr + 22} ${hx - hr + 6} ${hy + hr + 20} L${hx + hr - 6} ${hy + hr + 20} Q${hx + hr + 8} ${hy + hr + 22} ${hx + hr + 4} ${hy - 4} Z" fill="${hair}"/>`);
  if (c.style === 'bun') back.push(`<circle cx="${hx}" cy="${hy - hr - 6}" r="13" fill="${hair}" stroke="${hairD}" stroke-width="2"/>`);
  if (c.style === 'ponytail') back.push(`<path d="M${hx + hr - 6} ${hy - 14} Q${hx + hr + 26} ${hy - 6} ${hx + hr + 14} ${hy + 30} Q${hx + hr + 8} ${hy + 10} ${hx + hr - 4} ${hy + 4} Z" fill="${hair}"/>`);
  if (c.style === 'pigtails') {
    back.push(`<ellipse cx="${hx - hr - 6}" cy="${hy + 4}" rx="9" ry="14" fill="${hair}"/>`);
    back.push(`<ellipse cx="${hx + hr + 6}" cy="${hy + 4}" rx="9" ry="14" fill="${hair}"/>`);
  }

  // lijf
  const by = hy + hr - 4;
  const bw = small ? 30 : 36;
  const body = `<path d="M${hx - bw} 120 Q${hx - bw} ${by} ${hx} ${by} Q${hx + bw} ${by} ${hx + bw} 120 Z" fill="${shirt}" stroke="${shirtD}" stroke-width="3"/>`;
  const collar = female
    ? `<path d="M${hx - 10} ${by + 1} Q${hx} ${by + 12} ${hx + 10} ${by + 1}" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/>`
    : `<path d="M${hx - 9} ${by} L${hx} ${by + 9} L${hx + 9} ${by}" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/>`;

  // hoofd
  const head = `<circle cx="${hx}" cy="${hy}" r="${hr}" fill="${c.skin}" stroke="${darker(c.skin, 0.8)}" stroke-width="2"/>`;
  const ears = `<circle cx="${hx - hr}" cy="${hy + 2}" r="6" fill="${c.skin}"/><circle cx="${hx + hr}" cy="${hy + 2}" r="6" fill="${c.skin}"/>`;

  // haar voor
  const top = hy - hr;
  switch (c.style) {
    case 'short':
      front.push(`<path d="M${hx - hr} ${hy - 2} Q${hx - hr} ${top - 6} ${hx} ${top - 4} Q${hx + hr} ${top - 6} ${hx + hr} ${hy - 2} Q${hx + 10} ${top + 10} ${hx - 6} ${top + 12} Q${hx - hr + 6} ${top + 14} ${hx - hr} ${hy - 2} Z" fill="${hair}"/>`);
      break;
    case 'spiky': {
      let d = `M${hx - hr} ${hy - 2}`;
      for (let i = 0; i <= 6; i++) {
        const x = hx - hr + (i * 2 * hr) / 6;
        d += ` L${x} ${top + (i % 2 ? -10 : 6)}`;
      }
      d += ` L${hx + hr} ${hy - 2} Q${hx} ${top + 14} ${hx - hr} ${hy - 2} Z`;
      front.push(`<path d="${d}" fill="${hair}" stroke="${hairD}" stroke-width="2" stroke-linejoin="round"/>`);
      break;
    }
    case 'long':
    case 'pigtails':
    case 'ponytail':
    case 'bun':
      front.push(`<path d="M${hx - hr - 2} ${hy + 4} Q${hx - hr - 2} ${top - 6} ${hx} ${top - 4} Q${hx + hr + 2} ${top - 6} ${hx + hr + 2} ${hy + 4} Q${hx + hr - 4} ${top + 10} ${hx + 4} ${top + 10} Q${hx - 8} ${top + 18} ${hx - hr - 2} ${hy + 4} Z" fill="${hair}"/>`);
      break;
    case 'curly':
      for (let i = 0; i < 7; i++) {
        const a = Math.PI + (i * Math.PI) / 6;
        front.push(`<circle cx="${hx + Math.cos(a) * (hr - 2)}" cy="${hy - 4 + Math.sin(a) * (hr - 2)}" r="${small ? 10 : 9}" fill="${hair}" stroke="${hairD}" stroke-width="1.5"/>`);
      }
      break;
    case 'bald':
      front.push(`<path d="M${hx - hr - 1} ${hy + 6} Q${hx - hr - 4} ${hy - 12} ${hx - hr + 8} ${hy - 16}" fill="none" stroke="${hair}" stroke-width="8" stroke-linecap="round"/>`);
      front.push(`<path d="M${hx + hr + 1} ${hy + 6} Q${hx + hr + 4} ${hy - 12} ${hx + hr - 8} ${hy - 16}" fill="none" stroke="${hair}" stroke-width="8" stroke-linecap="round"/>`);
      break;
    case 'cap':
      front.push(`<path d="M${hx - hr - 2} ${hy - 4} Q${hx} ${top - 14} ${hx + hr + 2} ${hy - 4} Z" fill="#4a6fa5" stroke="#2c4a75" stroke-width="2"/>`);
      front.push(`<path d="M${hx - hr - 6} ${hy - 4} L${hx + hr + 6} ${hy - 4}" stroke="#2c4a75" stroke-width="5" stroke-linecap="round"/>`);
      front.push(`<path d="M${hx - hr} ${hy + 2} Q${hx - hr - 2} ${hy - 2} ${hx - hr + 2} ${hy - 4}" stroke="${hair}" stroke-width="6" fill="none"/>`);
      break;
  }
  if (c.style === 'pigtails') {
    front.push(`<circle cx="${hx - hr - 2}" cy="${hy - 8}" r="4" fill="#ff4fa0"/><circle cx="${hx + hr + 2}" cy="${hy - 8}" r="4" fill="#ff4fa0"/>`);
  }

  // gezicht
  const ey = hy - 1;
  const eyes = mood === 'dizzy'
    ? `<path d="M${hx - 14} ${ey - 4} l8 8 m0 -8 l-8 8 M${hx + 6} ${ey - 4} l8 8 m0 -8 l-8 8" stroke="#333" stroke-width="3" stroke-linecap="round"/>`
    : mood === 'joy'
      ? `<path d="M${hx - 15} ${ey + 2} q5 -8 10 0 M${hx + 5} ${ey + 2} q5 -8 10 0" stroke="#333" stroke-width="3.5" fill="none" stroke-linecap="round"/>`
      : `<ellipse cx="${hx - 10}" cy="${ey}" rx="4" ry="5" fill="#333"/><ellipse cx="${hx + 10}" cy="${ey}" rx="4" ry="5" fill="#333"/><circle cx="${hx - 8.5}" cy="${ey - 2}" r="1.5" fill="#fff"/><circle cx="${hx + 11.5}" cy="${ey - 2}" r="1.5" fill="#fff"/>`;
  const cheeks = `<circle cx="${hx - 17}" cy="${hy + 9}" r="5" fill="#ff8a8a" opacity=".45"/><circle cx="${hx + 17}" cy="${hy + 9}" r="5" fill="#ff8a8a" opacity=".45"/>`;
  const mouth = mood === 'joy' || mood === 'dizzy'
    ? `<path d="M${hx - 10} ${hy + 10} Q${hx} ${hy + 24} ${hx + 10} ${hy + 10} Z" fill="#a8323e" stroke="#7a1f2a" stroke-width="2"/>`
    : `<path d="M${hx - 9} ${hy + 11} Q${hx} ${hy + 19} ${hx + 9} ${hy + 11}" fill="none" stroke="#7a1f2a" stroke-width="3" stroke-linecap="round"/>`;
  const extras = [];
  if (old) extras.push(`<path d="M${hx - 18} ${ey - 10} q4 -3 8 0 M${hx + 10} ${ey - 10} q4 -3 8 0" stroke="${darker(c.skin, 0.6)}" stroke-width="1.5" fill="none" opacity=".5"/>`);
  if (c.beard) extras.push(`<path d="M${hx - hr + 4} ${hy + 4} Q${hx - hr + 6} ${hy + hr + 8} ${hx} ${hy + hr + 10} Q${hx + hr - 6} ${hy + hr + 8} ${hx + hr - 4} ${hy + 4} Q${hx + 12} ${hy + 22} ${hx} ${hy + 22} Q${hx - 12} ${hy + 22} ${hx - hr + 4} ${hy + 4} Z" fill="${c.style === 'curly' || c.kind === 'man' ? hair : c.hair}" opacity=".95"/>`);
  if (c.mustache) extras.push(`<path d="M${hx} ${hy + 8} q-10 -2 -14 6 q8 0 14 -3 q6 3 14 3 q-4 -8 -14 -6 Z" fill="${hair}" stroke="${hairD}" stroke-width="1"/>`);
  if (c.stubble) extras.push(`<path d="M${hx - 16} ${hy + 10} Q${hx} ${hy + 30} ${hx + 16} ${hy + 10}" fill="none" stroke="${hair}" stroke-width="5" opacity=".18"/>`);
  if (c.glasses) extras.push(`<g fill="none" stroke="#5a3d2b" stroke-width="2.5"><circle cx="${hx - 10}" cy="${ey}" r="8"/><circle cx="${hx + 10}" cy="${ey}" r="8"/><path d="M${hx - 2} ${ey} h4 M${hx - 18} ${ey - 2} l-8 -3 M${hx + 18} ${ey - 2} l8 -3"/></g>`);
  const nose = `<ellipse cx="${hx}" cy="${hy + 5}" rx="3" ry="2.4" fill="${darker(c.skin, 0.85)}"/>`;

  return `<g>${back.join('')}${body}${collar}${ears}${head}${front.join('')}${eyes}${cheeks}${nose}${mouth}${extras.join('')}</g>`;
}

export function avatarSVG(c, { cls = '', mood = 'happy' } = {}) {
  return `<svg class="avatar ${cls}" viewBox="-8 -8 116 128" xmlns="http://www.w3.org/2000/svg">${avatarG(c, mood)}</svg>`;
}

// Ster (0, 0.5 of 1 gevuld)
export function starSVG(fill = 1, cls = '') {
  const id = 'h' + Math.random().toString(36).slice(2, 8);
  const pts = '50,6 62,38 96,38 68,58 79,92 50,72 21,92 32,58 4,38 38,38';
  return `<svg class="star ${cls}" viewBox="0 0 100 100"><defs><linearGradient id="${id}"><stop offset="${fill * 100}%" stop-color="#ffd23f"/><stop offset="${fill * 100}%" stop-color="#ffffff" stop-opacity=".25"/></linearGradient></defs><polygon points="${pts}" fill="url(#${id})" stroke="#e0a800" stroke-width="5" stroke-linejoin="round"/></svg>`;
}
// 0..100 punten -> 5 sterren (halve sterren mogelijk)
export function starsRow(score) {
  const halves = Math.round((score / 100) * 10);
  let s = '';
  for (let i = 0; i < 5; i++) s += starSVG(Math.max(0, Math.min(1, (halves - i * 2) / 2)));
  return `<span class="stars">${s}</span>`;
}

/* ----------------------------------------------------------- spelplaatjes */
const pinataMini = (x, y, s) => `
<g transform="translate(${x} ${y}) scale(${s})">
  <rect x="-40" y="-10" width="80" height="40" rx="14" fill="url(#mini-stripes)" stroke="#6b2d5c" stroke-width="3"/>
  <path d="M20 -6 L40 -36 L56 -32 L40 0 Z" fill="url(#mini-stripes)" stroke="#6b2d5c" stroke-width="3"/>
  <rect x="36" y="-48" width="34" height="22" rx="8" fill="url(#mini-stripes)" stroke="#6b2d5c" stroke-width="3"/>
  <ellipse cx="44" cy="-58" rx="5" ry="12" fill="#ff4f9a" stroke="#6b2d5c" stroke-width="2"/>
  <circle cx="54" cy="-40" r="3" fill="#333"/>
  <rect x="-34" y="28" width="10" height="20" fill="#3fd2c7" stroke="#6b2d5c" stroke-width="2"/>
  <rect x="22" y="28" width="10" height="20" fill="#ffd23f" stroke="#6b2d5c" stroke-width="2"/>
  <line x1="0" y1="-10" x2="0" y2="-80" stroke="#8b5a2b" stroke-width="3"/>
</g>`;

const GAME_ART = {
  pinata: `<rect width="200" height="200" fill="#ffb347"/>
    <circle cx="160" cy="40" r="22" fill="#ffe14d"/>
    <path d="M0 30 Q50 50 100 30 Q150 10 200 30" stroke="#333" stroke-width="2" fill="none"/>
    ${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${10 + i * 33} ${34 - Math.sin(i) * 4} l24 0 l-3 24 l-18 0 Z" fill="${['#ff4f9a', '#3fd2c7', '#ffd23f', '#9b5de5', '#4cc35b', '#ff6b35'][i]}"/>`).join('')}
    <path d="M18 170 v-50 a12 12 0 0 1 24 0 v50 Z M18 140 h-10 v-16 a5 5 0 0 1 10 0 M42 132 h10 v-16 a5 5 0 0 0 -10 0" fill="#3aa655" stroke="#24733a" stroke-width="2"/>
    <rect y="165" width="200" height="35" fill="#e2725b"/>
    ${pinataMini(110, 115, 0.95)}`,
  fiets: `<rect width="200" height="200" fill="#8fd3ff"/>
    <rect x="130" y="30" width="22" height="90" fill="#b5523b"/><path d="M126 30 L141 4 L156 30 Z" fill="#555"/><circle cx="141" cy="50" r="6" fill="#ffe14d" stroke="#555"/>
    <path d="M20 120 h40 v-25 l20 -16 l20 16 v25 Z" fill="#c4573a"/><path d="M15 97 L40 75 L105 75 L80 97 Z" fill="#d22f27"/>
    <rect y="120" width="200" height="80" fill="#6cc24a"/>
    <path d="M0 160 Q100 140 200 160 L200 200 L0 200 Z" fill="#4aa3df"/>
    <g transform="translate(60 128)" stroke="#333" stroke-width="5" fill="none"><circle cx="0" cy="20" r="18"/><circle cx="64" cy="20" r="18"/><path d="M0 20 L24 -6 L52 -6 L64 20 M24 -6 L32 20 L52 -6 M48 -14 L56 -14"/></g>`,
  ski: `<rect width="200" height="200" fill="#bfe6ff"/>
    <path d="M0 200 L0 120 L70 40 L120 90 L150 60 L200 110 L200 200 Z" fill="#fff" stroke="#9ccbe8" stroke-width="3"/>
    <path d="M55 58 L70 40 L85 56 L75 52 L68 60 L62 54 Z" fill="#dff1ff"/>
    <g transform="translate(70 120) rotate(20)"><circle cx="0" cy="-34" r="10" fill="#ffd8b8"/><path d="M-10 -44 q10 -14 20 0 Z" fill="#e8323c"/><rect x="-10" y="-26" width="20" height="26" rx="6" fill="#2f8cff"/><path d="M-34 6 L40 6" stroke="#ff7a1a" stroke-width="6" stroke-linecap="round"/></g>
    <g transform="translate(150 150)"><circle cx="0" cy="0" r="18" fill="#fff" stroke="#bbb" stroke-width="2"/><circle cx="0" cy="-26" r="12" fill="#fff" stroke="#bbb" stroke-width="2"/><circle cx="-4" cy="-28" r="2" fill="#333"/><circle cx="4" cy="-28" r="2" fill="#333"/><path d="M0 -24 l8 2 l-8 2 Z" fill="#ff7a1a"/></g>`,
  eend: `<rect width="200" height="200" fill="#a6e3ff"/>
    <rect y="110" width="200" height="90" fill="#3fa9f5"/>
    ${[10, 26, 160, 178].map((x) => `<path d="M${x} 150 Q${x + 4} 80 ${x + 2} 60" stroke="#4c8c2b" stroke-width="5" fill="none"/><ellipse cx="${x + 2}" cy="68" rx="5" ry="16" fill="#8b5a2b"/>`).join('')}
    <g transform="translate(100 125)"><ellipse cx="0" cy="0" rx="36" ry="22" fill="#ffd23f" stroke="#d9a400" stroke-width="3"/><circle cx="26" cy="-26" r="17" fill="#ffd23f" stroke="#d9a400" stroke-width="3"/><path d="M40 -26 l18 4 l-18 6 Z" fill="#ff8c1a"/><circle cx="30" cy="-30" r="3" fill="#333"/><path d="M-20 -4 q12 -12 24 0" stroke="#d9a400" stroke-width="3" fill="none"/></g>
    <g transform="translate(150 70)"><ellipse rx="12" ry="8" fill="#e8b46b"/><path d="M-6 -2 q6 -4 12 0" stroke="#b07a3c" stroke-width="2" fill="none"/></g>`,
  sprookje: `<rect width="200" height="200" fill="#5b3fa8"/>
    ${[[20, 30], [60, 20], [170, 25], [140, 60], [30, 80]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#fff"/>`).join('')}
    <path d="M40 180 v-80 h20 v-12 h10 v12 h20 v-30 l15 -25 l15 25 v30 h20 v-12 h10 v12 h20 v80 Z" fill="#f7c8e0" stroke="#b05a8c" stroke-width="3"/>
    <path d="M90 70 L105 45 L120 70 Z" fill="#ff4f9a"/><path d="M95 180 v-30 a10 10 0 0 1 20 0 v30 Z" fill="#8b5a2b"/>
    <g transform="translate(160 120) rotate(25)"><rect x="-3" y="0" width="6" height="50" fill="#8b5a2b"/><polygon points="0,-22 6,-6 22,-6 9,4 14,20 0,10 -14,20 -9,4 -22,-6 -6,-6" fill="#ffd23f" stroke="#e0a800" stroke-width="2"/></g>
    <rect y="180" width="200" height="20" fill="#4cc35b"/>`,
};

export function gameIconSVG(gameId, family = []) {
  const n = family.length;
  const avatars = family.map((cid, i) => {
    const x = n === 1 ? 60 : 12 + i * 92;
    return `<g transform="translate(${x} 128) scale(0.78)"><circle cx="50" cy="60" r="62" fill="#fff" opacity=".9"/>${avatarG(cid)}</g>`;
  }).join('');
  return `<svg class="game-icon" viewBox="0 0 200 230" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <pattern id="mini-stripes" width="20" height="30" patternUnits="userSpaceOnUse">
        <rect width="20" height="6" fill="#ff4f9a"/><rect y="6" width="20" height="6" fill="#ffd23f"/><rect y="12" width="20" height="6" fill="#3fd2c7"/><rect y="18" width="20" height="6" fill="#9b5de5"/><rect y="24" width="20" height="6" fill="#4cc35b"/>
      </pattern>
      <clipPath id="tile-clip-${gameId}"><rect width="200" height="200" rx="26"/></clipPath>
    </defs>
    <g clip-path="url(#tile-clip-${gameId})">${GAME_ART[gameId] || ''}</g>
    ${avatars}
  </svg>`;
}

/* ---------------------------------------------------------- kleine icoontjes */
export const ICONS = {
  play: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#21b35a" stroke="#fff" stroke-width="6"/><path d="M38 28 L74 50 L38 72 Z" fill="#fff"/></svg>`,
  check: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#21b35a" stroke="#fff" stroke-width="6"/><path d="M28 52 L44 68 L74 34" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  swap: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#fff" stroke="#999" stroke-width="4"/><path d="M28 40 h40 l-10 -10 M72 60 h-40 l10 10" fill="none" stroke="#666" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  tv: `<svg viewBox="0 0 120 100"><rect x="8" y="10" width="104" height="66" rx="10" fill="#333"/><rect x="16" y="18" width="88" height="50" rx="5" fill="#8fd3ff"/><path d="M40 90 h40 M60 76 v14" stroke="#333" stroke-width="7" stroke-linecap="round"/><circle cx="48" cy="42" r="6" fill="#333"/><circle cx="72" cy="42" r="6" fill="#333"/><path d="M48 54 q12 10 24 0" stroke="#333" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`,
  phone: `<svg viewBox="0 0 70 110"><rect x="5" y="5" width="60" height="100" rx="12" fill="#333"/><rect x="11" y="16" width="48" height="76" rx="4" fill="#fff"/><circle cx="35" cy="98" r="3" fill="#777"/></svg>`,
  sleep: `<svg viewBox="0 0 100 100"><path d="M60 15 A36 36 0 1 0 85 70 A28 28 0 1 1 60 15 Z" fill="#ffe680" stroke="#d9b400" stroke-width="3"/><path d="M62 22 h14 l-14 16 h14 M80 6 h10 l-10 12 h10" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  stick: `<svg viewBox="0 0 100 100"><g transform="rotate(35 50 50)"><rect x="44" y="6" width="12" height="88" rx="6" fill="#a0632c" stroke="#6b3e18" stroke-width="3"/><rect x="44" y="20" width="12" height="8" fill="#ff4f9a"/><rect x="44" y="34" width="12" height="8" fill="#ffd23f"/><rect x="44" y="48" width="12" height="8" fill="#3fd2c7"/></g></svg>`,
  hourglass: `<svg viewBox="0 0 100 100"><circle cx="20" cy="50" r="10" fill="#fff"/><circle cx="50" cy="50" r="10" fill="#fff"/><circle cx="80" cy="50" r="10" fill="#fff"/></svg>`,
  fullscreen: `<svg viewBox="0 0 100 100"><path d="M15 38 V15 H38 M62 15 H85 V38 M85 62 V85 H62 M38 85 H15 V62" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  speaker: `<svg viewBox="0 0 100 100"><path d="M15 38 h18 l22 -18 v60 l-22 -18 h-18 Z" fill="#fff"/><path d="M66 34 q12 16 0 32 M76 24 q22 26 0 52" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/></svg>`,
  candy: `<svg viewBox="0 0 100 60"><path d="M22 30 L4 12 L4 48 Z M78 30 L96 12 L96 48 Z" fill="#ff4f9a"/><ellipse cx="50" cy="30" rx="30" ry="22" fill="#ff4f9a" stroke="#c2185b" stroke-width="3"/><path d="M34 22 q16 -10 32 0" stroke="#fff" stroke-width="5" fill="none" opacity=".6"/></svg>`,
};
