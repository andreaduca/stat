/* datasets.js — the data sets of Exercise 2: hw09's five points (to compare the parabola with
   the line found there by hand), Anscombe's set II (a parabola in disguise, from assets), a
   symmetric parabola (r = 0, yet a parabola fits exactly), and a generated noisy curve whose
   curvature can be turned up from 0 (a line) to strongly curved. Pure, no DOM. */

import { SeededRng } from '../../../assets/js/core/rng.js';
import { normal } from '../../../assets/js/core/samplers.js';
import { ANSCOMBE } from '../../../assets/js/core/anscombe.js';

/** hw09's worked example: ŷ = 2.2 + 0.6 x by hand, r = 0.775, R² = 0.6. */
export const FIVE = { x: [1, 2, 3, 4, 5], y: [2, 4, 5, 4, 5] };

/** Anscombe's set II: r = 0.816 and the same line as the other three sets, yet the points lie on
 *  a smooth curve (y = −5.996 + 2.781 x − 0.127 x², R² = 1.000 to three decimals). */
export const ANSCOMBE_II = { x: ANSCOMBE[1].x, y: ANSCOMBE[1].y };

/** y = x² at x = −3, −2.5, …, 3: r = 0 by symmetry (the rising and falling halves cancel), so the
 *  line explains nothing, R² = 0, while the parabola explains everything, R² = 1. */
export function symmetric() {
  const x = [], y = [];
  for (let k = -6; k <= 6; k++) { x.push(k / 2); y.push((k / 2) ** 2); }
  return { x, y };
}

/**
 * n points y = 1 + 0.5 x + κ (x − 5)² + σ Z on x evenly spaced in [0, 10], Z standard normal.
 * Category: simulation. The curvature κ is centred at x = 5, the middle of the range, so the curved
 * part is (nearly) uncorrelated with x: as κ grows, the line explains less and less (r² falls) while
 * the parabola keeps everything but the noise. At κ = 0 the truth is a line, the fitted ĉ is only
 * noise, and R²_parabola ≈ r².
 * @returns {{x: number[], y: number[]}}
 */
export function noisyCurve({ n, curvature, noise, seed }) {
  const rng = new SeededRng(seed), x = [], y = [];
  for (let i = 0; i < n; i++) {
    const xi = (10 * i) / (n - 1);
    x.push(xi);
    y.push(1 + 0.5 * xi + curvature * (xi - 5) ** 2 + noise * normal(rng));
  }
  return { x, y };
}

/** The presets of the dock, in order: id → label and the data (generated ones take the inputs). */
export const PRESETS = [
  { id: 'five', label: 'five points (hw09)', data: () => FIVE },
  { id: 'anscombe2', label: 'Anscombe II', data: () => ANSCOMBE_II },
  { id: 'symmetric', label: 'y = x², symmetric', data: () => symmetric() },
  { id: 'curve', label: 'generated curve', data: (g) => noisyCurve(g) },
];
