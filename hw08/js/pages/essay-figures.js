/* essay-figures.js — the two figures of the essay, drawn from the same code as the pages (default seed
   20261201): the runs of E1, and three priors after 20 and after 2 000 trials (E6). Each fills the
   <div data-fig="…"> that holds it. */

import { el } from '../../../assets/js/ui/dom.js';
import { plot } from '../../../assets/js/ui/plot.js';
import { posteriorCurve } from '../core/bayes.js';
import { pathStudy, updatingStream } from '../core/experiments.js';
import { legend, curve, MUTED } from './widgets.js';

const SEED = 20261201, A = 'var(--s1)', B = 'var(--s2)', C = 'var(--c-third)';
const title = (text) => el('h4', { class: 'fig-title', text });

function runs() {
  const { sets } = pathStudy({ seed: SEED });
  const raster = (set, color, label) => plot({ x: { min: 1, max: 1e5, log: true, title: 'n' }, y: { min: 0, max: 31, title: 'run', ticks: [1, 15, 30] }, width: 420, height: 230, label,
    layers: [{ type: 'points', points: set.paths.flatMap((q, r) => Array.from(q, (n) => [n, r + 1])), color, r: 2.4, hover: false }] });
  return el('div', {}, [
    el('div', { class: 'cols' }, [
      el('div', {}, [title('probability 1/n'), raster(sets[0], A, 'thirty runs of Bernoulli(1/n): the ones never stop')]),
      el('div', {}, [title('probability 1/n²'), raster(sets[1], B, 'thirty runs of Bernoulli(1/n squared): the ones stop early')]),
    ]),
    legend([['dot', A, 'a 1 (probability 1/n)'], ['dot', B, 'a 1 (probability 1/n²)']]),
  ]);
}

function priors() {
  const data = updatingStream({ seed: SEED }), k = (n) => data.subarray(0, n).reduce((s, x) => s + x, 0);
  const PR = [[1, 1, A, 'uniform Beta(1, 1)'], [2, 18, B, 'informative Beta(2, 18)'], [10, 90, C, 'strong Beta(10, 90)']];
  const panel = (n) => plot({ x: { min: 0, max: 0.8, title: 'p, the success rate' }, y: { min: 0, title: 'posterior density' }, width: 420, height: 220, label: `three posterior densities after ${n} trials`,
    layers: [...PR.map(([a, b, color, label]) => ({ type: 'line', points: curve((x) => posteriorCurve(x, a, b, k(n), n), 0.001, 0.8, 600), color, label })), { type: 'vline', at: 0.35, dash: true, color: MUTED }] });
  return el('div', {}, [
    el('div', { class: 'cols' }, [el('div', {}, [title('after 20 trials'), panel(20)]), el('div', {}, [title('after 2 000 trials'), panel(2000)])]),
    legend([...PR.map(([, , c, name]) => ['line', c, name]), ['dash', MUTED, 'the true rate, 0.35']]),
  ]);
}

const FIGS = { runs, priors };
for (const node of document.querySelectorAll('[data-fig]')) node.replaceChildren(FIGS[node.dataset.fig]());
