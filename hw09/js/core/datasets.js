/* datasets.js — the data sets of hw09: Anscombe's quartet (published values), a generated cloud
   with a chosen correlation, a symmetric parabola (dependent yet r = 0), and the two joint tables of
   the independence page, Galton's heights and the planets' orbits (sources checked online, Dec 2026).
   Pure, no DOM. */

import { SeededRng } from '../../../assets/js/core/rng.js';
import { normal } from '../../../assets/js/core/samplers.js';

/**
 * Anscombe's quartet: F. J. Anscombe, "Graphs in statistical analysis", The American Statistician
 * 27 (1973) 17–21, table 1. Four data sets of 11 points with the same x̄ = 9, ȳ ≈ 7.50,
 * s_x² = 11 (with n − 1), r ≈ 0.816 and least-squares line ŷ = 3.00 + 0.500 x, yet four
 * different shapes: a noisy line, a curve, a line with one outlier, one far point fixing the slope.
 * The lesson: r and the regression line summarise a cloud only when the cloud is roughly linear.
 */
const AX = [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5];
export const ANSCOMBE = [
  { id: 'I', name: 'Anscombe I', note: 'a noisy straight line', x: AX,
    y: [8.04, 6.95, 7.58, 8.81, 8.33, 9.96, 7.24, 4.26, 10.84, 4.82, 5.68] },
  { id: 'II', name: 'Anscombe II', note: 'a smooth curve, not a line', x: AX,
    y: [9.14, 8.14, 8.74, 8.77, 9.26, 8.10, 6.13, 3.10, 9.13, 7.26, 4.74] },
  { id: 'III', name: 'Anscombe III', note: 'an exact line plus one outlier', x: AX,
    y: [7.46, 6.77, 12.74, 7.11, 7.81, 8.84, 6.08, 5.39, 8.15, 6.42, 5.73] },
  { id: 'IV', name: 'Anscombe IV', note: 'one far point decides everything', x: [8, 8, 8, 8, 8, 8, 8, 19, 8, 8, 8],
    y: [6.58, 5.76, 7.71, 8.84, 8.47, 7.04, 5.25, 12.50, 5.56, 7.91, 6.89] },
];

/**
 * n pairs from a bivariate normal law with correlation ρ, means (mx, my) and SDs (sx, sy).
 * Category: simulation. Construction: Z₁, Z₂ independent N(0, 1);
 *   X = mx + sx Z₁,   Y = my + sy (ρ Z₁ + √(1 − ρ²) Z₂).
 * Then Var(ρZ₁ + √(1−ρ²)Z₂) = ρ² + 1 − ρ² = 1 and Cov(Z₁, ρZ₁ + √(1−ρ²)Z₂) = ρ, so the
 * population correlation is exactly ρ; the sample r scatters around it by about (1 − ρ²)/√n.
 * @returns {{x: number[], y: number[]}}
 */
export function bivariateNormal({ n, rho, seed, mx = 0, my = 0, sx = 1, sy = 1 }) {
  const rng = new SeededRng(seed);
  const c = Math.sqrt(1 - rho * rho);
  const x = [], y = [];
  for (let i = 0; i < n; i++) {
    const z1 = normal(rng), z2 = normal(rng);
    x.push(mx + sx * z1);
    y.push(my + sy * (rho * z1 + c * z2));
  }
  return { x, y };
}

/**
 * The symmetric parabola y = x² on x = −k, …, k (step 1/2 by default): y is a FUNCTION of x — as
 * dependent as two variables can be — yet r = 0 exactly, because Σ (xᵢ − x̄)(yᵢ − ȳ) pairs every
 * −x with +x and the products cancel. Correlation measures only the LINEAR part of a dependence.
 */
export function parabola(k = 3, step = 0.5) {
  const x = [], y = [];
  for (let v = -k; v <= k + 1e-9; v += step) { x.push(v); y.push(v * v); }
  return { x, y };
}

/**
 * The joint tables of the independence page (P(X = xᵢ, Y = yⱼ) in row i, column j).
 * INDEPENDENT: X ∈ {0, 1, 2} with 1/4, 1/2, 1/4 and Y ∈ {1, 2} with 2/3, 1/3, every cell the
 *   product of its margins; E X = 1 and E Y = 4/3 are not 0, so E[XY] = E X · E Y = 4/3 is a real
 *   factorisation, not 0 = 0. DEPENDENT: X uniform on {−1, 0, 1}, Y = X² (Y = 0 exactly when X = 0):
 *   Cov = E[X³] − E X · E[X²] = 0 − 0 = 0, yet knowing X fixes Y.
 */
export const JOINT_INDEPENDENT = {
  xs: [0, 1, 2], ys: [1, 2],
  p: [[1 / 6, 1 / 12], [1 / 3, 1 / 6], [1 / 6, 1 / 12]],
};
export const JOINT_DEPENDENT = {
  xs: [-1, 0, 1], ys: [0, 1],
  p: [[0, 1 / 3], [1 / 3, 0], [0, 1 / 3]],
};

/**
 * Galton's heights: F. Galton, "Regression towards mediocrity in hereditary stature", Journal of the
 * Anthropological Institute 15 (1886) 246–263. 928 adult children of 205 pairs of parents, as
 * distributed in R's HistData package (`Galton`, also on the Rdatasets archive, read Dec 2026):
 * x = height of the mid-parent (average of father and mother), y = height of the child, in inches,
 * grouped in classes 1 inch wide (hence the grid); the heights of daughters were multiplied by 1.08
 * before tabulation. Stored here as "mid-parent,child,count" groups (102 distinct pairs).
 * Values checked: r = 0.459, child ≈ 23.94 + 0.646 × mid-parent; the slope below 1 is Galton's
 * "regression towards mediocrity".
 */
const GALTON_GROUPS = '64,61.7,1;64,63.2,2;64,64.2,4;64,65.2,1;64,66.2,2;64,67.2,2;64,68.2,1;64,69.2,1;64.5,61.7,1' +
  ';64.5,62.2,1;64.5,63.2,4;64.5,64.2,4;64.5,65.2,1;64.5,66.2,5;64.5,67.2,5;64.5,69.2,2;65.5,61.7,1' +
  ';65.5,63.2,9;65.5,64.2,5;65.5,65.2,7;65.5,66.2,11;65.5,67.2,11;65.5,68.2,7;65.5,69.2,7;65.5,70.2,5' +
  ';65.5,71.2,2;65.5,72.2,1;66.5,62.2,3;66.5,63.2,3;66.5,64.2,5;66.5,65.2,2;66.5,66.2,17;66.5,67.2,17' +
  ';66.5,68.2,14;66.5,69.2,13;66.5,70.2,4;67.5,62.2,3;67.5,63.2,5;67.5,64.2,14;67.5,65.2,15;67.5,66.2,36' +
  ';67.5,67.2,38;67.5,68.2,28;67.5,69.2,38;67.5,70.2,19;67.5,71.2,11;67.5,72.2,4;68.5,61.7,1;68.5,63.2,7' +
  ';68.5,64.2,11;68.5,65.2,16;68.5,66.2,25;68.5,67.2,31;68.5,68.2,34;68.5,69.2,48;68.5,70.2,21' +
  ';68.5,71.2,18;68.5,72.2,4;68.5,73.2,3;69.5,63.2,1;69.5,64.2,16;69.5,65.2,4;69.5,66.2,17;69.5,67.2,27' +
  ';69.5,68.2,20;69.5,69.2,33;69.5,70.2,25;69.5,71.2,20;69.5,72.2,11;69.5,73.2,4;69.5,73.7,5;70.5,61.7,1' +
  ';70.5,63.2,1;70.5,65.2,1;70.5,66.2,1;70.5,67.2,3;70.5,68.2,12;70.5,69.2,18;70.5,70.2,14;70.5,71.2,7' +
  ';70.5,72.2,4;70.5,73.2,3;70.5,73.7,3;71.5,65.2,1;71.5,66.2,3;71.5,67.2,4;71.5,68.2,3;71.5,69.2,5' +
  ';71.5,70.2,10;71.5,71.2,4;71.5,72.2,9;71.5,73.2,2;71.5,73.7,2;72.5,68.2,1;72.5,69.2,2;72.5,70.2,1' +
  ';72.5,71.2,2;72.5,72.2,7;72.5,73.2,2;72.5,73.7,4;73,72.2,1;73,73.2,3';
export function galton() {
  const x = [], y = [];
  for (const g of GALTON_GROUPS.split(';')) {
    const [p, c, k] = g.split(',').map(Number);
    for (let i = 0; i < k; i++) { x.push(p); y.push(c); }
  }
  return { x, y };
}

/**
 * The eight planets: NASA Planetary Fact Sheet (metric), D. R. Williams, NSSDCA, NASA Goddard,
 * last updated 13 Nov 2026 (read Dec 2026): mean distance from the Sun in 10⁶ km and orbital period
 * in days. Kepler's third law says T² ∝ a³, so on logarithmic axes log T = 1.5 log a + const: a
 * straight line with r practically 1. x = log₁₀(a / Earth's a), y = log₁₀(T / Earth's T).
 */
export const PLANETS = [
  ['Mercury', 57.9, 88.0], ['Venus', 108.2, 224.7], ['Earth', 149.6, 365.2], ['Mars', 228.0, 687.0],
  ['Jupiter', 778.5, 4331], ['Saturn', 1432.0, 10747], ['Uranus', 2867.0, 30589], ['Neptune', 4515.0, 59800],
];
export function kepler() {
  return { x: PLANETS.map(([, a]) => Math.log10(a / 149.6)), y: PLANETS.map(([, , T]) => Math.log10(T / 365.2)), names: PLANETS.map(([n]) => n) };
}
