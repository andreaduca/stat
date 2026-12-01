/* bayes.js — Bayesian updating, computed: posterior ∝ likelihood × prior for the two conjugate models
   (Beta–Binomial, Normal–Normal), the odds form of Bayes' theorem, and the examples B1–B6 of the notes
   (alarms, prior influence, zero events, shrinkage, Laplace's sunrise, Lindley) plus the multiplicative
   game (C5). Pure, no DOM, runs under Node.
   Notes: [[Conditional probability]], [[Bayesian updating - prior, likelihood, posterior]],
   [[Conjugate priors - Beta-Binomial and Normal-Normal]], [[03 Bayesian inference]]. */

import { lnGamma } from '../../../assets/js/core/stats.js';
import { betaInc, lnBetaInc, betaInv, betaPdf, normSf } from '../../../assets/js/core/numeric.js';

const lnChoose = (n, k) => lnGamma(n + 1) - lnGamma(k + 1) - lnGamma(n - k + 1);

/* ---------- Bayes by hand: finitely many hypotheses ---------- */

/**
 * Bayes' theorem over a finite list of hypotheses: posterior_i = prior_i · likelihood_i / evidence, where the
 * evidence m = Σ prior_i · likelihood_i is the total probability of the data. Category: exact update.
 * It is the whole method with nothing hidden: multiply each row, add the products, divide by the sum.
 */
export function discretePosterior(prior, likelihood) {
  const product = prior.map((v, i) => v * likelihood[i]);
  const evidence = product.reduce((a, b) => a + b, 0);
  return { product, evidence, posterior: product.map((v) => v / evidence) };
}

/**
 * The same 7 successes and 13 failures from two designs: "20 trials, count the successes" (binomial) and "go on until
 * the 7th success" (negative binomial, which happened to take 20). One-sided p-values against p0, towards few successes.
 * Category: exact probability. The likelihoods are proportional (p⁷(1−p)¹³ in both), so the posterior is the same; the
 * p-values are not, because they also count outcomes that did not happen: P(K ≤ 7 | n = 20) = 0.1316 against
 * P(N ≥ 20 | 7th success) = P(at most 6 successes in 19) = 0.0835 at p0 = ½. (The likelihood principle, debated.)
 */
export function stoppingRulePValues(k, n, p0 = 0.5) {
  const cdf = (kk, nn) => { let t = 0; for (let j = 0; j <= kk; j++) t += Math.exp(lnChoose(nn, j) + j * Math.log(p0) + (nn - j) * Math.log1p(-p0)); return t; };
  return { binomial: cdf(k, n), negativeBinomial: cdf(k - 1, n - 1) };
}

/* ---------- Beta–Binomial: a success probability ---------- */

/**
 * Update a Beta(a, b) prior on a success probability p with k successes in n trials:
 * posterior = Beta(a + k, b + n − k). Category: conjugate update.
 * Why: likelihood × prior ∝ pᵏ(1−p)ⁿ⁻ᵏ · p^{a−1}(1−p)^{b−1} = p^{a+k−1}(1−p)^{b+n−k−1}, the Beta kernel:
 * updating is adding the counts. The prior works like a + b earlier trials, a of them successes.
 */
export const betaUpdate = (a, b, k, n) => ({ A: a + k, B: b + n - k });

/**
 * The posterior of Beta(a, b) after k successes in n trials, with its summaries.
 * Category: posterior. mean A/(A+B); mode (the MAP estimate) (A−1)/(A+B−2) when A, B > 1, else at the edge
 * (no interior maximum); SD √(m(1−m)/(A+B+1)), which shrinks like 1/√n; ci95 the equal-tailed 95 %
 * credible interval [q₀.₀₂₅, q₀.₉₇₅] (P(p in it | data) = 0.95); w the weight of the prior in the mean.
 * Example: betaPosterior(1, 1, 7, 20) → mean 0.3636, ci95 [0.1811, 0.5697], sd 0.10030.
 */
export function betaPosterior(a, b, k, n) {
  const { A, B } = betaUpdate(a, b, k, n);
  const mean = A / (A + B);
  const mode = A > 1 && B > 1 ? (A - 1) / (A + B - 2) : A < B ? 0 : A > B ? 1 : NaN;
  return {
    A, B, mean, mode, sd: Math.sqrt((mean * (1 - mean)) / (A + B + 1)),
    ci95: [betaInv(0.025, A, B), betaInv(0.975, A, B)], w: priorWeight(a, b, n),
  };
}

/** The weight of the prior in the posterior mean: w = (a + b)/(a + b + n), because
 *  (a + k)/(a + b + n) = w·a/(a + b) + (1 − w)·k/n. Category: exact (Corollary 1 of the conjugate note).
 *  It fades like (a + b)/n: the prior "washes out" once n ≫ a + b. */
export const priorWeight = (a, b, n) => (a + b) / (a + b + n);

/** The likelihood of p for k successes in n trials, normalised to integrate to 1: the Beta(k+1, n−k+1)
 *  density. Category: likelihood, drawn on the same axis as the densities. The likelihood itself is NOT a
 *  density over p (∫₀¹ pᵏ(1−p)ⁿ⁻ᵏ dp = k!(n−k)!/(n+1)!, not 1); it only ranks values of p. Normalising it is
 *  a drawing convention, and it equals the posterior under a uniform prior. */
export const likelihoodCurve = (p, k, n) => betaPdf(p, k + 1, n - k + 1);

/** The prior and posterior densities at p, for the three-curve picture. Category: density. */
export const priorCurve = (p, a, b) => betaPdf(p, a, b);
export const posteriorCurve = (p, a, b, k, n) => betaPdf(p, a + k, b + n - k);

/** The Bernoulli data stream 1{U < p0}, U from the seeded generator: n observations. Category: simulation. */
export function bernoulliStream({ p0, n, rng }) {
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) out[i] = rng.float() < p0 ? 1 : 0;
  return out;
}

/**
 * A sequence of posteriors of the same prior along one data stream: mean and 95 % interval after 0, 1, …
 * observations (at the times of `grid`). Category: sequential update. Because the update only adds counts,
 * the posterior after all the data does not depend on the order, nor on updating one by one or at once.
 * @returns {{n: number, k: number, mean: number, lo: number, hi: number}[]}
 */
export function posteriorPath({ a, b, data, grid }) {
  let k = 0, i = 0;
  return grid.map((n) => {
    for (; i < n; i++) k += data[i];
    const q = betaPosterior(a, b, k, n);
    return { n, k, mean: q.mean, lo: q.ci95[0], hi: q.ci95[1] };
  });
}

/* ---------- Normal–Normal: a mean ---------- */

/**
 * Posterior of a mean μ with prior N(μ₀, τ²) and n observations of mean x̄ and known SD σ:
 * precisions add, 1/τ_n² = 1/τ² + n/σ², and the posterior mean is the precision-weighted average
 * μ_n = τ_n²(μ₀/τ² + n x̄/σ²). Category: conjugate update.
 * For large n, τ_n ≈ σ/√n and μ_n ≈ x̄: the Bayesian answer approaches the frequentist interval.
 * Example B4: N(200, 50²), σ = 40, n = 10, x̄ = 150 → mean 153.0075, SD 12.2628, weight on the data 0.9398.
 */
export function normalPosterior({ mu0, tau, sigma, n, xbar }) {
  const p0 = 1 / (tau * tau), pd = n / (sigma * sigma);
  const prec = p0 + pd;
  return { mean: (p0 * mu0 + pd * xbar) / prec, sd: 1 / Math.sqrt(prec), wData: pd / prec };
}

/** SD of the posterior of a success probability after n trials at p̂ = k/n, as a function of n (uniform prior):
 *  √(m(1−m)/(n+3)), m = (k+1)/(n+2). Compared with the frequentist SE √(p̂(1−p̂)/n) the two merge. Category: exact. */
export const betaSd = (a, b, k, n) => { const { A, B } = betaUpdate(a, b, k, n), m = A / (A + B); return Math.sqrt((m * (1 - m)) / (A + B + 1)); };
export const waldSe = (phat, n) => Math.sqrt((phat * (1 - phat)) / n);

/* ---------- odds: Bayes for two hypotheses ---------- */

/**
 * P(H1 | m independent positive signals) from the prior P(H1) and a detector with sensitivity
 * s = P(+|H1) and specificity t = P(−|H0). Category: Bayes theorem in odds form,
 *   posterior odds = prior odds × LR^m,  LR = s/(1 − t)  (likelihood ratio of one positive signal);
 * the evidence m(x) cancels in the ratio, and the log-odds add: log LR is the "weight of evidence".
 * Example: s = t = 0.99 gives LR = 99; prior 10⁻⁵, one signal → 0.000989 (0.099 %), two → 0.0893.
 * @returns {{lr, priorOdds, posteriorOdds, ppv}}  ppv = the posterior probability
 */
export function oddsUpdate({ prior, sens, spec, m = 1 }) {
  const lr = sens / (1 - spec);
  const priorOdds = prior / (1 - prior);
  const posteriorOdds = priorOdds * lr ** m;
  return { lr, priorOdds, posteriorOdds, ppv: posteriorOdds / (1 + posteriorOdds) };
}

/**
 * The likelihood ratio of a second alert that is not independent of the first: with probability c it merely repeats
 * the first (same sensor, same log line, same cause), otherwise it is a fresh look.
 * Category: likelihood ratio, conditional on a first positive. LR₂ = (c + (1−c)s)/(c + (1−c)(1−t)).
 * c = 0 gives s/(1−t) = 99 (s = t = 0.99); c = 0.1 already gives 9.1; c = 1 gives 1 (a copy tells nothing new).
 * Multiplying likelihood ratios needs conditional independence GIVEN the truth, in both classes.
 */
export const repeatLR = (c, sens, spec) => (c + (1 - c) * sens) / (c + (1 - c) * (1 - spec));

/**
 * The four joint probabilities of a two-stage tree: first H (probability prior) or not, then + or −.
 * Category: chain rule. truePos = P(H)P(+|H), and so on; they add up to 1 and P(+) = truePos + falsePos (total
 * probability); P(H|+) = truePos/P(+) (Bayes).
 */
export function tree({ prior, sens, spec }) {
  const truePos = prior * sens, falseNeg = prior * (1 - sens), falsePos = (1 - prior) * (1 - spec), trueNeg = (1 - prior) * spec;
  const positive = truePos + falsePos;
  return { truePos, falseNeg, falsePos, trueNeg, positive, posterior: truePos / positive };
}

/* ---------- B3: no events ---------- */

/** Upper 95 % bound on p after 0 events in n trials. Category: interval.
 *  Bayesian (uniform prior): posterior Beta(1, n + 1), quantile 1 − 0.05^{1/(n+1)}; exact frequentist:
 *  1 − 0.05^{1/n}; rule of three 3/n. Example n = 50: 0.05705, 0.05816, 0.06. */
export const zeroEvents = (n, level = 0.95) => ({
  bayes: 1 - (1 - level) ** (1 / (n + 1)), exact: 1 - (1 - level) ** (1 / n), ruleOfThree: 3 / n,
  mean: 1 / (n + 2),
});

/* ---------- B5: Laplace's sunrise ---------- */

/** Rule of succession: after n successes in n trials with a uniform prior, P(next is a success) = (n+1)/(n+2)
 *  (the posterior is Beta(n+1, 1), its mean). Category: predictive probability. Returned as the complement
 *  1/(n+2), because it is tiny: n = 1 826 213 (5000 years of days) → 5.4758 × 10⁻⁷. */
export const laplaceFailure = (n) => 1 / (n + 2);

/* ---------- B6: Lindley's paradox ---------- */

/**
 * k heads in n fair flips, with k chosen so that z = (2k − n)/√n ≈ the given z, and H₁: p uniform on (0,1)
 * against the point null H₀: p = ½. Category: test and Bayes factor on the same data.
 *   BF₀₁ = P(k | H₀)/P(k | H₁) = C(n, k) 2⁻ⁿ · (n + 1)   (under H₁ every k has probability 1/(n+1));
 *   P(H₀ | k) = BF/(1 + BF) with prior odds 1:1.
 * p is the exact two-sided binomial p-value 2·P(K ≥ k), by betaInc; pNormal is the normal approximation
 * 2·P(Z ≥ z) (k is rounded, so z and p are only ≈ 2.576 and ≈ 0.01, and the exact p is 0.01203 at n = 100).
 * As n grows the p-value stays near 0.01 (reject) while P(H₀ | k) → 1 (accept): 0.214, 0.741, 0.9666, 0.9966
 * at n = 10², 10⁴, 10⁶, 10⁸.
 */
export function lindley(n, z = 2.576) {
  const k = Math.round(n / 2 + (z * Math.sqrt(n)) / 2);
  const zk = (2 * k - n) / Math.sqrt(n);
  const lnBF = Math.log(n + 1) + lnChoose(n, k) - n * Math.LN2;
  const bf01 = Math.exp(lnBF);
  return { n, k, z: zk, p: Math.min(1, 2 * betaInc(0.5, k, n - k + 1)), pNormal: 2 * normSf(zk), bf01, pH0: 1 / (1 + Math.exp(-lnBF)) };
}

/* ---------- C5: the multiplicative game ---------- */

/** The 1.5×/0.6× game with W_0 = 1 and n rounds: exact mean (1.05ⁿ), median (1.5^{⌊n/2⌋} 0.6^{⌈n/2⌉}, one
 *  player in the middle of the binomial) and P(W_n < 1) (binomial: j wins, W = 1.5^j 0.6^{n−j}).
 *  Category: exact. The mean grows while the median falls: the expectation describes the ensemble, the
 *  almost-sure behaviour (W_n → 0, since E ln(factor) = ½ ln 0.9 < 0) describes one player.
 *  Example n = 100: mean 131.50, median 0.0051538, P(W < 1) = 0.8643735. */
export function game(n) {
  const below = (j) => j * Math.log(1.5) + (n - j) * Math.log(0.6) < 0;
  let pBelow = 0;
  for (let j = 0; j <= n; j++) if (below(j)) pBelow += Math.exp(lnChoose(n, j) - n * Math.LN2);
  const j = Math.floor(n / 2);
  return { n, mean: 1.05 ** n, median: 1.5 ** j * 0.6 ** (n - j), pBelow1: pBelow };
}

/* ---------- what a prior can do wrong ---------- */

/**
 * The posterior density at p when the prior is uniform on [0, c] and 0 above: Beta(k + 1, n − k + 1) cut at c and
 * renormalised. Category: posterior (Cromwell's rule). P(p > c | data) = 0 for every k and n: if the truth is above c,
 * the posterior piles up against c and grows more and more certain of a wrong value. The normaliser I_c(k+1, n−k+1)
 * underflows for large n, so it is kept in logs.
 */
export function cutPosterior(p, c, k, n) {
  if (p <= 0 || p >= c) return 0;
  const A = k + 1, B = n - k + 1, lnB = lnGamma(A) + lnGamma(B) - lnGamma(A + B);
  return Math.exp((A - 1) * Math.log(p) + (B - 1) * Math.log1p(-p) - lnB - lnBetaInc(c, A, B));
}

/** The density of φ = ln(p/(1−p)) when p is uniform on (0, 1): e^φ/(1 + e^φ)², the logistic density.
 *  Category: change of variables. A prior that is flat for p is not flat for the log-odds: "non-informative" depends
 *  on the scale one writes the parameter on. */
export const logisticPdf = (phi) => { const e = Math.exp(-Math.abs(phi)); return e / (1 + e) ** 2; };

/**
 * The exact frequentist coverage at p of the 95 % equal-tailed credible interval from a Beta(a, b) prior and n trials:
 * the probability, over k ~ Binomial(n, p), that the interval contains p. Category: exact probability.
 * p is inside iff 0.025 ≤ I_p(A, B) ≤ 0.975. With a uniform prior it stays near 0.95; with a strong, wrong prior it is
 * nearly 0: the credible interval promises 95 % of belief, not 95 % of repetitions.
 */
export function credibleCoverage(a, b, n, p) {
  let t = 0;
  for (let k = 0; k <= n; k++) {
    const u = betaInc(p, a + k, b + n - k);
    if (u >= 0.025 && u <= 0.975) t += Math.exp(lnChoose(n, k) + k * Math.log(p) + (n - k) * Math.log1p(-p));
  }
  return t;
}

/**
 * Coverage of the 95 % credible interval (uniform prior, binomial likelihood) when the model is wrong: the trials are
 * sticky, each repeating the previous one with probability rho and otherwise a fresh Bernoulli(p0), so
 * corr(X_i, X_{i+k}) = rho^k. Category: simulation of misspecification. Theory: the error of the mean is inflated by
 * √((1+rho)/(1−rho)), so the interval covers about 2Φ(1.96/√((1+rho)/(1−rho))) − 1: 48.6 % at rho = 0.8.
 */
export function stickyCoverage({ p0, rho, n, R, rng }) {
  let hit = 0;
  for (let r = 0; r < R; r++) {
    let k = 0, x = rng.float() < p0 ? 1 : 0;
    k += x;
    for (let i = 1; i < n; i++) { if (rng.float() >= rho) x = rng.float() < p0 ? 1 : 0; k += x; }
    const u = betaInc(p0, k + 1, n - k + 1);
    if (u >= 0.025 && u <= 0.975) hit++;
  }
  return hit / R;
}
