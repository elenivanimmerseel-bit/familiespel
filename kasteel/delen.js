// Gedeeld door de tv en de gsm: de kamer, de verdachten en de tekeningen.
import { KAMERS } from './kamers.js';
const map = new URL('../fig/', import.meta.url).href;

export const kamer = (k) => `${map}kasteel-${KAMERS[k].beeld || k}.webp`;
export const heeftOpen = (k, d) => !!KAMERS[k].dingen[d].plek;
export const open = (k, d) => `${map}kasteel-${KAMERS[k].beeld || k}-${d}.webp`;

// Per verdachte: het beeld in fig/ en of hij groot is (dat telt bij de afdrukken).
const FIG = { tandje: ['modest', true], wolly: ['firmin', true], uil: ['zulma', false], pip: ['pitou', false], lichtje: ['gite', false] };
export const VERDACHT = Object.keys(FIG);
// Wie kan er niet vliegen? Alleen de wolf. Dat telt bij de krassen hoog op de muur.
export const kanVliegen = (v) => v !== 'wolly';
export const isGroot = (v) => FIG[v][1];
export const figuur = (v) => `<img class="kf ${isGroot(v) ? 'groot' : 'klein'}" src="${map}los-${FIG[v][0]}.webp" alt="" draggable="false">`;

const ding = (naam) => `<img class="kd kd-${naam}" src="${map}kasteel-ding-${naam}.webp" alt="" draggable="false">`;
export const SLEUTEL = ding('sleutel'), LOEP = ding('loep');
const MUIS = ding('muis'), SPIN = ding('spin'), OGEN = ding('ogen');

const ster = (r, k) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * k : r; return `${(Math.cos(a) * q).toFixed(1)},${(Math.sin(a) * q).toFixed(1)}`; }).join(' ');
export const TEKENS = {
  maan: '<path d="M10 -34 A36 36 0 1 0 34 14 A30 30 0 1 1 10 -34 Z"/>',
  ster: `<polygon points="${ster(38, 0.45)}"/>`,
  kroon: '<path d="M-36 26 L-38 -20 L-18 2 L0 -32 L18 2 L38 -20 L36 26 Z"/>',
  vlam: '<path d="M0 -38 C6 -16 30 -6 26 16 C24 32 12 38 0 38 C-14 38 -26 30 -26 14 C-26 0 -14 -4 -12 -18 C-4 -14 0 -24 0 -38 Z"/>',
  oog: '<path fill-rule="evenodd" d="M-40 0 Q0 -44 40 0 Q0 44 -40 0 Z M0 -17 A17 17 0 1 0 0 17 A17 17 0 1 0 0 -17 Z M0 -8 A8 8 0 1 1 0 8 A8 8 0 1 1 0 -8 Z"/>',
};
export const teken = (t, kleur = '#ffd76a') => `<svg viewBox="-50 -50 100 100"><g fill="${kleur}">${TEKENS[t]}</g></svg>`;
// Een afdruk in de as, met een kaars ernaast om de grootte te vergelijken.
export const afdruk = (groot) => `<svg viewBox="-100 -75 200 150"><rect x="-100" y="-75" width="200" height="150" rx="24" fill="#8d8792"/>
  <g transform="translate(-28 4) scale(${groot ? 1 : 0.34})" fill="#3d3844"><ellipse cy="14" rx="33" ry="38"/><ellipse cx="-32" cy="-32" rx="11" ry="15"/><ellipse cx="-11" cy="-47" rx="11" ry="16"/><ellipse cx="12" cy="-47" rx="11" ry="16"/><ellipse cx="33" cy="-32" rx="11" ry="15"/></g>
  <g transform="translate(66 14)"><rect x="-9" y="-26" width="18" height="62" rx="4" fill="#fff3d6"/><path d="M0 -58 q14 18 0 28 q-14 -10 0 -28" fill="#ffb52e"/></g></svg>`;
export const foto = (wie) => `<div class="k-foto"><svg class="k-klok" viewBox="-50 -50 100 100"><circle r="46" fill="#fff" stroke="#6d4a21" stroke-width="8"/><path d="M0 4 V-32 M0 4 V-24" stroke="#222" stroke-width="7" stroke-linecap="round"/></svg><div>${wie.map(figuur).join('')}</div></div>`;
// Een klok die al `min` minuten na middernacht staat. Om zes uur komt de zon op.
export const klok = (min) => `<svg viewBox="-50 -50 100 100"><circle r="46" fill="#fff3d6" stroke="#6d4a21" stroke-width="7"/><g fill="#6d4a21">${Array.from({ length: 12 }, (_, i) => `<circle cx="${(36 * Math.sin(i * Math.PI / 6)).toFixed(1)}" cy="${(-36 * Math.cos(i * Math.PI / 6)).toFixed(1)}" r="${i % 3 ? 2 : 4}"/>`).join('')}</g><circle cy="36" r="8" fill="#ffb52e"/><g stroke="#222" stroke-linecap="round"><path d="M0 0 V-20" stroke-width="8" transform="rotate(${min / 2})"/><path d="M0 0 V-31" stroke-width="5" transform="rotate(${min * 6})"/></g><circle r="5" fill="#222"/></svg>`;
export const los = (naam) => `${map}los-${naam}.webp`;
export const beeld = (naam) => `${map}kasteel-${naam}.webp`;
export const STEEN = `<img class="k-steen" src="${beeld('maansteen')}" alt="" draggable="false">`;
// Krassen vlak onder een hoog plafond, met een deur ernaast om te zien hoe hoog dat is.
const KRAS = '<svg viewBox="-100 -75 200 150"><rect x="-100" y="-75" width="200" height="150" rx="12" fill="#6f6790"/><rect x="-100" y="50" width="200" height="25" fill="#3d3550"/><path d="M-78 50 V14 a14 14 0 0 1 28 0 V50 Z" fill="#7a4a24" stroke="#4b2c13" stroke-width="4"/><circle cx="-56" cy="28" r="2.5" fill="#ffc83d"/><g stroke="#1d1730" stroke-width="7" stroke-linecap="round"><path d="M22 -64 L10 -34 M40 -66 L28 -32 M58 -64 L46 -34"/></g><path d="M80 44 V-58 M71 -48 L80 -60 L89 -48" stroke="#ffe28a" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export const inhoud = (i) => {
  if (!i) return '';
  if (i.soort === 'sleutel') return SLEUTEL;
  if (i.soort === 'loep') return LOEP;
  if (i.soort === 'muis') return MUIS;
  if (i.soort === 'hoog') return KRAS;
  if (i.soort === 'spin') return SPIN;
  if (i.soort === 'ogen') return OGEN;
  if (i.soort === 'teken') return teken(i.t);
  if (i.soort === 'afdruk') return afdruk(i.groot);
  if (i.soort === 'foto') return foto(i.wie);
  return '';
};
