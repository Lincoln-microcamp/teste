import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { drawTexture } from './ornament.js';
import { humanGeometry, humanMaterial } from './human.js';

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

  const TW = window.innerWidth < 800 ? 2048 : 3072;
  const tc = document.createElement('canvas');
  tc.width = TW;
  tc.height = Math.round(TW * (5.1 / 8.8));
  drawTexture(tc.getContext('2d'), tc.width, tc.height, 21, { spine: true, heavy: true });
  const tex = new THREE.CanvasTexture(tc);
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();

  const mat = humanMaterial(tex);
  const mesh = new THREE.Mesh(humanGeometry(), mat);
  mesh.rotation.y = Math.PI;
  mesh.position.y = -4.0;          // centro das costas na origem do grupo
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

  const dx = () => (window.innerWidth < 800 ? 0 : Math.min(2.0, (window.innerWidth / window.innerHeight) * 1.0));
  const baseScale = () => (window.innerWidth < 800 ? 0.46 : 0.72);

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
    .fromTo(mesh.rotation, { y: Math.PI - 0.38 }, { y: Math.PI + 0.42, duration: 0.5 }, 0)
    .to(mesh.rotation, { y: Math.PI - 0.05, duration: 0.5 }, 0.5)
    .fromTo(limb.position, { x: () => dx() }, { x: () => dx(), duration: 0.27 }, 0)
    .to(limb.position, { x: () => -dx(), duration: 0.12, ease: 'power2.inOut' }, 0.27)
    .to(limb.position, { x: () => dx() * 1.2, duration: 0.12, ease: 'power2.inOut' }, 0.62)
        .to(limb.scale, { x: () => baseScale() * 1.12, y: () => baseScale() * 1.12, z: () => baseScale() * 1.12, duration: 0.3 }, 0.66)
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
