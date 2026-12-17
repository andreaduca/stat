/* stats.js — the statistics toolkit shared by the homeworks: goodness-of-fit
   (χ² with its exact p-value), z-tests, multiple-testing correction, interval
   estimates for proportions, the reference distributions the experiments are
   compared with, and entropy. Pure functions on Numbers, no DOM.
   HMWK 1 note 07 (statistics toolkit); concept notes [[Chi-square goodness-of-fit
   test]], [[Hypothesis testing and p-values]], [[Confidence interval for a
   proportion]], [[Geometric distribution]], [[Shannon entropy]]. */

/* ---------- special functions ---------- */

/** ln Γ(x) for x > 0, Lanczos approximation (g = 7, 9 terms): about 15
 *  correct digits, plenty for p-values. Γ(n) = (n − 1)!, so this also gives
 *  log-factorials for the binomial coefficients below. */
export function lnGamma(x) {
  const g = 7;
  const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lnGamma(1 - x);   // reflection formula
  x -= 1;
  let a = c[0];
  const t = x + g + 0.5;
  for (let i = 1; i < g + 2; i++) a += c[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}

/* Lentz's continued fraction for the upper incomplete gamma (Numerical Recipes §6.2):
   Γ(a, x) = e^−x x^a · 1/(x + 1 − a − 1·(1−a)/(x + 3 − a − 2·(2−a)/(x + 5 − a − …))).
   Returns the fraction alone, so the caller can multiply by the prefactor e^−x x^a / Γ(a)
   either directly (gammaQ) or in logs (lnGammaQ). Converges fast for x ≥ a + 1. */
function gammaCF(a, x) {
  const tiny = 1e-300;
  let b = x + 1 - a, c = 1 / tiny, d = 1 / b, h = d;
  for (let i = 1; i < 1000; i++) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b; if (Math.abs(d) < tiny) d = tiny;
    c = b + an / c; if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    const step = d * c;
    h *= step;
    if (Math.abs(step - 1) < 1e-15) break;
  }
  return h;
}

/* The power series of the lower incomplete gamma, without its prefactor:
   P(a, x) = e^−x x^a / Γ(a+1) · Σ xⁿ / ((a+1)(a+2)…(a+n)); returns Σ / a. */
function gammaSeries(a, x) {
  let term = 1 / a, sum = term;
  for (let n = 1; n < 1000 && Math.abs(term) > Math.abs(sum) * 1e-15; n++) { term *= x / (a + n); sum += term; }
  return sum;
}

/** Regularised upper incomplete gamma Q(a, x) = Γ(a, x) / Γ(a).
 *  It is the tail of the χ² distribution: P(χ²_k ≥ s) = Q(k/2, s/2), and also
 *  of |Z| for a standard normal: P(|Z| ≥ z) = Q(1/2, z²/2).
 *  Computed by the power series of P = 1 − Q when x < a + 1 (it converges
 *  fast there) and by Lentz's continued fraction for Q otherwise. */
export function gammaQ(a, x) {
  if (x <= 0) return 1;
  const front = Math.exp(-x + a * Math.log(x) - lnGamma(a));
  if (x < a + 1) return Math.max(0, 1 - gammaSeries(a, x) * front);
  return Math.min(1, front * gammaCF(a, x));
}

/** ln Q(a, x): the log of the upper incomplete gamma, for tails too small for a double.
 *  Category: special function (log p-values: a χ² of 70 000 on 225 df has p = 10^−14875,
 *  which gammaQ can only return as 0; hw07).
 *  Formula: for x ≥ a + 1, ln Q = −x + a ln x − ln Γ(a) + ln CF(a, x): the prefactor is
 *  added in logs, so it never underflows, and the continued fraction itself is a modest
 *  number (≈ 1/(x + 1 − a)). For x < a + 1, Q is not small (the tail starts beyond the
 *  mean a), so ln(1 − P) with log1p is exact enough. */
export function lnGammaQ(a, x) {
  if (x <= 0) return 0;
  const lnFront = -x + a * Math.log(x) - lnGamma(a);
  if (x < a + 1) return Math.log1p(-Math.min(1, gammaSeries(a, x) * Math.exp(lnFront)));
  return Math.min(0, lnFront + Math.log(gammaCF(a, x)));
}

/* ---------- tests ---------- */

/** Pearson's χ² goodness of fit: s = Σ (Oᵢ − Eᵢ)² / Eᵢ, df = categories − 1.
 *  Under H₀ ("the counts come from the expected distribution") s follows χ²
 *  with df degrees of freedom; the p-value is its upper tail. A tiny p means
 *  the counts are too far from expectation; a p near 1 means suspiciously close.
 *  @param {number[]} observed  counts per category
 *  @param {number[]} [expected] defaults to uniform over the categories */
export function chiSquare(observed, expected = null) {
  const total = observed.reduce((s, o) => s + o, 0);
  const exp = expected ?? observed.map(() => total / observed.length);
  const stat = observed.reduce((s, o, i) => s + (o - exp[i]) ** 2 / exp[i], 0);
  const df = observed.length - 1;
  return { stat, df, p: gammaQ(df / 2, stat / 2) };
}

/** Two-sided p-value of a standard-normal statistic: P(|Z| ≥ |z|). */
export const zPValue = (z) => gammaQ(0.5, (z * z) / 2);

/** Monobit test: k ones among n bits. Under fair, independent bits
 *  k ~ Binomial(n, ½), so z = (k − n/2) / √(n/4) is approximately N(0, 1). */
export function monobit(ones, n) {
  const z = (ones - n / 2) / Math.sqrt(n / 4);
  return { proportion: ones / n, z, p: zPValue(z) };
}

/** Bonferroni: running m tests at level α, compare each p with α/m — or,
 *  equivalently, report min(1, m·p). Keeps the chance of ANY false alarm ≤ α. */
export const bonferroni = (p, m) => Math.min(1, p * m);

/** The two-sided normal quantile for a Bonferroni-corrected family:
 *  the |z| a single test must exceed so that m tests together stay at level α.
 *  Found by bisection on zPValue (monotone). */
export function criticalZ(alpha = 0.05, m = 1) {
  let lo = 0, hi = 10;
  for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (zPValue(mid) > alpha / m) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

/* ---------- interval estimates ---------- */

/** Wilson score interval for a proportion k/n (default 95 %, z = 1.96).
 *  Unlike the textbook p̂ ± z√(p̂(1−p̂)/n) it never leaves [0, 1] and does not
 *  collapse to [0, 0] when k = 0 — essential for rare events such as an EIP-55
 *  typo slipping through:
 *    centre = (p̂ + z²/2n) / (1 + z²/n),  half = z·√(p̂(1−p̂)/n + z²/4n²) / (1 + z²/n). */
export function wilson(k, n, z = 1.96) {
  if (n === 0) return [0, 1];
  const p = k / n, z2 = z * z;
  const centre = (p + z2 / (2 * n)) / (1 + z2 / n);
  const half = (z * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n))) / (1 + z2 / n);
  return [Math.max(0, centre - half), Math.min(1, centre + half)];
}

/** Rule of three: after 0 events in n trials, p ≲ 3/n at 95 % (since (1 − 3/n)ⁿ ≈ e⁻³ ≈ 0.05). */
export const ruleOfThree = (n) => 3 / n;

/** Mean, sample standard deviation, and a normal 95 % interval for the mean. */
export function meanCI(values) {
  const n = values.length;
  const mean = values.reduce((s, v) => s + v, 0) / n;
  const sd = Math.sqrt(values.reduce((s, v) => s + (v - mean) ** 2, 0) / Math.max(1, n - 1));
  const half = 1.96 * sd / Math.sqrt(n);
  return { mean, sd, lo: mean - half, hi: mean + half };
}

/** Median of a list of numbers. */
export function median(values) {
  const v = [...values].sort((a, b) => a - b), m = v.length >> 1;
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

/* ---------- reference distributions ---------- */

/** Binomial(n, p) probability of exactly k successes, in log space so that
 *  n = 512 does not overflow: C(n, k) pᵏ (1 − p)ⁿ⁻ᵏ. */
export function binomialPmf(n, k, p) {
  if (k < 0 || k > n) return 0;
  const lnC = lnGamma(n + 1) - lnGamma(k + 1) - lnGamma(n - k + 1);
  return Math.exp(lnC + k * Math.log(p) + (n - k) * Math.log(1 - p));
}

/**
 * Poisson probability P(N(t) = k) = e^(−μ) μ^k / k!, with μ = λt.
 * Category: probability mass function. Computed in logs (k ln μ − μ − ln k!) so that large k or μ
 * neither overflow nor underflow before the end. hw10: the law of the count N(t) ~ Poisson(λt) of a
 * Poisson process; hw11: the limit of the binomial and multinomial with np = λ fixed.
 */
export function poissonPmf(k, mu) {
  if (k < 0) return 0;
  if (mu === 0) return k === 0 ? 1 : 0;
  return Math.exp(k * Math.log(mu) - mu - lnGamma(k + 1));
}

/** Geometric waiting time: the number of tries T until the first success when
 *  each try succeeds with probability p. P(T = t) = (1 − p)^(t−1) p,
 *  E[T] = 1/p, median ≈ ln 2 / p (exactly ⌈ln ½ / ln(1 − p)⌉). Brute force,
 *  vanity addresses and address poisoning all follow it. */
export const geometricPmf = (t, p) => (1 - p) ** (t - 1) * p;
export const geometricCdf = (t, p) => 1 - (1 - p) ** t;
export const geometricMedian = (p) => Math.ceil(Math.log(0.5) / Math.log(1 - p));

/** Dickman's ρ(u): the probability that a random integer near x has no prime
 *  factor above x^(1/u) (is "x^(1/u)-smooth"). Defined by ρ = 1 on [0, 1] and
 *  u·ρ'(u) = −ρ(u − 1), i.e. ρ(u) = (1/u) ∫_{u−1}^{u} ρ(t) dt. Solved here on a
 *  grid of step h with the trapezoidal rule; ρ(2) = 1 − ln 2 ≈ 0.307 is a check.
 *  Index calculus attacks on factoring and finite-field logs live on this curve. */
export function dickmanRho(u, h = 1e-3) {
  if (u <= 1) return 1;
  const steps = Math.ceil(u / h), per = Math.round(1 / h);
  const rho = new Float64Array(steps + 1);
  for (let i = 0; i <= Math.min(per, steps); i++) rho[i] = 1;
  for (let i = per + 1; i <= steps; i++) {
    // ρ'(t) = −ρ(t − 1)/t, integrated from the previous point (trapezoid)
    const t0 = (i - 1) * h, t1 = i * h;
    rho[i] = rho[i - 1] - (h / 2) * (rho[i - 1 - per] / t0 + rho[i - per] / t1);
  }
  return rho[steps];
}

/* ---------- entropy ---------- */

/** Shannon entropy H = −Σ pᵢ log₂ pᵢ (bits): the average surprise. */
export const shannonEntropy = (probs) => -probs.reduce((s, p) => s + (p > 0 ? p * Math.log2(p) : 0), 0);

/** Min-entropy H∞ = −log₂ max pᵢ: the attacker's view — how hard the single
 *  best guess is. Security is set by this, not by Shannon entropy. */
export const minEntropy = (probs) => -Math.log2(Math.max(...probs));

/* ---------- sample moments (moved here from hw04/js/core/estimate.js, Nov 2026) ---------- */

/** Sample moments of m values, with standard errors.
 *  Category: estimator.
 *    mean x̄, unbiased variance s² = Σ(x − x̄)²/(m − 1),
 *    skewness g₁ = m₃/m₂^{3/2}, excess kurtosis g₂ = m₄/m₂² − 3 (mₖ central moments),
 *    SE(x̄) = s/√m, SE(s²) ≈ s²·√(2/(m − 1) + g₂/m)  (HMWK4 [[Monte Carlo estimation]] lemma 3).
 *  The relative error of a variance is ≈ √(2/m): 1.4 % at m = 10⁴ (note 03 §2). */
export function moments(values) {
  const m = values.length;
  let sum = 0;
  for (let i = 0; i < m; i++) sum += values[i];
  const mean = sum / m;
  let m2 = 0, m3 = 0, m4 = 0;
  for (let i = 0; i < m; i++) {
    const d = values[i] - mean, d2 = d * d;
    m2 += d2; m3 += d2 * d; m4 += d2 * d2;
  }
  const variance = m > 1 ? m2 / (m - 1) : 0;
  m2 /= m; m3 /= m; m4 /= m;
  const skewness = m2 > 0 ? m3 / m2 ** 1.5 : 0;
  const exKurtosis = m2 > 0 ? m4 / (m2 * m2) - 3 : 0;
  return {
    m, mean, variance, sd: Math.sqrt(variance), skewness, exKurtosis,
    seMean: Math.sqrt(variance / m),
    seVar: variance * Math.sqrt(Math.max(0, 2 / Math.max(1, m - 1) + exKurtosis / m)),
  };
}

/** Standard error of any statistic by batch means: split the m values into
 *  `groups` independent groups (the attackers are i.i.d., so consecutive blocks
 *  will do), compute the statistic on each, and take sd/√groups.
 *  Category: estimator. Why: the textbook SEs of skewness (√(6/m)) and kurtosis
 *  (√(24/m)) hold only for normal data. For Bernoulli(0.01) at n = 10 the
 *  kurtosis is ≈ 10 and its real SE several times √(24/m). Batch means need
 *  no such assumption. Returns NaN when the groups would be too small (< 20). */
export function batchSE(values, stat, groups = 20) {
  const size = Math.floor(values.length / groups);
  if (size < 20) return NaN;
  const est = [];
  for (let g = 0; g < groups; g++) est.push(stat(values.subarray(g * size, (g + 1) * size)));
  const mean = est.reduce((s, v) => s + v, 0) / groups;
  const sd = Math.sqrt(est.reduce((s, v) => s + (v - mean) ** 2, 0) / (groups - 1));
  return sd / Math.sqrt(groups);
}

/* ---------- quantiles, correlation, measured vs theory (moved here from hw05/js/pages/widgets.js, Nov 2026) ---------- */

/** The q-quantile of a list of values: the value at rank round(q·(m − 1)) of a
 *  sorted copy (nearest rank, no interpolation).
 *  Category: order statistic. Why nearest rank: with m in the thousands the
 *  interpolation changes nothing visible, and every value returned is one that
 *  was actually observed (an alarm threshold, a tail of a histogram). */
export function quantile(values, q) {
  const v = Float64Array.from(values).sort();
  return v[Math.min(v.length - 1, Math.max(0, Math.round(q * (v.length - 1))))];
}

/** Pearson correlation of two equal-length lists:
 *    r = Σ(aᵢ − ā)(bᵢ − b̄) / √(Σ(aᵢ − ā)² · Σ(bᵢ − b̄)²),  in [−1, 1].
 *  Category: estimator (of the correlation coefficient). Two passes: the means
 *  first, then the centred products, which avoids the cancellation of the
 *  one-pass Σab − m·ā·b̄ form (the same reason as Welford, HW5 note 01). */
export function correlation(a, b) {
  const n = a.length;
  let ma = 0, mb = 0;
  for (let i = 0; i < n; i++) { ma += a[i]; mb += b[i]; }
  ma /= n; mb /= n;
  let sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < n; i++) { const x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return sab / Math.sqrt(saa * sbb);
}

/** A measured value against its theoretical value, in units of its standard error.
 *  Category: test statistic. z = (measured − theory)/SE; "consistent" when
 *  |z| ≤ 3, i.e. the gap is within three standard errors (a two-sided
 *  normal test at about 0.3 %). Every "measured vs theory" table row uses it,
 *  so "close to the truth" is always a number (HW5 note 02 §3). */
export function compare(measured, theory, se) {
  const diff = measured - theory, z = se > 0 ? diff / se : NaN;
  return { measured, theory, diff, se, z, ok: Math.abs(z) <= 3 };
}

/* ---------- empirical against theoretical (from hw10, shared since hw11) ---------- */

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
