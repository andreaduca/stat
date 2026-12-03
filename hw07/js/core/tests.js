/* tests.js — the tests and measures computed from a contingency table: Pearson's χ²
   with its residuals, validity check and p-value (in logs too); the effect sizes φ²
   and Cramér's V; the G-test and the mutual information in bits; and the power of
   the χ² test, from the noncentral χ² law. Steps 6–9 of the procedure (note 01 §1).
   Pure functions of a ContingencyTable (or of plain numbers); no DOM.
   [[Pearson chi-square test of independence]], [[Effect size - phi and Cramer's V]],
   [[Mutual information and the G-test]], [[Power of the chi-square test]]. */

import { gammaQ, lnGammaQ, lnGamma } from '../../../assets/js/core/stats.js';
import { chi2Inv } from '../../../assets/js/core/numeric.js';

const LN10 = Math.LN10, LN2 = Math.LN2;

/* ---------- the χ² tail ---------- */

/**
 * The upper tail P(χ²_df ≥ x): the p-value of a χ² statistic, also as log₁₀ p.
 * Category: test. Formula: P(χ²_df ≥ x) = Q(df/2, x/2), the regularised upper incomplete
 * gamma (the χ² density integrated from x to ∞, HW6's tail integrals again). When p is
 * below the smallest double (χ² = 70 000 on 225 df has p ≈ 10^−14875), p prints as 0
 * but log₁₀ p is still exact, from ln Q computed in logs (stats.js lnGammaQ).
 * @returns {{p: number, log10p: number}}
 */
export function chi2Tail(x, df) {
  if (!(x > 0)) return { p: 1, log10p: 0 };
  const lnQ = lnGammaQ(df / 2, x / 2);
  return { p: lnQ < -700 ? Math.exp(lnQ) : gammaQ(df / 2, x / 2), log10p: lnQ / LN10 };
}

/* ---------- Pearson's χ² test of independence ---------- */

/**
 * Rule of thumb for the χ² approximation (draft §4.1; [[Pearson chi-square test of
 * independence]], practical conditions): OK if every E_ij ≥ 5; acceptable if at most 20 % are below 5 and none below 1; doubtful if more than
 * 20 % of the cells have E < 5 or any has E < 1; invalid if any has E < 0.5.
 * Category: test (validity). Below these sizes the counts are too discrete for the
 * continuous χ² law, and the p-value can be off by a factor of two or more.
 */
export function validity(E) {
  const flat = E.flat(), cells = flat.length;
  const below5 = flat.filter((e) => e < 5).length, below1 = flat.filter((e) => e < 1).length;
  const below05 = flat.filter((e) => e < 0.5).length;
  const level = below05 > 0 ? 'invalid' : (below5 / cells > 0.2 || below1 > 0) ? 'doubtful' : below5 > 0 ? 'acceptable' : 'ok';
  return { level, cells, below5, below1, below05, minE: Math.min(...flat) };
}

/**
 * Pearson's χ² test of independence (steps 5–8).
 * Category: test.
 * Formulas: E_ij = R_i C_j / N; residual r_ij = (O_ij − E_ij)/√E_ij; χ² = Σ r_ij²;
 * df = (r − 1)(c − 1), after dropping empty rows and columns; p = Q(df/2, χ²/2).
 * Why: under H₀ (X ⊥ F) each residual is roughly a standard normal and they live in a
 * space of dimension (r − 1)(c − 1) (they sum to zero along every row and column,
 * Lemma 1), so χ² is approximately χ²_df (Theorem 1, Pearson 1900, df by Fisher 1922).
 * Under dependence χ²/N → φ²_pop > 0, so χ² grows linearly with N.
 * @param {import('./table.js').ContingencyTable} table
 */
export function chiSquare(table) {
  const { table: t, droppedRows, droppedCols } = table.dropEmpty();
  const E = t.expected(), O = t.matrix();
  const residuals = O.map((row, i) => row.map((o, j) => (o - E[i][j]) / Math.sqrt(E[i][j])));
  let chi2 = 0;
  for (const row of residuals) for (const r of row) chi2 += r * r;
  const df = (t.r - 1) * (t.c - 1);
  const tail = df > 0 ? chi2Tail(chi2, df) : { p: 1, log10p: 0 };
  return { chi2, df, ...tail, N: t.N, r: t.r, c: t.c, table: t, expected: E, residuals, validity: validity(E), droppedRows, droppedCols };
}

/** Cramér's V and φ² (step 9). Category: effect size.
 *  φ² = χ²/N, V = √(χ² / (N (min(r, c) − 1))) ∈ [0, 1] (Lemma 1: χ² ≤ N(min(r, c) − 1)).
 *  V does not grow with N: it estimates the population effect w (Lemma 2), which the
 *  p-value cannot tell apart from the sample size. For a 2 × 2 table V = |φ|, the
 *  correlation of the two 0/1 indicators. */
export function effectSizes({ chi2, N, r, c }) {
  const m = Math.min(r, c) - 1;
  return { phi2: chi2 / N, cramerV: m > 0 ? Math.sqrt(chi2 / (N * m)) : 0 };
}

/* ---------- mutual information and the G-test ---------- */

/**
 * The plug-in mutual information Î and the G-test (step 9).
 * Category: information.
 * Formulas: Î = Σ p̂_ij log₂(p̂_ij / (p̂_i· p̂_·j)) = Σ (O_ij/N) log₂(O_ij/E_ij) bits (empty cells
 * contribute 0); G = 2 Σ O_ij ln(O_ij/E_ij) = 2N Î ln 2, the likelihood-ratio statistic of
 * independence (Lemma 3), on the same df as χ², and close to it when the counts are large.
 * Bias: under independence E[Î] ≈ (r − 1)(c − 1)/(2N ln 2) bits (Lemma 4, Miller–Madow), so an
 * "information" of that size is just noise; `biasBits` is shown next to Î.
 */
export function gTest(table) {
  const { table: t } = table.dropEmpty();
  const E = t.expected(), N = t.N;
  let G = 0;
  for (let i = 0; i < t.r; i++) for (let j = 0; j < t.c; j++) {
    const o = t.at(i, j);
    if (o > 0) G += 2 * o * Math.log(o / E[i][j]);
  }
  const df = (t.r - 1) * (t.c - 1);
  const mutualInfoBits = G / (2 * N * LN2);
  return { G, df, ...(df > 0 ? chi2Tail(G, df) : { p: 1, log10p: 0 }), mutualInfoBits, biasBits: df / (2 * N * LN2) };
}

/* ---------- power ---------- */

/**
 * Survival function of the noncentral χ²: P(χ²_df(λ) > x).
 * Category: test (power). χ²_df(λ) is the law of Σ (Z_k + μ_k)² with Σ μ_k² = λ; it is a Poisson
 * mixture of central laws: P(χ²_df(λ) > x) = Σ_k e^{−λ/2} (λ/2)^k / k! · Q(df/2 + k, x/2).
 * The weights are computed in logs (e^{−λ/2} underflows for λ > 1490) and the sum runs outwards
 * from the most likely k until the terms fall below 10⁻¹⁵ of the total.
 */
export function ncx2Sf(x, df, lambda) {
  if (lambda <= 0) return gammaQ(df / 2, x / 2);
  const h = lambda / 2, mode = Math.floor(h);
  const term = (k) => Math.exp(-h + k * Math.log(h) - lnGamma(k + 1)) * gammaQ(df / 2 + k, x / 2);
  let sum = term(mode);
  for (let k = mode + 1; ; k++) { const t = term(k); sum += t; if (t < 1e-15 * sum && k > mode + 5) break; }
  for (let k = mode - 1; k >= 0; k--) { const t = term(k); sum += t; if (t < 1e-15 * sum && k < mode - 5) break; }
  return Math.min(1, sum);
}

/**
 * Asymptotic power of the χ² test against a population effect w (Cohen's w, = φ_pop).
 * Category: test (power). Under the alternative χ² ≈ χ²_df(λ) with λ = N w² ([[Power of the
 * chi-square test]], Theorem), so power ≈ P(χ²_df(Nw²) > χ²_{df, 1−α}).
 * With few expected counts per cell the approximation is optimistic (the sticky generator at
 * N = 2015: 0.80 predicted, about 0.75 simulated).
 */
export function power({ df, N, w, alpha }) {
  return ncx2Sf(chi2Inv(1 - alpha, df), df, N * w * w);
}

/** The smallest effect w detectable with the given power at sample size N (λ = N w²). */
export function detectableW({ df, N, alpha, target = 0.8 }) {
  const { lambda } = sampleSize({ df, w: 1, alpha, target });
  return Math.sqrt(lambda / N);
}

/* bisection on an increasing function of t ∈ [lo, hi] for the value where it reaches target */
function solve(f, target, lo, hi) {
  while (f(hi) < target) hi *= 2;
  for (let i = 0; i < 200 && hi - lo > 1e-9 * hi; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) < target) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}
