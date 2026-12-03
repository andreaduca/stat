/* root-n-page.js — why √n. Errors as vectors (Pythagoras, the spiral of roots); variances add, and only √n keeps the
   sum on a fixed scale; what independence adds; E4 the spread of a mean for independent, correlated and Cauchy data,
   with the effective sample size; E5 the √n of inference: intervals, tests, sample sizes, posteriors. [[02 Why root n]], [[Effective sample size under
   correlation]]. */

import { el, field, pageLink } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { labPanel, section, table as dataTable } from '../../../assets/js/ui/lab.js';
import { plot } from '../../../assets/js/ui/plot.js';
import { m, M, svgTex } from '../../../assets/js/ui/math.js';
import { nice } from '../../../assets/js/ui/format.js';
import { show, onCommit, numberOr } from '../../../assets/js/ui/dock.js';

import { logGrid } from '../core/convergence.js';
import { scaledVariance, sumOfTwo, halfWidth, ar1VarMean, nEff, nEffApprox } from '../core/rootn.js';
import { betaSd, waldSe, normalPosterior } from '../core/bayes.js';

import { readInputs, dock, rejected } from './inputs.js';
import { legend, symbols, evidenceHtml, abstract, anchor, curve, getRun, pending, updatingFlag, card, p, h3, MUTED } from './widgets.js';
import { hw08Shell, PAGES, STICKY, MEMORY } from './shell.js';

const HW = 'hw08', A = 'var(--s1)', B = 'var(--s2)', C = 'var(--c-third)';
const T = evidenceHtml('T'), S = evidenceHtml('S');
const link = (href, text) => pageLink(PAGES, href, text);
const disp = (tex) => el('div', { class: 'eq', html: M`${tex}` });
const minus = (s) => String(s).replace('-', '−');

/* ---------- the dock: the correlation and the sample size of E4 ---------- */

function readPage(state) {
  const rho = numberOr(state.rho, 0.9), n = numberOr(state.n, 1000);
  let error = null;
  if (!(rho >= -0.9 && rho <= 0.99)) error = `the correlation ρ must be between −0.9 and 0.99 (got ${rho}).`;
  else if (!(Number.isInteger(n) && n >= 10 && n <= 100000)) error = `n must be an integer between 10 and 100 000 (got ${n}).`;
  return { rho, n, error };
}

const OWN = {
  id: 'rootn', label: 'this page (E4)',
  build(apply, later) {
    const rho = el('input', { type: 'number', class: 'num', min: -0.9, max: 0.99, step: 0.05, 'aria-label': 'correlation rho' });
    const n = el('input', { type: 'number', class: 'num', min: 10, max: 100000, step: 10, 'aria-label': 'sample size n' });
    onCommit(rho, () => apply({ rho: rho.value }), later);
    onCommit(n, () => apply({ n: n.value }), later);
    return { nodes: [el('div', { class: 'row' }, [field('correlation ρ', rho), field('n in the table', n)])], refresh(v) { show(rho, v.rho); show(n, v.n); } };
  },
  summary: (v) => `E4: ρ = ${minus(v.rho)}, n = ${nice(v.n)}`,
  notes: [
    '<strong>correlation ρ</strong>: between one observation and the next in the correlated series of E4 (0 = independent). Two observations k steps apart have correlation ρ to the power k.',
    '<strong>n in the table</strong>: the sample size used in the effective sample size table of E4.',
  ],
};

/* ---------- the picture: errors are vectors ---------- */

const SVG = 'http://www.w3.org/2000/svg';
const node = (tag, attrs = {}, text = null) => { const x = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(attrs)) x.setAttribute(k, v); if (text !== null) x.textContent = text; return x; };
const wrap = (svg) => el('div', { class: 'chart' }, [svg]);

/** The spiral of roots: each new unit error is perpendicular to the sum so far, so the lengths are 1, √2, √3, … */
function spiral(N = 16) {
  const s = node('svg', { viewBox: '0 0 440 330', role: 'img', class: 'vec', 'aria-label': `a spiral of ${N} right triangles: each new error of length one is perpendicular to the sum so far, whose length is the square root of the number of errors` });
  const u = 37, cx = 222, cy = 150, pts = [];
  let angle = 0;
  for (let k = 1; k <= N; k++) { pts.push([cx + u * Math.sqrt(k) * Math.cos(angle), cy - u * Math.sqrt(k) * Math.sin(angle)]); angle += Math.atan(1 / Math.sqrt(k)); }
  pts.forEach(([x, y], i) => {
    const square = [1, 4, 9, 16].includes(i + 1);
    s.append(node('line', { x1: cx, y1: cy, x2: x, y2: y, class: square ? 'sum big' : 'sum' }));
    if (i) s.append(node('line', { x1: pts[i - 1][0], y1: pts[i - 1][1], x2: x, y2: y, class: 'leg' }));
    if (square) {
      const len = Math.hypot(x - cx, y - cy), t = node('text', { x: x + (i ? 27 : 30) * (x - cx) / len, y: y + (20 * (y - cy)) / len + (i ? 5 : 3), 'text-anchor': 'middle', class: 'vlbl' });
      s.append(svgTex(t, `\\sqrt{${i + 1}} = ${Math.sqrt(i + 1)}`));
    }
  });
  s.append(node('line', { x1: cx, y1: cy, x2: pts[0][0], y2: pts[0][1], class: 'leg' }));
  return wrap(s);
}

/** Two errors of length 1 at the angle whose cosine is ρ, and their sum. */
function twoErrors(rho, title) {
  const s = node('svg', { viewBox: '0 0 220 104', role: 'img', class: 'vec', 'aria-label': `two errors of length one with correlation ${rho}; their sum has length ${sumOfTwo(rho).toFixed(2)}` });
  const u = 78, x0 = 24, y0 = 94, phi = Math.acos(rho);
  const x1 = x0 + u, x2 = x1 + u * Math.cos(phi), y2 = y0 - u * Math.sin(phi);
  s.append(node('line', { x1: x0, y1: y0, x2: x1, y2: y0, class: 'leg' }), node('line', { x1, y1: y0, x2, y2, class: 'leg' }), node('line', { x1: x0, y1: y0, x2, y2, class: 'sum big' }));
  return el('div', {}, [wrap(s), p(`${title}: the sum has size <strong>${sumOfTwo(rho).toFixed(2)}</strong>`, 'small')]);
}

function pythagoras() {
  return card('The picture: Pythagoras for random errors', [
    p(`Measure something twice: the two errors have typical size ${m`\sigma = 1`} each. What is the typical size of their sum? Not 2, because errors with random signs partly cancel. Write it out:`),
    disp('\\operatorname{Var}(X + Y) = \\operatorname{Var}(X) + \\operatorname{Var}(Y) + 2\\operatorname{Cov}(X, Y)'),
    symbols([
      ['X, Y', 'two errors, centred (mean 0)'], ['\\operatorname{Var}', `the average squared size; its square root is the standard deviation (SD), the typical size`],
      ['\\operatorname{Cov}(X, Y)', `the average of ${m`X \cdot Y`}: positive if they err together, 0 if uncorrelated`],
    ]),
    p(`This is the law of cosines. Centred random variables behave like vectors ${T}: the <strong>SD is the length</strong>, and the <strong>correlation is the cosine of the angle</strong>. Two errors of length 1:`),
    el('div', { class: 'cols three' }, [twoErrors(0.8, 'correlation 0.8, almost aligned'), twoErrors(0, 'correlation 0, perpendicular'), twoErrors(-0.8, 'correlation −0.8, almost opposite')]),
    legend([['line', B, 'the two errors, length 1'], ['line', A, 'their sum']]),
    el('div', { class: 'cols' }, [
      el('div', {}, [spiral()]),
      el('div', {}, [
        h3('Keep adding uncorrelated errors'),
        p(`Uncorrelated means perpendicular, so the covariance term is 0 and Pythagoras applies: ${m`1^2 + 1^2 = (\sqrt 2)^2`}. Each new error (orange) is perpendicular to the sum so far (teal), whatever has been added before. After ${m`n`} errors the sum has length`),
        disp('\\operatorname{SD}(S_n) = \\sqrt{\\sigma^2 + \\cdots + \\sigma^2} = \\sigma\\sqrt n'),
        p(`4 errors: 2. 16 errors: 4. 100 errors of size 1: <strong>10, not 100</strong>. The mean divides by ${m`n`}:`),
        disp('\\operatorname{SD}(\\bar X_n) = \\frac{\\sigma\\sqrt n}{n} = \\frac{\\sigma}{\\sqrt n}'),
        symbols([['S_n', `the sum ${m`X_1 + \cdots + X_n`}`], ['\\bar X_n', `the mean, ${m`S_n/n`}`], ['\\sigma', 'the SD of one error']]),
      ]),
    ]),
    p(`<strong>What was used?</strong> Only that the errors have a finite variance and are uncorrelated, two by two. Independence guarantees the second, but is more than needed ${T} (the next card says what it adds).`),
  ]);
}

/* ---------- why exactly √n ---------- */

function scaling() {
  const alphas = [[0.25, B], [0.5, A], [0.75, 'var(--m4)'], [1, C]];
  return card('Why exactly √n: the only scale that neither explodes nor vanishes', [
    el('div', { class: 'cols' }, [
      el('div', {}, [
        p(`Divide the sum by ${m`n^\alpha`} and look at its variance:`),
        disp('\\operatorname{Var}\\left(\\frac{S_n - n\\mu}{n^\\alpha}\\right) = \\frac{n\\sigma^2}{n^{2\\alpha}} = \\sigma^2\\, n^{1 - 2\\alpha}'),
        p(`With ${m`\alpha = 1`} it is the mean, whose variance vanishes (the law of large numbers: no shape left to see). With ${m`\alpha < \tfrac{1}{2}`} it explodes. Only ${m`\alpha = \tfrac{1}{2}`} keeps a fixed size, ${m`\sigma^2`}, for every ${m`n`}: that is where a limiting shape can appear, and it is why the CLT is written with ${m`\sqrt n\,(\bar X_n - \mu)`} (${link('convergence.html', 'Convergence')}).`),
      ]),
      el('div', {}, [
        plot({ x: { min: 1, max: 10000, log: true, title: 'n' }, y: { min: 1e-4, max: 1000, log: true, title: 'variance of the sum divided by nᵅ', ticks: [1e-4, 0.01, 1, 100] }, width: 420, height: 240,
          layers: alphas.map(([a, c]) => ({ type: 'line', points: [1, 10, 100, 1000, 10000].map((n) => [n, scaledVariance(n, a)]), color: c, label: `α = ${a}` })),
          label: 'the variance of the sum divided by n to the alpha: rising for alpha 0.25, flat for 0.5, falling for 0.75 and 1' }),
        legend(alphas.map(([a, c]) => ['line', c, a === 0.5 ? 'α = ½: stays' : a === 1 ? 'α = 1 (the mean): vanishes' : a < 0.5 ? `α = ${a}: explodes` : `α = ${a}: vanishes`])),
      ]),
    ]),
    h3('What independence adds'),
    p(`The size ${m`\sigma/\sqrt n`} needs only <strong>uncorrelated</strong> errors with a finite variance. The <strong>shape</strong>, the normal curve behind every “± 1.96”, needs more: independence, or something close to it. If one random instrument scales a whole sample (precise or bad, chosen once), the errors are still uncorrelated and ${m`\sigma/\sqrt n`} is still exact, but the mean is a mixture of two normals for every n, and a “95 %” interval covers 91.9 % ${T}.`),
  ]);
}

/* ---------- E4 · independent, correlated, Cauchy ---------- */

function e4(inputs, page, redraw) {
  const spec = { kind: 'spreadStudy', args: { seed: inputs.seed, rhos: [page.rho] } };
  const got = getRun(spec, redraw, 'spread');
  const rows = [...new Set([0, 0.5, 0.9, page.rho])].sort((a, b) => a - b);
  return labPanel({
    hw: HW, id: 'E4', title: 'E4 · When √n fails, or costs more', name: `E4-rho${page.rho}-seed${inputs.seed}`,
    question: 'How fast does the error of a mean shrink when the observations are independent, when each one resembles the one before, and when their variance is infinite?',
    steps: [
      `1 500 samples; at each n the spread of their means (SD; for Cauchy half the interquartile range, since a Cauchy mean has no SD). Both axes are logarithmic: a line of slope −½ is ${m`1/\sqrt n`};`,
      `orange: the correlated series ${m`X_t = \rho X_{t-1} + \sqrt{1 - \rho^2}\,\varepsilon_t`} with ρ = ${minus(page.rho)} (dock), each value with variance 1;`,
      'lines: theory; dots: simulation.',
    ],
    flag: updatingFlag(got), waiting: got.result ? null : pending(got, spec, redraw),
    view: got.result ? () => {
      const { ns, rhos, iid, ar1, cauchy } = got.result, rho = rhos[0];
      const grid = logGrid(1000, 40, 10);
      const eff = nEff(page.n, page.rho), worse = page.rho > 0;
      return {
        answer: { text: page.rho === 0
          ? 'With ρ = 0 the two series coincide: the correlated one is an independent one.'
          : `The correlated means ${page.rho > 0.9 ? 'bend down slowly: once n is much larger than the memory of the series, ' + nice(Math.round((1 + page.rho) / (1 - page.rho))) + ' steps here, their slope becomes −½' : 'reach the slope −½'} (<strong>the rate</strong> is kept), shifted ${worse ? 'up' : 'down'} (<strong>the constant</strong> is not): at ρ = ${minus(page.rho)}, ${nice(page.n)} observations are worth <strong>${eff < 1000 ? eff.toFixed(1) : nice(Math.round(eff))}</strong> independent ones. The Cauchy means do not shrink at all: the mean of ${nice(1000)} of them is no better than one.` },
        body: [
          plot({ x: { min: 10, max: 1000, log: true, title: 'n' }, y: { min: 0.005, max: 3, log: true, title: 'spread of the mean' }, width: 620, height: 270, layers: [
            { type: 'line', points: grid.map((n) => [n, 1 / Math.sqrt(n)]), color: A, label: 'independent: 1/√n' }, { type: 'points', points: ns.map((n, i) => [n, iid[i]]), color: A, label: 'simulated' },
            { type: 'line', points: grid.map((n) => [n, Math.sqrt(ar1VarMean(n, rho))]), color: B, label: `correlated, ρ = ${rho}` }, { type: 'points', points: ns.map((n, i) => [n, ar1[0][i]]), color: B, label: 'simulated' },
            { type: 'line', points: [[10, 1], [1000, 1]], color: C, label: 'Cauchy' }, { type: 'points', points: ns.map((n, i) => [n, cauchy[i]]), color: C, label: 'simulated' },
          ], label: 'the spread of the mean against n: independent and correlated data fall with slope minus one half, Cauchy stays flat at 1' }),
          legend([['line', A, 'independent'], ['line', B, `correlated, ρ = ${minus(rho)}`], ['line', C, 'Cauchy'], ['dot', MUTED, 'simulation']]),
          ...section(1, 'What correlation costs: the effective sample size', 'Adding up all the covariances gives the exact variance; the number of independent observations with the same precision is the effective sample size.').filter(Boolean),
          disp('\\operatorname{Var}(\\bar X_n) &= \\frac{\\sigma^2}{n}\\left[ 1 + 2\\sum_{k=1}^{n-1} (1 - k/n)\\,\\rho_k \\right] \\\\ n_{\\text{eff}} &= \\frac{\\sigma^2}{\\operatorname{Var}(\\bar X_n)} \\approx n\\,\\frac{1 - \\rho}{1 + \\rho}'),
          symbols([['\\rho_k', `the correlation between observations k steps apart; here ${m`\rho^k`}`], ['n - k', `the number of pairs at distance k, each counted twice in the sum: hence ${m`2(1 - k/n)`}`], ['n_{\\text{eff}}', 'effective sample size: independent observations with the same precision']]),
          dataTable(['ρ', `exact ${m`n_{\text{eff}}`} for n = ${nice(page.n)}`, 'approximation', 'error, against independent'], rows.map((r) => [
            minus(r), nEff(page.n, r) < 1000 ? nEff(page.n, r).toFixed(1) : nice(Math.round(nEff(page.n, r))), nEffApprox(page.n, r) < 1000 ? nEffApprox(page.n, r).toFixed(1) : nice(Math.round(nEffApprox(page.n, r))),
            `× ${Math.sqrt(page.n / nEff(page.n, r)).toFixed(2)}`,
          ])),
        ],
        rows: ns.map((n, i) => ({ n, iid: iid[i], iidTheory: 1 / Math.sqrt(n), correlated: ar1[0][i], correlatedTheory: Math.sqrt(ar1VarMean(n, rho)), cauchyHalfIqr: cauchy[i] })),
        summary: { seed: inputs.seed, rho, n: page.n, nEff: eff, nEffApprox: nEffApprox(page.n, page.rho) },
      };
    } : null,
    why: `a reported error bar σ/√n assumes independence. With positive correlation it is too small by the factor in the last column: the data look more precise than they are (${'<a href="../hw07/theory.html">HW7, “the error bars lie”</a>'}).`,
    notes: [`Heavy tails change the rate: the mean of Cauchy values is again standard Cauchy for every n ${T}, so averaging does not help; long-range correlation makes the error shrink like ${m`n^{H-1}`}, slower than ${m`1/\sqrt n`} ${S}.`],
  });
}

/* ---------- E5 · √n in inference ---------- */

function e5() {
  const p0 = 0.35, grid = logGrid(10000, 60, 20), kOf = (n) => p0 * n;
  const sigma = 40, n1 = 100, n2 = 400;
  const cell = (html) => el('span', { html });
  const post = normalPosterior({ mu0: 200, tau: 50, sigma, n: n1, xbar: 150 });
  return labPanel({
    hw: HW, id: 'E5', title: 'E5 · The same √n in every tool of inference', name: 'E5',
    question: 'Where does the √n of the previous cards reappear when we estimate, test, plan an experiment, or update a belief?',
    steps: [
      'left: the half-width of a 95 % interval for a mean (σ = 40) against n; the two marked points are n and 4n;',
      'table: the same √n in a test, a sample-size plan and a Bayesian posterior.',
    ],
    view: () => ({
      answer: { text: `<strong>Four times the data, half the error</strong>: ± ${halfWidth(n1, sigma).toFixed(2)} at n = ${n1}, ± ${halfWidth(n2, sigma).toFixed(2)} at n = ${n2}. With much data the Bayesian posterior has the same √n: for a rate observed at 0.35 in 2 000 trials, posterior SD ${betaSd(1, 1, kOf(2000), 2000).toFixed(4)}, frequentist standard error ${waldSe(p0, 2000).toFixed(4)}.` },
      body: [
        el('div', {}, [
          el('div', {}, [
            ...section(1, 'An interval: 4× the data for 2× the precision').filter(Boolean),
            plot({ x: { min: 0, max: 1000, title: 'n' }, y: { min: 0, max: 18, title: 'half-width of the 95 % interval' }, width: 420, height: 230, layers: [
              { type: 'line', points: curve((n) => halfWidth(n, sigma), 20, 1000), color: A, label: 'half-width' },
              { type: 'points', points: [[n1, halfWidth(n1, sigma)], [n2, halfWidth(n2, sigma)]], color: B, r: 5, label: 'n and 4n' },
            ], label: 'the half-width of a 95 percent interval against n: 7.84 at 100, 3.92 at 400' }),
            legend([['line', A, '1.96 σ/√n'], ['dot', B, `n = ${n1} and n = ${n2}`]]),
          ]),
        ]),
        ...section(2, 'Where √n appears', `In numbers: σ = ${sigma}, n = ${n1}, observed mean 150.`).filter(Boolean),
        dataTable(['tool', 'formula', `n = ${n1}`, `n = ${n2}`], [
          ['standard error', cell(m`\sigma/\sqrt n`), (sigma / Math.sqrt(n1)).toFixed(2), (sigma / Math.sqrt(n2)).toFixed(2)],
          ['95 % interval', cell(m`\bar x \pm 1.96\,\sigma/\sqrt n`), `± ${halfWidth(n1, sigma).toFixed(2)}`, `± ${halfWidth(n2, sigma).toFixed(2)}`],
          ['test of μ = 140', cell(m`z = \sqrt n\,(\bar x - 140)/\sigma`), `z = ${((10 * Math.sqrt(n1)) / sigma).toFixed(1)}`, `z = ${((10 * Math.sqrt(n2)) / sigma).toFixed(1)}`],
          ['posterior of a mean', cell(m`1/\tau_n^2 = 1/\tau^2 + n/\sigma^2`), `SD ${post.sd.toFixed(2)}`, `SD ${normalPosterior({ mu0: 200, tau: 50, sigma, n: n2, xbar: 150 }).sd.toFixed(2)}`],
        ], 'prose'),
        p(`The last row is the Bayesian √n: <strong>precisions add</strong> (${m`1/\text{variance}`}), as variances add for sums; the prior here has SD τ = 50, so after ${n1} observations it is almost forgotten. In the test row, z grows like √n for a fixed effect, so a large enough sample finds any effect significant, however small: read the size of the effect next to it. To plan an experiment, solve the interval for n: ${m`n = (1.96\,\sigma/h)^2`} gives ${nice(Math.ceil((1.959964 * sigma / 2) ** 2))} observations for a half-width h = 2 and ${nice(Math.ceil((1.959964 * sigma) ** 2))}, four times as many, for h = 1.`, 'small'),
      ],
      summary: { halfWidth: { [n1]: halfWidth(n1, sigma), [n2]: halfWidth(n2, sigma) }, se2000: waldSe(p0, 2000), posteriorSd2000: betaSd(1, 1, kOf(2000), 2000) },
    }),
    why: 'the price of precision is quadratic: one more correct digit costs a hundred times more data. Better measurements (a smaller σ) or a better design usually beat a larger sample.',
  });
}

startPage({
  shell: hw08Shell('root-n.html'),
  sticky: STICKY,
  memory: MEMORY,
  preserve: true,
  render: (api) => {
    const inputs = readInputs(api.state), page = readPage(api.state);
    const error = inputs.error ?? page.error;
    dock({ ...inputs, error }, api.update, OWN, page);
    if (error) return [rejected(error)];
    const redraw = () => api.draw();
    return [
      abstract({
        question: 'Why does √n appear in so many theorems, what has independence to do with it, and when does it fail?',
        findings: [
          '<strong>Variances add, standard deviations do not</strong>: uncorrelated errors are perpendicular, so n of them of size σ have a sum of size σ√n, and their mean has error σ/√n (Pythagoras).',
          '<strong>Uncorrelated is enough for the size, independence for the shape</strong> of the error: without it the √n can hold and the normal curve fail.',
          '<strong>Correlation keeps the rate and costs data</strong>: at ρ = 0.9, 1 000 observations are worth 53. <strong>Cauchy data gain nothing</strong> from averaging.',
          '<strong>In inference</strong> √n is in every interval, test and posterior: half the error costs four times the data.',
        ],
        sections: [['pythagoras', 'Pythagoras for random errors'], ['scaling', 'Why exactly √n'], ['E4', 'E4 · correlation and heavy tails'], ['E5', 'E5 · √n in inference']],
      }),
      anchor('pythagoras', pythagoras()), anchor('scaling', scaling()), anchor('E4', e4(inputs, page, redraw)), anchor('E5', e5()),
    ];
  },
});
