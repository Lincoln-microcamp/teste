import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { drawTexture } from './ornament.js';

const VERT = /* glsl */ `
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main(){
  vUv = uv;
  vN = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vV = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uMap; uniform float uReveal;
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){
  vec3 N = normalize(vN); vec3 V = normalize(vV);
  vec3 L = normalize(vec3(-0.55, 0.65, 0.75));
  float diff = smoothstep(-0.35, 1.0, dot(N, L));
  float rim = pow(1.0 - max(dot(N, V), 0.0), 2.6);
  float h = 1.0 - vUv.y;                       // 0 = topo, 1 = base
  float rev = 1.0 - smoothstep(uReveal - 0.012, uReveal, h);
  float ink = (1.0 - texture2D(uMap, vUv).r) * rev;
  float halo = 1.0 - texture2D(uMap, vUv, 6.0).r;
  float fresh = smoothstep(uReveal - 0.16, uReveal, h) * rev;

  vec3 skin = mix(vec3(0.06, 0.065, 0.08), vec3(0.80, 0.78, 0.76), diff);
  skin += (hash(vUv * vec2(900.0, 1400.0)) - 0.5) * 0.035;
  skin = mix(skin, skin * vec3(1.0, 0.62, 0.6) + vec3(0.12, 0.0, 0.0), fresh * halo * 0.9);

  vec3 R = reflect(-L, N);
  float spec = pow(max(dot(R, V), 0.0), 28.0);
  vec3 inkCol = vec3(0.015) + vec3(0.5) * spec * 0.55 + vec3(0.12, 0.12, 0.14) * rim * 0.6;

  vec3 col = mix(skin, inkCol, ink);
  col += vec3(0.5, 0.55, 0.7) * rim * 0.35 * (1.0 - ink);
  float needle = smoothstep(0.012, 0.0, abs(h - uReveal)) * step(0.0005, uReveal) * step(uReveal, 0.9995);
  col += vec3(1.0, 0.25, 0.2) * needle * 0.9;
  gl_FragColor = vec4(col, 1.0);
}`;

function limbGeometry() {
  const L = 6.2;
  const keys = [[0, 0.36], [0.22, 0.5], [0.5, 0.45], [0.74, 0.6], [1, 0.64]];
  const curve = new THREE.CatmullRomCurve3(
    keys.map(([t, r]) => new THREE.Vector3(r, (t - 0.5) * L, 0))
  );
  const N = 260;
  const cap = 0.035;
  const pts = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const p = curve.getPoint(t);
    let r = p.x;
    if (t < cap) r *= Math.sqrt(Math.max(0, 1 - Math.pow((cap - t) / cap, 2)));
    if (t > 1 - cap) r *= Math.sqrt(Math.max(0, 1 - Math.pow((t - (1 - cap)) / cap, 2)));
    pts.push(new THREE.Vector2(Math.max(r, 0.0001), p.y));
  }
  return new THREE.LatheGeometry(pts, 160);
}

export function initHero() {
  const canvas = document.getElementById('gl');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch (e) {
    document.documentElement.classList.add('no-gl');
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 11);

  const tc = document.createElement('canvas');
  tc.width = 2048;
  tc.height = 3072;
  drawTexture(tc.getContext('2d'), 2048, 3072, 11);
  const tex = new THREE.CanvasTexture(tc);
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();

  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: { uMap: { value: tex }, uReveal: { value: 0 } },
  });
  const mesh = new THREE.Mesh(limbGeometry(), mat);
  const limb = new THREE.Group();
  limb.add(mesh);
  scene.add(limb);

  // anéis atrás da peça (eco do logo circular)
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16 });
  const ring1 = new THREE.Mesh(new THREE.RingGeometry(3.05, 3.065, 160), ringMat);
  const ring2 = new THREE.Mesh(new THREE.RingGeometry(3.55, 3.56, 160), ringMat.clone());
  ring2.material.opacity = 0.08;
  ring1.position.z = ring2.position.z = -2.5;
  scene.add(ring1, ring2);

  const dx = () => (window.innerWidth < 800 ? 0 : Math.min(2.2, (window.innerWidth / window.innerHeight) * 1.15));
  const baseScale = () => (window.innerWidth < 800 ? 0.66 : 0.8);

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  // parallax do ponteiro
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  window.addEventListener('pointermove', (e) => {
    mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
    mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
  });

  const bs = baseScale();
  limb.scale.setScalar(bs);

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '.hero',
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.6,
      invalidateOnRefresh: true,
    },
  });
  tl.fromTo(mat.uniforms.uReveal, { value: 0 }, { value: 1, duration: 0.78 }, 0.04)
    .fromTo(mesh.rotation, { y: 0 }, { y: Math.PI * 2 * 1.4, duration: 1 }, 0)
    .fromTo(limb.position, { x: () => dx() }, { x: () => dx(), duration: 0.27 }, 0)
    .to(limb.position, { x: () => -dx(), duration: 0.12, ease: 'power2.inOut' }, 0.27)
    .to(limb.position, { x: () => dx(), duration: 0.12, ease: 'power2.inOut' }, 0.62)
    .fromTo(limb.rotation, { z: 0.28 }, { z: -0.22, duration: 0.5 }, 0)
    .to(limb.rotation, { z: 0.05, duration: 0.5 }, 0.5)
    .to(limb.scale, { x: () => baseScale() * 1.22, y: () => baseScale() * 1.22, z: () => baseScale() * 1.22, duration: 0.3 }, 0.66)
    .to(ring1.scale, { x: 1.35, y: 1.35, duration: 1 }, 0)
    .to(ring2.scale, { x: 0.8, y: 0.8, duration: 1 }, 0)
    // textos
    .fromTo('.stage--1', { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -30, duration: 0.05 }, 0.25)
    .fromTo('.hero__hint', { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.03 }, 0.04)
    .fromTo('.stage--2', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.06 }, 0.34)
    .to('.stage--2', { autoAlpha: 0, y: -30, duration: 0.05 }, 0.6)
    .fromTo('.stage--3', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.06 }, 0.7)
    .fromTo('.hero__ghost', { yPercent: 8 }, { yPercent: -8, duration: 1 }, 0)
    .fromTo('.hero__count i', { scaleY: 0 }, { scaleY: 1, duration: 1, transformOrigin: 'top' }, 0);

  let active = true;
  ScrollTrigger.create({
    trigger: '.hero',
    start: 'top bottom',
    end: 'bottom top',
    onToggle: (self) => (active = self.isActive),
  });

  gsap.ticker.add(() => {
    if (!active) return;
    mouse.sx += (mouse.x - mouse.sx) * 0.06;
    mouse.sy += (mouse.y - mouse.sy) * 0.06;
    limb.rotation.x = mouse.sy * 0.08;
    camera.position.x = mouse.sx * 0.25;
    camera.lookAt(0, 0, 0);
    ring1.rotation.z += 0.0015;
    renderer.render(scene, camera);
  });
}
