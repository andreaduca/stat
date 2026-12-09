/* parabola-page.js — Exercise 2, first half: hw09's regression redone with a parabola. The problem
   S(a, b, c); three derivatives give three normal equations; why their solution is the minimum; the
   system solved by hand on hw09's five points (sums table, elimination, exact fractions); then the line
   and the parabola on the data chosen in the dock, with the parabola's residuals and both SSE. */

import { el, explain } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { m } from '../../../assets/js/ui/math.js';
import { table as dataTable } from '../../../assets/js/ui/lab.js';
import { frame, svgNode } from '../../../assets/js/ui/frame.js';

import { compareFits, normalEquations, invalidReason } from '../core/polyfit.js';
import { FIVE } from '../core/datasets.js';

import { readInputs, readRegression, regressionSection, dataFor, dock, rejected } from './inputs.js';
import { legend, symbols, evidenceHtml, abstract, anchor, figure, card, p, h3, disp, result, range, LINE, PARA, INK } from './widgets.js';
import { hw10Shell, STICKY, MEMORY } from './shell.js';

const T = evidenceHtml('T'), MEAS = evidenceHtml('M');
const minus = (s) => s.replace(/^-/, '−');
const f3 = (v) => minus(v.toFixed(3));
const OWN = regressionSection();
/** A sum of squares: 0 below rounding error, scientific when small (Anscombe II's parabola leaves 2·10⁻⁵). */
const ss = (v, sst) => {
  if (v <= 1e-12 * sst) return '0';
  if (v >= 0.001) return v.toFixed(3);
  const e = Math.floor(Math.log10(v));
  return m`${(v / 10 ** e).toFixed(2)} \times 10^{${e}}`;
};
/** The share of error removed, with more digits when it is nearly all. */
const share = (x) => `${(100 * x).toFixed(x > 0.999 && x < 1 ? 4 : 1)} %`;

/** a + b x + c x² as TeX, signs folded in: 0.200 + 2.314\,x - 0.286\,x^2. */
const poly = (a, b, c = null, d = 3) => {
  const term = (v, s) => `${v < 0 ? ' - ' : ' + '}${Math.abs(v).toFixed(d)}${s}`;
  return `${a.toFixed(d)}${term(b, '\\,x')}${c === null ? '' : term(c, '\\,x^2')}`;
};

/* ---------- 1 · the problem ---------- */

function problemCard() {
  return card('The problem', [
    p(`In hw09 the line ${m`\hat y = a + b\,x`} was fitted by least squares. Now the prediction may bend: a parabola ${m`\hat y = a + b\,x + c\,x^2`}. “Best” means the same thing as before, the smallest sum of squared vertical misses:`),
    disp('S(a, b, c) = \\sum_{i=1}^{n} \\left(y_i - a - b\\,x_i - c\\,x_i^2\\right)^2'),
    symbols([
      ['a', `the intercept: the prediction at ${m`x = 0`}`],
      ['b, c', `the linear and the quadratic coefficient; ${m`c > 0`} opens upwards, ${m`c < 0`} downwards`],
      ['e_i', `the residual ${m`y_i - \hat y_i`}, measured vertically`],
    ]),
    p(`The curve bends in ${m`x`}, but ${m`S`} depends on the unknowns ${m`a, b, c`} only through expressions that are <strong>linear</strong> in them. So ${m`S`} is still a smooth bowl, now in three dimensions, and the recipe of hw09 still works: set every derivative to zero. This is why fitting a parabola is still called <em>linear</em> regression: it is linear in the coefficients, not in ${m`x`}.`),
  ]);
}

/* ---------- 2 · three normal equations, solved by hand ---------- */

function solveCard() {
  const { A, rhs, sums } = normalEquations(FIVE.x, FIVE.y);
  const rows = FIVE.x.map((x, i) => {
    const y = FIVE.y[i];
    return [x, y, x ** 2, x ** 3, x ** 4, x * y, x * x * y].map(String);
  });
  rows.push(['Σ ' + sums.x, String(sums.y), String(sums.x2), String(sums.x3), String(sums.x4), String(sums.xy), String(sums.x2y)].map((v) => el('strong', { text: v })));
  const c = compareFits(FIVE.x, FIVE.y);
  return card('Three derivatives, three equations', [
    p(`Each derivative of ${m`S`} is ${m`-2`} times a sum of residuals, weighted by what the coefficient multiplies (${m`1`}, ${m`x_i`} or ${m`x_i^2`}). Setting ${m`\partial S/\partial a`}, ${m`\partial S/\partial b`} and ${m`\partial S/\partial c`} to zero, in this order (every sum runs over ${m`i = 1, \ldots, n`}):`),
    disp(`a\\,n + b \\sum x + c \\sum x^2 &= \\sum y \\\\ a \\sum x + b \\sum x^2 + c \\sum x^3 &= \\sum x y \\\\ a \\sum x^2 + b \\sum x^3 + c \\sum x^4 &= \\sum x^2 y`),
    p(`These are the <strong>normal equations</strong>. The line had two (the first two, with ${m`c = 0`}); the parabola adds a third, and needs the sums of ${m`x^3`} and ${m`x^4`}. The same equations say the residuals are orthogonal to ${m`1`}, ${m`x`} and ${m`x^2`}: ${m`\sum e_i = \sum x_i e_i = \sum x_i^2 e_i = 0`}. The ${m`R^2`} page builds on this.`),
    h3('Why the solution is the minimum'),
    p(`${m`S`} is a sum of squares of expressions linear in ${m`(a, b, c)`}, so it is a convex bowl: its matrix of second derivatives is twice the matrix of the system above, which is positive definite as soon as there are <strong>three distinct</strong> ${m`x`} values ${T}. (A parabola through three points that is zero at all three is the zero polynomial, so no direction is flat.) Then the bowl has exactly one bottom, where the derivatives vanish.`),
    h3('By hand, on hw09’s five points'),
    p(`The points ${m`x = 1, \ldots, 5`} and ${m`y = 2, 4, 5, 4, 5`}. In hw09 their line was ${m`\hat y = 2.2 + 0.6\,x`}. First the sums:`),
    dataTable(['x', 'y', 'x²', 'x³', 'x⁴', 'xy', 'x²y'], rows, 'tight'),
    p('The system, then elimination: subtract multiples of the first equation to remove a, then of the new second to remove b.'),
    disp(`${A[0][0]}a + ${A[0][1]}b + ${A[0][2]}c &= ${rhs[0]} \\\\ ${A[1][0]}a + ${A[1][1]}b + ${A[1][2]}c &= ${rhs[1]} \\\\ ${A[2][0]}a + ${A[2][1]}b + ${A[2][2]}c &= ${rhs[2]}`),
    disp(`(2) - 3 \\cdot (1): &\\quad 10b + 60c = 6 \\\\ (3) - 11 \\cdot (1): &\\quad 60b + 374c = 32 \\\\ \\text{last} - 6 \\cdot \\text{previous}: &\\quad 14c = -4`),
    disp(`c &= -\\frac{2}{7} = ${f3(c.quad.c)} \\\\ b &= \\frac{6 - 60c}{10} = \\frac{81}{35} = ${f3(c.quad.b)} \\\\ a &= \\frac{20 - 15b - 55c}{5} = \\frac{1}{5} = ${f3(c.quad.a)}`),
    result(`The least-squares parabola of the five points is ${m`\hat y = ${poly(c.quad.a, c.quad.b, c.quad.c)}`}. It bends down (${m`c < 0`}): ${m`y`} rises quickly, then levels off. Its squared misses add up to ${m`${c.quad.SSE.toFixed(3)}`}, against ${m`${c.line.SSE.toFixed(3)}`} for the line ${MEAS}.`),
    explain([
      `In matrix form the three equations are ${m`X^T X \beta = X^T y`}, where ${m`X`} has the columns ${m`1, x, x^2`} and ${m`\beta = (a, b, c)`}. The same form fits any polynomial, or any set of columns: least squares always ends in one linear system.`,
      `The computer solves the same system, but in the standardised variable ${m`z = (x - \bar x)/s_x`}: with raw ${m`x`} far from 0 (years, say) the sums ${m`\sum x^4`} and ${m`n`} differ by many orders of magnitude and digits are lost. Changing variable does not change the fitted curve.`,
    ]),
  ]);
}

/* ---------- 3 · line and parabola on the data ---------- */

function fitFigure(d, c) {
  const xr = range(d.x, 0.06), yr0 = range(d.y, 0.12);
  const span = xr[1] - xr[0];
  const pts = (f) => Array.from({ length: 121 }, (_, i) => { const x = xr[0] + (span * i) / 120; return [x, f(x)]; });
  const linePts = pts((x) => c.line.a + c.line.b * x), quadPts = pts((x) => c.quad.a + c.quad.b * x + c.quad.c * x * x);
  const yr = [Math.min(yr0[0], ...quadPts.map(([, y]) => y)), Math.max(yr0[1], ...quadPts.map(([, y]) => y))];
  const F = frame({ xr, yr, width: 560, height: 320, label: `${d.name}: the points, the least-squares line and parabola, and the parabola's residuals` });
  const path = (P, color, w, dash = null) => svgNode('path', { d: P.map(([x, y], i) => `${i ? 'L' : 'M'}${F.X(x).toFixed(1)} ${F.Y(y).toFixed(1)}`).join(''), fill: 'none', stroke: color, 'stroke-width': w, 'stroke-dasharray': dash });
  d.x.forEach((x, i) => F.layer.append(svgNode('line', { x1: F.X(x), x2: F.X(x), y1: F.Y(d.y[i]), y2: F.Y(c.quad.yhat[i]), stroke: PARA, 'stroke-width': 1.2, opacity: 0.7 })));
  F.layer.append(path(linePts, LINE, 2.2), path(quadPts, PARA, 2.4));
  const r = d.x.length > 60 ? 2.6 : 4;
  d.x.forEach((x, i) => F.layer.append(svgNode('circle', { cx: F.X(x), cy: F.Y(d.y[i]), r, fill: INK, stroke: 'var(--panel)', 'stroke-width': 1.2 })));
  return F.wrap;
}

function dataCard(d, c) {
  const better = 1 - c.quad.SSE / c.line.SSE;
  const flat = Math.abs(c.line.b) < 1e-9;
  return card('Line and parabola on the data', [
    p(`The data chosen in the dock: <strong>${d.name}</strong>, ${d.x.length} points. Both fits by least squares, the line with two normal equations, the parabola with three.`),
    el('p', { class: 'small', html: 'How to read the plot: the dots are the data, teal the line, orange the parabola; the thin orange segments are the parabola’s residuals, the vertical misses it squares and adds up.' }),
    figure(fitFigure(d, c), null),
    legend([['dot', INK, 'data'], ['line', LINE, 'least-squares line'], ['line', PARA, 'least-squares parabola (and its residuals)']]),
    disp(`\\text{line: } \\hat y &= ${poly(c.line.a, c.line.b)} \\\\ \\text{parabola: } \\hat y &= ${poly(c.quad.a, c.quad.b, c.quad.c)}`),
    dataTable(['fit', 'squared error (SSE)'], [
      ['line', el('span', { html: ss(c.line.SSE, c.quad.SST) })],
      ['parabola', el('span', { html: ss(c.quad.SSE, c.quad.SST) })],
    ], 'words'),
    result(`The parabola leaves <strong>${share(better)}</strong> less squared error than the line (${ss(c.quad.SSE, c.quad.SST)} against ${ss(c.line.SSE, c.quad.SST)}).${flat ? ` The line is flat here: ${m`r = 0`}, it cannot see a curve that rises on both sides.` : ''} It can never do worse, because the line is the parabola with ${m`c = 0`}, one of the candidates it minimised over ${MEAS}.`),
    explain([
      `Try each data set. On Anscombe II the parabola passes almost through every point: the data were made from a curve. On ${m`y = x^2`} the line is flat and the parabola exact. On the generated curve with ${m`\kappa = 0`} the truth is a line, and the parabola gains only a little, by bending to follow the noise.`,
      `A fitted parabola should not be trusted far outside the data: on the five points it predicts ${m`y`} falling after ${m`x = 4`}, which nothing in the data says. A curve’s extra freedom fits the data better and extrapolates worse.`,
      `How much of the variation each fit explains, and how that compares with ${m`r^2`}, is the next page.`,
    ]),
  ]);
}

startPage({
  shell: hw10Shell('parabola.html'),
  sticky: STICKY,
  memory: MEMORY,
  preserve: true,
  render: (api) => {
    const inputs = readInputs(api.state), reg = readRegression(api.state);
    let error = inputs.error ?? reg.error;
    dock({ ...inputs, error }, api.update, OWN, reg);
    if (error) return [rejected(error)];
    const d = dataFor(reg, inputs.seed);
    error = invalidReason(d.x, d.y);
    if (error) { dock({ ...inputs, error }, api.update, OWN, reg); return [rejected(error)]; }
    const c = compareFits(d.x, d.y), five = compareFits(FIVE.x, FIVE.y);
    return [
      abstract({
        question: 'How is hw09’s least-squares problem solved when the line becomes a parabola?',
        findings: [
          `<strong>The problem</strong>: minimise ${m`\sum (y_i - a - b x_i - c x_i^2)^2`}; still linear in the unknowns, so still one bowl with one bottom.`,
          `<strong>Three normal equations</strong> instead of two, with the sums of ${m`x^3`} and ${m`x^4`}; a unique solution as soon as there are three distinct ${m`x`}.`,
          `<strong>By hand</strong> on hw09’s five points: ${m`\hat y = 1/5 + (81/35)\,x - (2/7)\,x^2`}; squared error ${five.quad.SSE.toFixed(3)} against the line’s ${five.line.SSE.toFixed(3)}.`,
          `<strong>On ${d.name}</strong>: the parabola leaves ${share(1 - c.quad.SSE / c.line.SSE)} less squared error than the line; never more, since the line is the parabola with ${m`c = 0`}.`,
        ],
        sections: [['problem', 'The problem'], ['solve', 'Three derivatives, three equations'], ['data', 'Line and parabola on the data']],
      }),
      anchor('problem', problemCard()), anchor('solve', solveCard()), anchor('data', dataCard(d, c)),
    ];
  },
});
