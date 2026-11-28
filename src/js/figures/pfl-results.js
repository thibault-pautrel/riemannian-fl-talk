import { barChart, lineChart, CHANCE } from './charts.js';
import { PFL_CURVES, DATASIZE } from '../data/paper-results.js';

/* Result figures of the personalisation part.
   pflBars, pflCurves: ICASSP 2027 submission (Table 3 and Figure 2).
   bnBars, lowData:    batch-norm study, SPDNet with Riemannian batch norm. */

const SPD = '#6B3FA0', EEG = '#009E73';
const STD = '#0072B2', PERS = '#D55E00', CENTRAL = '#243B54', LOCAL = '#8A9AA8';

const DS = [
  { key: 'BNCI2014-001', title: 'BNCI2014-001', sub: '9 clients = 9 subjects · 22 ch. · 4 classes', n: 9, chance: 25 },
  { key: 'Weibo2014',    title: 'Weibo2014',    sub: '10 clients = 10 subjects · 60 ch. · 7 classes', n: 10, chance: 14.3 },
  { key: 'Cho2017',      title: 'Cho2017',      sub: '52 clients = 52 subjects · 64 ch. · 2 classes', n: 52, chance: 50 }
];

// test accuracy, mean and std over 10 seeds (ICASSP submission, Table 3)
const ICASSP = {
  'BNCI2014-001': { spd: [[56.4, 1.9], [52.6, 2.1], [68.3, 1.6]], eeg: [[63.7, 2.0], [45.9, 3.3], [56.1, 2.7]] },
  'Weibo2014':    { spd: [[49.7, 0.8], [46.9, 1.7], [56.8, 1.9]], eeg: [[52.0, 1.0], [38.4, 1.2], [41.8, 2.0]] },
  'Cho2017':      { spd: [[63.9, 0.9], [62.5, 0.8], [65.9, 1.2]], eeg: [[67.9, 1.0], [65.6, 1.0], [64.8, 2.7]] }
};
const CONFIGS = ['Centralised', 'Standard FL', 'Personalised FL'];

export function pflBars(el) {
  return barChart(el, {
    width: 1560, height: 560, max: 75, tick: 25, barMax: 58,
    series: [{ key: 'spd', label: 'SPDNet', color: SPD }, { key: 'eeg', label: 'EEGNet', color: EEG }],
    panels: DS.map((D) => ({
      title: D.title, sub: D.sub, chance: D.chance,
      groups: CONFIGS.map((c, j) => ({
        label: c, values: { spd: ICASSP[D.key].spd[j], eeg: ICASSP[D.key].eeg[j] }
      }))
    })),
    reveal: [[0], [1], [2]]
  });
}

export function pflCurves(el) {
  const panels = [];
  ['spdnet', 'eegnet'].forEach((arch) => {
    DS.forEach((D, c) => {
      const P = PFL_CURVES[D.key][arch];
      // the curves are flat after 1000 rounds (less than one point of change)
      const XMAX = 1000;
      const keep = (s) => s.mean.map((p, i) => i).filter((i) => s.mean[i][0] <= XMAX);
      const band = (s) => { const k = keep(s);
        return { pts: k.map((i) => s.mean[i]), x: k.map((i) => s.mean[i][0]), lo: k.map((i) => s.lo[i]), hi: k.map((i) => s.hi[i]) }; };
      panels.push({
        title: arch === 'spdnet' ? `${D.title} · ${D.n} clients` : null,
        rowLabel: c === 0 ? (arch === 'spdnet' ? 'SPDNet' : 'EEGNet') : null,
        xmin: 1, xmax: 1000, ymin: P.ymin, ymax: P.ymax,
        xticks: [[250, '250'], [500, '500'], [750, '750'], [1000, '1000']],
        yticks: ticks(P.ymin, P.ymax),
        hlines: [
          { y: P.central, color: CENTRAL, dash: '9 6', width: 2 },
          { y: P.chance, color: CHANCE, dash: '2 5', width: 1.6 }
        ],
        series: [
          { key: 'std', color: STD, ...band(P.standard) },
          { key: 'pers', color: PERS, ...band(P.personal) }
        ]
      });
    });
  });
  return lineChart(el, {
    width: 1560, height: 650, cols: 3, rows: 2, axisX: 128, top: 96, bottom: 62, gapY: 34,
    legend: [
      { label: 'Centralised', color: CENTRAL, dash: '9 6' },
      { label: 'Standard FL', color: STD },
      { label: 'Personalised FL', color: PERS },
      { label: 'chance', color: CHANCE, dash: '2 5' }
    ],
    xlabel: 'communication round', ylabel: 'test accuracy (%)',
    panels, reveal: [['std'], ['pers']]
  });
}

function ticks(lo, hi) {
  const out = [];
  for (let v = Math.ceil(lo / 10) * 10; v <= hi; v += 10) out.push(v);
  return out;
}

/* ---- batch-norm study, SPDNet, one client per subject --------------------- */

// client mean test accuracy, mean and std over the seeds (tab_bn.tex)
const BN = {
  'BNCI2014-001': { fedbn: [72.3, 1.5], shared: [54.4, 3.1], local: [72.8, 1.1] },
  'Weibo2014':    { fedbn: [59.9, 1.8], shared: [32.1, 2.7], local: [62.1, 1.6] }
};

export function bnBars(el) {
  return barChart(el, {
    width: 1300, height: 540, max: 80, tick: 20, barMax: 120, gap: 90,
    series: [
      { key: 'shared', label: 'Personalised FL, shared BN', color: PERS, dim: true },
      { key: 'fedbn', label: 'Personalised FL, local BN', color: PERS },
      { key: 'local', label: 'Local training', color: LOCAL }
    ],
    panels: DS.slice(0, 2).map((D) => ({
      title: D.title, sub: D.sub, chance: D.chance,
      groups: [{ label: '', values: BN[D.key] }]
    })),
    revealBy: 'series', reveal: [['shared'], ['fedbn'], ['local']]
  });
}

export function lowData(el) {
  const X = [[5, '5'], [10, '10'], [20, '20'], [40, '40'], [80, 'all']];
  const panels = DS.slice(0, 2).map((D) => {
    const S = DATASIZE[D.key];
    const ser = (key, k, color, o = {}) => ({
      key, color, pts: S[k].map((r) => [r[0], r[1]]), err: S[k].map((r) => r[2]), ...o
    });
    return {
      title: `${D.title} · ${D.n} clients`, xmin: 4, xmax: 100, xlog: true, ymin: 10, ymax: 80,
      xticks: X, yticks: [20, 40, 60, 80], allY: true,
      hlines: [{ y: D.chance, color: CHANCE, dash: '2 5', label: 'chance' }],
      series: [
        ser('local', 'local_fedbn', LOCAL, { marker: 'square', width: 3 }),
        ser('fedbn', 'fedper_fedbn', PERS, { marker: 'dot', width: 3 }),
        ser('shared', 'fedper_sharedbn', PERS, { marker: 'open', dash: '8 6', width: 2.4 })
      ]
    };
  });
  return lineChart(el, {
    width: 1500, height: 560, cols: 2, axisX: 96, top: 96, bottom: 66, gapX: 90,
    legend: [
      { label: 'Local training', color: LOCAL, marker: 'square' },
      { label: 'Personalised FL, local BN', color: PERS, marker: 'dot' },
      { label: 'Personalised FL, shared BN', color: PERS, dash: '8 6', marker: 'open' }
    ],
    xlabel: 'trials per class and per subject (log scale)', ylabel: 'test accuracy (%)',
    panels, reveal: [['local'], ['fedbn'], ['shared']]
  });
}
