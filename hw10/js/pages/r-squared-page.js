/* r-squared-page.js — Exercise 2, second half: the coefficient of determination. R² for any least-squares
   fit with an intercept (SST = SSR + SSE, proved from the normal equations); what changes from the line
   (R² = r² there; for the parabola R² = corr(y, ŷ)² ≥ r²); exactly when the parabola's R² equals r²
   (ĉ = 0, proved by splitting x² into its part along x and the rest), with the curvature slider live;
   two cautions (adjusted R², no intercept). */

import { el, pageLink, explain } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { m } from '../../../assets/js/ui/math.js';
import { plot } from '../../../assets/js/ui/plot.js';
import { table as dataTable } from '../../../assets/js/ui/lab.js';

import { compareFits, adjustedR2, invalidReason } from '../core/polyfit.js';
import { FIVE, ANSCOMBE_II, symmetric, noisyCurve } from '../core/datasets.js';

import { readInputs, readRegression, regressionSection, dataFor, dock, rejected } from './inputs.js';
import { legend, symbols, evidenceHtml, abstract, anchor, figure, card, p, h3, disp, result, LINE, PARA, MUTED } from './widgets.js';
import { hw10Shell, PAGES, STICKY, MEMORY } from './shell.js';

const T = evidenceHtml('T'), MEAS = evidenceHtml('M');
const link = (href, text) => pageLink(PAGES, href, text);
const minus = (s) => String(s).replace(/^-/, '−');
const f3 = (v) => minus(v.toFixed(3)), f4 = (v) => minus(v.toFixed(4));
const hooks = { onLive: null };
const OWN = regressionSection(hooks);

/** Two split bars: the share of SST each fit explains (coloured) and leaves (grey). */
function splitBars(c) {
  const bar = (label, R2, cls) => el('div', { class: 'split-row' }, [
    el('span', { class: 'small', text: label }),
    el('div', { class: 'split', role: 'img', 'aria-label': `${label}: explains ${(100 * R2).toFixed(1)} %` }, [
      el('span', { class: `s-exp${cls}`, style: `flex: ${Math.max(R2, 0.0001)}`, html: R2 > 0.12 ? `<b>R² = ${f3(R2)}</b>` : '' }),
      el('span', { class: 's-res', style: `flex: ${Math.max(1 - R2, 0.0001)}`, html: 1 - R2 > 0.12 ? `<b>${(100 * (1 - R2)).toFixed(1)} % left</b>` : '' }),
    ]),
  ]);
  return el('div', {}, [bar('line', c.line.R2, ''), bar('parabola', c.quad.R2, ' par')]);
}

/* ---------- 1 · R² for any least-squares fit ---------- */

function definitionCard(d, c) {
  const five = compareFits(FIVE.x, FIVE.y);
  return card('R², for any least-squares fit', [
    p(`Three sums of squares measure the variation of ${m`y`}: around its mean, around the fit, and of the fit itself around the mean.`),
    disp(`\\text{SST} &= \\sum (y_i - \\bar y)^2 \\\\ \\text{SSE} &= \\sum (y_i - \\hat y_i)^2 \\\\ \\text{SSR} &= \\sum (\\hat y_i - \\bar y)^2`),
    symbols([
      ['\\text{SST}', 'total: how much y varies, before any fit'],
      ['\\text{SSE}', 'error: what the fit leaves unexplained, the quantity least squares minimised'],
      ['\\text{SSR}', 'regression: how much the fitted values themselves vary'],
      ['R^2', 'the share of the variation of y the fit accounts for'],
    ]),
    disp(`R^2 = 1 - \\frac{\\text{SSE}}{\\text{SST}} = \\frac{\\text{SSR}}{\\text{SST}}`),
    h3('Why the two forms agree: SST = SSR + SSE'),
    p(`Split each deviation in two, ${m`y_i - \bar y = (\hat y_i - \bar y) + e_i`}, square and add:`),
    disp(`\\text{SST} = \\text{SSR} + \\text{SSE} + 2 \\sum (\\hat y_i - \\bar y)\\, e_i`),
    p(`The cross term is zero. ${m`\hat y_i - \bar y`} is a combination of ${m`1`}, ${m`x_i`} and ${m`x_i^2`}, and the normal equations of the ${link('parabola.html', 'Parabola')} page say the residuals are orthogonal to each of them: ${m`\sum e_i = \sum x_i e_i = \sum x_i^2 e_i = 0`} ${T}. So ${m`\text{SST} = \text{SSR} + \text{SSE}`} and ${m`0 \le R^2 \le 1`}. The same argument works for the line (two equations) and for any least-squares fit <strong>that has an intercept</strong>: ${m`\sum e_i = 0`} comes from the derivative in ${m`a`}.`),
    p(`Worked number, hw09’s five points: ${m`\bar y = 4`}, ${m`\text{SST} = 4 + 0 + 1 + 0 + 1 = 6`}. The line leaves ${m`\text{SSE} = ${five.line.SSE.toFixed(2)}`}, so ${m`R^2 = 1 - 2.4/6 = ${five.line.R2.toFixed(2)}`}; the parabola leaves ${five.quad.SSE.toFixed(3)}, so ${m`R^2 = ${f4(five.quad.R2)}`}.`),
    h3(`On the data in the dock: ${d.name}`),
    splitBars(c),
    legend([['bar', LINE, 'explained by the line'], ['bar', PARA, 'explained by the parabola'], ['bar', 'var(--c-point)', 'left unexplained (SSE / SST)']]),
  ]);
}

/* ---------- 2 · what changes from the line ---------- */

function changesCard(seed) {
  const sym = symmetric(), gen = noisyCurve({ n: 40, curvature: 0, noise: 1, seed });
  const cases = [['hw09’s five points', FIVE], ['Anscombe II', ANSCOMBE_II], ['y = x², symmetric', sym], ['generated line + noise (κ = 0, n = 40)', gen]];
  const rows = cases.map(([name, d]) => {
    const c = compareFits(d.x, d.y);
    return [name, f3(c.line.r), f3(c.r2), f3(c.quad.R2), f3(c.quad.corr2), f3(c.quad.c)];
  });
  return card('What changes from the line', [
    h3('The line: R² is r²'),
    p(`For the line, ${m`\hat y_i - \bar y = b(x_i - \bar x)`} with ${m`b = S_{xy}/S_{xx}`}, so`),
    disp(`R^2 = \\frac{\\text{SSR}}{\\text{SST}} = \\frac{b^2 S_{xx}}{S_{yy}} = \\frac{S_{xy}^2}{S_{xx} S_{yy}} = r^2`),
    p(`The share of variation the line explains is the square of Pearson’s ${m`r`} between ${m`x`} and ${m`y`} ${T}. That is why hw09 could read ${m`r^2`} as “explained variance”.`),
    h3('The parabola: R² is still a squared correlation, but not of x and y'),
    p(`Because the residuals are orthogonal to ${m`\hat y - \bar y`}, ${m`\sum (y_i - \bar y)(\hat y_i - \bar y) = \text{SSR}`}, and the Pearson correlation between the data and the fitted values is`),
    disp(`\\operatorname{corr}(y, \\hat y)^2 = \\frac{\\text{SSR}^2}{\\text{SST} \\cdot \\text{SSR}} = \\frac{\\text{SSR}}{\\text{SST}} = R^2`),
    p(`So for any least-squares fit with an intercept, ${m`R^2`} is a squared Pearson correlation: between ${m`y`} and ${m`\hat y`} ${T}. For the line, ${m`\hat y`} is just ${m`x`} rescaled, so ${m`\operatorname{corr}(y, \hat y) = |r|`}. For the parabola, ${m`\hat y`} is a bent function of ${m`x`}, and the correlation it has with ${m`y`} is a different number. Also ${m`R^2_{\text{par}} \ge r^2`} always: the line is the parabola with ${m`c = 0`}, so the parabola’s error can only be smaller.`),
    el('p', { class: 'small', html: `The four cases (columns: Pearson’s ${m`r`} of ${m`x`} and ${m`y`}; ${m`r^2`}, which is the line’s ${m`R^2`}; the parabola’s ${m`R^2`}; ${m`\operatorname{corr}(y, \hat y)^2`} for the parabola; the fitted ${m`\hat c`}):` }),
    dataTable(['data', 'r', 'r² = R² line', 'R² parabola', 'corr(y, ŷ)²', 'ĉ'], rows, 'tight'),
    result(`The parabola’s ${m`R^2`} and ${m`\operatorname{corr}(y, \hat y)^2`} are equal on every row ${MEAS}. The parabola’s ${m`R^2`} is above ${m`r^2`} on every row, by very different amounts: <strong>${f3(compareFits(sym.x, sym.y).quad.R2)}</strong> against <strong>0</strong> for the symmetric parabola, where ${m`r = 0`} sees nothing, and only <strong>${f3(compareFits(gen.x, gen.y).gain)}</strong> more for a straight line with noise.`),
  ]);
}

/* ---------- 3 · when R²_parabola = r² (with the curvature slider) ---------- */

const K_GRID = Array.from({ length: 101 }, (_, i) => -0.5 + i / 100);

function conditionCard(reg, seed) {
  const five = compareFits(FIVE.x, FIVE.y);
  const at = (k) => { const d = noisyCurve({ n: reg.npts, curvature: k, noise: reg.sigma, seed }); return compareFits(d.x, d.y); };
  const curves = K_GRID.map((k) => [k, at(k)]);
  const chart = el('div'), status = el('p', { class: 'small k-status', role: 'status' }), bars = el('div');
  const draw = (k) => {
    const c = at(k);
    chart.replaceChildren(plot({
      x: { min: -0.5, max: 0.5, title: 'curvature κ of the generated data' }, y: { min: 0, max: 1, title: 'R²' },
      layers: [
        { type: 'line', points: curves.map(([kk, cc]) => [kk, cc.r2]), color: LINE, label: 'r² = R² of the line' },
        { type: 'line', points: curves.map(([kk, cc]) => [kk, cc.quad.R2]), color: PARA, label: 'R² of the parabola' },
        { type: 'vline', at: k, color: MUTED, dash: true },
        { type: 'points', points: [[k, c.r2], [k, c.quad.R2]], color: 'var(--ink)', r: 4, hover: false },
      ],
      width: 600, height: 250, label: 'R squared of the line and of the parabola as the curvature of the generated data changes',
    }));
    status.innerHTML = `${m`\kappa = ${minus(k.toFixed(2))}`} · ${m`\hat c = ${f4(c.quad.c)}`} · ${m`r^2 = ${f3(c.r2)}`} · ${m`R^2_{\text{par}} = ${f3(c.quad.R2)}`} · gap ${m`${f4(c.gain)}`}`;
    bars.replaceChildren(splitBars(c));
  };
  hooks.onLive = draw;
  draw(reg.k);
  return card('When does the parabola’s R² equal r²?', [
    p(`Split ${m`x^2`} into the part a line in ${m`x`} can explain and the rest: ${m`x_i^2 = a_q + b_q x_i + q_i`}, with ${m`q_i`} the residuals of ${m`x^2`} on ${m`x`}, orthogonal to ${m`1`} and ${m`x`}. Every parabola can then be written ${m`\alpha + \beta x + c\, q`}. Call ${m`e_i`} the residuals of the <em>line</em> fitted to ${m`y`}.`),
    symbols([
      ['q_i', `the part of ${m`x_i^2`} that is not a straight line in ${m`x`}: the curvature, cleaned of ${m`x`}`],
      ['e_i', `the residuals of the least-squares line: what the line leaves of ${m`y`}`],
      ['\\hat c', 'the fitted quadratic coefficient of the parabola'],
    ]),
    p(`Because ${m`q`} and ${m`e`} are both orthogonal to ${m`1`} and ${m`x`}, the squared error separates into a part in ${m`(\alpha, \beta)`}, minimised by the line itself, and a part in ${m`c`} alone, ${m`\sum (e_i - c\, q_i)^2`}. Minimising that one:`),
    disp(`\\hat c &= \\frac{\\sum e_i q_i}{\\sum q_i^2} \\\\ \\text{SSE}_{\\text{par}} &= \\text{SSE}_{\\text{line}} - \\hat c^{\\,2} \\sum q_i^2`),
    p(`Divide by SST:`),
    disp(`R^2_{\\text{par}} = r^2 + \\frac{\\hat c^{\\,2} \\sum q_i^2}{\\text{SST}}`),
    result(`<strong>${m`R^2_{\text{par}} = r^2`} exactly when ${m`\hat c = 0`}</strong>, that is when ${m`\sum e_i q_i = 0`}: the line’s residuals show no trace of the curvature ${m`q`} ${T}. (${m`\sum q_i^2 > 0`} as soon as there are three distinct ${m`x`}.) Otherwise the parabola explains strictly more.`),
    p(`Worked number, the five points: ${m`q = (2, -1, -2, -1, 2)`}, ${m`\sum q_i^2 = 14`}; the line’s residuals ${m`e = (-0.8, 0.6, 1, -0.6, -0.2)`} give ${m`\sum e_i q_i = -4`}, so ${m`\hat c = -4/14 = -2/7`}, as found by elimination, and ${m`R^2_{\text{par}} = 0.6 + (4/49)(14)/6 = ${f4(five.quad.R2)}`}.`),
    h3('So, in which cases?'),
    el('ul', {}, [
      el('li', { html: `<strong>Points exactly on a line</strong>: ${m`e = 0`}, so ${m`\hat c = 0`} and both ${m`R^2`} are 1.` }),
      el('li', { html: `<strong>Residuals with no parabolic pattern</strong>: ${m`\sum e_i q_i = 0`} exactly. Possible, but a coincidence of the data, not something to expect.` }),
      el('li', { html: `<strong>Real data from a true line plus noise</strong>: ${m`\hat c`} is small but never exactly 0, so ${m`R^2_{\text{par}}`} is a little above ${m`r^2`}. On average it takes ${m`1/(n-2)`} of what the line left unexplained (simulated: 0.026 for ${m`n = 40`}, theory 1/38 = 0.026) ${MEAS}. That gain is the parabola fitting noise.` }),
    ]),
    p(`In correlation language the bridge reads ${m`R^2_{\text{par}} = r^2 + (1 - r^2)\,\rho^2`}, with ${m`\rho`} the <em>partial</em> correlation of ${m`y`} and ${m`x^2`} once ${m`x`} is accounted for: the parabola adds the part of ${m`x^2`} that ${m`x`} could not say.`),
    h3('Watch it: drag the curvature κ in the dock'),
    el('p', { class: 'small', html: `How to read the plot: the generated data ${m`y = 1 + 0.5x + \kappa (x-5)^2 + \sigma Z`} for every ${m`\kappa`} from −0.5 to 0.5 (same noise each time); teal the line’s ${m`R^2 = r^2`}, orange the parabola’s; the dashed line is the ${m`\kappa`} in the dock.` }),
    status,
    figure(chart, null),
    legend([['line', LINE, 'r² (the line)'], ['line', PARA, 'R² of the parabola']]),
    bars,
    explain([
      `The two curves touch only near ${m`\kappa = 0`}, where the data are a line; even there the orange stays a hair above, the noise that the parabola fits. As ${m`|\kappa|`} grows the line explains less and less (the curvature is centred at ${m`x = 5`}, so a line cannot see it, as ${m`r`} could not see ${m`y = x^2`} in hw09), while the parabola keeps everything but the noise.`,
      `Raise the noise ${m`\sigma`}: both curves drop, because noise is variation no fit can explain. Lower it to 0: the parabola’s ${m`R^2`} is 1 for every ${m`\kappa`}.`,
    ]),
  ]);
}

/* ---------- 4 · two cautions ---------- */

function cautionsCard(d, c) {
  const n = d.x.length;
  return card('Two cautions', [
    h3('A higher R² is not a better model'),
    p(`${m`R^2`} can only rise when a term is added, even a useless one. The <strong>adjusted</strong> ${m`R^2`} divides each sum of squares by its degrees of freedom, so an added term must earn its place:`),
    disp(`\\bar R^2 = 1 - (1 - R^2)\\, \\frac{n - 1}{n - p - 1}`),
    symbols([['p', 'the number of terms besides the intercept: 1 for the line, 2 for the parabola'], ['n', `the number of points (here ${n})`]]),
    p(`On ${d.name}: line ${m`\bar R^2 = ${f3(adjustedR2(c.line.R2, n, 1))}`}, parabola ${m`\bar R^2 = ${f3(adjustedR2(c.quad.R2, n, 2))}`}${n > 3 ? (adjustedR2(c.quad.R2, n, 2) > adjustedR2(c.line.R2, n, 1) ? ': the bend is worth its extra coefficient.' : ': the bend does not pay for its extra coefficient.') : '.'}`),
    h3('Without an intercept, none of this holds'),
    p(`If the fit is forced through the origin (${m`a = 0`}), the derivative in ${m`a`} is gone, ${m`\sum e_i`} need not be 0, the cross term stays, and ${m`\text{SST} = \text{SSR} + \text{SSE}`}, ${m`R^2 = r^2`} and ${m`R^2 = \operatorname{corr}(y, \hat y)^2`} all fail; ${m`1 - \text{SSE}/\text{SST}`} can even be negative.`),
  ]);
}

startPage({
  shell: hw10Shell('r-squared.html'),
  sticky: STICKY,
  memory: MEMORY,
  preserve: true,
  render: (api) => {
    const inputs = readInputs(api.state), reg = readRegression(api.state);
    let error = inputs.error ?? reg.error;
    dock({ ...inputs, error }, api.update, OWN, reg);
    if (error) { hooks.onLive = null; return [rejected(error)]; }
    const d = dataFor(reg, inputs.seed);
    error = invalidReason(d.x, d.y);
    if (error) { hooks.onLive = null; dock({ ...inputs, error }, api.update, OWN, reg); return [rejected(error)]; }
    const c = compareFits(d.x, d.y), sym = symmetric(), sc = compareFits(sym.x, sym.y);
    return [
      abstract({
        question: 'What does R² measure for a parabola, and when is it the square of Pearson’s r?',
        findings: [
          `<strong>For any least-squares fit with an intercept</strong>, ${m`\text{SST} = \text{SSR} + \text{SSE}`} (the residuals are orthogonal to the model) and ${m`R^2 = \text{SSR}/\text{SST}`} is the share of variation explained.`,
          `<strong>Line</strong>: ${m`R^2 = r^2`}. <strong>Parabola</strong>: ${m`R^2 = \operatorname{corr}(y, \hat y)^2 \ge r^2`}, a squared correlation of ${m`y`} with the fit, not with ${m`x`}; on ${m`y = x^2`} it is ${f3(sc.quad.R2)} while ${m`r^2 = 0`}.`,
          `<strong>Equal exactly when</strong> ${m`\hat c = 0`}: ${m`R^2_{\text{par}} = r^2 + \hat c^{\,2} \sum q_i^2 / \text{SST}`}, with ${m`q`} the part of ${m`x^2`} that ${m`x`} does not explain.`,
          `<strong>With noise</strong> the parabola always gains a little (on average ${m`1/(n-2)`} of what is left); the adjusted ${m`R^2`} charges for the extra term.`,
        ],
        sections: [['definition', 'R², for any least-squares fit'], ['changes', 'What changes from the line'], ['condition', 'When does the parabola’s R² equal r²?'], ['cautions', 'Two cautions']],
      }),
      anchor('definition', definitionCard(d, c)), anchor('changes', changesCard(inputs.seed)), anchor('condition', conditionCard(reg, inputs.seed)), anchor('cautions', cautionsCard(d, c)),
    ];
  },
});
