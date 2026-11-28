import { svgEl, polyline } from '../svg.js';
import { makeCamera } from '../geometry/projection.js';
import { makeSurface } from '../geometry/surface.js';

/* Title background, no notation: federated learning on a manifold, round
   after round. The server point is broadcast, four clients walk on the
   surface towards their own optimum, their endpoints are averaged in the
   ambient space (hollow point, off the surface) and the average is projected
   back onto the surface. The server trajectory accumulates, then the loop
   restarts. */

const MESH = '#7EA8DC', RIM = '#AECBF0';
const CLIENTS = [
  { c: [ 1.75, -0.95], color: '#FFC56E' },
  { c: [-0.55, -0.55], color: '#6AD0E6' },
  { c: [ 0.95,  0.05], color: '#F28DBA' },
  { c: [-1.00, -1.85], color: '#8FE3B4' }
];
const START = [0.25, -1.75];
const TAU = 4, STEP = 0.19, ROUNDS = 4;

export default function titleManifold(el) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const svg = svgEl('svg', { viewBox: '0 0 1600 900', preserveAspectRatio: 'xMidYMid slice', class: 'fig-svg' });
  el.appendChild(svg);

  const defs = svgEl('defs');
  defs.innerHTML = `
    <radialGradient id="tm-glow"><stop offset="0" stop-color="#fff" stop-opacity=".55"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <linearGradient id="tm-fill" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#5D8FC9" stop-opacity=".20"/>
      <stop offset="1" stop-color="#2F5D8A" stop-opacity=".06"/></linearGradient>`;
  svg.appendChild(defs);

  const cam = makeCamera({ scale: 205, cx: 1130, cy: 500 });
  const S = makeSurface();
  const P = (u, v) => cam.project(S.point(u, v));

  // ---- precompute every round: client paths in (u, v), ambient mean, projection
  const rounds = [];
  let theta = START.slice();
  for (let r = 0; r < ROUNDS; r++) {
    const paths = CLIENTS.map((cl) => {
      const pts = [theta.slice()];
      let p = theta.slice();
      for (let j = 0; j < TAU; j++) {
        const d = [cl.c[0] - p[0], cl.c[1] - p[1]], n = Math.hypot(...d);
        const s = Math.min(STEP, n * 0.6);
        p = [p[0] + s * d[0] / (n || 1), p[1] + s * d[1] / (n || 1)];
        pts.push(p.slice());
      }
      return pts;
    });
    const ends = paths.map((pp) => S.point(...pp.at(-1)));
    const mean = [0, 1, 2].map((k) => ends.reduce((s, e) => s + e[k], 0) / ends.length);
    // nearest point of the surface, by a few gradient steps on the distance
    let q = [mean[0], mean[1]];
    for (let it = 0; it < 40; it++) {
      const h = 1e-4, dist = (u, v) => { const p = S.point(u, v); return (p[0] - mean[0]) ** 2 + (p[1] - mean[1]) ** 2 + (p[2] - mean[2]) ** 2; };
      const gu = (dist(q[0] + h, q[1]) - dist(q[0] - h, q[1])) / (2 * h);
      const gv = (dist(q[0], q[1] + h) - dist(q[0], q[1] - h)) / (2 * h);
      q = [q[0] - 0.2 * gu, q[1] - 0.2 * gv];
    }
    rounds.push({ start: theta.slice(), paths, mean, next: q.slice() });
    theta = q;
  }

  // ---- nodes
  const gMesh = svgEl('g'); svg.appendChild(gMesh);
  const fill = svgEl('path', { fill: 'url(#tm-fill)', stroke: 'none' }); gMesh.appendChild(fill);
  const meshPaths = Array.from({ length: 22 }, () => {
    const p = svgEl('path', { fill: 'none', stroke: MESH, 'stroke-width': 1.1 }); gMesh.appendChild(p); return p;
  });
  const rim = svgEl('path', { fill: 'none', stroke: RIM, 'stroke-width': 1.8, opacity: .45 }); gMesh.appendChild(rim);

  const gOver = svgEl('g'); svg.appendChild(gOver);
  const global = svgEl('path', { fill: 'none', stroke: '#fff', 'stroke-width': 2.2, 'stroke-opacity': .55,
                                 'stroke-dasharray': '2 7', 'stroke-linecap': 'round' });
  gOver.appendChild(global);
  const trails = CLIENTS.map((cl) => {
    const p = svgEl('path', { fill: 'none', stroke: cl.color, 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    gOver.appendChild(p); return p;
  });
  const heads = CLIENTS.map((cl) => {
    const c = svgEl('circle', { r: 8, fill: cl.color }); gOver.appendChild(c); return c;
  });
  const spokes = CLIENTS.map((cl) => {
    const l = svgEl('line', { stroke: cl.color, 'stroke-width': 1.6, 'stroke-dasharray': '5 5', 'stroke-opacity': .85 });
    gOver.appendChild(l); return l;
  });
  const meanDot = svgEl('circle', { r: 10, fill: 'none', stroke: '#fff', 'stroke-width': 2.4 }); gOver.appendChild(meanDot);
  const proj = svgEl('line', { stroke: '#fff', 'stroke-width': 2.4, 'stroke-linecap': 'round' }); gOver.appendChild(proj);
  const glow = svgEl('circle', { r: 30, fill: 'url(#tm-glow)' }); gOver.appendChild(glow);
  const server = svgEl('circle', { r: 11, fill: '#fff' }); gOver.appendChild(server);

  const surfPath = (pts, s) => {           // a (u, v) polyline, drawn on the surface up to fraction s
    const out = [];
    const n = pts.length - 1, total = n * s;
    for (let k = 0; k < n; k++) {
      const frac = Math.max(0, Math.min(1, total - k));
      if (frac <= 0) break;
      for (let i = 0; i <= 12; i++) {
        const t = frac * i / 12;
        out.push(P(pts[k][0] + t * (pts[k + 1][0] - pts[k][0]), pts[k][1] + t * (pts[k + 1][1] - pts[k][1])));
      }
    }
    return out;
  };

  const T = { bc: 500, loc: 1900, avg: 800, prj: 800, rest: 500 };
  const ROUND_MS = T.bc + T.loc + T.avg + T.prj + T.rest;
  const CYCLE = ROUNDS * ROUND_MS + 2200;
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const ease = (x) => x * x * (3 - 2 * x);

  function draw(time) {
    const t = time / 1000;
    cam.azimuth = 222 + (reduced ? 0 : 10 * Math.sin(t / 14));
    cam.elevation = 33 + (reduced ? 0 : 3 * Math.sin(t / 21));

    fill.setAttribute('d', S.boundary(cam, 50));
    const lines = S.meshLines(cam, { lines: 11, samples: 44 });
    const depths = lines.map((l) => l.depth), lo = Math.min(...depths), hi = Math.max(...depths);
    lines.slice().sort((a, b) => a.depth - b.depth).forEach((l, rank) => {
      const node = meshPaths[rank]; if (!node) return;
      const s = hi === lo ? 1 : (l.depth - lo) / (hi - lo);
      node.setAttribute('d', l.d);
      node.setAttribute('opacity', (0.14 + 0.32 * s).toFixed(3));
    });
    rim.setAttribute('d', S.boundary(cam, 50));

    const phase = reduced ? ROUNDS * ROUND_MS - 1 : time % CYCLE;
    const r = Math.min(ROUNDS - 1, Math.floor(phase / ROUND_MS));
    const done = phase >= ROUNDS * ROUND_MS;
    const local = done ? ROUND_MS : phase - r * ROUND_MS;
    const R = rounds[r];

    const gLoc = ease(clamp((local - T.bc) / T.loc));
    const gAvg = clamp((local - T.bc - T.loc) / T.avg);
    const gPrj = ease(clamp((local - T.bc - T.loc - T.avg) / T.prj));
    const fade = done ? 1 - clamp((phase - ROUNDS * ROUND_MS) / 1600) : 1;

    // server trajectory so far
    const past = [];
    for (let k = 0; k <= r; k++) past.push(P(...rounds[k].start));
    if (gPrj >= 1 || done) past.push(P(...R.next));
    global.setAttribute('d', past.length > 1 ? polyline(past) : '');
    global.setAttribute('opacity', fade);

    // local optimisation
    R.paths.forEach((pp, i) => {
      const pts = surfPath(pp, gLoc);
      trails[i].setAttribute('d', pts.length > 1 ? polyline(pts) : '');
      trails[i].setAttribute('opacity', (gPrj > 0 ? 1 - 0.75 * gPrj : 1) * fade);
      const h = pts.length ? pts.at(-1) : P(...pp[0]);
      heads[i].setAttribute('cx', h.x); heads[i].setAttribute('cy', h.y);
      heads[i].setAttribute('opacity', (local > T.bc * 0.6 ? 1 : 0) * (gPrj > 0 ? 1 - gPrj : 1) * fade);
    });

    // ambient average, then projection
    const m = cam.project(R.mean);
    R.paths.forEach((pp, i) => {
      const e = P(...pp.at(-1));
      spokes[i].setAttribute('x1', e.x); spokes[i].setAttribute('y1', e.y);
      spokes[i].setAttribute('x2', e.x + (m.x - e.x) * gAvg); spokes[i].setAttribute('y2', e.y + (m.y - e.y) * gAvg);
      spokes[i].setAttribute('opacity', gAvg > 0 && gPrj < 1 ? (1 - gPrj) * fade : 0);
    });
    meanDot.setAttribute('cx', m.x); meanDot.setAttribute('cy', m.y);
    meanDot.setAttribute('opacity', gAvg > 0.8 && gPrj < 1 ? fade : 0);
    const nx = P(...R.next);
    proj.setAttribute('x1', m.x); proj.setAttribute('y1', m.y);
    proj.setAttribute('x2', m.x + (nx.x - m.x) * gPrj); proj.setAttribute('y2', m.y + (nx.y - m.y) * gPrj);
    proj.setAttribute('opacity', gPrj > 0 && gPrj < 1 ? fade : 0);

    const sp = gPrj >= 1 || done ? nx : P(...R.start);
    server.setAttribute('cx', sp.x); server.setAttribute('cy', sp.y); server.setAttribute('opacity', fade);
    glow.setAttribute('cx', sp.x); glow.setAttribute('cy', sp.y);
    glow.setAttribute('opacity', fade * (0.6 + 0.4 * Math.sin(t * 2.4)));
  }

  let raf = null;
  const loop = (time) => { draw(time); raf = requestAnimationFrame(loop); };
  return {
    setStep() {},
    activate() {
      if (raf !== null) return;
      if (reduced) { draw(0); return; }
      raf = requestAnimationFrame(loop);
    },
    deactivate() { if (raf !== null) { cancelAnimationFrame(raf); raf = null; } }
  };
}
