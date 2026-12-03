/* experiments.js — the repeated simulations of hw08, run in the worker (js/workers/sim.js):
   the paths of E1, the snapshot and the future of E2, the moments of C3, the histograms of the CLT,
   the spreads of E4. Pure, no DOM: runs under Node too, so each one can be checked against the
   reference values of draft §8 in a scratch script. Each takes plain arguments plus onProgress and
   returns plain data (typed arrays are handed to the page without copying). */

import { SeededRng } from '../../../assets/js/core/rng.js';
import { normal } from '../../../assets/js/core/samplers.js';
import { bernoulliPaths, countUpTo, cltSample, latticeHistogram, normalisedPath, logGrid } from './convergence.js';
import { ar1Source, cauchy, halfIqr } from './rootn.js';
import { bernoulliStream } from './bayes.js';

/** One id per experiment, so each draws an independent stream from the same seed. */
/* the numbers are kept from the longer version of hw08, so every remaining simulation draws the same values as before */
export const ID = { paths: 1, clt: 3, path: 4, spread: 6, updating: 8, walk: 9, game: 10, bundle: 11, flip: 14 };

/** An independent generator for one experiment: (seed ⊕ (id·1000 + sub + 1)·φ) through the splitmix32
 *  seeding of SeededRng, so nearby ids and subs give unrelated streams. */
export const stream = (seed, id, sub = 0) => new SeededRng((seed ^ Math.imul(id * 1000 + sub + 1, 0x9e3779b9)) >>> 0);

/**
 * E1: R paths of Bernoulli(1/n) and of Bernoulli(1/n²) up to N, and the mean running count of ones at a
 * grid of n. Category: simulation. Expected: the counts follow H_n (diverges) and π²/6 (converges).
 * @returns {{N, R, grid, sets: {pow, paths: Int32Array[], meanCount: Float64Array}[]}}
 */
export function pathStudy({ N = 100000, R = 30, seed, onProgress = () => {} }) {
  const grid = logGrid(N, 120);
  const sets = [1, 2].map((pow, i) => {
    const paths = bernoulliPaths({ pow, N, R, rng: stream(seed, ID.paths, pow) });
    onProgress((i + 1) / 2);
    const meanCount = new Float64Array(grid.length);
    for (const p of paths) countUpTo(p, grid).forEach((c, j) => { meanCount[j] += c / R; });
    return { pow, paths, meanCount };
  });
  return { N, R, grid, sets };
}

/** The CLT panel: histogram bars of Z_n for each n. Category: simulation. */
export function cltStudy({ ns = [10, 100, 1000], R = 20000, seed, onProgress = () => {} }) {
  return ns.map((n, i) => {
    const values = cltSample({ n, R, rng: stream(seed, ID.clt, i) });
    onProgress((i + 1) / ns.length);
    return { n, bars: latticeHistogram(values, n) };
  });
}

/** One path of Z_n = √n(X̄_n − ½)/½ at a log grid of n up to N. Category: simulation. */
export const singlePath = ({ N = 100000, seed, sub = 0 }) => normalisedPath({ N, grid: logGrid(N, 600), rng: stream(seed, ID.path, sub) });

/**
 * E4: the spread of the mean of n observations, over R repetitions, for four sources at each n of `ns`.
 * Category: simulation. SD for i.i.d. N(0, 1) and AR(1) (theory 1/√n and √ar1VarMean); half the interquartile
 * range for Cauchy (theory 1 for every n), because Cauchy means have no standard deviation.
 * @returns {{ns, rhos, iid: number[], ar1: number[][], cauchy: number[]}}
 */
export function spreadStudy({ ns = [10, 30, 100, 300, 1000], R = 1500, rhos = [0.5, 0.9], seed, onProgress = () => {} }) {
  const N = Math.max(...ns);
  const sums = { iid: ns.map(() => new Float64Array(R)), ar1: rhos.map(() => ns.map(() => new Float64Array(R))), cauchy: ns.map(() => new Float64Array(R)) };
  for (let r = 0; r < R; r++) {
    const g = stream(seed, ID.spread, r);
    const next = [() => normal(g), ...rhos.map((rho) => ar1Source(g, rho)), () => cauchy(g)];
    const out = [sums.iid, ...sums.ar1, sums.cauchy];
    next.forEach((draw, which) => {
      let s = 0, j = 0;
      for (let n = 1; n <= N; n++) { s += draw(); if (n === ns[j]) { out[which][j][r] = s / n; j++; } }
    });
    if ((r & 15) === 0) onProgress(r / R);
  }
  // every source has mean 0, so the SD uses the known centre
  const sd = (v) => Math.sqrt(v.reduce((a, x) => a + x * x, 0) / v.length);
  return { ns, R, rhos, iid: sums.iid.map(sd), ar1: sums.ar1.map((a) => a.map(sd)), cauchy: sums.cauchy.map(halfIqr) };
}

/** The E6 data: n Bernoulli(p0) observations (used by the page directly; cheap, no worker). */
export const updatingStream = ({ p0 = 0.35, n = 2000, seed }) => bernoulliStream({ p0, n, rng: stream(seed, ID.updating) });

/** R paths of a ±1 random walk of N steps, sampled on a grid: the distance grows like √n, not n (Brownian motion, the
 *  photon's walk). Category: simulation. @returns {number[][][]} paths of [n, position] */
export function walkPaths({ R = 30, N = 1000, seed, points = 200 }) {
  const g = stream(seed, ID.walk), every = Math.max(1, Math.round(N / points));
  return Array.from({ length: R }, () => {
    const path = [[0, 0]];
    let x = 0;
    for (let n = 1; n <= N; n++) { x += (g.u32() >>> 31) * 2 - 1; if (n % every === 0) path.push([n, x]); }
    return path;
  });
}

/** R players of the 1.5×/0.6× game for `rounds` rounds: their wealth paths, and the share below 1 at the end.
 *  Category: simulation (exact values: bayes.game). */
export function gamePaths({ R = 2000, rounds = 100, shown = 40, seed }) {
  const g = stream(seed, ID.game), paths = [], final = new Float64Array(R);
  for (let r = 0; r < R; r++) {
    let w = 1;
    const path = r < shown ? [[0, 1]] : null;
    for (let n = 1; n <= rounds; n++) { w *= g.u32() >>> 31 ? 1.5 : 0.6; path?.push([n, w]); }
    if (path) paths.push(path);
    final[r] = w;
  }
  return { paths, below1: final.filter((w) => w < 1).length / R, average: final.reduce((a, b) => a + b, 0) / R, best: Math.max(...final) };
}
