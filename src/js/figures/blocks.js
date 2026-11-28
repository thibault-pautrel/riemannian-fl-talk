import { symMatrix, red } from '../data/matrices.js';

/* Shared drawing helpers for the block diagrams (SPDNet, EEGNet, federated
   scenarios). Everything is plain SVG, so the diagrams can zoom through their
   viewBox without the labels drifting. */

export const COL = {
  bimap: '#0072B2', bimapT: '#E7F1F9',
  reeig: '#009E73', reeigT: '#E4F5EE',
  bn:    '#CC79A7', bnT:    '#F8EAF2',
  log:   '#E69F00', logT:   '#FCF2DF',
  fc:    '#5A6EC8', fcT:    '#EDEFF9',
  grey:  '#8A9AA8', greyT:  '#F2F5F7',
  navy:  '#243B54', slate:  '#5A6B7A'
};

// text with subscripts: "W_ℓ", "d_{ℓ-1}" become <tspan baseline-shift="sub">
export function rich(sc, parent, x, y, s, o = {}) {
  const t = sc.node(parent, 'text', {
    x, y, 'text-anchor': o.anchor ?? 'middle', 'font-size': o.size ?? 20,
    'font-weight': o.weight ?? 400, fill: o.fill ?? COL.navy,
    'font-family': o.mono ? 'var(--mono)' : 'var(--sans)',
    'font-style': o.italic ? 'italic' : 'normal'
  });
  const re = /_\{([^}]*)\}|_(.)/g;
  let last = 0, m;
  const plain = (str) => { if (str) t.appendChild(document.createTextNode(str)); };
  while ((m = re.exec(s))) {
    plain(s.slice(last, m.index));
    const sub = sc.node(t, 'tspan', { 'baseline-shift': 'sub', 'font-size': '72%' });
    sub.textContent = m[1] ?? m[2];
    last = re.lastIndex;
  }
  plain(s.slice(last));
  return t;
}

export function arrow(sc, parent, x1, x2, y, o = {}) {
  return sc.node(parent, 'path', {
    d: `M${x1} ${y}H${x2}`, stroke: o.color ?? COL.navy, 'stroke-width': o.width ?? 1.8,
    fill: 'none', 'marker-end': sc.arrow('navy'), opacity: o.opacity ?? 1
  });
}

// a layer: coloured top bar, tinted box, name and one sub line
export function layerBox(sc, parent, b) {
  const g = sc.g(parent);
  const bar = sc.node(g, 'rect', { x: b.x, y: b.y, width: b.w, height: b.bar ?? 9, rx: 2, fill: b.color });
  const box = sc.node(g, 'rect', {
    x: b.x, y: b.y + (b.bar ?? 9), width: b.w, height: b.h - (b.bar ?? 9), rx: 4,
    fill: b.tint, stroke: b.color, 'stroke-width': b.stroke ?? 1.8,
    'stroke-dasharray': b.dash ?? 'none'
  });
  const cy = b.y + b.h / 2;
  const name = rich(sc, g, b.x + b.w / 2, cy + (b.sub ? -4 : 8), b.label,
                    { size: b.size ?? 26, weight: 650, fill: b.textColor ?? b.color });
  let sub = null;
  if (b.sub) sub = rich(sc, g, b.x + b.w / 2, cy + 30, b.sub, { size: b.subSize ?? 17, fill: COL.slate });
  return { g, bar, box, name, sub };
}

// a covariance matrix, drawn as a red heatmap, optionally as a stack of trials
export function covGlyph(sc, parent, x, y, size, { n = 5, seed = 5, stack = 0, stroke = '#9A3D42' } = {}) {
  const g = sc.g(parent);
  for (let s = stack; s >= 0; s--) {
    const ox = x + s * size * 0.11, oy = y + s * size * 0.11;
    const M = symMatrix(n, seed + 7 * s), c = size / n;
    for (let a = 0; a < n; a++)
      for (let b = 0; b < n; b++)
        sc.node(g, 'rect', { x: ox + b * c, y: oy + a * c, width: c + 0.4, height: c + 0.4, fill: red(M[a][b]) });
    sc.node(g, 'rect', { x: ox, y: oy, width: size, height: size, fill: 'none', stroke, 'stroke-width': 1.2 });
  }
  return g;
}

// a few EEG-like traces, deterministic
export function traceGlyph(sc, parent, x, y, w, h, { rows = 5, colors } = {}) {
  const g = sc.g(parent);
  const pal = colors ?? ['#0072B2', '#3A88C0', '#5B6FB8', '#7A5FB0', '#9A55A8'];
  for (let r = 0; r < rows; r++) {
    const base = y + h * (r + 0.5) / rows, amp = h / rows * 0.36;
    let d = '';
    for (let k = 0; k <= 60; k++) {
      const t = k / 60;
      const v = Math.sin(2 * Math.PI * (3 + r) * t + r) * 0.6 + Math.sin(2 * Math.PI * (9 + 2 * r) * t) * 0.4;
      d += (k ? 'L' : 'M') + (x + w * t).toFixed(1) + ' ' + (base - amp * v).toFixed(1);
    }
    sc.node(g, 'path', { d, fill: 'none', stroke: pal[r % pal.length], 'stroke-width': 1.3 });
  }
  sc.node(g, 'rect', { x, y, width: w, height: h, fill: 'none', stroke: '#C3D0DA' });
  return g;
}
