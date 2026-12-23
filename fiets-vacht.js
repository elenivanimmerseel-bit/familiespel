// Zachte vacht voor de schapen en de konijnen. De vacht bestaat uit dunne schillen boven elkaar:
// in elke schil blijven alleen de puntjes van de haren staan, zodat je echte haren ziet.
import * as THREE from './vendor/three.min.js';
import { Bak } from './fiets-kit.js';

// lagen: aantal schillen, lengte: haarlengte, dicht: haren per eenheid
export function vachtMateriaal(tijd, { lagen, lengte, dicht }) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = tijd;
    s.vertexShader = 'uniform float uT; varying vec3 vP; varying float vH;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vH = float(gl_InstanceID % ${lagen}) / ${(lagen - 1).toFixed(1)};
      vP = position * ${dicht.toFixed(2)};
      float plukje = .72 + .28 * sin(position.x * 5.1 + position.y * 3.7) * sin(position.z * 4.3 - position.y * 2.9);
      vec3 waai = vec3(sin(uT * 1.7 + position.y * 1.5) * .22, -.55, cos(uT * 1.3 + position.x) * .16);
      transformed += (normal * vH + waai * vH * vH) * ${lengte.toFixed(3)} * plukje;`);
    s.fragmentShader = `varying vec3 vP; varying float vH;
      vec3 gooi(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
      ` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 cel = floor(vP), rg = gooi(cel);
      if (vH > .01) {
        float weg = length(fract(vP) - .5 - (rg - .5) * .35);
        if (rg.x < vH * .8 || weg > .62 * (1. - vH * .72)) discard;
      }
      diffuseColor.rgb *= mix(.5, 1.22, vH) * (.88 + .24 * rg.y);`)
      .replace('#include <opaque_fragment>', `float randje = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.5);
      outgoingLight += diffuseColor.rgb * randje * .75;
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `vacht${lagen}-${lengte}-${dicht}`;
  m.lagen = lagen;
  return m;
}

/* Een groep dieren met vacht. `lijf` bouwt wat haar krijgt, `rest` de gladde delen.
   zet(lijst): matrices van de dieren die je nu nodig hebt. */
export function kudde(scene, mats, tijd, aantal, haar, lijf, rest) {
  const mat = vachtMateriaal(tijd, haar), K = haar.lagen, l = new Bak(), b = new Bak();
  lijf(l); rest(b);
  const V = new THREE.InstancedMesh(l.geo('x'), mat, aantal * K), B = new THREE.InstancedMesh(b.geo('x'), mats.vlak, aantal);
  V.frustumCulled = B.frustumCulled = false; V.receiveShadow = B.castShadow = true; scene.add(V, B);
  return (lijst) => {
    lijst.forEach((m, i) => { B.setMatrixAt(i, m); for (let k = 0; k < K; k++) V.setMatrixAt(i * K + k, m); });
    B.count = lijst.length; V.count = lijst.length * K;
    V.instanceMatrix.needsUpdate = B.instanceMatrix.needsUpdate = true;
  };
}
