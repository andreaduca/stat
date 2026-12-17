/* inputs.js — the inputs every page of hw11 shares (the seed of the simulations), in the input dock at
   the bottom of the window (assets/js/ui/dock.js). A value out of range is rejected with a reason, never
   silently clamped. A page's own controls (the parameters of the processes, the rates of the Poisson
   limit) go in a second section, "this page". */

import { el, field } from '../../../assets/js/ui/dom.js';
import { inputDock, show, onCommit, numberOr, freshSeed, setValue } from '../../../assets/js/ui/dock.js';
import { invalidReason, simulate } from '../core/processes.js';
import { invalidLimit } from '../core/multinomial.js';
import { invalidTouch } from '../core/inequalities.js';

export { rejected } from '../../../assets/js/ui/dock.js';

/* the defaults: both means end near 2 at T = 5 while the spreads differ completely */
export const DEFAULTS = {
  seed: 20261231,
  process: { x0: 1, sigma: 0.4, mu: 0.15, theta: 1, m: 2, T: 5, paths: 2000, noise: 'normal' },
  limit: { l1: 2, l2: 3, n: 20 },
};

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
    '<strong>seed</strong>: the simulations use xoshiro128**, a fast seeded generator, not a cryptographic one: a figure needs reproducibility, not secrecy. "New seed" draws one from <code>crypto.getRandomValues</code>. The exact laws and the bounds do not depend on it.',
  ],
};

/**
 * Mount or refresh the dock; returns null, so it takes no place in the page.
 * @param {object|null} [page]  the page's own section ({id, label: 'this page', build, summary, notes}), its value as pageValue
 */
export const dock = (inputs, update, page = null, pageValue = null) => inputDock({
  id: 'hw11', title: 'Inputs', update,
  sections: page ? [SHARED, page] : [SHARED],
  values: { shared: inputs, ...(page ? { [page.id]: pageValue } : {}) },
  message: inputs.error ? { text: `Rejected: ${inputs.error}` , kind: 'err' } : null,
});

/* ---------- the process pages: the parameters of BM, GBM and OU (shared between them) ---------- */

const NOISE = [['normal', 'Gaussian'], ['coin', 'coin ±1 (hw04’s walk)']];

/**
 * The parameters of the two process pages, from the page state (sticky, so both pages show the same paths).
 * @returns {{x0, sigma, mu, theta, m, T, paths, noise, error: string|null}}
 */
export function readProcess(state) {
  const d = DEFAULTS.process, v = {};
  for (const k of ['x0', 'sigma', 'mu', 'theta', 'm', 'T', 'paths']) v[k] = numberOr(state[k], d[k]);
  v.noise = NOISE.some(([id]) => id === state.noise) ? state.noise : d.noise;
  v.error = invalidReason(v);
  return v;
}

/* the last run, so a redraw that changes nothing (a dock fold, the animation) does not simulate again */
const cache = { key: null, run: null };
/** The simulation for these inputs (2 000 paths × 500 steps: about 0.1 s), cached. */
export function runFor(seed, v) {
  const key = JSON.stringify([seed, v.x0, v.sigma, v.mu, v.theta, v.m, v.T, v.paths, v.noise]);
  if (cache.key !== key) { cache.key = key; cache.run = simulate({ seed, ...v }); }
  return cache.run;
}

/** The "this page" section of the dock on the two process pages. */
export function processSection() {
  const num = (key, step, aria) => [key, el('input', { type: 'number', class: 'num', step, 'aria-label': aria })];
  const fields = [num('x0', 0.5, 'start x0'), num('sigma', 0.05, 'volatility sigma'), num('mu', 0.05, 'GBM drift mu'),
    num('theta', 0.25, 'OU pull theta'), num('m', 0.5, 'OU level m'), num('T', 1, 'horizon T'), num('paths', 500, 'number of paths')];
  const label = { x0: 'start x₀', sigma: 'volatility σ', mu: 'GBM drift μ', theta: 'OU pull θ', m: 'OU level m', T: 'horizon T', paths: 'paths' };
  return {
    id: 'process', label: 'this page',
    build(apply, later) {
      for (const [key, node] of fields) onCommit(node, () => apply({ [key]: node.value }), later);
      const noise = el('select', { 'aria-label': 'noise', onchange: (e) => apply({ noise: e.target.value }) },
        NOISE.map(([id, text]) => el('option', { value: id, text })));
      const f = (key) => field(label[key], fields.find(([k]) => k === key)[1]);
      return {
        nodes: [
          el('div', { class: 'row' }, [f('x0'), f('sigma'), field('noise', noise)]),
          el('div', { class: 'row' }, [f('mu'), el('span', { class: 'vrule' }), f('theta'), f('m'), el('span', { class: 'vrule' }), f('T'), f('paths')]),
        ],
        refresh(v) { for (const [key, node] of fields) show(node, v[key]); show(noise, v.noise); },
      };
    },
    summary: (v) => `x₀ ${v.x0}, σ ${v.sigma} · GBM μ ${v.mu} · OU θ ${v.theta}, m ${v.m} · T ${v.T}, ${v.paths} paths${v.noise === 'coin' ? ', coin steps' : ''}`,
    notes: [
      '<strong>start x₀</strong> and <strong>volatility σ</strong>: shared by the three processes, so that they differ only by their rule. x₀ must be positive: GBM can never reach 0. σ²T is at most 9: GBM’s variance grows like e^(σ²T).',
      '<strong>noise</strong>: each step’s shock Z is a standard normal, or a fair coin ±1 as in hw04’s random walk. Both have mean 0 and variance 1, so after many steps the paths look alike; with coins the values at T sit on a lattice, which a fine histogram shows.',
      '<strong>GBM drift μ</strong>: the growth rate of the mean, E S(t) = x₀e^(μt). The typical path grows at μ − σ²/2 only.',
      '<strong>OU pull θ</strong> and <strong>level m</strong>: X is pulled towards m with a force proportional to the distance; a deviation halves every ln 2/θ.',
      '<strong>horizon T</strong> (1 to 20, 100 steps per unit of time) and <strong>paths</strong> (200 to 10 000): 20 paths are drawn, all of them are measured.',
    ],
  };
}

/* ---------- the Poisson-limit page: the two rates and the number of trials ---------- */

/**
 * The inputs of the Poisson-limit page, from the page state (λ₁, λ₂ and n are sticky).
 * @returns {{l1: number, l2: number, n: number, error: string|null}}
 */
export function readLimit(state) {
  const d = DEFAULTS.limit;
  const v = { l1: numberOr(state.l1, d.l1), l2: numberOr(state.l2, d.l2), n: numberOr(state.n, d.n) };
  v.error = invalidLimit(v);
  return v;
}

const N_MAX = 100000;
const fromSlider = (x) => Math.round(10 ** x);
const fmtN = (n) => n.toLocaleString('en-US').replace(/,/g, '\u2009');

/**
 * The "this page" section of the Poisson-limit page: λ₁, λ₂ as numbers, n as a logarithmic slider (from λ₁ + λ₂ to
 * 100 000). While the slider is dragged, `hooks.onLive(n)` redraws what depends on n without rebuilding the page;
 * the URL is written on release.
 */
export function limitSection(hooks = { onLive: null }) {
  return {
    id: 'limit', label: 'this page',
    build(apply, later) {
      const l1 = el('input', { type: 'number', class: 'num', step: 0.5, 'aria-label': 'rate lambda 1' });
      const l2 = el('input', { type: 'number', class: 'num', step: 0.5, 'aria-label': 'rate lambda 2' });
      onCommit(l1, () => apply({ l1: l1.value }), later);
      onCommit(l2, () => apply({ l2: l2.value }), later);
      const out = el('span', { class: 'eq n-out' });
      let current = {};
      const n = el('input', {
        type: 'range', min: 0, max: Math.log10(N_MAX), step: 0.01, 'aria-label': 'number of trials n (logarithmic)',
        oninput: (e) => {
          const v = Math.max(Math.ceil(current.l1 + current.l2), fromSlider(Number(e.target.value)));
          out.textContent = `n = ${fmtN(v)}`;
          if (hooks.onLive) { setValue('limit', { ...current, n: v }); hooks.onLive(v); }
        },
        onchange: (e) => apply({ n: Math.max(Math.ceil(current.l1 + current.l2), fromSlider(Number(e.target.value))) }),
      });
      return {
        nodes: [el('div', { class: 'row' }, [field('λ₁', l1), field('λ₂', l2), el('span', { class: 'vrule' }), field('trials n', n), out])],
        refresh(v) {
          current = v;
          show(l1, v.l1); show(l2, v.l2);
          n.min = Math.log10(Math.max(1, Math.ceil(v.l1 + v.l2))).toFixed(2);
          if (Number.isFinite(v.n) && v.n > 0) show(n, Math.log10(v.n));
          out.textContent = `n = ${Number.isFinite(v.n) ? fmtN(v.n) : v.n}`;
        },
      };
    },
    summary: (v) => `λ₁ = ${v.l1}, λ₂ = ${v.l2}, n = ${fmtN(v.n)}`,
    notes: [
      '<strong>λ₁, λ₂</strong>: the expected counts of the two rare outcomes (above 0, at most 20). They stay fixed while n grows: each trial gives outcome 1 with probability λ₁/n and outcome 2 with probability λ₂/n.',
      '<strong>trials n</strong>: the number of independent trials, on a logarithmic slider from λ₁ + λ₂ (the probabilities must add up to at most 1) to 100 000. Drag it and the bars move towards the Poisson dots.',
    ],
  };
}

/* ---------- the inequalities page: where the extremal laws touch the bounds ---------- */

/**
 * The inputs of the inequalities page: a* where the extremal law reaches Markov's bound, k* where the other reaches
 * Chebyshev's. @returns {{aStar: number, kStar: number, error: string|null}}
 */
export function readTouch(state) {
  const v = { aStar: numberOr(state.a, 3), kStar: numberOr(state.k, 2) };
  v.error = invalidTouch(v);
  return v;
}

/** The "this page" section of the inequalities page. */
export function touchSection() {
  return {
    id: 'touch', label: 'this page',
    build(apply, later) {
      const a = el('input', { type: 'number', class: 'num', step: 0.5, 'aria-label': 'a star, where Markov is reached' });
      const k = el('input', { type: 'number', class: 'num', step: 0.5, 'aria-label': 'k star, where Chebyshev is reached' });
      onCommit(a, () => apply({ a: a.value }), later);
      onCommit(k, () => apply({ k: k.value }), later);
      return {
        nodes: [el('div', { class: 'row' }, [field('Markov reached at a*', a), field('Chebyshev reached at k*', k)])],
        refresh(v) { show(a, v.aStar); show(k, v.kStar); },
      };
    },
    summary: (v) => `a* = ${v.aStar}, k* = ${v.kStar}`,
    notes: [
      '<strong>a*</strong> (1 to 10): the extremal law X = a* with probability 1/a*, else 0 (mean 1) reaches Markov’s bound exactly at a = a*.',
      '<strong>k*</strong> (1 to 5): the extremal law X = ±k* with probability 1/(2k*²) each, else 0 (variance 1) reaches Chebyshev’s bound exactly at k = k*.',
      'The last card uses the parameters of the processes set on the GBM and OU pages (they are remembered between pages).',
    ],
  };
}
