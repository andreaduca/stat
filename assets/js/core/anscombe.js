/* anscombe.js — Anscombe's quartet, the four published data sets with one summary and four shapes.
   Used by hw09 (what r cannot see) and hw10 (set II is a parabola: R² of a line vs a parabola).
   Moved here from hw09/js/core/datasets.js in Dec 2026. Pure data, no DOM. */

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
