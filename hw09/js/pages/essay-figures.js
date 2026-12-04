/* essay-figures.js — the two figures of the essay, drawn by the same code as the pages: what r cannot see
   (Anscombe's quartet and a parabola, as on the Correlation page) and Galton's heights with both regression
   lines (the Two lines editor, which turns editing off for 928 points). Each fills the <div data-fig="…">
   that holds it. */

import { el } from '../../../assets/js/ui/dom.js';
import { m } from '../../../assets/js/ui/math.js';
import { summary } from '../core/bivariate.js';
import { ANSCOMBE, parabola, galton } from '../core/datasets.js';
import { editor } from './editor.js';
import { legend, cloudPlot, YX, XY, INK } from './widgets.js';

function traps() {
  const par = parabola();
  const items = [
    ...ANSCOMBE.map((d) => ({ d, title: d.name, xr: [3, 20], yr: [2, 14], digits: 4 })),
    { d: par, title: 'y = x²', xr: [-3.5, 3.5], yr: [-0.8, 10], digits: 0 },
  ];
  return el('div', {}, [
    el('div', { class: 'minis' }, items.map(({ d, title, xr, yr, digits }) => {
      const r = summary(d.x, d.y).r, shown = (Math.abs(r) < 1e-12 ? 0 : r).toFixed(digits);
      return el('figure', { class: 'mini' }, [
        cloudPlot({ x: d.x, y: d.y, xy: false, centre: false, width: 220, height: 200, r: 3, xr, yr, xTitle: '', yTitle: '', label: `${title}; r = ${shown}` }),
        el('figcaption', { html: `${title} · ${m`r = ${shown}`}` }),
      ]);
    })),
    legend([['dot', INK, 'data'], ['line', YX, 'least-squares line of y on x']]),
  ]);
}

function galtonLines() {
  const d = galton();
  return el('div', {}, [
    editor({ x: d.x, y: d.y, mode: 'move', residuals: 'none', onChange: () => {}, xTitle: 'mid-parent height (inches)', yTitle: 'child height (inches)' }),
    legend([['dot', INK, 'children (disc area grows with the count)'], ['line', YX, 'child on mid-parent, slope 0.646'], ['line', XY, 'mid-parent on child, slope 0.326']]),
  ]);
}

const FIGS = { traps, galton: galtonLines };
for (const node of document.querySelectorAll('[data-fig]')) node.replaceChildren(FIGS[node.dataset.fig]());
