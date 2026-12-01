/* convergence.js — the four ways a sequence of random variables can converge, as
   things to compute: the counterexamples that separate them (C1–C4 and the
   typewriter), the snapshot and the future of the sample mean, the two bounds
   behind the weak and the strong law, and the normalised error of the CLT.
   Pure, no DOM, runs under Node.

   The definitions, for X_n → X:
     almost surely     P(lim X_n = X) = 1                the whole future of each path
     in probability    P(|X_n − X| > ε) → 0 for all ε    one time n at a time
     in L²             E|X_n − X|² → 0                   the average squared error
     in distribution   F_n(x) → F(x) where F is continuous   only the shape
   a.s. ⇒ P,  L² ⇒ P,  P ⇒ d; no other arrow holds in general (P ⇐ d only for a constant
   limit). Notes: [[Convergence modes - relations and proofs]], [[Borel-Cantelli lemmas]],
   [[Strong law of large numbers]], [[Convergence and Bayes - examples, traps and limitations]]. */

import { lnGamma } from '../../../assets/js/core/stats.js';

const lnChoose = (n, k) => lnGamma(n + 1) - lnGamma(k + 1) - lnGamma(n - k + 1);

/** About `count` integers from 1 to N, evenly spaced on a log axis, without repeats.
 *  Category: plotting grid (every n-axis of these pages is logarithmic). */
export function logGrid(N, count = 200, from = 1) {
  const out = new Set();
  for (let i = 0; i <= count; i++) out.add(Math.round(from * (N / from) ** (i / count)));
  return [...out].sort((a, b) => a - b);
}

/* ---------- C1: in probability but not almost surely ---------- */

/**
 * Partial sum Σ_{i=1}^{n} i^{−pow}: the expected number of ones up to n when X_i ~ Bernoulli(1/i^pow).
 * Category: exact. pow = 1 gives the harmonic number H_n ≈ ln n + 0.5772, which diverges:
 * H_1000 = 7.48547, H_{10⁶} = 14.39273. pow = 2 converges to π²/6 = 1.644934.
 * Why it matters: the two Borel–Cantelli lemmas read exactly this sum. Finite ⇒ almost surely only
 * finitely many ones (no independence needed); infinite and independent ⇒ almost surely infinitely many.
 */
export function expectedOnes(pow, n) {
  let s = 0;
  for (let i = n; i >= 1; i--) s += i ** -pow;   // smallest terms first, to lose no digits
  return s;
}

/**
 * R independent paths of X_n ~ Bernoulli(1/n^pow), n = 1..N: the times at which each path shows a 1.
 * Category: simulation. (X_1 = 1 always, since 1/1 = 1.)
 * Convergence: P(X_n = 1) = 1/n^pow → 0 and E X_n² = 1/n^pow → 0 in both cases, so X_n → 0 in
 * probability and in L². Almost surely only for pow = 2: with pow = 1 every path keeps showing ones.
 * @returns {Int32Array[]}  for each path, the increasing list of n with X_n = 1
 */
export function bernoulliPaths({ pow, N, R, rng }) {
  return Array.from({ length: R }, () => {
    const at = [];
    for (let n = 1; n <= N; n++) if (rng.float() * n ** pow < 1) at.push(n);   // U < 1/n^pow
    return Int32Array.from(at);
  });
}

/**
 * P(at least one 1 at some n in (n0, N]) for independent X_n ~ Bernoulli(1/n^pow), pow 1 or 2.
 * Category: exact. P(none) = Π (1 − 1/k^pow), and both products telescope:
 *   pow 1: Π (k−1)/k = n0/N, so "another 1 is coming" has probability 1 − n0/N → 1 as N → ∞, for EVERY n0;
 *   pow 2: Π (k−1)(k+1)/k² = (n0/N)·(N+1)/(n0+1), so it stays below 1/(n0+1).
 * This is the a.s. question ("does anything still happen after n0?") answered exactly: the second Borel–Cantelli
 * lemma in numbers. Example: n0 = 1000, N = 10⁵ → 0.99 (pow 1) and 0.000989 (pow 2).
 */
export const laterOne = (pow, n0, N) => (pow === 1 ? 1 - n0 / N : 1 - (n0 / N) * ((N + 1) / (n0 + 1)));

/** How many ones a path (the output of bernoulliPaths) has shown up to each n of a grid. */
export function countUpTo(path, grid) {
  let j = 0;
  return grid.map((n) => { while (j < path.length && path[j] <= n) j++; return j; });
}

/* ---------- the typewriter: no independence needed ---------- */

/**
 * The n-th interval of the typewriter: [0,1], then [0,½], [½,1], then thirds, quarters, …
 * X_n = 1{U ∈ the n-th interval}. Category: exact construction (one U on [0,1) per path).
 * The k-th sweep has k intervals of length 1/k, so P(X_n = 1) = 1/k → 0 (in P and in L²), but every
 * sweep covers [0,1] once: each U is hit in every sweep, infinitely often, so not almost surely.
 * @param {number} n ≥ 1  @returns {{k: number, j: number, lo: number, hi: number}}  sweep k ≥ 1, part j = 0..k−1
 */
export function typewriter(n) {
  // sweeps 1..k−1 contain k(k−1)/2 intervals
  let k = Math.floor((1 + Math.sqrt(8 * n - 7)) / 2);
  while ((k * (k - 1)) / 2 >= n) k--;        // guard against rounding of the square root
  const j = n - 1 - (k * (k - 1)) / 2;
  return { k, j, lo: j / k, hi: (j + 1) / k };
}

/* ---------- C3 and C4 ---------- */

/** C3: X_n = n·1{U < 1/n}, one U per path: n until n passes 1/U, then 0 forever (a.s. → 0).
 *  Yet E X_n = n·(1/n) = 1 and E X_n² = n: no L¹ and no L² convergence. A rare, huge value keeps
 *  the mean at 1 while almost every path is already 0. Category: exact construction. */
export const spike = (u, n) => (u * n < 1 ? n : 0);

/* C4 needs no function: X ~ N(0, 1) and X_n = −X have the same distribution for every n
   (N(0, 1) is symmetric), so X_n → X in distribution, while |X_n − X| = 2|X| never shrinks:
   the histograms agree, the variables do not. */

/* ---------- C2: the mean of fair bits, snapshot and future ---------- */

/** |S_n/n − ½| > 1/20, decided in integers: |20 S − 10 n| > n (no floating-point comparison).
 *  ε = 0.05 is fixed on these pages. Category: exact test. */
export const deviates = (S, n) => Math.abs(20 * S - 10 * n) > n;

/**
 * P(|X̄_n − ½| > 0.05) for n fair bits, exactly: Σ C(n, k) 2⁻ⁿ over the k outside the band.
 * Category: exact probability (the snapshot, what "in probability" controls).
 * Examples: n = 100 → 0.271253, 400 → 0.040231, 1000 → 0.00139174.
 */
export function exactTailFairBits(n) {
  let s = 0;
  for (let k = 0; 2 * k < n; k++) if (deviates(k, n)) s += Math.exp(lnChoose(n, k) - n * Math.LN2);
  return Math.min(1, 2 * s);   // symmetric under k ↔ n − k; k = n/2 never deviates
}

/**
 * The same paths of the running mean, looked at two ways, at each n of `ns`:
 *   snapshot  share of paths with |X̄_n − ½| > ε at that n          (in probability)
 *   future    share with a deviation at some k ∈ [n, K]             (almost surely)
 * Category: simulation. Trick: one pass per path keeps only its last deviation time T;
 * "some k ≥ n deviates" ⇔ T ≥ n. The horizon K is finite, so `future` is a lower bound of the
 * probability over all k ≥ n (Lemma 2 of the modes note: X̄_n → ½ a.s. ⇔ that probability → 0 for every ε).
 * Examples (R = 4000, K = 20 000): future 0.586 ± 0.02 at n = 100, 0.086 ± 0.01 at 400, 0.0027 ± 0.002 at 1000.
 * @returns {{ns, snapshot: Float64Array, future: Float64Array}}  shares
 */
export function meanDeviation({ ns, K, R, rng, onProgress = () => {} }) {
  const snap = new Float64Array(ns.length), future = new Float64Array(ns.length);
  for (let r = 0; r < R; r++) {
    let S = 0, last = 0, i = 0;
    for (let k = 1; k <= K; k++) {
      S += rng.u32() >>> 31;
      const out = deviates(S, k);
      if (out) last = k;
      while (i < ns.length && ns[i] === k) { if (out) snap[i]++; i++; }
    }
    for (let j = 0; j < ns.length; j++) if (last >= ns[j]) future[j]++;
    if ((r & 63) === 0) onProgress(r / R);
  }
  return { ns, snapshot: snap.map((v) => v / R), future: future.map((v) => v / R) };
}

/**
 * R paths of the running mean of fair bits, sampled on a grid, with the last n at which each path is
 * outside ½ ± 0.05 (0 if never). Category: simulation (the picture "one bundle, four ways of looking").
 * @returns {{means: Float64Array, last: number}[]}  means[j] = X̄ at grid[j]
 */
export function meanPaths({ R, grid, rng }) {
  const N = grid.at(-1);
  return Array.from({ length: R }, () => {
    const means = new Float64Array(grid.length);
    let S = 0, last = 0, j = 0;
    for (let n = 1; n <= N; n++) {
      S += rng.u32() >>> 31;
      if (deviates(S, n)) last = n;
      if (grid[j] === n) means[j++] = S / n;
    }
    return { means, last };
  });
}

/* ---------- the two laws of large numbers: which bound is summable ---------- */

/** Chebyshev: P(|X̄_n − μ| > ε) ≤ σ²/(nε²). Category: bound. Its sum over n diverges (like Σ1/n),
 *  so it proves the weak law only. (Markov's inequality on the squared error: L² ⇒ P.) */
export const chebyshev = (n, eps, variance) => variance / (n * eps * eps);

/**
 * Fourth-moment bound: P(|X̄_n − μ| > ε) ≤ E(S_n − nμ)⁴ / (n⁴ε⁴), where for i.i.d. centred terms
 * E S_n⁴ = n μ₄ + 3n(n − 1)σ⁴ (a term survives only if every index appears at least twice: n terms
 * with four equal indices, 3n(n − 1) with two distinct pairs). Category: bound.
 * It is of order 1/n², which is summable: Borel–Cantelli then gives X̄_n → μ almost surely (SLLN).
 * For small n it is worse than Chebyshev (fair bits, ε = 0.05: 2.98 against 1 at n = 100; they cross at
 * n ≈ 300); what matters is the rate. @param {{variance: number, mu4: number}} law  central moments
 */
export const fourthMoment = (n, eps, { variance, mu4 }) => (n * mu4 + 3 * n * (n - 1) * variance ** 2) / (n ** 4 * eps ** 4);

/** Central moments of a fair bit: σ² = ¼, μ₄ = E(X − ½)⁴ = 1/16. */
export const FAIR_BIT = { variance: 1 / 4, mu4: 1 / 16 };

/** Running sums Σ_{from ≤ i ≤ n} bound(i) at each n of `ns` (increasing), for "summable or not".
 *  Category: exact arithmetic on a bound. Dropping the first terms changes no verdict (a series converges or
 *  not whatever its beginning), and removes the huge first values of the fourth-moment bound.
 *  @param {(n: number) => number} bound */
export function partialSums(bound, ns, from = 1) {
  let s = 0, i = from;
  return ns.map((n) => { for (; i <= n; i++) s += bound(i); return s; });
}

/* ---------- the CLT: a histogram that settles, a path that does not ---------- */

/** Z_n = √n(X̄_n − ½)/½ = (2S_n − n)/√n for n fair bits: the error in units of its standard deviation.
 *  Category: normalisation. Mean 0 and variance 1 for every n; N(0, 1) in the limit, in distribution only. */
export const zOf = (S, n) => (2 * S - n) / Math.sqrt(n);

/** R independent values of Z_n for n fair bits, popcounting 32 bits at a time. Category: simulation. */
export function cltSample({ n, R, rng, onProgress = () => {} }) {
  const out = new Float64Array(R);
  for (let r = 0; r < R; r++) {
    let S = 0, left = n;
    for (; left >= 32; left -= 32) S += popcount(rng.u32());
    if (left) S += popcount(rng.u32() >>> (32 - left));
    out[r] = zOf(S, n);
    if ((r & 1023) === 0) onProgress(r / R);
  }
  return out;
}

function popcount(v) {
  v -= (v >>> 1) & 0x55555555;
  v = (v & 0x33333333) + ((v >>> 2) & 0x33333333);
  return Math.imul((v + (v >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24;
}

/** The exact law of Z_n on its own lattice: one bar per value, spacing 2/√n, as [x0, x1, density].
 *  Category: exact. Comparable with a normal density because each bar's area is P(S_n = k). */
export function latticeBars(n, { zMax = 4 } = {}) {
  const step = 2 / Math.sqrt(n), bars = [];
  for (let k = 0; k <= n; k++) {
    const z = zOf(k, n);
    if (Math.abs(z) <= zMax) bars.push([z - step / 2, z + step / 2, Math.exp(lnChoose(n, k) - n * Math.LN2) / step]);
  }
  return bars;
}

/**
 * A sample of Z_n counted in bins that hold a whole number of lattice points, as [x0, x1, density].
 * Category: simulation summary. Bins of any other width would alternate between different numbers of
 * lattice points and show a comb that is not in the data (the same care as hw04's histograms).
 */
export function latticeHistogram(values, n, { zMax = 4, maxBins = 40 } = {}) {
  const step = 2 / Math.sqrt(n), per = Math.max(1, Math.ceil((2 * zMax) / step / maxBins));
  const w = per * step, counts = new Map();
  for (const z of values) {
    const S = Math.round((z * Math.sqrt(n) + n) / 2), b = Math.floor(S / per);
    counts.set(b, (counts.get(b) ?? 0) + 1);
  }
  return [...counts].map(([b, c]) => {
    const x0 = zOf(b * per, n) - step / 2;
    return [x0, x0 + w, c / (values.length * w)];
  }).filter(([x0, x1]) => x1 > -zMax && x0 < zMax).sort((p, q) => p[0] - q[0]);
}

/**
 * One path of Z_n, n = 1..N, at the times of a grid. Category: simulation of one infinite run.
 * It does not converge: its law is always N(0, 1)-like, so it keeps moving, and (law of the iterated
 * logarithm, a source to cite) it keeps reaching about ±√(2 ln ln n), so no limit exists on any path.
 */
export function normalisedPath({ N, grid, rng }) {
  let S = 0, i = 0;
  const out = [];
  for (let n = 1; n <= N; n++) {
    S += rng.u32() >>> 31;
    while (i < grid.length && grid[i] === n) { out.push([n, zOf(S, n)]); i++; }
  }
  return out;
}

/**
 * Var(Z_{2n} − Z_n) = 2 − √2 = 0.5858 for EVERY n: why the CLT is only "in distribution".
 * Category: exact. Z_{2n} = (Z_n + Z′_n)/√2, where Z′_n, the normalised second half, is independent of Z_n and has the
 * same law. So Z_{2n} − Z_n = (1/√2 − 1) Z_n + Z′_n/√2 has variance (1 − 1/√2)² + ½ = 2 − √2, and by the CLT it
 * tends in law to N(0, 2 − √2), which is not 0. If Z_n converged in probability (or a.s., or in L²), that difference
 * would tend to 0 in probability: contradiction.
 */
export const DOUBLING_VARIANCE = 2 - Math.SQRT2;

/** R independent values of Z_{2n} − Z_n for n fair bits and then n more. Category: simulation. */
export function doublingDifferences({ n, R, rng }) {
  const a = cltSample({ n, R, rng }), b = cltSample({ n, R, rng });
  return a.map((z, i) => (z + b[i]) / Math.SQRT2 - z);
}

/** ±√(2 ln ln n), the iterated-logarithm envelope (n ≥ 3). Category: theorem [S], drawn as a guide. */
export const lilEnvelope = (n) => (n >= 3 ? Math.sqrt(2 * Math.log(Math.log(n))) : NaN);
