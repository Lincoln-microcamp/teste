// Corpo humano (malha-base MakeHuman, CC0) com pele e tatuagem projetada nas costas.
import * as THREE from 'three';
import posB64 from './assets/body_pos.bin';
import idxB64 from './assets/body_idx.bin';

const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;

export function humanGeometry() {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b64(posB64)), 3));
  geo.setIndex(new THREE.BufferAttribute(new Uint16Array(b64(idxB64)), 1));
  geo.computeVertexNormals();
  sculptBack(geo);
  geo.computeVertexNormals();
  return geo;
}

const gz = (v, c, w) => Math.exp(-Math.pow((v - c) / w, 2));
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Realça a anatomia das costas (unidades do modelo ≈ decímetros; o corpo olha para +z).
function sculptBack(geo) {
  const P = geo.attributes.position, N = geo.attributes.normal;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    const back = ss(0.15, 0.6, -N.getZ(i));
    if (back <= 0 || y < 1.6 || y > 6.4) continue;
    const ax = Math.abs(x), sx = Math.sign(x) || 1;
    let d = 0;
    d -= 0.075 * gz(x, 0, 0.13) * ss(1.8, 3.0, y) * (1 + 0.2 * Math.cos(y * 16));        // sulco da coluna
    d += 0.07 * gz(ax, 0.55, 0.3) * ss(1.6, 2.6, y) * (1 - ss(3.6, 4.4, y));              // eretores
    d += 0.13 * Math.exp(-(Math.pow(ax - 1.25, 2) / 0.22 + Math.pow(y - 4.55, 2) / 0.55)); // escápulas
    d += 0.05 * gz(y - 5.0 - (ax - 0.5) * 0.18, 0, 0.12) * ss(0.4, 0.8, ax) * (1 - ss(1.6, 2.0, ax)); // espinha da escápula
    d += 0.09 * Math.exp(-(Math.pow(x / 0.9, 2) + Math.pow((y - 5.75) / 0.42, 2)));        // trapézio
    d += 0.06 * Math.exp(-(Math.pow(ax - 1.75, 2) / 0.25 + Math.pow(y - 3.5, 2) / 0.8));   // dorsais
    d += 0.03 * Math.sin(x * 5 + y * 4) * Math.cos(y * 6 - x * 3);                         // micro-irregularidade
    d *= back;
    P.setXYZ(i, x - sx * 0, y, z - d);
  }
  P.needsUpdate = true;
}

const VERT = /* glsl */ `
varying vec3 vO; varying vec3 vNo; varying vec3 vN; varying vec3 vP;
void main(){
  vO = position; vNo = normal;
  vN = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vP = mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uMap; uniform float uReveal; uniform vec3 uSkin;
uniform vec4 uBox;      // minX, maxX, minY, maxY da projeção do desenho (espaço do objeto)
uniform vec2 uCrop;     // yBaixo, yCima: recorte do corpo
varying vec3 vO; varying vec3 vNo; varying vec3 vN; varying vec3 vP;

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
  vec2 q = vO.xy;                                      // coordenadas p/ ruído da pele
  float skinH = vnoise(q * 30.0) * 0.0009 + vnoise(q * 9.0) * 0.0005;
  N = perturb(vP, N, skinH * 1.6);
  vec3 V = normalize(-vP);

  vec3 Lk = normalize(vec3(-0.55, 0.75, 0.7));
  vec3 Lr = normalize(vec3(0.85, 0.25, -0.5));
  float wrap = clamp((dot(N, Lk) + 0.15) / 1.15, 0.0, 1.0);
  wrap = pow(wrap, 1.2);
  float rim = pow(1.0 - max(dot(N, V), 0.0), 2.4);

  vec3 skin = mix(uSkin * vec3(0.20, 0.085, 0.075), uSkin, wrap);
  skin *= 0.93 + 0.14 * vnoise(q * 2.2);
  skin = mix(skin, skin * vec3(1.06, 0.9, 0.86), vnoise(q * 5.0 + 7.0) * 0.35);
  float ndh = max(dot(N, normalize(Lk + V)), 0.0);
  float sheen = pow(ndh, 22.0) * 0.14 + pow(ndh, 6.0) * 0.035;
  skin += sheen;
  skin += vec3(0.35, 0.42, 0.6) * max(dot(N, Lr), 0.0) * rim * 0.55;

  // tatuagem: projeção plana pelas costas (z do objeto = frente do corpo)
  vec2 uv = vec2(1.0 - (vO.x - uBox.x) / (uBox.y - uBox.x), (vO.y - uBox.z) / (uBox.w - uBox.z));
  float facing = smoothstep(0.12, 0.6, -vNo.z);
  float inBox = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
  float depth = 1.0 - uv.y;                           // 0 no topo (pescoço) → 1 embaixo
  float rev = 1.0 - smoothstep(uReveal - 0.012, uReveal, depth);
  float ink = (1.0 - texture2D(uMap, uv, 0.4).r) * rev * facing * inBox;
  float halo = (1.0 - texture2D(uMap, uv, 6.0).r) * facing * inBox;
  float fresh = smoothstep(uReveal - 0.15, uReveal, depth) * rev;
  skin = mix(skin, skin * vec3(1.08, 0.7, 0.66), fresh * halo * 0.85);
  vec3 inkCol = skin * vec3(0.07, 0.075, 0.095) + sheen * 0.6;
  vec3 col = mix(skin, inkCol, ink * 0.97);
  float needle = smoothstep(0.010, 0.0, abs(depth - uReveal)) * step(0.0005, uReveal) * step(uReveal, 0.9995) * facing * inBox;
  col += vec3(1.0, 0.3, 0.25) * needle * 0.55;

  float a = smoothstep(uCrop.x, uCrop.x + 1.1, vO.y) * (1.0 - smoothstep(uCrop.y - 0.28, uCrop.y, vO.y));
  gl_FragColor = vec4(col, a);
}`;

export function humanMaterial(tex, skin = [0.66, 0.46, 0.36]) {
  return new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: {
      uMap: { value: tex },
      uReveal: { value: 0 },
      uSkin: { value: new THREE.Vector3(...skin) },
      uBox: { value: new THREE.Vector4(-4.4, 4.4, 1.4, 6.5) },
      uCrop: { value: new THREE.Vector2(0.9, 6.62) },
    },
  });
}
