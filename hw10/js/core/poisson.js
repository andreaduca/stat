/* poisson.js — the mathematics of Exercise 1: a Poisson process with rate λ simulated from its
   definition (time cut into tiny slots, at most one arrival per slot), its interarrival times and
   arrival times, and the theoretical laws they are compared with (Exponential, Erlang = Gamma with
   integer shape, Poisson counts). Pure, no DOM: runs under Node too, so every value can be checked
   by hand in a scratch script.

   Notation used everywhere (and on the pages):
     N(t)            the number of arrivals in [0, t]             (the counting process)
     S₁ < S₂ < …     the arrival times, Sₙ = the time of the n-th arrival
     Tₙ = Sₙ − Sₙ₋₁  the interarrival times (gaps), with S₀ = 0, so Sₙ = T₁ + … + Tₙ
   Theorems proved on the pages:  Tₙ ~ Exp(λ) independent,   Sₙ ~ Gamma(n, λ) (Erlang). */

import { SeededRng } from '../../../assets/js/core/rng.js';
import { gammaP } from '../../../assets/js/core/numeric.js';
import { lnGamma } from '../../../assets/js/core/stats.js';

/* ---------- 1 · simulation from the definition ---------- */

/**
 * The probability of an arrival in one slot: p = λh. The slot width h is chosen so that p is
 * 1/1000, i.e. a slot is one thousandth of the mean gap 1/λ, whatever λ is.
 * Why that size: the definition only says P(one arrival in [t, t+h]) = λh + o(h); the
 * simulation is exact for the slotted process and approaches the Poisson process as p → 0.
 * At p = 10⁻³ the slotted gap and the exponential differ by at most p ≈ 0.1 % in probability
 * (a Kolmogorov distance far below what 10⁴ samples can detect, ≈ 1/√10⁴ = 1 %).
 */
export const SLOT_P = 1e-3;

/**
 * One gap of the slotted process, in time units.
 *
 * Category: simulation (inverse transform of a geometric law).
 * The definition, slot by slot: each slot of width h = p/λ holds an arrival with probability p,
 * independently of every other slot (independent increments), with the same p everywhere
 * (stationary increments). Walking slot by slot would cost 1/p = 1000 coin flips per arrival.
 * Shortcut, exactly equivalent: the number K of empty slots before the next arrival is
 * geometric, P(K = k) = (1 − p)^k p, k = 0, 1, 2, …, and its inverse transform is
 *     K = ⌊ ln U / ln(1 − p) ⌋   for U uniform in (0, 1],
 * because P(K ≥ k) = (1 − p)^k = P(U ≤ (1 − p)^k). The arrival falls in slot K + 1, so the gap
 * (from the end of one arrival's slot to the end of the next) is (K + 1)·h.
 * Mean: E[(K + 1) h] = h/p = 1/λ exactly; variance h²(1 − p)/p² = (1 − p)/λ² ≈ 1/λ².
 * Nothing here assumes the exponential law: it comes out (the theorem on the page).
 * @param {SeededRng} rng @param {number} lambda  rate > 0 @param {number} [p]  slot probability
 */
export function slottedGap(rng, lambda, p = SLOT_P) {
  const u = 1 - rng.float();                         // in (0, 1], so ln u is finite
  const k = Math.floor(Math.log(u) / Math.log1p(-p)); // log1p: ln(1 − p) without losing digits
  return ((k + 1) * p) / lambda;
}

/**
 * One path of the process: its first n gaps and arrival times.
 * Category: simulation. Sₖ = T₁ + … + Tₖ, a running sum.
 * @returns {{gaps: Float64Array, arrivals: Float64Array}}
 */
export function simulatePath({ seed, lambda, n, p = SLOT_P }) {
  const rng = new SeededRng(seed);
  const gaps = new Float64Array(n), arrivals = new Float64Array(n);
  let t = 0;
  for (let i = 0; i < n; i++) {
    gaps[i] = slottedGap(rng, lambda, p);
    t += gaps[i];
    arrivals[i] = t;
  }
  return { gaps, arrivals };
}

/**
 * The n-th arrival time Sₙ on each of `paths` independent paths: a sample from the law of Sₙ.
 * Category: simulation (Monte Carlo replication). One path gives one value of Sₙ, so the law
 * of Sₙ needs many paths; all paths come from one seeded stream, one after the other.
 * Also returns S₁ … Sₙ of the first path, for drawing it.
 * @returns {{values: Float64Array, first: Float64Array}}
 */
export function arrivalSamples({ seed, lambda, n, paths, p = SLOT_P }) {
  const rng = new SeededRng(seed);
  const values = new Float64Array(paths), first = new Float64Array(n);
  for (let j = 0; j < paths; j++) {
    let t = 0;
    for (let i = 0; i < n; i++) {
      t += slottedGap(rng, lambda, p);
      if (j === 0) first[i] = t;
    }
    values[j] = t;
  }
  return { values, first };
}

/* ---------- 2 · the theoretical laws ---------- */

/**
 * Poisson probability P(N(t) = k) = e^(−μ) μ^k / k!, with μ = λt.
 * Category: probability mass function. Computed in logs (k ln μ − μ − ln k!) so that large k or μ
 * neither overflow nor underflow before the end. This is the definition of the process:
 * N(t) ~ Poisson(λt), and it is the only fact the two proofs start from.
 */
export function poissonPmf(k, mu) {
  if (k < 0) return 0;
  if (mu === 0) return k === 0 ? 1 : 0;
  return Math.exp(k * Math.log(mu) - mu - lnGamma(k + 1));
}

/**
 * Exponential law Exp(λ): density f(t) = λ e^(−λt), CDF F(t) = 1 − e^(−λt), t ≥ 0.
 * Category: continuous distribution. Mean 1/λ, variance 1/λ².
 * Origin (the first proof): P(T₁ > t) = P(no arrival in [0, t]) = P(N(t) = 0) = e^(−λt).
 */
export const expPdf = (lambda, t) => (t < 0 ? 0 : lambda * Math.exp(-lambda * t));
export const expCdf = (lambda, t) => (t <= 0 ? 0 : -Math.expm1(-lambda * t)); // expm1: exact for small λt

/**
 * Erlang law (Gamma with integer shape n and rate λ): the law of Sₙ = T₁ + … + Tₙ.
 *   f(t) = λ e^(−λt) (λt)^(n−1) / (n − 1)!          (density)
 *   F(t) = P(N(t) ≥ n) = 1 − Σ_{k=0}^{n−1} e^(−λt) (λt)^k / k!   (CDF)
 * Category: continuous distribution. Mean n/λ, variance n/λ² (n independent gaps, each 1/λ and 1/λ²).
 * Why the CDF is a Poisson tail (the second proof): the n-th arrival has come by time t exactly
 * when at least n arrivals fell in [0, t], so {Sₙ ≤ t} = {N(t) ≥ n}. Differentiating that sum,
 * every term but one cancels (it telescopes), leaving the density above.
 * The density is computed in logs, the CDF by the regularised incomplete gamma function
 * P(n, λt) (assets/js/core/numeric.js), which equals the Poisson tail for integer n.
 */
export function erlangPdf(n, lambda, t) {
  if (t < 0) return 0;
  if (t === 0) return n === 1 ? lambda : 0;
  const x = lambda * t;
  return Math.exp(Math.log(lambda) - x + (n - 1) * Math.log(x) - lnGamma(n));
}
export const erlangCdf = (n, lambda, t) => (t <= 0 ? 0 : gammaP(n, lambda * t));

/** The same CDF as the finite Poisson sum, term by term: the form the proof uses (and a cross-check). */
export function erlangCdfSum(n, lambda, t) {
  if (t <= 0) return 0;
  let s = 0;
  for (let k = 0; k < n; k++) s += poissonPmf(k, lambda * t);
  return 1 - s;
}

/* ---------- 3 · empirical against theoretical ---------- */

/**
 * The empirical CDF of a sample as staircase points [x, F̂(x)], for plot()'s `step` layer.
 * Category: descriptive statistics. F̂(x) = (number of values ≤ x)/m; it jumps by 1/m at each value.
 * At most `max` steps are kept (every k-th value), so 10⁴ values do not become 10⁴ SVG points.
 */
export function ecdfPoints(sorted, max = 400) {
  const m = sorted.length, every = Math.max(1, Math.ceil(m / max)), out = [[0, 0]];
  for (let i = every - 1; i < m; i += every) out.push([sorted[i], (i + 1) / m]);
  if (out[out.length - 1][1] < 1) out.push([sorted[m - 1], 1]);
  return out;
}

/**
 * Kolmogorov distance D = sup_x |F̂(x) − F(x)| between the empirical CDF of a sorted sample and a
 * continuous CDF F, with the place where it is reached.
 * Category: goodness of fit (the Kolmogorov–Smirnov statistic). F̂ jumps at each value x₍ᵢ₎ from
 * (i − 1)/m to i/m, so the supremum is reached at a jump: D = max_i max(i/m − F(x₍ᵢ₎), F(x₍ᵢ₎) − (i − 1)/m).
 * Scale: if the sample really comes from F, D is typically about 0.87/√m (the median of
 * Kolmogorov's limit law divided by √m): 0.9 % for m = 10⁴, 2 % for m = 2 000. A D well
 * above ~1.36/√m (the 5 % critical value) would say the law is wrong.
 * @returns {{D: number, at: number}}
 */
export function kolmogorov(sorted, cdf) {
  const m = sorted.length;
  let D = 0, at = sorted[0];
  for (let i = 0; i < m; i++) {
    const F = cdf(sorted[i]);
    const d = Math.max((i + 1) / m - F, F - i / m);
    if (d > D) { D = d; at = sorted[i]; }
  }
  return { D, at };
}

/**
 * Memorylessness, measured: among the gaps longer than s, how much longer than s they are.
 * Category: conditional sample. Theory: P(T > s + t | T > s) = e^(−λ(s+t)) / e^(−λs) = e^(−λt)
 * = P(T > t), so the excesses T − s should have the same Exp(λ) law as the gaps themselves:
 * having waited s tells nothing about the remaining wait. Exponential is the only continuous law
 * with this property (it forces G(s + t) = G(s) G(t) for G = 1 − F, whose only monotone
 * solutions are e^(−λt)).
 * @returns {Float64Array} the excesses T − s, for T > s
 */
export function excessesOver(gaps, s) {
  const out = [];
  for (const g of gaps) if (g > s) out.push(g - s);
  return Float64Array.from(out);
}

/** Why a rate or a count cannot be used, or null. λ in (0, 1000], whole counts within limits. */
export function invalidRate(lambda) {
  if (!Number.isFinite(lambda) || lambda <= 0) return `the rate λ must be a positive number (got ${lambda}).`;
  if (lambda > 1000) return `λ is at most 1 000 arrivals per unit of time (got ${lambda}); change the time unit instead.`;
  return null;
}
