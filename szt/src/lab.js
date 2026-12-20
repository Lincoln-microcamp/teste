import * as THREE from 'three';
import { drawTexture } from './ornament.js';
import { backGeometry, armGeometry, skinMaterial } from './body.js';
import { humanGeometry, humanMaterial } from './human.js';

const q = new URLSearchParams(location.search);
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
camera.position.set(0, 0, 9);

function tex(w, h, seed, spine, heavy) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  drawTexture(c.getContext('2d'), w, h, seed, { spine, heavy });
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}
const back = new THREE.Mesh(backGeometry(), skinMaterial(tex(2048, 2816, 5, true), [0.66, 0.46, 0.36], 0.13, 0.2));
const arm = new THREE.Mesh(armGeometry(), skinMaterial(tex(2048, 3072, 11, false), [0.66, 0.46, 0.36], 0.05, 0.0));
const human = new THREE.Mesh(humanGeometry(), humanMaterial(tex(2048, 1180, +(q.get('seed')||5), true, true)));
human.rotation.y = Math.PI;
const holder = new THREE.Group();
scene.add(holder);

let mode = 'back';
function setMode(m) {
  mode = m;
  holder.clear();
  holder.add(m === 'back' ? back : m === 'arm' ? arm : human);
  document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('on', b.dataset.mode === m));
}
const rv = document.getElementById('rev'), ro = document.getElementById('rot');
if (q.get('rev')) rv.value = q.get('rev');
if (q.get('rot')) ro.value = q.get('rot');
document.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
setMode(q.get('mode') || 'back');

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
resize();
addEventListener('resize', resize);

function frame() {
  const r = parseFloat(rv.value), o = parseFloat(ro.value);
  const m = mode === 'back' ? back : mode === 'arm' ? arm : human;
  m.material.uniforms.uReveal.value = r;
  if (mode === 'human') {
    holder.rotation.set(0, (o - 0.5) * 1.1, 0);
    holder.scale.setScalar(0.62);
    holder.position.set(0, -3.2, 0);
  } else if (mode === 'back') {
    holder.rotation.set(0.0, (o - 0.5) * 1.1, 0);
    holder.position.set(0, 0, 0);
    holder.scale.setScalar(innerWidth < 700 ? 0.8 : 1.12);
  } else {
    holder.rotation.set(0, o * Math.PI * 2, 0);
    holder.rotation.z = 0.25;
    holder.scale.setScalar(innerWidth < 700 ? 0.7 : 0.88);
    holder.position.y = 0.0;
  }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
frame();
