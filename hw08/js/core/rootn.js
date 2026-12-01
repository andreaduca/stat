/* rootn.js — where the √n comes from, and what changes it. Variances add when the cross
   terms vanish, so Var(X̄_n) = σ²/n and SD(X̄_n) = σ/√n; correlation keeps the rate but costs
   observations (the effective sample size), long memory and heavy tails change the rate.
   Pure, no DOM, runs under Node.
   Notes: [[02 Why root n]], [[Effective sample size under correlation]]. */

import { normal } from '../../../assets/js/core/samplers.js';
import { normPdf, normCdf } from '../../../assets/js/core/numeric.js';

/** Var(S_n/n^α) = n^{1−2α} σ²: the variance of the sum rescaled by n^α. Category: exact.
 *  α = 1 (the mean) → σ²/n → 0; α < ½ → ∞; only α = ½ leaves a limit that is neither 0 nor ∞,
 *  which is why the CLT is stated for √n(X̄_n − μ). */
export const scaledVariance = (n, alpha, variance = 1) => variance * n ** (1 - 2 * alpha);

/** SD of the mean of n independent observations, σ/√n. Category: exact. Halving it needs 4n. */
export const sdMean = (n, sigma = 1) => sigma / Math.sqrt(n);

/** Half-width of the 95 % interval x̄ ± z σ/√n. Category: interval. z = 1.959964 by default. */
export const halfWidth = (n, sigma = 1, z = 1.959964) => (z * sigma) / Math.sqrt(n);

/** SD of the sum of two errors of size 1 with correlation ρ: √(2 + 2ρ). Category: exact.
 *  It is the law of cosines: centred variables are vectors, SD is length, and ρ is the cosine of the angle between them.
 *  ρ = 1 → 2 (they add in line), 0 → √2 (Pythagoras), −1 → 0 (they cancel). */
export const sumOfTwo = (rho) => Math.sqrt(2 + 2 * rho);

/* ---------- uncorrelated but not independent: what independence adds ---------- */

/** The two possible shared scales of the example below, each with probability ½; E W² = (0.04 + 1.96)/2 = 1. */
export const SCALES = [0.2, 1.4];

/**
 * R values of √n X̄_n for X_i = W ε_i, with ε_i i.i.d. N(0, 1) and ONE scale W per sample, W ∈ {0.2, 1.4}.
 * Category: simulation. Cov(X_i, X_j) = E[W²] E[ε_i] E[ε_j] = 0, so the X_i are uncorrelated, the variances add and
 * SD(√n X̄_n) = 1 for every n: the √n is intact. But they are not independent (a large X_1 says W is large), and √n X̄_n
 * has the law of W·N(0, 1) for every n, a mixture that is not normal: the CLT fails.
 * Moral: additivity needs "uncorrelated"; the bell curve needs (some form of) independence.
 */
export function sharedScaleMeans({ n, R, rng }) {
  const out = new Float64Array(R);
  for (let r = 0; r < R; r++) {
    const W = SCALES[rng.u32() >>> 31];
    let s = 0;
    for (let i = 0; i < n; i++) s += W * normal(rng);
    out[r] = s / Math.sqrt(n);
  }
  return out;
}

/** The density of W·N(0, 1): the average of two normal densities. Category: exact law. */
export const sharedScalePdf = (z) => SCALES.reduce((s, w) => s + normPdf(z / w) / w, 0) / SCALES.length;

/** P(|√n X̄_n| ≤ z) in that example: what "± 1.96 standard errors" really covers. Category: exact. 0.9193 at 1.96. */
export const sharedScaleCoverage = (z = 1.959964) => SCALES.reduce((s, w) => s + 2 * normCdf(z / w) - 1, 0) / SCALES.length;

/* ---------- correlated observations: AR(1) ---------- */

/**
 * Var(X̄_n) for a stationary AR(1) with unit variance, X_t = ρ X_{t−1} + √(1−ρ²) ε_t, corr(X_i, X_{i+k}) = ρ^k.
 * Category: exact. From the general formula
 *   Var(X̄_n) = (1/n²) [ n + 2 Σ_{k=1}^{n−1} (n − k) ρ^k ]
 * (every pair at lag k counts twice, n − k of them), the geometric sums give the closed form
 *   Var(X̄_n) = (1/n²) [ n(1+ρ)/(1−ρ) − 2ρ(1 − ρⁿ)/(1−ρ)² ].
 * Examples: n_eff = 1/Var = 33.78 (ρ = 0.5, n = 100), 333.78 (0.5, 1000), 5.81 (0.9, 100), 53.13 (0.9, 1000).
 */
export function ar1VarMean(n, rho) {
  if (rho === 0) return 1 / n;
  const q = 1 - rho;
  return ((n * (1 + rho)) / q - (2 * rho * (1 - rho ** n)) / (q * q)) / (n * n);
}

/** Effective sample size: the number of independent observations with the same precision, 1/Var(X̄_n)
 *  (unit variance). Category: exact. */
export const nEff = (n, rho) => 1 / ar1VarMean(n, rho);

/** Its large-n approximation n(1 − ρ)/(1 + ρ): the rate 1/√n is kept, the constant is not.
 *  Category: asymptotic. ρ = 0.9, n = 1000 → 52.6 (exact 53.1). */
export const nEffApprox = (n, rho) => (n * (1 - rho)) / (1 + rho);

/** A source of one AR(1) observation at a time: next() returns X_1, X_2, … (stationary from the start:
 *  X_0 ~ N(0, 1)). Category: simulation. */
export function ar1Source(rng, rho) {
  const c = Math.sqrt(1 - rho * rho);
  let x = normal(rng);
  return () => { x = rho * x + c * normal(rng); return x; };
}

/* ---------- heavy tails: Cauchy ---------- */

/** One standard Cauchy value tan(π(U − ½)). Category: sampler. Its tails are so heavy that E|X| = ∞:
 *  the LLN does not apply, and the mean of n of them is again standard Cauchy for every n. */
export const cauchy = (rng) => Math.tan(Math.PI * (rng.float() - 0.5));

/** Half the interquartile range of a sample. Category: robust spread. For N(0, s²) it is 0.67449 s; for a
 *  standard Cauchy it is 1 (its quartiles are ±1), and it stays 1 for the mean of any number of them. */
export function halfIqr(values) {
  const v = Float64Array.from(values).sort();
  const at = (p) => {
    const x = p * (v.length - 1), lo = Math.floor(x);
    return v[lo] + (x - lo) * (v[Math.min(lo + 1, v.length - 1)] - v[lo]);
  };
  return (at(0.75) - at(0.25)) / 2;
}
