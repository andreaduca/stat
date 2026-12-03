/* experiments.js — the Monte Carlo experiments of hw05, as pure functions:
   the stability sweep of Ex. 1; m hackers × n systems with Welford per hacker
   (the experiment of Ex. 2), and the same over a grid of n; the coverage of
   t and χ² intervals.
   Every function takes a seed and draws from its own sub-stream, so changing
   one experiment never changes another, and returns plain objects and typed
   arrays (what a Web Worker can hand back). Pure, no DOM.
   HW5 notes 02–04, 06; draft spec §4.4–4.8. */

import { SeededRng } from '../../../assets/js/core/rng.js';
import { moments } from '../../../assets/js/core/stats.js';
import { tInv, chi2Inv } from '../../../assets/js/core/numeric.js';
import { RunningStats } from './running.js';
import { PRECISION, storeAs, naiveVariance, twoPassVariance, welfordVariance, exactVariance, conditionNumber, relativeError } from './variance-algos.js';
import { makeDist } from './dists.js';

/* Experiment ids: each one gets its own sub-stream of the master seed. */
export const ID = { overview: 1, hackers: 3, sweep: 4, coverage: 5, shot: 10, stability: 12, step: 14 };   // numbers kept from the longer hw05, so every run draws the same values as before

/** An independent generator for one experiment: (seed ⊕ id·φ) through the
 *  splitmix32 seeding of SeededRng, so nearby ids give unrelated streams.
 *  Category: sampler (draft §4.9). */
export const stream = (seed, id, sub = 0) => new SeededRng((seed ^ Math.imul(id * 1000 + sub + 1, 0x9e3779b9)) >>> 0);

const tick = (onProgress, every) => {
  let next = every;
  return (i, total) => { if (onProgress && i >= next) { next += every; onProgress(i / total); } };
};

/** Quantiles of a typed array (sorted copy), for box strips. */
export function quantiles(values, qs = [0.05, 0.25, 0.5, 0.75, 0.95]) {
  const v = Float64Array.from(values).sort();
  return qs.map((q) => {
    const h = (v.length - 1) * q, lo = Math.floor(h);
    return v[lo] + (h - lo) * ((v[Math.min(v.length - 1, lo + 1)] ?? v[lo]) - v[lo]);
  });
}

/**
 * Relative error of the three variance algorithms against the exact value,
 * on data c + U(0, 1) (n values), for every offset c of the grid, in binary64
 * and binary32. Category: experiment (Ex. 1, E3(b); trap note E4).
 * The data are stored in each precision first; the exact reference is the
 * variance of THOSE stored values. Also the condition number K of each data set.
 */
export function stabilitySweep({ seed, n = 1000, exps = Array.from({ length: 25 }, (_, i) => i / 2) }) {
  const rng = stream(seed, ID.stability), u = Float64Array.from({ length: n }, () => rng.float());
  const rows = exps.map((e) => {
    const c = 10 ** e, row = { e, c };
    for (const [name, round] of Object.entries(PRECISION)) {
      const xs = storeAs(Array.from(u, (v) => c + v), round), exact = exactVariance(xs);
      row[name] = {
        exact, K: conditionNumber(xs),
        naive: relativeError(naiveVariance(xs, round), exact),
        twoPass: relativeError(twoPassVariance(xs, round), exact),
        welford: relativeError(welfordVariance(xs, round), exact),
        naiveValue: naiveVariance(xs, round),
      };
    }
    return row;
  });
  return { n, rows };
}

/**
 * The experiment: m hackers, each attacking n systems; each attempt scores
 * from the chosen distribution; Welford per hacker gives x̄ⱼ and sⱼ².
 * Category: experiment (note 03 §3, E5).
 * Keeps, for the pictures: the first `keep` × `keep` scores (heat strip) and
 * the full streams of the first `keep` hackers (n ≤ 1000) for their traces.
 */
export function hackerExperiment({ dist: spec, m, n, seed, keep = 50, sub = 0, onProgress }) {
  const dist = makeDist(spec), rng = stream(seed, ID.hackers, sub);
  const means = new Float64Array(m), vars = new Float64Array(m), plugIn = new Float64Array(m), sds = new Float64Array(m);
  const kh = Math.min(keep, m), kn = Math.min(keep, n), sn = Math.min(n, 1000);
  const heat = new Float64Array(kh * kn), streams = new Float64Array(kh * sn);
  const t = tick(onProgress, Math.max(1, Math.floor(m / 50)));
  for (let j = 0; j < m; j++) {
    const s = new RunningStats();
    for (let i = 0; i < n; i++) {
      const x = dist.sample(rng);
      s.push(x);
      if (j < kh) { if (i < kn) heat[j * kn + i] = x; if (i < sn) streams[j * sn + i] = x; }
    }
    means[j] = s.mean; vars[j] = s.variance(1); plugIn[j] = s.variance(0); sds[j] = Math.sqrt(vars[j]);
    t(j, m);
  }
  return {
    m, n, means, vars, plugIn, sds, heat, heatShape: [kh, kn], streams, streamShape: [kh, sn],
    mom: { means: moments(means), vars: moments(vars), plugIn: moments(plugIn), sds: moments(sds) },
  };
}

/**
 * The experiment repeated over a grid of n, same m, an independent stream per n.
 * Category: experiment (note 04, E7). Per n: the empirical variance of the x̄ⱼ
 * and of the sⱼ² (with their own excess kurtosis, for the SE of a variance,
 * draft §8.3), the averages of SS/n and of s, and five quantiles for box strips.
 */
export function nSweep({ dist: spec, m, grid, seed, onProgress }) {
  const total = grid.reduce((s, n) => s + n, 0);
  let done = 0;
  const rows = grid.map((n, g) => {
    const r = hackerExperiment({ dist: spec, m, n, seed, keep: 0, sub: 100 + g });
    done += n;
    onProgress?.(done / total);
    return {
      n,
      means: r.mom.means, vars: r.mom.vars, plugIn: r.mom.plugIn, sds: r.mom.sds,
      qMeans: quantiles(r.means), qVars: quantiles(r.vars),
    };
  });
  return { m, grid, rows };
}

/**
 * Coverage of the t-interval for μ and the χ² interval for σ², over R samples of size n.
 * Category: inference (note 06 §1, E8; [[Confidence intervals and coverage]]).
 *   t:  x̄ ± t_{n−1, 1−α/2}·s/√n
 *   χ²: [(n−1)s²/χ²_{n−1, 1−α/2}, (n−1)s²/χ²_{n−1, α/2}]
 * Exact for normal data; the t-interval recovers for any shape as n grows
 * (CLT), the χ² interval does not (its limit depends on κ).
 * Keeps the first `keep` intervals of each kind for the "intervals at work" view.
 */
export function coverage({ dist: spec, n, R, level = 0.95, seed, keep = 50, onProgress }) {
  const dist = makeDist(spec), rng = stream(seed, ID.coverage, n);
  const a = 1 - level, tq = tInv(1 - a / 2, n - 1);
  const qLo = chi2Inv(a / 2, n - 1), qHi = chi2Inv(1 - a / 2, n - 1);
  let tHits = 0, chiHits = 0;
  const tKept = [], chiKept = [];
  const t = tick(onProgress, Math.max(1, Math.floor(R / 50)));
  for (let r = 0; r < R; r++) {
    const s = new RunningStats();
    for (let i = 0; i < n; i++) s.push(dist.sample(rng));
    const s2 = s.variance(1), half = (tq * Math.sqrt(s2)) / Math.sqrt(n);
    const tLo = s.mean - half, tHi = s.mean + half, cLo = ((n - 1) * s2) / qHi, cHi = ((n - 1) * s2) / qLo;
    const tHit = tLo <= dist.mean && dist.mean <= tHi, cHit = cLo <= dist.variance && dist.variance <= cHi;
    tHits += tHit; chiHits += cHit;
    if (r < keep) { tKept.push([tLo, tHi, tHit]); chiKept.push([cLo, cHi, cHit]); }
    t(r, R);
  }
  return { n, R, level, tHits, chiHits, tKept, chiKept, mu: dist.mean, sigma2: dist.variance };
}

/**
 * Coverage of the t and χ² intervals for several distributions and sample
 * sizes in one job (one worker instead of one per cell).
 * Category: inference (E8). Each cell is coverage() with its own sub-stream.
 * @returns {{level, R, ns, cells: {[distKey]: {[n]: ReturnType<typeof coverage>}}}}
 */
export function coverageGrid({ dists, ns, R, level = 0.95, seed, keep = 50, onProgress }) {
  const total = dists.length * ns.reduce((s, n) => s + n, 0);
  let done = 0;
  const cells = {};
  for (const { key, spec } of dists) {
    cells[key] = {};
    for (const n of ns) {
      cells[key][n] = coverage({ dist: spec, n, R, level, seed, keep });
      done += n;
      onProgress?.(done / total);
    }
  }
  return { level, R, ns, cells };
}
