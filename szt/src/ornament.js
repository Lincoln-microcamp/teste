// Gerador procedural de ornamentos "neo tribal": linhas angulares (0°/45°/90°),
// blocos chanfrados, pontos e faixas — sempre espelhado, como o freehand simétrico.

export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function trace(ctx, pts) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
}

function band(ctx, pts, w, bg, ink, outline) {
  trace(ctx, pts);
  ctx.strokeStyle = ink;
  ctx.lineWidth = w;
  ctx.stroke();
  if (outline) {
    trace(ctx, pts);
    ctx.strokeStyle = bg;
    ctx.lineWidth = w * 0.55;
    ctx.stroke();
    trace(ctx, pts);
    ctx.strokeStyle = ink;
    ctx.lineWidth = w * 0.2;
    ctx.stroke();
  }
}

function dot(ctx, x, y, r, bg, ink) {
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
}

function design(ctx, H, half, seed, bg, ink, spine, heavy) {
  const R = rng(seed);
  const rr = (a, b) => a + (b - a) * R();
  ctx.lineJoin = 'miter';
  ctx.miterLimit = 4;
  ctx.lineCap = 'butt';

  const bands = heavy ? 4 + Math.floor(R() * 2) : 5 + Math.floor(R() * 2);
  const widths = heavy ? [84, 120, 160, 200] : [44, 64, 96, 130];
  const nodes = [];
  for (let i = 0; i < bands; i++) {
    let x = 90 + (i * (half - 180)) / (bands - 1) + rr(-18, 18);
    let y = -60;
    const pts = [[x, y]];
    while (y < H + 60) {
      y += rr(120, 330);
      pts.push([x, y]);
      if (R() < 0.85) {
        const dir = R() < 0.5 ? -1 : 1;
        let nx = x + dir * rr(50, 150);
        nx = Math.max(34, Math.min(half - 34, nx));
        const d = Math.abs(nx - x);
        if (d > 20) {
          x = nx;
          y += d;
          pts.push([x, y]);
          nodes.push([x, y]);
        }
      }
    }
    const w = widths[Math.floor(R() * widths.length)];
    band(ctx, pts, w, bg, ink, w >= 90 && R() < 0.65);
  }

  // blocos chanfrados (os "pesos" de preto sólido)
  const plates = heavy ? 2 + Math.floor(R() * 2) : 3 + Math.floor(R() * 3);
  for (let i = 0; i < plates; i++) {
    const y = rr(0, H - 380);
    const h = rr(170, 380);
    const x1 = rr(24, half * 0.45);
    const x2 = x1 + rr(150, half * 0.55);
    const c = rr(30, 70);
    const poly = [
      [x1 + c, y], [x2 - c, y], [x2, y + c], [x2, y + h - c],
      [x2 - c, y + h], [x1 + c, y + h], [x1, y + h - c], [x1, y + c],
    ];
    trace(ctx, poly);
    ctx.closePath();
    ctx.fillStyle = ink;
    ctx.fill();
    const cx = (x1 + x2) / 2, cy = y + h / 2, s = 0.78;
    trace(ctx, poly.map(([px, py]) => [cx + (px - cx) * s, cy + (py - cy) * s]));
    ctx.closePath();
    ctx.strokeStyle = bg;
    ctx.lineWidth = 7;
    ctx.stroke();
  }

  // eixo central (coluna): faixa pesada espelhada
  if (spine) {
    band(ctx, [[half - 6, -60], [half - 6, H + 60]], heavy ? 130 : 96, bg, ink, true);
  }

  // pontos nos vértices
  nodes.forEach(([x, y]) => {
    if (R() < 0.4) dot(ctx, x, y, rr(26, 44), bg, ink);
  });

  // faixas de punho/tornozelo
  (heavy ? [] : [0.035, 0.965]).forEach((f) => {
    ctx.fillStyle = ink;
    ctx.fillRect(0, H * f - 34, half, 68);
    ctx.fillStyle = bg;
    ctx.fillRect(0, H * f - 5, half, 10);
  });
}

/** Desenha o ornamento espelhado (e com costura contínua) no canvas. */
export function drawTexture(ctx, W, H, seed = 1, opts = {}) {
  const { bg = '#f2f2f2', ink = '#000', spine = false, heavy = false } = opts;
  const k = W / 2048;
  const LW = 2048;
  const LH = H / k;
  const half = LW / 2;
  ctx.save();
  ctx.scale(k, k);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, LW, LH);
  const paint = () => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, half, LH);
    ctx.clip();
    design(ctx, LH, half, seed, bg, ink, spine, heavy);
    ctx.restore();
  };
  paint();
  ctx.save();
  ctx.translate(LW, 0);
  ctx.scale(-1, 1);
  paint();
  ctx.restore();
  ctx.restore();
}

/** Peça de pescoço/peito em V, desenhada à mão (metade esquerda, espelhada no SVG). */
export function buildNeckSVG(host) {
  const NS = 'http://www.w3.org/2000/svg';
  const half = [
    { d: 'M300 50 H190 L120 120 V300 L215 410 L300 610', w: 22 },
    { d: 'M300 130 H222 L186 166 V280 L252 362 L300 470', w: 12 },
    { d: 'M300 200 H250 L236 214 V262', w: 8 },
    { d: 'M120 300 H70 L40 330 V430', w: 14 },
    { d: 'M186 222 H150', w: 6 },
    { d: 'M300 690 L262 620', w: 10 },
  ];
  const fillD =
    'M300 50 H190 L120 120 V300 L215 410 L300 610 V470 L252 362 L186 280 V166 L222 130 H300 Z';
  const dots = [[120, 120, 9], [186, 166, 7], [40, 430, 9], [236, 262, 6]];

  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 600 740');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Ornamento simétrico em V');
  const strokes = [];
  const fills = [];
  const circles = [];

  const group = (transform) => {
    const g = document.createElementNS(NS, 'g');
    if (transform) g.setAttribute('transform', transform);
    const f = document.createElementNS(NS, 'path');
    f.setAttribute('d', fillD);
    f.setAttribute('class', 'orn-fill');
    g.appendChild(f);
    fills.push(f);
    half.forEach(({ d, w }) => {
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', d);
      p.setAttribute('class', 'orn-stroke');
      p.setAttribute('stroke-width', w);
      g.appendChild(p);
      strokes.push(p);
    });
    dots.forEach(([cx, cy, r]) => {
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', cx);
      c.setAttribute('cy', cy);
      c.setAttribute('r', r);
      c.setAttribute('class', 'orn-dot');
      g.appendChild(c);
      circles.push(c);
    });
    svg.appendChild(g);
  };
  group('');
  group('translate(600 0) scale(-1 1)');
  host.appendChild(svg);
  strokes.forEach((p) => {
    const len = p.getTotalLength();
    p.style.strokeDasharray = len;
    p.style.strokeDashoffset = len;
  });
  return { strokes, fills, circles };
}
