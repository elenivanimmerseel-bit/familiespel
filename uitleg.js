// De korte uitleg per spel, voor op de gsm. Er moet niets gelezen worden:
// een filmpje van enkele seconden toont wat je doet, en een luidsprekerknop leest één zin voor.
//
// Verandert de besturing van een spel? Pas dan hier drie dingen aan:
//   zeg  : de zin die voorgelezen wordt (kort houden)
//   doe  : het gebaar op het getekende gsm'etje, één van:
//          'tik' | 'snel' (snel tikken) | 'kies' (één van twee plaatjes) |
//          'veeg' (naar boven vegen) | 'sleep' (naar achter trekken en loslaten) |
//          'hou' (inhouden en loslaten) | 'zak' (naar beneden slepen, dan rondjes draaien) |
//          'zoek' (rondschuiven, zoals een zaklamp) |
//          'kantel' (gsm als een stuur draaien)
//   toon : wat er dan in het spel gebeurt (300 x 300, bewegingen staan in speler.css). De beelden komen uit beeld.js.
// Gebaar en tekening duren allebei 2,6 seconden, het gebaar valt op 25%.
// Rechtsonder komt het gsm'etje: hou daar x > 190 en y > 150 vrij.
import { avatarG, starSVG, ICONS } from './art.js';
import { los, uitlegVeld, haalUitleg, haalOp } from './beeld.js';

// Pas na het laden van de pagina zelf, zodat verbinden en kiezen voorgaan.
setTimeout(() => {
  haalUitleg(['pinata', 'fiets', 'ski', 'eend', 'sprookje', 'zee']);
  haalOp([], ['uit-hand', 'uit-gsm', 'uit-stok', 'uit-fiets', 'uit-wiel', 'uit-duim', 'uit-boom', 'uit-huis1', 'uit-huis2', 'ezel-lijf', 'ezel-kop', 'ezel-poot', 'ezel-staart', 'sneeuwpop', 'sneeuwhoed', 'eend-white', 'vis-orange', 'maan-wakker']);
}, 2500);

const speler = (char, x, y, s, mood) => `<g transform="translate(${x} ${y}) scale(${s})">${avatarG(char, mood)}</g>`;

export const UITLEG = {
  pinata: {
    zeg: 'Is het jouw beurt? Veeg dan heel hard over het scherm en sla tegen de piñata!',
    doe: 'veeg',
    toon: (char) => `
      ${uitlegVeld('pinata')}
      <g transform="translate(168 -10)"><g class="u-ezel">
        <path d="M0 0 V74" stroke="#8b5a2b" stroke-width="4"/>
        <g transform="translate(0 72) scale(.34)">${los('ezel-staart')}${[-88, -45, 52, 98].map((x) => `<g transform="translate(${x} 0)">${los('ezel-poot')}</g>`).join('')}${los('ezel-lijf')}${los('ezel-kop')}</g>
      </g></g>
      ${[['#ff4f9a', 130], ['#3fd2c7', 152], ['#ffd23f', 172], ['#9b5de5', 114]].map(([k, x], i) => `<g transform="translate(${x} 118)"><circle class="u-snoep" style="animation-delay:${i * 0.07}s" r="7" fill="${k}" stroke="#fff" stroke-width="2"/></g>`).join('')}
      ${speler(char, 8, 140, 0.95, 'joy')}
      <g transform="translate(102 212)"><g class="u-stok">${los('uit-stok')}</g></g>`,
  },
  fiets: {
    zeg: 'Kantel je gsm naar links en rechts om te sturen. Schud om je cadeau te gebruiken!',
    doe: 'kantel',
    toon: (char) => `
      ${uitlegVeld('fiets')}
      <g class="u-straat">${[0, 150, 300, 450].map((x) => `<g transform="translate(${x} 178)"><g transform="translate(26 0)">${los('uit-boom', 0.85)}</g><g transform="translate(98 0)">${los(x % 300 ? 'uit-huis2' : 'uit-huis1')}</g></g>`).join('')}</g>
      <g class="u-straat">${[0, 75, 150, 225, 300, 375].map((x) => `<rect x="${x}" y="216" width="40" height="6" rx="3" fill="#f7f5ee"/>`).join('')}</g>
      <ellipse cx="92" cy="237" rx="78" ry="7" fill="#20242e" opacity=".3"/>
      ${speler(char, 52, 68, 0.8, 'joy')}
      <g transform="translate(92 205)">
        ${[-44, 44].map((x) => `<g transform="translate(${x} 6)"><g class="u-wiel">${los('uit-wiel')}</g></g>`).join('')}${los('uit-fiets')}
      </g>`,
  },
  ski: {
    zeg: 'Duw op de knop en laat los om te springen. Hou je langer vast, dan spring je hoger!',
    doe: 'hou',
    toon: (char) => `
      ${uitlegVeld('ski')}
      <g class="u-sneeuwman"><g transform="translate(92 228)"><ellipse cx="4" cy="2" rx="30" ry="6" fill="#6f9cc4" opacity=".45"/>${los('sneeuwpop', 0.8)}${los('sneeuwhoed', 0.8)}</g></g>
      <g class="u-sneeuwman"><g transform="translate(92 34)"><g class="u-ster">${starSVG(1).replace('<svg ', '<svg x="-30" y="-30" width="60" height="60" ')}</g></g></g>
      <g class="u-spring">${speler(char, 55, 136, 0.74, 'joy')}<path d="M42 224 H138 q12 0 14 -10" fill="none" stroke="#ff7a1a" stroke-width="7" stroke-linecap="round"/></g>`,
  },
  eend: {
    zeg: 'Trek het zakje graan naar beneden en laat los. Schiet het graan naar de eendjes!',
    doe: 'sleep',
    toon: (char) => `
      ${uitlegVeld('eend')}
      <g transform="translate(125 118)">
        <circle class="u-mikpunt" r="25" fill="none" stroke="var(--pc)" stroke-width="7" stroke-dasharray="12 8"/>
        ${[[-8, 2], [7, -6], [5, 9]].map(([x, y]) => `<circle class="u-graan" cx="${x}" cy="${y}" r="5" fill="#ffe08a" stroke="#b98a1c" stroke-width="2"/>`).join('')}
      </g>
      <g transform="translate(214 124)"><g class="u-eend">
        <ellipse cy="19" rx="40" ry="7" fill="#0c5a70" opacity=".3"/><g transform="translate(0 13) scale(-1 1)">${los('eend-white', 0.75)}</g>
        <path class="u-hart" d="M-14 -56 c-18 -12 -16 -28 -5 -28 q4 0 5 6 q1 -6 5 -6 c11 0 13 16 -5 28 Z" fill="#ff4f9a" stroke="#fff" stroke-width="3"/>
      </g></g>
      ${speler(char, 14, 178, 0.95, 'joy')}`,
  },
  sprookje: {
    zeg: 'Je gsm is een zaklamp. Schijn in het kasteel, doe alles open wat je vindt, en ontdek wie de dief is!',
    doe: 'zoek',
    toon: (char) => `
      <image href="${new URL('fig/kasteel-bib.webp', import.meta.url).href}" x="-140" width="534" height="300"/>
      <defs><mask id="u-licht"><rect width="300" height="300" fill="#fff"/><g class="u-lamp"><circle cx="110" cy="110" r="66"/></g></mask></defs>
      <rect width="300" height="300" fill="#06071a" opacity=".85" mask="url(#u-licht)"/>
      ${speler(char, 8, 176, 0.9, 'joy')}`,
  },
  zee: {
    zeg: 'Sleep je haakje naar beneden. Heb je beet? Draai dan rondjes om het visje te vangen!',
    doe: 'zak',
    toon: (char) => `
      ${uitlegVeld('zee')}
      ${speler(char, 12, 18, 0.8, 'joy')}
      <path d="M72 94 L142 22" stroke="#6b3e18" stroke-width="6" stroke-linecap="round"/>
      <svg x="100" y="22" width="90" height="278" overflow="hidden"><g class="u-lijn"><path d="M42 -200 V0 v12 a8 8 0 0 1 -16 0" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/></g></svg>
      <g transform="translate(142 226)"><g class="u-vis">${los('vis-orange', 0.8)}</g></g>`,
  },
};

/* ------------------------------------------- het gsm'etje met het gebaar */
const HAND = los('uit-hand');
const TOESTEL = los('uit-gsm');
const knop = (y = 0, cls = 'u-knop') => `<g transform="translate(0 ${y})"><circle class="u-golf" r="24" fill="none" stroke="var(--pc)" stroke-width="5"/><circle class="${cls}" r="24" fill="var(--pc)" stroke="#fff" stroke-width="4"/></g>`;

const plaatje = (n, y) => ICONS[n].replace('<svg ', `<svg x="-27" y="${y - 27}" width="54" height="54" `);

const GEBAAR = {
  tik: () => `${TOESTEL}${knop()}<g class="u-hand">${HAND}</g>`,
  snel: () => `${TOESTEL}${knop()}<g class="u-hand">${HAND}</g>`,
  kies: () => `${TOESTEL}${plaatje('bos', -32)}<g transform="translate(0 28)"><circle class="u-golf" r="24" fill="none" stroke="var(--pc)" stroke-width="5"/><g class="u-knop">${plaatje('brug', 0)}</g></g><g transform="translate(0 28)"><g class="u-hand">${HAND}</g></g>`,
  veeg: () => `${TOESTEL}<path class="u-spoor" d="M0 34 V-40 M-16 -24 L0 -42 L16 -24" fill="none" stroke="var(--pc)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><g class="u-hand">${HAND}</g>`,
  hou: () => `${TOESTEL}${knop()}<circle class="u-vol" r="31" fill="none" stroke="#ffc400" stroke-width="7" pathLength="100" stroke-dasharray="100" transform="rotate(-90)"/><g class="u-hand">${HAND}</g>`,
  zak: () => `${TOESTEL}<circle class="u-baan" cy="14" r="26" fill="none" stroke="var(--pc)" stroke-width="7" stroke-dasharray="10 7"/><g class="u-hand">${HAND}</g>`,
  zoek: () => `${TOESTEL}<g class="u-lamp"><circle r="30" fill="#ffe48a" opacity=".75"/><g transform="translate(0 6)">${HAND}</g></g>`,
  sleep: () => `${TOESTEL}<circle cy="-24" r="20" fill="none" stroke="var(--pc)" stroke-width="4" stroke-dasharray="8 6"/><g class="u-bal"><circle cy="-24" r="17" fill="var(--pc)" stroke="#fff" stroke-width="4"/></g><g class="u-hand">${HAND}</g>`,
  kantel: () => `<g class="u-kantel"><g transform="rotate(-90)">${TOESTEL}</g><circle r="24" fill="none" stroke="var(--pc)" stroke-width="8"/><path d="M-24 0 H24 M0 0 V24" stroke="var(--pc)" stroke-width="7"/><g transform="translate(-74 8)">${los('uit-duim', 0.9)}</g><g transform="translate(74 8)">${los('uit-duim', 0.9)}</g></g>`,
};

export function uitlegSVG(gameId, char) {
  const u = UITLEG[gameId];
  return `<svg class="uitleg doe-${u.doe}" viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg">
    <defs><clipPath id="uitleg-clip"><rect width="300" height="300" rx="28"/></clipPath></defs>
    <g clip-path="url(#uitleg-clip)">${u.toon(char)}<g transform="translate(236 214)">${GEBAAR[u.doe]()}</g></g>
  </svg>`;
}

/* ------------------------------------------------------------ voorlezen */
const kanPraten = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
const stemmen = () => (kanPraten ? speechSynthesis.getVoices() : []);
if (kanPraten) stemmen(); // sommige browsers laden de stemmen pas na de eerste vraag
const nlStem = () => {
  const nl = stemmen().filter((v) => /^nl/i.test(v.lang || ''));
  return nl.find((v) => /be/i.test(v.lang.slice(2))) || nl[0] || null;
};
// Alleen "nee" als we zeker weten dat er geen Nederlandse stem op het toestel staat.
export const kanVoorlezen = () => kanPraten && (!stemmen().length || !!nlStem());

export function leesVoor(gameId) {
  if (!kanPraten) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(UITLEG[gameId].zeg);
    const stem = nlStem();
    if (stem) u.voice = stem;
    u.lang = stem ? stem.lang : 'nl-BE';
    u.rate = 0.95;
    speechSynthesis.speak(u);
  } catch (e) {}
}
export function stopVoorlezen() {
  if (kanPraten) try { speechSynthesis.cancel(); } catch (e) {}
}
