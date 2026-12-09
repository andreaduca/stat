/* polyfit.js — the mathematics of Exercise 2: the least-squares parabola y = a + b x + c x²
   (three normal equations, solved), the least-squares line for comparison, and the coefficient
   of determination R² of each, with the facts the R² page proves: SST = SSR + SSE, R² of the
   line = r², R² of the parabola = corr(y, ŷ)² ≥ r², and R²_parabola = r² exactly when ĉ = 0.
   Pure, no DOM: runs under Node too.

   Notation: data (xᵢ, yᵢ), i = 1…n;  ŷᵢ the fitted values;  eᵢ = yᵢ − ŷᵢ the residuals;
     SST = Σ (yᵢ − ȳ)²    total variation of y around its mean
     SSE = Σ (yᵢ − ŷᵢ)²   what the fit leaves unexplained (the residual sum of squares)
     SSR = Σ (ŷᵢ − ȳ)²    what the fit explains (the regression sum of squares)
     R²  = 1 − SSE/SST    the share of the variation of y the fit accounts for. */

/* ---------- 1 · the normal equations ---------- */

/**
 * The 3 × 3 system of the least-squares parabola, as the page writes it by hand:
 *   S(a, b, c) = Σ (yᵢ − a − b xᵢ − c xᵢ²)²
 *   ∂S/∂a = 0:   a n     + b Σx    + c Σx²  = Σy
 *   ∂S/∂b = 0:   a Σx    + b Σx²   + c Σx³  = Σxy
 *   ∂S/∂c = 0:   a Σx²   + b Σx³   + c Σx⁴  = Σx²y
 * Category: linear system (the normal equations XᵀX β = Xᵀy with columns 1, x, x²).
 * Why setting the derivatives to zero gives the minimum: S is a sum of squares of expressions
 * linear in (a, b, c), so it is a convex quadratic; its Hessian 2XᵀX is a Gram matrix, positive
 * definite as soon as the columns 1, x, x² are independent, i.e. at least 3 distinct x (a
 * polynomial of degree ≤ 2 vanishing at 3 points is 0). Then the stationary point is the unique minimum.
 * @returns {{A: number[][], rhs: number[], sums: {n, x, x2, x3, x4, y, xy, x2y}}}
 */
export function normalEquations(xs, ys) {
  const s = { n: xs.length, x: 0, x2: 0, x3: 0, x4: 0, y: 0, xy: 0, x2y: 0 };
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i], y = ys[i], x2 = x * x;
    s.x += x; s.x2 += x2; s.x3 += x2 * x; s.x4 += x2 * x2;
    s.y += y; s.xy += x * y; s.x2y += x2 * y;
  }
  return {
    A: [[s.n, s.x, s.x2], [s.x, s.x2, s.x3], [s.x2, s.x3, s.x4]],
    rhs: [s.y, s.xy, s.x2y],
    sums: s,
  };
}

/**
 * Solve a 3 × 3 linear system A β = r by Gaussian elimination with partial pivoting.
 * Category: numerical linear algebra. At each column the row with the largest entry is moved up
 * before eliminating below it, so no small pivot amplifies rounding errors; then back substitution.
 * @returns {number[]} β, or NaNs if the matrix is singular
 */
export function solve3(A, r) {
  const M = A.map((row, i) => [...row, r[i]]);
  for (let col = 0; col < 3; col++) {
    let best = col;
    for (let row = col + 1; row < 3; row++) if (Math.abs(M[row][col]) > Math.abs(M[best][col])) best = row;
    [M[col], M[best]] = [M[best], M[col]];
    if (M[col][col] === 0) return [NaN, NaN, NaN];
    for (let row = col + 1; row < 3; row++) {
      const f = M[row][col] / M[col][col];
      for (let k = col; k < 4; k++) M[row][k] -= f * M[col][k];
    }
  }
  const beta = [0, 0, 0];
  for (let i = 2; i >= 0; i--) {
    let s = M[i][3];
    for (let k = i + 1; k < 3; k++) s -= M[i][k] * beta[k];
    beta[i] = s / M[i][i];
  }
  return beta;
}

/**
 * The least-squares parabola ŷ = a + b x + c x².
 * Category: least squares (polynomial regression of degree 2).
 * Same normal equations as above, but written in the standardised variable z = (x − x̄)/s_x and
 * converted back: with raw x the sums Σx⁴ and n differ by many orders of magnitude when x is far
 * from 0 (years, heights), and the system loses digits. In z it is well scaled (Σz = 0, Σz² = n).
 * If ŷ = α + β z + γ z² and z = (x − m)/s, expanding gives
 *   c = γ/s²,   b = β/s − 2 m γ/s²,   a = α − β m/s + γ m²/s².
 * @returns {{a: number, b: number, c: number}}
 */
export function quadFit(xs, ys) {
  const n = xs.length;
  let m = 0;
  for (const x of xs) m += x;
  m /= n;
  let v = 0;
  for (const x of xs) v += (x - m) ** 2;
  const s = Math.sqrt(v / n) || 1;
  const zs = Array.from(xs, (x) => (x - m) / s);
  const { A, rhs } = normalEquations(zs, ys);
  const [al, be, ga] = solve3(A, rhs);
  return { a: al - (be * m) / s + (ga * m * m) / (s * s), b: be / s - (2 * m * ga) / (s * s), c: ga / (s * s) };
}

/**
 * The least-squares line ŷ = a + b x and Pearson's r (as hw09: b = Sxy/Sxx, a = ȳ − b x̄,
 * r = Sxy/√(Sxx Syy)), with two passes for accuracy.
 * Category: least squares (degree 1) and descriptive statistics.
 * @returns {{a: number, b: number, r: number}}
 */
export function lineFit(xs, ys) {
  const n = xs.length;
  let mx = 0, my = 0;
  for (let i = 0; i < n; i++) { mx += xs[i]; my += ys[i]; }
  mx /= n; my /= n;
  let Sxx = 0, Syy = 0, Sxy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx, dy = ys[i] - my;
    Sxx += dx * dx; Syy += dy * dy; Sxy += dx * dy;
  }
  const b = Sxy / Sxx;
  return { a: my - b * mx, b, r: Sxy / Math.sqrt(Sxx * Syy) };
}

/* ---------- 2 · the coefficient of determination ---------- */

/**
 * SST, SSR, SSE and R² of fitted values ŷ, plus corr(y, ŷ)².
 * Category: goodness of fit.
 * The decomposition SST = SSR + SSE holds for any least-squares fit WITH an intercept:
 *   Σ(yᵢ − ȳ)² = Σ(ŷᵢ − ȳ)² + Σ eᵢ² + 2 Σ (ŷᵢ − ȳ) eᵢ,
 * and the cross term vanishes because least squares makes the residuals orthogonal to every
 * column of the model (Σeᵢ = 0 from ∂S/∂a, Σxᵢeᵢ = 0 from ∂S/∂b, Σxᵢ²eᵢ = 0 from ∂S/∂c), and
 * ŷ − ȳ is a combination of those columns. So 0 ≤ R² ≤ 1 and R² = SSR/SST as well.
 * And R² = corr(y, ŷ)²: since Σ(ŷ − ȳ)e = 0, Σ(y − ȳ)(ŷ − ȳ) = SSR, so
 *   corr(y, ŷ)² = SSR² / (SST · SSR) = SSR/SST = R².
 * Without an intercept Σeᵢ ≠ 0 in general, the cross term stays, and both facts fail.
 * @returns {{SST, SSE, SSR, R2, corr2}}  corr2 = corr(y, ŷ)², NaN if ŷ is constant
 */
export function fitStats(ys, yhat) {
  const n = ys.length;
  let my = 0;
  for (const y of ys) my += y;
  my /= n;
  let SST = 0, SSE = 0, SSR = 0, mh = 0;
  for (const h of yhat) mh += h;
  mh /= n;
  let Syh = 0, Shh = 0;
  for (let i = 0; i < n; i++) {
    SST += (ys[i] - my) ** 2; SSE += (ys[i] - yhat[i]) ** 2; SSR += (yhat[i] - my) ** 2;
    Syh += (ys[i] - my) * (yhat[i] - mh); Shh += (yhat[i] - mh) ** 2;
  }
  return { SST, SSE, SSR, R2: 1 - SSE / SST, corr2: Shh > 0 ? (Syh * Syh) / (SST * Shh) : NaN };
}

/**
 * Line and parabola on the same data, and the bridge between their R².
 *
 * Category: model comparison (nested least-squares fits).
 * The line is the parabola with c = 0, so the parabola can never fit worse: SSE_par ≤ SSE_line and
 * R²_par ≥ R²_line = r². How much better is decided by what x² adds once x is in. Take the
 * residuals of y on x (call them e_y) and of x² on x (e_q, "the part of x² not explained by x").
 * Then (the Frisch–Waugh–Lovell theorem, a two-line consequence of the normal equations)
 *   ĉ = Σ e_y e_q / Σ e_q²,     SSE_par = SSE_line − (Σ e_y e_q)² / Σ e_q²,
 * hence
 *   R²_par − r² = ĉ² Σ e_q² / SST  ≥ 0,   and   R²_par = r²  ⇔  ĉ = 0.
 * In correlation language: R²_par = r² + (1 − r²) · ρ², with ρ = corr(e_y, e_q), the PARTIAL
 * correlation of y and x² given x. Equal R² means x² carries no information x did not already.
 * @returns {{line: {a, b, r, R2, SSE, yhat}, quad: {a, b, c, R2, SSE, SSR, SST, corr2, yhat},
 *           r2: number, partial2: number, cFromResiduals: number, Sqq: number, gain: number}}
 *   Sqq = Σ e_q², the variation of x² that x does not explain
 */
export function compareFits(xs, ys) {
  const L = lineFit(xs, ys), Q = quadFit(xs, ys);
  const lineHat = Array.from(xs, (x) => L.a + L.b * x);
  const quadHat = Array.from(xs, (x) => Q.a + Q.b * x + Q.c * x * x);
  const ls = fitStats(ys, lineHat), qs = fitStats(ys, quadHat);
  // residuals of y on x and of x² on x
  const x2 = Array.from(xs, (x) => x * x), Lq = lineFit(xs, x2);
  let num = 0, den = 0, eyy = 0;
  for (let i = 0; i < xs.length; i++) {
    const ey = ys[i] - lineHat[i], eq = x2[i] - (Lq.a + Lq.b * xs[i]);
    num += ey * eq; den += eq * eq; eyy += ey * ey;
  }
  return {
    line: { ...L, R2: ls.R2, SSE: ls.SSE, yhat: lineHat },
    quad: { ...Q, R2: qs.R2, SSE: qs.SSE, SSR: qs.SSR, SST: qs.SST, corr2: qs.corr2, yhat: quadHat },
    r2: L.r * L.r,
    partial2: eyy > 0 && den > 0 ? (num * num) / (eyy * den) : 0,
    cFromResiduals: num / den,
    Sqq: den,
    gain: qs.R2 - ls.R2,
  };
}

/**
 * Adjusted R²: 1 − (1 − R²)(n − 1)/(n − p − 1), with p the number of predictors besides the intercept
 * (1 for the line, 2 for the parabola).
 * Category: goodness of fit with a penalty. R² can only grow when a term is added, even a useless one,
 * because the bigger model contains the smaller. The adjusted version compares the two residual
 * VARIANCES instead, each divided by its degrees of freedom (SSE/(n − p − 1) against SST/(n − 1)), so a
 * term that removes less than its share of the error makes it go down. With n large it is ≈ R².
 */
export const adjustedR2 = (R2, n, p) => 1 - ((1 - R2) * (n - 1)) / (n - p - 1);

/**
 * Why a data set cannot be fitted by a parabola with a meaningful R², or null if it can.
 * Category: input validation. Three distinct x make the columns 1, x, x² independent (else the
 * normal equations are singular); with exactly 3 distinct x the parabola passes through every
 * column mean and R² says nothing, so 4 distinct x are asked for. All y equal: SST = 0, R² is 0/0.
 * @returns {string|null}
 */
export function invalidReason(xs, ys) {
  if (xs.length !== ys.length) return 'x and y must have the same number of values.';
  for (let i = 0; i < xs.length; i++) {
    if (!Number.isFinite(xs[i]) || !Number.isFinite(ys[i])) return `point ${i + 1} is not a pair of finite numbers.`;
  }
  const distinct = new Set(xs).size;
  if (distinct < 4) return `at least 4 distinct x are needed (got ${distinct}): through 3 there is always an exact parabola, R² = 1.`;
  if (new Set(ys).size < 2) return 'all y are equal: there is no variation to explain (SST = 0).';
  return null;
}
