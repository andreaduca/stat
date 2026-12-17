/* multinomial.js — the mathematics of Exercise 2: n independent trials, each landing in category 1 with
   probability p₁ = λ₁/n, in category 2 with p₂ = λ₂/n, and in "nothing" otherwise. The counts (A, B) of the
   two rare categories are multinomial; as n → ∞ with λ₁, λ₂ fixed their law tends to that of two INDEPENDENT
   Poisson variables, Poisson(λ₁) ⊗ Poisson(λ₂). Everything here is exact (no simulation): the probabilities
   are computed in logs, and the distance between the two laws is summed term by term. Pure, no DOM.

   The theorem (proved on the page, term by term):
     P(A = a, B = b) = n! / (a! b! (n − a − b)!) · p₁ᵃ p₂ᵇ (1 − p₁ − p₂)ⁿ⁻ᵃ⁻ᵇ
                     = [n(n−1)…(n−a−b+1) / nᵃ⁺ᵇ] · λ₁ᵃ/a! · λ₂ᵇ/b! · (1 − (λ₁+λ₂)/n)ⁿ · (1 − (λ₁+λ₂)/n)⁻ᵃ⁻ᵇ
                     → 1 · λ₁ᵃ/a! · λ₂ᵇ/b! · e^(−(λ₁+λ₂)) · 1   =  e^(−λ₁) λ₁ᵃ/a! · e^(−λ₂) λ₂ᵇ/b!
   k = 1 (one rare category) is the classical binomial → Poisson limit, the "law of small numbers". */

import { lnGamma, poissonPmf } from '../../../assets/js/core/stats.js';

/**
 * ln of the falling factorial n(n−1)…(n−j+1) = n!/(n−j)!, as a sum of j logarithms.
 * Category: exact arithmetic. Summed directly rather than as lnΓ(n+1) − lnΓ(n−j+1): for n = 10⁶ the two
 * lnΓ values are ≈ 1.3·10⁷ and their difference would lose about 9 of the 16 digits.
 */
function lnFalling(n, j) {
  let s = 0;
  for (let i = 0; i < j; i++) s += Math.log(n - i);
  return s;
}

/**
 * The multinomial probability P(A = a, B = b) with n trials and category probabilities λ₁/n, λ₂/n.
 * Category: probability mass function. Computed in logs, with log1p for (1 − q)ⁿ⁻ᵃ⁻ᵇ, q = (λ₁+λ₂)/n,
 * so that n = 10⁶ keeps its digits. Zero when a + b > n (there are only n trials).
 */
export function multinomialPmf(n, l1, l2, a, b) {
  if (a < 0 || b < 0 || a + b > n) return 0;
  const q = (l1 + l2) / n;
  if (q > 1) return NaN;
  const lnP = lnFalling(n, a + b) - lnGamma(a + 1) - lnGamma(b + 1)
    + (a ? a * Math.log(l1 / n) : 0) + (b ? b * Math.log(l2 / n) : 0)
    + (n - a - b ? (n - a - b) * Math.log1p(-q) : 0);   // 0 · ln 0 = 0 when every trial is used
  return Math.exp(lnP);
}

/**
 * The marginal law of one count: A ~ Binomial(n, λ/n). Category: probability mass function.
 * Why: each trial is "category 1" or "not", independently, with probability λ/n. (Equal to stats.binomialPmf,
 * computed here with the same log care as the joint law.)
 */
export function marginalPmf(n, lambda, a) {
  if (a < 0 || a > n) return 0;
  return Math.exp(lnFalling(n, a) - lnGamma(a + 1) + (a ? a * Math.log(lambda / n) : 0) + (n - a ? (n - a) * Math.log1p(-lambda / n) : 0));
}

/** The largest count worth summing for a Poisson(λ) (its tail beyond is below 10⁻¹⁶). */
const cutoff = (lambda) => Math.ceil(lambda + 10 * Math.sqrt(lambda) + 25);

/**
 * The total-variation distance between the multinomial law of (A, B) and Poisson(λ₁) ⊗ Poisson(λ₂):
 *   d_TV = ½ Σ_{a,b} |P(A = a, B = b) − e^(−λ₁) λ₁ᵃ/a! · e^(−λ₂) λ₂ᵇ/b!|
 *        = the largest difference |P(E) − Q(E)| over all events E.
 * Category: exact distance (summed over a box that holds all but 10⁻¹⁶ of both laws; the mass outside the
 * box is added as it is, so the value is exact to rounding). It is the strongest sense in which two laws can
 * be close: every probability computed with the Poisson pair is within d_TV of the true one.
 * Also returns the marginal distance of A alone (binomial vs Poisson).
 * @returns {{joint: number, marginal: number}}
 */
export function tvDistance(n, l1, l2) {
  const K1 = Math.min(n, cutoff(l1)), K2 = Math.min(n, cutoff(l2)), J = Math.min(n, K1 + K2);
  // tables, so the double sum costs one exp per term: ln n!/(n−j)!, ln a!, and the per-trial logs
  const lf = new Float64Array(J + 1), lfact = new Float64Array(Math.max(K1, K2) + 1);
  for (let j = 1; j <= J; j++) lf[j] = lf[j - 1] + Math.log(n - j + 1);
  for (let a = 1; a < lfact.length; a++) lfact[a] = lfact[a - 1] + Math.log(a);
  const q = (l1 + l2) / n, ln1 = Math.log(l1 / n), ln2 = Math.log(l2 / n), lnRest = Math.log1p(-q);
  const p1 = Array.from({ length: K1 + 1 }, (_, a) => poissonPmf(a, l1));
  const p2 = Array.from({ length: K2 + 1 }, (_, b) => poissonPmf(b, l2));
  let diff = 0, massM = 0, massP = 0;
  for (let a = 0; a <= K1; a++) {
    for (let b = 0; b <= K2; b++) {
      const P = p1[a] * p2[b];
      let M = 0;
      if (a + b <= n) {
        const rest = n - a - b;
        M = Math.exp(lf[a + b] - lfact[a] - lfact[b] + (a ? a * ln1 : 0) + (b ? b * ln2 : 0) + (rest ? rest * lnRest : 0));
      }
      diff += Math.abs(M - P); massM += M; massP += P;
    }
  }
  let dm = 0, mm = 0, mp = 0;
  for (let a = 0; a <= K1; a++) { const M = marginalPmf(n, l1, a); dm += Math.abs(M - p1[a]); mm += M; mp += p1[a]; }
  return {
    joint: 0.5 * (diff + Math.max(0, 1 - massM) + Math.max(0, 1 - massP)),
    marginal: 0.5 * (dm + Math.max(0, 1 - mm) + Math.max(0, 1 - mp)),
  };
}

/**
 * Le Cam's bound, for the joint law: d_TV ≤ n q (1 − e^(−q)) ≤ n q² = (λ₁ + λ₂)²/n, q = (λ₁ + λ₂)/n.
 * Category: bound (Le Cam 1960, here for a vector). Proof by coupling, one trial at a time: one trial gives
 * (1, 0), (0, 1) or (0, 0); a pair of independent Poisson(p₁), Poisson(p₂) differs from it in law by exactly
 * p₁(1 − e^(−q)) + p₂(1 − e^(−q)) = q(1 − e^(−q)); the n trials add up (sums of independent pieces), and
 * the sum of n Poisson pairs is a Poisson(λ₁), Poisson(λ₂) pair. So the error shrinks like 1/n: doubling n
 * halves it.
 */
export const leCam = (n, l1, l2) => {
  const q = (l1 + l2) / n;
  return { tight: n * q * -Math.expm1(-q), simple: n * q * q };
};

/**
 * Covariance and correlation of A and B. Category: exact moments.
 *   Cov(A, B) = −n p₁ p₂ = −λ₁λ₂/n      corr(A, B) = −√(p₁p₂ / ((1 − p₁)(1 − p₂)))
 * Negative because the trials are shared: a trial spent on category 1 cannot be in category 2. Both → 0
 * as n → ∞: the dependence disappears, as it must for the limit to be a pair of independent variables.
 */
export function dependence(n, l1, l2) {
  const p1 = l1 / n, p2 = l2 / n;
  return { cov: -n * p1 * p2, corr: -Math.sqrt((p1 * p2) / ((1 - p1) * (1 - p2))) };
}

/** Why the inputs of the limit cannot be used, or null. n must leave room: (λ₁ + λ₂)/n ≤ 1. */
export function invalidLimit({ l1, l2, n }) {
  if (!Number.isFinite(l1) || l1 <= 0 || l1 > 20) return `λ₁ must be above 0 and at most 20 (got ${l1}).`;
  if (!Number.isFinite(l2) || l2 <= 0 || l2 > 20) return `λ₂ must be above 0 and at most 20 (got ${l2}).`;
  if (!Number.isInteger(n) || n < 1 || n > 100000) return `n must be a whole number from 1 to 100 000 (got ${n}).`;
  if (l1 + l2 > n) return `with n = ${n} trials the two probabilities λ₁/n + λ₂/n would exceed 1: take n ≥ λ₁ + λ₂ = ${l1 + l2}.`;
  return null;
}
