/* inequalities.js — the mathematics of Exercise 3: Markov's and Chebyshev's inequalities, the exact tails they
   are compared with (a few laws, discrete and continuous, all with mean 1 or standardised), and the extremal
   laws that reach the bounds exactly, which is why neither inequality can be improved without knowing more
   than the mean (Markov) or the variance (Chebyshev). Pure, no DOM.

   The two theorems (proved on the page, for sums and for integrals):
     Markov       X ≥ 0, a > 0:          P(X ≥ a) ≤ E X / a
     Chebyshev    Var X = σ² < ∞, k > 0:  P(|X − μ| ≥ kσ) ≤ 1/k²      (Markov applied to (X − μ)² ≥ 0, with a = k²σ²)
   The whole proof of Markov in one line, valid for every law (discrete, continuous, or neither):
     a · 1{X ≥ a} ≤ X   pointwise   ⇒   a · P(X ≥ a) ≤ E X   (take expectations).
   HMWK4 vault note [[Markov and Chebyshev inequalities]]; hw04's LLN page used Chebyshev for the weak law. */

import { poissonPmf } from '../../../assets/js/core/stats.js';
import { erfc } from '../../../assets/js/core/numeric.js';

/** Markov's bound E X / a, capped at 1 (a probability). Category: bound. */
export const markov = (mean, a) => Math.min(1, mean / a);

/** Chebyshev's bound 1/k², capped at 1. Category: bound. Below k = 1 it says nothing. */
export const chebyshev = (k) => Math.min(1, 1 / (k * k));

/* ---------- the laws: all non-negative with mean 1 (for Markov), with their standard deviation (for Chebyshev) ---------- */

const poissonTail = (lambda, a) => {          // P(X ≥ a) for Poisson(λ), a real: Σ_{j ≥ ⌈a⌉} p_j
  const j0 = Math.max(0, Math.ceil(a - 1e-12));
  let below = 0;
  for (let j = 0; j < j0; j++) below += poissonPmf(j, lambda);
  return Math.max(0, 1 - below);
};

/**
 * The laws of the comparison, each with:
 *   mean, sd                          its moments (mean 1 for all, so Markov's bound is 1/a for every one)
 *   tail(a) = P(X ≥ a)                the exact upper tail (what Markov bounds)
 *   twoSided(k) = P(|X − μ| ≥ kσ)     the exact two-sided tail at k standard deviations (what Chebyshev bounds)
 *   above(a) = E[X ; X ≥ a]           the part of the mean carried by the tail (the middle term of the proof)
 * Category: exact distributions. The normal is in the Chebyshev list only (it is not ≥ 0).
 */
export const LAWS = {
  exponential: {
    label: 'Exponential(1)', kind: 'continuous', mean: 1, sd: 1,
    tail: (a) => (a <= 0 ? 1 : Math.exp(-a)),
    twoSided: (k) => Math.exp(-1 - k) + (k < 1 ? -Math.expm1(-(1 - k)) : 0),
    above: (a) => (a <= 0 ? 1 : (a + 1) * Math.exp(-a)),               // ∫ₐ^∞ x e^(−x) dx
  },
  uniform: {
    label: 'Uniform(0, 2)', kind: 'continuous', mean: 1, sd: 1 / Math.sqrt(3),
    tail: (a) => Math.min(1, Math.max(0, (2 - a) / 2)),
    twoSided: (k) => Math.max(0, 1 - k / Math.sqrt(3)),                // |X − 1| is uniform on [0, 1]
    above: (a) => (a >= 2 ? 0 : (4 - Math.max(0, a) ** 2) / 4),        // ∫ₐ² x/2 dx
  },
  poisson: {
    label: 'Poisson(1)', kind: 'discrete', mean: 1, sd: 1,
    tail: (a) => poissonTail(1, a),
    twoSided: (k) => { let s = 0; for (let j = 0; j < 60; j++) if (Math.abs(j - 1) >= k - 1e-12) s += poissonPmf(j, 1); return Math.min(1, s); },
    above: (a) => { let s = 0; for (let j = Math.max(0, Math.ceil(a - 1e-12)); j < 60; j++) s += j * poissonPmf(j, 1); return s; },
  },
  normal: {
    label: 'Normal', kind: 'continuous', mean: 0, sd: 1,
    twoSided: (k) => erfc(k / Math.SQRT2),                               // 2(1 − Φ(k))
  },
};

/* ---------- the extremal laws: the bounds cannot be improved ---------- */

/**
 * The law that makes Markov an equality at a given a* ≥ μ: X = a* with probability μ/a*, X = 0 otherwise.
 * Category: extremal distribution. Its mean is a* · μ/a* = μ and P(X ≥ a*) = μ/a* = E X / a*, exactly the bound.
 * Why it must look like this: equality in a·1{X ≥ a} ≤ X needs X = 0 where X < a and X = a where X ≥ a.
 * For any other a it is below the bound: the inequality is tight at each a, but each a needs its own law.
 */
export function markovExtremal(mean, aStar) {
  const p = mean / aStar;
  return { atoms: [[0, 1 - p], [aStar, p]], tail: (a) => (a <= 0 ? 1 : a <= aStar ? p : 0) };
}

/**
 * The law that makes Chebyshev an equality at a given k* ≥ 1: X = μ ± k*σ with probability 1/(2k*²) each,
 * X = μ otherwise. Category: extremal distribution. Its variance is k*²σ² · 1/k*² = σ², and
 * P(|X − μ| ≥ k*σ) = 1/k*², exactly the bound. As for Markov, equality needs (X − μ)² ∈ {0, k*²σ²}.
 * Standardised here (μ = 0, σ = 1).
 */
export function chebyshevExtremal(kStar) {
  const p = 1 / (kStar * kStar);
  return { atoms: [[-kStar, p / 2], [0, 1 - p], [kStar, p / 2]], twoSided: (k) => (k <= 0 ? 1 : k <= kStar ? p : 0) };
}

/**
 * The three terms of the Markov proof for a law at a point a:
 *   E X  =  E[X ; X < a]  +  E[X ; X ≥ a]  ≥  E[X ; X ≥ a]  ≥  a · P(X ≥ a)
 * Category: worked numbers (the page prints them, e.g. Exponential(1) at a = 3: 1 = 0.801 + 0.199 ≥ 0.199 ≥ 0.149).
 */
export function markovSplit(law, a) {
  const above = law.above(a), tail = law.tail(a);
  return { mean: law.mean, below: law.mean - above, above, aTail: a * tail, tail, bound: markov(law.mean, a) };
}

/** Why a touching point a* or k* cannot be used, or null. */
export function invalidTouch({ aStar, kStar }) {
  if (!Number.isFinite(aStar) || aStar < 1 || aStar > 10) return `the point a* where Markov is reached must be between 1 and 10 (got ${aStar}).`;
  if (!Number.isFinite(kStar) || kStar < 1 || kStar > 5) return `the point k* where Chebyshev is reached must be between 1 and 5 (got ${kStar}).`;
  return null;
}
