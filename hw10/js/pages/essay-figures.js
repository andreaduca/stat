/* essay-figures.js — the two figures of the essay, drawn by the same code as the pages: the histogram of
   10 000 simulated gaps with the exponential density (Interarrival times, at the default seed and rate), and
   hw09's five points with the least-squares line and parabola (Parabola). Each fills the <div data-fig="…">
   that holds it. */

import { el } from '../../../assets/js/ui/dom.js';
import { histogram, plot, curve } from '../../../assets/js/ui/plot.js';
import { simulatePath, expPdf } from '../core/poisson.js';
import { compareFits } from '../core/polyfit.js';
import { FIVE } from '../core/datasets.js';
import { DEFAULTS } from './inputs.js';
import { legend, SIM, THEORY, LINE, PARA, INK } from './widgets.js';

function gaps() {
  const { seed, lambda } = DEFAULTS;
  const { gaps: values } = simulatePath({ seed, lambda, n: 10000 });
  return el('div', {}, [
    histogram({ values, lo: 0, hi: 5 / lambda, bins: 40, yMax: lambda * 1.08, curves: [{ f: (t) => expPdf(lambda, t), label: 'λe^(−λt)' }], xTitle: 'gap length t', label: `histogram of 10 000 simulated gaps with the exponential density, rate ${lambda}`, width: 560, height: 240 }),
    legend([['bar', SIM, '10 000 simulated gaps'], ['line', THEORY, `density ${lambda}e^(−${lambda}t)`]]),
  ]);
}

function fits() {
  const c = compareFits(FIVE.x, FIVE.y), xr = [0.5, 5.5];
  return el('div', {}, [
    plot({
      x: { min: xr[0], max: xr[1], title: 'x' }, y: { min: 1, max: 6.5, title: 'y' },
      layers: [
        { type: 'line', points: xr.map((x) => [x, c.line.a + c.line.b * x]), color: LINE, label: 'line', hover: false },
        { type: 'line', points: curve((x) => c.quad.a + c.quad.b * x + c.quad.c * x * x, xr[0], xr[1], 80), color: PARA, label: 'parabola', hover: false },
        { type: 'points', points: FIVE.x.map((x, i) => [x, FIVE.y[i]]), color: INK, r: 4.5, label: 'data' },
      ],
      width: 560, height: 260,
      label: 'five points with the least-squares line and the least-squares parabola',
    }),
    legend([['dot', INK, 'hw09’s five points'], ['line', LINE, `line 2.2 + 0.6x, R² = ${c.line.R2.toFixed(3)}`], ['line', PARA, `parabola 0.2 + 2.314x − 0.286x², R² = ${c.quad.R2.toFixed(3)}`]]),
  ]);
}

const FIGS = { gaps, fits };
for (const node of document.querySelectorAll('[data-fig]')) node.replaceChildren(FIGS[node.dataset.fig]());
