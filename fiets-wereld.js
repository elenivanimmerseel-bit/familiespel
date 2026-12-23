// het dorp in 3D: de weg, de huizen, de dijk met het water, de bomen en de lucht.
// De plekken onderweg: het huisje, het rusthuis, de dijk, de platanen,
// het gemeentehuis, de kerk en de school.
import * as THREE from './vendor/three.min.js';
import { Bak, M, V, bolGeo, boog, clamp, dobbel, doek, donker, kleur, lerp, maakMaterialen, smooth } from './fiets-kit.js';
import { bladeren, bloemGeo, hout, huisDetails, loofMateriaal, loofTextuur, verreHeuvels, vulWereld } from './fiets-details.js';
import { baan, HALF, RAND, PIJLEN, SCHANSEN } from './fiets-baan.js';

const R = Math.PI / 2;
const FEEST = ['#ff4f9a', '#ffd23f', '#3fa2ff', '#4cc35b', '#ff8c1a'];

/* ------------------------------------------------------------ het land */
const dijkVan = baan.eerste('dijk') - 20, dijkTot = baan.laatste('dijk') + 15;
function landhoogte(x, z) {
  const q = baan.dichtst(x, z);
  const bult = Math.sin(x * 0.021) * Math.cos(z * 0.027) + 0.5 * Math.sin(x * 0.053 + z * 0.041);
  let basis = -0.1 + smooth(38, 110, q.afstand) * (1.2 + bult * 1.8) + smooth(95, 210, q.afstand) * (7 + bult * 8);
  const nat = smooth(dijkVan - 25, dijkVan + 25, q.s) * (1 - smooth(dijkTot - 25, dijkTot + 25, q.s));
  if (q.kant > 0) basis = lerp(basis, lerp(-4.5, 5 + bult * 5, smooth(150, 190, q.afstand)), nat);
  const breed = 9 + Math.max(0, q.y) * 1.6 + nat * 3;
  return { y: lerp(q.y - 0.3, basis, smooth(8.6, 8.6 + breed, q.afstand)), q, nat };
}

function maakLand(mat) {
  const xs = [], zs = [];
  for (const [x, z] of baan.punten(20)) { xs.push(x); zs.push(z); }
  const T = 5, B = 32; // rooster van 5 meter, tegels van 32 vakjes
  const x0 = Math.min(...xs) - 230, z0 = Math.min(...zs) - 200;
  const nx = Math.ceil((Math.max(...xs) + 230 - x0) / T / B), nz = Math.ceil((Math.max(...zs) + 230 - z0) / T / B);
  const g = new THREE.Group();
  const licht = kleur('#9cc540'), diep = kleur('#3f8a3a'), geel = kleur('#d9d355'), zand = kleur('#c8b07a');
  const c = new THREE.Color();
  for (let bx = 0; bx < nx; bx++) for (let bz = 0; bz < nz; bz++) {
    const mx = x0 + (bx + 0.5) * B * T, mz = z0 + (bz + 0.5) * B * T;
    if (baan.dichtst(mx, mz).afstand > 330) continue;
    const pos = [], col = [], uv = [], idx = [], nor = [];
    for (let i = 0; i <= B; i++) for (let k = 0; k <= B; k++) {
      const x = x0 + (bx * B + i) * T, z = z0 + (bz * B + k) * T;
      const { y } = landhoogte(x, z);
      const dx = landhoogte(x + 2, z).y - y, dz = landhoogte(x, z + 2).y - y;
      pos.push(x, y, z);
      const l = Math.hypot(dx, 2, dz);
      nor.push(-dx / l, 2 / l, -dz / l);
      uv.push(x / 6, z / 6);
      const f = 0.5 + 0.5 * Math.sin(x * 0.06 + Math.sin(z * 0.045) * 2);
      c.copy(diep).lerp(licht, f).lerp(geel, 0.35 * smooth(0.4, 1, Math.sin(x * 0.017 - z * 0.023)));
      c.lerp(zand, smooth(0.4, -1.4, y));
      col.push(c.r, c.g, c.b);
    }
    for (let i = 0; i < B; i++) for (let k = 0; k < B; k++) {
      const a = i * (B + 1) + k, b = a + B + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    g.add(m);
  }
  return g;
}

/* ------------------------------------------------------------ de weg */
function wegTexturen() {
  const r = dobbel(3);
  const spikkel = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${r() * a})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); } };
  const lijnen = (g, w, h) => {
    g.fillStyle = 'rgba(255,255,255,.92)';
    g.fillRect(w * 0.035, 0, w * 0.014, h); g.fillRect(w * 0.951, 0, w * 0.014, h);
    g.fillRect(w * 0.49, h * 0.1, w * 0.02, h * 0.45);
  };
  const spoor = (g, w, h) => { for (const x of [0.25, 0.75]) { const q = g.createLinearGradient((x - 0.14) * w, 0, (x + 0.14) * w, 0); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(0.5, 'rgba(0,0,0,.10)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect((x - 0.14) * w, 0, w * 0.28, h); } };
  const straat = doek(512, 512, (g, w, h) => { g.fillStyle = '#70727c'; g.fillRect(0, 0, w, h); spikkel(g, w, h, 5200, 0.09); spoor(g, w, h); lijnen(g, w, h); }, { aniso: 16 });
  const dijk = doek(512, 512, (g, w, h) => { g.fillStyle = '#b9674d'; g.fillRect(0, 0, w, h); spikkel(g, w, h, 5200, 0.1); spoor(g, w, h); lijnen(g, w, h); }, { aniso: 16 });
  const kassei = doek(512, 512, (g, w, h) => {
    g.fillStyle = '#6d6a66'; g.fillRect(0, 0, w, h);
    const n = 28, m = 20;
    for (let y = 0; y < m; y++) for (let x = -1; x < n; x++) {
      const v = 140 + r() * 46;
      g.fillStyle = `rgb(${v + 8},${v + 2},${v - 6})`;
      g.beginPath(); g.roundRect((x + (y % 2) / 2) * (w / n) + 1.5, y * (h / m) + 1.5, w / n - 2.5, h / m - 2.5, 4); g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(w * 0.03, 0, w * 0.02, h); g.fillRect(w * 0.95, 0, w * 0.02, h);
  }, { aniso: 16 });
  const stoep = doek(256, 256, (g, w, h) => {
    g.fillStyle = '#a9a49a'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = 200 + r() * 26; g.fillStyle = `rgb(${v},${v - 6},${v - 18})`; g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); }
  });
  const L = (map) => new THREE.MeshLambertMaterial({ map });
  return { straat: L(straat), dijk: L(dijk), kassei: L(kassei), stoep: L(stoep), berm: L(doek(256, 256, (g, w, h) => { g.fillStyle = '#6da23a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.fillStyle = ['#5b9433', '#84b545', '#4d842f', '#9cc540'][i % 4]; g.fillRect(Math.random() * w, Math.random() * h, 3, 9 + Math.random() * 12); } }, { aniso: 8 })) };
}
const soort = (s) => { const z = baan.zone(s); return z === 'dijk' || z === 'op' || z === 'af' ? 'dijk' : z === 'plein' || z === 'kerk' ? 'kassei' : 'straat'; };

// een lint langs de weg: profiel = [d, y] van links naar rechts
function lint(van, tot, profiel, uvFn, stap = 2) {
  const pos = [], uv = [], idx = [], k = profiel.length;
  let r = 0;
  for (let s = van; ; s = Math.min(tot, s + stap)) {
    for (const [d, y] of profiel) {
      const p = baan.plek(s, d);
      pos.push(p.x, p.y + y, p.z);
      uv.push(...uvFn(d, s, y));
    }
    if (r) for (let i = 0; i < k - 1; i++) { const a = (r - 1) * k + i, b = r * k + i; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    r++;
    if (s >= tot) break;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function maakWeg(b) {
  const mats = wegTexturen(), g = new THREE.Group();
  const einde = baan.n - 2;
  const voeg = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; g.add(m); };
  for (let van = -60; van < einde;) {
    let tot = van + 1;
    const s0 = soort(van);
    while (tot < einde && tot - van < 100 && soort(tot) === s0) tot++;
    voeg(lint(van, tot, [[-HALF, 0], [-HALF / 2, 0.03], [0, 0.05], [HALF / 2, 0.03], [HALF, 0]], (d, s) => [(d + HALF) / (2 * HALF), s / 11]), mats[s0]);
    const rand = s0 === 'dijk' ? mats.berm : mats.stoep, h = s0 === 'dijk' ? 0.02 : 0.14;
    voeg(lint(van, tot, [[-RAND - 1.4, -1.2], [-RAND - 0.3, h], [-HALF, h], [-HALF, -0.05]], (d, s, y) => [(d + y) / 3, s / 3]), rand);
    voeg(lint(van, tot, [[HALF, -0.05], [HALF, h], [RAND + 0.3, h], [RAND + 1.4, -1.2]], (d, s, y) => [(d + y) / 3, s / 3]), rand);
    van = tot;
  }
  // rood-witte boorden in de bochten
  for (let s = 20; s < baan.FINISH; s += 2) {
    if (Math.abs(baan.krom(s)) < 0.009) continue;
    for (const k of [-1, 1]) {
      const p = baan.plek(s + 1, k * (HALF + 0.25));
      b(s).vorm('vlak', kerbGeo(), (s / 2) % 2 ? '#f4f4f4' : '#e23b3b', M(p.x, p.y + 0.08, p.z, 0, p.h, 0));
    }
  }
  return g;
}
let kerb = null;
const kerbGeo = () => (kerb ||= new Bak().blok('x', '#fff', 0, -0.12, 0, 0.7, 0.24, 2.06).geo('x'));

/* ------------------------------------------------------------ gebouwen */
// Alles staat met de voorgevel naar +z, x langs de straat, y = 0 op de grond.
function raam(b, x, y, w, h, z, { lijst = '#ffffff', glas = '#4a78a8', kruis = 1, dorpel = true, dik = 0.12 } = {}) {
  b.blok('vlak', lijst, x, y - 0.08, z + 0.03, w + 0.2, h + 0.16, 0.1);
  b.blok('glas', glas, x, y, z + 0.07, w, h, 0.06);
  if (kruis) {
    b.blok('vlak', lijst, x, y, z + 0.1, 0.07, h, 0.06);
    b.blok('vlak', lijst, x, y + h * 0.62, z + 0.1, w, 0.07, 0.06);
  }
  if (dorpel) b.blok('vlak', '#d6d2c8', x, y - 0.2, z + 0.12, w + 0.35, dik, 0.3);
}
function boograam(b, x, y, w, h, z, { lijst = '#f0e0d0', glas = '#7aa8d8', spits = false } = {}) {
  b.binnen(M(x, y - 0.06, 0), () => b.plaat('vlak', lijst, boog(w + 0.26, h + 0.2, spits), z + 0.08, 0.1));
  b.binnen(M(x, y, 0), () => b.plaat('glas', glas, boog(w, h, spits), z + 0.13, 0.08));
  b.blok('vlak', lijst, x, y, z + 0.12, 0.06, h - 0.1, 0.06);
}
function deur(b, x, w, h, z, c = '#6b3f22', lijst = '#e8e4da') {
  b.blok('vlak', lijst, x, 0, z + 0.04, w + 0.3, h + 0.18, 0.1);
  b.blok('vlak', c, x, 0.05, z + 0.08, w, h, 0.1);
  b.blok('glas', '#7fa9cf', x, h * 0.6, z + 0.12, w * 0.55, h * 0.26, 0.06);
  b.bol('goud', '#ffd24a', x + w * 0.34, h * 0.45, z + 0.17, 0.06);
  b.blok('vlak', '#b8b2a6', x, 0, z + 0.4, w + 0.6, 0.16, 0.7);
}
function bloembak(b, x, y, z, w, r) {
  b.blok('vlak', '#8a5a34', x, y, z, w, 0.24, 0.3);
  for (let i = 0; i < w * 4; i++) b.bol('vlak', FEEST[(r() * 5) | 0], x - w / 2 + 0.12 + i * 0.25, y + 0.32 + r() * 0.08, z + (r() - 0.5) * 0.15, 0.13, 0.13, 0.13, 5);
}
function haag(b, x0, x1, z, h = 0.9, c = '#4c9440') {
  for (let x = x0; x <= x1; x += 0.85) b.bol('vlak', donker(c, 0.9 + 0.2 * Math.abs(Math.sin(x * 3.1))), x, h * 0.45, z, 0.62, h * 0.62, 0.55, 8);
}

const BAKSTEEN = ['#b5644a', '#9d5240', '#c98566', '#d9cdb6', '#e9e2d2', '#a8705a', '#c4a184', '#8b4a3b', '#f0ece2', '#f2c9a0', '#bcd8d2', '#f0b8a8'];
const DAK = ['#b5523a', '#5b5e6b', '#8a3f33', '#6b4a42', '#494d5a'];
const DEUR = ['#2f6f5e', '#8a2f2f', '#2c4f86', '#5a3a22', '#d08a2a', '#4a4a52'];

function rijhuis(b, r, w) {
  const muur = BAKSTEEN[(r() * BAKSTEEN.length) | 0], dak = DAK[(r() * DAK.length) | 0];
  const h = 5.6 + r() * 1.3, d = 8.5, z = 0;
  const lijst = r() < 0.75 ? '#fbfaf5' : '#3d4148';
  b.blok('steen', muur, 0, 0, z - d / 2, w - 0.04, h, d, { voet: true });
  b.blok('vlak', '#7b756d', 0, 0, z - d / 2 + 0.05, w, 0.5, d);
  const punt = r();
  if (punt < 0.24) { // puntgevel naar de straat
    b.binnen(M(0, 0, z - d / 2, 0, R, 0), () => b.zadeldak(0, h, 0, d, w - 0.1, 3.4, dak, muur));
    raam(b, 0, h + 0.7, 0.9, 1.2, z, { lijst });
  } else if (punt < 0.36) { // trapgevel
    b.zadeldak(0, h, z - d / 2, w - 0.1, d, 2.8, dak, muur);
    const t = [];
    for (let i = 0; i < 5; i++) { const q = (w / 2) * (1 - i / 5.5); t.push([q, h + i * 0.75], [q, h + (i + 1) * 0.75]); }
    b.plaat('steen', muur, [...t, ...t.slice().reverse().map(([x, y]) => [-x, y])], z, 0.4);
    raam(b, 0, h + 0.6, 0.9, 1.3, z, { lijst });
  } else {
    b.zadeldak(0, h, z - d / 2, w - 0.1, d, 2.6 + r() * 0.8, dak, muur);
    b.blok('vlak', '#f1eee6', 0, h - 0.22, z + 0.12, w, 0.24, 0.34);
    if (r() < 0.45) { // dakkapel
      b.blok('vlak', '#f4f1ea', 0, h + 0.5, z - 1.6, 1.9, 1.5, 1.8);
      raam(b, 0, h + 0.75, 1.3, 0.9, z - 0.7, { lijst, dorpel: false });
      b.blok('vlak', '#5b5e6b', 0, h + 2, z - 1.55, 2.2, 0.14, 2.1);
    }
  }
  b.blok('steen', donker(muur, 0.85), w * 0.36, h + 1.4, z - d * 0.62, 0.8, 2.6, 0.7);
  b.blok('vlak', '#b0563c', w * 0.36, h + 4, z - d * 0.62, 0.4, 0.45, 0.4);
  // gevel
  const kant = r() < 0.5 ? 1 : -1;
  if (r() < 0.5) b.blok('vlak', '#ece7db', 0, 3.05, z + 0.03, w - 0.06, 0.2, 0.12);
  deur(b, kant * (w / 2 - 1.1), 1.15, 2.35, z, DEUR[(r() * DEUR.length) | 0]);
  raam(b, -kant * 0.95, 0.9, w - 3.9, 1.65, z, { lijst });
  for (const x of [-w * 0.23, w * 0.23]) {
    raam(b, x, 3.6, 1.25, 1.55, z, { lijst });
    if (muur === '#e9e2d2' || muur === '#f0ece2') for (const q of [-1, 1]) b.blok('vlak', dak, x + q * 0.95, 3.55, z + 0.08, 0.5, 1.65, 0.08);
  }
  if (r() < 0.4) bloembak(b, -kant * 0.95, 0.62, z + 0.3, w - 4, r);
  huisDetails(b, r, w, h);
}

// het huisje van Mama en Papa: lichte baksteen met spitse gevel en driehoekig raam
function huisje(b, r) {
  const muur = '#dccfb6', dak = '#6f6a66', zw = '#2a2e36', z = 0;
  b.blok('steen', muur, 0, 0, -4.5, 11, 6.4, 9, { voet: true });
  b.zadeldak(0, 6.4, -4.5, 11, 9, 3, dak, muur);
  b.blok('glas', '#cfe3f0', -2.6, 7.6, -2.2, 1.6, 0.12, 1.3, { rx: 0.59 });
  // spitse gevel rechts
  b.binnen(M(3.4, 0, 0), () => {
    b.plaat('steen', muur, [[-2.3, 0], [2.3, 0], [2.3, 7.4], [0, 11], [-2.3, 7.4]], 0.5, 4.5);
    b.binnen(M(0, 7.4, -1.9, 0, R, 0), () => b.zadeldak(0, 0, 0, 5, 4.6, 3.6, dak, null, { over: 0.3 }));
    b.plaat('vlak', zw, [[-1.15, 7.7], [1.15, 7.7], [0, 9.6]], 0.58, 0.12);
    b.plaat('glas', '#3f6288', [[-0.85, 7.85], [0.85, 7.85], [0, 9.25]], 0.66, 0.1);
    raam(b, 0, 3.9, 1.5, 2, 0.5, { lijst: zw, glas: '#3f6288' });
    deur(b, 0.2, 1.4, 2.6, 0.5, '#5a7080', zw);
  });
  raam(b, -3.4, 3.9, 1.7, 2, z, { lijst: zw, glas: '#3f6288' });
  raam(b, -0.7, 3.9, 1.7, 2, z, { lijst: zw, glas: '#3f6288' });
  b.blok('vlak', zw, -2.1, 0.35, 0.04, 4.6, 2.9, 0.12);
  for (let i = 0; i < 4; i++) b.blok('glas', '#5a86ad', -3.68 + i * 1.06, 0.5, 0.1, 0.95, 2.6, 0.08);
  haag(b, -5.4, 0.6, 2.2, 0.8, '#5a9c44');
  // hartjes en ballonnen: hier vertrekt het feest
  for (let i = 0; i < 6; i++) {
    const x = -5 + i * 0.5, y = 3.1 + Math.sin(i * 2.1) * 0.4;
    b.staaf('vlak', '#ffffff', [-3.8, 0.9, 1.9], [x, y, 1.9], 0.012, 0.012, 4);
    b.bol('vlak', FEEST[i % 5], x, y + 0.36, 1.9, 0.34, 0.42, 0.34);
  }
}

// het rusthuis: crème gevel, leien dak met ronde middengevel en een zwarte poort
function rusthuis(b) {
  const m = '#efdfa6', wit = '#fbf8ee', lei = '#59626e';
  b.blok('steen', m, 0, 0, -6, 30, 8.4, 12, { voet: true });
  b.zadeldak(0, 8.4, -6, 30, 12, 4.6, lei, m);
  b.blok('steen', m, 0, 0, -0.4, 7, 8.6, 2.4, { voet: true });
  const top = new THREE.Shape();
  top.moveTo(-3.5, 0); top.lineTo(3.5, 0); top.lineTo(3.5, 1.6); top.quadraticCurveTo(2.6, 1.8, 2.3, 3); top.absarc(0, 3, 2.3, 0, Math.PI, false); top.quadraticCurveTo(-2.6, 1.8, -3.5, 1.6); top.closePath();
  b.binnen(M(0, 8.6, 0), () => b.plaat('steen', m, top, 0.85, 1.6));
  b.binnen(M(0, 0, 0), () => boograam(b, 0, 9.3, 1.7, 2.6, 0.85, { lijst: wit }));
  b.vorm('goud', new THREE.TorusGeometry(1.15, 0.12, 6, 16, Math.PI), '#d9b24a', M(0, 12.1, 0.9));
  b.staaf('vlak', '#3a3a3a', [0, 13.8, 0.2], [0, 16.4, 0.2], 0.07);
  for (const y of [3.95, 8.1]) b.blok('vlak', wit, 0, y, 0.02, 30.2, 0.28, 0.3);
  for (const x of [-13, -10.2, -7.4, -4.9, 4.9, 7.4, 10.2, 13]) for (const y of [1.1, 5]) raam(b, x, y, 1.5, 2.3, 0, { lijst: wit });
  for (const x of [-2.2, 2.2]) raam(b, x, 5, 1.2, 2.2, 0.8, { lijst: wit });
  raam(b, 0, 5, 1.6, 2.4, 0.8, { lijst: wit });
  b.plaat('vlak', wit, boog(2.8, 3.6), 0.95, 0.2);
  b.plaat('vlak', '#6d7f8f', boog(2.2, 3.2), 1.02, 0.2);
  for (const x of [-9, 9]) { b.blok('vlak', m, x, 9, -1.6, 1.8, 2.2, 2.4); raam(b, x, 9.3, 1.1, 1.4, -0.4, { lijst: wit, dorpel: false }); b.zadeldak(x, 11.2, -1.6, 1.8, 2.4, 0.9, lei, m); }
  // smeedijzeren hek met witte bollen
  for (let x = -17; x <= 17; x += 0.55) {
    if (Math.abs(x) < 2.6) continue;
    b.buis('vlak', '#1d1f24', x, 0, 5.4, 0.045, 0.045, 1.9, 5);
    b.vorm('goud', new THREE.ConeGeometry(0.09, 0.26, 5), '#d9b24a', M(x, 2, 5.4));
  }
  for (const k of [-1, 1]) {
    b.blok('vlak', '#1d1f24', k * 9.8, 0.4, 5.4, 14.4, 0.09, 0.09); b.blok('vlak', '#1d1f24', k * 9.8, 1.6, 5.4, 14.4, 0.09, 0.09);
    b.blok('steen', '#d8c68c', k * 2.5, 0, 5.4, 0.9, 2.6, 0.9); b.bol('vlak', '#ffffff', k * 2.5, 3.05, 5.4, 0.46);
    haag(b, Math.min(k * 4, k * 14), Math.max(k * 4, k * 14), 1.7, 1.1);
  }
}

// het gemeentehuis: rode baksteen met witte banden, trapgevel, blauwe ramen, roze bloemen
function gemeentehuis(b, r) {
  const m = '#c4553a', wit = '#f6f0e4', lei = '#4e5560', blauw = '#2f5f9c';
  b.blok('steen', m, 0, 0, -6, 28, 10, 12, { voet: true });
  b.zadeldak(3.5, 10, -6, 21, 12, 5, lei, m);
  for (const y of [0.9, 3.4, 6.6, 9.7]) b.blok('vlak', wit, 0, y, 0, 28.12, 0.26, 0.24);
  b.binnen(M(-9.5, 0, 0), () => {
    b.blok('steen', m, 0, 0, -4.4, 9, 10, 10, { voet: true });
    const t = [];
    for (let i = 0; i < 6; i++) { const q = 4.5 - i * 0.7; t.push([q, 10 + i * 1.05], [q, 10 + (i + 1) * 1.05]); }
    b.plaat('steen', m, [...t, ...t.slice().reverse().map(([x, y]) => [-x, y])], 0.6, 0.6);
    for (let i = 0; i < 6; i++) for (const k of [-1, 1]) b.blok('vlak', wit, k * (4.5 - i * 0.7 - 0.35), 10 + (i + 1) * 1.05, 0.3, 0.86, 0.18, 0.76);
    b.binnen(M(0, 10, -4, 0, R, 0), () => b.zadeldak(0, 0, 0, 9, 8.4, 5.4, lei, null));
    for (const y of [0.9, 3.4, 6.6, 9.7]) b.blok('vlak', wit, 0, y, 0.56, 9.1, 0.26, 0.2);
    raam(b, 0, 11.2, 1.7, 2.3, 0.6, { lijst: wit, glas: blauw });
    for (const x of [-2.6, 0, 2.6]) for (const y of [4.1, 7.2]) raam(b, x, y, 1.5, 2.1, 0.6, { lijst: wit, glas: blauw });
    b.plaat('vlak', wit, boog(3.6, 3.7), 0.72, 0.2); b.plaat('vlak', '#5a3418', boog(2.9, 3.3), 0.8, 0.2);
    b.blok('vlak', '#4a2a12', 0, 0, 0.84, 0.08, 3.2, 0.08);
    b.binnen(M(0, 4, 1.3), () => b.zadeldak(0, 0, 0, 4.4, 1.6, 0.6, '#3a6a5a', '#3a6a5a', { muurMat: 'vlak', over: 0.1 }));
  });
  for (const x of [-3, 0.4, 3.8, 7.2, 10.6]) for (const y of [1.3, 4.1, 7.2]) {
    raam(b, x, y, 1.6, 2, 0, { lijst: wit, glas: blauw });
    if (y > 2) bloembak(b, x, y - 0.42, 0.34, 1.9, () => (r() < 0.5 ? 0 : 0.1));
  }
  for (const x of [0.4, 7.2]) { b.blok('steen', m, x, 10, -1.2, 2.2, 2.6, 2.2); raam(b, x, 10.5, 1.2, 1.5, -0.1, { lijst: wit, glas: blauw, dorpel: false }); b.binnen(M(x, 12.6, -1.4, 0, R, 0), () => b.zadeldak(0, 0, 0, 2.6, 2.2, 1.3, lei, m)); }
  // vlaggen
  ['#1a1a1a', '#ffd21f', '#e23b3b'].forEach((c, i) => b.blok('dubbel', c, 13 + 0.62 * i + 0.4, 8.2, 2.6, 0.62, 1.5, 0.04));
  b.staaf('vlak', '#e8e8e8', [13, 0, 2.6], [13, 10, 2.6], 0.09);
  haag(b, -3, 11, 1.8, 0.7, '#6aa84a');
}

function kerk(b) {
  const m = '#b9694c', wit = '#eadfcb', lei = '#4e5560';
  b.binnen(M(-9, 0, 0), () => {
    b.blok('steen', m, 0, 0, -3.5, 7, 19, 7, { voet: true });
    for (const k of [-1, 1]) b.blok('steen', donker(m, 0.9), k * 3.4, 0, 0, 1.1, 14, 1.1, { voet: true });
    for (const y of [6.5, 12.5, 18.6]) b.blok('vlak', wit, 0, y, -3.5, 7.3, 0.35, 7.3);
    b.piramide('pan', lei, 0, 19, -3.5, 8, 8, 13);
    b.staaf('goud', '#ffd24a', [0, 31.5, -3.5], [0, 35, -3.5], 0.13); b.staaf('goud', '#ffd24a', [-0.9, 33.8, -3.5], [0.9, 33.8, -3.5], 0.13);
    b.vorm('vlak', new THREE.CylinderGeometry(1.7, 1.7, 0.2, 24).rotateX(R), '#8a4a32', M(0, 15.7, 0.05));
    b.vorm('vlak', new THREE.CylinderGeometry(1.45, 1.45, 0.2, 24).rotateX(R), '#ffffff', M(0, 15.7, 0.12));
    b.staaf('vlak', '#222222', [0, 15.7, 0.26], [0, 16.8, 0.26], 0.07); b.staaf('vlak', '#222222', [0, 15.7, 0.26], [0.75, 15.4, 0.26], 0.07);
    for (const x of [-1.2, 1.2]) boograam(b, x, 8.2, 1.2, 3.4, 0, { lijst: wit, spits: true, glas: '#3a5f8a' });
    b.plaat('vlak', wit, boog(3.4, 4.6, true), 0.14, 0.2); b.plaat('vlak', '#5a3418', boog(2.7, 4.1, true), 0.22, 0.2);
  });
  b.blok('steen', '#c47a5a', 4, 0, -6, 19, 9, 11, { voet: true });
  b.zadeldak(4, 9, -6, 19, 11, 6, lei, '#c47a5a');
  [-3, 0.5, 4, 7.5, 11].forEach((x, i) => {
    boograam(b, x, 2, 1.7, 5, -0.5, { lijst: wit, spits: true, glas: ['#e2607a', '#5aa9e6', '#f2c14e', '#6cc06a', '#a77be0'][i] });
    b.blok('steen', donker(m, 0.95), x + 1.75, 0, 0, 0.6, 7, 1, { voet: true });
  });
}

// de school met de kapel op de speelplaats
function school(b) {
  const m = '#b5553a', wit = '#f3e6d6';
  b.binnen(M(7, 0, 0), () => {
    b.blok('steen', m, 0, 0, -6, 32, 9.4, 11, { voet: true });
    b.zadeldak(0, 9.4, -6, 32, 11, 4, '#6a332a', m);
    b.blok('vlak', wit, 0, 4.7, -0.5, 32.1, 0.3, 0.3); b.blok('vlak', wit, 0, 9.1, -0.5, 32.1, 0.3, 0.3);
    for (let i = 0; i < 10; i++) for (const y of [1.1, 5.5]) boograam(b, -14 + i * 3.1, y, 1.7, 2.9, -0.5, { lijst: wit, glas: '#9cc4e6' });
    // tekeningen aan de ramen
    for (let i = 0; i < 10; i++) b.bol('vlak', FEEST[i % 5], -14 + i * 3.1 + 0.4, 2, -0.3, 0.3, 0.3, 0.05, 8);
  });
  b.binnen(M(-17, 0, 1), () => {
    b.blok('steen', '#c0583a', 0, 0, -5, 10, 8.4, 10, { voet: true });
    b.binnen(M(0, 8.4, -5, 0, R, 0), () => b.zadeldak(0, 0, 0, 10, 10, 6.6, '#4e5560', '#c0583a'));
    b.staaf('goud', '#ffd24a', [0, 15, -0.3], [0, 17.2, -0.3], 0.1); b.staaf('goud', '#ffd24a', [-0.6, 16.4, -0.3], [0.6, 16.4, -0.3], 0.1);
    for (const [x, h] of [[-2, 3.4], [0, 4.6], [2, 3.4]]) boograam(b, x, 6, 1.3, h, 0, { spits: true, lijst: wit });
    b.plaat('vlak', wit, boog(3.6, 4.4, true), 0.12, 0.2); b.plaat('vlak', '#7a3a1a', boog(2.9, 3.9, true), 0.2, 0.2);
  });
  // hek, klimrek en glijbaan
  for (let x = -24; x <= 24; x += 0.7) if (Math.abs(x + 9) > 2) b.buis('vlak', FEEST[Math.abs(Math.round(x / 0.7)) % 5], x, 0, 6.2, 0.07, 0.07, 1.25, 5);
  for (const [a, c] of [[-24, -11], [-7, 24]]) b.staaf('vlak', '#ffffff', [a, 1, 6.2], [c, 1, 6.2], 0.05);
  b.staaf('vlak', '#ffd23f', [2, 0, 3.6], [2, 2.8, 3.6], 0.09); b.staaf('vlak', '#ffd23f', [3.2, 0, 3.6], [3.2, 2.8, 3.6], 0.09);
  b.blok('vlak', '#e8323c', 4.5, 1.25, 3.6, 3.6, 0.12, 1.1, { rz: -0.75 });
  b.blok('vlak', '#3fa2ff', 2.6, 2.7, 3.6, 1.4, 0.12, 1.2);
  b.zadeldak(2.6, 4.1, 3.6, 1.5, 1.5, 0.7, '#4cc35b', null, { mat: 'vlak', over: 0.15 });
  for (const q of [2, 3.2]) b.staaf('vlak', '#ffd23f', [q, 2.8, 3.6], [q, 4.2, 3.6], 0.06);
}

function pyloon(b) {
  const c = '#8d95a0', h = 26;
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.staaf('vlak', c, [x * 2.6, 0, z * 2.6], [x * 0.4, h, z * 0.4], 0.14, 0.1, 5);
  for (let i = 0; i < 6; i++) {
    const y = i * 4, q = 2.6 - (y / h) * 2.2, q2 = 2.6 - ((y + 4) / h) * 2.2;
    for (const s of [-1, 1]) { b.staaf('vlak', c, [-q, y, s * q], [q2, y + 4, s * q2], 0.07, 0.07, 4); b.staaf('vlak', c, [s * q, y, -q], [s * q2, y + 4, q2], 0.07, 0.07, 4); }
  }
  for (const [y, w] of [[18, 7], [22, 5.4]]) b.staaf('vlak', c, [-w, y, 0], [w, y, 0], 0.13, 0.13, 5);
}

/* ------------------------------------------------------------ groen */
const bladToets = (a, b2) => { const x = kleur(a), y = kleur(b2), c = new THREE.Color(); return (px, py) => c.copy(x).lerp(y, clamp((py + 1) / 2, 0, 1)); };
function boomGeo(type) {
  const b = new Bak();
  const kruin = (x, y, z, q, n, a, c, plat) => bladeren(b, 'x', x, y, z, q, n, a, c, plat);
  const stam = (fn) => hout(b, 'x', fn);
  if (type === 'linde') {
    stam(() => { b.staaf('x', '#85603f', [0, -0.5, 0], [0.1, 3.4, 0], 0.36, 0.22, 7); b.staaf('x', '#85603f', [0, 2.2, 0], [1.2, 3.8, 0.3], 0.14, 0.09, 5); for (let i = 0; i < 4; i++) b.staaf('x', '#74523a', [0, 0.6, 0], [Math.cos(i * 1.6) * 0.75, -0.2, Math.sin(i * 1.6) * 0.75], 0.17, 0.08, 5); });
    kruin(0, 5.2, 0, 2.3, 30); kruin(1.5, 4.3, 0.6, 1.5, 18); kruin(-1.5, 4.5, -0.3, 1.6, 18); kruin(0.2, 4.3, -1.5, 1.4, 14);
  } else if (type === 'verlinde') { // eenvoudige versies voor in de verte
    stam(() => b.staaf('x', '#7a5a3e', [0, -0.5, 0], [0, 3, 0], 0.3, 0.2, 4));
    kruin(0, 5, 0, 2.7, 15); kruin(1.4, 3.9, 0.4, 1.6, 8);
  } else if (type === 'plataan') { // kruin hangt over de weg (+z)
    stam(() => {
      b.staaf('x', '#b3a58c', [0, -0.5, 0], [0.1, 5.2, 0.4], 0.46, 0.32);
      for (const [y, a] of [[1.4, 0.4], [2.6, 2.2], [3.6, 4], [2, 5.2]]) b.bol('x', '#e2d8bd', Math.cos(a) * 0.26, y, Math.sin(a) * 0.26 + y * 0.07, 0.2, 0.4, 0.2, 6);
      for (const [x, y, z] of [[-1.6, 8, 0.6], [1.7, 8.2, 1.6], [0, 9, 4.4]]) b.staaf('x', '#a89a82', [0.1, 5, 0.4], [x, y, z], 0.26, 0.13, 6);
    });
    kruin(0, 9, 0.4, 2.7, 24); kruin(-2.2, 8.6, 1.6, 2, 18); kruin(2.3, 8.8, 1.8, 2.1, 18); kruin(0, 9.7, 4.2, 2.5, 24); kruin(-1.4, 10, 6.4, 1.9, 16); kruin(1.6, 9.9, 6.6, 2, 16);
  } else if (type === 'populier' || type === 'verpopulier') {
    const ver = type === 'verpopulier';
    stam(() => b.staaf('x', '#8a7a62', [0, -0.5, 0], [0, 3, 0], 0.26, 0.16, 5));
    kruin(0, 7, 0, 1.75, ver ? 18 : 44, '#24683a', '#a9cc4c', 2.7);
  } else if (type === 'wilg') { // knotwilg
    stam(() => {
      b.staaf('x', '#8b7355', [0, -0.5, 0], [0.1, 2.3, 0], 0.55, 0.44); b.bol('x', '#7a6348', 0.1, 2.4, 0, 0.66, 0.48, 0.66, 8);
      for (let i = 0; i < 7; i++) b.staaf('x', '#a08a58', [0.1, 2.5, 0], [Math.cos(i * 0.9) * 1.1, 4.1, Math.sin(i * 0.9) * 1.1], 0.09, 0.05, 4);
    });
    kruin(0, 4.6, 0, 1.9, 26, '#4f8a3c', '#cfe070', 0.8);
    for (let i = 0; i < 5; i++) kruin(Math.cos(i * 1.26) * 1.5, 3.9, Math.sin(i * 1.26) * 1.5, 0.95, 9, '#4f8a3c', '#cfe070', 1.2);
  } else if (type === 'struik') {
    kruin(0, 0.45, 0, 0.95, 16); kruin(0.75, 0.3, 0.2, 0.6, 8);
    stam(() => { for (let i = 0; i < 8; i++) b.bol('x', i % 2 ? '#ffffff' : '#ff8fc0', Math.sin(i * 2.4) * 0.8, 0.75 + Math.cos(i * 1.7) * 0.35, 0.5 + Math.cos(i * 2.4) * 0.3, 0.1, 0.1, 0.1, 4); });
  }
  return b.geo('x');
}
function grasGeo(hoog, breed, a, c, n = 5) {
  const pos = [], nor = [], col = [], uv = [], k = kleur(a), q = kleur(c);
  for (let i = 0; i < n; i++) {
    const w = i * 2.4, x = Math.cos(w) * breed, z = Math.sin(w) * breed, dx = Math.cos(w + 1.6) * 0.06, dz = Math.sin(w + 1.6) * 0.06, h = hoog * (0.7 + 0.3 * Math.sin(i * 5));
    pos.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x * 2, h, z * 2);
    for (let j = 0; j < 3; j++) { nor.push(0, 1, 0); uv.push(0, 0); }
    col.push(k.r, k.g, k.b, k.r, k.g, k.b, q.r, q.g, q.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
function bladMateriaal(tijd, buig, o = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = tijd;
    s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 wpl = vec3(instanceMatrix[3]);
      float w = max(0., position.y) * ${buig.toFixed(3)};
      transformed.x += sin(uT * 1.6 + wpl.x * .2 + position.y * .5) * w;
      transformed.z += cos(uT * 1.3 + wpl.z * .2 + position.x) * w * .7;`);
  };
  m.customProgramCacheKey = () => 'blad' + buig;
  return m;
}

/* ------------------------------------------------------------ lucht en water */
const LUCHT = { boven: '#4fb0cf', midden: '#a5dcdf', onder: '#eef6e4' };
function maakLucht() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: kleur(LUCHT.boven) }, b: { value: kleur(LUCHT.midden) }, c: { value: kleur(LUCHT.onder) }, zon: { value: ZON.clone().normalize() } },
    vertexShader: 'varying vec3 r; void main(){ r = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 r; uniform vec3 a, b, c, zon;
      void main(){ vec3 n = normalize(r); float h = max(n.y, 0.);
        vec3 k = mix(c, b, smoothstep(0., .22, h)); k = mix(k, a, smoothstep(.15, .8, h));
        float z = max(dot(n, zon), 0.);
        k += vec3(1., .85, .55) * (pow(z, 900.) * 6. + pow(z, 40.) * .35 + pow(z, 6.) * .12);
        gl_FragColor = vec4(k, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const g = new THREE.Mesh(new THREE.SphereGeometry(480, 24, 16), m);
  g.frustumCulled = false; g.renderOrder = -10;
  return g;
}
export const ZON = V(-70, 95, -40);

function maakWater(tijd, mist) {
  const m = new THREE.ShaderMaterial({
    uniforms: { uT: tijd, mk: { value: mist.color }, mn: { value: mist.near }, mf: { value: mist.far }, zon: { value: ZON.clone().normalize() } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec3 w; uniform float uT, mn, mf; uniform vec3 mk, zon;
      float golf(vec2 p){ return sin(p.x*.35+uT*1.1)*.5 + sin(p.y*.5-uT*.9+p.x*.15)*.35 + sin((p.x+p.y)*1.1+uT*1.8)*.18; }
      void main(){
        vec2 p = w.xz; float e = .25;
        float h = golf(p);
        vec3 n = normalize(vec3(h - golf(p + vec2(e,0.)), .9, h - golf(p + vec2(0.,e))));
        vec3 v = normalize(cameraPosition - w);
        float fr = pow(1. - max(dot(n, v), 0.), 3.);
        vec3 k = mix(vec3(.01,.30,.42), vec3(.03,.58,.62), h*.5+.5);
        k = mix(k, vec3(.45,.86,.95), clamp(fr, 0., .75));
        float g = pow(max(dot(reflect(-zon, n), v), 0.), 90.);
        k += vec3(1.,.95,.8) * g * 1.6;
        k += vec3(.8) * smoothstep(.86, .98, sin(p.x*.9 + sin(p.y*.6+uT)*1.6) * sin(p.y*.8 - uT*.6 + sin(p.x*.5)*1.3)) * .35;
        float d = length(cameraPosition - w);
        k = mix(k, mk, smoothstep(mn, mf, d));
        gl_FragColor = vec4(k, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const a = baan.plek((dijkVan + dijkTot) / 2, 130);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(620, 620).rotateX(-R), m);
  mesh.position.set(a.x, -1.3, a.z);
  return mesh;
}

/* ------------------------------------------------------------ alles samen */
export function maakWereld(scene) {
  const r = dobbel(2024);
  const tijd = { value: 0 };
  const mats = maakMaterialen();
  const mist = new THREE.Fog('#d3ebe6', 70, 400);
  scene.fog = mist;

  // stukken van 90 meter, zodat enkel wat in beeld is getekend wordt
  const bakken = new Map();
  const bij = (s) => { const k = Math.floor(clamp(s, 0, baan.n - 1) / 90); if (!bakken.has(k)) bakken.set(k, new Bak()); return bakken.get(k); };
  const groen = new Map();
  const plant = (type, m, tint, s) => { const k = type + '|' + Math.floor(clamp(s, 0, baan.n - 1) / 90); if (!groen.has(k)) groen.set(k, []); groen.get(k).push([m, tint]); };
  // zet iets naast de weg, met de voorkant naar de weg
  const zet = (s, kant, afstand, fn, zak = 0) => {
    const p = baan.plek(s, kant * afstand), y = landhoogte(p.x, p.z).y;
    const m = M(p.x, Math.max(y, p.y - 0.3) - zak, p.z, 0, p.h + kant * R, 0);
    bij(s).binnen(m, () => fn(bij(s)));
  };

  const lucht = maakLucht();
  lucht.add(verreHeuvels());
  scene.add(lucht);
  const loof = loofTextuur();
  mats.loof = loofMateriaal(loof, tijd);
  const gras = doek(256, 256, (g, w, h) => { g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { const v = 200 + r() * 55; g.fillStyle = `rgba(${v},${v},${v},.7)`; g.fillRect(r() * w, r() * h, 2, 3 + r() * 5); } });
  scene.add(maakLand(new THREE.MeshLambertMaterial({ vertexColors: true, map: gras })));
  scene.add(maakWeg(bij));
  scene.add(maakWater(tijd, mist));

  /* de bekende plekken: [s, kant, afstand, breedte, bouwer] */
  const plein = baan.eerste('plein');
  const plekken = [
    [58, -1, 13.5, 13, (b) => huisje(b, r)],
    [baan.eerste('rust') + 58, -1, 19, 38, rusthuis],
    [plein + 105, 1, 17, 32, (b) => gemeentehuis(b, r)],
    [baan.eerste('kerk') + 62, -1, 17, 32, kerk],
    [baan.eerste('school') + 62, -1, 19, 52, school],
  ];
  for (const [s, k, a, , f] of plekken) zet(s, k, a, f);
  const vrij = (s, kant, w) => !plekken.some(([ps, pk, , pw]) => pk === kant && Math.abs(ps - s) < pw / 2 + w / 2 + 3);

  /* rijhuizen langs de straten */
  const huisZones = new Set(['start', 'dorp', 'rust', 'plein', 'kerk', 'school', 'na', 'bomen']);
  for (const kant of [-1, 1]) {
    let s = -30;
    while (s < baan.n + 40) {
      const w = 6.2 + r() * 1.8, z = baan.zone(s), af = z === 'bomen' ? 17 : 11.2;
      const ds = w / Math.max(0.45, 1 - baan.krom(s) * kant * af);
      const open = z === 'bomen' ? r() < 0.35 : r() < 0.06;
      const m = s + ds / 2;
      if (huisZones.has(z) && huisZones.has(baan.zone(s + ds)) && !open && vrij(m, kant, w)) {
        const p = baan.plek(m, kant * (af + 5));
        const q = baan.dichtst(p.x, p.z);
        if (q.afstand > af + 1) zet(m, kant, af, (b) => rijhuis(b, r, w));
      } else if (huisZones.has(z) && vrij(m, kant, w) && r() < 0.7) {
        const p = baan.plek(m, kant * (af + 4 + r() * 3));
        plant('linde', M(p.x, landhoogte(p.x, p.z).y, p.z, 0, r() * 6, 0, 0.9 + r() * 0.4), 0.9 + r() * 0.2, m);
      }
      s += ds;
    }
  }

  // een rijtje huizen dwars over het begin en het einde van de straat
  for (const [s, dr] of [[-58, 0], [baan.n + 4, Math.PI]]) for (let i = -2; i <= 2; i++) {
    const p = baan.plek(s, i * 7.4);
    bij(s).binnen(M(p.x, p.y - 0.1, p.z, 0, p.h + dr, 0), () => rijhuis(bij(s), r, 7.4));
  }

  const extra = vulWereld({ tijd, scene, mats, bij, zet, land: (x, z) => landhoogte(x, z).y, plant });

  /* bomen */
  const b0 = baan.eerste('bomen') + 6, b1 = baan.laatste('bomen') - 4;
  for (let s = b0; s < b1; s += 11) for (const k of [-1, 1]) {
    const p = baan.plek(s, k * 9.3);
    plant('plataan', M(p.x, p.y, p.z, 0, p.h + k * R, 0, 0.95 + r() * 0.15), 0.9 + r() * 0.2, s);
  }
  for (let s = dijkVan + 5; s < dijkTot; s += 24) {
    const p = baan.plek(s, -14 - r() * 3);
    if (extra.bezet(p.x, p.z, 8)) continue;
    plant('wilg', M(p.x, landhoogte(p.x, p.z).y, p.z, 0, r() * 6, 0, 0.9 + r() * 0.4), 0.9 + r() * 0.2, s);
  }
  for (let i = 0; i < 620; i++) {
    const s = r() * baan.n, k = r() < 0.5 ? -1 : 1, a = 26 + r() * r() * 170;
    const p = baan.plek(s, k * a), l = landhoogte(p.x, p.z);
    if (l.q.afstand < 25 || l.y < -0.6 || extra.bezet(p.x, p.z)) continue;
    const ver = l.q.afstand > 48 ? 'ver' : '';
    plant(ver + (r() < 0.3 ? 'populier' : 'linde'), M(p.x, l.y, p.z, 0, r() * 6, 0, 0.9 + r() * 0.9), 0.82 + r() * 0.3, s);
  }
  for (let i = 0; i < 520; i++) {
    const s = r() * baan.n, k = r() < 0.5 ? -1 : 1, z = baan.zone(s);
    const p = baan.plek(s, k * (['dijk', 'op', 'af', 'bomen'].includes(z) ? 10 + r() * 8 : 22 + r() * 20)), l = landhoogte(p.x, p.z);
    if (l.q.afstand < 9.6 || l.y < -0.7 || extra.bezet(p.x, p.z, 0)) continue;
    plant('struik', M(p.x, l.y, p.z, 0, r() * 6, 0, 0.7 + r() * 0.6), 0.9 + r() * 0.25, s);
  }
  for (let i = 0; i < 13500; i++) {
    const s = r() * baan.n, k = r() < 0.5 ? -1 : 1, z = baan.zone(s);
    if (!['dijk', 'op', 'af', 'bomen'].includes(z) && r() < 0.7) continue;
    const p = baan.plek(s, k * (8.9 + r() * r() * 20)), l = landhoogte(p.x, p.z);
    if (l.q.afstand < 8.7) continue;
    if (l.y < -0.7) { if (l.y > -2.6) plant('riet', M(p.x, l.y, p.z, 0, r() * 6, 0, 1 + r() * 0.5), 1, s); continue; }
    plant(r() < 0.9 ? 'gras' : 'bloem', M(p.x, l.y - 0.02, p.z, 0, r() * 6, 0, 0.8 + r() * 0.8), r(), s);
  }
  const zwaai = loofMateriaal(loof, tijd, 0.012), sprietMat = bladMateriaal(tijd, 0.09, { side: THREE.DoubleSide });
  const soorten = {
    linde: [boomGeo('linde'), zwaai], plataan: [boomGeo('plataan'), zwaai], populier: [boomGeo('populier'), zwaai], wilg: [boomGeo('wilg'), zwaai], struik: [boomGeo('struik'), zwaai], verlinde: [boomGeo('verlinde'), zwaai], verpopulier: [boomGeo('verpopulier'), zwaai],
    gras: [grasGeo(0.62, 0.16, '#3f8a3a', '#c2d955', 8), sprietMat], riet: [grasGeo(2.6, 0.25, '#8a9a4a', '#dcc57a', 8), sprietMat], bloem: [bloemGeo(), sprietMat], bloemgeel: [bloemGeo('#ffd93b'), sprietMat], bloemwit: [bloemGeo(), sprietMat], bloemroze: [bloemGeo('#ff8fc4'), sprietMat],
  };
  const c = new THREE.Color();
  for (const [k, lijst] of groen) {
    const type = k.split('|')[0], [geo, mat] = soorten[type];
    const im = new THREE.InstancedMesh(geo, mat, lijst.length);
    lijst.forEach(([m, t], i) => {
      im.setMatrixAt(i, m);
      if (type === 'bloem') c.set(['#ffffff', '#ffb3d1', '#ffe680', '#c9b3ff', '#ff9a8a'][(t * 5) | 0]);
      else if (type.startsWith('bloem')) c.set('#ffffff');
      else c.setRGB(type === 'gras' ? 0.85 + t * 0.25 : t, type === 'gras' ? 1 : 0.95 + (t - 0.9) * 0.4, type === 'gras' ? 0.9 : t * 0.9);
      im.setColorAt(i, c);
    });
    im.castShadow = !/^(gras|riet|bloem|ver)/.test(type);
    im.receiveShadow = true;
    scene.add(im);
  }

  /* lantaarns, vlaggetjes en verkeersborden in de straten */
  for (let s = 12; s < baan.n - 30; s += 26) {
    const z = baan.zone(s);
    if (z === 'bomen' || z === 'dijk' || z === 'op' || z === 'af') continue;
    const k = (s / 26) % 2 < 1 ? 1 : -1;
    zet(s, k, 8.7, (b) => {
      b.staaf('vlak', '#33403c', [0, 0, 0], [0, 4.6, 0], 0.1, 0.07); b.buis('vlak', '#33403c', 0, 0, 0, 0.2, 0.14, 0.7);
      b.blok('goud', '#fff0b0', 0, 4.6, 0, 0.42, 0.6, 0.42); b.piramide('vlak', '#33403c', 0, 5.2, 0, 0.7, 0.7, 0.4);
      b.bol('vlak', '#4c9440', 0, 3.2, 0, 0.5, 0.32, 0.5, 8);
      for (let i = 0; i < 8; i++) b.bol('vlak', FEEST[i % 5], Math.cos(i * 0.8) * 0.45, 3.26 + (i % 2) * 0.14, Math.sin(i * 0.8) * 0.45, 0.13, 0.13, 0.13, 5);
    });
  }
  const slinger = (s, h = 5.6) => {
    const a = baan.plek(s, -10.6), e = baan.plek(s, 10.6), b = bij(s);
    let vorig = null;
    for (let i = 0; i <= 18; i++) {
      const t = i / 18, y = h + a.y - Math.sin(t * Math.PI) * 1.1, x = lerp(a.x, e.x, t), z = lerp(a.z, e.z, t);
      if (vorig) b.staaf('vlak', '#ffffff', vorig, [x, y, z], 0.03, 0.03, 4);
      if (i > 0 && i < 18) b.vorm('dubbel', vlagGeo(), FEEST[i % 5], M(x, y, z, 0, a.h, 0));
      vorig = [x, y, z];
    }
  };
  for (const s of [34, 46, 58, 70, 82, 175, plein + 80, plein + 92, plein + 104, plein + 116, ...[20, 34, 48, 62, 76].map((q) => baan.eerste('school') + q)]) slinger(s);

  /* boog bij start en aankomst */
  const boogBallon = (s, tekst) => {
    const p = baan.plek(s), b = bij(s);
    b.binnen(M(p.x, p.y, p.z, 0, p.h, 0), () => {
      for (let i = 0; i <= 34; i++) {
        const a = (i / 34) * Math.PI, x = Math.cos(a) * 7.6, y = Math.pow(Math.sin(a), 0.7) * 7.2;
        b.bol('vlak', FEEST[i % 5], x, y + 0.3, (i % 2) * 0.5 - 0.25, 0.68 + (i % 3) * 0.07, undefined, undefined, 12);
      }
      const doekje = tekst;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 1.7), new THREE.MeshLambertMaterial({ map: doekje, side: THREE.DoubleSide }));
      const w = M(p.x, p.y, p.z, 0, p.h, 0).multiply(M(0, 5.3, -0.1, 0, Math.PI, 0));
      m.applyMatrix4(w); m.castShadow = true; scene.add(m);
    });
  };
  const ruit = (rand, ster) => doek(1024, 184, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    const q = h / 4;
    for (let y = 0; y < 4; y++) for (let x = 0; x < w / q; x++) if ((x + y) % 2) { g.fillStyle = '#23252e'; g.fillRect(x * q, y * q, q, q); }
    g.fillStyle = rand; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14);
    g.fillStyle = rand; g.beginPath(); g.roundRect(w / 2 - 130, 0, 260, h, 30); g.fill();
    g.translate(w / 2, h / 2 + 4); g.fillStyle = '#ffe14d'; g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -R + (i * Math.PI) / 5, q2 = i % 2 ? 30 : 70; g.lineTo(Math.cos(a) * q2, Math.sin(a) * q2); }
    g.fill();
  });
  boogBallon(baan.START + 9, ruit('#21b35a'));
  boogBallon(baan.FINISH, ruit('#e8323c'));
  const streep = new THREE.Mesh(lint(baan.FINISH - 1.5, baan.FINISH + 1.5, [[-HALF, 0.07], [0, 0.1], [HALF, 0.07]], (d, s) => [d / 2, (s - baan.FINISH) / 2], 1), new THREE.MeshLambertMaterial({ map: doek(64, 64, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#222'; g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32); }) }));
  streep.receiveShadow = true;
  scene.add(streep);

  /* turbostroken en schansen */
  const pijlTex = doek(128, 256, (g, w, h) => {
    g.fillStyle = '#ff8a1f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2; i++) { const y = i * 128; g.fillStyle = i ? '#ffe14d' : '#fff6c2'; g.beginPath(); g.moveTo(8, y + 96); g.lineTo(64, y + 40); g.lineTo(120, y + 96); g.lineTo(120, y + 60); g.lineTo(64, y + 4); g.lineTo(8, y + 60); g.fill(); }
  });
  const pijlMat = new THREE.MeshBasicMaterial({ map: pijlTex });
  for (const p of PIJLEN) scene.add(new THREE.Mesh(lint(p.s, p.s + p.len, [[p.d - p.w, 0.1], [p.d + p.w, 0.1]], (d, s) => [(d - p.d + p.w) / (2 * p.w), (s - p.s) / p.len], 1), pijlMat));
  for (const q of SCHANSEN) {
    const p = baan.plek(q.s), b = bij(q.s), L = Math.hypot(q.len, q.h);
    b.binnen(M(p.x, p.y, p.z, 0, p.h, 0), () => {
      for (let i = 0; i < 7; i++) b.blok('vlak', i % 2 ? '#ffffff' : '#ff4f9a', -q.d, ((i + 0.5) / 7) * q.h - 0.02, ((i + 0.5) / 7) * q.len, q.w * 2, 0.12, L / 7 + 0.02, { rx: -Math.atan2(q.h, q.len) });
      for (const k of [-1, 1]) b.binnen(M(-q.d + k * (q.w - 0.08), 0, 0, 0, -R, 0), () => b.plaat('vlak', '#8a5cff', [[0, 0], [q.len, 0], [q.len, q.h]], 0.08, 0.16));
      b.blok('vlak', '#8a5cff', -q.d, 0, q.len - 0.06, q.w * 2, q.h - 0.03, 0.1);
    });
  }

  /* de rivier: elektriciteitsmasten, bootjes, eendjes en schapen op de dijk */
  for (const [s, a] of [[dijkVan + 60, 175], [dijkVan + 175, 178], [dijkVan + 290, 175]]) zet(s, 1, a, pyloon);
  const eendG = eendGeo();
  for (const im of [new THREE.InstancedMesh(eendG, mats.vlak, 18)]) {
    im.name = 'drijf'; scene.add(im);
    im.frustumCulled = false;
  }
  const drijvers = Array.from({ length: 18 }, (_, i) => { const p = baan.plek(dijkVan + 30 + i * 16, 34 + r() * 40); return { x: p.x, z: p.z, h: r() * 6, f: r() * 6 }; });
  const boten = Array.from({ length: 5 }, (_, i) => {
    const b = new Bak(), kl = FEEST[i];
    const romp = new THREE.Shape(); romp.moveTo(-3, 0.9); romp.lineTo(3.6, 1.2); romp.quadraticCurveTo(2.6, -0.4, 1.6, -0.5); romp.lineTo(-2.4, -0.5); romp.closePath();
    b.plaat('vlak', '#ffffff', romp, 0.85, 1.7); b.blok('vlak', kl, 0, 0.72, 0, 5.6, 0.2, 1.8); b.blok('vlak', '#c98f52', 0, 0.9, 0, 5, 0.08, 1.5);
    b.staaf('vlak', '#8a6a42', [0.3, 0.8, 0], [0.3, 8, 0], 0.09);
    b.plaat('dubbel', kl, [[0.5, 1.6], [3.4, 1.7], [0.5, 7.6]], 0, 0.04); b.plaat('dubbel', '#ffffff', [[0.1, 1.6], [-2.8, 1.6], [0.1, 7]], 0, 0.04);
    const g = b.bouw(mats); g.scale.setScalar(1.3); scene.add(g);
    return { g, s: dijkVan + 20 + i * 62, d: 48 + (i % 3) * 26, v: i % 2 ? 1.6 : -1.3 };
  });
  for (let i = 0; i < 26; i++) {
    const s = dijkVan + 10 + r() * (dijkTot - dijkVan), p = baan.plek(s, -24 - r() * 30), y = landhoogte(p.x, p.z).y;
    extra.schaap(s, M(p.x, y, p.z, 0, r() * 6, 0, 1.1));
  }

  /* luchtballonnen en wolken */
  const ballonnen = [[120, -120, 48], [beginS() + 120, 130, 62], [baan.eerste('school') + 20, 110, 56], [plein + 20, -140, 70]].map(([s, d, y], i) => {
    const b = new Bak(), p = baan.plek(s, d);
    for (let k = 0; k < 12; k++) b.vorm('vlak', new THREE.SphereGeometry(8, 3, 14, (k / 12) * Math.PI * 2, Math.PI / 6), FEEST[(k % 2 ? i : i + 2) % 5], M(0, 12, 0, 0, 0, 0, 1, 1.12, 1));
    b.buis('vlak', '#c98f52', 0, 0, 0, 1, 1.2, 1.7); for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) b.staaf('vlak', '#7a5a3a', [x, 1.6, z], [x * 3.4, 5, z * 3.4], 0.05, 0.05, 4);
    const g = b.bouw(mats, { schaduw: false }); g.position.set(p.x, y, p.z); scene.add(g);
    return { g, y, f: i * 2 };
  });
  const wolkG = (() => { const b = new Bak(); const k = bladToets('#cfe2f5', '#ffffff'); for (const [x, y, z, q] of [[0, 0, 0, 9], [9, -1.5, 2, 6.5], [-9, -1, 1, 7], [4, 3.5, -2, 7], [-5, 3, 1, 6], [15, -3, 0, 4.5], [-15, -2.6, 0, 4.5]]) b.vorm('x', bolGeo(14), null, M(x, y, z, 0, 0, 0, q, q * 0.72, q), k); return b.geo('x'); })();
  const wolkM = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, emissive: '#8fb4d8', emissiveIntensity: 0.45 });
  const wolken = new THREE.InstancedMesh(wolkG, wolkM, 34);
  for (let i = 0; i < 34; i++) { const p = baan.plek(r() * baan.n, (r() - 0.5) * 620); wolken.setMatrixAt(i, M(p.x, 105 + r() * 60, p.z, 0, r() * 6, 0, 1 + r() * 1.3)); }
  scene.add(wolken);

  /* publiek langs de start en de aankomst */
  const publiek = [];
  for (const [van, tot, n] of [[24, 92, 26], [baan.eerste('school') + 10, baan.FINISH + 22, 60], [plein + 85, plein + 125, 18], [baan.eerste('rust') + 35, baan.eerste('rust') + 82, 14]])
    for (let i = 0; i < n; i++) { const k = i % 2 ? 1 : -1, s = van + ((tot - van) * i) / n; const p = baan.plek(s, k * (9 + r() * 1.3)); publiek.push({ x: p.x, y: p.y + 0.1, z: p.z, h: p.h + k * R, f: r() * 6, q: 0.7 + r() * 0.4 }); }
  const HUID = ['#ffd9b8', '#f3c39a', '#c98c62', '#8a5a3c'], HAAR = ['#3a2418', '#e2b85a', '#a5a5a5', '#7a4a2a'];
  const menigte = HUID.map((h, j) => {
    const b = new Bak();
    b.vorm('x', new THREE.CapsuleGeometry(0.28, 0.6, 2, 8), FEEST[j], M(0, 0.85, 0)); b.bol('x', h, 0, 1.62, 0, 0.3, 0.3, 0.3, 9); b.vorm('x', new THREE.SphereGeometry(0.33, 9, 5, 0, 7, 0, 1.6), HAAR[j], M(0, 1.66, -0.03, -0.35, 0, 0));
    for (const k of [-1, 1]) { b.staaf('x', FEEST[j], [k * 0.24, 1.2, 0], [k * 0.55, 1.75, 0.1], 0.08, 0.07, 6); b.bol('x', h, k * 0.56, 1.8, 0.1, 0.1, 0.1, 0.1, 6); b.staaf('x', '#3d4a70', [k * 0.12, 0.5, 0], [k * 0.12, 0, 0], 0.1, 0.1, 6); b.bol('x', '#222222', k * 0.1, 1.65, 0.28, 0.04, 0.05, 0.03, 6); }
    const mijn = publiek.filter((_, i) => i % 4 === j);
    const im = new THREE.InstancedMesh(b.geo('x'), mats.vlak, mijn.length);
    im.castShadow = true; im.frustumCulled = false; scene.add(im);
    return { im, mijn };
  });

  for (const b of bakken.values()) scene.add(b.bouw(mats));

  const drijf = scene.getObjectByName('drijf');
  return {
    mats, tijd, lucht, eendG, landhoogte: (x, z) => landhoogte(x, z).y,
    update(t, spelers, sober) {
      tijd.value = t;
      extra.update(t, spelers, sober);
      pijlTex.offset.y = -((t * 1.6) % 1);
      for (const w of boten) {
        const lang = dijkTot - dijkVan + 40, s = dijkVan - 20 + ((((w.s - dijkVan + w.v * t) % lang) + lang) % lang), p = baan.plek(s, w.d);
        w.g.position.set(p.x, -1.25 + Math.sin(t * 1.3 + w.s) * 0.12, p.z);
        w.g.rotation.set(Math.sin(t + w.s) * 0.04, p.h + (w.v > 0 ? -R : R), Math.sin(t * 0.8 + w.s) * 0.03);
      }
      drijvers.forEach((e, i) => drijf.setMatrixAt(i, M(e.x + Math.sin(t * 0.15 + e.f) * 5, -1.32 + Math.sin(t * 2 + e.f) * 0.05, e.z + Math.cos(t * 0.13 + e.f) * 5, 0, e.h + t * 0.1, 0, 1.4)));
      drijf.instanceMatrix.needsUpdate = true;
      for (const b of ballonnen) { b.g.position.y = b.y + Math.sin(t * 0.3 + b.f) * 3; b.g.rotation.y = t * 0.05; }
      for (const { im, mijn } of menigte) {
        mijn.forEach((p, i) => im.setMatrixAt(i, M(p.x, p.y + Math.abs(Math.sin(t * 5 + p.f)) * 0.28, p.z, 0, p.h + Math.sin(t * 2 + p.f) * 0.2, Math.sin(t * 5 + p.f) * 0.08, p.q)));
        im.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
const beginS = () => baan.eerste('dijk');
let vlag = null;
const vlagGeo = () => (vlag ||= new Bak().plaat('x', '#fff', [[-0.32, 0], [0, -0.85], [0.32, 0]], 0, 0.02).geo('x'));

export function eendGeo() {
  const b = new Bak();
  b.bol('x', '#ffffff', 0, 0.26, 0, 0.22, 0.2, 0.32, 10); b.bol('x', '#f2f2f2', 0, 0.34, -0.3, 0.1, 0.1, 0.14, 8);
  b.bol('x', '#2f9e63', 0, 0.56, 0.24, 0.14, 0.15, 0.15, 10); b.bol('x', '#ffffff', 0, 0.44, 0.22, 0.1, 0.05, 0.1, 8);
  b.bol('x', '#ff9d1f', 0, 0.53, 0.42, 0.08, 0.035, 0.11, 8);
  for (const k of [-1, 1]) { b.bol('x', '#111111', k * 0.1, 0.6, 0.33, 0.028, 0.032, 0.028, 6); b.bol('x', '#e6e6e6', k * 0.2, 0.29, -0.02, 0.06, 0.13, 0.22, 8); b.staaf('x', '#ff9d1f', [k * 0.08, 0.1, 0], [k * 0.08, 0, 0.03], 0.025, 0.025, 4); }
  return b.geo('x');
}
