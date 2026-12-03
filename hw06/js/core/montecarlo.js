/* montecarlo.js — integration by sampling: plain Monte Carlo with its standard
   error, and quasi-Monte Carlo with the van der Corput sequence. Pure, no DOM.
   Note 06 §4; [[Monte Carlo integration and quasi-Monte Carlo]]. Monte Carlo is
   Lebesgue's idea with random coins: it samples the distribution of f's values
   (the layer cake of lebesgue.js with the MC provider is the same number). */


/**
 * Plain Monte Carlo: ∫_a^b f ≈ (b − a)·(1/N) Σ f(Uᵢ), Uᵢ uniform on [a, b].
 * Category: Monte Carlo. Unbiased; standard error (b − a)·s/√N with s the sample SD of
 * f(U): the rate 1/√N does not depend on smoothness or dimension. Welford for the variance.
 * @returns {{value: number, se: number, evals: number}}
 */
export function plainMC(fn, N, rng) {
  const L = fn.b - fn.a;
  let mean = 0, S = 0;
  for (let i = 1; i <= N; i++) {
    const y = fn.eval(fn.a + rng.float() * L), d = y - mean;
    mean += d / i; S += d * (y - mean);
  }
  return { value: L * mean, se: (L * Math.sqrt(S / (N - 1))) / Math.sqrt(N), evals: N };
}

/** The i-th van der Corput point in base 2: the binary digits of i mirrored after the point
 *  (1 → 0.1₂ = ½, 2 → 0.01₂ = ¼, 3 → 0.11₂ = ¾, …). Fills [0, 1) evenly at every N. */
export function vanDerCorput(i) {
  let x = 0, w = 0.5;
  while (i > 0) { if (i & 1) x += w; i >>= 1; w /= 2; }
  return x;
}

/**
 * Quasi-Monte Carlo: the same average on the points v₁ … v_N (starting at index 1).
 * Category: quasi-Monte Carlo. For f of bounded variation the error is ≤ V(f)·D*_N
 * (Koksma–Hlawka 📌) with discrepancy D*_N = O(log N / N): nearly 1/N instead of 1/√N.
 * No error estimate comes with it (the points are not random).
 */
export function qmc(fn, N) {
  const L = fn.b - fn.a;
  let s = 0;
  for (let i = 1; i <= N; i++) s += fn.eval(fn.a + vanDerCorput(i) * L);
  return { value: (L * s) / N, evals: N };
}

/** SD of the plain-MC summand π·sin(πU) for ∫₀^π sin: √(π²/2 − 4) = 0.9668517 (exact). */
export const sinSummandSD = Math.sqrt((Math.PI * Math.PI) / 2 - 4);
