/* limits.js — the asymptotic interval that the CLT and Slutsky's theorem give for a proportion, the same interval
   through the delta method, and what they really deliver at a finite n. Pure, no DOM, runs under Node.
   Notes: [[Slutsky's theorem and the delta method]], [[01 Modes of convergence and limit theorems]]. */

import { lnGamma } from '../../../assets/js/core/stats.js';

const lnChoose = (n, k) => lnGamma(n + 1) - lnGamma(k + 1) - lnGamma(n - k + 1);
const Z95 = 1.959964;

/**
 * The Wald interval p̂ ± z √(p̂(1−p̂)/n). Category: asymptotic interval.
 * Why it is valid: the CLT gives √n(p̂ − p)/√(p(1−p)) → N(0, 1) in distribution; the LLN gives p̂ → p in
 * probability, hence √(p̂(1−p̂)) → √(p(1−p)) in probability; Slutsky's theorem divides the first by the second
 * and the limit is still N(0, 1). Example: 70/200 → [0.2839, 0.4161].
 */
export function waldCI(k, n, z = Z95) {
  const p = k / n, se = Math.sqrt((p * (1 - p)) / n);
  return { p, se, lo: p - z * se, hi: p + z * se };
}

/**
 * The same interval built on the log-odds scale and mapped back. Category: asymptotic interval (delta method).
 * With g(p) = ln(p/(1−p)), g′(p) = 1/(p(1−p)): √n(g(p̂) − g(p)) → N(0, g′(p)² p(1−p)) = N(0, 1/(p(1−p))),
 * so SE(g(p̂)) = 1/√(n p̂(1−p̂)). It always stays inside (0, 1). Example: 70/200 → [0.2871, 0.4186].
 * Undefined at k = 0 and k = n, where the log-odds is infinite (see zeroEvents in bayes.js).
 */
export function logitCI(k, n, z = Z95) {
  const p = k / n, g = Math.log(p / (1 - p)), se = 1 / Math.sqrt(n * p * (1 - p));
  const back = (y) => 1 / (1 + Math.exp(-y));
  return { g, se, gLo: g - z * se, gHi: g + z * se, lo: back(g - z * se), hi: back(g + z * se) };
}

/**
 * The real coverage of the Wald interval: P(lo ≤ p ≤ hi) when k ~ Binomial(n, p), summed exactly over k.
 * Category: exact probability. "Asymptotically valid" means that this tends to 0.95; at a finite n it is not 0.95.
 */
export function waldCoverage(n, p) {
  let s = 0;
  for (let k = 0; k <= n; k++) {
    const { lo, hi } = waldCI(k, n);
    if (lo <= p && p <= hi) s += Math.exp(lnChoose(n, k) + k * Math.log(p) + (n - k) * Math.log1p(-p));
  }
  return s;
}
