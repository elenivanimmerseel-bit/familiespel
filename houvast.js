// Plaatjes die tonen hoe je de gsm vasthoudt bij de fietsrace: dwars, met twee handen, als een stuur.
// Voor kinderen die nog niet lezen, dus zonder tekst. Ze bewegen vanzelf (in de svg zelf),
// en worden zowel op de gsm (stuur.js) als op de tv (fiets.js) gebruikt.

const HAND = (kant, mouw) => `<g transform="scale(${kant} 1)">
  <path d="M88 50 L126 26 L164 82 L122 112 Z" fill="${mouw}" stroke="#2b2b33" stroke-width="4" stroke-linejoin="round"/>
  <path d="M112 -14 q14 6 14 30 q0 38 -26 44 q-26 4 -30 -10 l2 -58 Z" fill="#f6c39c" stroke="#8a5434" stroke-width="4" stroke-linejoin="round"/>`;
const DUIM = `<path d="M108 -8 q-10 -12 -30 -14 q-22 -2 -23 9 q0 10 18 12 q12 2 16 12" fill="#ffd3b0" stroke="#8a5434" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>`;
const RUG = (kant, mouw) => `${HAND(kant, mouw)}</g>`;
const VOOR = (kant) => `<g transform="scale(${kant} 1)">${DUIM}`;

const gsm = (kleur) => `<rect x="-92" y="-48" width="184" height="96" rx="17" fill="#2b2b33"/><rect x="-78" y="-40" width="156" height="80" rx="8" fill="#d8f1ff"/>
  <circle r="29" fill="none" stroke="#2b2b33" stroke-width="13"/><circle r="29" fill="none" stroke="${kleur}" stroke-width="8"/><path d="M-27 0 H27 M0 0 V27" stroke="${kleur}" stroke-width="8"/>`;
const pijl = (d) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#ff7a1a" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>`;
const speel = (attr, type, waarden, tijden, duur) => (type ? `<animateTransform attributeName="transform" type="${type}"` : `<animate attributeName="${attr}"`)
  + ` values="${waarden}" keyTimes="${tijden}" dur="${duur}s" repeatCount="indefinite" calcMode="spline" keySplines="${tijden.split(';').slice(1).map(() => '.4 0 .3 1').join(';')}"/>`;
const doos = (binnen) => `<svg class="houvast" viewBox="-150 -122 300 244" xmlns="http://www.w3.org/2000/svg">${binnen}</svg>`;

// Van rechtop naar dwars, daarna komen de handen erbij.
export const DRAAI = (kleur) => {
  const T = '0;.18;.45;.92;1', D = 3.6;
  const hand = (k) => speel('', 'translate', `${k * 130} 60;${k * 130} 60;0 0;0 0;${k * 130} 60`, '0;.45;.62;.92;1', D);
  const zicht = speel('opacity', '', '0;0;1;1;0', '0;.45;.55;.92;1', D);
  return doos(`
    ${[-1, 1].map((k) => `<g opacity="0">${zicht}<g>${hand(k)}${RUG(k, kleur)}</g></g>`).join('')}
    <g>${speel('', 'rotate', '-90;-90;0;0;-90', T, D)}${gsm(kleur)}</g>
    ${[-1, 1].map((k) => `<g opacity="0">${zicht}<g>${hand(k)}${VOOR(k)}</g></g>`).join('')}
    <g>${speel('opacity', '', '1;1;0;0;1', T, D)}${pijl('M66 -96 Q120 -76 128 -22 M106 -38 L129 -18 L146 -44')}</g>`);
};
// Naar links (-1) of rechts (1) sturen.
export const KANTEL_NAAR = (kant, kleur) => doos(`
  <g>${speel('', 'rotate', `0;${kant * 32};${kant * 32};0`, '0;.4;.75;1', 1.7)}${RUG(-1, kleur)}${RUG(1, kleur)}${gsm(kleur)}${VOOR(-1)}${VOOR(1)}</g>
  <g transform="scale(${kant} 1)">${pijl('M4 -106 Q78 -106 118 -62 M116 -92 L121 -58 L87 -62')}</g>`);
