import { makeScene } from './scene.js';
import { makeTicker } from '../anim.js';

/* Two generic charts, driven by a spec, so every result slide shares one look.

   barChart:  panels side by side, groups of bars inside each panel, one bar per
              series, a standard-deviation whisker, an optional chance line.
   lineChart: a grid of small panels, one line per series, with an optional band
              (lo, hi) or error bars, and horizontal reference lines.

   Both reveal their content step by step: spec.reveal lists, for each step,
   which groups (bars) or which series (lines) appear. */

const NAVY = '#243B54', SLATE = '#8A9AA8', RULE = '#DCE3E8';
export const CHANCE = '#B2182B';

function text(sc, parent, x, y, s, o = {}) {
  const n = sc.node(parent, 'text', {
    x, y, 'text-anchor': o.anchor ?? 'middle', 'font-size': o.size ?? 17,
    'font-weight': o.weight ?? 400, fill: o.fill ?? SLATE,
    'font-family': o.mono ? 'var(--mono)' : 'var(--sans)'
  });
  n.textContent = s;
  return n;
}

// one legend row, centred on cx
function legend(sc, parent, cx, y, items, { size = 18, gap = 38 } = {}) {
  const widths = items.map((it) => 34 + it.label.length * size * 0.53);
  const total = widths.reduce((s, w) => s + w, 0) + gap * (items.length - 1);
  let x = cx - total / 2;
  items.forEach((it, i) => {
    if (it.line) {
      sc.node(parent, 'line', {
        x1: x, y1: y - 6, x2: x + 26, y2: y - 6, stroke: it.color, 'stroke-width': 3,
        'stroke-dasharray': it.dash ?? 'none'
      });
      if (it.marker) marker(sc, parent, it.marker, x + 13, y - 6, it.color);
    } else {
      sc.node(parent, 'rect', { x, y: y - 12, width: 26, height: 13, rx: 2,
                                fill: it.color, 'fill-opacity': it.dim ? 0.55 : 0.92 });
    }
    text(sc, parent, x + 34, y, it.label, { anchor: 'start', size, fill: NAVY });
    x += widths[i] + gap;
  });
}

function marker(sc, parent, kind, x, y, color) {
  if (kind === 'square')
    return sc.node(parent, 'rect', { x: x - 4.5, y: y - 4.5, width: 9, height: 9, fill: color });
  if (kind === 'diamond')
    return sc.node(parent, 'path', { d: `M${x} ${y - 6}L${x + 6} ${y}L${x} ${y + 6}L${x - 6} ${y}Z`, fill: color });
  if (kind === 'open')
    return sc.node(parent, 'circle', { cx: x, cy: y, r: 4.6, fill: '#fff', stroke: color, 'stroke-width': 2 });
  return sc.node(parent, 'circle', { cx: x, cy: y, r: 4.6, fill: color });
}

/* ====================================================================
   Bars
   ==================================================================== */
export function barChart(el, spec) {
  const W = spec.width ?? 1560, H = spec.height ?? 600;
  const sc = makeScene(el, { width: W, height: H });
  const ticker = makeTicker();
  const g = sc.g();

  const AX = spec.axisX ?? 86, GAP = spec.gap ?? 66;
  const Y0 = spec.top ?? 128, Y1 = H - (spec.bottom ?? 84);
  const NP = spec.panels.length;
  const PW = (W - AX - 62 - GAP * (NP - 1)) / NP;
  const MAX = spec.max, MIN = spec.min ?? 0;
  const scale = (Y1 - Y0) / (MAX - MIN);
  const yOf = (v) => Y1 - (Math.max(v, MIN) - MIN) * scale;
  const NS = spec.series.length;

  legend(sc, g, W / 2, 36, spec.series.map((s) => ({ label: s.label, color: s.color, dim: s.dim })));

  text(sc, g, AX - 58, (Y0 + Y1) / 2, spec.ylabel ?? 'test accuracy (%)', { size: 17 })
    .setAttribute('transform', `rotate(-90 ${AX - 58} ${(Y0 + Y1) / 2})`);

  const bars = [];
  spec.panels.forEach((P, k) => {
    const PX = AX + k * (PW + GAP);
    for (let v = MIN; v <= MAX + 1e-9; v += spec.tick ?? 10) {
      sc.node(g, 'line', { x1: PX, y1: yOf(v), x2: PX + PW, y2: yOf(v), stroke: RULE, 'stroke-width': 1 });
      if (k === 0) text(sc, g, AX - 14, yOf(v) + 6, String(v), { anchor: 'end', size: 15, mono: true });
    }
    sc.node(g, 'line', { x1: PX, y1: Y1, x2: PX + PW, y2: Y1, stroke: SLATE, 'stroke-opacity': .6, 'stroke-width': 1.4 });
    text(sc, g, PX + PW / 2, Y0 - 46, P.title, { size: 22, weight: 650, fill: NAVY });
    if (P.sub) text(sc, g, PX + PW / 2, Y0 - 22, P.sub, { size: 15 });

    const NG = P.groups.length, groupW = PW / NG;
    const barW = Math.min(spec.barMax ?? 64, groupW * 0.78 / NS);
    P.groups.forEach((G, j) => {
      const cx = PX + groupW * (j + 0.5);
      if (G.label) text(sc, g, cx, Y1 + 30, G.label, { size: 18, fill: NAVY, weight: 600 });
      spec.series.forEach((S, i) => {
        const v = G.values[S.key];
        if (!v) return;
        const x = cx + (i - NS / 2) * (barW + 4) + 2;
        const rect = sc.node(g, 'rect', { x, width: barW, rx: 2, fill: S.color,
                                          'fill-opacity': S.dim ? 0.55 : 0.92 });
        const whisk = sc.node(g, 'path', { fill: 'none', stroke: NAVY, 'stroke-opacity': .65, 'stroke-width': 1.4 });
        const val = spec.values === false ? null
          : text(sc, g, x + barW / 2, 0, v[0].toFixed(1), { size: spec.valueSize ?? 16, fill: NAVY, mono: true, weight: 600 });
        if (S.under) text(sc, g, x + barW / 2, Y1 + 26, S.under, { size: 16, fill: NAVY });
        bars.push({ rect, whisk, val, x, w: barW, m: v[0], sd: v[1] ?? 0, group: j, series: S.key });
      });
    });
    if (P.chance != null) {
      sc.node(g, 'line', { x1: PX, y1: yOf(P.chance), x2: PX + PW, y2: yOf(P.chance),
                           stroke: CHANCE, 'stroke-width': 1.6, 'stroke-dasharray': '6 5' });
      text(sc, g, PX + PW + 6, yOf(P.chance) + 5, 'chance', { anchor: 'start', size: 14, fill: CHANCE });
    }
  });

  // step at which a bar appears
  const appearAt = (b) => {
    if (!spec.reveal) return 0;
    for (let s = 0; s < spec.reveal.length; s++) {
      const r = spec.reveal[s];
      if (r.includes(spec.revealBy === 'series' ? b.series : b.group)) return s + 1;
    }
    return 0;
  };
  bars.forEach((b) => { b.at = appearAt(b); });

  let step = 0, lastT = 1;
  function render(t = lastT) {
    t = Math.max(0, Math.min(1, t));
    lastT = t;
    bars.forEach((b) => {
      const p = step > b.at ? 1 : step === b.at ? t : 0;
      const top = yOf(b.m), h = Math.max(0, (Y1 - top) * p), y = Y1 - h;
      b.rect.setAttribute('y', y); b.rect.setAttribute('height', h);
      b.rect.setAttribute('opacity', p > 0.01 ? 1 : 0);
      const e = b.sd * scale * p, cx = b.x + b.w / 2, cap = Math.min(7, b.w * 0.3);
      b.whisk.setAttribute('d', `M${cx - cap} ${y - e}H${cx + cap}M${cx} ${y - e}V${y + e}M${cx - cap} ${y + e}H${cx + cap}`);
      b.whisk.setAttribute('opacity', p > 0.85 && b.sd ? 1 : 0);
      if (b.val) { b.val.setAttribute('y', y - e - 9); b.val.setAttribute('opacity', p > 0.9 ? 1 : 0); }
    });
  }
  const ghost = el.classList.contains('ghost');
  if (ghost) step = 99;
  render(1);
  return {
    setStep(n) {
      if (ghost || n === step) return;
      const back = n < step; step = n;
      ticker.run(back ? 0 : 800, render, { instant: back });
    },
    activate() {}, deactivate() { ticker.stop(); }
  };
}

/* ====================================================================
   Lines
   ==================================================================== */
export function lineChart(el, spec) {
  const W = spec.width ?? 1560, H = spec.height ?? 640;
  const sc = makeScene(el, { width: W, height: H });
  const ticker = makeTicker();
  const g = sc.g();

  const cols = spec.cols, rows = spec.rows ?? 1;
  const AX = spec.axisX ?? 110, TOP = spec.top ?? 92, BOT = spec.bottom ?? 70;
  const GX = spec.gapX ?? 60, GY = spec.gapY ?? 70;
  const PW = (W - AX - 24 - GX * (cols - 1)) / cols;
  const PH = (H - TOP - BOT - GY * (rows - 1)) / rows;

  if (spec.legend) legend(sc, g, W / 2, 34, spec.legend.map((l) => ({ ...l, line: true })));

  const lines = [];
  spec.panels.forEach((P, k) => {
    const c = k % cols, r = Math.floor(k / cols);
    const PX = AX + c * (PW + GX), PY = TOP + r * (PH + GY);
    const lx = (x) => P.xlog ? Math.log(x) : x;
    const xOf = (x) => PX + (lx(x) - lx(P.xmin)) / (lx(P.xmax) - lx(P.xmin)) * PW;
    const yOf = (y) => PY + PH - (Math.max(P.ymin, Math.min(P.ymax, y)) - P.ymin) / (P.ymax - P.ymin) * PH;

    // frame and grid
    (P.yticks ?? []).forEach((v) => {
      sc.node(g, 'line', { x1: PX, y1: yOf(v), x2: PX + PW, y2: yOf(v), stroke: RULE, 'stroke-width': 1 });
      if (c === 0 || spec.allY) text(sc, g, PX - 12, yOf(v) + 5, String(v), { anchor: 'end', size: 14, mono: true });
    });
    (P.xticks ?? []).forEach(([v, lab]) => {
      sc.node(g, 'line', { x1: xOf(v), y1: PY, x2: xOf(v), y2: PY + PH, stroke: RULE, 'stroke-width': 1 });
      if (r === rows - 1 || spec.allX) text(sc, g, xOf(v), PY + PH + 24, lab, { size: 14, mono: true });
    });
    sc.node(g, 'rect', { x: PX, y: PY, width: PW, height: PH, fill: 'none', stroke: SLATE, 'stroke-opacity': .5 });
    if (P.title) text(sc, g, PX + PW / 2, PY - 14, P.title, { size: 19, weight: 650, fill: NAVY });
    if (P.rowLabel) {
      const t = text(sc, g, AX - 74, PY + PH / 2, P.rowLabel, { size: 18, weight: 650, fill: NAVY });
      t.setAttribute('transform', `rotate(-90 ${AX - 74} ${PY + PH / 2})`);
    }

    (P.hlines ?? []).forEach((h) => {
      sc.node(g, 'line', { x1: PX, y1: yOf(h.y), x2: PX + PW, y2: yOf(h.y), stroke: h.color,
                           'stroke-width': h.width ?? 1.6, 'stroke-dasharray': h.dash ?? '6 5' });
      if (h.label) text(sc, g, PX + PW - 6, yOf(h.y) - 7, h.label, { anchor: 'end', size: 13, fill: h.color });
    });

    // one clip per series, its width grows when the series appears
    P.series.forEach((S) => {
      const id = `${sc.uid}-c${lines.length}`;
      const cp = sc.node(sc.svg, 'clipPath', { id });
      const cr = sc.node(cp, 'rect', { x: PX - 12, y: PY - 30, width: 0, height: PH + 60 });
      const sg = sc.g(g);
      sg.setAttribute('clip-path', `url(#${id})`);
      if (S.lo && S.hi) {
        const up = S.x.map((x, i) => `${xOf(x).toFixed(1)} ${yOf(S.hi[i]).toFixed(1)}`);
        const dn = S.x.map((x, i) => `${xOf(x).toFixed(1)} ${yOf(S.lo[i]).toFixed(1)}`).reverse();
        sc.node(sg, 'path', { d: 'M' + up.join('L') + 'L' + dn.join('L') + 'Z', fill: S.color, 'fill-opacity': .14 });
      }
      const d = S.pts.map(([x, y], i) => `${i ? 'L' : 'M'}${xOf(x).toFixed(1)} ${yOf(y).toFixed(1)}`).join('');
      sc.node(sg, 'path', { d, fill: 'none', stroke: S.color, 'stroke-width': S.width ?? 2.8,
                            'stroke-dasharray': S.dash ?? 'none', 'stroke-linejoin': 'round' });
      if (S.err) S.pts.forEach(([x, y], i) => {
        const e = S.err[i];
        sc.node(sg, 'path', { d: `M${xOf(x)} ${yOf(y - e)}V${yOf(y + e)}`, stroke: S.color, 'stroke-width': 1.6 });
      });
      if (S.marker) {
        const every = S.markEvery ?? 1;
        S.pts.forEach(([x, y], i) => { if (i % every === 0) marker(sc, sg, S.marker, xOf(x), yOf(y), S.color); });
      }
      if (S.endLabel) {
        const [x, y] = S.pts.at(-1);
        text(sc, sg, xOf(x) + 8, yOf(y) + 5 + (S.endDy ?? 0), S.endLabel, { anchor: 'start', size: 15, fill: S.color, weight: 650 });
      }
      lines.push({ cr, w: PW + 120, key: S.key });
    });
  });

  if (spec.xlabel) text(sc, g, AX + (W - AX) / 2, H - 14, spec.xlabel, { size: 17 });
  if (spec.ylabel) {
    const t = text(sc, g, 22, TOP + (H - TOP - BOT) / 2, spec.ylabel, { size: 17 });
    t.setAttribute('transform', `rotate(-90 22 ${TOP + (H - TOP - BOT) / 2})`);
  }

  const appearAt = (key) => {
    if (!spec.reveal) return 0;
    const s = spec.reveal.findIndex((r) => r.includes(key));
    return s < 0 ? 0 : s + 1;
  };
  lines.forEach((l) => { l.at = appearAt(l.key); });

  let step = 0, lastT = 1;
  function render(t = lastT) {
    t = Math.max(0, Math.min(1, t));
    lastT = t;
    lines.forEach((l) => {
      const p = step > l.at ? 1 : step === l.at ? t : 0;
      l.cr.setAttribute('width', (l.w * p).toFixed(1));
    });
  }
  const ghost = el.classList.contains('ghost');
  if (ghost) step = 99;
  render(1);
  return {
    setStep(n) {
      if (ghost || n === step) return;
      const back = n < step; step = n;
      ticker.run(back ? 0 : 1300, render, { instant: back });
    },
    activate() {}, deactivate() { ticker.stop(); }
  };
}
