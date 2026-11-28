import { makeScene } from './scene.js';
import { makeTicker } from '../anim.js';
import { COL, rich, arrow, layerBox, covGlyph, traceGlyph } from './blocks.js';

/* Block diagrams of the personalisation part.

   flScenarios: SPDNet drawn once per federated scenario, each layer coloured
                by what happens to its parameters: sent to the server, kept on
                the client, or none to send.
   archPair:    EEGNet, then SPDNet under it, on the same columns, so the
                common head and the different trunks line up. */

const SENT = '#0072B2', SENT_T = '#DCEBF6';
const KEPT = '#D55E00', KEPT_T = '#FBE7DB';
const NONE = COL.grey, NONE_T = COL.greyT;

const STYLE = {
  sent: { color: SENT, tint: SENT_T, stroke: 3 },
  kept: { color: KEPT, tint: KEPT_T, stroke: 3 },
  none: { color: NONE, tint: NONE_T, stroke: 1.6, textColor: COL.slate }
};

function legendRow(sc, g, cx, y, items) {
  const widths = items.map((it) => 40 + it.label.length * 9.4);
  const total = widths.reduce((a, b) => a + b, 0) + 40 * (items.length - 1);
  let x = cx - total / 2;
  items.forEach((it, i) => {
    sc.node(g, 'rect', { x, y: y - 16, width: 28, height: 20, rx: 3, fill: it.tint, stroke: it.color, 'stroke-width': it.stroke });
    rich(sc, g, x + 38, y, it.label, { anchor: 'start', size: 18 });
    x += widths[i] + 40;
  });
}

/* ---- scenarios ------------------------------------------------------- */

function scenarios(el, rows, { withBN = false } = {}) {
  const RH = 196, TOP = 104;
  const CW = 1600, CH = TOP + RH * rows.length + 10;
  const sc = makeScene(el, { width: CW, height: CH });
  const ticker = makeTicker();
  const g = sc.g();

  legendRow(sc, g, CW / 2, 34, [
    { label: 'sent to the server, aggregated', ...STYLE.sent },
    { label: 'trained on the client, never sent', ...STYLE.kept },
    { label: 'no learnable parameter', ...STYLE.none }
  ]);

  // layer geometry, shared by the rows
  const LAY = withBN
    ? [{ k: 'bimap', x: 330, w: 176, label: 'BiMap(W_ℓ)' }, { k: 'reeig', x: 530, w: 156, label: 'ReEig(ε_ℓ)' },
       { k: 'bn', x: 710, w: 150, label: 'BatchNorm' }, { k: 'log', x: 884, w: 130, label: 'LogEig' },
       { k: 'fc', x: 1110, w: 150, label: 'FC(ξ, β)' }]
    : [{ k: 'bimap', x: 330, w: 190, label: 'BiMap(W_ℓ)' }, { k: 'reeig', x: 550, w: 176, label: 'ReEig(ε_ℓ)' },
       { k: 'log', x: 756, w: 156, label: 'LogEig' }, { k: 'fc', x: 1100, w: 170, label: 'FC(ξ, β)' }];
  const vechX = withBN ? 1062 : 1006;

  const rowG = rows.map((R, r) => {
    const rg = sc.g(g);
    const y = TOP + r * RH, h = 120, mid = y + h / 2;
    rich(sc, rg, 0, mid - 6, R.title, { anchor: 'start', size: 25, weight: 700 });
    if (R.subtitle) rich(sc, rg, 0, mid + 22, R.subtitle, { anchor: 'start', size: 16, fill: COL.slate });
    covGlyph(sc, rg, 236, mid - 30, 54, { n: 5, seed: 11, stack: 1 });
    arrow(sc, rg, 300, LAY[0].x - 6, mid);
    LAY.forEach((L, i) => {
      const role = R.role[L.k] ?? 'none';
      layerBox(sc, rg, { x: L.x, y, w: L.w, h, label: L.label, size: 23, bar: 0, ...STYLE[role] });
      if (role === 'sent') rich(sc, rg, L.x + L.w / 2, y - 10, '⇅ server', { size: 17, fill: SENT, weight: 650, mono: true });
      if (role === 'kept') rich(sc, rg, L.x + L.w / 2, y - 10, 'stays local', { size: 17, fill: KEPT, weight: 650, mono: true });
      const next = LAY[i + 1];
      if (next && next.k !== 'fc') arrow(sc, rg, L.x + L.w + 5, next.x - 5, mid);
    });
    const log = LAY.find((L) => L.k === 'log'), fc = LAY.find((L) => L.k === 'fc');
    arrow(sc, rg, log.x + log.w + 5, vechX - 28, mid);
    sc.node(rg, 'circle', { cx: vechX, cy: mid, r: 26, fill: NONE_T, stroke: NONE, 'stroke-width': 1.4 });
    rich(sc, rg, vechX, mid + 5, 'Vech', { size: 14, weight: 600, fill: COL.slate });
    arrow(sc, rg, vechX + 30, fc.x - 5, mid);
    arrow(sc, rg, fc.x + fc.w + 5, fc.x + fc.w + 34, mid);
    rich(sc, rg, fc.x + fc.w + 52, mid + 9, 'ŷ', { size: 28 });
    if (R.note) rich(sc, rg, 1368, mid + 4, R.note, { anchor: 'start', size: 21, fill: COL.navy, weight: 600 });
    if (R.note2) rich(sc, rg, 1368, mid + 32, R.note2, { anchor: 'start', size: 18, fill: COL.slate });
    return rg;
  });

  let step = 0;
  function render(t) {
    rowG.forEach((rg, r) => {
      const at = rows[r].at ?? r;
      rg.setAttribute('opacity', step > at ? 1 : step === at ? t : 0);
    });
  }
  const ghost = el.classList.contains('ghost');
  if (ghost) step = 99;
  render(1);
  return {
    setStep(n) {
      if (ghost || n === step) return;
      const back = n < step; step = n;
      ticker.run(back ? 0 : 600, render, { instant: back });
    },
    activate() {}, deactivate() { ticker.stop(); }
  };
}

export const flScenarios = (el) => scenarios(el, [
  { title: 'Standard FL', subtitle: 'one model for all', at: 0,
    role: { bimap: 'sent', fc: 'sent' }, note: 'sent: W_ℓ and (ξ, β)', note2: 'one shared classifier' },
  { title: 'Personalised FL', subtitle: 'FedPer', at: 1,
    role: { bimap: 'sent', fc: 'kept' }, note: 'sent: W_ℓ only', note2: 'one classifier per subject' }
]);

export const flScenariosBN = (el) => scenarios(el, [
  { title: 'Shared BN', subtitle: 'personalised FL', at: 0,
    role: { bimap: 'sent', bn: 'sent', fc: 'kept' }, note: 'one batch mean', note2: 'for all subjects' },
  { title: 'Local BN', subtitle: 'personalised FL, FedBN', at: 0,
    role: { bimap: 'sent', bn: 'kept', fc: 'kept' }, note: 'one batch mean', note2: 'per subject' }
], { withBN: true });

/* ---- EEGNet over SPDNet ------------------------------------------------ */

export function archPair(el) {
  const CW = 1600, CH = 560;
  const sc = makeScene(el, { width: CW, height: CH });
  const ticker = makeTicker();
  const g = sc.g();

  const BAND = { x: 230, w: 960 }, HEAD = { x: 1240, w: 170 };
  const rowY = [130, 352], h = 120;

  // column headers
  const hdr = sc.g(g);
  rich(sc, hdr, 110, 36, 'input', { size: 18, fill: COL.slate, mono: true });
  rich(sc, hdr, BAND.x + BAND.w / 2, 36, 'trunk: builds the representation', { size: 18, fill: COL.slate, mono: true });
  rich(sc, hdr, HEAD.x + HEAD.w / 2, 36, 'head', { size: 18, fill: COL.slate, mono: true });

  const trunkBand = sc.g(g);
  const headBand = sc.g(g);

  // EEGNet
  const e = sc.g(g);
  {
    const y = rowY[0], mid = y + h / 2;
    sc.node(trunkBand, 'rect', { x: BAND.x - 14, y: y - 18, width: BAND.w + 28, height: h + 36, rx: 10, fill: '#EEF3F6' });
    rich(sc, e, 20, y - 30, 'EEGNet', { anchor: 'start', size: 24, weight: 700, fill: '#009E73' });
    traceGlyph(sc, e, 40, mid - 42, 130, 84, { rows: 6 });
    rich(sc, e, 105, y + h + 28, 'raw trial X', { size: 16, fill: COL.slate });
    arrow(sc, e, 178, BAND.x + 6, mid);
    layerBox(sc, e, { x: BAND.x + 16, y, w: 400, h, label: 'Temporal + spatial conv', sub: 'BN · ELU · pool · dropout',
                      size: 24, color: COL.bimap, tint: COL.bimapT });
    arrow(sc, e, BAND.x + 422, BAND.x + 452, mid);
    layerBox(sc, e, { x: BAND.x + 458, y, w: 360, h, label: 'Separable conv', sub: 'BN · ELU · pool · dropout',
                      size: 24, color: COL.bimap, tint: COL.bimapT });
    arrow(sc, e, BAND.x + 824, 1102, mid);
    sc.node(e, 'circle', { cx: 1134, cy: mid, r: 30, fill: NONE_T, stroke: NONE });
    rich(sc, e, 1134, mid + 5, 'flatten', { size: 13, fill: COL.slate, weight: 600 });
    arrow(sc, e, 1168, HEAD.x - 4, mid);
    layerBox(sc, e, { x: HEAD.x, y, w: HEAD.w, h, label: 'FC', sub: '+ softmax', size: 26, color: COL.fc, tint: COL.fcT });
    arrow(sc, e, HEAD.x + HEAD.w + 5, HEAD.x + HEAD.w + 36, mid);
    rich(sc, e, HEAD.x + HEAD.w + 58, mid + 10, 'ŷ', { size: 30 });
  }

  // SPDNet, the recall
  const s = sc.g(g);
  {
    const y = rowY[1], mid = y + h / 2;
    sc.node(s, 'rect', { x: BAND.x - 14, y: y - 18, width: BAND.w + 28, height: h + 36, rx: 10, fill: '#EEF3F6' });
    rich(sc, s, 20, y - 30, 'SPDNet', { anchor: 'start', size: 24, weight: 700, fill: '#6B3FA0' });
    covGlyph(sc, s, 52, mid - 46, 84, { n: 6, seed: 5, stack: 1 });
    rich(sc, s, 105, y + h + 28, 'covariance Σ', { size: 16, fill: COL.slate });
    arrow(sc, s, 178, BAND.x + 6, mid);
    layerBox(sc, s, { x: BAND.x + 16, y, w: 230, h, label: 'BiMap(W_ℓ)', sub: 'W_ℓ on Stiefel', size: 24, color: COL.bimap, tint: COL.bimapT });
    arrow(sc, s, BAND.x + 252, BAND.x + 282, mid);
    layerBox(sc, s, { x: BAND.x + 288, y, w: 230, h, label: 'ReEig(ε_ℓ)', sub: 'spectral ReLU', size: 24, color: COL.reeig, tint: COL.reeigT });
    arrow(sc, s, BAND.x + 524, BAND.x + 554, mid);
    layerBox(sc, s, { x: BAND.x + 560, y, w: 258, h, label: 'LogEig', sub: 'to a vector space', size: 24, color: COL.log, tint: COL.logT });
    arrow(sc, s, BAND.x + 824, 1102, mid);
    sc.node(s, 'circle', { cx: 1134, cy: mid, r: 30, fill: NONE_T, stroke: NONE });
    rich(sc, s, 1134, mid + 5, 'Vech', { size: 14, fill: COL.slate, weight: 600 });
    arrow(sc, s, 1168, HEAD.x - 4, mid);
    layerBox(sc, s, { x: HEAD.x, y, w: HEAD.w, h, label: 'FC', sub: '+ softmax', size: 26, color: COL.fc, tint: COL.fcT });
    arrow(sc, s, HEAD.x + HEAD.w + 5, HEAD.x + HEAD.w + 36, mid);
    rich(sc, s, HEAD.x + HEAD.w + 58, mid + 10, 'ŷ', { size: 30 });
  }

  // the common head, and what differs
  sc.node(headBand, 'rect', { x: HEAD.x - 16, y: rowY[0] - 22, width: HEAD.w + 32, height: rowY[1] + h + 48 - rowY[0],
                              rx: 12, fill: 'none', stroke: COL.fc, 'stroke-width': 2.6, 'stroke-dasharray': '9 6' });
  const ann = sc.g(g);
  rich(sc, ann, HEAD.x + HEAD.w / 2, CH - 12, 'same linear head', { size: 18, fill: COL.fc, weight: 650 });
  rich(sc, ann, BAND.x + BAND.w / 2, CH - 12, 'Euclidean convolutions  vs  Stiefel weights', { size: 18, fill: COL.navy, weight: 650 });

  let step = 0;
  function render(t) {
    s.setAttribute('opacity', step >= 1 ? (step === 1 ? t : 1) : 0);
    const a = step >= 2 ? (step === 2 ? t : 1) : 0;
    headBand.setAttribute('opacity', a); ann.setAttribute('opacity', a);
  }
  const ghost = el.classList.contains('ghost');
  if (ghost) step = 99;
  render(1);
  return {
    setStep(n) {
      if (ghost || n === step) return;
      const back = n < step; step = n;
      ticker.run(back ? 0 : 600, render, { instant: back });
    },
    activate() {}, deactivate() { ticker.stop(); }
  };
}

/* ---- one covariance matrix, large, with its spectrum ------------------- */

export function covMatrix(el) {
  const sc = makeScene(el, { width: 620, height: 560 });
  const g = sc.g();
  covGlyph(sc, g, 40, 60, 380, { n: 8, seed: 17 });
  // the diagonal, axis of symmetry
  sc.node(g, 'line', { x1: 40, y1: 60, x2: 420, y2: 440, stroke: '#243B54', 'stroke-width': 1.6, 'stroke-dasharray': '6 6', opacity: .55 });
  rich(sc, g, 230, 486, 'symmetric', { size: 19, fill: COL.slate });
  // eigenvalues, all positive
  const lam = [150, 104, 72, 50, 34, 22, 14, 9];
  lam.forEach((h, i) => sc.node(g, 'rect', { x: 470 + i * 16, y: 440 - h, width: 12, height: h, fill: '#B2182B', 'fill-opacity': .75 }));
  sc.node(g, 'line', { x1: 462, y1: 440, x2: 604, y2: 440, stroke: '#243B54', 'stroke-width': 1.4 });
  rich(sc, g, 534, 486, 'eigenvalues > 0', { size: 19, fill: COL.slate });
  const lab = sc.label('$\\Sigma\\in\\mathcal{S}^{++}_C$');
  lab.node.style.fontSize = '30px';
  lab.moveTo({ x: 230, y: 24 }); lab.show(true);
  return { setStep() {}, activate() {}, deactivate() {} };
}
