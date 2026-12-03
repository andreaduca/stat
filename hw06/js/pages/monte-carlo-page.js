/* monte-carlo-page.js — integration by sampling (note 06 §4), the one extension kept
   when hw06 was shortened: Monte Carlo and quasi-Monte Carlo against the grids of
   Ex. 1, and in two sentences why sampling wins in many dimensions.
   [[Monte Carlo integration and quasi-Monte Carlo]]. */

import { el, field } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { labPanel } from '../../../assets/js/ui/lab.js';
import { plot } from '../../../assets/js/ui/plot.js';
import { sig } from '../../../assets/js/ui/format.js';
import { m, M } from '../../../assets/js/ui/math.js';
import { show } from '../../../assets/js/ui/dock.js';
import { Q } from '../core/normal.js';

import { readInputs, dock, rejected } from './inputs.js';
import { RIEMANN, LEBESGUE, legend, figure, evidenceHtml, getRun, pending, updatingFlag, abstract, anchor } from './widgets.js';
import { hw06Shell, STICKY, MEMORY } from './shell.js';

const e2s = (x, d = 2) => (x === 0 ? '0' : !Number.isFinite(x) ? String(x) : x.toExponential(d));
const CHOICES = { f1: 'f1 · sin x on [0, π]', f7: 'f7 · sin x / x on [0, π]', P3: 'P3 · fat Cantor indicator' };
const NS = [10, 30, 100, 300, 1000, 3000, 10000, 30000, 100000, 300000, 1000000];

/* ---------- this page's row in the dock ---------- */

function readPage(state) {
  return { g: CHOICES[state.g] ? state.g : 'f1', error: null };
}

const OWN = {
  id: 'mc', label: 'this page',
  build(apply) {
    const g = el('select', { 'aria-label': 'function for E15a', onchange: (e) => apply({ g: e.target.value }) }, Object.entries(CHOICES).map(([v, t]) => el('option', { value: v, text: t })));
    return { nodes: [el('div', { class: 'row' }, [field('E15a: function', g)])], refresh(v) { show(g, v.g); } };
  },
  summary: (v) => `E15a: ${v.g}`,
  notes: ['<strong>function</strong>: the integrand of E15a; the random draws come from the seed.'],
};

/* ---------- theory ---------- */

function theory() {
  return el('div', { class: 'card' }, [
    el('h2', { text: 'Integration by sampling' }),
    el('div', { class: 'cols' }, [
      el('div', {}, [
        el('div', { html: M`\int_a^b f \approx (b-a)\,\frac{1}{N}\sum_{i=1}^{N} f(U_i), \qquad \mathrm{SE} = \frac{(b-a)\,s}{\sqrt{N}}` }),
        el('p', { class: 'small muted', html: `${evidenceHtml('T')} Unbiased, with an error ${m`\propto 1/\sqrt{N}`} whatever the smoothness of ${m`f`} and whatever the dimension. It is Lebesgue's idea with random coins: the sorted values ${m`f(U_i)`} are a sample of the distribution of ${m`f`}, and their layer cake is the same average.` }),
      ]),
      el('div', {}, [
        el('div', { html: M`\text{QMC: } U_i \to v_i, \quad v_1, v_2, v_3, \ldots = \tfrac{1}{2}, \tfrac{1}{4}, \tfrac{3}{4}, \tfrac{1}{8}, \ldots` }),
        el('p', { class: 'small muted', html: `Quasi-Monte Carlo replaces random points by evenly spread ones (van der Corput: binary digits mirrored). For ${m`f`} of bounded variation the error is about ${m`\log N / N`} (Koksma–Hlawka ${evidenceHtml('S')}), with no error estimate attached.` }),
      ]),
    ]),
    el('p', { class: 'small', html: `<strong>Why it matters even though grids win in one dimension</strong> (E15a): a grid with 10 points per axis needs ${m`10^{d}`} evaluations in ${m`d`} dimensions, while the Monte Carlo error stays ${m`\propto 1/\sqrt N`} in any dimension; and for a rare event such as ${m`Q(5) \approx 2.9 \times 10^{-7}`}, drawing from a distribution centred on the event and reweighting (importance sampling) cuts the work by a factor of about a million.` }),
  ]);
}

/* ---------- E15a · MC and QMC against the grids ---------- */

function compare(page, inputs, redraw) {
  const spec = { kind: 'mcCompare', args: { fid: page.g, Ns: NS, seed: inputs.seed } };
  const got = getRun(spec, redraw, 'E15a');
  return labPanel({
    hw: 'hw06', id: 'E15a', title: 'E15a · Sampling against grids, in one dimension', name: `E15a-${page.g}-seed${inputs.seed}`,
    question: `On ${CHOICES[page.g]}, how do Monte Carlo and quasi-Monte Carlo compare with the midpoint rule and Simpson?`,
    steps: [`for N from 10 to 10⁶: plain Monte Carlo (seed ${inputs.seed}), van der Corput points, midpoint, Simpson;`, 'plot each error against N, with the Monte Carlo standard error.'],
    flag: updatingFlag(got), waiting: got.result ? null : pending(got, spec, redraw),
    view: () => {
      const res = got.result, ex = res[0].exact, err = (k) => res.filter((r) => r[k] !== null).map((r) => [r.N, Math.max(1e-17, Math.abs(r[k] - ex))]);
      const chart = plot({
        x: { log: true, min: 10, max: 1e6, title: 'N (evaluations)' }, y: { log: true, min: 1e-17, max: 10, title: '|error|' }, width: 640, height: 300,
        layers: [
          { type: 'line', points: res.map((r) => [r.N, r.mcSE]), color: LEBESGUE, dash: '2 3', label: 'MC standard error', end: 'SE' },
          { type: 'points', points: err('mc'), color: LEBESGUE, r: 3.5, label: 'Monte Carlo' },
          { type: 'line', points: err('qmc'), color: LEBESGUE, label: 'quasi-MC', end: 'QMC' },
          { type: 'line', points: err('mid'), color: RIEMANN, label: 'midpoint', end: 'midpoint' },
          ...(err('simpson').length ? [{ type: 'line', points: err('simpson'), color: RIEMANN, dash: '6 3', label: 'Simpson', end: 'Simpson' }] : []),
        ],
        label: 'error against N for Monte Carlo, quasi-Monte Carlo, midpoint and Simpson',
      });
      const last = res.at(-1), z = (last.mc - ex) / last.mcSE;
      const text = page.g === 'P3'
        ? `On the fat Cantor indicator no grid rule is reliable (not Riemann integrable), and Monte Carlo is honest: at N = 10⁶ it gives <strong>${sig(last.mc, 6)}</strong> ± ${e2s(last.mcSE, 1)} (z = ${z.toFixed(2)}), with an error bar that means what it says.`
        : `In one dimension the grids win easily: at N = 10⁶ Simpson is off by ${e2s(Math.abs(last.simpson - ex), 1)}, the midpoint rule by ${e2s(Math.abs(last.mid - ex), 1)}, quasi-MC by ${e2s(Math.abs(last.qmc - ex), 1)}, plain Monte Carlo by <strong>${e2s(Math.abs(last.mc - ex), 1)}</strong> (z = ${z.toFixed(2)} against its SE).`;
      return {
        answer: { text, ok: Math.abs(z) <= 3 },
        body: [figure(chart), legend([['dot', LEBESGUE, 'Monte Carlo (dashed: its SE)'], ['line', LEBESGUE, 'quasi-MC'], ['line', RIEMANN, 'midpoint (dashed: Simpson)']])],
        rows: res,
        summary: { g: page.g, seed: inputs.seed, rows: res },
      };
    },
    why: 'Monte Carlo’s 1/√N looks hopeless next to Simpson’s N⁻⁴ — in one dimension. It never depends on smoothness, and never on dimension (E15b).',
    notes: ['Errors below 10⁻¹⁷ (exact to the last bit) are drawn at 10⁻¹⁷.'],
  });
}

startPage({
  shell: hw06Shell('monte-carlo.html'),
  sticky: STICKY,
  memory: MEMORY,
  preserve: true,
  render: (api) => {
    const inputs = readInputs(api.state), page = readPage(api.state);
    const error = inputs.error ?? page.error;
    dock({ ...inputs, error }, api.update, OWN, page);
    if (error) return [rejected(error)];
    const redraw = () => api.draw();
    return [
      abstract({
        question: 'Monte Carlo integrates by sampling the values of f — Lebesgue’s idea with random coins. How does it compare with the grids of Ex. 1?',
        findings: [
          '<strong>In one dimension grids win</strong>: at 10⁶ points Simpson is exact to rounding, Monte Carlo off by about 10⁻³ (E15a). But on the fat Cantor set, where no grid is reliable, Monte Carlo still gives ½ with an honest error bar.',
          '<strong>In many dimensions it wins</strong>: a grid needs 10ᵈ points, the Monte Carlo error stays ∝ 1/√N whatever d.',
        ],
        sections: [['theory', 'Integration by sampling'], ['E15a', 'E15a · against grids']],
      }),
      anchor('theory', theory()), anchor('E15a', compare(page, inputs, redraw)),
    ];
  },
});
