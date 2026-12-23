// Het parcours van de 3D-race: van het huisje van Mama en Papa naar de school.
// Elk stuk: lengte in meter, bocht in graden (+ = rechts), hoogte op het einde.
const STUKKEN = [
  { zone: 'start', len: 95, bocht: 0 },
  { zone: 'dorp', len: 75, bocht: 72 },
  { zone: 'dorp', len: 45, bocht: 0 },
  { zone: 'dorp', len: 65, bocht: -62 },
  { zone: 'rust', len: 110, bocht: -6 },
  { zone: 'dorp', len: 60, bocht: 45, hoogte: 0 },
  { zone: 'op', len: 60, bocht: 0, hoogte: 5 },
  { zone: 'dijk', len: 75, bocht: -80, hoogte: 5 },
  { zone: 'dijk', len: 80, bocht: 12, hoogte: 5 },
  { zone: 'dijk', len: 80, bocht: -34, hoogte: 5 },
  { zone: 'dijk', len: 85, bocht: 26, hoogte: 5 },
  { zone: 'af', len: 60, bocht: -20, hoogte: 0.5 },
  { zone: 'dorp', len: 75, bocht: -78, hoogte: 0 },
  { zone: 'bomen', len: 90, bocht: 14 },
  { zone: 'bomen', len: 90, bocht: -28 },
  { zone: 'bomen', len: 60, bocht: 14 },
  { zone: 'plein', len: 70, bocht: 75 },
  { zone: 'plein', len: 70, bocht: 0 },
  { zone: 'plein', len: 55, bocht: -58 },
  { zone: 'kerk', len: 60, bocht: 50 },
  { zone: 'kerk', len: 40, bocht: 0 },
  { zone: 'dorp', len: 75, bocht: -84 },
  { zone: 'school', len: 110, bocht: 0 },
  { zone: 'na', len: 70, bocht: 0 },
];
export const HALF = 5.5; // halve breedte van de weg
export const RAND = 8.2; // tot hier kan je rijden (stoep of berm)

function maakBaan() {
  const bocht = [], hoog = [], zone = [];
  const stuk = [];
  let h0 = 0;
  for (const s of STUKKEN) {
    const h1 = s.hoogte ?? h0;
    stuk.push({ zone: s.zone, van: bocht.length, tot: bocht.length + s.len });
    for (let i = 0; i < s.len; i++) {
      bocht.push((s.bocht * Math.PI) / 180 / s.len);
      const t = (i + 0.5) / s.len;
      hoog.push(h0 + (h1 - h0) * t);
      zone.push(s.zone);
    }
    h0 = h1;
  }
  const n = bocht.length;
  const glad = (a, r) => a.map((_, i) => {
    let som = 0, c = 0;
    for (let k = -r; k <= r; k++) { som += a[Math.max(0, Math.min(n - 1, i + k))]; c++; }
    return som / c;
  });
  const kr = glad(glad(bocht, 9), 9), y = glad(glad(hoog, 10), 10);
  const px = [0], pz = [0], hd = [0];
  for (let i = 1; i < n; i++) {
    hd.push(hd[i - 1] - kr[i - 1]); // rechts draaien = koers kleiner
    px.push(px[i - 1] + Math.sin(hd[i]));
    pz.push(pz[i - 1] + Math.cos(hd[i]));
  }
  const at = (a, s) => {
    const i = Math.max(0, Math.min(n - 2, Math.floor(s))), t = s - i;
    return a[i] + (a[i + 1] - a[i]) * t; // t buiten 0..1 = rechtdoor verder
  };
  const eerste = (z) => stuk.find((s) => s.zone === z).van;
  const laatste = (z) => stuk.filter((s) => s.zone === z).pop().tot;
  const FINISH = laatste('school') - 12;
  return {
    n, FINISH, START: 22, stuk, eerste, laatste,
    zone: (s) => zone[Math.max(0, Math.min(n - 1, Math.floor(s)))],
    krom: (s) => at(kr, Math.max(0, Math.min(n - 2, s))),
    koers: (s) => at(hd, s),
    // plek op de weg: s = afstand, d = naar rechts, met y van de weg
    plek(s, d = 0) {
      const h = at(hd, s);
      return { x: at(px, s) - Math.cos(h) * d, y: at(y, s), z: at(pz, s) + Math.sin(h) * d, h };
    },
    // dichtste punt van de weg bij (x, z)
    dichtst(x, z) {
      let b = 1e12, bi = 0;
      for (let i = 0; i < n; i += 5) {
        const dx = px[i] - x, dz = pz[i] - z, q = dx * dx + dz * dz;
        if (q < b) { b = q; bi = i; }
      }
      const h = hd[bi];
      return { s: bi, afstand: Math.sqrt(b), kant: -(x - px[bi]) * Math.cos(h) + (z - pz[bi]) * Math.sin(h), y: y[bi] };
    },
    punten: (stap = 10) => Array.from({ length: Math.ceil(n / stap) }, (_, i) => [px[i * stap], pz[i * stap]]),
  };
}
export const baan = maakBaan();

/* ------------------------------------------------ wat er op de weg ligt */
const eindB = baan.laatste('dijk'), beginB = baan.eerste('dijk');
export const SCHANSEN = [
  { s: beginB + 95, d: -2.2 }, { s: beginB + 95, d: 2.6 },
  { s: beginB + 215, d: 0 },
  { s: baan.eerste('plein') + 98, d: 0 },
].map((r) => ({ ...r, len: 7, h: 1.5, w: 1.8 }));
export const PIJLEN = [ // turbostroken
  { s: 150, d: 2.4 }, { s: 300, d: -2.2 }, { s: baan.eerste('op') + 4, d: 0 },
  { s: beginB + 170, d: 2.5 }, { s: eindB + 12, d: -1.5 },
  { s: baan.eerste('bomen') + 60, d: 2.5 }, { s: baan.eerste('bomen') + 170, d: -2.5 },
  { s: baan.eerste('kerk') + 72, d: 0 }, { s: baan.eerste('school') + 14, d: 2 },
].map((p) => ({ ...p, len: 6, w: 1.5 }));
export const DOZEN = [120, 255, 395, beginB + 40, beginB + 260, baan.eerste('bomen') + 20, baan.eerste('bomen') + 205, baan.eerste('plein') + 130, baan.eerste('school') - 20]
  .flatMap((s) => [-3.4, 0, 3.4].map((d) => ({ s, d })));
export const EENDEN = [{ s: beginB + 135 }, { s: baan.eerste('dorp') + 118 }, { s: baan.eerste('plein') + 40 }];
// slierten sterren die je over de weg leiden
export const STERREN = [];
for (const [s, van, tot, n] of [
  [60, 0, 0, 5], [92, 0, 3, 5], [175, -3, 0, 6], [215, -3.5, -3.5, 5], [320, 3, -3, 7], [355, -3, 3, 7],
  [beginB + 5, -3.5, -3, 6], [beginB + 104, 2.6, 2.6, 4], [beginB + 185, 2.5, -2.5, 6], [beginB + 224, 0, 0, 4], [beginB + 285, 3, 0, 5],
  [baan.eerste('bomen') + 75, 2.5, -2.5, 8], [baan.eerste('bomen') + 130, 3, 3, 5], [baan.eerste('bomen') + 185, -2.5, 2.5, 6],
  [baan.eerste('plein') + 10, 3.4, 3.4, 5], [baan.eerste('plein') + 107, 0, 0, 4], [baan.eerste('kerk') + 5, 3, 3, 5],
  [baan.eerste('school') - 55, -3.4, -3.4, 6], [baan.eerste('school') + 30, 2, -2, 8],
]) for (let i = 0; i < n; i++) STERREN.push({ s: s + i * 3.6, d: van + ((tot - van) * i) / (n - 1) });

export function schansHoogte(s, d) {
  for (const r of SCHANSEN) if (s > r.s && s < r.s + r.len && Math.abs(d - r.d) < r.w) return (r.h * (s - r.s)) / r.len;
  return 0;
}
