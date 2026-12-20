import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initHero } from './hero.js';
import { drawTexture, buildNeckSVG } from './ornament.js';

gsap.registerPlugin(ScrollTrigger);

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// rolagem suave
if (!reduce) {
  const lenis = new Lenis({ lerp: 0.09 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  document.querySelectorAll('a[href^="#"]').forEach((a) =>
    a.addEventListener('click', (e) => {
      const el = document.querySelector(a.getAttribute('href'));
      if (el) {
        e.preventDefault();
        lenis.scrollTo(el, { offset: 0 });
      }
    })
  );
}

initHero();

// ---------- manifesto: palavras acendem com o scroll ----------
const manifesto = document.querySelector('.manifesto__text');
manifesto.innerHTML = manifesto.textContent
  .trim()
  .split(/\s+/)
  .map((w) => `<span class="w">${w}</span>`)
  .join(' ');
gsap.fromTo(
  '.manifesto__text .w',
  { opacity: 0.14 },
  {
    opacity: 1,
    stagger: 0.1,
    ease: 'none',
    scrollTrigger: { trigger: '.manifesto', start: 'top 70%', end: 'bottom 70%', scrub: true },
  }
);
gsap.utils.toArray('.pillar').forEach((el) =>
  gsap.from(el, {
    y: 60,
    autoAlpha: 0,
    duration: 0.9,
    ease: 'power3.out',
    scrollTrigger: { trigger: el, start: 'top 88%' },
  })
);

// ---------- marquee ligada ao scroll ----------
gsap.to('.marquee__track', {
  xPercent: -50,
  ease: 'none',
  scrollTrigger: { trigger: '.marquee', start: 'top bottom', end: 'bottom top', scrub: 0.5 },
});

// ---------- ornamento que se desenha ----------
const orn = buildNeckSVG(document.querySelector('.draw__art'));
const drawTl = gsap.timeline({
  defaults: { ease: 'none' },
  scrollTrigger: { trigger: '.draw', start: 'top top', end: 'bottom bottom', scrub: 0.6 },
});
orn.strokes.forEach((p, i) => {
  drawTl.to(p, { strokeDashoffset: 0, duration: 0.18 }, 0.04 + (i % 6) * 0.07);
});
drawTl
  .fromTo(orn.circles, { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.08, stagger: 0.02 }, 0.5)
  .to(orn.fills, { opacity: 1, duration: 0.2 }, 0.68)
  .fromTo('.draw__note--1', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.08 }, 0.08)
  .to('.draw__note--1', { autoAlpha: 0.25, duration: 0.05 }, 0.38)
  .fromTo('.draw__note--2', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.08 }, 0.4)
  .to('.draw__note--2', { autoAlpha: 0.25, duration: 0.05 }, 0.66)
  .fromTo('.draw__note--3', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.08 }, 0.7);

// ---------- arquivo: rolagem horizontal ----------
// Troque `src` por fotos reais (ex.: 'img/braco.jpg'); sem `src`, desenha uma peça gerada.
const works = [
  { n: '01', t: 'Pescoço', seed: 21 },
  { n: '02', t: 'Costas', seed: 34 },
  { n: '03', t: 'Braço', seed: 57 },
  { n: '04', t: 'Perna', seed: 68 },
  { n: '05', t: 'Mão', seed: 83 },
  { n: '06', t: 'Ombro', seed: 91 },
];
const track = document.querySelector('.archive__track');
works.forEach((w) => {
  const card = document.createElement('figure');
  card.className = 'card';
  let media;
  if (w.src) {
    media = document.createElement('img');
    media.src = w.src;
    media.alt = w.t;
  } else {
    media = document.createElement('canvas');
    media.width = 700;
    media.height = 980;
    drawTexture(media.getContext('2d'), 700, 980, w.seed, { bg: '#ecebe7', ink: '#050506' });
  }
  card.appendChild(media);
  const cap = document.createElement('figcaption');
  cap.innerHTML = `<span>Nº ${w.n}</span><span>${w.t}</span>`;
  card.appendChild(cap);
  track.appendChild(card);
});
const dist = () => Math.max(0, track.scrollWidth - window.innerWidth + window.innerWidth * 0.12);
gsap.to(track, {
  x: () => -dist(),
  ease: 'none',
  scrollTrigger: {
    trigger: '.archive',
    start: 'top top',
    end: () => '+=' + dist(),
    pin: true,
    scrub: 0.7,
    invalidateOnRefresh: true,
  },
});
// ---------- processo ----------
gsap.fromTo(
  '.process__line i',
  { scaleY: 0 },
  {
    scaleY: 1,
    ease: 'none',
    transformOrigin: 'top',
    scrollTrigger: { trigger: '.process__list', start: 'top 70%', end: 'bottom 70%', scrub: true },
  }
);
gsap.utils.toArray('.step').forEach((el) =>
  gsap.from(el, {
    x: 60,
    autoAlpha: 0,
    duration: 0.9,
    ease: 'power3.out',
    scrollTrigger: { trigger: el, start: 'top 85%' },
  })
);

// ---------- cidades ----------
gsap.fromTo('.city--a', { xPercent: -35 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.cities', start: 'top bottom', end: 'center center', scrub: true } });
gsap.fromTo('.city--b', { xPercent: 35 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.cities', start: 'top bottom', end: 'center center', scrub: true } });

// cabeçalho: sombra ao rolar
ScrollTrigger.create({
  start: 40,
  onToggle: (s) => document.querySelector('.top').classList.toggle('is-scrolled', s.isActive),
});

window.addEventListener('load', () => ScrollTrigger.refresh());
