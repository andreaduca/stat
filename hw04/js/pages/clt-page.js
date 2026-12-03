/* clt-page.js — the CLT page (E5): the standardised sum Zₙ = (Sₙ − nμ)/(σ√n)
   (for Rademacher simply Sₙ/√n) against N(0, 1) — a lattice-aligned histogram
   with a "naive bins" toggle, and the empirical CDF against Φ and the exact
   CDF, with the Kolmogorov–Smirnov distance.
   The maths is in ../core/exact.js (ksToNormal) and ../core/estimate.js. */

import { el, field } from '../../../assets/js/ui/dom.js';
import { nice } from '../../../assets/js/ui/format.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { plot } from '../../../assets/js/ui/plot.js';
import { modelFrom } from '../core/models.js';
import { GRID, column } from '../core/simulate.js';
import { lawOfTotal, ksToNormal } from '../core/exact.js';
import { normPdf, normCdf } from '../../../assets/js/core/numeric.js';
import { atoms, latticeHistogram, binned, ksToContinuous, ksToExact } from '../core/estimate.js';
import { readRun, runCard } from './run-input.js';
import { labPanel, section } from './lab-panel.js';
import { SIM, EXACT, LIMIT, legend, layersLegend, figure, svgButton, getRun, pending, updatingFlag } from './widgets.js';
import { hw04Shell, STICKY, MEMORY } from './shell.js';

const MUTED = 'var(--muted)';
const KS_MEAN = 0.8687;   // mean of the Kolmogorov law (√m·D under H₀): the sampling noise of a KS distance is ≈ KS_MEAN/√m
const num = (x, d = 3) => `${x < 0 ? '−' : ''}${Math.abs(x).toFixed(d)}`;   // with a real minus sign

/** The standardisation of a step model: s ↦ (s − nμ)/(σ√n), and its lattice. */
const zmap = (model, n) => {
  const mu = n * model.mean, sd = model.sd * Math.sqrt(n);
  return { map: (s) => (s - mu) / sd, scale: sd, spacing: model.lattice / sd };
};

/** Everything measured at one checkpoint. */
function measure(model, res, c) {
  const n = res.grid[c], col = column(res, c), at = atoms(col), law = lawOfTotal(model, n), z = zmap(model, n);
  return { n, col, at, law, z, Dphi: ksToContinuous(at, normCdf, z.map), Dexact: ksToExact(at, law), exact: ksToNormal(model, n).D };
}

/* ---------- 1. histogram ---------- */

function histogramPanel(model, run, cp, naive) {
  const { n, z } = cp;
  const xr = [-4.2, 4.2];
  const xs = Array.from({ length: 141 }, (_, i) => xr[0] + (i / 140) * (xr[1] - xr[0]));
  const h = naive ? binned(cp.col, -4, 4, 32, z.map, cp.law) : latticeHistogram(cp.at, cp.law, model.lattice, { map: z.map, scale: z.scale, maxBins: 90 });
  const chart = plot({
    x: { min: xr[0], max: xr[1], title: model.kind === 'rademacher' ? 'Sₙ/√n' : 'Zₙ = (Sₙ − np)/√(np(1 − p))' }, y: { min: 0, title: 'density' }, height: 270,
    layers: [
      { type: 'bars', bars: h.bars, color: SIM, label: 'simulated density' },
      { type: 'points', points: h.exact.filter(([x]) => x > xr[0] && x < xr[1]), color: EXACT, r: 2.5, label: 'exact' },
      { type: 'line', points: xs.map((x) => [x, normPdf(x)]), color: LIMIT, dash: true, label: 'φ (limit)' },
    ],
  });
  const ratio = (0.25 / z.spacing);
  return {
    answer: { text: naive
      ? `With fixed bins of width 0.25 the histogram becomes a comb: at n = ${nice(n)} the atoms are ${z.spacing.toFixed(3)} apart, so a bin holds ${Math.floor(ratio)} or ${Math.ceil(ratio)} of them. The exact law binned the same way shows the same comb: it is the binning, not noise and not a failure of the CLT.`
      : `At n = ${nice(n)} the ${nice(run.m)} values of ${model.kind === 'rademacher' ? 'Sₙ/√n' : 'Zₙ'} sit on a lattice of spacing ${z.spacing.toFixed(3)}. With one bar per ${h.g > 1 ? `${h.g} atoms` : 'atom'}, ${cp.exact > 0.05 ? 'the histogram is still far from φ' : 'the histogram follows φ'}: measured KS distance to Φ ${cp.Dphi.toFixed(4)}, exact ${cp.exact.toFixed(4)}${run.m < 1000 ? ` (with only ${run.m} attackers the measured value is mostly noise)` : ''}.` },
    body: [
      ...section(1, naive ? 'Naive bins (the wrong way)' : 'Lattice-aligned histogram', naive
        ? 'Bins of a fixed width that ignores the lattice. Switch back to "aligned" to see the artefact disappear.'
        : 'Every bar covers a whole number of lattice points, with edges halfway between them, and its height is a density, so it sits on the same scale as φ.'),
      figure(chart, `${model.label()}, n = ${nice(n)}, m = ${nice(run.m)}, seed ${run.seed}.`),
      el('div', { class: 'row end' }, [svgButton(chart, `clt-hist-${n}-${run.seed}`)]),
      layersLegend({ limit: 'φ, the N(0, 1) density' }),
    ],
  };
}

/* ---------- 2. ECDF ---------- */

function ecdfPanel(model, run, cp) {
  const { at, law, z, n } = cp;
  // ECDF and exact CDF as staircases on |z| ≤ 4.5; the largest gap to Φ, where it happens
  const ecdf = [[-4.5, 0]], exactCdf = [[-4.5, 0]];
  let F = 0, Dx = 0, D = 0;
  for (let i = 0; i < at.values.length; i++) {
    const x = z.map(at.values[i]), before = F;
    F += at.counts[i] / at.m;
    const g = Math.max(Math.abs(F - normCdf(x)), Math.abs(before - normCdf(x)));
    if (g > D) { D = g; Dx = x; }
    if (x >= -4.5 && x <= 4.5) ecdf.push([x, F]);
  }
  let G = 0;
  for (let k = 0; k < law.s.length; k++) { G += law.prob[k]; const x = z.map(law.s[k]); if (x >= -4.5 && x <= 4.5) exactCdf.push([x, G]); }
  ecdf.push([4.5, 1]); exactCdf.push([4.5, 1]);
  const xs = (a, b) => Array.from({ length: 121 }, (_, i) => a + (i / 120) * (b - a));
  const phi = (a, b) => xs(a, b).map((x) => [x, normCdf(x)]);
  const w = Math.max(4 * z.spacing, 0.15);
  const layers = (a, b, h) => [
    { type: 'step', points: exactCdf.filter(([x]) => x >= a - z.spacing && x <= b + z.spacing), color: EXACT, label: 'exact Fₙ' },
    { type: 'step', points: ecdf.filter(([x]) => x >= a - z.spacing && x <= b + z.spacing), color: SIM, label: 'ECDF' },
    { type: 'line', points: phi(a, b), color: LIMIT, dash: true, label: 'Φ' },
    Dx >= a && Dx <= b ? { type: 'vline', at: Dx, color: MUTED, text: h ? `largest gap ${D.toFixed(4)}` : null } : null,
  ].filter(Boolean);
  const full = plot({ x: { min: -4, max: 4, title: 'z' }, y: { min: 0, max: 1, title: 'P(Zₙ ≤ z)' }, height: 260, layers: layers(-4, 4, true) });
  const zoom = plot({ x: { min: -w, max: w, title: 'z (zoom around 0)' }, y: { min: normCdf(-w) - 0.05, max: normCdf(w) + 0.05, title: 'P(Zₙ ≤ z)' }, height: 260, layers: layers(-w, w, false) });
  return {
    answer: { text: `${cp.Dexact > 0.05 ? `With m = ${nice(run.m)} the ECDF is a coarse staircase, far even from the exact Fₙ.` : cp.exact > 0.05 ? `At n = ${nice(n)} the ECDF and the exact Fₙ coincide, but both are visibly away from Φ.` : `The three CDFs coincide to the eye at n = ${nice(n)}.`} The largest gap between the ECDF and Φ is <strong>${D.toFixed(4)}</strong> at z ≈ ${num(Dx, 2)}. Between the exact Fₙ and Φ it is ${cp.exact.toFixed(4)}: the error of the CLT at this n. Between the ECDF and Fₙ it is ${cp.Dexact.toFixed(4)}: sampling noise, about ${KS_MEAN}/√m = ${(KS_MEAN / Math.sqrt(run.m)).toFixed(4)}.` },
    body: [
      ...section(1, 'Empirical CDF, exact CDF, Φ', 'The ECDF climbs by 1/m at each attacker\'s value; the exact Fₙ jumps at each lattice point; Φ is smooth. The Kolmogorov–Smirnov distance is the largest vertical gap.'),
      el('div', { class: 'cols' }, [full, zoom]),
      el('p', { class: 'caption', html: `Right: the zoom near 0, where the jumps are largest (each atom near 0 has mass ≈ ${(z.spacing * normPdf(0)).toFixed(4)}). A step function cannot follow a smooth curve closer than half a jump: this is why the distance cannot fall faster than 1/√n.` }),
      legend([['line', SIM, 'ECDF (simulation)'], ['line', EXACT, 'exact Fₙ'], ['dash', LIMIT, 'Φ (limit)']]),
    ],
  };
}

startPage({
  shell: hw04Shell('clt.html'),
  sticky: STICKY,
  memory: MEMORY,
  preserve: true,
  render: (api) => {
    const { state, update } = api;
    const run = readRun(state);
    const model = modelFrom(run);
    const redraw = () => api.draw();
    const ci = Math.min(GRID.length - 1, Math.max(0, Number(state.ni ?? 2)));
    const naive = state.bins === 'naive';
    const spec = { model: { model: run.model, p: run.p }, run: { m: run.m, grid: GRID, seed: run.seed, keepPaths: 0 } };
    const got = getRun(spec, redraw, 'main');
    const cp = got.result ? measure(model, got.result, ci) : null;
    const flag = updatingFlag(got);
    const waiting = got.result ? null : pending(got, spec, redraw);

    const shown = el('span', { class: 'eq', text: `n = ${nice(GRID[ci])}` });
    const nControl = field('checkpoint n', el('input', { type: 'range', min: 0, max: GRID.length - 1, step: 1, value: String(ci), 'aria-label': 'checkpoint n',
      oninput: (e) => { shown.textContent = `n = ${nice(GRID[Number(e.target.value)])}`; }, onchange: (e) => update({ ni: Number(e.target.value) === 2 ? null : e.target.value }) }));
    const binsControl = field('bins', el('select', { onchange: (e) => update({ bins: e.target.value === 'naive' ? 'naive' : null }) }, [
      el('option', { value: 'lattice', text: 'aligned with the lattice', selected: !naive }), el('option', { value: 'naive', text: 'naive: fixed width 0.25', selected: naive })]));
    const zname = run.model === 'rad' ? 'Sₙ/√n' : '(Sₙ − np)/√(np(1 − p))';
    return [
      runCard(run, update),
      labPanel({
        id: 'E5', title: `The histogram of ${zname} against φ`, name: `E5-hist-${run.model}-${run.seed}`,
        question: `Does the distribution of ${zname} across the attackers take the shape of the standard normal density?`,
        steps: [`Simulate m = ${nice(run.m)} attackers (${model.label()}).`, `At the chosen n, standardise every total: ${zname}.`, 'Draw their histogram as a density, with the exact law and φ over it.'],
        controls: [nControl, shown, el('div', { class: 'vrule' }), binsControl],
        hints: ['<strong>checkpoint n</strong>: from 10 to 10 000 systems (release the slider to redraw). At n = 10 the lattice is coarse and the fit rough; by 1 000 the bars hug φ.',
          '<strong>bins</strong>: "naive" shows what happens when bins ignore the lattice (a comb), and that the exact law binned the same way shows it too.'],
        flag, waiting, view: () => histogramPanel(model, run, cp, naive),
        why: 'The CLT is a statement about shape: whatever a single step looks like, the standardised sum looks normal. The histogram is the most direct picture of it; the next panel measures it.',
        notes: [
          'For Rademacher Sₙ takes the values −n, −n + 2, …, n, so Sₙ/√n lives on a lattice of spacing 2/√n. A histogram must respect it: bins of exactly one (or g) lattice points, edges halfway between them. Any other width makes some bins catch one more atom than their neighbours.',
          'Heights are densities (fraction ÷ width), so the area of the bars is 1 and they are directly comparable with φ. The exact dots are the binomial probabilities over the same atoms, divided by the same width (note 02 §3).',
        ],
      }),
      labPanel({
        id: 'E5-ecdf', title: 'Empirical CDF against Φ', name: `E5-ecdf-${run.model}-${run.seed}`,
        question: 'How far, at most, is the distribution of the attackers\' standardised scores from the normal one?',
        steps: ['Sort the m standardised values: the ECDF rises by 1/m at each.', 'Draw it with the exact CDF Fₙ and with Φ.', 'Measure the largest vertical gap: the Kolmogorov–Smirnov distance.'],
        flag, waiting, view: () => ecdfPanel(model, run, cp),
        notes: [
          'The KS distance D = sup |F̂ − Φ| splits in two by the triangle inequality: the error of the theorem, sup |Fₙ − Φ|, and the sampling noise, sup |F̂ − Fₙ|. The second is about 0.87/√m (Kolmogorov): with m = 10⁴ attackers, about 0.009, so the theorem\'s error is visible only while it is larger, up to n of a few thousand. That is why m must grow with n.',
          'With ties (many attackers on the same lattice point) the ECDF jumps once per distinct value; the distance is checked just before and just after each jump (KS note, lemma 2).',
        ],
      }),
    ];
  },
});
