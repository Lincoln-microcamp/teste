/* Site que se desenha com a rolagem.
   - #ink: camada fixa de linhas grossas (SVG) que invadem a página até ela ficar toda preta.
   - Textos são brancos com mix-blend-mode: difference (pretos no branco, brancos sobre a tinta)
     e começam em contorno, preenchendo de preto linha a linha. */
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

  /* ---------- primitivas que se desenham (f = 0..1) ---------- */
  class Ink {
    constructor(parent, pts, w, outline, fg, bg) {
      const d = 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');
      const base = { d, fill: 'none', 'stroke-linejoin': 'miter', 'stroke-miterlimit': 4, 'stroke-linecap': 'butt' };
      this.els = [el('path', { ...base, stroke: fg, 'stroke-width': w }, parent)];
      if (outline) {
        this.els.push(el('path', { ...base, stroke: bg, 'stroke-width': w * 0.5 }, parent));
        this.els.push(el('path', { ...base, stroke: fg, 'stroke-width': w * 0.16 }, parent));
      }
      this.total = this.els[0].getTotalLength();
      this.setF(0);
    }
    setF(f) {
      const v = f <= 0 ? '0 999999' : `${this.total * Math.min(f, 1)} ${this.total + 80}`;
      for (const e of this.els) e.style.strokeDasharray = v;
    }
  }
  class Plate {
    constructor(parent, poly, fg, bg) {
      this.fill = el('polygon', { points: poly.map((p) => p.join(',')).join(' '), fill: fg }, parent);
      const cx = poly.reduce((a, p) => a + p[0], 0) / poly.length, cy = poly.reduce((a, p) => a + p[1], 0) / poly.length;
      this.line = el('polygon', { points: poly.map(([x, y]) => `${cx + (x - cx) * 0.76},${cy + (y - cy) * 0.76}`).join(' '), fill: 'none', stroke: bg, 'stroke-width': 3 }, parent);
      this.setF(0);
    }
    setF(f) { this.fill.style.opacity = clamp(f * 1.6); this.line.style.opacity = clamp(f * 2 - 0.8); }
  }
  class Dot {
    constructor(parent, x, y, r, fg, bg) {
      this.r = r;
      this.a = el('circle', { cx: x, cy: y, r: 0, fill: fg }, parent);
      this.b = el('circle', { cx: x, cy: y, r: 0, fill: bg }, parent);
      this.setF(0);
    }
    setF(f) { const k = clamp(f * 1.5); this.a.setAttribute('r', this.r * k); this.b.setAttribute('r', this.r * 0.42 * k); }
  }
  const chamfer = (x1, y1, x2, y2, c) => [[x1 + c, y1], [x2 - c, y1], [x2, y1 + c], [x2, y2 - c], [x2 - c, y2], [x1 + c, y2], [x1, y2 - c], [x1, y1 + c]];

  // cria os elementos de uma especificação; cada item tem início (s) e duração (d) na linha do tempo
  function instantiate(spec, parent, fg, bg) {
    const out = [];
    spec.bands.forEach((b) => out.push({ o: new Ink(parent, b.pts, b.w, b.outline, fg, bg), s: b.s, d: b.d }));
    spec.plates.forEach((p) => out.push({ o: new Plate(parent, p.poly, fg, bg), s: p.s, d: p.d }));
    spec.dots.forEach((p) => out.push({ o: new Dot(parent, p[0], p[1], p[2], fg, bg), s: p[3], d: p[4] }));
    return out;
  }
  const drive = (items, t) => items.forEach((it) => it.o.setF(clamp((t - it.s) / it.d)));

  /* ---------- camada de tinta (fixa, a página inteira) ---------- */
  let inkItems = [], iris = null, IW = 0, IH = 0;
  function walkBand(R, x, w, half, H, u) {
    const rr = (a, b) => a + (b - a) * R();
    let y = -3 * u;
    const pts = [[x, y]];
    const verts = [];
    while (y < H + 3 * u) {
      y += rr(18, 42) * u; pts.push([x, y]);
      if (R() < 0.88) {
        const dir = R() < 0.5 ? -1 : 1;
        const nx = clamp(x + dir * rr(3.5, 10) * u, w * 0.6, half - w * 0.6);
        const d = Math.abs(nx - x);
        if (d > 2 * u) { x = nx; y += d; pts.push([x, y]); verts.push([x, y]); }
      }
    }
    return { pts, verts };
  }
  function inkSpec(W, H) {
    const R = rng(23), rr = (a, b) => a + (b - a) * R();
    const u = (Math.min(W, H) / 100) * (W < 700 ? 0.95 : 1), half = W / 2;
    const bands = [], plates = [], dots = [];
    const nb = W < 700 ? 3 : 8;
    for (let i = 0; i < nb; i++) {
      const t = i / (nb - 1);
      const w = (9.5 - 8 * Math.pow(t, 0.75)) * u * rr(0.88, 1.12);
      const x = half * (0.02 + 0.66 * t) + w * 0.5;
      const { pts, verts } = walkBand(R, x, w, half, H, u);
      const s = 0.012 + t * 0.52 + rr(0, 0.04), d = 0.26 + rr(0, 0.12);
      bands.push({ pts, w, outline: i < 2 && R() < 0.7, s, d });
      verts.forEach((v) => { if (R() < 0.22) dots.push([v[0], v[1], rr(1.6, 2.8) * u, s + d * rr(0.3, 0.8), 0.08]); });
    }
    // diagonais grossas que atravessam
    for (let k = 0; k < 2; k++) {
      const y0 = H * rr(0.05, 0.4), L = Math.min(half * 0.8, H - y0);
      bands.push({ pts: [[-u, y0], [L, y0 + L + u]], w: rr(2.2, 3.4) * u, outline: false, s: 0.55 + k * 0.14, d: 0.2 });
    }
    // eixo central (coluna): fio fino
    bands.push({ pts: [[half - 0.9 * u, -2 * u], [half - 0.9 * u, H + 2 * u]], w: 0.3 * u, outline: false, s: 0.4, d: 0.45 });
    // placas chanfradas
    for (let k = 0; k < (W < 700 ? 3 : 5); k++) {
      const x1 = half * rr(0.03, 0.34), y1 = H * rr(0.06, 0.74), c = rr(2.5, 5) * u;
      plates.push({ poly: chamfer(x1, y1, x1 + rr(14, 26) * u, y1 + rr(16, 30) * u, c), s: 0.16 + k * 0.13 + rr(0, 0.05), d: 0.1 });
    }
    return { bands, plates, dots };
  }
  function buildInk() {
    const W = (IW = innerWidth), H = (IH = innerHeight);
    const svg = $('#ink');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = '';
    const spec = inkSpec(W, H);
    const gL = el('g', {}, svg), gR = el('g', { transform: `translate(${W} 0) scale(-1 1)` }, svg);
    inkItems = instantiate(spec, gL, '#0a0a0a', '#fafaf8').concat(instantiate(spec, gR, '#0a0a0a', '#fafaf8'));
    iris = el('polygon', { fill: '#0a0a0a', points: '' }, svg); // íris angular que fecha a página em preto
  }
  function setIris(t) {
    const k = clamp((t - 0.9) / 0.085);
    if (k <= 0) { iris.setAttribute('points', ''); return; }
    const e = 1 - Math.pow(1 - k, 3), cx = IW / 2, cy = IH / 2, rx = IW * 0.62 * e, ry = IH * 0.62 * e, c = Math.min(rx, ry) * 0.5;
    iris.setAttribute('points', chamfer(cx - rx, cy - ry, cx + rx, cy + ry, c).map((p) => p.join(',')).join(' '));
  }

  /* ---------- texto que se preenche ---------- */
  let fills = [];
  function buildFill() {
    fills = [];
    $$('[data-lines], [data-text]').forEach((node) => {
      let lines;
      if (node.dataset.lines) lines = node.dataset.lines.split('|');
      else {
        // quebra por medição: coloca palavras e agrupa pela linha em que caíram
        node.innerHTML = node.dataset.text.split(' ').map((w) => `<span>${w}</span>`).join(' ');
        const groups = [];
        let top = null;
        [...node.children].forEach((sp) => {
          if (top === null || Math.abs(sp.offsetTop - top) > 4) { groups.push([]); top = sp.offsetTop; }
          groups[groups.length - 1].push(sp.textContent);
        });
        lines = groups.map((g) => g.join(' '));
      }
      node.innerHTML = lines.map((l) => `<span class="ln"><span class="ln__t">${l}</span></span>`).join('');
      node.setAttribute('aria-label', lines.join(' '));
      fills.push({ node, lines: $$('.ln__t', node), hero: node.dataset.mode === 'hero' });
    });
  }

  /* ---------- faixa de peças (arquivo) ---------- */
  let plates = [];
  function plateSpec(seed, W, H) {
    const R = rng(seed), rr = (a, b) => a + (b - a) * R(), s = W / 260;
    const bands = [{ pts: [[W, -10], [W, H + 10]], w: 24 * s, outline: true, s: 0, d: 0.5 }], dots = [], plts = [];
    const n = 4;
    for (let i = 0; i < n; i++) {
      let x = 26 * s + (i * (W - 70 * s)) / (n - 1) + rr(-6, 6), y = -10;
      const pts = [[x, y]];
      while (y < H + 10) {
        y += rr(50, 130) * s; pts.push([x, y]);
        if (R() < 0.85) {
          const dir = R() < 0.5 ? -1 : 1;
          const nx = clamp(x + dir * rr(20, 56) * s, 14 * s, W - 40 * s), d = Math.abs(nx - x);
          if (d > 8) { x = nx; y += d; pts.push([x, y]); if (R() < 0.4) dots.push([x, y, rr(9, 15) * s, 0.5 + R() * 0.3, 0.12]); }
        }
      }
      bands.push({ pts, w: [10, 15, 22, 30][Math.floor(R() * 4)] * s, outline: R() < 0.4, s: 0.06 + i * 0.1, d: 0.5 });
    }
    for (let i = 0; i < 2 + Math.floor(R() * 2); i++) {
      const y = rr(20, H - 160), x1 = rr(20, W * 0.45), x2 = x1 + rr(60, W * 0.5);
      plts.push({ poly: chamfer(x1, y, x2, y + rr(60, 130), rr(12, 24)), s: 0.55 + i * 0.1, d: 0.2 });
    }
    return { bands, plates: plts, dots };
  }
  function buildStrip() {
    const strip = $('#strip');
    strip.innerHTML = '';
    const names = ['Pescoço', 'Costas', 'Braço', 'Perna', 'Mão', 'Ombro'];
    plates = names.map((name, i) => {
      const fig = document.createElement('figure');
      fig.className = 'plate';
      const W = 260, H = 330;
      const svg = el('svg', { viewBox: `0 0 ${W * 2} ${H}` });
      const spec = plateSpec(31 + i * 17, W, H);
      const clip = el('clipPath', { id: 'pc' + i }, el('defs', {}, svg));
      el('rect', { x: 0, y: 0, width: W * 2, height: H }, clip);
      const g = el('g', { 'clip-path': `url(#pc${i})` }, svg);
      const items = instantiate(spec, el('g', {}, g), '#0a0a0a', '#fafaf8').concat(instantiate(spec, el('g', { transform: `translate(${W * 2} 0) scale(-1 1)` }, g), '#0a0a0a', '#fafaf8'));
      fig.appendChild(svg);
      const cap = document.createElement('figcaption');
      cap.innerHTML = `<span>Nº 0${i + 1}</span><span>${name}</span>`;
      fig.appendChild(cap);
      strip.appendChild(fig);
      return { fig, items };
    });
  }

  /* ---------- medição e atualização ---------- */
  let M = {};
  function measure() {
    const y = scrollY, top = (e) => e.getBoundingClientRect().top + y;
    M.vh = innerHeight; M.vw = innerWidth;
    M.max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    M.fills = fills.map((f) => ({ top: top(f.node), h: f.node.offsetHeight }));
    M.secs = $$('.sec').map((s) => ({ top: top(s), n: s.dataset.ch, name: s.dataset.name }));
  }

  let lastCh = '';
  function update(y) {
    const vh = M.vh, P = clamp(y / M.max);
    drive(inkItems, P);
    setIris(P);
    fills.forEach((f, i) => {
      const n = f.lines.length;
      const p = f.hero ? clamp(y / (vh * 0.8)) : clamp((y + vh * 0.88 - M.fills[i].top) / (vh * 0.5 + M.fills[i].h * 0.6));
      f.lines.forEach((ln, k) => ln.style.setProperty('--p', clamp(p * (n + 0.8) - k) * 100 + '%'));
    });
    $('#inkp').textContent = String(Math.round(P * 100)).padStart(3, '0');
    let sec = M.secs[0];
    M.secs.forEach((s) => { if (s.top <= y + vh * 0.5) sec = s; });
    if (sec.n !== lastCh) { lastCh = sec.n; $('#chn').textContent = sec.n; $('#cht').textContent = sec.name; }
    plates.forEach((pl) => {
      const r = pl.fig.getBoundingClientRect();
      drive(pl.items, clamp((M.vw * 0.98 - r.left) / (M.vw * 0.5)));
    });
  }

  /* ---------- início ---------- */
  let target = scrollY, cur = target, built = false;
  const start = () => { buildInk(); buildFill(); buildStrip(); measure(); built = true; update(cur); };
  addEventListener('scroll', () => (target = scrollY), { passive: true });
  addEventListener('resize', () => { clearTimeout(start.t); start.t = setTimeout(start, 160); });
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(start);
  start();
  (function frame() {
    cur += (target - cur) * (reduced ? 1 : 0.14);
    if (Math.abs(target - cur) < 0.2) cur = target;
    if (built) update(cur);
    requestAnimationFrame(frame);
  })();
})();
