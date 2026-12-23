// De familie in 3D, op de fiets. Leest kleuren en kapsels uit art.js,
// zodat iedereen er hetzelfde uitziet als op het startscherm.
import * as THREE from './vendor/three.min.js';
import { Bak, M, V, bolGeo, clamp, donker } from './fiets-kit.js';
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

/* ------------------------------------------------------------ hoofd */
// kap = stuk van een bol dat het haar vormt
const kap = (b, c, r, theta, kantel, o = {}) => b.vorm('x', new THREE.SphereGeometry(r, 24, 14, 0, PI * 2, 0, theta), c, M(0, o.y || 0, o.z || 0, -kantel, 0, 0, o.sx || 1, o.sy || 1, o.sz || 1));

function hoofd(c, blij) {
  const b = new Bak(), R = 0.44, h = c.hair, hd = donker(h, 0.82), w = c.chubby ? 1.07 : 1;
  b.bol('x', c.skin, 0, 0, 0, R * w, R, R, 24);
  for (const k of [-1, 1]) b.bol('x', c.skin, k * R * w, -0.03, 0, 0.09, 0.1, 0.07, 10);
  // gezicht
  for (const k of [-1, 1]) {
    if (blij) b.vorm('x', new THREE.TorusGeometry(0.07, 0.02, 6, 12, PI), '#2a2a2a', M(k * 0.15, 0.02, 0.41, 0, k * 0.35, 0));
    else {
      b.bol('x', '#2a2a2e', k * 0.15, 0.03, 0.4, 0.055, 0.075, 0.035, 12);
      b.bol('x', '#ffffff', k * 0.15 + 0.02, 0.06, 0.43, 0.02, 0.025, 0.012, 8);
    }
    b.bol('x', '#ff9c94', k * 0.25, -0.12, 0.345, 0.07, 0.05, 0.03, 10);
    b.staaf('x', c.beardDark || c.eyeliner ? '#2a1c14' : hd, [k * 0.09, 0.145, 0.415], [k * 0.21, 0.15, 0.37], 0.016, 0.012, 5);
    if (c.eyeliner) b.staaf('x', '#1a1012', [k * 0.09, 0.1, 0.43], [k * 0.23, 0.1, 0.375], 0.016, 0.01, 5);
  }
  b.bol('x', donker(c.skin, 0.9), 0, -0.05, 0.45, 0.045, 0.04, 0.04, 8);
  if (c.shortbeard) {
    const kl = c.beardDark ? h : donker(h, 0.92);
    b.vorm('x', new THREE.SphereGeometry(R * 1.03, 22, 10, 0, PI, PI * 0.63, PI * 0.33), kl, M(0, 0, 0, 0, 0, 0, w, 1, 1));
  }
  if (blij) { b.bol('x', '#8e2431', 0, -0.17, 0.4, 0.11, 0.085, 0.05, 12); b.bol('x', '#ff7f8c', 0, -0.21, 0.42, 0.06, 0.03, 0.035, 8); }
  else b.vorm('x', new THREE.TorusGeometry(0.1, 0.018, 6, 14, PI * 0.8), '#8e2431', M(0, -0.12, 0.425, 0.25, 0, PI + PI * 0.1));
  if (c.stache || c.shortbeard) for (const k of [-1, 1]) b.bol('x', c.stache || h, k * 0.06, -0.105, 0.445, 0.075, 0.026, 0.028, 8);
  if (c.earring) b.bol('x', '#ffd23f', R + 0.05, -0.13, 0.02, 0.04, 0.04, 0.04, 8);

  // haar
  const lok = (x, y, z, rx, ry, rz, k = h) => b.bol('x', k, x, y, z, rx, ry, rz, 12);
  // plukjes in de nek: dat is wat je tijdens de race het meest ziet
  const nek = (y, r, n = 5) => { for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 2; lok(Math.sin(a) * r, y - (i % 2) * 0.03, -Math.cos(a) * r, 0.1, 0.17, 0.08, i % 2 ? hd : h); } };
  switch (c.style) {
    case 'fringe':
      nek(-0.3, 0.38, 7);
      kap(b, h, R * 1.1, PI * 0.56, 0.42);
      lok(0, -0.1, -0.2, 0.42, 0.36, 0.28);
      for (let i = -3; i <= 3; i++) lok(i * 0.095, 0.21 - Math.abs(i) * 0.012, 0.37 - Math.abs(i) * 0.035, 0.065, 0.11, 0.05, i % 2 ? h : hd);
      break;
    case 'shortkid':
      nek(-0.12, 0.4);
      kap(b, h, R * 1.08, PI * 0.5, 0.5);
      lok(0.05, 0.45, 0.12, 0.13, 0.08, 0.16); lok(-0.1, 0.42, 0.2, 0.12, 0.06, 0.12, hd);
      break;
    case 'midpart':
      kap(b, h, R * 1.1, PI * 0.54, 0.45, { sx: w });
      for (const k of [-1, 1]) { lok(k * 0.22, 0.27, 0.27, 0.2, 0.13, 0.12); lok(k * 0.4, -0.12, 0.08, 0.12, 0.4, 0.2); lok(k * 0.36, -0.36, 0.04, 0.12, 0.2, 0.16, hd); }
      lok(0, -0.18, -0.24, 0.42, 0.46, 0.22);
      break;
    case 'sideswept':
      kap(b, h, R * 1.07, PI * 0.48, 0.5);
      lok(0.06, 0.4, 0.2, 0.32, 0.11, 0.2); lok(0.2, 0.36, 0.28, 0.18, 0.1, 0.13, donker(h, 1.5)); lok(-0.2, 0.33, 0.24, 0.14, 0.08, 0.12);
      break;
    case 'bob':
      kap(b, h, R * 1.13, PI * 0.58, 0.4);
      for (const k of [-1, 1]) lok(k * 0.41, -0.12, 0.02, 0.11, 0.3, 0.26);
      lok(0, -0.1, -0.2, 0.46, 0.34, 0.3); lok(-0.12, 0.3, 0.27, 0.27, 0.1, 0.12, hd);
      break;
    case 'tucked':
      kap(b, h, R * 1.09, PI * 0.52, 0.5);
      lok(0, -0.14, -0.22, 0.44, 0.34, 0.26); lok(0.1, 0.37, 0.2, 0.26, 0.09, 0.15, hd);
      break;
    case 'bunpart':
      kap(b, h, R * 1.08, PI * 0.52, 0.45);
      lok(0, 0.53, -0.08, 0.2, 0.18, 0.2); lok(0, 0.42, -0.06, 0.14, 0.05, 0.14, hd);
      for (const k of [-1, 1]) lok(k * 0.2, 0.3, 0.25, 0.19, 0.1, 0.11);
      break;
    case 'pigtails':
      kap(b, h, R * 1.09, PI * 0.54, 0.42);
      for (const k of [-1, 1]) { lok(k * 0.55, -0.02, -0.05, 0.14, 0.24, 0.14); lok(k * 0.6, -0.24, -0.06, 0.1, 0.14, 0.1, hd); lok(k * 0.47, 0.13, -0.04, 0.07, 0.07, 0.07, '#ff4fa0'); }
      lok(0.05, 0.3, 0.28, 0.26, 0.1, 0.1);
      break;
    case 'curly': case 'tightcurls': {
      const q = c.style === 'curly' ? 0.15 : 0.105, n = c.style === 'curly' ? 34 : 60;
      kap(b, h, R * 1.03, PI * 0.5, 0.5);
      for (let i = 0; i < n; i++) {
        const y = 1 - (i / n) * 1.25, a = i * 2.39996, s = Math.sqrt(Math.max(0, 1 - y * y));
        const p = V(Math.cos(a) * s, y, Math.sin(a) * s).applyAxisAngle(V(1, 0, 0), -0.45).multiplyScalar(R * 1.03);
        lok(p.x, p.y, p.z, q, q, q, i % 3 ? h : hd);
      }
      break;
    }
    case 'buzz': kap(b, h, R * 1.025, PI * 0.5, 0.5, { sx: w }); break;
    default: kap(b, h, R * 1.08, PI * 0.5, 0.5, { sx: w }); lok(0.04, 0.38, 0.2, 0.24, 0.07, 0.13, hd);
  }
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
  const schaal = klein ? 0.86 : 1.02;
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
  tb.bol('x', c.color, 0, 0.24, 0, breed, 0.34, breed * 0.85, 18); tb.bol('x', c.color, 0, 0.42, 0, breed * 0.92, 0.16, breed * 0.75, 16); tb.bol('x', broek, 0, 0.0, 0, breed * 0.95, 0.14, breed * 0.9, 14);
  tb.vorm('x', new THREE.TorusGeometry(breed * 0.98, 0.03, 6, 22).rotateX(PI / 2), '#ffffff', M(0, 0.22, 0, 0, 0, 0, 1, 1, 0.87));
  if (klein) { tb.blok('x', '#ffd23f', 0, 0.12, -breed * 0.95, 0.3, 0.32, 0.16); tb.blok('x', '#ff8c1a', 0, 0.14, -breed * 0.95 - 0.09, 0.2, 0.14, 0.05); }
  buik.add(maak(tb));
  const kop = new THREE.Group(); kop.position.set(0, 0.56, 0); buik.add(kop);
  const gewoon = maak(hoofd(c, false)), blij = maak(hoofd(c, true));
  for (const m of [gewoon, blij]) { m.position.y = 0.34; m.scale.setScalar(klein ? 1.04 : 0.95); kop.add(m); }
  blij.visible = false;
  kop.userData.x = -helling; kop.rotation.x = -helling;

  // armen
  const L = id === 'papa' ? 0.62 : 0.56;
  const armG = new Bak().staaf('x', c.color, [0, 0, 0], [0, L * 0.5, 0], 0.08, 0.07, 10).staaf('x', c.skin, [0, L * 0.5, 0], [0, L, 0], 0.06, 0.05, 8).bol('x', c.skin, 0, L, 0, 0.075, 0.075, 0.075, 8);
  const armen = [-1, 1].map((k) => { const a = maak(armG); a.position.set(k * breed * 0.95, 0.44, 0.02); buik.add(a); return { k, a }; });

  // zeepbel als schild
  const bel = new THREE.Mesh(new THREE.SphereGeometry(1.35, 24, 16), new THREE.MeshStandardMaterial({ color: '#bfefff', transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.5, emissive: '#7fd6ff', emissiveIntensity: 0.35, depthWrite: false }));
  bel.position.y = 1.05; bel.visible = false; g.add(bel);

  const up = V(0, 1, 0), q = new THREE.Quaternion(), va = V(), vb = V();
  const zetStaaf = (m, a, b) => { va.copy(b).sub(a); const l = va.length(); m.position.copy(a); m.quaternion.setFromUnitVectors(up, va.divideScalar(l)); m.scale.set(1, l, 1); };
  const DIJ = 0.44, SCHEEN = 0.46;
  let trap = Math.random() * 6;
  const grip = id === 'papa' ? V(0.25, 1.13, 0.46) : V(0.3, 1.2, 0.27);

  return {
    g, leun, bel, id,
    // t: tijd, afstand per beeld, stuur: -1..1, juich: 0..1
    beweeg({ t, dt, v, leunen = 0, kijk = 0, juich = 0, lucht = false }) {
      wg.rotation.x += (v * dt) / (WIEL * schaal); w2.rotation.x = wg.rotation.x;
      if (!lucht) trap += clamp(v, 0, 22) * dt * 0.62;
      crank.rotation.x = trap;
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
