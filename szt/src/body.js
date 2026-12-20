// Corpos procedurais mais orgânicos (costas e braço) + material de pele com tatuagem.
import * as THREE from 'three';

const g = (x, c, w) => Math.exp(-Math.pow((x - c) / w, 2));
const sstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Costas (dorsal): coluna, eretores, escápulas, trapézio, deltoides, dorsais. */
export function backGeometry() {
  const W = 220, H = 320;
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= H; j++) {
    const v = j / H; // 0 cintura → 1 pescoço
    const y = (v - 0.5) * 3.3;
    for (let i = 0; i <= W; i++) {
      const u = (i / W) * 2 - 1;
      const th = u * 1.2;
      // silhueta do tronco: cintura estreita, dorsais abrindo, ombros largos
      const rx = 0.95 + 0.32 * sstep(0.08, 0.72, v) + 0.22 * sstep(0.7, 0.92, v) - 0.2 * sstep(0.96, 1, v);
      const rz = 0.5 + 0.12 * sstep(0.15, 0.7, v) - 0.1 * sstep(0.93, 1, v);
      let x = rx * Math.sin(th);
      let z = rz * Math.cos(th);
      const nx = Math.sin(th) / rx, nz = Math.cos(th) / rz;
      const nl = Math.hypot(nx, nz);
      const ax = x, ay = v;
      let d = 0;
      // sulco da coluna + vértebras
      const spine = g(ax, 0, 0.045) * (0.6 + 0.4 * sstep(0.0, 0.9, v));
      d -= 0.05 * spine * (1 + 0.25 * Math.cos(v * 70));
      // eretores da espinha (lombar)
      d += 0.055 * g(Math.abs(ax), 0.17, 0.1) * (1 - sstep(0.45, 0.75, v)) * sstep(0.0, 0.12, v);
      // escápulas
      for (const s of [-1, 1]) {
        const sx = s * 0.46;
        d += 0.075 * Math.exp(-(Math.pow(ax - sx, 2) / 0.05 + Math.pow(ay - 0.69, 2) / 0.012));
        // espinha da escápula (crista diagonal)
        const t = (ax - s * 0.14) * s;
        d += 0.03 * g(ay - 0.74 - t * 0.18, 0, 0.025) * sstep(0.1, 0.25, t) * (1 - sstep(0.5, 0.7, t));
        // dorsal / redondo
        d += 0.04 * Math.exp(-(Math.pow(ax - s * 0.78, 2) / 0.07 + Math.pow(ay - 0.5, 2) / 0.03));
        // deltoide
        d += 0.11 * Math.exp(-(Math.pow(ax - s * 1.18, 2) / 0.07 + Math.pow(ay - 0.86, 2) / 0.015));
      }
      // trapézio
      d += 0.06 * Math.exp(-(Math.pow(ax / 0.38, 2) + Math.pow((ay - 0.93) / 0.09, 2)));
      // ruído orgânico baixo
      d += 0.006 * Math.sin(ax * 9 + ay * 7) * Math.cos(ay * 11 - ax * 5);
      x += (nx / nl) * d;
      z += (nz / nl) * d;
      pos.push(x, y, z);
      uv.push(i / W, v);
    }
  }
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const a = j * (W + 1) + i, b = a + 1, c = a + W + 1, e = c + 1;
      idx.push(a, c, b, b, c, e);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** Braço com seção elíptica, curva leve e músculos (deltoide, bíceps, antebraço). */
export function armGeometry() {
  const A = 200, S = 280;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.22, -2.5, 0.05),
    new THREE.Vector3(0.1, -1.25, 0.1),
    new THREE.Vector3(-0.03, -0.15, 0.0),
    new THREE.Vector3(-0.08, 1.0, -0.04),
    new THREE.Vector3(0.0, 2.4, 0.0),
  ]);
  const frames = curve.computeFrenetFrames(S, false);
  const pos = [], uv = [], idx = [];
  for (let s = 0; s <= S; s++) {
    const v = s / S; // 0 punho → 1 ombro
    const c = curve.getPoint(v);
    const N = frames.normals[s], B = frames.binormals[s];
    // largura (rx) e profundidade (ry)
    const rx = 1.18 * (0.3 + 0.2 * g(v, 0.26, 0.17) + 0.05 * sstep(0.35, 0.5, v) * (1 - sstep(0.5, 0.58, v)) + 0.2 * sstep(0.45, 0.78, v) + 0.1 * g(v, 0.9, 0.12));
    const ry = 1.18 * (0.24 + 0.17 * g(v, 0.26, 0.16) + 0.02 + 0.22 * sstep(0.45, 0.78, v) + 0.09 * g(v, 0.9, 0.12));
    for (let a = 0; a <= A; a++) {
      const t = (a / A) * Math.PI * 2;
      let r = 1;
      // bíceps (frente) e tríceps (trás), braquiorradial
      r += 0.1 * g(Math.atan2(Math.sin(t), Math.cos(t)) - 1.5708, 0, 0.7) * g(v, 0.7, 0.13);
      r += 0.07 * g(Math.atan2(Math.sin(t + 1.5708), Math.cos(t + 1.5708)), 0, 0.8) * g(v, 0.72, 0.15);
      r += 0.05 * g(Math.atan2(Math.sin(t - 0.6), Math.cos(t - 0.6)), 0, 0.5) * g(v, 0.22, 0.1);
      r += 0.012 * Math.sin(t * 3 + v * 14);
      pos.push(
        c.x + (N.x * Math.cos(t) * rx + B.x * Math.sin(t) * ry) * r,
        c.y + (N.y * Math.cos(t) * rx + B.y * Math.sin(t) * ry) * r,
        c.z + (N.z * Math.cos(t) * rx + B.z * Math.sin(t) * ry) * r
      );
      uv.push(a / A, v);
    }
  }
  for (let s = 0; s < S; s++)
    for (let a = 0; a < A; a++) {
      const p = s * (A + 1) + a, q = p + 1, r = p + A + 1, w = r + 1;
      idx.push(p, q, r, q, w, r);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // costura sem linha: iguala as normais da primeira e da última coluna
  const n = geo.attributes.normal;
  for (let s = 0; s <= S; s++) {
    const i0 = s * (A + 1), i1 = i0 + A;
    const x = n.getX(i0) + n.getX(i1), y = n.getY(i0) + n.getY(i1), z = n.getZ(i0) + n.getZ(i1);
    const l = Math.hypot(x, y, z) || 1;
    n.setXYZ(i0, x / l, y / l, z / l);
    n.setXYZ(i1, x / l, y / l, z / l);
  }
  return geo;
}

const VERT = /* glsl */ `
varying vec2 vUv; varying vec3 vN; varying vec3 vP;
void main(){
  vUv = uv;
  vN = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vP = mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uMap; uniform float uReveal; uniform vec3 uSkin; uniform float uFadeY; uniform float uFadeX;
varying vec2 vUv; varying vec3 vN; varying vec3 vP;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
}
vec3 perturb(vec3 p, vec3 n, float h){
  vec3 dpdx = dFdx(p), dpdy = dFdy(p);
  float dhx = dFdx(h), dhy = dFdy(h);
  vec3 r1 = cross(dpdy, n), r2 = cross(n, dpdx);
  float det = dot(dpdx, r1);
  vec3 grad = sign(det) * (dhx * r1 + dhy * r2);
  return normalize(abs(det) * n - grad);
}
void main(){
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  // poros e micro-relevo da pele
  float pores = vnoise(vUv * vec2(240.0, 320.0));
  float skinH = pores * 0.0016 + vnoise(vUv * vec2(60.0, 80.0)) * 0.0008;
  N = perturb(vP, N, skinH * 1.6);
  vec3 V = normalize(-vP);

  vec3 Lk = normalize(vec3(-0.5, 0.7, 0.8));
  vec3 Lr = normalize(vec3(0.8, 0.2, -0.6));
  float wrap = clamp((dot(N, Lk) + 0.12) / 1.12, 0.0, 1.0);
  wrap = pow(wrap, 1.25);
  float rim = pow(1.0 - max(dot(N, V), 0.0), 2.4);

  // pele: luz suave com sombra avermelhada (sub-superfície barata)
  vec3 lit = uSkin;
  vec3 shade = uSkin * vec3(0.2, 0.085, 0.075);
  vec3 skin = mix(shade, lit, wrap);
  skin *= 0.92 + 0.16 * vnoise(vUv * vec2(9.0, 12.0));              // manchas de tom
  skin = mix(skin, skin * vec3(1.06, 0.9, 0.86), vnoise(vUv * vec2(26.0, 34.0)) * 0.35);
  float ndh = max(dot(N, normalize(Lk + V)), 0.0);
  float sheen = pow(ndh, 22.0) * 0.16 + pow(ndh, 6.0) * 0.04;
  skin += sheen;
  skin += vec3(0.35, 0.42, 0.6) * max(dot(N, Lr), 0.0) * rim * 0.5;  // luz de recorte fria

  // tatuagem
  float h = vUv.y;
  float rev = 1.0 - smoothstep(uReveal - 0.012, uReveal, 1.0 - h);
  float ink = (1.0 - texture2D(uMap, vUv, 0.4).r) * rev;
  float halo = 1.0 - texture2D(uMap, vUv, 6.0).r;
  float fresh = smoothstep(uReveal - 0.15, uReveal, 1.0 - h) * rev;
  skin = mix(skin, skin * vec3(1.08, 0.7, 0.66), fresh * halo * 0.85);   // pele irritada
  vec3 inkCol = skin * vec3(0.07, 0.075, 0.095) + sheen * 0.6;           // tinta absorve a luz, a pele continua visível
  vec3 col = mix(skin, inkCol, ink * 0.97);
  float needle = smoothstep(0.010, 0.0, abs((1.0 - h) - uReveal)) * step(0.0005, uReveal) * step(uReveal, 0.9995);
  col += vec3(1.0, 0.3, 0.25) * needle * 0.55;

  // recorte suave (peça emerge do escuro)
  float edge = 1.0;
  if (uFadeY > 0.0) edge = smoothstep(0.0, uFadeY, vUv.y) * smoothstep(1.0, 1.0 - uFadeY, vUv.y);
  if (uFadeX > 0.0) edge *= smoothstep(0.0, uFadeX, vUv.x) * smoothstep(1.0, 1.0 - uFadeX, vUv.x);
  gl_FragColor = vec4(col, edge);
}`;

export function skinMaterial(tex, skin = [0.66, 0.46, 0.36], fadeY = 0.08, fadeX = 0.0) {
  return new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: {
      uMap: { value: tex },
      uReveal: { value: 0 },
      uSkin: { value: new THREE.Vector3(...skin) },
      uFadeY: { value: fadeY },
      uFadeX: { value: fadeX },
    },
  });
}
