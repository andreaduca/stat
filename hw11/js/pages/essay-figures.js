/* essay-figures.js — the two figures of the essay, drawn by the same code as the pages: the standard deviation of
   GBM and OU over time, measured on 2 000 paths against the exact formulas (Comparing the paths, at the defaults),
   and the exact distance between the multinomial and the two Poisson laws against n with Le Cam's bound (The
   Poisson limit, λ₁ = 2, λ₂ = 3). Each fills the <div data-fig="…"> that holds it. */

import { el } from '../../../assets/js/ui/dom.js';
import { plot } from '../../../assets/js/ui/plot.js';
import { simulate, gbmMoments, ouMoments } from '../core/processes.js';
import { tvDistance, leCam } from '../core/multinomial.js';
import { DEFAULTS } from './inputs.js';
import { legend, pathPoints, GBM, OU, SIM, THEORY } from './widgets.js';

function spread() {
  const v = DEFAULTS.process, r = simulate({ seed: DEFAULTS.seed, ...v });
  const exact = (f) => Array.from(r.t, (t) => [t, Math.sqrt(f(v, t).variance)]);
  return el('div', {}, [
    plot({
      x: { min: 0, max: v.T, title: 'time t' }, y: { min: 0, max: 2.6, title: 'standard deviation' },
      layers: [
        { type: 'line', points: exact(gbmMoments), color: GBM, dash: true, label: 'GBM exact', hover: false },
        { type: 'line', points: exact(ouMoments), color: OU, dash: true, label: 'OU exact', hover: false },
        { type: 'line', points: pathPoints(r.t, r.gbm.sd), color: GBM, label: 'GBM measured' },
        { type: 'line', points: pathPoints(r.t, r.ou.sd), color: OU, label: 'OU measured' },
      ],
      width: 560, height: 250,
      label: 'standard deviation of GBM and OU over time: GBM grows without bound, OU levels off at 0.28',
    }),
    legend([['line', GBM, 'GBM, measured on 2 000 paths'], ['line', OU, 'OU, measured'], ['dash', GBM, 'exact formulas (dashed)']]),
  ]);
}

function limit() {
  const { l1, l2 } = DEFAULTS.limit, ns = [];
  for (let x = Math.log10(l1 + l2); x <= 5.0001; x += 0.1) ns.push(Math.max(l1 + l2, Math.round(10 ** x)));
  ns.push(100000);
  const pts = [...new Set(ns)].map((n) => [n, tvDistance(n, l1, l2).joint, Math.min(1, leCam(n, l1, l2).tight)]);
  return el('div', {}, [
    plot({
      x: { min: l1 + l2, max: 1e5, log: true, title: 'number of trials n' }, y: { min: 5e-6, max: 1, log: true, title: 'distance d_TV' },
      layers: [
        { type: 'line', points: pts.map(([n, , b]) => [n, b]), color: THEORY, dash: true, label: 'Le Cam bound' },
        { type: 'line', points: pts.map(([n, d]) => [n, d]), color: SIM, label: 'exact distance' },
      ],
      width: 560, height: 250,
      label: 'exact total-variation distance between the multinomial and two independent Poisson laws against n, with Le Cam’s bound; both fall like 1/n',
    }),
    legend([['line', SIM, `exact distance, λ₁ = ${l1}, λ₂ = ${l2}`], ['dash', THEORY, 'Le Cam’s bound']]),
  ]);
}

const FIGS = { spread, limit };
for (const node of document.querySelectorAll('[data-fig]')) node.replaceChildren(FIGS[node.dataset.fig]());
