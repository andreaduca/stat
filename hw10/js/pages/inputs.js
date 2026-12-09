/* inputs.js — the input every page of hw10 shares (the seed of the simulations and of the
   generated curve), in the input dock at the bottom of the window (assets/js/ui/dock.js). A
   value out of range is rejected with a reason, never silently clamped. A page's own controls
   (the rate λ, the number of paths, the data set) go in a second section, "this page". */

import { el, field } from '../../../assets/js/ui/dom.js';
import { inputDock, show, onCommit, numberOr, freshSeed, setValue } from '../../../assets/js/ui/dock.js';
import { PRESETS } from '../core/datasets.js';

export { rejected } from '../../../assets/js/ui/dock.js';

export const DEFAULTS = { seed: 20261210, lambda: 2 };

/**
 * The shared inputs, from the page state.
 * @returns {{seed: number, error: string|null}}  error says why a value was rejected
 */
export function readInputs(state) {
  const seed = Math.round(numberOr(state.seed, DEFAULTS.seed));
  let error = null;
  if (!(seed >= 0 && seed <= 4294967295)) error = `the seed must be an integer between 0 and 4 294 967 295 (got ${seed}).`;
  return { seed, error };
}

const SHARED = {
  id: 'shared',
  build(apply, later) {
    const seed = el('input', { type: 'number', class: 'num seed-in', min: 0, 'aria-label': 'seed' });
    onCommit(seed, () => apply({ seed: seed.value }), later);
    return {
      nodes: [el('div', { class: 'row' }, [
        field('seed', seed),
        el('button', { type: 'button', text: 'New seed', onclick: () => apply({ seed: freshSeed() }) }),
      ])],
      refresh(v) { show(seed, v.seed); },
    };
  },
  summary: (v) => `seed ${v.seed}`,
  notes: [
    'Every change applies at once and the charts redraw in place. The seed is shared by all the pages of this homework.',
    '<strong>seed</strong>: the simulations use xoshiro128**, a fast seeded generator, not a cryptographic one: a figure needs reproducibility, not secrecy. "New seed" draws one from <code>crypto.getRandomValues</code>. The formulas and the published data sets do not depend on it.',
  ],
};

/**
 * Mount or refresh the dock; returns null, so it takes no place in the page.
 * @param {object|null} [page]  the page's own section ({id, label: 'this page', build, summary, notes}), its value as pageValue
 */
export const dock = (inputs, update, page = null, pageValue = null) => inputDock({
  id: 'hw10', title: 'Inputs', update,
  sections: page ? [SHARED, page] : [SHARED],
  values: { shared: inputs, ...(page ? { [page.id]: pageValue } : {}) },
  message: inputs.error ? { text: `Rejected: ${inputs.error}`, kind: 'err' } : null,
});

/* ---------- the Poisson pages: the rate λ (shared between them) and the sizes ---------- */

const isInt = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;

/**
 * The inputs of the two Poisson pages, from the page state. λ is sticky, so both pages see the same rate.
 * @param {'gaps'|'arrivals'} kind  the interarrival page asks for m gaps, the arrivals page for n and the paths
 * @returns {{lambda: number, m?: number, n?: number, paths?: number, error: string|null}}
 */
export function readPoisson(state, kind) {
  const lambda = numberOr(state.lambda, DEFAULTS.lambda);
  const v = { lambda, error: null };
  if (!(lambda > 0 && lambda <= 1000)) v.error = `the rate λ must be a number above 0 and at most 1 000 (got ${lambda}).`;
  if (kind === 'gaps') {
    v.m = numberOr(state.m, 10000);
    if (!v.error && !isInt(v.m, 100, 100000)) v.error = `the number of gaps must be a whole number from 100 to 100 000 (got ${v.m}).`;
  } else {
    v.n = numberOr(state.n, 5);
    v.paths = numberOr(state.paths, 20000);
    if (!v.error && !isInt(v.n, 1, 50)) v.error = `the arrival n must be a whole number from 1 to 50 (got ${v.n}).`;
    else if (!v.error && !isInt(v.paths, 1000, 100000)) v.error = `the number of paths must be a whole number from 1 000 to 100 000 (got ${v.paths}).`;
  }
  return v;
}

/** The "this page" section of the dock for a Poisson page. */
export function poissonSection(kind) {
  const fields = kind === 'gaps'
    ? [['lambda', 'rate λ', 0.1, 'rate lambda'], ['m', 'gaps', 1000, 'number of gaps']]
    : [['lambda', 'rate λ', 0.1, 'rate lambda'], ['n', 'arrival n', 1, 'which arrival n'], ['paths', 'paths', 5000, 'number of simulated paths']];
  return {
    id: 'poisson', label: 'this page',
    build(apply, later) {
      const inputs = fields.map(([key, , step, aria]) => {
        const node = el('input', { type: 'number', class: 'num', step, 'aria-label': aria });
        onCommit(node, () => apply({ [key]: node.value }), later);
        return [key, node];
      });
      return {
        nodes: [el('div', { class: 'row' }, inputs.map(([key, node], i) => field(fields[i][1], node)))],
        refresh(v) { for (const [key, node] of inputs) show(node, v[key]); },
      };
    },
    summary: (v) => (kind === 'gaps' ? `λ = ${v.lambda}, ${v.m} gaps` : `λ = ${v.lambda}, S${v.n}, ${v.paths} paths`),
    notes: kind === 'gaps' ? [
      '<strong>rate λ</strong>: the average number of arrivals per unit of time (above 0, at most 1 000). The mean gap is 1/λ. Shared with the Arrival times page.',
      '<strong>gaps</strong>: how many arrivals one long path is simulated for (100 to 100 000). More gaps make the histogram smoother and the distance D smaller, about 0.87/√m.',
    ] : [
      '<strong>rate λ</strong>: the average number of arrivals per unit of time (above 0, at most 1 000). Shared with the Interarrival times page.',
      '<strong>arrival n</strong>: which arrival is studied, Sₙ = the time of the n-th one (1 to 50). n = 1 is the first gap, an exponential.',
      '<strong>paths</strong>: how many independent paths are simulated (1 000 to 100 000); each gives one value of Sₙ.',
    ],
  };
}

/* ---------- the regression pages: the data set (shared between them) ---------- */


export const CURVE = { k: 0.15, sigma: 1, npts: 40 };
const fmtK = (k) => (k < 0 ? `−${(-k).toFixed(2)}` : k.toFixed(2));

/**
 * The data set of the two regression pages, from the page state (sticky, so both pages show the same data).
 * @returns {{data: string, k: number, sigma: number, npts: number, error: string|null}}
 */
export function readRegression(state) {
  const data = PRESETS.some((p) => p.id === state.data) ? state.data : 'five';
  const k = numberOr(state.k, CURVE.k), sigma = numberOr(state.sigma, CURVE.sigma), npts = numberOr(state.npts, CURVE.npts);
  let error = null;
  if (!(k >= -0.5 && k <= 0.5)) error = `the curvature κ must be between −0.5 and 0.5 (got ${k}).`;
  else if (!(sigma >= 0 && sigma <= 5)) error = `the noise σ must be between 0 and 5 (got ${sigma}).`;
  else if (!isInt(npts, 10, 200)) error = `the number of points must be a whole number from 10 to 200 (got ${npts}).`;
  return { data, k, sigma, npts, error };
}

/** The points of the chosen data set, and its name. */
export function dataFor(reg, seed) {
  const preset = PRESETS.find((p) => p.id === reg.data);
  const d = preset.data({ n: reg.npts, curvature: reg.k, noise: reg.sigma, seed });
  const name = reg.data === 'curve' ? `generated curve (κ = ${fmtK(reg.k)}, σ = ${reg.sigma}, n = ${reg.npts})` : preset.label;
  return { x: d.x, y: d.y, name };
}

/**
 * The "data" section of the dock. Moving the curvature slider selects the generated curve; while it is dragged,
 * `onLive(k)` (set by the page) redraws what depends on κ without rebuilding the page, and the URL is written on release.
 */
export function regressionSection(hooks = { onLive: null }) {
  return {
    id: 'data', label: 'this page',
    build(apply, later) {
      const data = el('select', { 'aria-label': 'data set', onchange: (e) => apply({ data: e.target.value }) },
        PRESETS.map((p) => el('option', { value: p.id, text: p.label })));
      const out = el('span', { class: 'eq k-out' });
      const k = el('input', {
        type: 'range', min: -0.5, max: 0.5, step: 0.01, 'aria-label': 'curvature kappa',
        oninput: (e) => {
          const v = Number(e.target.value);
          out.textContent = `κ = ${fmtK(v)}`;
          if (hooks.onLive) { data.value = 'curve'; setValue('data', { ...current, data: 'curve', k: v }); hooks.onLive(v); }
        },
        onchange: (e) => apply({ k: e.target.value, data: 'curve' }),
      });
      const sigma = el('input', { type: 'number', class: 'num', min: 0, max: 5, step: 0.5, 'aria-label': 'noise sigma' });
      const npts = el('input', { type: 'number', class: 'num', min: 10, max: 200, step: 10, 'aria-label': 'number of points' });
      onCommit(sigma, () => apply({ sigma: sigma.value, data: 'curve' }), later);
      onCommit(npts, () => apply({ npts: npts.value, data: 'curve' }), later);
      let current = {};
      return {
        nodes: [
          el('div', { class: 'row' }, [field('data', data)]),
          el('div', { class: 'row' }, [field('curvature κ', k), out, el('span', { class: 'vrule' }), field('noise σ', sigma), field('points', npts)]),
        ],
        refresh(v) { current = v; show(data, v.data); show(k, v.k); show(sigma, v.sigma); show(npts, v.npts); out.textContent = `κ = ${fmtK(v.k)}`; },
      };
    },
    summary: (v) => (v.data === 'curve' ? `generated curve, κ = ${fmtK(v.k)}, σ = ${v.sigma}, n = ${v.npts}` : PRESETS.find((p) => p.id === v.data).label),
    notes: [
      '<strong>data</strong>: hw09’s five points (fitted there with a line by hand), Anscombe’s set II (a curve that a line summarises with r = 0.816), y = x² on x = −3 … 3 (r = 0), or a generated curve. Shared by the Parabola and R² pages.',
      '<strong>generated curve: κ, σ, points</strong>: n points y = 1 + 0.5x + κ(x − 5)² + σZ on 0 ≤ x ≤ 10, Z normal from the shared seed. κ = 0 is a straight line plus noise; the larger |κ|, the more curved. Changing any of them selects the generated curve.',
    ],
  };
}
