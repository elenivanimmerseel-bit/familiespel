// De intro van het speurspel: wat er vannacht gebeurd is, in bewegende beelden op de tv.
import { VERDACHT, STEEN, figuur, beeld, los } from './delen.js';

const ZAAL = { steen: [800, 460], vloer: 808 }; // midden van de steen en de vloer, in het raster van 1600 x 900
// Waar de vijf bewoners staan: x, hoogte en hoe hoog ze van de grond zijn.
const PLEK = { tandje: [240, 510, 0], wolly: [560, 470, 0], uil: [865, 260, 0], pip: [1110, 185, 260], lichtje: [1380, 285, 0] };
// Een kap en twee ogen: aan de schim mag je niet zien wie het is.
const SCHIM = '<svg viewBox="0 0 200 300"><path d="M100 8 C150 8 162 60 156 100 C184 150 190 230 194 292 H6 C10 230 16 150 44 100 C38 60 50 8 100 8 Z" fill="#04040c" stroke="#4a5490" stroke-width="3"/><g fill="#ffd21f"><ellipse cx="82" cy="76" rx="9" ry="6" transform="rotate(14 82 76)"/><ellipse cx="118" cy="76" rx="9" ry="6" transform="rotate(-14 118 76)"/></g></svg>';
const wacht = (ms) => new Promise((r) => setTimeout(r, ms));

// zeg(code) leest een zin en geeft false als de intro ondertussen gestopt of overgeslagen is.
export async function speelIntro(doos, { zeg, sfx, donder }) {
  const el = document.createElement('div');
  el.className = 'k-intro';
  el.innerHTML = `<div class="ki-buiten"><img src="${beeld('buiten')}" alt=""><i></i><b class="ki-graaf">${figuur('tandje')}</b></div>
    <div class="ki-zaal"><img src="${beeld('zaal')}" alt="">
      <div class="ki-steen" style="left:${ZAAL.steen[0] / 16}%;top:${ZAAL.steen[1] / 9}%">${STEEN}</div>
      <div class="ki-firmin">${figuur('wolly')}<img src="${los('firmin-jongen')}" alt=""></div>
      <div class="ki-nacht"></div><div class="ki-hand">${SCHIM}</div>
      <div class="ki-huil"><img src="${los('firmin-huilt')}" alt=""></div>
      ${VERDACHT.map((v) => { const [x, h, op] = PLEK[v]; return `<b data-v="${v}" style="left:${x / 16}%;bottom:${(900 - ZAAL.vloer + op) / 9}%;height:${h / 9}%">${figuur(v)}</b>`; }).join('')}</div>`;
  doos.querySelector('.k-plan').after(el);
  // Bij de tweede zin wordt Firmin in het licht van de steen een jongen. Zonder dat beeld blijft hij een wolf.
  const firmin = el.querySelector('.ki-firmin'), jongen = firmin.lastElementChild;
  jongen.onload = () => firmin.classList.add('kan');
  jongen.onerror = () => jongen.remove();
  const naar = (s) => { el.className = `k-intro ${s}`; };
  const weg = () => el.remove();
  try {
    naar('buiten');
    if (!await zeg('begin1')) return false;
    naar('zaal');
    if (!await zeg('begin2')) return false;
    donder(); sfx.bell();
    naar('zaal nacht');
    if (!await zeg('begin3')) return false;
    naar('zaal nacht gestolen');
    sfx.howl(true);
    if (!await zeg('begin4')) return false;
    naar('zaal nacht gestolen wie');
    if (!await zeg('wie')) return false;
    for (const v of VERDACHT) {
      el.querySelector(`b[data-v="${v}"]`).classList.add('aan');
      sfx.knock();
      if (!await zeg(`n_${v}`)) return false;
    }
    el.classList.add('allemaal');
    if (!await zeg('begin5')) return false;
    donder();
    await wacht(300);
    return true;
  } finally { weg(); }
}
