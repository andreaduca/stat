/* essay-figures.js — the two figures of the essay, drawn from the same code as the
   pages (default seed 20261117): Berkeley's admission rates pooled and by department,
   and the pair tables of the LCG's last 4 bits and of xoshiro. Each fills the
   <div data-fig="…"> that holds it. */

import { el } from '../../../assets/js/ui/dom.js';
import { barChart } from '../../../assets/js/ui/barchart.js';
import { generatorTables } from '../core/experiments.js';
import { DEPARTMENTS } from '../../data/berkeley.js';
import { residualGrid, legend } from './widgets.js';

const SEED = 20261117;

function berkeley() {
  const rate = (a, r) => a / (a + r);
  const sum = (k) => DEPARTMENTS.reduce((s, d) => s + d.counts[k], 0);
  const cats = ['all (pooled)', ...DEPARTMENTS.map((d) => `dept ${d.dept}`)];
  const men = [rate(sum(0), sum(1)), ...DEPARTMENTS.map((d) => rate(d.counts[0], d.counts[1]))];
  const women = [rate(sum(2), sum(3)), ...DEPARTMENTS.map((d) => rate(d.counts[2], d.counts[3]))];
  return el('div', {}, [
    barChart({ categories: cats, series: [{ label: 'men', color: 'var(--s1)', values: men }, { label: 'women', color: 'var(--s2)', values: women }], yTitle: 'share admitted', width: 640, height: 230 }),
    legend([['bar', 'var(--s1)', 'men'], ['bar', 'var(--s2)', 'women']]),
  ]);
}

function generators() {
  const t = Object.fromEntries(generatorTables({ seed: SEED, N: 10000, eps: 0.05 }).map((g) => [g.kind, g.table]));
  return el('div', {}, [
    el('div', { class: 'cols' }, [
      el('div', {}, [el('h4', { class: 'fig-title', text: 'LCG, last 4 bits' }), residualGrid({ table: t.lcgLow, label: 'pair table of the LCG last 4 bits: only 8 cells occur' })]),
      el('div', {}, [el('h4', { class: 'fig-title', text: 'xoshiro128**' }), residualGrid({ table: t.good, label: 'pair table of xoshiro: noise' })]),
    ]),
    legend([['bar', 'var(--m2)', 'more pairs than expected'], ['bar', 'var(--m1)', 'fewer pairs than expected']]),
  ]);
}

const FIGS = { berkeley, generators };
for (const node of document.querySelectorAll('[data-fig]')) node.replaceChildren(FIGS[node.dataset.fig]());
