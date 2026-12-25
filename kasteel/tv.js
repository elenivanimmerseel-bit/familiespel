// Speurspel in het kasteel, het deel op de tv.
// Twee kamers met elk een aanwijzing die verdachten uitschakelt, dan de kamer waar de dader zit.
// Elke gsm is een zaklamp. Schijn je er even op, dan gaat het vanzelf open op de tv.
import { KAMERS } from './kamers.js';
import { VERDACHT, STEEN, isGroot, figuur, inhoud, klok, kamer, open, heeftOpen } from './delen.js';
import { nieuweZaak, vulKamer, onschuldig, kies } from './zaak.js';
import { speelIntro } from './intro.js';
import { ZINNEN } from './tekst.js';
import { CHAR, avatarSVG } from '../art.js';

export { nieuweZaak };
const W = 1600, H = 900, KLEIN = 0.5; // het donker wordt op halve grootte getekend
const BEREIK = 230, OPEN_MS = 500, RUST_MS = 800, HINT_MS = 6000, HULP_MS = 12000, BEURT_MS = 12000, EERSTE_UUR = 60, STRAF = 10; // straf in minuten op de kasteelklok
const vak = ([x, y, b, h]) => `left:${x / 16}%;top:${y / 9}%;width:${b / 16}%;height:${h / 9}%`;
const wacht = (ms) => new Promise((r) => setTimeout(r, ms));
const FLUISTER = { spin: 'squeak', muis: 'squeak', ogen: 'hoot', teken: 'magic' };

// De opnames van Tante Neni: ka-<code>.mp3 naast index.html. Ontbreekt er een, dan blijft het even stil.
const banden = {};
let speelt = null;
function band(code) {
  if (!(code in banden)) { banden[code] = new Audio(new URL(`../ka-${code}.mp3`, import.meta.url).href); banden[code].preload = 'auto'; }
  return banden[code];
}
function stil() {
  if (speelt) speelt();
}
// Geeft true als de opname gespeeld heeft (ook als ze onderbroken is), false als er geen is.
function opname(code) {
  const a = band(code);
  if (!a) return Promise.resolve(false);
  return new Promise((klaar) => {
    let slot = 0;
    const af = (goed) => {
      if (!speelt || speelt.a !== a) return;
      speelt = null; clearTimeout(slot);
      a.onended = a.onerror = null; a.pause();
      if (!goed) banden[code] = null;
      klaar(goed);
    };
    speelt = () => af(true);
    speelt.a = a;
    a.onended = () => af(true); a.onerror = () => af(false);
    slot = setTimeout(() => af(a.currentTime > 0), 20000); // vangnet als het laden blijft hangen
    try { a.currentTime = 0; } catch (e) { /* nog niet geladen */ }
    a.play().catch(() => af(false));
  });
}
async function spreek(code) {
  stil();
  if (!await opname(code)) await wacht(700 + ZINNEN[code].length * 62);
}

export function createGame(ctx) {
  const { stage, sfx, players } = ctx;
  const zaak = ctx.zaak || nieuweZaak();
  const ALLE = Object.keys(KAMERS);
  stage.innerHTML = `<div class="kasteel kaart"><div class="k-kamer"></div><canvas width="${W * KLEIN}" height="${H * KLEIN}"></canvas>
    <div class="k-merken"></div><div class="k-lampen"></div>
    <div class="k-plan"><div class="k-uur"></div><div class="k-ramen">${ALLE.map((k) => `<b data-k="${k}"><img src="${kamer(k)}" alt=""><i>${figuur(zaak.dader)}</i></b>`).join('')}</div><div class="k-wie"></div></div>
    <div class="k-rij">${VERDACHT.map((v) => `<b data-v="${v}">${figuur(v)}</b>`).join('')}</div>
    <div class="k-vondst"></div><div class="k-flits"></div><p class="k-zin"></p></div>`;
  const q = (s) => stage.querySelector(s);
  const doos = q('.kasteel');
  const g = q('canvas').getContext('2d');

  let leeft = true, fase = 'begin', aanwijzing = null, fout = null, licht = 0, minuten = 0;
  let hier = null, geopend = new Set(), laatst = 0, hint = null, beurt = 0; // hier = de kamer waar we zijn
  let vraagSinds = 0, kaartSinds = 0, aanZet = -1, schuil = null, uitTot = 0, gebeurd = false;
  const gedaan = [], weg = new Set(), hielp = {};
  const L = {}; // per speler: plek van de lamp en waar hij mee bezig is
  players.forEach((c, i) => {
    const el = document.createElement('div');
    el.className = 'k-lamp';
    el.style.setProperty('--pc', CHAR[c].color);
    el.innerHTML = avatarSVG(c);
    q('.k-lampen').appendChild(el);
    const x = W * (i + 1) / (players.length + 1);
    L[c] = { x, y: 480, tx: x, ty: 480, el, boven: null, sinds: 0, ding: null, vast: null, er: true };
    hielp[c] = 0;
  });
  const D = () => KAMERS[hier.k].dingen;
  const erbij = (c) => L[c].er && (!ctx.isOnline || ctx.isOnline(c));

  async function zeg(code) {
    const nr = ++beurt;
    q('.k-zin').textContent = ZINNEN[code];
    await spreek(code);
    if (nr === beurt) q('.k-zin').textContent = '';
    return leeft && nr === beurt;
  }
  const opnieuw = (el, k = 'aan') => { el.classList.remove(k); void el.offsetWidth; el.classList.add(k); };
  const flits = () => opnieuw(q('.k-flits'));
  function mis(v, code, geluid) { fout = { v, n: (fout ? fout.n : 0) + 1 }; minuten += STRAF; sfx[geluid](); zeg(code); ctx.refresh(); }

  /* ------------------------------------------------ de plattegrond */
  const laatste = () => gedaan.length >= zaak.aanwijzingen.length;
  function volgende() { // wie mag de kamer kiezen? Om de beurt.
    for (let i = 1; i <= players.length; i++) if (erbij(players[(aanZet + i) % players.length])) { aanZet = (aanZet + i) % players.length; return; }
  }
  function naarKaart(code) {
    q('.k-intro')?.remove();
    fase = 'kaart'; hier = null; fout = null; hint = null;
    volgende();
    kaartSinds = performance.now();
    if (laatste()) schuil = kies(ALLE.filter((k) => !gedaan.includes(k)));
    doos.classList.add('kaart');
    q('.k-uur').innerHTML = klok(minuten);
    q('.k-wie').innerHTML = avatarSVG(players[aanZet]);
    q('.k-wie').style.setProperty('--pc', CHAR[players[aanZet]].color);
    stage.querySelectorAll('.k-ramen b').forEach((b) => { b.className = gedaan.includes(b.dataset.k) ? 'gedaan' : b.dataset.k === schuil ? 'schuil' : ''; });
    ctx.refresh();
    zeg(code);
  }
  const magKiezen = (c) => players[aanZet] === c || performance.now() - kaartSinds > BEURT_MS || !erbij(players[aanZet]);
  function kiesKamer(c, k) {
    if (gedaan.includes(k) || !KAMERS[k] || !magKiezen(c)) return;
    if (schuil && k !== schuil) { mis(k, 'leeg', 'boing'); q('.k-uur').innerHTML = klok(minuten); return; }
    hielp[c]++;
    binnen(k);
  }

  /* ------------------------------------------------ een kamer binnengaan */
  async function binnen(k) {
    hier = vulKamer(k, zaak.aanwijzingen[gedaan.length]);
    for (const c of players) { laatLos(c); L[c].vast = null; L[c].wacht = true; } // pas zoeken als de lamp beweegt
    geopend = new Set(); fout = null; gebeurd = false; uitTot = 0;
    fase = 'zoek'; laatst = performance.now(); // zoeken kan meteen, ook terwijl de kamer nog verteld wordt
    const K = KAMERS[k], ds = Object.keys(K.dingen);
    q('.k-kamer').innerHTML = `<img class="k-laag" src="${kamer(k)}" alt="">
      ${ds.filter((d) => heeftOpen(k, d)).map((d) => `<img class="k-open" data-d="${d}" src="${open(k, d)}" alt="" style="${vak(K.dingen[d].plek)}">`).join('')}
      ${K.extra ? `<img class="k-open" data-d="extra" src="${open(k, K.extra.beeld)}" alt="" style="${vak(K.extra.plek)}">` : ''}
      ${hier.klopt ? '' : `<div class="k-schim ${isGroot(zaak.dader) ? 'groot' : ''}" style="left:${K.gang.x / 16}%;bottom:${(H - K.gang.voet) / 9}%">${figuur(zaak.dader)}<i>${STEEN}</i></div>`}`;
    q('.k-merken').innerHTML = ds.map((d) => `<i data-d="${d}" style="left:${K.dingen[d].x / 16}%;top:${K.dingen[d].y / 9}%"></i>`).join('');
    doos.classList.remove('kaart');
    sfx.knock();
    ctx.refresh();
    if (await zeg(k) && fase === 'zoek') zeg(hier.klopt ? 'zoek' : 'hier');
  }

  /* ------------------------------------------------ zoeken en opendoen */
  // Doet dit ding mee? De geheime deur pas als het teken gevonden is, zodat niemand moet gokken.
  const doetMee = (d) => d in hier.ligt || (isPoort(d) && geopend.has(hier.doel));
  const isPoort = (d) => !hier.klopt && d === KAMERS[hier.k].schuil; // de deur met de vijf tekens
  // Het teken mag je blijven bekijken tot de deur open is.
  const nogNodig = (d) => !geopend.has(d) || (!hier.klopt && d === hier.doel);
  function toonVondst(i, d) {
    const v = q('.k-vondst'), [x, y] = D()[d].vond;
    v.style.left = `${Math.max(13, Math.min(87, x / 16))}%`;
    v.style.top = `${Math.max(24, Math.min(72, y / 9))}%`;
    v.innerHTML = inhoud(i);
    v.classList.toggle('teken', i.soort === 'teken');
    opnieuw(v);
  }
  function gaOpen(c, d) {
    const i = hier.ligt[d], nieuw = !geopend.has(d);
    geopend.add(d);
    if (nieuw) hielp[c]++;
    laatst = performance.now();
    if (heeftOpen(hier.k, d)) q(`.k-open[data-d="${d}"]`).classList.add('aan');
    if (i.soort === 'ogen') flits();
    sfx.whoosh();
    if (FLUISTER[i.soort]) sfx[FLUISTER[i.soort]]();
    toonVondst(i, d);
    if (i === hier.klopt) { const k = hier; beurt++; stil(); q('.k-zin').textContent = ''; setTimeout(() => leeft && hier === k && vraag(i), 2600); } else zeg(i.soort);
    ctx.refresh();
  }
  function vraag(i) {
    aanwijzing = { ...i, mag: onschuldig(i).filter((v) => !weg.has(v)) };
    fase = 'verdacht'; fout = null; vraagSinds = performance.now();
    for (const c of players) laatLos(c);
    doos.classList.add('denk');
    sfx.magic();
    zeg(i.soort === 'afdruk' ? (i.groot ? 'groot' : 'klein') : i.soort);
    ctx.refresh();
  }
  async function streep(c, v) {
    if (weg.has(v)) return;
    if (!aanwijzing.mag.includes(v)) { mis(v, 'nee', 'boing'); return; }
    weg.add(v);
    fout = null; vraagSinds = performance.now();
    hielp[c]++;
    sfx.pop();
    q(`.k-rij b[data-v="${v}"]`).classList.add('weg');
    if (!aanwijzing.mag.every((w) => weg.has(w))) { ctx.refresh(); return; }
    fase = 'binnen';
    doos.classList.remove('denk');
    gedaan.push(hier.k);
    minuten += EERSTE_UUR;
    sfx.fanfare();
    ctx.refresh();
    if (!laatste()) await zeg('goed'); else await wacht(1400);
    if (leeft) naarKaart(laatste() ? 'licht' : 'verder');
  }
  async function draaiTeken(c, t) {
    if (t !== hier.teken) { mis(t, 'fout', 'plop'); toonVondst(hier.ligt[hier.doel], hier.doel); return; } // toon het teken nog eens
    const d = KAMERS[hier.k].schuil;
    geopend.add(d); hielp[c]++;
    sfx.knock(); sfx.whoosh();
    q(`.k-open[data-d="${d}"]`).classList.add('aan');
    fase = 'gang'; licht = 0;
    for (const s of players) laatLos(s);
    q('.k-schim').classList.add('schaduw');
    ctx.startMusic?.('dader');
    ctx.refresh();
    if (!await zeg('gang') || fase !== 'gang') return;
    sfx.howl(true);
    zeg('schim');
  }
  function laatLos(c) { const p = L[c]; if (p.ding) p.vast = p.ding; p.ding = null; p.boven = null; }

  async function ontmasker() {
    fase = 'klaar';
    ctx.stopMusic?.();
    flits();
    q('.k-schim').classList.add('gezien');
    doos.classList.add('klaar');
    ctx.refresh();
    sfx.fanfare();
    await zeg(zaak.dader);
    if (!leeft) return;
    sfx.cheer();
    await wacht(1500);
    // Samen goed opletten telt voor iedereen, zelf vinden telt extra.
    const samen = Math.max(45, 80 - (minuten - zaak.aanwijzingen.length * EERSTE_UUR) / 4);
    if (leeft) ctx.finish(Object.fromEntries(players.map((c) => [c, Math.min(100, samen + hielp[c] * 5)])));
  }

  /* ------------------------------------------------ tekenen */
  let raf = 0, vorig = performance.now();
  function speurt(c, nu) {
    const p = L[c], ding = D();
    // Het dichtstbijzijnde ding in de lichtkring telt, je moet dus niet precies mikken.
    const ver = (k) => Math.hypot(ding[k].x - p.x, ding[k].y - p.y);
    const d = Object.keys(ding).filter((k) => nogNodig(k) && ver(k) < (doetMee(k) ? BEREIK : ding[k].r)).sort((a, b) => ver(a) - ver(b))[0];
    if (d !== p.vast) p.vast = null;
    if (!d || p.vast === d || players.some((o) => L[o].ding === d)) { p.boven = null; return; }
    if (p.boven !== d) { p.boven = d; p.sinds = nu; sfx.tick(); }
    if (nu - p.sinds < OPEN_MS) return;
    if (!doetMee(d)) { p.vast = d; p.boven = null; sfx.knock(); zeg('hier'); return; } // de geheime deur, maar ze kennen het teken nog niet
    if (isPoort(d)) { p.ding = d; fout = null; ctx.refresh(); return; } // de geheime deur gaat open op de gsm, met het teken
    if (nu - laatst < RUST_MS || (hier.klopt && geopend.has(hier.doel))) return; // eerst even kijken naar wat er net openging
    p.vast = d; p.boven = null;
    gaOpen(c, d);
  }
  function beeld(nu) {
    const dt = Math.min(0.05, (nu - vorig) / 1000);
    vorig = nu;
    if (leeft) raf = requestAnimationFrame(beeld);
    if (!hier) return;
    const K = KAMERS[hier.k];
    for (const c of players) {
      const p = L[c];
      p.x += (p.tx - p.x) * Math.min(1, dt * 12);
      p.y += (p.ty - p.y) * Math.min(1, dt * 12);
      p.el.classList.toggle('laag', p.y > 660); // anders valt het gezichtje van het scherm
      p.el.classList.toggle('rand', p.x > 1430);
      p.el.style.transform = `translate(${p.x / 16}cqw, ${p.y / 16}cqw)`;
      if (fase === 'zoek' && !p.ding && !p.wacht) speurt(c, nu);
    }
    if (fase === 'gang') {
      const raak = players.some((c) => Math.hypot(L[c].x - K.gang.x, L[c].y - K.gang.y) < K.gang.r);
      licht = Math.max(0, Math.min(1, licht + (raak ? dt / 1.4 : -dt)));
      q('.k-schim').style.setProperty('--licht', licht);
      if (licht >= 1) ontmasker();
    }
    // Eén keer per kamer gebeurt er iets: de lampen vallen uit, of er beweegt iets.
    if (fase === 'zoek' && !gebeurd && geopend.size === 2 && nu - laatst > 3500) {
      gebeurd = true;
      if (K.uit) { uitTot = nu + 2600; sfx.howl(true); zeg('uit'); }
      if (K.extra) { q('.k-open[data-d="extra"]').classList.add('aan'); sfx.knock(); }
    }
    // na een tijd zonder vondst glinstert er iets
    const kan = Object.keys(K.dingen).filter((d) => !geopend.has(d) && doetMee(d));
    const best = kan.find(isPoort) || (geopend.size ? kan.find((d) => d === hier.doel) : null); // na één vondst wijst het de goede plek aan
    const wil = fase === 'zoek' && nu - laatst > HINT_MS && kan.length ? best || (kan.includes(hint) ? hint : kies(kan)) : null;
    if (wil !== hint) { hint = wil; if (hint) sfx.twinkle(); }
    stage.querySelectorAll('.k-merken i').forEach((m) => {
      const d = m.dataset.d;
      m.className = players.some((c) => L[c].ding === d) ? 'bezig' : players.some((c) => L[c].boven === d) ? 'boven' : d === hint ? 'hint' : '';
    });

    const uit = nu < uitTot;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, W * KLEIN, H * KLEIN);
    g.fillStyle = `rgba(6, 7, 26, ${uit ? 0.97 : fase === 'klaar' ? 0.12 : fase === 'verdacht' ? 0.88 : fase === 'binnen' ? 0.5 : 0.68})`;
    g.fillRect(0, 0, W * KLEIN, H * KLEIN);
    if (uit || (fase !== 'zoek' && fase !== 'gang')) return;
    g.globalCompositeOperation = 'destination-out';
    for (const c of players) {
      const p = L[c], r = (250 + Math.sin(nu / 90 + p.x) * 3) * KLEIN;
      const v = g.createRadialGradient(p.x * KLEIN, p.y * KLEIN, r * 0.35, p.x * KLEIN, p.y * KLEIN, r);
      v.addColorStop(0, 'rgba(0,0,0,1)');
      v.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = v;
      g.fillRect(p.x * KLEIN - r, p.y * KLEIN - r, r * 2, r * 2);
    }
  }
  raf = requestAnimationFrame(beeld);
  // Weten ze niet wie weg mag, of kozen ze fout? Dan lichten de juiste figuren op.
  const hulp = () => (fout || performance.now() - vraagSinds > HULP_MS ? aanwijzing.mag.filter((v) => !weg.has(v)) : []);
  // Na een tijdje mag iedereen kiezen of komt er hulp, dan moeten de gsm's dat ook weten.
  const tel = setInterval(() => { if ((fase === 'kaart' && performance.now() - kaartSinds > BEURT_MS) || (fase === 'verdacht' && hulp().length)) ctx.refresh(); }, 1000);

  (async () => {
    q('.k-uur').innerHTML = klok(0);
    ctx.startMusic?.('kasteel');
    if (await speelIntro(doos, { zeg, sfx, donder: flits }) && fase === 'begin') naarKaart('start');
  })();

  return {
    zaak,
    get hier() { return hier; },
    get geopend() { return [...geopend]; },
    get schuil() { return schuil; },
    view(c) {
      const p = L[c];
      if (!p) return { screen: 'watch' };
      if (fase === 'begin') return { screen: 'k_intro', char: c };
      if (fase === 'kaart') return magKiezen(c) ? { screen: 'k_kaart', kamers: ALLE, gedaan: [...gedaan], fout } : { screen: 'wait', char: c, who: players[aanZet] };
      if (fase === 'zoek' && p.ding) return { screen: 'k_ding', k: hier.k, ding: p.ding, tekens: hier.tekens, fout };
      if (fase === 'zoek' || fase === 'gang') return { screen: 'k_lamp', x: p.tx / W, y: p.ty / H };
      if (fase === 'verdacht') { const { mag, ...i } = aanwijzing; return { screen: 'k_verdacht', i, weg: [...weg], hulp: hulp(), fout }; }
      return { screen: 'watch', char: c };
    },
    input(c, m) {
      const p = L[c];
      if (!p) return;
      p.er = true;
      if (fase === 'begin' && m.a === 'verder') naarKaart('start'); // de intro overslaan
      if (m.a === 'lamp' && !p.ding && Number.isFinite(m.x) && Number.isFinite(m.y)) {
        p.wacht = false;
        p.tx = Math.max(0, Math.min(1, m.x)) * W;
        p.ty = Math.max(0, Math.min(1, m.y)) * H;
      }
      if (fase === 'kaart' && m.a === 'kamer' && ALLE.includes(m.v)) kiesKamer(c, m.v);
      if (fase === 'verdacht' && m.a === 'weg' && VERDACHT.includes(m.v)) streep(c, m.v);
      if (fase !== 'zoek' || !p.ding) return;
      if (m.a === 'teken' && hier.tekens.includes(m.v)) draaiTeken(c, m.v);
      if (m.a === 'terug') { laatLos(c); ctx.refresh(); }
    },
    playerLeft(c) { if (!L[c]) return; laatLos(c); L[c].er = false; ctx.refresh(); },
    stop() { leeft = false; cancelAnimationFrame(raf); clearInterval(tel); stil(); },
  };
}
