import { makeScene } from './scene.js';
import { makeTicker } from '../anim.js';
import { symMatrix, red } from '../data/matrices.js';
import { COL, rich, arrow, layerBox, covGlyph } from './blocks.js';

/* SPDNet, wide diagram. Under the layers, a track shows the size of the
   representation after each layer, with the BNCI2014-001 values.
   Steps 1 to 5 zoom on BiMap, ReEig, BatchNorm, LogEig and the FC layer, each
   with a detail card. Step 6 returns to the overview. */

const CW = 1760, CH = 660;
const BY = 150, BH = 220, MID = BY + BH / 2;
const ZW = 980, ZH = ZW * CH / CW;

const L = {
  bimap: { x: 224,  w: 214, label: 'BiMap(W_ℓ)', sub: 'W_ℓ ∈ St(d_{ℓ−1}, d_ℓ)', color: COL.bimap, tint: COL.bimapT },
  reeig: { x: 476,  w: 214, label: 'ReEig(ε_ℓ)', sub: 'λ ↦ max(ε_ℓ, λ)',         color: COL.reeig, tint: COL.reeigT },
  bn:    { x: 728,  w: 200, label: 'BatchNorm',  sub: 'optional',               color: COL.bn,    tint: '#FCF5F9', dash: '9 6', bar: 0 },
  log:   { x: 1000, w: 170, label: 'LogEig',     sub: 'λ ↦ log λ',              color: COL.log,   tint: COL.logT },
  fc:    { x: 1350, w: 210, label: 'FC',         sub: 'ξ, β',                   color: COL.fc,    tint: COL.fcT }
};
const ORDER = ['bimap', 'reeig', 'bn', 'log', 'fc'];
const SIDE = { bimap: 'right', reeig: 'right', bn: 'right', log: 'left', fc: 'left' };
const VECH = { cx: 1262, r: 34 };

const mat = (M, x, y, size) => {
  const n = M.length, c = size / n;
  let s = '';
  for (let a = 0; a < n; a++)
    for (let b = 0; b < n; b++)
      s += `<rect x="${(x + b * c).toFixed(1)}" y="${(y + a * c).toFixed(1)}" width="${(c + .4).toFixed(1)}" ` +
           `height="${(c + .4).toFixed(1)}" fill="${red(M[a][b])}"/>`;
  return s + `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="none" stroke="#9A3D42" stroke-width="1.2"/>`;
};
const ARROW = (id) => `<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5"
  markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#243B54"/></marker></defs>`;

const CARDS = {
  bimap: {
    tag: 'Stiefel weight',
    eq: '$X_\\ell = W_\\ell^{\\top} X_{\\ell-1} W_\\ell,\\quad W_\\ell\\in\\mathrm{St}(d_{\\ell-1},d_\\ell)$',
    body: '$W_\\ell^{\\top}W_\\ell=I$: the output stays SPD, and the size drops from $d_{\\ell-1}$ to $d_\\ell$.',
    art: `<svg viewBox="0 0 320 124">${ARROW('bm-a')}
      ${mat(symMatrix(6, 3), 10, 18, 80)}
      <path d="M98 58H124" stroke="#243B54" stroke-width="1.4" marker-end="url(#bm-a)"/>
      <rect x="130" y="40" width="54" height="36" rx="3" fill="#fff" stroke="#0072B2" stroke-width="1.7"/>
      <text x="157" y="64" text-anchor="middle" font-size="18" font-weight="600" fill="#0072B2">W</text>
      <path d="M190 58H216" stroke="#243B54" stroke-width="1.4" marker-end="url(#bm-a)"/>
      ${mat(symMatrix(4, 9), 230, 34, 52)}
      <text x="50" y="116" text-anchor="middle" font-size="13" fill="#707F8F">dₗ₋₁ × dₗ₋₁</text>
      <text x="256" y="116" text-anchor="middle" font-size="13" fill="#707F8F">dₗ × dₗ</text>
    </svg>`
  },
  reeig: {
    tag: 'no learnable parameter',
    eq: '$X_\\ell = U\\max(\\varepsilon_\\ell I,\\Lambda)\\,U^{\\top}$',
    body: 'The analogue of a ReLU, on the spectrum of $U\\Lambda U^{\\top}$. Size unchanged.',
    art: `<svg viewBox="0 0 320 112">
      <line x1="16" y1="84" x2="300" y2="84" stroke="#C8D2DA" stroke-width="1"/>
      <line x1="16" y1="62" x2="300" y2="62" stroke="#009E73" stroke-width="1.2" stroke-dasharray="5 4"/>
      <text x="306" y="66" font-size="14" fill="#009E73">ε</text>
      ${[56, 43, 29, 14, 8, 4].map((h, i) => {
        const x = 28 + i * 44, hi = Math.max(h, 22);
        return `<rect x="${x}" y="${84 - h}" width="24" height="${h}" fill="#CFE0DA"/>` +
               (hi > h ? `<rect x="${x}" y="${84 - hi}" width="24" height="${hi - h}" fill="#009E73" fill-opacity=".55"/>` : '') +
               `<text x="${x + 12}" y="102" text-anchor="middle" font-size="13" fill="#707F8F">λ${'₁₂₃₄₅₆'[i]}</text>`;
      }).join('')}
    </svg>`
  },
  bn: {
    tag: 'optional · GAH mean (Gallet et al., 2027)',
    eq: '$X \\mapsto \\Gamma\\,G^{-1/2}XG^{-1/2}\\,\\Gamma,\\quad G=A\\,\\#_{1/2}\\,H$',
    body: '$G$: geometric mean of the arithmetic mean $A$ and the harmonic mean $H$ of the batch, in closed form. $\\Gamma$: learned bias. Size unchanged.',
    art: `<svg viewBox="0 0 320 120">${ARROW('bn-a')}
      <ellipse cx="80" cy="60" rx="66" ry="44" fill="#F8EAF2" stroke="#CC79A7" stroke-width="1"/>
      ${[[50, 40], [72, 30], [95, 46], [60, 70], [88, 78], [108, 62], [40, 58]].map(([x, y]) =>
        `<circle cx="${x + 8}" cy="${y}" r="4.5" fill="#CC79A7"/>`).join('')}
      <circle cx="80" cy="56" r="6" fill="none" stroke="#243B54" stroke-width="2"/>
      <text x="80" y="114" text-anchor="middle" font-size="13" fill="#707F8F">batch, mean G</text>
      <path d="M152 60H180" stroke="#243B54" stroke-width="1.4" marker-end="url(#bn-a)"/>
      <ellipse cx="248" cy="60" rx="62" ry="44" fill="#F8EAF2" stroke="#CC79A7" stroke-width="1"/>
      ${[[218, 44], [240, 34], [263, 50], [228, 74], [256, 82], [276, 66], [208, 62]].map(([x, y]) =>
        `<circle cx="${x}" cy="${y - 4}" r="4.5" fill="#CC79A7"/>`).join('')}
      <circle cx="242" cy="56" r="6" fill="none" stroke="#243B54" stroke-width="2"/>
      <text x="252" y="114" text-anchor="middle" font-size="13" fill="#707F8F">mean I</text>
    </svg>`
  },
  log: {
    tag: 'no learnable parameter',
    eq: '$X = U\\log(\\Lambda)\\,U^{\\top}$',
    body: 'The matrix logarithm flattens the cone into the symmetric matrices, a vector space. Size unchanged.',
    art: `<svg viewBox="0 0 320 120">${ARROW('lg-a')}
      ${mat(symMatrix(5, 21), 24, 16, 84)}
      <path d="M124 58H184" stroke="#243B54" stroke-width="1.4" marker-end="url(#lg-a)"/>
      <text x="154" y="48" text-anchor="middle" font-size="13" fill="#707F8F">log</text>
      ${mat(symMatrix(5, 23), 206, 16, 84)}
      <text x="66" y="114" text-anchor="middle" font-size="13" fill="#707F8F">SPD</text>
      <text x="248" y="114" text-anchor="middle" font-size="13" fill="#707F8F">symmetric</text>
    </svg>`
  },
  fc: {
    tag: 'Euclidean weights',
    eq: '$\\hat y=\\mathrm{softmax}\\bigl(\\xi\\,\\mathrm{Vech}(X_L)+\\beta\\bigr)$',
    body: '$\\xi\\in\\mathbb{R}^{K\\times d_L(d_L+1)/2}$, $\\beta\\in\\mathbb{R}^{K}$, $K$ classes. A linear classifier on the tangent space at $I$.',
    art: `<svg viewBox="0 0 320 110">${ARROW('fc-a')}
      ${Array.from({ length: 10 }, (_, i) => `<rect x="${12 + i * 10}" y="40" width="10" height="24"
        fill="${red(symMatrix(5, 21)[Math.floor(i / 2)][i % 5])}" stroke="#fff" stroke-width=".6"/>`).join('')}
      <path d="M118 52H146" stroke="#243B54" stroke-width="1.4" marker-end="url(#fc-a)"/>
      <rect x="152" y="30" width="56" height="44" rx="3" fill="#EDEFF9" stroke="#5A6EC8" stroke-width="1.7"/>
      <text x="180" y="58" text-anchor="middle" font-size="16" font-weight="600" fill="#5A6EC8">ξ, β</text>
      <path d="M214 52H240" stroke="#243B54" stroke-width="1.4" marker-end="url(#fc-a)"/>
      ${[46, 18, 10, 26].map((h, i) => `<rect x="${250 + i * 15}" y="${78 - h}" width="11" height="${h}" fill="#5A6EC8"
        fill-opacity="${i === 0 ? .95 : .45}"/>`).join('')}
      <text x="280" y="96" text-anchor="middle" font-size="13" fill="#707F8F">K scores</text>
    </svg>`
  }
};

let instance = 0;
export default function spdnetArch(el) {
  const uid = 'sa' + (++instance);
  const sc = makeScene(el, { width: CW, height: CH });
  const ticker = makeTicker();
  const g = sc.g();
  const ghost = el.classList.contains('ghost');

  // ---- input
  covGlyph(sc, g, 40, MID - 62, 110, { n: 6, seed: 5, stack: 2 });
  rich(sc, g, 104, MID - 86, 'input', { size: 17, fill: COL.slate, mono: true });
  arrow(sc, g, 180, L.bimap.x - 32, MID);

  // ---- the repeated block
  const gx = L.bimap.x - 22, gw = L.bn.x + L.bn.w + 22 - gx;
  sc.node(g, 'rect', { x: gx, y: BY - 34, width: gw, height: BH + 64, rx: 10,
                       fill: '#F3F7FA', stroke: '#8A9AA8', 'stroke-width': 1.4, 'stroke-dasharray': '8 6' });
  rich(sc, g, gx + gw / 2, BY - 48, 'block ℓ,  repeated for ℓ = 1, …, L', { size: 21, weight: 600, fill: COL.slate, mono: true });

  const boxes = {};
  ORDER.forEach((k) => {
    const b = L[k];
    boxes[k] = layerBox(sc, g, { ...b, y: BY, h: BH, size: k === 'bimap' || k === 'reeig' ? 27 : 28 });
  });
  arrow(sc, g, L.bimap.x + L.bimap.w + 5, L.reeig.x - 5, MID);
  arrow(sc, g, L.reeig.x + L.reeig.w + 5, L.bn.x - 5, MID);
  arrow(sc, g, L.bn.x + L.bn.w + 5, L.log.x - 5, MID);
  arrow(sc, g, L.log.x + L.log.w + 5, VECH.cx - VECH.r - 4, MID);
  sc.node(g, 'circle', { cx: VECH.cx, cy: MID, r: VECH.r, fill: COL.greyT, stroke: COL.grey, 'stroke-width': 1.5 });
  rich(sc, g, VECH.cx, MID + 6, 'Vech', { size: 17, weight: 600, fill: COL.slate });
  arrow(sc, g, VECH.cx + VECH.r + 4, L.fc.x - 5, MID);
  arrow(sc, g, L.fc.x + L.fc.w + 5, 1610, MID);
  rich(sc, g, 1640, MID + 11, 'ŷ', { size: 34 });
  rich(sc, g, L.fc.x + L.fc.w / 2, BY + BH + 30, '+ softmax', { size: 17, fill: COL.slate, mono: true });

  // ---- size track, under the diagram
  const TY = BY + BH + 112;
  const track = sc.g(g);
  sc.node(track, 'line', { x1: 40, y1: TY, x2: 1700, y2: TY, stroke: '#DCE3E8', 'stroke-width': 1.2 });
  rich(sc, track, 40, TY + 116, 'size of the representation after each layer · grey: Weibo2014', { anchor: 'start', size: 16, fill: COL.slate, mono: true });
  const STOPS = [
    { x: 104,  sz: 66, kind: 'mat', n: 7, lab: 'C × C',             ex: '60 × 60' },
    { x: 457,  sz: 36, kind: 'mat', n: 4, lab: 'd_ℓ × d_ℓ',         ex: '20 × 20' },
    { x: 709,  sz: 36, kind: 'mat', n: 4, lab: 'd_ℓ × d_ℓ',         ex: '20 × 20' },
    { x: 964,  sz: 36, kind: 'mat', n: 4, lab: 'd_L × d_L',         ex: '20 × 20' },
    { x: 1205, sz: 36, kind: 'mat', n: 4, lab: 'd_L × d_L',         ex: '20 × 20' },
    { x: 1308, sz: 70, kind: 'vec', n: 10, lab: 'd_L(d_L+1)/2',     ex: '210' },
    { x: 1640, sz: 28, kind: 'vec', n: 7, lab: 'K',                  ex: '7' }
  ];
  STOPS.forEach((s, i) => {
    if (s.kind === 'mat') {
      const M = symMatrix(s.n, 30 + i);
      const c = s.sz / s.n;
      for (let a = 0; a < s.n; a++)
        for (let b = 0; b < s.n; b++)
          sc.node(track, 'rect', { x: s.x - s.sz / 2 + b * c, y: TY - s.sz / 2 + a * c, width: c + .4, height: c + .4, fill: red(M[a][b]) });
      sc.node(track, 'rect', { x: s.x - s.sz / 2, y: TY - s.sz / 2, width: s.sz, height: s.sz, fill: 'none', stroke: '#9A3D42' });
    } else {
      const c = s.sz / s.n;
      for (let a = 0; a < s.n; a++)
        sc.node(track, 'rect', { x: s.x - 6, y: TY - s.sz / 2 + a * c, width: 12, height: c + .3,
                                 fill: i === STOPS.length - 1 ? COL.fc : red(((a * 37) % 11) / 6 - .9),
                                 'fill-opacity': i === STOPS.length - 1 ? .5 + .5 * (a === 0) : 1 });
      sc.node(track, 'rect', { x: s.x - 6, y: TY - s.sz / 2, width: 12, height: s.sz, fill: 'none', stroke: '#9A3D42' });
    }
    rich(sc, track, s.x, TY + 56, s.lab, { size: 19, fill: COL.navy, mono: true });
    rich(sc, track, s.x, TY + 82, s.ex, { size: 16, fill: COL.slate, mono: true });
  });

  // ---- detail cards, HTML so KaTeX renders
  const cards = {};
  ORDER.forEach((k) => {
    const c = CARDS[k], d = document.createElement('div');
    d.className = 'arch-card' + (SIDE[k] === 'left' ? ' left' : '');
    d.style.borderLeftColor = L[k].color;
    d.innerHTML =
      `<div class="tag" style="color:${L[k].color}">${c.tag}</div>` +
      `<h4 style="color:${L[k].color}">${L[k].label.replace(/_ℓ/, '<sub>ℓ</sub>')}</h4>` +
      `<div class="eq">${c.eq}</div><div class="art">${c.art.replace(/(bm|bn|lg|fc)-a/g, `$1-a-${uid}`)}</div><p>${c.body}</p>`;
    el.appendChild(d);
    window.renderFigureMath?.(d);
    cards[k] = d;
  });

  // ---- viewBox windows
  const win = (k) => {
    const b = L[k];
    const x0 = SIDE[k] === 'right' ? b.x - 70 : b.x + b.w + 70 - ZW;
    return [Math.max(0, Math.min(CW - ZW, x0)), MID - ZH / 2 + 10, ZW, ZH];
  };
  const VB = [[0, 0, CW, CH], ...ORDER.map(win), [0, 0, CW, CH]];

  let step = 0, from = VB[0].slice(), to = VB[0].slice();
  function render(t) {
    const vb = from.map((v, i) => v + (to[i] - v) * t);
    sc.svg.setAttribute('viewBox', vb.map((v) => v.toFixed(1)).join(' '));
    ORDER.forEach((k, i) => {
      const focus = step === i + 1;
      boxes[k].box.setAttribute('stroke-width', focus ? 3.4 : 1.8);
      cards[k].classList.toggle('on', focus && t > 0.55);
    });
  }
  render(1);

  return {
    setStep(n) {
      if (ghost || n === step) return;
      from = (sc.svg.getAttribute('viewBox') || VB[0].join(' ')).split(' ').map(Number);
      to = VB[Math.max(0, Math.min(VB.length - 1, n))].slice();
      step = n;
      ticker.run(620, render);
    },
    activate() {}, deactivate() { ticker.stop(); }
  };
}
