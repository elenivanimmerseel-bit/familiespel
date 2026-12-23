// De wondere kant van het dorp: alles wat van de race een eigen wereld maakt.
// Mos, steen, nevel, watervallen en turkoois water.
import * as THREE from './vendor/three.min.js';
import { Bak, M, V, bolGeo, boog, clamp, dobbel, doek, donker, kleur, lerp, smooth } from './fiets-kit.js';
import { kudde } from './fiets-vacht.js';
import { baan, RAND } from './fiets-baan.js';

const PI = Math.PI;
const KLEI = ['#a98d72', '#8b735e', '#b59a7c', '#7d6a5a', '#9c8068'];
const FEEST = ['#ff4f9a', '#ffd23f', '#3fa2ff', '#4cc35b', '#ff8c1a'];

/* ------------------------------------------------------------ loof */
// Bladeren zijn kleine kaartjes met een bosje blaadjes. Ze krijgen het licht van een bol,
// zodat een kruin zacht en vol lijkt en toch een rafelige rand heeft.
export function loofTextuur() {
  const r = dobbel(11);
  return doek(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#d2d2d2'; g.beginPath(); g.arc(w / 2, h / 2, w * 0.27, 0, 7); g.fill();
    for (let i = 0; i < 95; i++) {
      const a = r() * 7, d = Math.sqrt(r()) * w * 0.4, v = 178 + r() * 77;
      g.save(); g.translate(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d); g.rotate(a + (r() - 0.5) * 1.6);
      g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(0, 0, 21, 11, 0, 0, 7); g.fill();
      g.restore();
    }
  }, { aniso: 4 });
}
export function loofMateriaal(map, tijd, buig = 0) {
  const m = new THREE.MeshLambertMaterial({ map, vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = tijd;
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);');
    if (buig) s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 wpl = vec3(instanceMatrix[3]);
      float w = max(0., position.y) * ${buig.toFixed(3)};
      transformed.x += sin(uT * 1.6 + wpl.x * .2 + position.y * .5) * w + sin(uT * 3.1 + position.x * 3. + position.z * 2.) * w * .35;
      transformed.z += cos(uT * 1.3 + wpl.z * .2 + position.x) * w * .7;`);
  };
  m.customProgramCacheKey = () => 'loof' + buig;
  return m;
}
const kaart = new THREE.PlaneGeometry(1, 1);
const effen = (b, mat, van) => { const u = b.delen[mat].uv; for (let i = van; i < u.length; i++) u[i] = 0.5; };
// vorm zonder bladtextuur (stam, tak) in dezelfde mesh
export function hout(b, mat, fn) { const van = b.delen[mat]?.uv.length || 0; fn(); effen(b, mat, van); }
export function bladeren(b, mat, x, y, z, q, n, a = '#24683a', c = '#b4d24c', plat = 0.88, r = dobbel(Math.round(x * 31 + y * 17 + z * 7 + 99))) {
  const A = kleur(a), C = kleur(c), k = new THREE.Color();
  hout(b, mat, () => b.vorm(mat, bolGeo(7), donker(a, 0.8), M(x, y, z, 0, 0, 0, q * 0.76, q * 0.76 * plat, q * 0.76)));
  const d = b.delen[mat], qn = new THREE.Quaternion(), e = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    const h = 1 - ((i + 0.5) / n) * 1.85, w = i * 2.39996, s = Math.sqrt(Math.max(0, 1 - h * h));
    const N = V(Math.cos(w) * s, h, Math.sin(w) * s);
    qn.setFromUnitVectors(V(0, 0, 1), N).multiply(e.setFromEuler(new THREE.Euler((r() - 0.5) * 1.5, (r() - 0.5) * 1.5, r() * 6)));
    const maat = q * (n > 16 ? 0.92 : 1.2) * (0.85 + r() * 0.35);
    const m = new THREE.Matrix4().compose(V(x + N.x * q * 0.78, y + N.y * q * 0.78 * plat, z + N.z * q * 0.78), qn, V(maat, maat, maat));
    const van = d.nor.length;
    k.copy(A).lerp(C, clamp(h * 0.5 + 0.5 + (r() - 0.5) * 0.35, 0, 1));
    b.vorm(mat, kaart, k, m);
    const nn = b.basis.elements, wx = nn[0] * N.x + nn[4] * N.y + nn[8] * N.z, wy = nn[1] * N.x + nn[5] * N.y + nn[9] * N.z, wz = nn[2] * N.x + nn[6] * N.y + nn[10] * N.z, l = Math.hypot(wx, wy, wz) || 1;
    for (let j = van; j < d.nor.length; j += 3) { d.nor[j] = wx / l; d.nor[j + 1] = wy / l; d.nor[j + 2] = wz / l; }
  }
}

/* ------------------------------------------------------------ bloemen en paddenstoelen */
export function bloemGeo(kl = '#ffffff') {
  const pos = [], nor = [], uv = [], col = [], W = kleur(kl), G = kleur('#4f9a3c'), H = kleur('#ffc21f');
  const d = (a, b, c, k) => { pos.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) { nor.push(0, 1, 0); uv.push(0, 0); col.push(k.r, k.g, k.b); } };
  d([-0.02, 0, 0], [0.02, 0, 0], [0, 0.5, 0], G); d([0, 0, 0], [0.16, 0.2, 0.03], [0.03, 0.08, 0], G);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * PI * 2, p = (h, r, y) => [Math.cos(a + h) * r, y, Math.sin(a + h) * r];
    d([0, 0.5, 0], p(0.5, 0.13, 0.53), p(0, 0.21, 0.55), W); d([0, 0.5, 0], p(0, 0.21, 0.55), p(-0.5, 0.13, 0.53), W);
  }
  for (let i = 0; i < 4; i++) { const a = (i / 4) * PI * 2; d([0, 0.58, 0], [Math.cos(a) * 0.07, 0.53, Math.sin(a) * 0.07], [Math.cos(a + PI / 2) * 0.07, 0.53, Math.sin(a + PI / 2) * 0.07], H); }
  const g = new THREE.BufferGeometry();
  for (const [n, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
  return g;
}
function paddenstoel(b, mat, x, y, z, s, kl = '#e23b3b') {
  b.binnen(M(x, y, z, 0, 0, 0, s), () => {
    b.staaf(mat, '#f6ead2', [0, -0.2, 0], [0, 0.75, 0], 0.2, 0.15, 7);
    b.vorm(mat, new THREE.SphereGeometry(0.55, 12, 6, 0, PI * 2, 0, PI * 0.52), kl, M(0, 0.62, 0));
    for (let i = 0; i < 6; i++) b.bol(mat, '#ffffff', Math.cos(i * 2.4) * (0.2 + (i % 3) * 0.12), 1.1 - (i % 3) * 0.13, Math.sin(i * 2.4) * (0.2 + (i % 3) * 0.12), 0.075, 0.04, 0.075, 6);
  });
}

/* ------------------------------------------------------------ kleikliffen */
// een heuvel met steile kleiwanden in laagjes en een lip van gras
function klif(b, rx, rz, h, zaad) {
  const r = dobbel(zaad), n = 30, f1 = r() * 6, f2 = r() * 6;
  const straal = (a) => 1 + 0.13 * Math.sin(a * 3 + f1) + 0.07 * Math.sin(a * 7 + f2);
  const P = (i, k, y) => { const a = (i / n) * PI * 2, s = straal(a) * k; return [Math.cos(a) * rx * s, y, Math.sin(a) * rz * s]; };
  const lagen = Math.max(4, Math.round(h / 1.5));
  const rand = []; // [schaal, hoogte, kleur]
  for (let j = 0; j <= lagen; j++) { const t = j / lagen; rand.push([1.09 - t * 0.09 + (j % 2) * 0.018, lerp(-3, h - 0.5, t), KLEI[j % KLEI.length]]); }
  const pos = [], col = [];
  const vier = (A, B, C, D, k) => { pos.push(...A, ...C, ...B, ...B, ...C, ...D); const q = kleur(k); for (let i = 0; i < 6; i++) col.push(q.r, q.g, q.b); };
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < lagen; j++) vier(P(i, rand[j][0], rand[j][1]), P(i + 1, rand[j][0], rand[j][1]), P(i, rand[j + 1][0], rand[j + 1][1]), P(i + 1, rand[j + 1][0], rand[j + 1][1]), donker(rand[j][2], 0.88 + r() * 0.2));
    const zak = (k) => h - 0.75 - 0.55 * Math.abs(Math.sin(k * 2.3 + f1));
    vier(P(i, 1.055, zak(i)), P(i + 1, 1.055, zak(i + 1 === n ? 0 : i + 1)), P(i, 1.06, h), P(i + 1, 1.06, h), '#5c9a34');
    vier(P(i, 1.06, h), P(i + 1, 1.06, h), P(i, 0.94, h + 0.3), P(i + 1, 0.94, h + 0.3), '#a5c944');
    vier(P(i, 0.94, h + 0.3), P(i + 1, 0.94, h + 0.3), [0, h + 0.7, 0], [0, h + 0.7, 0], '#9cc540');
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
  g.computeVertexNormals();
  let i = 0;
  b.vorm('vlak', g, null, null, () => new THREE.Color(col[i++], col[i++], col[i++]));
}

/* ------------------------------------------------------------ dieren */
const konijnLijf = (b) => {
  const B = '#c79a6b', W = '#f4ece0';
  b.bol('x', B, 0, 0.3, -0.05, 0.22, 0.24, 0.32, 10); b.bol('x', W, 0, 0.26, 0.14, 0.15, 0.16, 0.14, 8); b.bol('x', '#ffffff', 0, 0.36, -0.36, 0.12, 0.12, 0.12, 8); b.bol('x', B, 0, 0.62, 0.22, 0.2, 0.19, 0.2, 10);
};
const konijnRest = (b) => {
  for (const k of [-1, 1]) { b.bol('x', '#c79a6b', k * 0.09, 0.97, 0.14, 0.055, 0.25, 0.04, 8); b.bol('x', '#ffb9b0', k * 0.09, 0.97, 0.17, 0.03, 0.18, 0.02, 6); b.bol('x', '#222222', k * 0.1, 0.67, 0.42, 0.035, 0.045, 0.025, 6); b.bol('x', '#f4ece0', k * 0.12, 0.05, 0.12, 0.07, 0.05, 0.13, 6); }
  b.bol('x', '#ff8f9c', 0, 0.61, 0.46, 0.035, 0.03, 0.025, 6);
};
const schaapLijf = (b) => {
  const W = '#fbf5e8';
  b.bol('x', W, 0, 0.95, 0, 0.56, 0.52, 0.78, 14); b.bol('x', W, 0, 1.42, 0.66, 0.27, 0.2, 0.24, 10); b.bol('x', W, 0, 1, -0.78, 0.16, 0.16, 0.14, 8);
};
const schaapRest = (b) => {
  const Z = '#4b403c';
  b.bol('x', Z, 0, 1.2, 0.9, 0.2, 0.24, 0.28, 12);
  for (const k of [-1, 1]) {
    b.bol('x', Z, k * 0.27, 1.3, 0.78, 0.15, 0.06, 0.08, 8); b.bol('x', '#ffffff', k * 0.13, 1.28, 1.08, 0.055, 0.06, 0.04, 8); b.bol('x', '#111111', k * 0.135, 1.28, 1.115, 0.028, 0.034, 0.02, 6);
    for (const z of [-0.42, 0.42]) b.staaf('x', Z, [k * 0.28, 0.7, z], [k * 0.28, -0.05, z], 0.085, 0.075, 7);
  }
};

/* ------------------------------------------------------------ stenen borden */
const letters = (tekst, w, h, k) => doek(w, h, (g) => {
  g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${h * 0.78}px "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif`;
  g.fillStyle = 'rgba(255,255,255,.9)'; g.fillText(tekst, w / 2, h / 2 + h * 0.035); // lichte onderrand: het lijkt uitgehouwen
  g.fillStyle = k; g.fillText(tekst, w / 2, h / 2);
});
const steenVorm = (w, h, q) => { // een blok met net niet rechte randen
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + q, -y); s.lineTo(-x * 0.2, -y - h * 0.05); s.lineTo(x - q, -y + h * 0.02); s.quadraticCurveTo(x, -y, x, -y + q);
  s.lineTo(x * 0.975, y - q); s.quadraticCurveTo(x, y, x - q, y); s.lineTo(x * 0.1, y + h * 0.03); s.lineTo(-x + q, y); s.quadraticCurveTo(-x, y, -x, y - q);
  s.lineTo(-x * 1.02, -y + q); s.quadraticCurveTo(-x, -y, -x + q, -y);
  return new THREE.ExtrudeGeometry(s, { depth: h * 0.16, bevelEnabled: true, bevelSize: h * 0.05, bevelThickness: h * 0.05, bevelSegments: 3, curveSegments: 6 });
};

/* ------------------------------------------------------------ poorten */
// de Reuzenboom: je rijdt er tussen de wortels door
function reuzenboom(b) {
  const S = '#8a6544', D = '#6d4c30';
  for (const k of [-1, 1]) {
    for (let i = 0; i < 7; i++) { const t = i / 6, t2 = (i + 1) / 6, q = (u) => [k * lerp(11.6, 2.4, u * u), lerp(-1, 11.5, Math.min(1, u)), Math.sin(u * 5 + k) * 0.5]; if (i < 6) b.staaf('vlak', i % 2 ? S : donker(S, 0.94), q(t), q(t2), lerp(2.5, 1.9, t), lerp(2.4, 1.85, t), 11); }
    for (let i = 0; i < 6; i++) { const a = i * 1.05; b.staaf('vlak', D, [k * 11.4, 1.8, 0], [k * 11.6 + Math.cos(a) * 3.4 * (Math.cos(a) * k < -0.2 ? 0.55 : 1), -0.7, Math.sin(a) * 4], 1, 0.4, 7); }
    bladeren(b, 'loof', k * 11, 6, 1.8, 1.5, 16); bladeren(b, 'loof', k * 9.6, 9, -1.6, 1.6, 16);
    paddenstoel(b, 'vlak', k * 10.2, 0, 3.4, 1.5); paddenstoel(b, 'vlak', k * 10.6, 0, -3.6, 1.1, '#ffb03a'); paddenstoel(b, 'vlak', k * 12.6, 0, -3.2, 1.8, '#ff6fae');
    // deurtje en verlichte raampjes
    for (const s of [-1, 1]) {
      b.binnen(M(k * 11.3, 0, 0, 0, s < 0 ? PI : 0, 0), () => { b.plaat('vlak', D, boog(1.7, 2.5), 2.65, 0.4); b.plaat('vlak', k > 0 ? '#3f8f6a' : '#d0632a', boog(1.35, 2.25), 2.72, 0.4); b.bol('goud', '#ffd24a', 0.4, 1.1, 2.78, 0.09); });
      b.bol('goud', '#ffe9a0', k * 9.2, 5.4, s * 2.2, 0.5, 0.6, 0.35); b.bol('goud', '#ffe9a0', k * 6.6, 8.6, s * 2, 0.42, 0.5, 0.35);
    }
    for (let i = 0; i < 3; i++) { const x = k * (1.8 + i * 1.9), l = 1.2 + (i % 2) * 0.8; b.staaf('vlak', '#4a3420', [x, 10.4 - i * 0.7, -1], [x, 10.4 - i * 0.7 - l, -1], 0.03, 0.03, 4); b.bol('goud', '#ffd76a', x, 10.2 - i * 0.7 - l, -1, 0.34, 0.42, 0.34); }
  }
  for (const [x, y, z, q] of [[0, 14.5, 0, 5], [-6, 14, 1, 4.4], [6, 14, -1, 4.4], [-10.5, 12.4, 0, 3.4], [10.5, 12.4, 0, 3.4], [0, 18, 0, 4.4], [-4, 17, -2, 3.6], [4.4, 17, 2, 3.6]]) bladeren(b, 'loof', x, y, z, q, 46);
}
// de oude steenoven: een poort van baksteen met een hoge schoorsteen
function steenoven(b) {
  const S = '#c0623f', D = '#8e4530';
  const vorm = new THREE.Shape(); vorm.moveTo(-15, -1); vorm.lineTo(15, -1); vorm.lineTo(13.4, 8.6); vorm.quadraticCurveTo(0, 13.4, -13.4, 8.6); vorm.closePath();
  const gat = new THREE.Shape(); gat.moveTo(-9, -1); gat.lineTo(9, -1); gat.lineTo(9, 1.6); gat.absellipse(0, 1.6, 9, 6.4, 0, PI, false); gat.closePath(); vorm.holes.push(gat);
  b.vorm('steen', new THREE.ExtrudeGeometry(vorm, { depth: 9, bevelEnabled: false, curveSegments: 16 }), S, M(0, 0, -4.5));
  for (const z of [-4.75, 4.75]) for (let i = 0; i <= 18; i++) { const a = (i / 18) * PI; b.blok('steen', i % 2 ? '#e8b48c' : D, Math.cos(a) * 9.55, 1.6 + Math.sin(a) * 6.95 - 0.6, z, 1.15, 1.2, 0.5, { rz: a - PI / 2, voet: false }); }
  for (let i = 0; i < 13; i++) { const x = -12 + i * 2; bladeren(b, 'loof', x, 9.2 + 2.1 * Math.cos((x / 13) * 1.4), (i % 3) * 2.6 - 2.6, 1.7, 15); }
  for (const k of [-1, 1]) for (let i = 0; i < 5; i++) bladeren(b, 'loof', k * (11.5 + (i % 2) * 1.4), 1 + i * 1.6, (i % 2 ? 1 : -1) * 4.8, 0.95, 10);
  for (let i = 0; i < 3; i++) b.bol('goud', '#ffd76a', -4 + i * 4, i === 1 ? 7 : 6.2, 0, 0.36, 0.44, 0.36);
  b.binnen(M(20, 0, -2), () => {
    b.blok('steen', S, 0, -1, 0, 5, 5, 5, { voet: true });
    b.vorm('steen', new THREE.CylinderGeometry(1.1, 1.9, 24, 14), S, M(0, 15, 0)); for (const y of [9, 17, 25.6]) b.buis('vlak', '#f0c9a4', 0, y, 0, y > 20 ? 1.35 : 1.75 - y * 0.02, y > 20 ? 1.35 : 1.7 - y * 0.02, 0.5, 14);
  });
  // stapels verse bakstenen
  for (const [x, z] of [[-18, 3], [-20.5, 1.5], [15.8, 5.5]]) for (let y = 0; y < 5; y++) for (let i = 0; i < 3; i++) b.blok('vlak', KLEI[(y + i) % 5], x + (y % 2 ? 0 : (i - 1) * 0.72), y * 0.42, z + (y % 2 ? (i - 1) * 0.72 : 0), y % 2 ? 2.1 : 0.64, 0.38, y % 2 ? 0.64 : 2.1, { voet: false });
}
function kraam(b, i, r) {
  const k = FEEST[i % 5];
  for (const x of [-1.5, 1.5]) for (const z of [-0.8, 0.8]) b.staaf('vlak', '#8a5a34', [x, 0, z], [x, 2.5 + (z < 0 ? 0.4 : 0), z], 0.07);
  b.blok('vlak', '#a5713b', 0, 0, 0.2, 3.1, 0.9, 1.3); b.blok('vlak', '#c98f52', 0, 0.9, 0.2, 3.3, 0.1, 1.5);
  for (let q = 0; q < 8; q++) { b.blok('vlak', q % 2 ? '#ffffff' : k, -1.575 + q * 0.45, 2.55, 0.1, 0.45, 0.07, 2.5, { rx: 0.2, voet: false }); b.bol('vlak', q % 2 ? '#ffffff' : k, -1.575 + q * 0.45, 2.36, 1.32, 0.225, 0.2, 0.05, 8); }
  for (let q = 0; q < 24; q++) b.bol('vlak', [['#e23b3b', '#ff8c1a', '#6cc24a'], ['#ffd23f', '#ff6fae', '#ffffff'], ['#d9a05b', '#c98544', '#e8bd7a']][i % 3][q % 3], -1.35 + (q % 8) * 0.385, 1.1 + ((q / 8) | 0) * 0.06, 0.65 - ((q / 8) | 0) * 0.36, 0.16, 0.15, 0.16, 7);
}

/* ------------------------------------------------------------ details aan de huizen */
export function huisDetails(b, r, w, h) {
  const q = r();
  if (q < 0.3) { // klimop rond de gevel
    const k = r() < 0.5 ? -1 : 1;
    for (let i = 0; i < 9; i++) bladeren(b, 'loof', k * (w / 2 - 0.45 - (i > 5 ? (i - 5) * 0.75 : r() * 0.3)), Math.min(h - 0.5, 0.5 + i * 0.8), 0.05, 0.62, 8, '#2f7d3a', '#8fce4e', 0.95, r);
  } else if (q < 0.52) { // winkeltje met luifel
    const k = FEEST[(r() * 5) | 0];
    for (let i = 0; i < 8; i++) { const x = -w * 0.36 + (i + 0.5) * w * 0.09; b.blok('vlak', i % 2 ? '#ffffff' : k, x, 2.75, 0.62, w * 0.09, 0.07, 1.3, { rx: 0.38, voet: false }); b.bol('vlak', i % 2 ? '#ffffff' : k, x, 2.52, 1.22, w * 0.045, 0.16, 0.04, 7); }
  }
  if (r() < 0.45) for (const x of [-w / 2 + 0.5, w / 2 - 0.5]) { b.buis('vlak', '#b5633f', x, 0, 0.55, 0.22, 0.3, 0.5, 9); bladeren(b, 'loof', x, 0.95, 0.55, 0.42, 9, '#2f7d3a', '#a9e05c', 1, r); }
  if (r() < 0.3) { // een poes in het raam
    const x = w * 0.23, K = r() < 0.5 ? '#e79a4a' : '#4a4a55';
    b.bol('vlak', K, x, 3.75, 0.2, 0.2, 0.25, 0.14, 9); b.bol('vlak', K, x, 4.05, 0.24, 0.16, 0.14, 0.13, 9);
    for (const k of [-1, 1]) { b.vorm('vlak', new THREE.ConeGeometry(0.06, 0.14, 4), K, M(x + k * 0.09, 4.2, 0.24)); b.bol('vlak', '#c8f25a', x + k * 0.06, 4.07, 0.36, 0.03, 0.035, 0.02, 6); }
  }
}

/* ------------------------------------------------------------ verre heuvels */
export function verreHeuvels() {
  const g = new THREE.Group();
  [['#c3e0df', 468, 78, 1.3], ['#93c4c0', 452, 54, 2.7], ['#5f9f84', 436, 30, 4.1]].forEach(([k, R, H, f], j) => {
    const pos = [], idx = [], n = 96;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * PI * 2, h = H * (0.52 + 0.26 * Math.sin(a * 5 + f) + 0.16 * Math.sin(a * 11 + f * 2) + (j < 2 ? 0.08 * Math.sin(a * 23 + f) : 0));
      pos.push(Math.cos(a) * R, -40, Math.sin(a) * R, Math.cos(a) * R, h, Math.sin(a) * R);
      if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    }
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx);
    const m = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ color: k, side: THREE.DoubleSide, fog: false, depthWrite: false }));
    m.renderOrder = -9 + j; m.frustumCulled = false;
    g.add(m);
  });
  return g;
}

/* ------------------------------------------------------------ alles neerzetten */
export function vulWereld({ tijd, scene, mats, bij, zet, land, plant }) {
  const r = dobbel(77);
  const dv = baan.eerste('dijk'), dt = baan.laatste('dijk'), plein = baan.eerste('plein');
  const bezet = []; // hier komen geen bomen: [x, z, straal]

  // poorten over de weg
  const poort = (s, fn) => { const p = baan.plek(s); bij(s).binnen(M(p.x, p.y, p.z, 0, p.h, 0), () => fn(bij(s))); };
  poort(baan.eerste('op') + 16, reuzenboom);
  poort(baan.eerste('af') + 44, steenoven);

  // kleikliffen met watervallen, aan de landkant van de dijk en achter de bomenstraat
  const valTex = doek(64, 256, (g, w, h) => { g.fillStyle = '#7fdcea'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.5})`; const x = r() * w, y = r() * h, l = 20 + r() * 60; g.fillRect(x, y, 1.5 + r() * 3, l); g.fillRect(x, y - h, 1.5 + r() * 3, l); } }, { aniso: 4 });
  const valMat = new THREE.MeshLambertMaterial({ map: valTex, emissive: '#5fb8c8', emissiveIntensity: 0.35, side: THREE.DoubleSide });
  const poelMat = new THREE.MeshStandardMaterial({ color: '#2cc3cf', roughness: 0.12, metalness: 0.25, emissive: '#0b8f9f', emissiveIntensity: 0.35 });
  const vallen = [];
  const kliffen = [
    [dv + 48, -58, 24, 15, 9, true], [dv + 75, -84, 30, 20, 16, false], [dv + 165, -62, 22, 15, 8, false], [dv + 215, -60, 26, 16, 11, true], [dv + 240, -92, 34, 20, 19, false], [dv + 300, -58, 20, 14, 8, false],
    [baan.eerste('op') + 30, 62, 24, 16, 10, true], [baan.eerste('af') + 20, 66, 26, 17, 11, false], [baan.eerste('bomen') + 60, -64, 26, 17, 11, true], [baan.eerste('bomen') + 90, 66, 28, 18, 12, false], [baan.eerste('bomen') + 190, 62, 24, 15, 9, true], [baan.eerste('bomen') + 160, -72, 28, 18, 14, false],
  ];
  kliffen.forEach(([s, d, rx, rz, h, val], i) => {
    const p = baan.plek(s, d), q = baan.dichtst(p.x, p.z);
    if (q.afstand < rz + 24) return;
    const y = land(p.x, p.z), kant = Math.sign(d), m = M(p.x, y, p.z, 0, p.h + (kant * PI) / 2, 0);
    bezet.push([p.x, p.z, rx * 1.12]);
    bij(s).binnen(m, () => {
      const b = bij(s);
      klif(b, rx, rz, h, i * 13 + 5);
      b.binnen(M(-rx * 0.25, h, -rz * 0.25), () => klif(b, rx * 0.5, rz * 0.48, h * 0.5, i * 13 + 6));
      for (let k = 0; k < 7; k++) { const a = r() * 6.3, u = 0.55 + r() * 0.3; paddenstoel(b, 'vlak', Math.cos(a) * rx * u, h + 0.3, Math.sin(a) * rz * u, 0.8 + r() * 1.5, ['#e23b3b', '#ffb03a', '#ff6fae'][k % 3]); }
      for (let k = 0; k < 12; k++) { const a = PI * (0.1 + 0.8 * r()), u = 1.03; bladeren(b, 'loof', Math.cos(a) * rx * u, h - 0.7 - r() * 1.6, Math.sin(a) * rz * u, 0.8 + r() * 0.7, 9, '#2f7d3a', '#a9e05c', 1, r); }
      if (val) { b.bol('vlak', '#9aa39a', -2.8, 0.2, rz * 1.3, 1.5, 1, 1.2, 8); b.bol('vlak', '#868f88', 3, 0.1, rz * 1.35, 1.8, 1.2, 1.3, 8); for (let k = 0; k < 9; k++) { const a = (k / 9) * PI * 2; b.bol('vlak', k % 2 ? '#a7aea2' : '#8b948c', Math.cos(a) * 6.6, 0, rz * 1.36 + 2.5 + Math.sin(a) * 4.6, 0.9 + (k % 3) * 0.3, 0.6, 0.8, 7); } }
    });
    for (let k = 0; k < 9; k++) { const a = r() * 6.3, u = k < 3 ? 0.3 : 0.75, v = V(Math.cos(a) * rx * u, h + 0.2, Math.sin(a) * rz * u).applyMatrix4(m); if (k < 3) v.y += h * 0.45; plant(k % 3 ? 'linde' : 'populier', M(v.x, v.y, v.z, 0, r() * 6, 0, 0.8 + r() * 0.5), 0.9 + r() * 0.2, s); }
    if (val) {
      const g = new THREE.Group(); g.applyMatrix4(m);
      const f = new THREE.PlaneGeometry(4.2, h + 1.2, 6, 10), a = f.attributes.position;
      for (let k = 0; k < a.count; k++) { const t = (a.getY(k) + (h + 1.2) / 2) / (h + 1.2); a.setZ(k, 1.6 * Math.pow(1 - t, 0.6) - smooth(0.9, 1, t) * 2.2); a.setX(k, a.getX(k) * (1.25 - 0.25 * t)); }
      f.computeVertexNormals();
      const w = new THREE.Mesh(f, valMat); w.position.set(0, h / 2 + 0.2, rz * 1.16); g.add(w);
      const pl = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.3, 28).scale(6.6, 1, 4.6), poelMat); pl.position.set(0, 0.35, rz * 1.36 + 2.5); pl.receiveShadow = true; g.add(pl);
      scene.add(g);
      vallen.push(V(0, 0.7, rz * 1.16 + 2.4).applyMatrix4(m));
    }
  });

  // stenen borden: het grote naambord aan de dijk en genummerde stenen langs het parcours
  const bord = (s, d, tekst, w, h, kl, inkt, hoog) => {
    const p = baan.plek(s, d), y = Math.max(land(p.x, p.z), p.y - 1), m = M(p.x, y + hoog, p.z, 0, p.h + PI - Math.sign(d) * 0.35, 0), b = bij(s);
    b.binnen(m, () => {
      b.vorm('vlak', steenVorm(w, h, h * 0.22), kl, M(0, 0, 0));
      for (let i = 0; i < Math.round(w * 1.3); i++) { const x = -w / 2 + (i + 0.5) / 1.3; bladeren(b, 'loof', x, -h / 2 - 0.15 + r() * 0.25, h * 0.18 + r() * 0.25, 0.38 + r() * 0.3, 9, '#4a7d2c', '#c6dc5a', 0.8, r); }
      for (let i = 0; i < Math.round(w * 0.8); i++) { const x = -w / 2 + r() * w * (i % 2 ? 0.35 : 1); bladeren(b, 'loof', x, h / 2 + 0.08, h * 0.08, 0.25 + r() * 0.2, 7, '#4a7d2c', '#c6dc5a', 0.6, r); }
      paddenstoel(b, 'vlak', w * 0.36, h / 2 + 0.1, h * 0.08, h * 0.2, '#e8913a'); paddenstoel(b, 'vlak', w * 0.27, h / 2 + 0.05, h * 0.1, h * 0.13, '#e8913a');
      for (const k of [-1, 1]) for (let i = 0; i < 3; i++) b.bol('vlak', ['#b9b8ae', '#a09f96', '#cfcdc2'][i], k * (w / 2 - 0.2 + i * h * 0.16), -h / 2 - 0.1, h * 0.15 - i * 0.1, h * (0.26 - i * 0.05), h * (0.22 - i * 0.04), h * 0.2, 9);
      for (const k of [-1, 1]) b.staaf('vlak', '#8b8a80', [k * w * 0.3, -h / 2, 0.1], [k * w * 0.3, -h / 2 - hoog, 0.1], h * 0.13, h * 0.17, 8);
    });
    const v = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.9, w * 0.9 * (tekst.length > 1 ? 0.36 : 1)), new THREE.MeshLambertMaterial({ map: letters(tekst, tekst.length > 1 ? 1024 : 256, tekst.length > 1 ? 368 : 256, inkt), transparent: true }));
    v.applyMatrix4(m.clone().multiply(M(0, 0, h * 0.215))); scene.add(v);
    bezet.push([p.x, p.z, w * 0.7]);
  };
  const ps = dv + 128;
  bord(ps, -15, 'NIEL', 11, 4.6, '#f3f3ee', '#8f948f', 4);
  for (let i = 1; i < 6; i++) { const p = baan.plek(ps - i * 11, -16); bezet.push([p.x, p.z, 8]); } // vrij zicht op het bord
  [34, baan.eerste('rust') + 4, baan.eerste('op') + 40, baan.eerste('af') + 8, baan.eerste('bomen') + 6, plein + 8, baan.eerste('school') + 6].forEach((s, i) => bord(s, 9.2, String(i + 1), 1.9, 1.9, i % 2 ? '#f3f3ee' : '#ffb13d', i % 2 ? '#8f948f' : '#a34a12', 1.45));

  // marktkraampjes op het plein
  for (let i = 0; i < 5; i++) zet(plein + 88 + i * 8.6, 1, 11.2, (b) => kraam(b, i, r));
  for (let i = 0; i < 3; i++) zet(baan.eerste('school') + 84 + i * 8, 1, 9.8, (b) => { b.binnen(M(0, 0, 0, 0, 0, 0, 0.9), () => kraam(b, i + 2, r)); });

  // konijnen en vogels
  const veel = (geo, n, schaduw = true) => { const m = new THREE.InstancedMesh(geo, mats.vlak, n); m.castShadow = schaduw; m.frustumCulled = false; scene.add(m); return m; };
  const konijnen = [], vogels = [];
  for (let i = 0; i < 34; i++) { const s = [dv - 40, baan.eerste('bomen')][i % 2] + r() * (i % 2 ? 230 : 380), k = i % 2 ? (r() < 0.5 ? -1 : 1) : -1, p = baan.plek(s, k * (11 + r() * 16)); if (land(p.x, p.z) > -0.6) konijnen.push({ s, x: p.x, z: p.z, y: land(p.x, p.z), h: r() * 6, f: r() * 6 }); }
  const vog = new Bak(); vog.bol('x', '#ffffff', 0, 0, 0, 0.16, 0.14, 0.42, 8); vog.bol('x', '#ff9d1f', 0, 0, 0.44, 0.05, 0.05, 0.1, 5); for (const k of [-1, 1]) vog.plaat('x', '#eef4fa', [[k * 0.1, -0.02], [k * 0.75, 0.24], [k * 1.3, 0.12], [k * 0.75, 0.13]], 0.12, 0.24);
  for (let i = 0; i < 26; i++) { const p = baan.plek(dv + (i % 4) * 90, 30 + (i % 3) * 14); vogels.push({ x: p.x, y: 15 + r() * 12, z: p.z, R: 14 + r() * 22, f: r() * 6, v: 0.22 + r() * 0.16 }); }
  const zetKonijnen = kudde(scene, mats, tijd, konijnen.length, { lagen: 7, lengte: 0.07, dicht: 40 }, konijnLijf, konijnRest);
  const schapen = [], zetSchapen = kudde(scene, mats, tijd, 80, { lagen: 9, lengte: 0.2, dicht: 15 }, schaapLijf, schaapRest);
  const vogM = veel(vog.geo('x'), vogels.length, false);

  // pluisjes in de lucht, rook uit de schoorstenen en nevel onder de watervallen
  const bol = new THREE.InstancedMesh(bolGeo(7), new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, emissive: '#c8dce8', emissiveIntensity: 0.4, depthWrite: false }), 60 + vallen.length * 8); bol.frustumCulled = false; scene.add(bol);
  const kr = baan.plek(baan.eerste('af') + 44), top = V(20, 28, -2).applyMatrix4(M(kr.x, kr.y, kr.z, 0, kr.h, 0));
  const pluis = Array.from({ length: 36 }, () => { const s = r() * baan.n, p = baan.plek(s, (r() - 0.5) * 26); return { x: p.x, y: p.y + 1.5 + r() * 5, z: p.z, f: r() * 6 }; });

  // nevelslierten over de velden en het water
  const nevel = doek(256, 128, (g, w, h) => { for (let i = 0; i < 26; i++) { const x = w * (0.2 + r() * 0.6), y = h * (0.38 + r() * 0.24), q = h * (0.16 + r() * 0.2), v = g.createRadialGradient(x, y, 0, x, y, q); v.addColorStop(0, 'rgba(255,255,255,.3)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, w, h); } });
  const nevels = Array.from({ length: 34 }, (_, i) => { const p = baan.plek(r() * baan.n, (i % 2 ? 1 : -1) * (60 + r() * 110)); return { p, y: Math.max(-2, land(p.x, p.z)) + 6 + r() * 12, q: 45 + r() * 60, f: r() * 6 }; });
  const nevelM = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.42), new THREE.MeshBasicMaterial({ map: nevel, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, fog: false }), nevels.length); nevelM.frustumCulled = false; scene.add(nevelM);

  // bemoste keien langs de weg
  for (let i = 0; i < 95; i++) {
    const s = r() * baan.n; if (!['op', 'dijk', 'af', 'bomen', 'rust'].includes(baan.zone(s))) continue;
    const k = r() < 0.5 ? -1 : 1, p = baan.plek(s, k * (RAND + 3 + r() * 8)), y = land(p.x, p.z), q = 0.5 + r() * 1.1, b = bij(s);
    if (y < -1.2) continue;
    for (let j = 0; j < 3; j++) { const x = p.x + (j ? (r() - 0.5) * q * 3 : 0), z = p.z + (j ? (r() - 0.5) * q * 3 : 0), u = q * (j ? 0.55 : 1); b.bol('vlak', ['#b9b8ae', '#a09f96', '#cfcdc2'][j], x, y + u * 0.3, z, u * 1.15, u * 0.85, u, 9); bladeren(b, 'loof', x, y + u * 0.95, z, u * 0.62, 8, '#4a7d2c', '#c6dc5a', 0.55, r); }
  }

  // bloemenvelden
  for (const [van, tot, n] of [[baan.eerste('op'), baan.laatste('af'), 26], [baan.eerste('bomen'), baan.laatste('bomen'), 18]]) for (let i = 0; i < n; i++) {
    const s = van + r() * (tot - van), k = van === baan.eerste('op') && s > dv - 10 && s < dt + 10 ? -1 : r() < 0.5 ? -1 : 1, d = k * (12 + r() * 26), soort = ['geel', 'wit', 'geel', 'roze', 'wit'][i % 5];
    for (let j = 0; j < 95; j++) { const a = r() * 6.3, u = Math.sqrt(r()), p = baan.plek(s + Math.cos(a) * u * 13, d + Math.sin(a) * u * 5.5), y = land(p.x, p.z); if (y > -0.6 && baan.dichtst(p.x, p.z).afstand > 9.6) plant('bloem' + soort, M(p.x, y - 0.02, p.z, 0, r() * 6, 0, 1 + r() * 0.7), 1, s); }
  }

  return {
    bezet: (x, z, m = 3) => bezet.some(([a, b, q]) => Math.hypot(a - x, b - z) < q + m),
    schaap(s, m) { if (schapen.length < 80) schapen.push({ s, m }); },
    // spelers: hoe ver elke speler op het parcours is
    update(t, spelers, sober) { // sober: toestel heeft het lastig, dus kortere vacht
      const bijSpeler = (s, ver) => !spelers || spelers.some((q) => s > q - 30 && s < q + ver);
      valTex.offset.y = (t * 0.55) % 1;
      const ver = sober ? 60 : 110;
      zetSchapen(schapen.filter((p) => bijSpeler(p.s, ver + 40)).map((p) => p.m));
      zetKonijnen(konijnen.filter((p) => bijSpeler(p.s, ver)).map((p) => { const a = t * 0.35 + p.f, sp = Math.abs(Math.sin(t * 5 + p.f)); return M(p.x + Math.sin(a) * 2.2, p.y + sp * 0.35, p.z + Math.cos(a) * 2.2, -0.25 + sp * 0.35, a + PI / 2, 0, 1.25); }));
      vogels.forEach((p, i) => { const a = t * p.v + p.f; vogM.setMatrixAt(i, M(p.x + Math.cos(a) * p.R, p.y + Math.sin(a * 2) * 2, p.z + Math.sin(a) * p.R, 0, -a, 0.35, 1, 0.4 + Math.sin(t * 8 + p.f) * 1.6, 1)); });
      vogM.instanceMatrix.needsUpdate = true;
      nevels.forEach((n, i) => nevelM.setMatrixAt(i, M(n.p.x + Math.sin(t * 0.05 + n.f) * 14, n.y, n.p.z, 0, n.p.h + PI / 2 + (i % 3) * 0.5, 0, n.q))); nevelM.instanceMatrix.needsUpdate = true;
      let j = 0;
      pluis.forEach((p) => bol.setMatrixAt(j++, M(p.x + Math.sin(t * 0.3 + p.f) * 4, p.y + Math.sin(t * 0.5 + p.f * 2) * 1.2, p.z + Math.cos(t * 0.25 + p.f) * 4, 0, 0, 0, 0.055)));
      for (let i = 0; i < 12; i++) { const a = ((t * 0.16 + i / 12) % 1); bol.setMatrixAt(j++, M(top.x + a * 9 + Math.sin(i * 3) * a * 2, top.y + a * 13, top.z + a * 4, 0, 0, 0, (0.5 + a * 2.6) * Math.min(1, (1 - a) * 4))); }
      for (const p of vallen) for (let i = 0; i < 8; i++) { const a = ((t * 0.8 + i / 8) % 1); bol.setMatrixAt(j++, M(p.x + Math.sin(i * 2.4) * 2.4, p.y + a * 1.6, p.z + Math.cos(i * 2.4) * 1.4, 0, 0, 0, (0.3 + a * 0.6) * (1 - a))); }
      bol.count = j; bol.instanceMatrix.needsUpdate = true;
    },
  };
}
