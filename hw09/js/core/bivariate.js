/* bivariate.js — the mathematics of hw09: the summary of a cloud of points (x̄, ȳ, variances,
   covariance, r), the least-squares line found by solving for a and b, the two regression lines,
   the check r = ±√(b_yx · b_xy), the angle between the lines, and the moments of a discrete joint
   table (for "independence ⇒ uncorrelated"). Pure, no DOM: runs under Node too, so every value
   can be checked by hand in a scratch script.

   Convention used everywhere: variances and covariance divide by n (descriptive statistics of the
   data at hand). Dividing by n − 1 instead multiplies s_x², s_y² and s_xy by the same factor
   n/(n − 1), and that factor CANCELS in every quantity of this homework (r, both slopes, both
   intercepts), so the choice never changes a result here. */

/* ---------- 1 · the summary of a cloud ---------- */

/**
 * Means, spreads, covariance and correlation of paired data (xᵢ, yᵢ), i = 1…n.
 *
 * Category: descriptive statistics.
 * Formulas:
 *   x̄ = (1/n) Σ xᵢ                         ȳ = (1/n) Σ yᵢ
 *   Sxx = Σ (xᵢ − x̄)²     Syy = Σ (yᵢ − ȳ)²     Sxy = Σ (xᵢ − x̄)(yᵢ − ȳ)
 *   s_x² = Sxx/n          s_y² = Syy/n          s_xy = Sxy/n   (the covariance)
 *   r = s_xy / (s_x s_y) = Sxy / √(Sxx · Syy)
 * Why two passes (means first, then centred sums): the one-pass shortcut Σxy − n x̄ ȳ subtracts two
 * large, nearly equal numbers and loses digits when the data sit far from 0 (Hubble's velocities,
 * heights in cm); the same reason as Welford in hw05.
 * Geometry: with u = (x₁ − x̄, …, xₙ − x̄) and v = (y₁ − ȳ, …), r = u·v / (|u| |v|) = cos θ, the
 * cosine of the angle between the two centred data vectors in ℝⁿ. Hence |r| ≤ 1 (Cauchy–Schwarz),
 * r = ±1 exactly when v is a multiple of u (all points on one line), r = 0 when u ⟂ v.
 * @param {ArrayLike<number>} xs @param {ArrayLike<number>} ys  same length n ≥ 1
 * @returns {{n, mx, my, Sxx, Syy, Sxy, vx, vy, cov, sx, sy, r}}  r is NaN when a spread is 0
 */
export function summary(xs, ys) {
  const n = xs.length;
  let mx = 0, my = 0;
  for (let i = 0; i < n; i++) { mx += xs[i]; my += ys[i]; }
  mx /= n; my /= n;
  let Sxx = 0, Syy = 0, Sxy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx, dy = ys[i] - my;
    Sxx += dx * dx; Syy += dy * dy; Sxy += dx * dy;
  }
  const vx = Sxx / n, vy = Syy / n, cov = Sxy / n;
  const r = Sxx > 0 && Syy > 0 ? Math.max(-1, Math.min(1, Sxy / Math.sqrt(Sxx * Syy))) : NaN;
  return { n, mx, my, Sxx, Syy, Sxy, vx, vy, cov, sx: Math.sqrt(vx), sy: Math.sqrt(vy), r };
}

/**
 * Why a data set cannot be summarised by two regression lines, or null if it can.
 * Category: input validation. The slopes divide by Sxx and Syy: if every x is equal the cloud is a
 * vertical segment (y on x has no slope), if every y is equal it is horizontal (x on y has none),
 * and r is 0/0 in both cases. With n = 2 there is always a line through both points (r = ±1), so
 * at least 3 points are asked for. "Equal" allows for rounding: a spread below 10⁻¹² of the
 * values' own size counts as zero.
 * @returns {string|null}
 */
export function invalidReason(xs, ys) {
  if (xs.length !== ys.length) return 'x and y must have the same number of values.';
  if (xs.length < 3) return `at least 3 points are needed (got ${xs.length}): through 2 points there is always an exact line, r = ±1.`;
  for (let i = 0; i < xs.length; i++) {
    if (!Number.isFinite(xs[i]) || !Number.isFinite(ys[i])) return `point ${i + 1} is not a pair of finite numbers.`;
  }
  const s = summary(xs, ys);
  const size = (vals, mean) => { let big = mean * mean; for (const v of vals) big = Math.max(big, v * v); return big * vals.length; };
  if (!(s.Sxx > 1e-24 * size(xs, s.mx))) return 'every x is the same: the cloud is a vertical line, so the slope of y on x (and r) is not defined.';
  if (!(s.Syy > 1e-24 * size(ys, s.my))) return 'every y is the same: the cloud is a horizontal line, so the slope of x on y (and r) is not defined.';
  return null;
}

/* ---------- 2 · least squares: solving for a and b ---------- */

/**
 * The sum of squared vertical residuals of the line y = a + b x:
 *   S(a, b) = Σ (yᵢ − a − b xᵢ)².
 * Category: objective function of ordinary least squares.
 * @returns {number}
 */
export function sse(xs, ys, a, b) {
  let s = 0;
  for (let i = 0; i < xs.length; i++) { const e = ys[i] - a - b * xs[i]; s += e * e; }
  return s;
}

/**
 * The least-squares line of y on x, by solving ∂S/∂a = 0 and ∂S/∂b = 0.
 *
 * Category: closed-form optimisation (ordinary least squares).
 * Derivation (the page shows it step by step):
 *   ∂S/∂a = −2 Σ (yᵢ − a − b xᵢ) = 0      ⇒  ȳ = a + b x̄           ⇒  a = ȳ − b x̄
 *   ∂S/∂b = −2 Σ xᵢ (yᵢ − a − b xᵢ) = 0   ⇒  substitute a:  Σ xᵢ((yᵢ − ȳ) − b(xᵢ − x̄)) = 0
 *   and since Σ x̄ (yᵢ − ȳ) = 0 = Σ x̄ (xᵢ − x̄), x̄ can be subtracted from every xᵢ:
 *          Sxy − b Sxx = 0                 ⇒  b = Sxy / Sxx = s_xy / s_x²
 * Why it is a minimum: S is a quadratic in (a, b) whose Hessian is 2·[[n, Σx], [Σx, Σx²]], with
 * determinant 4 n Sxx > 0 and trace > 0: positive definite whenever the x are not all equal, so the
 * stationary point is the unique global minimum (S is a convex bowl).
 * Link to correlation: b = r · s_y / s_x. In standard units (x and y divided by their SDs) the
 * slope IS r, so the predicted y lies fewer SDs from its mean than x does: regression to the mean.
 * @returns {{a: number, b: number}}
 */
export function leastSquares(xs, ys) {
  const s = summary(xs, ys);
  const b = s.Sxy / s.Sxx;
  return { a: s.my - b * s.mx, b };
}

/**
 * S along the slope, with the intercept kept at its best value a(b) = ȳ − b x̄:
 *   S(b) = Syy − 2 b Sxy + b² Sxx,
 * a parabola in b with its vertex at b̂ = Sxy/Sxx and minimum S(b̂) = Syy (1 − r²).
 * Category: closed form. Why: substituting a(b) into S(a, b) and expanding the square; the
 * minimum gives R² = 1 − S(b̂)/Syy = r², the share of the variance of y the line explains.
 * @param {{Sxx, Syy, Sxy}} s  a summary
 */
export const sseAlongSlope = (s, b) => s.Syy - 2 * b * s.Sxy + b * b * s.Sxx;

/* ---------- 3 · the two regression lines ---------- */

/**
 * Both regression lines of a cloud.
 *
 * Category: descriptive regression.
 *   y on x:  ŷ = a_yx + b_yx x,   b_yx = s_xy / s_x²,   a_yx = ȳ − b_yx x̄   (minimises vertical residuals)
 *   x on y:  x̂ = a_xy + b_xy y,   b_xy = s_xy / s_y²,   a_xy = x̄ − b_xy ȳ   (minimises horizontal residuals)
 * Both pass through the centre (x̄, ȳ). Drawn in the same (x, y) plane, the second line has slope
 * 1/b_xy; the two coincide only when |r| = 1 and are horizontal + vertical when r = 0.
 * Why two lines and not one: predicting y from x and predicting x from y are different questions,
 * each regressing toward its own mean; the lines are not inverses of each other unless |r| = 1.
 * @param {ReturnType<typeof summary>} s
 */
export function regressionLines(s) {
  const byx = s.Sxy / s.Sxx, bxy = s.Sxy / s.Syy;
  return {
    yOnX: { b: byx, a: s.my - byx * s.mx },
    xOnY: { b: bxy, a: s.mx - bxy * s.my },
  };
}

/**
 * The check the assignment asks for: r is the geometric mean of the two regression coefficients.
 *
 * Category: identity (exact). Proof in one line:
 *   b_yx · b_xy = (s_xy / s_x²)(s_xy / s_y²) = (s_xy / (s_x s_y))² = r²,
 * so |r| = √(b_yx b_xy). Both slopes carry the sign of s_xy (variances are positive), so their
 * product is ≥ 0 and the sign of r is their common sign: r = sign(s_xy) · √(b_yx · b_xy).
 * Consequence: |b_yx| and |b_xy| cannot both exceed 1 (their product is r² ≤ 1).
 * The difference with r computed directly is rounding only (≈ 10⁻¹⁶).
 * @returns {{byx, bxy, product, r2, root, r, diff}}
 */
export function geometricCheck(s) {
  const { yOnX, xOnY } = regressionLines(s);
  const product = yOnX.b * xOnY.b;
  const root = Math.sign(s.Sxy) * Math.sqrt(product);
  return { byx: yOnX.b, bxy: xOnY.b, product, r2: s.r * s.r, root, r: s.r, diff: root - s.r };
}

/**
 * The acute angle between the two regression lines, in degrees.
 * Category: geometry. Directions: (1, b_yx) for y on x, (b_xy, 1) for x on y (x moves b_xy per unit
 * of y). The angle between them follows from the cross and dot products; in closed form
 *   tan θ = (1 − r²)/|r| · s_x s_y / (s_x² + s_y²),
 * so θ = 0 at |r| = 1 (one line) and θ = 90° at r = 0. The angle depends on the units, r does not.
 */
export function angleBetween(s) {
  const { yOnX, xOnY } = regressionLines(s);
  const cross = 1 * 1 - yOnX.b * xOnY.b, dot = xOnY.b + yOnX.b;
  const deg = (Math.atan2(Math.abs(cross), Math.abs(dot)) * 180) / Math.PI;
  return deg;
}

/** z-scores: (xᵢ − x̄)/s_x. Category: standardisation; r is the average product of the two z-scores. */
export function standardise(vals) {
  let m = 0;
  for (const v of vals) m += v;
  m /= vals.length;
  let ss = 0;
  for (const v of vals) ss += (v - m) ** 2;
  const sd = Math.sqrt(ss / vals.length);
  return Array.from(vals, (v) => (v - m) / sd);
}

/* ---------- 4 · a discrete joint distribution (independence ⇒ uncorrelated) ---------- */

/**
 * Marginals, moments and covariance of a discrete pair (X, Y) given by its joint table.
 *
 * Category: probability (expectations of a joint law).
 *   p_X(x) = Σ_y p(x, y)     p_Y(y) = Σ_x p(x, y)
 *   E X = Σ x p_X(x)    E Y = Σ y p_Y(y)    E[XY] = Σ_x Σ_y x y p(x, y)
 *   Cov(X, Y) = E[XY] − E X · E Y
 * Independence means p(x, y) = p_X(x) p_Y(y) in EVERY cell; then the double sum splits,
 *   E[XY] = Σ_x Σ_y x y p_X(x) p_Y(y) = (Σ_x x p_X(x)) (Σ_y y p_Y(y)) = E X · E Y,
 * so Cov = 0. `gap` is the largest |p(x, y) − p_X(x) p_Y(y)|: 0 exactly for an independent table.
 * The converse fails: X uniform on {−1, 0, 1} and Y = X² have Cov = 0 but gap = 2/9.
 * @param {{xs: number[], ys: number[], p: number[][]}} t  p[i][j] = P(X = xs[i], Y = ys[j]), summing to 1
 */
export function jointMoments(t) {
  const px = t.p.map((row) => row.reduce((a, v) => a + v, 0));
  const py = t.ys.map((_, j) => t.p.reduce((a, row) => a + row[j], 0));
  const EX = t.xs.reduce((a, x, i) => a + x * px[i], 0);
  const EY = t.ys.reduce((a, y, j) => a + y * py[j], 0);
  let EXY = 0, gap = 0;
  t.p.forEach((row, i) => row.forEach((v, j) => {
    EXY += t.xs[i] * t.ys[j] * v;
    gap = Math.max(gap, Math.abs(v - px[i] * py[j]));
  }));
  return { px, py, EX, EY, EXY, cov: EXY - EX * EY, gap };
}
