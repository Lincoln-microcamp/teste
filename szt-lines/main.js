/* SZT — site que se desenha com a rolagem.
   Tudo é SVG vetorial: cada linha é um traço (stroke-dasharray) cujo comprimento depende da posição de rolagem. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const el = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  const rng = (seed) => {
    let s = seed >>> 0 || 1;
    return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- primitivas que se desenham ---------- */
  class Ink {
    constructor(parent, pts, w, outline) {
      this.pts = pts;
      const d = 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');
      const base = { d, fill: 'none', 'stroke-linejoin': 'miter', 'stroke-miterlimit': 4, 'stroke-linecap': 'butt' };
      this.els = [el('path', { ...base, stroke: 'var(--ink)', 'stroke-width': w }, parent)];
      if (outline) {
        this.els.push(el('path', { ...base, stroke: 'var(--paper)', 'stroke-width': w * 0.55 }, parent));
        this.els.push(el('path', { ...base, stroke: 'var(--ink)', 'stroke-width': w * 0.2 }, parent));
      }
      this.total = this.els[0].getTotalLength();
      this.set(0);
    }
    // comprimento percorrido até a altura y (as linhas descem sempre)
    lenAtY(y) {
      const P = this.pts;
      let L = 0;
      for (let i = 0; i < P.length - 1; i++) {
        const [xa, ya] = P[i], [xb, yb] = P[i + 1];
        const sl = Math.hypot(xb - xa, yb - ya);
        if (y >= yb) L += sl;
        else {
          if (y > ya) L += sl * ((y - ya) / (yb - ya || 1));
          break;
        }
      }
      return L;
    }
    setLen(L) {
      const v = L <= 0 ? '0 99999' : `${Math.min(L, this.total)} ${this.total + 50}`;
      for (const e of this.els) e.style.strokeDasharray = v;
    }
    set(yFront) { this.setLen(this.lenAtY(yFront)); }
    get y0() { return this.pts[0][1]; }
    get y1() { return this.pts[this.pts.length - 1][1]; }
  }

  class Plate {
    constructor(parent, poly, y0) {
      this.y0 = y0;
      const pts = poly.map((p) => p.join(',')).join(' ');
      this.fill = el('polygon', { points: pts, fill: 'var(--ink)' }, parent);
      const cx = poly.reduce((a, p) => a + p[0], 0) / poly.length, cy = poly.reduce((a, p) => a + p[1], 0) / poly.length;
      this.line = el('polygon', { points: poly.map(([x, y]) => `${cx + (x - cx) * 0.74},${cy + (y - cy) * 0.74}`).join(' '), fill: 'none', stroke: 'var(--paper)', 'stroke-width': 3 }, parent);
      this.set(-1e9);
    }
    set(yf) {
      const o = clamp((yf - this.y0) / 60);
      this.fill.style.opacity = o;
      this.line.style.opacity = clamp((yf - this.y0 - 30) / 60);
    }
  }

  class Dot {
    constructor(parent, x, y, r) {
      this.y0 = y; this.r = r;
      this.a = el('circle', { cx: x, cy: y, r: 0, fill: 'var(--ink)' }, parent);
      this.b = el('circle', { cx: x, cy: y, r: 0, fill: 'var(--paper)' }, parent);
      this.set(-1e9);
    }
    set(yf) {
      const k = clamp((yf - this.y0) / 50);
      this.a.setAttribute('r', this.r * k);
      this.b.setAttribute('r', this.r * 0.42 * k);
    }
  }

  const chamfer = (x1, y1, x2, y2, c) => [[x1 + c, y1], [x2 - c, y1], [x2, y1 + c], [x2, y2 - c], [x2 - c, y2], [x1 + c, y2], [x1, y2 - c], [x1, y1 + c]];

  // instancia uma "metade" (a outra é o espelho) a partir de uma especificação
  function instantiate(spec, parent) {
    const items = [];
    spec.bands.forEach((b) => items.push(new Ink(parent, b.pts, b.w, b.outline)));
    spec.plates.forEach((p) => items.push(new Plate(parent, p.poly, p.poly[0][1])));
    spec.dots.forEach((d) => items.push(new Dot(parent, d[0], d[1], d[2])));
    return items;
  }
  const setAll = (items, yf) => items.forEach((it) => it.set(yf));

  /* ---------- desenho de uma peça aleatória (cartões) ---------- */
  function plateSpec(seed, W, H) {
    const R = rng(seed), rr = (a, b) => a + (b - a) * R(), s = W / 260;
    const bands = [{ pts: [[W, -10], [W, H + 10]], w: 24 * s, outline: true }], dots = [], plates = [];
    const n = 4;
    for (let i = 0; i < n; i++) {
      let x = 26 * s + (i * (W - 70 * s)) / (n - 1) + rr(-6, 6), y = -10;
      const pts = [[x, y]];
      while (y < H + 10) {
        y += rr(50, 130) * s; pts.push([x, y]);
        if (R() < 0.85) {
          const dir = R() < 0.5 ? -1 : 1;
          let nx = clamp(x + dir * rr(20, 56) * s, 14 * s, W - 40 * s);
          const d = Math.abs(nx - x);
          if (d > 8) { x = nx; y += d; pts.push([x, y]); if (R() < 0.4) dots.push([x, y, rr(9, 15) * s]); }
        }
      }
      bands.push({ pts, w: [10, 15, 22, 30][Math.floor(R() * 4)] * s, outline: R() < 0.4 });
    }
    for (let i = 0; i < 2 + Math.floor(R() * 2); i++) {
      const y = rr(20, H - 160), x1 = rr(20, W * 0.45) , x2 = x1 + rr(60, W * 0.5);
      plates.push({ poly: chamfer(x1, y, x2, y + rr(60, 130), rr(12, 24)) });
    }
    return { bands, plates, dots };
  }

  /* ---------- a figura: costas vistas por trás, preenchidas pelo desenho ---------- */
  function figureSpec() {
    const bands = [
      { pts: [[520, -20], [520, 720]], w: 30, outline: true },                                              // coluna
      { pts: [[498, 0], [498, 150]], w: 8 }, { pts: [[478, 0], [478, 118], [464, 132], [464, 150]], w: 6 },     // pescoço
      { pts: [[504, 164], [442, 164], [396, 210], [334, 210], [298, 246]], w: 15, outline: true },              // trapézio → ombro
      { pts: [[482, 204], [482, 266], [448, 300], [448, 364], [412, 400], [412, 470], [444, 502], [444, 584], [412, 614], [412, 700]], w: 26 },
      { pts: [[456, 176], [456, 232], [430, 258], [430, 330], [392, 368], [392, 430]], w: 12 },
      { pts: [[500, 420], [500, 540], [472, 568], [472, 700]], w: 14 },
      { pts: [[372, 330], [372, 380], [352, 400], [352, 470], [372, 490], [372, 560]], w: 16 },
    ];
    // braço: 3 faixas paralelas descendo em degraus 45° / vertical
    [[0, 19, true], [30, 12, false], [-30, 10, false]].forEach(([dx, w, o]) => {
      const p = [[300 + dx, 228]];
      let [x, y] = p[0];
      for (let i = 0; i < 6; i++) { x -= 36; y += 36; p.push([x, y]); y += 36; p.push([x, y]); }
      bands.push({ pts: p, w, outline: o });
    });
    const plates = [
      { poly: chamfer(262, 196, 352, 262, 16) },     // ombro
      { poly: chamfer(412, 236, 476, 312, 14) },     // escápula
      { poly: chamfer(86, 476, 142, 556, 10) },      // antebraço
      { poly: chamfer(416, 520, 476, 600, 12) },     // lombar
      { poly: chamfer(284, 300, 330, 380, 10) },     // braço, parte alta
      { poly: chamfer(180, 420, 222, 480, 8) },      // braço, meio
    ];
    const dots = [[334, 210, 11], [448, 300, 10], [264, 264, 9], [192, 372, 8], [412, 470, 9], [444, 584, 8]];
    return { bands, plates, dots };
  }

  /* ---------- montagem ---------- */
  const SIL = window.SIL;
  let figItems = [], figLines = [], plateCards = [], gutterItems = [];
  let M = {}; // posições medidas

  function buildFigure() {
    const svg = $('#fig');
    svg.innerHTML = '';
    svg.setAttribute('viewBox', `0 0 ${SIL.w} ${SIL.h}`);
    const defs = el('defs', {}, svg);
    const cp = el('clipPath', { id: 'bodyclip' }, defs);
    el('path', { d: SIL.closed }, cp);
    figLines = [SIL.left, SIL.right].map((d) => {
      const p = el('path', { d, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, svg);
      const L = p.getTotalLength();
      p.style.strokeDasharray = `0 ${L + 20}`;
      return { p, L };
    });
    const clip = el('g', { 'clip-path': 'url(#bodyclip)' }, svg);
    const spec = figureSpec();
    const gL = el('g', {}, clip), gR = el('g', { transform: `translate(${SIL.w} 0) scale(-1 1)` }, clip);
    figItems = instantiate(spec, gL).concat(instantiate(spec, gR));
  }

  function buildPlates() {
    const grid = $('#grid');
    grid.innerHTML = '';
    const names = ['Pescoço', 'Costas', 'Braço', 'Perna', 'Mão', 'Ombro'];
    plateCards = names.map((name, i) => {
      const fig = document.createElement('figure');
      fig.className = 'card';
      const W = 260, H = 330;
      const svg = el('svg', { viewBox: `0 0 ${W * 2} ${H}` });
      const spec = plateSpec(31 + i * 17, W, H);
      const clip = el('clipPath', { id: 'pc' + i }, el('defs', {}, svg));
      el('rect', { x: 0, y: 0, width: W * 2, height: H }, clip);
      const g = el('g', { 'clip-path': `url(#pc${i})` }, svg);
      const items = instantiate(spec, el('g', {}, g)).concat(instantiate(spec, el('g', { transform: `translate(${W * 2} 0) scale(-1 1)` }, g)));
      fig.appendChild(svg);
      const cap = document.createElement('figcaption');
      cap.innerHTML = `<span>Nº 0${i + 1}</span><span>${name}</span>`;
      fig.appendChild(cap);
      grid.appendChild(fig);
      return { fig, items, H };
    });
  }

  function buildGutter() {
    const svg = $('#gutter');
    svg.innerHTML = '';
    const H = document.documentElement.scrollHeight, W = document.documentElement.clientWidth;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.style.height = H + 'px';
    const G = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--g')) || Math.min(92, Math.max(16, W * 0.055));
    const g = Math.min(G, Math.max(14, W * 0.055));
    const R = rng(7), rr = (a, b) => a + (b - a) * R();
    const n = g > 50 ? 3 : 2;
    const defs = [];
    for (let i = 0; i < n; i++) {
      const w = g * rr(0.1, 0.17), cx = g * (0.18 + (0.64 * (i + 0.5)) / n);
      let x = cx, y = -20;
      const pts = [[x, y]];
      while (y < H + 20) {
        y += rr(160, 420); pts.push([x, y]);
        if (R() < 0.85) {
          const dir = R() < 0.5 ? -1 : 1;
          const nx = clamp(x + dir * rr(0.25, 0.6) * g, w + 2, g - w - 2);
          const d = Math.abs(nx - x);
          if (d > 5) { x = nx; y += d; pts.push([x, y]); }
        }
      }
      defs.push({ pts, w, outline: i === 1 });
    }
    // coluna de pontos
    gutterItems = [];
    const gL = el('g', {}, svg), gR = el('g', { transform: `translate(${W} 0) scale(-1 1)` }, svg);
    [gL, gR].forEach((p) => defs.forEach((b) => gutterItems.push(new Ink(p, b.pts, b.w, b.outline))));
    // borda interna fina
    [gL, gR].forEach((p) => gutterItems.push(new Ink(p, [[g + 6, -20], [g + 6, H + 20]], 1.5, false)));
  }

  function measure() {
    const y = scrollY;
    const top = (e) => e.getBoundingClientRect().top + y;
    M.vh = innerHeight;
    M.hero = $('.hero'); M.heroH1 = $('.hero h1');
    M.man = { top: top($('.manifesto')), h: $('.manifesto').offsetHeight };
    M.mq = { top: top($('.marquee')), h: $('.marquee').offsetHeight };
    M.fig = { top: top($('.fig')), h: $('.fig').offsetHeight };
    M.cards = plateCards.map((c) => ({ top: top(c.fig), h: c.fig.offsetHeight }));
    M.proc = { top: top($('.process__list')), h: $('.process__list').offsetHeight };
    M.cities = { top: top($('.cities')), h: $('.cities').offsetHeight };
    M.cta = { top: top($('.cta')), h: $('.cta').offsetHeight };
  }

  let words = [];
  function prep() {
    const t = $('.manifesto__text');
    t.innerHTML = t.textContent.trim().split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(' ');
    words = $$('.w', t);
  }

  /* ---------- atualização por frame ---------- */
  let stepOn = -1;
  function update(y) {
    const vh = M.vh;
    // hero: título se preenche de preto
    M.heroH1.style.setProperty('--p', clamp(y / (vh * 0.85)) * 105 + '%');
    // calha: só começa a se desenhar quando a pessoa rola
    const front = y + vh * 0.95 * clamp(y / (vh * 0.45));
    if (y < 1) setAll(gutterItems, 0); else setAll(gutterItems, front);
    // manifesto
    const mp = clamp((y + vh * 0.78 - M.man.top) / (M.man.h * 0.85));
    const k = Math.floor(mp * words.length * 1.15);
    words.forEach((w, i) => { w.style.opacity = i < k ? 1 : 0.14; });
    // marquee
    const mq = clamp((y + vh - M.mq.top) / (vh + M.mq.h));
    $('.marquee__track').style.transform = `translateX(${-50 * mq}%)`;
    // figura
    const fp = clamp((y - M.fig.top) / (M.fig.h - vh));
    const ho = clamp(fp / 0.07);
    figLines.forEach((l) => (l.p.style.strokeDasharray = `${l.L * ho} ${l.L + 20}`));
    const yf = clamp((fp - 0.06) / 0.84) * (SIL.h + 60) - 20;
    setAll(figItems, yf);
    const si = fp < 0.002 ? -1 : fp < 0.38 ? 0 : fp < 0.66 ? 1 : 2;
    if (si !== stepOn) { stepOn = si; $$('.step').forEach((s, i) => s.classList.toggle('on', i === si)); }
    // peças
    plateCards.forEach((c, i) => {
      const p = clamp((y + vh * 0.95 - M.cards[i].top) / (vh * 0.75 + M.cards[i].h * 0.4));
      setAll(c.items, p * (c.H + 40) - 10);
    });
    // processo
    $('.process__line i').style.transform = `scaleY(${clamp((y + vh * 0.6 - M.proc.top) / M.proc.h)})`;
    // cidades
    const cp = clamp((y + vh - M.cities.top) / (vh * 0.9));
    $('.city--a').style.transform = `translateX(${(1 - cp) * -35}%)`;
    $('.city--b').style.transform = `translateX(${(1 - cp) * 35}%)`;
    // a página termina preta
    $('.cta').style.setProperty('--f', clamp((y + vh * 0.92 - M.cta.top) / (vh * 0.8)));
  }

  /* ---------- início ---------- */
  prep();
  buildFigure();
  buildPlates();
  let target = scrollY, cur = target;
  const layout = () => { buildGutter(); measure(); update(cur); };
  const boot = () => { layout(); };
  addEventListener('resize', () => { clearTimeout(boot.t); boot.t = setTimeout(boot, 150); });
  addEventListener('scroll', () => (target = scrollY), { passive: true });
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(boot);
  addEventListener('load', boot);
  boot();
  (function frame() {
    cur += (target - cur) * (reduced ? 1 : 0.14);
    if (Math.abs(target - cur) < 0.2) cur = target;
    update(cur);
    requestAnimationFrame(frame);
  })();
})();
