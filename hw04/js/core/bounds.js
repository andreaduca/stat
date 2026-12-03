/* bounds.js — upper bounds and approximations for the LLN tail
   qₙ(ε) = P(|Sₙ/n − μ| > ε). Bounds are guarantees for every n; the CLT
   approximation is not a bound (it can be far off, relatively, in the tails).
   The exact value comes from exact.js; the gap between the two is what each
   inequality throws away. Pure functions, no DOM.
   HMWK4 note 02 §1, note 04 §4; [[Markov and Chebyshev inequalities]],
   [[Chernoff bound and Hoeffding inequality]]. */

import { erfc } from '../../../assets/js/core/numeric.js';

/** Chebyshev: P(|Sₙ/n − μ| ≥ ε) ≤ σ²/(nε²).
 *  Category: bound. Uses only the variance, so it decays only like 1/n —
 *  the proof of the weak law in one line, but far too pessimistic to plan with.
 *  Reference (§8.1): Bernoulli ½, ε = 0.05, n = 1000 → 0.1. */
export const chebyshev = (model, n, eps) => Math.min(1, model.variance / (n * eps * eps));

/** Hoeffding: for steps in an interval of width w,
 *  P(|Sₙ/n − μ| ≥ ε) ≤ 2·exp(−2nε²/w²).
 *  Category: bound. Bernoulli (w = 1): 2e^(−2nε²); Rademacher (w = 2): 2e^(−nε²/2).
 *  Exponential in n: the right shape, with a constant that ignores the variance.
 *  Reference (§8.1): Bernoulli ½, ε = 0.05, n = 1000 → 0.013476.
 *  [[Chernoff bound and Hoeffding inequality]] theorems 1–2. */
export const hoeffding = (model, n, eps) => Math.min(1, 2 * Math.exp((-2 * n * eps * eps) / model.range ** 2));

/** Kullback–Leibler divergence between coins, D(q‖p) = q ln(q/p) + (1 − q) ln((1 − q)/(1 − p)).
 *  The exact exponential rate at which a p-coin looks like a q-coin. */
export function kl(q, p) {
  const t = (a, b) => (a === 0 ? 0 : a * Math.log(a / b));
  return t(q, p) + t(1 - q, 1 - p);
}

/** Chernoff bound in KL form for the fraction of successes B/n of a p-coin:
 *  P(B/n ≥ p + ε) ≤ e^(−n D(p+ε‖p)),  P(B/n ≤ p − ε) ≤ e^(−n D(p−ε‖p)).
 *  Category: bound — the tightest of the three, and the right exponent (Cramér).
 *  A term is omitted when p ± ε falls outside (0, 1): that side is then impossible.
 *  Rademacher goes through B = (Sₙ + n)/2: |Sₙ/n| > ε ⇔ |B/n − ½| > ε/2.
 *  Reference (§8.1): Bernoulli 0.1, ε = 0.05, n = 1000: upper term 4.857e−6, lower 5.552e−8.
 *  [[Chernoff bound and Hoeffding inequality]] theorem 3. */
export function klChernoff(model, n, eps) {
  const p = model.coin, e = model.kind === 'bernoulli' ? eps : eps / 2;
  const upper = p + e < 1 ? Math.exp(-n * kl(p + e, p)) : 0;
  const lower = p - e > 0 ? Math.exp(-n * kl(p - e, p)) : 0;
  return { bound: Math.min(1, upper + lower), upper, lower };
}

/** CLT approximation: qₙ(ε) ≈ 2(1 − Φ(ε√n/σ)) = erfc(ε√n/(σ√2)).
 *  Category: approximation, NOT a bound. Good near the centre, but in the far
 *  tails its relative error is large in either direction (no lattice, no skew).
 *  Reference (§8.1): Bernoulli ½, ε = 0.05, n = 1000 → 1.5654e−3. */
export const cltApprox = (model, n, eps) => erfc((eps * Math.sqrt(n)) / (model.sd * Math.SQRT2));

/* ---------- sample sizes: how many observations until qₙ ≤ δ ---------- */
