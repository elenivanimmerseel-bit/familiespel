// Alle figuurtjes en plaatjes. Geen foto's, geen tekst.
// De familie, de spelplaatjes en de prijzen zijn 3D-beelden in de map fig/, gemaakt met
// tools/figuren.py (gezicht en haar), tools/familie.py (trui, hoed en andere spullen) en tools/plaatjes.py.
// Laadt een figuurtje niet, dan verschijnt de getekende versie (vectorG) in de plaats.

const FIG = new URL('./fig/', import.meta.url).href;
export const MOODS = ['happy', 'joy', 'dizzy'];

// kind: kid | girl | man | woman | oldman | oldwoman  (old = rimpeltjes)
// Uiterlijk volgens de beschrijving van Neni (december 2026).
export const CHARACTERS = [
  { id: 'kind1', kind: 'kid', hair: '#f3d064', style: 'fringe', color: '#ff7a1a', skin: '#ffd9b8' },
  { id: 'kind2', kind: 'kid', hair: '#e8c05a', style: 'shortkid', color: '#2f8cff', skin: '#ffd5b0' },
  { id: 'mama', kind: 'woman', hair: '#e6c15e', style: 'midpart', color: '#ff4fa0', skin: '#ffd8bd' },
  { id: 'papa', kind: 'man', hair: '#211814', style: 'sideswept', color: '#21b35a', skin: '#f9cfa8', shortbeard: true, beardDark: true },
  { id: 'oma', kind: 'woman', hair: '#4a2a18', style: 'bob', color: '#9b4dde', skin: '#ffdcc4', eyeliner: true },
  { id: 'opa', kind: 'man', hair: '#b9b9b9', style: 'short', color: '#13b5a8', skin: '#f7cfae', shortbeard: true },
  { id: 'moeke', kind: 'woman', hair: '#f1dca6', style: 'tucked', color: '#e8323c', skin: '#ffd9c0' },
  { id: 'vake', kind: 'man', hair: '#a8a8a8', style: 'tightcurls', color: '#f2a20c', skin: '#f6cba6', shortbeard: true, chubby: true },
  { id: 'bompa', kind: 'oldman', hair: '#d9d9d9', style: 'short', color: '#8a5a3c', skin: '#f5c9a3', earring: true },
  { id: 'witse', kind: 'man', hair: '#dcb45a', style: 'buzz', color: '#1e4fd6', skin: '#ffd6b3', shortbeard: true, chubby: true, stache: '#7a4a24' },
  { id: 'neni', kind: 'woman', hair: '#a87a4e', style: 'bunpart', color: '#00b8d9', skin: '#ffd9bf' },
  { id: 'gast1', kind: 'girl', hair: '#e0662f', style: 'pigtails', color: '#c6d600', skin: '#ffe0c7' },
  { id: 'gast2', kind: 'kid', hair: '#1c1c1c', style: 'curly', color: '#7a4dff', skin: '#c98c62' },
];
export const CHAR = Object.fromEntries(CHARACTERS.map((c) => [c.id, c]));

const darker = (hex, f = 0.75) => {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * f), g = Math.round(((n >> 8) & 255) * f), b = Math.round((n & 255) * f);
  return `rgb(${r},${g},${b})`;
};

// Binnenkant van een figuurtje in een vak van 100 x 120 (onderkant op 120).
// Het beeld zelf is wat ruimer (130 x 145), zodat haar en juichende armen erop passen.
export function avatarG(c, mood = 'happy') {
  if (typeof c === 'string') c = CHAR[c];
  if (!c) return '';
  const m = MOODS.includes(mood) ? mood : 'happy';
  return `<g><image class="fig" data-fig="${c.id}" data-mood="${m}" href="${FIG}${c.id}-${m}.webp" x="-15" y="-20" width="130" height="145"/></g>`;
}
if (typeof document !== 'undefined') document.addEventListener('error', (e) => {
  const t = e.target;
  if (t && t.dataset && t.dataset.fig && t.parentNode) t.parentNode.innerHTML = vectorG(t.dataset.fig, t.dataset.mood);
}, true);

// Beelden op voorhand laden, zodat een figuurtje niet flikkert als het van stemming wisselt.
const warm = new Map();
export function preloadFigures(ids = CHARACTERS.map((c) => c.id), moods = MOODS) {
  for (const id of ids) for (const m of moods) {
    const u = `${FIG}${id}-${m}.webp`;
    if (warm.has(u)) continue;
    const im = new Image();
    im.src = u;
    warm.set(u, im);
  }
}

// De getekende versie: reserve voor als een beeld niet laadt.
function vectorG(c, mood = 'happy') {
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
  if (c.style === 'bun' || c.style === 'bunpart') back.push(`<circle cx="${hx}" cy="${hy - hr - 6}" r="13" fill="${hair}" stroke="${hairD}" stroke-width="2"/>`);
  if (c.style === 'ponytail') back.push(`<path d="M${hx + hr - 6} ${hy - 14} Q${hx + hr + 26} ${hy - 6} ${hx + hr + 14} ${hy + 30} Q${hx + hr + 8} ${hy + 10} ${hx + hr - 4} ${hy + 4} Z" fill="${hair}"/>`);
  if (c.style === 'midpart') back.push(`<path d="M${hx - hr - 4} ${hy - 6} Q${hx - hr - 8} ${hy + hr + 6} ${hx - hr + 2} ${hy + hr + 8} L${hx + hr - 2} ${hy + hr + 8} Q${hx + hr + 8} ${hy + hr + 6} ${hx + hr + 4} ${hy - 6} Z" fill="${hair}"/>`);
  if (c.style === 'tucked') back.push(`<path d="M${hx - hr - 3} ${hy - 6} Q${hx - hr - 9} ${hy + 14} ${hx - hr + 2} ${hy + 20} L${hx + hr - 2} ${hy + 20} Q${hx + hr + 9} ${hy + 14} ${hx + hr + 3} ${hy - 6} Z" fill="${hair}"/>`);
  if (c.style === 'bob') back.push(`<path d="M${hx - hr - 6} ${hy - 4} Q${hx - hr - 8} ${hy + 16} ${hx - hr - 2} ${hy + 18} L${hx + hr + 2} ${hy + 18} Q${hx + hr + 8} ${hy + 16} ${hx + hr + 6} ${hy - 4} Z" fill="${hair}"/>`);
  if (c.style === 'pigtails') {
    back.push(`<ellipse cx="${hx - hr - 6}" cy="${hy + 4}" rx="9" ry="14" fill="${hair}"/>`);
    back.push(`<ellipse cx="${hx + hr + 6}" cy="${hy + 4}" rx="9" ry="14" fill="${hair}"/>`);
  }

  // lijf
  const by = hy + hr - 4;
  const bw = (small ? 30 : 36) + (c.chubby ? 4 : 0);
  const body = `<path d="M${hx - bw} 120 Q${hx - bw} ${by} ${hx} ${by} Q${hx + bw} ${by} ${hx + bw} 120 Z" fill="${shirt}" stroke="${shirtD}" stroke-width="3"/>`;
  const collar = female
    ? `<path d="M${hx - 10} ${by + 1} Q${hx} ${by + 12} ${hx + 10} ${by + 1}" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/>`
    : `<path d="M${hx - 9} ${by} L${hx} ${by + 9} L${hx + 9} ${by}" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/>`;

  // hoofd
  const head = `<ellipse cx="${hx}" cy="${hy}" rx="${hr + (c.chubby ? 2 : 0)}" ry="${hr}" fill="${c.skin}" stroke="${darker(c.skin, 0.8)}" stroke-width="2"/>`;
  const ew = hr + (c.chubby ? 2 : 0);
  const ears = `<circle cx="${hx - ew}" cy="${hy + 2}" r="6" fill="${c.skin}"/><circle cx="${hx + ew}" cy="${hy + 2}" r="6" fill="${c.skin}"/>`;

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
    case 'bunpart':
      front.push(`<path d="M${hx - 1} ${top - 5} Q${hx - hr - 4} ${top - 4} ${hx - hr - 2} ${hy + 4} Q${hx - hr + 6} ${top + 8} ${hx - 3} ${top + 4} Z M${hx + 1} ${top - 5} Q${hx + hr + 4} ${top - 4} ${hx + hr + 2} ${hy + 4} Q${hx + hr - 6} ${top + 8} ${hx + 3} ${top + 4} Z" fill="${hair}"/>`);
      break;
    case 'midpart':
      front.push(`<path d="M${hx - 1} ${top - 5} Q${hx - hr - 5} ${top - 4} ${hx - hr - 4} ${hy + 12} Q${hx - hr + 5} ${hy - 6} ${hx - 3} ${top + 6} Z" fill="${hair}"/>`);
      front.push(`<path d="M${hx + 1} ${top - 5} Q${hx + hr + 5} ${top - 4} ${hx + hr + 4} ${hy + 12} Q${hx + hr - 5} ${hy - 6} ${hx + 3} ${top + 6} Z" fill="${hair}"/>`);
      break;
    case 'sideswept':
      front.push(`<path d="M${hx - hr} ${hy - 4} Q${hx - hr - 1} ${top - 2} ${hx - 6} ${top - 6} Q${hx + hr + 4} ${top - 10} ${hx + hr + 1} ${hy - 4} Q${hx + hr - 4} ${top + 10} ${hx + 8} ${top + 9} Q${hx - 6} ${top + 8} ${hx - 12} ${top + 4} Q${hx - hr + 2} ${top + 8} ${hx - hr} ${hy - 4} Z" fill="${hair}"/>`);
      front.push(`<path d="M${hx - 12} ${top + 4} Q${hx - 4} ${top - 14} ${hx + hr + 4} ${top - 2} Q${hx + hr - 2} ${top + 6} ${hx + hr - 8} ${top + 8} Q${hx + 2} ${top - 4} ${hx - 12} ${top + 4} Z" fill="${hair}" stroke="#4a3a30" stroke-width="1.2"/>`);
      break;
    case 'bob':
      front.push(`<path d="M${hx - hr - 5} ${hy + 16} Q${hx - hr - 7} ${top - 7} ${hx} ${top - 7} Q${hx + hr + 7} ${top - 7} ${hx + hr + 5} ${hy + 16} L${hx + hr - 3} ${hy + 16} Q${hx + hr - 1} ${top + 12} ${hx + 6} ${top + 8} Q${hx - 6} ${top + 14} ${hx - hr + 3} ${hy + 16} Z" fill="${hair}" stroke="${hairD}" stroke-width="1.5"/>`);
      break;
    case 'tucked':
      front.push(`<path d="M${hx - hr - 1} ${hy - 2} Q${hx - hr} ${top - 6} ${hx} ${top - 6} Q${hx + hr} ${top - 6} ${hx + hr + 1} ${hy - 2} Q${hx + hr - 8} ${top + 6} ${hx} ${top + 3} Q${hx - hr + 8} ${top + 6} ${hx - hr - 1} ${hy - 2} Z" fill="${hair}"/>`);
      front.push(`<path d="M${hx - 12} ${top + 2} Q${hx - 4} ${top - 4} ${hx + 6} ${top - 3} M${hx - 2} ${top + 3} Q${hx + 8} ${top - 2} ${hx + 16} ${top}" stroke="${hairD}" stroke-width="1.5" fill="none"/>`);
      break;
    case 'buzz':
      front.push(`<path d="M${hx - hr - 1} ${hy - 4} Q${hx - hr - 1} ${top - 1} ${hx} ${top - 1} Q${hx + hr + 1} ${top - 1} ${hx + hr + 1} ${hy - 4} Q${hx + hr - 6} ${top + 5} ${hx} ${top + 5} Q${hx - hr + 6} ${top + 5} ${hx - hr - 1} ${hy - 4} Z" fill="${hair}" opacity=".75"/>`);
      break;
    case 'balding':
      front.push(`<path d="M${hx - hr - 1} ${hy + 4} Q${hx - hr - 3} ${hy - 10} ${hx - hr + 6} ${hy - 16} L${hx - hr + 9} ${hy - 12} Q${hx - hr + 2} ${hy - 6} ${hx - hr + 3} ${hy + 4} Z M${hx + hr + 1} ${hy + 4} Q${hx + hr + 3} ${hy - 10} ${hx + hr - 6} ${hy - 16} L${hx + hr - 9} ${hy - 12} Q${hx + hr - 2} ${hy - 6} ${hx + hr - 3} ${hy + 4} Z" fill="${hair}"/>`);
      front.push(`<path d="M${hx - 12} ${top + 3} Q${hx} ${top - 2} ${hx + 12} ${top + 3}" stroke="${hair}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>`);
      break;
    case 'tightcurls':
      for (let i = 0; i < 13; i++) {
        const a = Math.PI * 1.05 + (i * Math.PI * 0.9) / 12;
        front.push(`<circle cx="${hx + Math.cos(a) * (hr - 1)}" cy="${hy - 3 + Math.sin(a) * (hr - 1)}" r="5" fill="${hair}" stroke="${hairD}" stroke-width="1.2"/>`);
      }
      for (let i = 0; i < 5; i++) front.push(`<circle cx="${hx - 12 + i * 6}" cy="${top + 5 + (i % 2) * 3}" r="4.5" fill="${hair}" stroke="${hairD}" stroke-width="1.2"/>`);
      break;
    case 'fringe': {
      let d = `M${hx - hr - 2} ${hy + 2} Q${hx - hr - 2} ${top - 6} ${hx} ${top - 6} Q${hx + hr + 2} ${top - 6} ${hx + hr + 2} ${hy + 2}`;
      for (let i = 0; i <= 6; i++) d += ` L${hx + hr - 2 - (i * (2 * hr - 4)) / 6} ${hy - (i % 2 ? 13 : 8)}`;
      front.push(`<path d="${d} Z" fill="${hair}" stroke="${hairD}" stroke-width="1.5" stroke-linejoin="round"/>`);
      break;
    }
    case 'shortkid':
      front.push(`<path d="M${hx - hr} ${hy - 6} Q${hx - hr} ${top - 8} ${hx} ${top - 8} Q${hx + hr} ${top - 8} ${hx + hr} ${hy - 6} Q${hx + hr - 4} ${top + 4} ${hx} ${top + 2} Q${hx - hr + 4} ${top + 4} ${hx - hr} ${hy - 6} Z" fill="${hair}" stroke="${hairD}" stroke-width="1.5"/>`);
      front.push(`<path d="M${hx - 4} ${top - 6} q4 -10 12 -6 q-6 0 -8 6 Z" fill="${hair}" stroke="${hairD}" stroke-width="1.5"/>`);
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
  const extras = [], pre = [];
  if (c.shortbeard) {
    pre.push(`<path d="M${hx - hr + 3} ${hy + 2} Q${hx - hr + 5} ${hy + hr + 4} ${hx} ${hy + hr + 4} Q${hx + hr - 5} ${hy + hr + 4} ${hx + hr - 3} ${hy + 2} Q${hx + hr - 6} ${hy + 14} ${hx + 10} ${hy + 17} Q${hx} ${hy + 13} ${hx - 10} ${hy + 17} Q${hx - hr + 6} ${hy + 14} ${hx - hr + 3} ${hy + 2} Z" fill="${hair}" opacity="${c.beardDark ? 0.85 : 0.45}"/>`);
    pre.push(`<path d="M${hx - 9} ${hy + 10} Q${hx} ${hy + 6} ${hx + 9} ${hy + 10}" stroke="${hair}" stroke-width="3" fill="none" stroke-linecap="round" opacity="${c.beardDark ? 0.95 : 0.6}"/>`);
  }
  if (c.eyeliner) extras.push(`<path d="M${hx - 16} ${ey - 3} Q${hx - 10} ${ey - 10} ${hx - 4} ${ey - 4} M${hx - 16} ${ey - 3} l-5 -3 M${hx + 4} ${ey - 4} Q${hx + 10} ${ey - 10} ${hx + 16} ${ey - 3} l5 -3" stroke="#1a1012" stroke-width="2.6" fill="none" stroke-linecap="round"/>`);
  if (c.stache) extras.push(`<path d="M${hx} ${hy + 9} q-9 -3 -13 4 q7 1 13 -1 q6 2 13 1 q-4 -7 -13 -4 Z" fill="${c.stache}"/>`);
  if (c.earring) extras.push(`<circle cx="${hx + hr + 1}" cy="${hy + 9}" r="3" fill="#ffd23f" stroke="#b88a00" stroke-width="1.5"/>`);
  if (old) extras.push(`<path d="M${hx - 18} ${ey - 10} q4 -3 8 0 M${hx + 10} ${ey - 10} q4 -3 8 0" stroke="${darker(c.skin, 0.6)}" stroke-width="1.5" fill="none" opacity=".5"/>`);
  if (c.beard) extras.push(`<path d="M${hx - hr + 4} ${hy + 4} Q${hx - hr + 6} ${hy + hr + 8} ${hx} ${hy + hr + 10} Q${hx + hr - 6} ${hy + hr + 8} ${hx + hr - 4} ${hy + 4} Q${hx + 12} ${hy + 22} ${hx} ${hy + 22} Q${hx - 12} ${hy + 22} ${hx - hr + 4} ${hy + 4} Z" fill="${c.style === 'curly' || c.kind === 'man' ? hair : c.hair}" opacity=".95"/>`);
  if (c.mustache) extras.push(`<path d="M${hx} ${hy + 8} q-10 -2 -14 6 q8 0 14 -3 q6 3 14 3 q-4 -8 -14 -6 Z" fill="${hair}" stroke="${hairD}" stroke-width="1"/>`);
  if (c.stubble) extras.push(`<path d="M${hx - 16} ${hy + 10} Q${hx} ${hy + 30} ${hx + 16} ${hy + 10}" fill="none" stroke="${hair}" stroke-width="5" opacity=".18"/>`);
  if (c.glasses) extras.push(`<g fill="none" stroke="#5a3d2b" stroke-width="2.5"><circle cx="${hx - 10}" cy="${ey}" r="8"/><circle cx="${hx + 10}" cy="${ey}" r="8"/><path d="M${hx - 2} ${ey} h4 M${hx - 18} ${ey - 2} l-8 -3 M${hx + 18} ${ey - 2} l8 -3"/></g>`);
  const nose = `<ellipse cx="${hx}" cy="${hy + 5}" rx="3" ry="2.4" fill="${darker(c.skin, 0.85)}"/>`;

  return `<g>${back.join('')}${body}${collar}${ears}${head}${front.join('')}${pre.join('')}${eyes}${cheeks}${nose}${mouth}${extras.join('')}</g>`;
}

export function avatarSVG(c, { cls = '', mood = 'happy' } = {}) {
  return `<svg class="avatar ${cls}" viewBox="${mood === 'happy' ? '-5 -17 110 140' : '-13 -18 126 142'}" xmlns="http://www.w3.org/2000/svg">${avatarG(c, mood)}</svg>`;
}

// Ster (0, 0.5 of 1 gevuld)
export function starSVG(fill = 1, cls = '') {
  const id = 'h' + Math.random().toString(36).slice(2, 8);
  const img = (extra) => `<image href="${FIG}ster.webp" width="100" height="100" ${extra}/>`;
  return `<svg class="star ${cls}" viewBox="0 0 100 100">${fill < 1 ? img('style="filter:grayscale(1)" opacity=".3"') : ''}${fill > 0 ? `<clipPath id="${id}"><rect width="${fill * 100}" height="100"/></clipPath>${img(fill < 1 ? `clip-path="url(#${id})"` : '')}` : ''}</svg>`;
}
export const propIMG = (name, cls = '') => `<img class="${cls}" src="${FIG}${name}.webp" alt="" draggable="false">`;
// 0..100 punten -> 5 sterren (halve sterren mogelijk)
export function starsRow(score) {
  const halves = Math.round((score / 100) * 10);
  let s = '';
  for (let i = 0; i < 5; i++) s += starSVG(Math.max(0, Math.min(1, (halves - i * 2) / 2)));
  return `<span class="stars">${s}</span>`;
}

/* ----------------------------------------------------------- spelplaatjes */
// Tafereeltje met afgeronde hoeken, met de familie van dat spel er half voor.
let tileNr = 0;
export function gameIconSVG(gameId, family = []) {
  const n = family.length;
  const sc = 0.9;
  const avatars = family.map((cid, i) => {
    const mid = n === 1 ? 50 : 53 + (i * 94) / (n - 1);
    return `<g transform="translate(${mid - 50 * sc} ${226 - 120 * sc}) scale(${sc})"><ellipse cx="50" cy="118" rx="40" ry="7" fill="#1b2a4a" opacity=".22"/>${avatarG(cid)}</g>`;
  }).join('');
  // Eigen id per plaatje: een clipPath in een verborgen scherm werkt niet voor een zichtbaar scherm.
  const id = `tile-${gameId}-${++tileNr}`;
  return `<svg class="game-icon" viewBox="0 0 200 230" xmlns="http://www.w3.org/2000/svg">
    <defs><clipPath id="${id}"><rect width="200" height="206" rx="30"/></clipPath></defs>
    <g clip-path="url(#${id})"><image href="${FIG}spel-${gameId}.webp" width="206" height="206" x="-3" preserveAspectRatio="xMidYMid slice"/></g>
    <rect x="2.5" y="2.5" width="195" height="201" rx="28" fill="none" stroke="#fff" stroke-width="5"/>
    ${avatars}
  </svg>`;
}

/* ---------------------------------------------------------- kleine icoontjes */
const kies = (n) => `<svg viewBox="0 0 100 100"><image href="${FIG}kies-${n}.webp" width="100" height="100"/></svg>`;
export const ICONS = {
  play: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#21b35a" stroke="#fff" stroke-width="6"/><path d="M38 28 L74 50 L38 72 Z" fill="#fff"/></svg>`,
  check: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#21b35a" stroke="#fff" stroke-width="6"/><path d="M28 52 L44 68 L74 34" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  terug: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#fff" stroke="#999" stroke-width="4"/><path d="M54 26 L30 50 L54 74 M32 50 H74" fill="none" stroke="#666" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  swap: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#fff" stroke="#999" stroke-width="4"/><path d="M28 40 h40 l-10 -10 M72 60 h-40 l10 10" fill="none" stroke="#666" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  tv: `<svg viewBox="0 0 120 100"><rect x="8" y="10" width="104" height="66" rx="10" fill="#333"/><rect x="16" y="18" width="88" height="50" rx="5" fill="#8fd3ff"/><path d="M40 90 h40 M60 76 v14" stroke="#333" stroke-width="7" stroke-linecap="round"/><circle cx="48" cy="42" r="6" fill="#333"/><circle cx="72" cy="42" r="6" fill="#333"/><path d="M48 54 q12 10 24 0" stroke="#333" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`,
  phone: `<svg viewBox="0 0 70 110"><rect x="5" y="5" width="60" height="100" rx="12" fill="#333"/><rect x="11" y="16" width="48" height="76" rx="4" fill="#fff"/><circle cx="35" cy="98" r="3" fill="#777"/></svg>`,
  sleep: `<svg viewBox="0 0 100 100"><path d="M60 15 A36 36 0 1 0 85 70 A28 28 0 1 1 60 15 Z" fill="#ffe680" stroke="#d9b400" stroke-width="3"/><path d="M62 22 h14 l-14 16 h14 M80 6 h10 l-10 12 h10" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  snoep: `<svg viewBox="0 0 100 100"><path d="M28 50 L4 28 V72 Z M72 50 L96 28 V72 Z" fill="#ffd23f" stroke="#e0a800" stroke-width="4" stroke-linejoin="round"/><circle cx="50" cy="50" r="28" fill="#ff4f9a" stroke="#c72c70" stroke-width="4"/><path d="M34 40 Q50 26 66 40 M32 54 Q50 40 68 54" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/></svg>`,
  raak: `<svg viewBox="0 0 100 100"><polygon points="50,2 62,31 93,20 78,49 98,70 67,70 62,98 45,75 18,92 25,62 2,48 31,38 25,9 45,28" fill="#ffd23f" stroke="#ff7a1a" stroke-width="5" stroke-linejoin="round"/></svg>`,
  mis: `<svg viewBox="0 0 100 100"><path d="M8 38 H62 A14 14 0 1 0 48 24 M8 56 H80 A13 13 0 1 1 67 70 M8 74 H42 A10 10 0 1 1 32 84" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/></svg>`,
  stick: `<svg viewBox="0 0 100 100"><g transform="rotate(35 50 50)"><rect x="44" y="6" width="12" height="88" rx="6" fill="#a0632c" stroke="#6b3e18" stroke-width="3"/><rect x="44" y="20" width="12" height="8" fill="#ff4f9a"/><rect x="44" y="34" width="12" height="8" fill="#ffd23f"/><rect x="44" y="48" width="12" height="8" fill="#3fd2c7"/></g></svg>`,
  hourglass: `<svg viewBox="0 0 100 100"><circle cx="20" cy="50" r="10" fill="#fff"/><circle cx="50" cy="50" r="10" fill="#fff"/><circle cx="80" cy="50" r="10" fill="#fff"/></svg>`,
  fullscreen: `<svg viewBox="0 0 100 100"><path d="M15 38 V15 H38 M62 15 H85 V38 M85 62 V85 H62 M38 85 H15 V62" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  speaker: `<svg viewBox="0 0 100 100"><path d="M15 38 h18 l22 -18 v60 l-22 -18 h-18 Z" fill="#fff"/><path d="M66 34 q12 16 0 32 M76 24 q22 26 0 52" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/></svg>`,
  jump: `<svg viewBox="0 0 100 100"><path d="M50 10 L86 50 H64 V88 H36 V50 H14 Z" fill="#fff" stroke="rgba(0,0,0,.2)" stroke-width="4" stroke-linejoin="round"/></svg>`,
  seed: `<svg viewBox="0 0 100 100"><path d="M26 34 Q20 90 30 92 H70 Q80 90 74 34 Z" fill="#e8c98a" stroke="#a5803c" stroke-width="4" stroke-linejoin="round"/><path d="M24 34 Q50 22 76 34 Q50 44 24 34 Z" fill="#d9b46a" stroke="#a5803c" stroke-width="4"/><g fill="#f5c542" stroke="#c99a00" stroke-width="2"><circle cx="40" cy="26" r="6"/><circle cx="54" cy="20" r="6"/><circle cx="62" cy="10" r="5"/><circle cx="46" cy="12" r="5"/></g><path d="M38 66 q12 10 24 0" stroke="#a5803c" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`,
  // plaatjes voor de keuzes in het sprookje
  bos: kies('bos'),
  brug: kies('brug'),
  kasteel: kies('kasteel'),
  uil: kies('uil'),
  lied: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#ffe6f2"/><path d="M36 70 V24 L72 16 V62" fill="none" stroke="#e8327c" stroke-width="6" stroke-linejoin="round"/><path d="M36 24 L72 16 V28 L36 36 Z" fill="#e8327c"/><ellipse cx="28" cy="72" rx="11" ry="8" fill="#e8327c" transform="rotate(-20 28 72)"/><ellipse cx="64" cy="64" rx="11" ry="8" fill="#e8327c" transform="rotate(-20 64 64)"/></svg>`,
  veer: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#e6f6ff"/><path d="M24 84 Q40 56 76 16" stroke="#8a6a3a" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M76 16 Q86 44 44 70 Q30 76 30 74 Q34 42 76 16 Z" fill="#7fc8ff" stroke="#3a8fd0" stroke-width="3"/><path d="M40 64 l16 -4 M46 54 l18 -6 M54 42 l16 -4 M62 32 l12 -2" stroke="#3a8fd0" stroke-width="2.5"/></svg>`,
  wolf: kies('wolf'),
  vleermuis: kies('vleermuis'),
  hengel: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#1f8fd0" stroke="#fff" stroke-width="6"/><path d="M4 60 q12 -8 23 0 t23 0 t23 0 t23 0" stroke="#bfeaff" stroke-width="4" fill="none"/><path d="M16 84 L60 18" stroke="#8b5a2b" stroke-width="7" stroke-linecap="round"/><path d="M60 18 Q74 30 72 50" stroke="#fff" stroke-width="3" fill="none"/><path d="M72 50 v12 a7 7 0 0 1 -14 0" stroke="#ddd" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M60 64 q-5 6 0 11 q5 5 0 9" stroke="#ff7aa8" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="22" cy="76" r="7" fill="#555"/></svg>`,
  vampier: kies('vampier'),
  knuffel: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#ffe6f2"/><path d="M50 82 C14 60 14 26 36 24 C44 24 48 30 50 34 C52 30 56 24 64 24 C86 26 86 60 50 82 Z" fill="#ff4f9a" stroke="#d92f7a" stroke-width="4"/><path d="M34 36 q4 -6 10 -4" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/></svg>`,
  blaas: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#e6f6ff"/><g fill="#fff" stroke="#7fbce0" stroke-width="3"><circle cx="40" cy="52" r="16"/><circle cx="56" cy="44" r="18"/><circle cx="66" cy="58" r="13"/><circle cx="48" cy="62" r="12"/></g><path d="M10 34 q10 -6 20 0 M8 50 h18 M10 66 q10 6 20 0" stroke="#ff8c42" stroke-width="5" fill="none" stroke-linecap="round"/></svg>`,
  pedaal: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#ff8c1a" stroke="#fff" stroke-width="6"/><g transform="translate(50 56)" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round"><circle cx="-24" cy="6" r="13" stroke-width="5"/><circle cx="24" cy="6" r="13" stroke-width="5"/><path d="M-24 6 L-8 -16 L0 6 Z M0 6 L16 -18 L-8 -16 M16 -18 L24 6" stroke-width="5"/><path d="M-14 -22 h10 M12 -26 h10" stroke-width="5"/></g></svg>`,
  candy: `<svg viewBox="0 0 100 60"><path d="M22 30 L4 12 L4 48 Z M78 30 L96 12 L96 48 Z" fill="#ff4f9a"/><ellipse cx="50" cy="30" rx="30" ry="22" fill="#ff4f9a" stroke="#c2185b" stroke-width="3"/><path d="M34 22 q16 -10 32 0" stroke="#fff" stroke-width="5" fill="none" opacity=".6"/></svg>`,
};
