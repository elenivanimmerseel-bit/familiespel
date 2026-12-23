// De familie in 3D, op de fiets, in dezelfde stijl als de beelden in fig/ (tools/familie.py):
// lief gezichtje, haar in losse haren, wollige trui en ieder zijn eigen hoed of spullen.
// Kleuren komen uit art.js.
import * as THREE from './vendor/three.min.js';
import { Bak, M, V, bolGeo, clamp, dobbel, donker, kleur, lerp, smooth } from './fiets-kit.js';
import { vachtMateriaal } from './fiets-vacht.js';
import { CHAR } from './art.js';

const PI = Math.PI;
export const isKind = (c) => ['kid', 'girl'].includes(CHAR[c].kind);

let mat = null;
function figuurMat() {
  if (mat) return mat;
  mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.02 });
  // zacht lichtrandje, zodat de figuurtjes loskomen van de achtergrond
  mat.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      float rnd = pow(1. - clamp(dot(normalize(normal), normalize(vViewPosition)), 0., 1.), 3.);
      outgoingLight += vec3(1., .96, .86) * rnd * .38;
      #include <opaque_fragment>`);
  };
  return mat;
}
const maak = (b) => { const m = new THREE.Mesh(b.geo('x'), figuurMat()); m.castShadow = true; return m; };

/* ------------------------------------------------------------ wol */
const tijd = { value: 0 };
let wolMat = null;
// de trui: dunne schillen met pluisjes, over een gladde vorm die ook de schaduw maakt
function wol(b) {
  wolMat ||= vachtMateriaal(tijd, { lagen: 7, lengte: 0.05, dicht: 62 });
  const g = new THREE.Group(), m = new THREE.InstancedMesh(b.geo('x'), wolMat, wolMat.lagen), een = new THREE.Matrix4();
  for (let i = 0; i < wolMat.lagen; i++) m.setMatrixAt(i, een);
  m.receiveShadow = true;
  g.add(m);
  return g;
}

/* ------------------------------------------------------------ hoofd */
const R = 0.44, HAAR = R * 1.07;
function vlakken(pos, kl, b) { // losse driehoeken met zachte normalen per ring
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos.p, 3)); g.setIndex(pos.i); g.computeVertexNormals();
  b.vorm('x', g, kl);
}
const rond = (q) => { const o = [q[0]]; for (let k = 0; k < q.length - 1; k++) o.push(q[k].clone().lerp(q[k + 1], 0.25), q[k].clone().lerp(q[k + 1], 0.75)); o.push(q[q.length - 1]); return o; };
// een haarlok: een buisje langs punten, dun aan het einde
function lok(b, punten, dik, kl) {
  if (punten.length < 5) punten = rond(punten);
  const p = [], i = [], n = 4, u = V(), v = V(), w = V();
  punten.forEach((q, k) => {
    u.copy(punten[Math.min(k + 1, punten.length - 1)]).sub(punten[Math.max(k - 1, 0)]).normalize();
    v.set(q.x, q.y * 0.4, q.z); v.addScaledVector(u, -v.dot(u)); if (v.lengthSq() < 1e-6) v.set(0, 0, 1); v.normalize(); w.crossVectors(u, v);
    const r = dik * (k === punten.length - 1 ? 0.3 : 1);
    for (let a = 0; a < n; a++) { const h = (a / n) * PI * 2, c = Math.cos(h) * r, z = Math.sin(h) * r; p.push(q.x + v.x * c + w.x * z, q.y + v.y * c + w.y * z, q.z + v.z * c + w.z * z); }
    if (k) for (let a = 0; a < n; a++) { const o = (k - 1) * n, d = (a + 1) % n; i.push(o + a, o + d, o + n + a, o + d, o + n + d, o + n + a); }
  });
  vlakken({ p, i }, kl, b);
}
// haar dat van de kruin naar beneden valt; einde(A) geeft hoe laag het hangt, A = 0 vooraan en PI achteraan
function haren(b, h, w, einde, { n = 104, dik = 0.021, uit = 0.05, van = 0, start = 0.12 } = {}) {
  const r = dobbel(5), K = kleur(h), c = new THREE.Color(), H = HAAR;
  for (let k = 0; k < n; k++) {
    const a = ((k + 0.5) / n) * PI * 2 - PI + (r() - 0.5) * 0.03, A = Math.abs(a), y = einde(A, a) + (r() - 0.5) * 0.035;
    if (A < van) continue;
    const q = H * (1 + (k % 3) * 0.012), th = y > 0 ? Math.acos(clamp(y / q, -1, 1)) : PI / 2, pt = [], m = 5;
    for (let t = 0; t <= m; t++) { const o = lerp(start, th, t / m); pt.push(V(Math.sin(o) * Math.sin(a) * q * w, Math.cos(o) * q, Math.sin(o) * Math.cos(a) * q)); }
    if (y < 0) for (let t = 1; t <= 3; t++) { const f = t / 3, d = 1 + uit * Math.sin(f * PI * 0.8) - (y > -0.45 ? 0.09 * f * f : 0); pt.push(V(Math.sin(a) * q * w * d, y * f, Math.cos(a) * q * d)); }
    c.copy(K).multiplyScalar(0.78 + r() * 0.42);
    lok(b, pt, dik * (0.9 + r() * 0.3), c.clone());
  }
}
const kap = (b, c, r, theta, kantel, w = 1) => b.vorm('x', new THREE.SphereGeometry(r, 24, 14, 0, PI * 2, 0, theta), c, M(0, 0, 0, -kantel, 0, 0, w, 1, 1));

// omwentelingsvorm voor de hoeden: [straal, hoogte] in de maten van tools/familie.py
function draai(b, prof, y0, kl) {
  let q = prof.map(([r, y]) => [r, y]);
  for (let k = 0; k < 2; k++) { const o = [q[0]]; for (let t = 0; t < q.length - 1; t++) { const [a, c] = [q[t], q[t + 1]]; o.push([a[0] * 0.75 + c[0] * 0.25, a[1] * 0.75 + c[1] * 0.25], [a[0] * 0.25 + c[0] * 0.75, a[1] * 0.25 + c[1] * 0.75]); } o.push(q[q.length - 1]); q = o; }
  const p = [], i = [], n = 28, S = 0.168;
  q.forEach(([r, y], k) => { for (let a = 0; a < n; a++) { const h = (a / n) * PI * 2; p.push(Math.cos(h) * r * S * 1.04, (y0 + y - 8.2) * S, Math.sin(h) * r * S); } if (k) for (let a = 0; a < n; a++) { const o = (k - 1) * n, d = (a + 1) % n; i.push(o + a, o + n + a, o + d, o + d, o + n + a, o + n + d); } });
  vlakken({ p, i }, kl, b);
  // onderkant van de rand
  const ip = i.slice(0, n * 6 * 5); for (let k = 0; k < ip.length; k += 3) [ip[k], ip[k + 1]] = [ip[k + 1], ip[k]];
  vlakken({ p, i: ip }, donker(kl, 0.75), b);
}
const lint = (b, y, kl, r = 2.75, d = 0.23) => b.vorm('x', new THREE.TorusGeometry(r * 0.168, d * 0.168, 8, 28).rotateX(PI / 2), kl, M(0, (y - 8.2) * 0.168, 0, 0, 0, 0, 1.04, 1.3, 1));
function ster(b, x, y, z, s, kl, ry = 0, rx = 0) {
  const f = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = PI / 2 + (k * PI) / 5, q = k % 2 ? s * 0.45 : s; f[k ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  b.vorm('x', new THREE.ExtrudeGeometry(f, { depth: 0.02, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 }), kl, M(x, y, z, rx, ry, 0));
}
const HOED = {
  opa(b) { draai(b, [[4.7, 0.9], [4.4, 0.35], [3.2, 0.2], [2.8, 0.5], [2.5, 2], [1.4, 3], [0.02, 3.2]], 9.4, '#e5c07a'); lint(b, 10.05, '#e8343f', 2.8); },
  witse(b) { draai(b, [[4.4, 0.5], [3.9, 0.25], [2.85, 0.3], [2.75, 0.6], [2.5, 1.7], [1.6, 2.3], [0.02, 2.35]], 9.2, '#e8c776'); lint(b, 9.95, '#3a62c8', 2.78); },
  bompa(b) { draai(b, [[4, -0.2], [3.6, 0.1], [2.95, 0.5], [2.7, 1.6], [1.6, 2.5], [0.02, 2.7]], 9.45, '#ffcc33'); },
  neni(b) {
    draai(b, [[4.3, 0.2], [3.6, 0.25], [2.85, 0.5], [2.1, 1.9], [1.15, 3.7], [0.35, 5.2], [0.02, 5.4]], 9.2, '#4a3fb8'); lint(b, 9.85, '#ffcf3a', 2.8);
    for (const [a, y, r] of [[-0.45, 0.42, 0.37], [0.35, 0.62, 0.27], [PI - 0.4, 0.42, 0.37], [PI + 0.45, 0.62, 0.27]]) ster(b, Math.sin(a) * r, y, Math.cos(a) * r, 0.075, '#ffcf3a', a, -0.35);
  },
  vake(b) {
    draai(b, [[2.95, 0], [2.98, 0.9], [2.75, 1.9], [1.9, 2.9], [0.6, 3.4], [0.02, 3.45]], 9.15, '#4a7a4c'); lint(b, 9.6, '#e8862c', 2.98, 0.45);
    const r = dobbel(3), k = kleur('#e8862c'); for (let i = 0; i < 90; i++) { const v = V(r() - 0.5, r() - 0.5, r() - 0.5).normalize(); b.staaf('x', k.clone().multiplyScalar(0.7 + r() * 0.5), [v.x * 0.03, 0.78 + v.y * 0.03, v.z * 0.03], [v.x * 0.15, 0.78 + v.y * 0.15, v.z * 0.15], 0.018, 0.008, 3); }
  },
};

// wat bij elke stemming hetzelfde blijft: haar, hoed, bril, oorbel
function haardos(c) {
  const b = new Bak(), h = c.hair, hd = donker(h, 0.6), w = c.chubby ? 1.14 : 1.08, r = dobbel(9);
  const krul = (q, n, van, tot) => { for (let i = 0; i < n; i++) { const y = lerp(van, tot, (i + 0.5) / n), a = i * 2.39996, s = Math.sqrt(1 - y * y); if (Math.cos(a) * s > 0.55 - Math.max(0, y) * 0.5 && y < 0.62) continue; b.bol('x', donker(h, 0.75 + r() * 0.5), Math.sin(a) * s * HAAR * w, y * HAAR, Math.cos(a) * s * HAAR, q, q, q, 7); } };
  const plat = (voor, zij, rug, knik = 0.9) => (A) => (A < knik ? voor : lerp(zij, rug, smooth(knik, 2.2, A)));
  switch (c.id) {
    case 'kind1': kap(b, hd, R * 1.03, PI * 0.5, 0.78, w); haren(b, h, w, plat(0.2, -0.06, -0.24, 0.95)); break;
    case 'kind2':
      kap(b, hd, R * 1.03, PI * 0.5, 0.78, w); haren(b, h, w, plat(0.27, 0.04, -0.2, 0.9));
      for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2, k = 0.05; lok(b, [V(Math.cos(a) * k, 0.42, Math.sin(a) * k), V(Math.cos(a) * k + 0.03, 0.53, Math.sin(a) * k), V(Math.cos(a) * 0.09 + 0.13, 0.58 + (i % 3) * 0.03, Math.sin(a) * 0.08)], 0.026, donker(h, 0.85 + (i % 3) * 0.15)); }
      // vliegbril op het voorhoofd
      b.vorm('x', new THREE.TorusGeometry(HAAR * 1.02, 0.028, 6, 30).rotateX(PI / 2), '#5a3d28', M(0, 0.22, -0.01, -0.12, 0, 0, w * 0.93, 1.3, 0.94));
      for (const k of [-1, 1]) { b.vorm('x', new THREE.TorusGeometry(0.095, 0.024, 8, 18), '#e0a92e', M(k * 0.125, 0.27, 0.44, -0.4, k * 0.2, 0)); b.bol('x', '#7fdcf5', k * 0.125, 0.27, 0.435, 0.085, 0.085, 0.035, 14); b.bol('x', '#ffffff', k * 0.125 - 0.03, 0.305, 0.465, 0.022, 0.022, 0.012, 7); }
      break;
    case 'mama': kap(b, hd, R * 1.03, PI * 0.5, 0.78, w); haren(b, h, w, (A) => (A < 0.72 ? lerp(0.4, 0.02, smooth(0.05, 0.72, A)) : -0.8), { n: 116, uit: 0.09 }); break;
    case 'papa':
      kap(b, hd, R * 1.03, PI * 0.5, 0.78, w); haren(b, h, w, plat(0.3, 0.02, -0.2, 0.85));
      for (let i = 0; i < 22; i++) { const x = -0.26 + (i / 21) * 0.46, z = 0.3 - Math.abs(x) * 0.25; lok(b, [V(x - 0.12, 0.38, z - 0.22), V(x, 0.5 - Math.abs(x) * 0.15, z - 0.02), V(x + 0.14, 0.46 - Math.abs(x) * 0.25, z + 0.07), V(x + 0.24, 0.36 - Math.abs(x) * 0.2, z + 0.05)], 0.032, donker(h, 0.9 + (i % 3) * 0.35)); }
      break;
    case 'oma':
      kap(b, hd, R * 1.03, PI * 0.5, 0.78, w); haren(b, h, w * 1.02, plat(0.17, -0.38, -0.42, 0.88), { n: 116, dik: 0.022, uit: 0.09 });
      for (let i = 0; i < 5; i++) { const a = i * 1.257; b.bol('x', '#ff6fae', 0.33 + Math.cos(a) * 0.055, 0.27 + Math.sin(a) * 0.055, 0.35, 0.042, 0.042, 0.03, 8); } b.bol('x', '#ffcf3a', 0.335, 0.27, 0.375, 0.032, 0.032, 0.025, 8);
      break;
    case 'moeke': kap(b, hd, R * 1.03, PI * 0.5, 0.78, w); haren(b, h, w, (A, a) => (A < 0.75 ? 0.2 + 0.03 * Math.sin(a * 9) : lerp(-0.26, -0.33, smooth(0.8, 2, A))), { uit: 0.13 }); break;
    case 'opa': case 'bompa': case 'neni': kap(b, hd, R * 1.02, PI * 0.5, 0.78, w); haren(b, h, w, plat(0.2, -0.06, c.id === 'neni' ? -0.26 : -0.22, 1), { van: c.id === 'neni' ? 0.75 : 1.05, start: 0.5, n: 90 }); break;
    case 'vake': kap(b, hd, R * 1.02, PI * 0.5, 0.78, w); krul(0.062, 210, 0.45, -0.5); break;
    case 'gast1':
      kap(b, hd, R * 1.03, PI * 0.5, 0.78, w); haren(b, h, w, plat(0.24, -0.02, -0.2, 0.95));
      for (const k of [-1, 1]) { b.bol('x', '#ff4fa0', k * 0.52, 0.06, -0.06, 0.07, 0.07, 0.07, 10); for (let i = 0; i < 12; i++) { const a = i * 0.524, x = Math.cos(a) * 0.07, z = Math.sin(a) * 0.07; lok(b, [V(k * 0.52, 0.06, -0.06), V(k * 0.6 + x, -0.06, -0.06 + z), V(k * 0.62 + x * 1.2, -0.2, -0.06 + z * 1.2), V(k * 0.59 + x * 0.5, -0.36, -0.06 + z * 0.5)], 0.028, donker(h, 0.8 + (i % 4) * 0.12)); } }
      break;
    case 'gast2': kap(b, hd, R * 1.03, PI * 0.5, 0.78, w); for (let i = 0; i < 150; i++) { const y = 1 - (i / 150) * 1.3, a = i * 2.39996, s = Math.sqrt(1 - y * y), p = V(Math.cos(a) * s, y, Math.sin(a) * s).applyAxisAngle(V(1, 0, 0), -0.55).multiplyScalar(R * 1.08); if (p.z > 0.2 && p.y < 0.24) continue; b.bol('x', donker(h, 0.9 + r() * 0.9), p.x * w, p.y, p.z, 0.07, 0.07, 0.07, 6); } break;
    default: kap(b, h, R * 1.025, PI * 0.5, 0.62, w); // heel kort, onder de hoed
  }
  HOED[c.id]?.(b);
  if (c.earring) b.vorm('x', new THREE.TorusGeometry(0.055, 0.014, 6, 14), '#ffcf3a', M(R * w + 0.04, -0.2, 0.02, 0, PI / 2, 0));
  return b;
}

function gezicht(c, blij) {
  const b = new Bak(), h = c.hair, w = c.chubby ? 1.14 : 1.08, vrouw = c.kind === 'woman' || c.kind === 'girl';
  const wenk = c.beardDark || c.id === 'gast2' ? '#1c1310' : donker(c.hair, 0.62);
  b.bol('x', c.skin, 0, 0, 0, R * w, R, R, 26); b.bol('x', c.skin, 0, -0.07, 0.015, R * w * 0.985, R * 0.88, R * 0.975, 26); // bolle wangetjes
  // hoe ver het gezicht naar voor komt op plaats x, y
  const vel = (x, y) => 0.015 + R * 0.975 * Math.sqrt(Math.max(0, 1 - (x / (R * w * 0.985)) ** 2 - ((y + 0.07) / (R * 0.88)) ** 2));
  for (const k of [-1, 1]) {
    b.bol('x', c.skin, k * R * w, -0.04, 0, 0.08, 0.1, 0.07, 10);
    const x = k * 0.165;
    if (blij) b.vorm('x', new THREE.TorusGeometry(0.075, 0.019, 6, 14, PI), '#2a1c16', M(x, 0.03, 0.42, 0, k * 0.35, 0));
    else {
      b.bol('x', '#2a1c16', x, 0.055, 0.395, 0.088, 0.105, 0.045, 16);
      b.bol('x', '#ffffff', x, 0.048, 0.403, 0.08, 0.094, 0.045, 16);
      b.bol('x', '#5b3a22', x * 0.97, 0.05, 0.422, 0.063, 0.074, 0.036, 14); b.bol('x', '#140d0a', x * 0.97, 0.052, 0.434, 0.042, 0.05, 0.03, 12);
      b.bol('x', '#ffffff', x * 0.97 + 0.022, 0.085, 0.457, 0.021, 0.024, 0.012, 8); b.bol('x', '#ffffff', x * 0.97 - 0.02, 0.03, 0.46, 0.01, 0.011, 0.007, 6);
    }
    if (vrouw || c.eyeliner) for (let i = 0; i < 3; i++) b.staaf('x', '#2a1c16', [x + k * (0.055 + i * 0.012), 0.12 - i * 0.03, 0.4 - i * 0.012], [x + k * (0.1 + i * 0.015), 0.165 - i * 0.036, 0.385 - i * 0.02], 0.011, 0.004, 4);
    lok(b, [V(x - k * 0.075, 0.205, 0.392), V(x, 0.235, 0.372), V(x + k * 0.085, 0.205, 0.332)], vrouw ? 0.016 : 0.024, wenk);
    b.bol('x', kleur(c.skin).clone().lerp(kleur('#ff7f74'), 0.42), k * 0.275, -0.12, vel(0.275, -0.12) - 0.008, 0.082, 0.06, 0.03, 14);
    if (c.id === 'moeke') for (const d of [0, 1]) b.staaf('x', donker(c.skin, 0.8), [k * 0.29, 0.04 - d * 0.03, 0.352], [k * 0.33, 0.055 - d * 0.045, 0.322], 0.005, 0.003, 4); // lachrimpeltjes
  }
  b.bol('x', donker(c.skin, 0.94), 0, -0.06, 0.455, 0.066, 0.06, 0.055, 12);
  if (c.shortbeard) {
    const vol = c.beardDark, kl = vol ? h : kleur(c.skin).clone().lerp(kleur(h), 0.42);
    b.vorm('x', new THREE.SphereGeometry(R * (vol ? 1.045 : 1.012), 26, 12, 0, PI, PI * 0.6, PI * 0.38), kl, M(0, vol ? -0.02 : 0, 0.012, 0, 0, 0, w * 0.99, 1, 1));
    if (vol) for (const k of [-1, 1]) b.bol('x', h, k * 0.41, -0.03, 0.14, 0.055, 0.17, 0.09, 10);
  }
  // lachende mond: een halve maan die het gezicht volgt, met tandjes
  const mb = blij ? 0.15 : 0.13, mh = blij ? 0.125 : 0.085, uit = c.beardDark ? 0.024 : 0.008, my = -0.165;
  const maan = (b0, h0, y0, d, kl, dik) => {
    const p = [], ix = [], n = 14, m = 4;
    for (let a = 0; a <= n; a++) for (let e = 0; e <= m; e++) { const x = (a / n) * 2 - 1, boven = y0 + 0.035 * x * x, y = boven - (e / m) * h0 * Math.sqrt(Math.max(0, 1 - x * x)) * dik; p.push(x * b0, y, vel(x * b0, y) + d); }
    for (let a = 0; a < n; a++) for (let e = 0; e < m; e++) { const o = a * (m + 1) + e; ix.push(o, o + 1, o + m + 1, o + 1, o + m + 2, o + m + 1); }
    vlakken({ p, i: ix }, kl, b);
  };
  maan(mb, mh, my, uit, '#7a1f26', 1); maan(mb * 0.86, mh, my - 0.004, uit + 0.005, '#ffffff', 0.3);
  if (blij) b.bol('x', '#ff7f86', 0, my - 0.095, vel(0, my - 0.095) + uit - 0.004, 0.055, 0.026, 0.012, 12);
  if (c.stache || c.beardDark) for (const k of [-1, 1]) lok(b, [V(0, -0.128, vel(0, -0.128) + 0.014), V(k * 0.05, -0.12, vel(0.05, -0.12) + 0.018), V(k * 0.11, -0.13, vel(0.11, -0.13) + 0.014), V(k * 0.17, -0.165, vel(0.17, -0.165) + 0.01)], 0.032, c.stache || h);
  return b;
}

/* ------------------------------------------------------------ fiets */
// maten in meter; het voorwiel wijst naar +z, het zadel zit rond y = 1
const WIEL = 0.42;
function wiel(dun, kl) {
  const b = new Bak();
  b.vorm('x', new THREE.TorusGeometry(WIEL - 0.05, dun ? 0.04 : 0.065, 8, 26).rotateY(PI / 2), '#2a2a2e');
  b.vorm('x', new THREE.TorusGeometry(WIEL - 0.11, 0.022, 6, 26).rotateY(PI / 2), kl);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI; b.staaf('x', '#e8e8ec', [0, -Math.cos(a) * 0.32, -Math.sin(a) * 0.32], [0, Math.cos(a) * 0.32, Math.sin(a) * 0.32], 0.008, 0.008, 4); }
  b.vorm('x', new THREE.CylinderGeometry(0.05, 0.05, 0.12, 10).rotateZ(PI / 2), '#8a8d96');
  return b;
}
function frame(c, id) {
  const b = new Bak(), kl = c.color, wit = '#ffffff', q = id === 'papa' ? 0.038 : 0.05;
  const A = [0, WIEL, -0.56], T = [0, 0.42, -0.05], Z = [0, 0.92, -0.22], S = [0, 0.95, 0.36], W = [0, WIEL, 0.58];
  for (const [p, r2] of [[A, T], [T, Z], [Z, S], [S, T], [A, Z]]) b.staaf('x', kl, p, r2, q);
  for (const k of [-1, 1]) b.staaf('x', donker(kl, 0.8), [k * 0.07, S[1] - 0.08, S[2]], [k * 0.07, W[1], W[2]], 0.032);
  b.staaf('x', '#c9ccd4', [0, 0.9, -0.23], [0, 1.02, -0.27], 0.03);
  b.bol('x', '#2b2b30', 0, 1.05, -0.27, 0.13, 0.055, 0.21, 12);
  b.staaf('x', '#c9ccd4', S, [0, 1.14, 0.38], 0.03);
  if (id === 'papa') { for (const k of [-1, 1]) { b.staaf('x', '#2b2b30', [0, 1.13, 0.4], [k * 0.25, 1.13, 0.42], 0.028); b.vorm('x', new THREE.TorusGeometry(0.1, 0.026, 6, 10, PI).rotateY(-PI / 2), '#2b2b30', M(k * 0.25, 1.03, 0.45, 0, 0, 0)); } }
  else { b.staaf('x', '#c9ccd4', [-0.32, 1.18, 0.3], [0.32, 1.18, 0.3], 0.028); for (const k of [-1, 1]) b.staaf('x', wit, [k * 0.2, 1.18, 0.3], [k * 0.36, 1.18, 0.28], 0.04); }
  if (id !== 'papa') { // spatborden, licht en bel
    for (const [z, a] of [[-0.56, 0.2], [0.58, 0.5]]) b.vorm('x', new THREE.TorusGeometry(WIEL + 0.05, 0.03, 5, 16, PI * 0.75).rotateY(-PI / 2), wit, M(0, WIEL, z, -a, 0, 0));
    b.bol('x', '#fff3b0', 0, 1.02, 0.47, 0.075, 0.075, 0.06, 10); b.bol('x', '#ffd23f', 0.13, 1.22, 0.31, 0.045, 0.04, 0.045, 8);
  }
  b.bol('x', '#ff3040', 0, 0.82, -0.7, 0.05, 0.05, 0.03, 8);
  b.staaf('x', '#c9ccd4', [0, 0.84, -0.3], [0, 0.82, -0.68], 0.018);
  if (id === 'kind1') { // steuntjes en een bloemenmandje
    for (const k of [-1, 1]) { b.staaf('x', '#9a9da6', [0, WIEL, -0.56], [k * 0.33, 0.14, -0.56], 0.02); b.vorm('x', new THREE.TorusGeometry(0.1, 0.04, 6, 14).rotateY(PI / 2), wit, M(k * 0.35, 0.14, -0.56)); }
    mandje(b); for (const k of [-1, 1]) for (let i = 0; i < 4; i++) b.staaf('x', ['#ff4f9a', '#ffd23f', '#3fd2c7', '#ffffff'][i], [k * 0.36, 1.18, 0.28], [k * (0.42 + i * 0.02), 0.95 - i * 0.03, 0.2 - i * 0.05], 0.012, 0.008, 4);
  } else if (['oma', 'moeke', 'neni', 'gast1'].includes(id)) mandje(b);
  else if (id === 'kind2') { b.staaf('x', '#e8e8e8', [0, 0.8, -0.62], [0, 1.95, -0.72], 0.012); b.plaat('x', '#ffd23f', [[0, 0], [0.5, 0.15], [0, 0.32]], 0, 0.02); }
  else if (['opa', 'vake', 'bompa', 'witse'].includes(id)) { b.blok('x', '#8a5a34', 0, 0.86, -0.62, 0.34, 0.22, 0.34); b.blok('x', '#6d4526', 0, 1.06, -0.62, 0.36, 0.04, 0.36); }
  if (id === 'mama') { // de fietskar met de beer
    b.staaf('x', '#8a8d96', [0.1, 0.42, -0.6], [0.1, 0.42, -1.3], 0.03);
    b.blok('x', '#ffd23f', 0, 0.3, -1.8, 0.9, 0.42, 1); b.blok('x', '#ff8c1a', 0, 0.68, -1.8, 0.94, 0.07, 1.04);
    for (const z of [-1.36, -2.24]) b.vorm('x', new THREE.TorusGeometry(0.42, 0.03, 6, 14, PI), '#ffffff', M(0, 0.72, z));
    for (const k of [-1, 1]) b.vorm('x', new THREE.TorusGeometry(0.24, 0.055, 8, 18).rotateY(PI / 2), '#2a2a2e', M(k * 0.5, 0.29, -1.8));
    const br = '#b97a45', bl = '#edc490';
    b.bol('x', br, 0, 0.82, -1.8, 0.24, 0.26, 0.22); b.bol('x', br, 0, 1.18, -1.78, 0.22, 0.2, 0.2, 14); b.bol('x', bl, 0, 1.14, -1.6, 0.1, 0.075, 0.07, 10); b.bol('x', '#222222', 0, 1.17, -1.53, 0.03, 0.025, 0.02, 8);
    for (const k of [-1, 1]) { b.bol('x', br, k * 0.17, 1.35, -1.8, 0.08, 0.08, 0.05, 10); b.bol('x', '#222222', k * 0.08, 1.22, -1.6, 0.025, 0.03, 0.02, 8); b.bol('x', br, k * 0.26, 0.92, -1.68, 0.09, 0.16, 0.09, 8); }
    b.staaf('x', '#e8e8e8', [0.42, 0.6, -2.2], [0.42, 1.9, -2.3], 0.012); b.binnen(M(0.42, 1.55, -2.28, 0, PI / 2, 0), () => b.plaat('x', '#ff4f9a', [[0, 0], [0.5, 0.15], [0, 0.32]], 0, 0.02));
  }
  return b;
}
function mandje(b) {
  b.blok('x', '#c98f52', 0, 0.98, 0.6, 0.36, 0.22, 0.26); b.blok('x', '#a5713b', 0, 1.18, 0.6, 0.39, 0.04, 0.29);
  ['#ff6fae', '#ffd23f', '#ffffff', '#ff8c1a', '#b58cff'].forEach((c, i) => b.bol('x', c, -0.13 + i * 0.065, 1.25 + (i % 2) * 0.04, 0.6 + (i % 2 ? 0.05 : -0.05), 0.06, 0.055, 0.06, 7));
}

/* ------------------------------------------------------------ samen */
const legGeo = {};
export function maakFietser(id) {
  const c = CHAR[id], klein = isKind(id), g = new THREE.Group(), leun = new THREE.Group();
  g.add(leun);
  const schaal = id === 'kind1' ? 0.82 : klein ? 0.9 : 1.02;
  leun.scale.setScalar(schaal);
  leun.add(maak(frame(c, id)));
  const wg = maak(wiel(id === 'papa', c.color)), w2 = wg.clone();
  wg.position.set(0, WIEL, -0.56); w2.position.set(0, WIEL, 0.58);
  leun.add(wg, w2);
  // trappers
  const kb = new Bak();
  kb.vorm('x', new THREE.CylinderGeometry(0.1, 0.1, 0.03, 16).rotateZ(PI / 2), '#8a8d96');
  for (const k of [-1, 1]) { kb.staaf('x', '#8a8d96', [k * 0.08, 0, 0], [k * 0.1, k * 0.17, 0], 0.02); kb.blok('x', '#2b2b30', k * 0.15, k * 0.17 - 0.02, 0, 0.12, 0.03, 0.1); }
  const crank = maak(kb); crank.position.set(0, 0.42, -0.05); leun.add(crank);

  // benen: dij en scheen die de trappers volgen
  const broek = klein ? '#3f63b5' : ['papa', 'witse'].includes(id) ? '#23252e' : '#40507a';
  const dijG = new Bak().staaf('x', broek, [0, 0, 0], [0, 1, 0], 0.095, 0.08, 10).bol('x', broek, 0, 1, 0, 0.09, 0.09, 0.09, 8);
  const scheenG = new Bak().staaf('x', broek, [0, 0, 0], [0, 1, 0], 0.08, 0.06, 10);
  const schoenG = new Bak().bol('x', c.color, 0, 0.02, 0.05, 0.075, 0.06, 0.15, 10).bol('x', '#ffffff', 0, -0.02, 0.05, 0.08, 0.03, 0.155, 10);
  const benen = [-1, 1].map((k) => { const d = maak(dijG), s = maak(scheenG), v = maak(schoenG); leun.add(d, s, v); return { k, d, s, v }; });

  // bovenlijf
  const lijf = new THREE.Group(); lijf.position.set(0, 1.08, -0.25); leun.add(lijf);
  const helling = id === 'papa' ? 0.55 : 0.18;
  const buik = new THREE.Group(); buik.rotation.x = helling; lijf.add(buik);
  const tb = new Bak(), breed = (klein ? 0.21 : 0.25) * (c.chubby ? 1.2 : 1);
  const trui = new Bak();
  trui.bol('x', c.color, 0, 0.22, 0, breed * 1.05, 0.34, breed * 0.95, 18); trui.bol('x', c.color, 0, 0.42, 0, breed * 0.9, 0.17, breed * 0.78, 14); trui.vorm('x', new THREE.TorusGeometry(breed * 0.93, 0.045, 7, 20).rotateX(PI / 2), donker(c.color, 0.85), M(0, 0.03, 0, 0, 0, 0, 1, 1, 0.92));
  tb.bol('x', c.color, 0, 0.22, 0, breed, 0.33, breed * 0.9, 14); tb.bol('x', broek, 0, 0.0, 0, breed * 0.95, 0.14, breed * 0.9, 14);
  if (id === 'kind1') { // bretellen, verrekijker en een rond rugzakje
    for (const k of [-1, 1]) tb.vorm('x', new THREE.TorusGeometry(0.27, 0.026, 6, 18).rotateY(PI / 2), '#7a5233', M(k * 0.1, 0.27, 0, 0, 0, 0, 1, 1.12, 0.96));
    tb.bol('x', '#d9a53a', 0, 0.26, -breed - 0.05, 0.19, 0.21, 0.12, 16); tb.bol('x', '#b98527', 0, 0.2, -breed - 0.13, 0.11, 0.08, 0.05, 12); tb.bol('x', '#fff0c0', 0, 0.24, -breed - 0.175, 0.02, 0.02, 0.015, 8);
    for (const k of [-1, 1]) { tb.vorm('x', new THREE.CylinderGeometry(0.045, 0.055, 0.1, 12).rotateX(PI / 2), '#4a3527', M(k * 0.055, 0.27, breed + 0.06)); tb.bol('x', '#7fdcf5', k * 0.055, 0.27, breed + 0.11, 0.042, 0.042, 0.012, 10); }
  }
  let cape = null;
  if (id === 'kind2') { // rode cape die opwaait als hij hard fietst
    const p = [], ix = [], nx = 8, ny = 8;
    for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) { const u = (x / nx) * 2 - 1, v = y / ny; p.push(u * (0.2 + v * 0.24), -v * 0.72, -0.05 - 0.05 * v + 0.13 * u * u * (1 - v * 0.5) + 0.03 * Math.sin(u * 8 + v) * v); }
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const a = y * (nx + 1) + x, d = a + nx + 1; ix.push(a, a + 1, d, a + 1, d + 1, d); }
    const cb = new Bak(); vlakken({ p, i: ix }, '#e0313f', cb); vlakken({ p, i: ix.map((_, k) => ix[k - (k % 3) + 2 - (k % 3)]) }, '#b3202d', cb);
    cape = maak(cb); cape.position.set(0, 0.5, -breed * 0.8); buik.add(cape);
    tb.vorm('x', new THREE.TorusGeometry(0.17, 0.035, 7, 20).rotateX(PI / 2), '#e0313f', M(0, 0.53, 0)); ster(tb, 0, 0.44, breed * 0.9, 0.06, '#ffcf3a');
  }
  buik.add(maak(tb), wol(trui));
  const kop = new THREE.Group(); kop.position.set(0, 0.56, 0); buik.add(kop);
  const gewoon = maak(gezicht(c, false)), blij = maak(gezicht(c, true)), dos = maak(haardos(c));
  for (const m of [gewoon, blij, dos]) { m.position.y = 0.34; m.scale.setScalar(klein ? 1.02 : 0.97); kop.add(m); }
  blij.visible = false;
  kop.userData.x = -helling; kop.rotation.x = -helling;

  // armen
  const L = id === 'papa' ? 0.62 : 0.56;
  const handG = new Bak().bol('x', c.skin, 0, L, 0, 0.082, 0.082, 0.082, 10).staaf('x', c.color, [0, 0, 0], [0, L * 0.9, 0], 0.075, 0.062, 8);
  const mouwG = new Bak().bol('x', c.color, 0, 0.02, 0, 0.09, 0.09, 0.09, 10).staaf('x', c.color, [0, 0, 0], [0, L * 0.88, 0], 0.088, 0.072, 10); mouwG.vorm('x', new THREE.TorusGeometry(0.066, 0.022, 6, 14).rotateX(PI / 2), donker(c.color, 0.85), M(0, L * 0.88, 0));
  const armen = [-1, 1].map((k) => { const a = maak(handG); a.add(wol(mouwG)); a.position.set(k * breed * 0.95, 0.44, 0.02); buik.add(a); return { k, a }; });

  // zeepbel als schild
  const bel = new THREE.Mesh(new THREE.SphereGeometry(1.35, 24, 16), new THREE.MeshStandardMaterial({ color: '#bfefff', transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.5, emissive: '#7fd6ff', emissiveIntensity: 0.35, depthWrite: false }));
  bel.position.y = 1.05; bel.visible = false; g.add(bel);

  const up = V(0, 1, 0), q = new THREE.Quaternion(), va = V(), vb = V();
  const zetStaaf = (m, a, b) => { va.copy(b).sub(a); const l = va.length(); m.position.copy(a); m.quaternion.setFromUnitVectors(up, va.divideScalar(l)); m.scale.set(1, l, 1); };
  const DIJ = 0.44, SCHEEN = 0.46;
  let trap = Math.random() * 6;
  const grip = id === 'papa' ? V(0.25, 1.13, 0.46) : V(0.3, 1.2, 0.27);

  const pluis = []; leun.traverse((o) => { if (o.isInstancedMesh) pluis.push(o); });

  return {
    g, leun, bel, id,
    // op een traag toestel: een gladde trui in plaats van een wollige
    sober(ja) { for (const m of pluis) m.visible = !ja; },
    // t: tijd, afstand per beeld, stuur: -1..1, juich: 0..1
    beweeg({ t, dt, v, leunen = 0, kijk = 0, juich = 0, lucht = false }) {
      wg.rotation.x += (v * dt) / (WIEL * schaal); w2.rotation.x = wg.rotation.x;
      if (!lucht) trap += clamp(v, 0, 22) * dt * 0.62;
      crank.rotation.x = trap; tijd.value = t;
      if (cape) { const w = clamp(v / 14, 0, 1); cape.rotation.x = 0.12 + w * 0.85 + Math.sin(t * (5 + w * 6)) * (0.04 + w * 0.07); cape.rotation.z = Math.sin(t * 3.7) * 0.05; }
      leun.rotation.z = leunen;
      const heup = V(0, 1.02, -0.24);
      for (const { k, d, s, v: vo } of benen) {
        const a = trap, vx = k * 0.15, vy = 0.42 + Math.cos(a) * 0.17 * k, vz = -0.05 + Math.sin(a) * 0.17 * k;
        const voet = V(vx, vy + 0.07, vz - 0.03), h2 = V(k * 0.11, heup.y, heup.z);
        const D = Math.min(DIJ + SCHEEN - 0.01, voet.distanceTo(h2)), x = (DIJ * DIJ - SCHEEN * SCHEEN + D * D) / (2 * D), hh = Math.sqrt(Math.max(0, DIJ * DIJ - x * x));
        const r = voet.clone().sub(h2).normalize(), voor = V(0, r.z, -r.y);
        const knie = h2.clone().addScaledVector(r, x).addScaledVector(voor, hh);
        zetStaaf(d, h2, knie); zetStaaf(s, knie, voet);
        vo.position.set(vx, vy, vz); vo.rotation.x = Math.sin(a) * 0.25 * k;
      }
      lijf.position.y = 1.08 + Math.sin(trap * 2) * 0.012 * clamp(v / 10, 0, 1) + juich * Math.abs(Math.sin(t * 7)) * 0.09;
      lijf.rotation.z = Math.sin(trap) * 0.035 - leunen * 0.25;
      buik.rotation.x = helling * (1 - juich * 0.8) - (lucht ? 0.12 : 0);
      kop.rotation.set(-buik.rotation.x + Math.sin(t * 2.2 + trap * 0.1) * 0.02, -kijk * 0.55, -leunen * 0.5);
      const isBlij = juich > 0.3 || lucht;
      blij.visible = isBlij; gewoon.visible = !isBlij;
      buik.updateMatrix(); lijf.updateMatrix();
      for (const { k, a } of armen) {
        // hand naar het stuur, of in de lucht
        vb.copy(grip); vb.x *= k;
        vb.sub(lijf.position).applyQuaternion(q.copy(lijf.quaternion).invert()).applyQuaternion(q.copy(buik.quaternion).invert());
        va.copy(vb).sub(a.position);
        const l = va.length();
        va.normalize();
        if (juich > 0.02) va.lerp(V(k * 0.55, 1, 0.1 + Math.sin(t * 9 + k) * 0.25).normalize(), juich).normalize();
        a.quaternion.setFromUnitVectors(up, va);
        a.scale.set(1, juich > 0.5 ? 1 : l / L, 1);
      }
      bel.rotation.y = t; bel.scale.setScalar(1 + Math.sin(t * 5) * 0.03);
    },
  };
}
