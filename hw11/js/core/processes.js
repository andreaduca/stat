/* processes.js — the mathematics of Exercise 1: the random walk of hw04, rescaled into Brownian motion,
   and the two modifications the exercise asks for, Geometric Brownian Motion (GBM) and the mean-reverting
   Ornstein–Uhlenbeck process (OU), all driven by the SAME random numbers, so that any difference between
   their paths comes from the rule of the process and not from luck. Exact laws (mean, variance, the law
   at time t, the memory of a shock) to compare the simulation with. Pure, no DOM: runs under Node too.

   Notation used everywhere (and on the pages):
     W(t)            standard Brownian motion: W(0) = 0, independent increments, W(t) − W(s) ~ N(0, t − s)
     Δ = dt          the time step of the simulation (0.01 time units: 100 steps per unit)
     Z₁, Z₂, …       independent standard normals (or ±1 coin flips, the walk of hw04), one per step
     B(t)            Brownian motion started at x₀ with volatility σ:   dB = σ dW
     S(t)            GBM:   dS = μ S dt + σ S dW        (the step is proportional to the level)
     X(t)            OU:    dX = θ (m − X) dt + σ dW    (a pull of strength θ towards the level m)

   The three "Euler" loops differ by one line (the intuition, shown on the pages):
     B += σ·√Δ·Z          S += μ·S·Δ + σ·S·√Δ·Z          X += θ·(m − X)·Δ + σ·√Δ·Z
   The simulation uses the EXACT transitions instead (same law at every grid time, no discretisation
   error), proved from Itô's formula (GBM) and from solving the linear equation (OU):
     S(t + Δ) = S(t) · exp((μ − σ²/2) Δ + σ √Δ Z)
     X(t + Δ) = m + (X(t) − m) e^(−θΔ) + σ √((1 − e^(−2θΔ)) / 2θ) · Z
   As Δ → 0 the Euler loops converge to the same processes (Euler–Maruyama, strong order ½). */

import { SeededRng } from '../../../assets/js/core/rng.js';
import { normal } from '../../../assets/js/core/samplers.js';
import { normCdf, normPdf } from '../../../assets/js/core/numeric.js';

/** The time step: 100 steps per unit of time, whatever T is (T = 5 gives 500 steps). */
export const DT = 0.01;

/* ---------- 1 · the walk of hw04 becomes Brownian motion ---------- */

/**
 * One ±1 random walk of n steps (hw04's walk), rescaled to the time interval [0, 1]: step k happens at time
 * k/n and has size ±1/√n. Category: simulation.
 * Why √n (Donsker's invariance principle, a functional CLT): after k steps the walk has variance k; dividing by
 * √n makes the value at time t = k/n have variance t, whatever n is. As n grows, the rescaled walk converges in
 * law, as a whole path, to the standard Brownian motion W(t): this is how BM is the "limit of the previous
 * simulation". hw08 drew the √n envelope of the unscaled walk.
 * @returns {number[][]} points [t, W(t)], n + 1 of them
 */
export function walkToBrownian({ seed, n }) {
  const g = new SeededRng((seed + 7919 * n) >>> 0), step = 1 / Math.sqrt(n), out = [[0, 0]];
  let w = 0;
  for (let k = 1; k <= n; k++) { w += (g.u32() >>> 31 ? 1 : -1) * step; out.push([k / n, w]); }
  return out;
}

/* ---------- 2 · the three processes on the same noise ---------- */

/**
 * Simulate `paths` independent paths of B, S and X on [0, T] with step DT, all three driven by the same Z
 * (path by path, step by step), so that the k-th path of each process sees exactly the same shocks.
 * Category: simulation (exact transitions, see the header). Paths are drawn one after the other, so the
 * first paths do not change when more are asked for.
 *
 * What is kept (2 000 × 500 × 3 values would be 24 MB; the pages need far less):
 *   - the first `show` paths of each process in full (for the drawings);
 *   - at each grid time, the sum and the sum of squares over all paths → mean and standard deviation;
 *   - the values at T of every path (the law at T: histograms, Kolmogorov distance, tail shares);
 *   - the memory: across paths, the regression slope of the value at t₀ + τ on the value at t₀,
 *     for B, ln S and X (see `memorySlope` for its meaning and its exact value).
 *
 * @param {object} o
 * @param {number} o.seed
 * @param {number} o.T          the time horizon
 * @param {number} o.paths      how many paths
 * @param {number} o.x0         the common start B(0) = S(0) = X(0) (> 0, GBM needs a positive level)
 * @param {number} o.sigma      the common volatility σ (the size of the noise in all three)
 * @param {number} o.mu         GBM's drift μ (growth rate of the mean)
 * @param {number} o.theta      OU's pull θ (> 0; the half-life of a deviation is ln 2/θ)
 * @param {number} o.m          OU's long-run level m
 * @param {'normal'|'coin'} [o.noise]  Gaussian Z, or ±1 coin flips (the walk of hw04)
 * @param {number} [o.show]     how many paths are kept in full
 * @param {number} [o.t0]       the reference time of the memory measurement
 */
export function simulate({ seed, T, paths, x0, sigma, mu, theta, m, noise = 'normal', show = 20, t0 = 1 }) {
  const steps = Math.round(T / DT), N = steps + 1, sq = Math.sqrt(DT);
  const t = Float64Array.from({ length: N }, (_, k) => k * DT);
  const g = new SeededRng(seed >>> 0);
  const draw = noise === 'coin' ? () => (g.u32() >>> 31 ? 1 : -1) : () => normal(g);

  // exact one-step coefficients
  const gDrift = (mu - sigma * sigma / 2) * DT, gVol = sigma * sq;           // ln S: drift and volatility per step
  const oDecay = Math.exp(-theta * DT);                                       // the share of a deviation kept after one step
  const oVol = sigma * Math.sqrt(-Math.expm1(-2 * theta * DT) / (2 * theta)); // the exact OU noise per step (≈ σ√Δ)

  const acc = () => ({ s: new Float64Array(N), ss: new Float64Array(N), c: new Float64Array(N) });
  const A = { bm: acc(), gbm: acc(), ou: acc(), lng: acc() };   // lng: ln S, for the memory of GBM
  const i0 = Math.min(steps, Math.max(0, Math.round(t0 / DT)));
  const ref = { bm: 0, lng: 0, ou: 0 };                          // the value at t₀ of the current path
  const shown = { bm: [], gbm: [], ou: [] };
  const final = { bm: new Float64Array(paths), gbm: new Float64Array(paths), ou: new Float64Array(paths) };

  for (let p = 0; p < paths; p++) {
    const keep = p < show;
    const pb = keep ? new Float64Array(N) : null, ps = keep ? new Float64Array(N) : null, po = keep ? new Float64Array(N) : null;
    let b = x0, ls = Math.log(x0), x = x0;
    for (let k = 0; k < N; k++) {
      if (k > 0) {
        const z = draw();          // ONE shock, used by all three processes
        b += sigma * sq * z;
        ls += gDrift + gVol * z;
        x = m + (x - m) * oDecay + oVol * z;
      }
      const s = Math.exp(ls);
      if (keep) { pb[k] = b; ps[k] = s; po[k] = x; }
      A.bm.s[k] += b; A.bm.ss[k] += b * b;
      A.gbm.s[k] += s; A.gbm.ss[k] += s * s;
      A.ou.s[k] += x; A.ou.ss[k] += x * x;
      A.lng.s[k] += ls; A.lng.ss[k] += ls * ls;
      if (k === i0) { ref.bm = b; ref.lng = ls; ref.ou = x; }
      if (k >= i0) { A.bm.c[k] += ref.bm * b; A.lng.c[k] += ref.lng * ls; A.ou.c[k] += ref.ou * x; }
    }
    if (keep) { shown.bm.push(pb); shown.gbm.push(ps); shown.ou.push(po); }
    final.bm[p] = b; final.gbm[p] = Math.exp(ls); final.ou[p] = x;
  }

  const summary = (a) => {
    const mean = new Float64Array(N), sd = new Float64Array(N);
    for (let k = 0; k < N; k++) {
      mean[k] = a.s[k] / paths;
      sd[k] = Math.sqrt(Math.max(0, (a.ss[k] - paths * mean[k] * mean[k]) / (paths - 1)));
    }
    return { mean, sd };
  };
  // regression slope of the value at time k on the value at t₀, across paths: cov(V₀, V_k) / var(V₀)
  const slope = (a) => {
    const out = [], m0 = a.s[i0] / paths, v0 = a.ss[i0] / paths - m0 * m0;
    for (let k = i0; k < N; k++) out.push([t[k] - t[i0], (a.c[k] / paths - m0 * (a.s[k] / paths)) / v0]);
    return out;
  };

  return {
    t, steps, i0, shown, final,
    bm: summary(A.bm), gbm: summary(A.gbm), ou: summary(A.ou), lng: summary(A.lng),
    memory: { bm: slope(A.bm), gbm: slope(A.lng), ou: slope(A.ou) },
  };
}

/* ---------- 3 · the exact laws ---------- */

/**
 * Brownian motion from x₀: B(t) ~ N(x₀, σ²t). Category: exact moments.
 * The variance grows linearly: the spread grows like √t, the √n of the walk.
 */
export const bmMoments = ({ x0, sigma }, t) => ({ mean: x0, variance: sigma * sigma * t });

/**
 * GBM: ln S(t) ~ N(ln x₀ + (μ − σ²/2) t, σ² t), so S(t) is lognormal. Category: exact moments.
 *   E S(t)      = x₀ e^(μt)                         (the mean grows at rate μ)
 *   median S(t) = x₀ e^((μ − σ²/2) t)               (the typical path grows at the slower rate μ − σ²/2)
 *   Var S(t)    = x₀² e^(2μt) (e^(σ²t) − 1)         (grows without bound, exponentially)
 *   P(S(t) < E S(t)) = Φ(σ√t / 2)                   (above ½ and → 1: most paths end below the mean)
 * Why mean and median differ: E e^Y = e^(EY + Var Y/2) for a normal Y (the lognormal mean), and the
 * −σ²/2 in the exponent of S is exactly what makes the mean grow at μ; the median e^(EY) does not get
 * the + Var/2 back. This −σ²/2 is Itô's correction: noise that multiplies costs growth.
 */
export function gbmMoments({ x0, sigma, mu }, t) {
  const v = sigma * sigma * t;
  return {
    mean: x0 * Math.exp(mu * t),
    median: x0 * Math.exp((mu - sigma * sigma / 2) * t),
    variance: x0 * x0 * Math.exp(2 * mu * t) * Math.expm1(v),
    logMean: Math.log(x0) + (mu - sigma * sigma / 2) * t,
    logSd: Math.sqrt(v),
    belowMean: normCdf(Math.sqrt(v) / 2),
  };
}

/**
 * OU from x₀: X(t) ~ N(m + (x₀ − m) e^(−θt),  σ² (1 − e^(−2θt)) / 2θ). Category: exact moments.
 * Proof sketch: d(e^(θt)(X − m)) = e^(θt) σ dW, so X(t) − m = (x₀ − m) e^(−θt) + σ ∫₀ᵗ e^(−θ(t−s)) dW(s);
 * the integral is normal with variance σ² ∫₀ᵗ e^(−2θ(t−s)) ds = σ²(1 − e^(−2θt))/2θ (Itô isometry).
 * As t → ∞: mean → m, variance → σ²/2θ (the stationary law N(m, σ²/2θ)); the distance to m halves every
 * ln 2 / θ time units (the half-life).
 */
export function ouMoments({ x0, sigma, theta, m }, t) {
  return {
    mean: m + (x0 - m) * Math.exp(-theta * t),
    variance: sigma * sigma * -Math.expm1(-2 * theta * t) / (2 * theta),
    stationaryVariance: sigma * sigma / (2 * theta),
    halfLife: Math.LN2 / theta,
  };
}

/**
 * The memory of a shock: how much of a deviation at time t₀ is still there τ later, measured as the
 * regression slope of V(t₀ + τ) on V(t₀) across paths. Category: exact value of what `simulate` measures.
 *   B and ln S: V(t₀ + τ) = V(t₀) + (an independent increment) → slope 1 for every τ: a shock is never forgotten.
 *   X (OU):     X(t₀ + τ) − m = (X(t₀) − m) e^(−θτ) + (independent noise) → slope e^(−θτ): forgotten exponentially.
 * At stationarity the OU slope is also the autocorrelation corr(X(t), X(t + τ)) = e^(−θτ).
 */
export const memorySlope = (kind, { theta }, tau) => (kind === 'ou' ? Math.exp(-theta * tau) : 1);

/** Lognormal density and CDF with log-mean a and log-sd b (the law of S(t)). Category: continuous distribution. */
export const lognormalPdf = (x, a, b) => (x <= 0 ? 0 : normPdf((Math.log(x) - a) / b) / (x * b));
export const lognormalCdf = (x, a, b) => (x <= 0 ? 0 : normCdf((Math.log(x) - a) / b));

/* ---------- 4 · the inputs ---------- */

/** Why a set of process parameters cannot be used, or null. Ranges keep the pictures readable and the run short. */
export function invalidReason({ x0, sigma, mu, theta, m, T, paths }) {
  const bad = (v) => !Number.isFinite(v);
  if (bad(x0) || x0 <= 0 || x0 > 100) return `the start x₀ must be above 0 and at most 100, because GBM needs a positive level (got ${x0}).`;
  if (bad(sigma) || sigma <= 0 || sigma > 2) return `the volatility σ must be above 0 and at most 2 (got ${sigma}).`;
  if (bad(mu) || mu < -1 || mu > 1) return `the drift μ must be between −1 and 1 (got ${mu}).`;
  if (bad(theta) || theta <= 0 || theta > 20) return `the pull θ must be above 0 and at most 20 (got ${theta}).`;
  if (bad(m) || m < -100 || m > 100) return `the level m must be between −100 and 100 (got ${m}).`;
  if (bad(T) || T < 1 || T > 20) return `the horizon T must be between 1 and 20 (got ${T}).`;
  // GBM's variance grows like e^(σ²T): beyond σ²T = 9 (e⁹ ≈ 8 000) the mean is carried by paths so rare that no
  // sample of 10 000 contains them, and the pictures would be one huge path and a flat line
  if (sigma * sigma * T > 9) return `σ²T must be at most 9, because GBM's variance grows like e^(σ²T) (got σ²T = ${+(sigma * sigma * T).toFixed(2)}); lower σ or T.`;
  if (!Number.isInteger(paths) || paths < 200 || paths > 10000) return `the number of paths must be a whole number from 200 to 10 000 (got ${paths}).`;
  return null;
}
