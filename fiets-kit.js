// Bouwdoos voor de 3D-race: blokken, daken, bogen en texturen.
// Alles wat stilstaat wordt samengevoegd tot enkele grote meshes, zodat een
// gewone laptop of tv het ook met meerdere beelden tegelijk vlot kan tekenen.
import * as THREE from './vendor/three.min.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// vaste "toevalsgetallen", zodat het dorp er elke keer hetzelfde uitziet
export function dobbel(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const kleurCache = new Map();
export function kleur(c) {
  if (c instanceof THREE.Color) return c;
  if (!kleurCache.has(c)) kleurCache.set(c, new THREE.Color(c));
  return kleurCache.get(c);
}

export const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));

/* ------------------------------------------------------------ de bak */
// Verzamelt vormen per materiaal en maakt er op het einde één mesh per materiaal van.
export class Bak {
  constructor() {
    this.delen = {};
    this.stapel = [new THREE.Matrix4()];
  }
  get basis() { return this.stapel[this.stapel.length - 1]; }
  binnen(matrix, fn) {
    this.stapel.push(this.basis.clone().multiply(matrix));
    fn();
    this.stapel.pop();
  }
  // geo toevoegen; kleurFn(x, y, z) mag een kleur per punt geven
  vorm(mat, geo, c, matrix, kleurFn) {
    const d = (this.delen[mat] ||= { pos: [], nor: [], uv: [], col: [], idx: [] });
    const m = matrix ? this.basis.clone().multiply(matrix) : this.basis;
    const spiegel = m.determinant() < 0;
    const e = m.elements;
    const n3 = nm(m);
    const p = geo.attributes.position, n = geo.attributes.normal, u = geo.attributes.uv;
    const start = d.pos.length / 3;
    const k = c != null ? kleur(c) : null;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      d.pos.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
      const a = n.getX(i), b = n.getY(i), g = n.getZ(i);
      let nx = n3[0] * a + n3[3] * b + n3[6] * g, ny = n3[1] * a + n3[4] * b + n3[7] * g, nz = n3[2] * a + n3[5] * b + n3[8] * g;
      const l = Math.hypot(nx, ny, nz) || 1;
      d.nor.push(nx / l, ny / l, nz / l);
      d.uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);
      const q = kleurFn ? kleurFn(x, y, z) : k;
      d.col.push(q.r, q.g, q.b);
    }
    const ix = geo.index;
    const cnt = ix ? ix.count : p.count;
    for (let i = 0; i < cnt; i += 3) {
      const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, g = ix ? ix.getX(i + 2) : i + 2;
      if (spiegel) d.idx.push(start + a, start + g, start + b);
      else d.idx.push(start + a, start + b, start + g);
    }
    return this;
  }
  // blok met onderkant op y, uv in meter (voor baksteen)
  blok(mat, c, x, y, z, w, h, d, o = {}) {
    return this.vorm(mat, blokGeo(w, h, d), null, M(x, y + h / 2, z, o.rx || 0, o.ry || 0, o.rz || 0), donkerOnder(c, h, o.voet));
  }
  bol(mat, c, x, y, z, rx, ry = rx, rz = rx, seg = 12) {
    return this.vorm(mat, bolGeo(seg), c, M(x, y, z, 0, 0, 0, rx, ry, rz));
  }
  buis(mat, c, x, y, z, r0, r1, h, seg = 10) {
    return this.vorm(mat, new THREE.CylinderGeometry(r1, r0, h, seg), c, M(x, y + h / 2, z));
  }
  // staaf van punt a naar punt b
  staaf(mat, c, a, b, r, r2 = r, seg = 8) {
    const A = V(...a), B = V(...b), dir = B.clone().sub(A), len = dir.length();
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.normalize());
    const m = new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, V(1, 1, 1));
    return this.vorm(mat, new THREE.CylinderGeometry(r2, r, len, seg), c, m);
  }
  // vlakke vorm (punten in x,y) met dikte d naar achter
  plaat(mat, c, punten, z, d) {
    const s = punten instanceof THREE.Shape ? punten : veelhoek(punten);
    return this.vorm(mat, new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 8 }), c, M(0, 0, z - d));
  }
  // zadeldak, nok evenwijdig met de gevel (x); y = onderkant dak
  zadeldak(x, y, z, w, d, h, dak, muur, o = {}) {
    const mat = o.mat || 'pan';
    if (muur) this.vorm(o.muurMat || 'steen', prismaGeo(w, d, h), muur, M(x, y, z));
    const a = Math.atan2(h, d / 2), over = o.over ?? 0.35, L = Math.hypot(h, d / 2) + over;
    for (const s of [1, -1]) {
      const mz = z + s * (d / 4 + (over / 2) * Math.cos(a)), my = y + h / 2 - (over / 2) * Math.sin(a);
      this.vorm(mat, blokGeo(w + 0.4, 0.16, L), dak, M(x, my + 0.08 * Math.cos(a), mz + s * 0.08 * Math.sin(a), s * a));
    }
    this.blok('vlak', donker(dak, 0.8), x, y + h, z, w + 0.42, 0.16, 0.3);
    return this;
  }
  // vierzijdig spits of schilddak
  piramide(mat, c, x, y, z, w, d, h) {
    return this.vorm(mat, new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4), c, M(x, y + h / 2, z, 0, 0, 0, w, h, d));
  }
  bouw(mats, { schaduw = true } = {}) {
    const g = new THREE.Group();
    for (const [mat, d] of Object.entries(this.delen)) {
      const mesh = new THREE.Mesh(this.geo(mat), mats[mat]);
      mesh.castShadow = schaduw;
      mesh.receiveShadow = true;
      g.add(mesh);
    }
    return g;
  }
  geo(mat) {
    const d = this.delen[mat];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(d.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(d.nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(d.uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(d.col, 3));
    geo.setIndex(d.idx);
    geo.computeBoundingSphere();
    return geo;
  }
}
// normaalmatrix (inverse getransponeerd) als 9 getallen
function nm(m) {
  const e = m.clone().invert().transpose().elements;
  return [e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10]];
}

export function donker(c, f = 0.75) { return kleur(c).clone().multiplyScalar(f); }
function donkerOnder(c, h, voet = h > 2) {
  const k = kleur(c);
  if (!voet) return () => k;
  const o = k.clone().multiplyScalar(0.7);
  return (x, y) => (y < 0 ? o : k);
}

/* ------------------------------------------------------------ vormen */
const bollen = {};
export function bolGeo(seg = 12) { return (bollen[seg] ||= new THREE.SphereGeometry(1, seg, Math.max(6, Math.round(seg * 0.7)))); }
export function veelhoek(p) {
  const s = new THREE.Shape();
  p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
}
// raam of poort met ronde of spitse boog
export function boog(w, h, spits = false) {
  const s = new THREE.Shape(), r = w / 2;
  s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r);
  if (spits) { s.quadraticCurveTo(r, h - r * 0.2, 0, h + r * 0.4); s.quadraticCurveTo(-r, h - r * 0.2, -r, h - r); }
  else s.absarc(0, h - r, r, 0, Math.PI, false);
  s.closePath();
  return s;
}
function maakGeo(pos, nor, uv, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
function blokGeo(w, h, d) {
  const pos = [], nor = [], uv = [], idx = [];
  const vlak = (n, u, v, un, vn) => {
    const s = pos.length / 3;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      for (let k = 0; k < 3; k++) pos.push(n[k] + u[k] * a + v[k] * b);
      const l = Math.hypot(...n) || 1;
      nor.push(n[0] / l, n[1] / l, n[2] / l);
      uv.push(((a + 1) / 2) * un, ((b + 1) / 2) * vn);
    }
    idx.push(s, s + 1, s + 2, s, s + 2, s + 3);
  };
  const x = w / 2, y = h / 2, z = d / 2;
  vlak([0, 0, z], [x, 0, 0], [0, y, 0], w, h);
  vlak([0, 0, -z], [-x, 0, 0], [0, y, 0], w, h);
  vlak([x, 0, 0], [0, 0, -z], [0, y, 0], d, h);
  vlak([-x, 0, 0], [0, 0, z], [0, y, 0], d, h);
  vlak([0, y, 0], [x, 0, 0], [0, 0, -z], w, d);
  vlak([0, -y, 0], [x, 0, 0], [0, 0, z], w, d);
  return maakGeo(pos, nor, uv, idx);
}
function prismaGeo(w, d, h) {
  const x = w / 2, z = d / 2, l = Math.hypot(h, z), ny = z / l, nz = h / l;
  const pos = [], nor = [], uv = [], idx = [];
  const f = (pts, n) => {
    const s = pos.length / 3;
    for (const p of pts) { pos.push(...p); nor.push(...n); uv.push(Math.abs(n[0]) > 0.5 ? p[2] : p[0], p[1]); }
    idx.push(s, s + 1, s + 2);
    if (pts.length === 4) idx.push(s, s + 2, s + 3);
  };
  f([[x, 0, z], [x, 0, -z], [x, h, 0]], [1, 0, 0]);
  f([[-x, 0, -z], [-x, 0, z], [-x, h, 0]], [-1, 0, 0]);
  f([[-x, 0, z], [x, 0, z], [x, h, 0], [-x, h, 0]], [0, ny, nz]);
  f([[x, 0, -z], [-x, 0, -z], [-x, h, 0], [x, h, 0]], [0, ny, -nz]);
  return maakGeo(pos, nor, uv, idx);
}

/* ------------------------------------------------------------ texturen */
export function doek(w, h, teken, { herhaal = null, srgb = true, aniso = 8 } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  teken(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (herhaal) t.repeat.set(...herhaal);
  t.anisotropy = aniso;
  return t;
}
const grijs = (v) => `rgb(${v | 0},${v | 0},${v | 0})`;

export function maakMaterialen() {
  const r = dobbel(7);
  const steen = doek(256, 256, (g, w, h) => {
    g.fillStyle = grijs(196); g.fillRect(0, 0, w, h);
    const rij = h / 20, bw = w / 8;
    for (let y = 0; y < 20; y++) for (let x = -1; x < 8; x++) {
      g.fillStyle = grijs(222 + r() * 33);
      g.fillRect(x * bw + (y % 2 ? bw / 2 : 0) + 1, y * rij + 1, bw - 2, rij - 2);
    }
  }, { herhaal: [0.5, 0.5] });
  const pan = doek(256, 256, (g, w, h) => {
    g.fillStyle = grijs(150); g.fillRect(0, 0, w, h);
    const rij = h / 6, bw = w / 6;
    for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
      const v = 205 + r() * 50;
      const gr = g.createLinearGradient(0, y * rij, 0, (y + 1) * rij);
      gr.addColorStop(0, grijs(v * 0.72)); gr.addColorStop(0.35, grijs(v)); gr.addColorStop(1, grijs(v));
      g.fillStyle = gr;
      g.beginPath(); g.roundRect(x * bw + 1, y * rij - 6, bw - 2, rij + 4, 9); g.fill();
    }
  }, { herhaal: [0.5, 0.5] });
  const L = (o) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
  return {
    vlak: L(),
    steen: L({ map: steen }),
    pan: L({ map: pan }),
    glas: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, metalness: 0.35, emissive: '#27405c', emissiveIntensity: 0.55 }),
    dubbel: L({ side: THREE.DoubleSide }),
    goud: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.4, emissive: '#8a5a00', emissiveIntensity: 0.4 }),
  };
}
