/* independence-page.js — independence implies uncorrelation. The two definitions; the proof (discrete and
   continuous: under a product law the double sum splits); the proof followed on a joint table; the converse
   fails (Y = X² on a table, a parabola and a circle with r ≈ 0); what each notion guarantees, and the two
   cases where uncorrelated does imply independent (jointly normal, two-valued variables). */

import { el, pageLink, explain } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { table as dataTable } from '../../../assets/js/ui/lab.js';
import { m, M } from '../../../assets/js/ui/math.js';

import { summary, jointMoments } from '../core/bivariate.js';
import { JOINT_INDEPENDENT, JOINT_DEPENDENT, bivariateNormal } from '../core/datasets.js';
import { SeededRng } from '../../../assets/js/core/rng.js';
import { normal } from '../../../assets/js/core/samplers.js';

import { readInputs, dock, rejected } from './inputs.js';
import { legend, symbols, evidenceHtml, abstract, anchor, cloudPlot, card, p, h3, YX, XY, INK } from './widgets.js';
import { hw09Shell, PAGES, STICKY, MEMORY } from './shell.js';

const T = evidenceHtml('T');
const link = (href, text) => pageLink(PAGES, href, text);
const disp = (tex) => el('div', { class: 'eq', html: M`${tex}` });
const minus = (v) => String(v).replace(/^-/, '−');

/** A probability as a fraction p/q with a small denominator (all of this page's tables have one), written on one line so it stays legible in a table. */
function frac(v) {
  if (Math.abs(v) < 1e-12) return '0';
  for (let q = 1; q <= 72; q++) {
    const pn = Math.round(v * q);
    if (Math.abs(v * q - pn) < 1e-9) return q === 1 ? minus(String(pn)) : `${pn < 0 ? '-' : ''}${Math.abs(pn)}/${q}`;
  }
  return v.toFixed(4);
}
const fm = (v) => el('span', { html: m`${frac(v)}` });

/* ---------- 1 · the two definitions ---------- */

function definitionsCard() {
  return card('Two definitions', [
    el('div', { class: 'cols' }, [
      el('div', {}, [
        h3('Independent'),
        p(`Knowing ${m`X`} changes nothing about ${m`Y`}: the joint law is the product of the two marginal laws, in <em>every</em> cell.`),
        disp('P(X = x,\\ Y = y) &= P(X = x)\\,P(Y = y) \\\\ & \\text{for all } x, y'),
        p(`With densities: ${m`f(x, y) = f_X(x)\,f_Y(y)`}. In general: ${m`P(X \in A, Y \in B) = P(X \in A)\,P(Y \in B)`} for all sets ${m`A, B`}.`, 'small'),
      ]),
      el('div', {}, [
        h3('Uncorrelated'),
        p(`One number vanishes: the covariance, the population version of the average signed rectangle (${link('correlation.html', 'Correlation')}).`),
        disp('\\operatorname{Cov}(X, Y) &= E[(X - \\mu_X)(Y - \\mu_Y)] \\\\ &= E[XY] - E[X]\\,E[Y] = 0'),
        p(`Expand the product: ${m`E[XY] - \mu_X E[Y] - \mu_Y E[X] + \mu_X \mu_Y = E[XY] - \mu_X \mu_Y`}. So uncorrelated means ${m`E[XY] = E[X]\,E[Y]`}.`, 'small'),
      ]),
    ]),
    symbols([['E[\\cdot]', `the expectation, the probability-weighted average`], ['\\mu_X, \\mu_Y', `the means ${m`E[X]`}, ${m`E[Y]`}`], ['\\rho', `${m`\operatorname{Cov}(X, Y)/(\sigma_X \sigma_Y)`}, the population correlation; it is 0 exactly when the covariance is`]]),
    p('The first condition is about a whole table of probabilities; the second about a single average. That already suggests which way the implication goes.'),
  ]);
}

/* ---------- 2 · the proof ---------- */

function jointTable(t, withProducts) {
  const J = jointMoments(t);
  const head = [`${m`x`} \\ ${m`y`}`, ...t.ys.map((y) => m`${minus(y)}`), 'total'];
  const rows = t.xs.map((x, i) => [
    el('span', { html: m`${minus(x)}` }),
    ...t.ys.map((_, j) => {
      const v = t.p[i][j], prod = J.px[i] * J.py[j], same = Math.abs(v - prod) < 1e-12;
      return el('span', { class: withProducts && !same ? 'cell-bad' : null, html: withProducts ? `${m`${frac(v)}`}<br><span class="muted">${same ? '=' : '≠'} ${m`${frac(prod)}`} ${same ? '✓' : '✗'}</span>` : m`${frac(v)}` });
    }),
    fm(J.px[i]),
  ]);
  rows.push([el('span', { text: 'total' }), ...J.py.map(fm), el('span', { text: '1' })]);
  return dataTable(head, rows, 'joint');
}

function proofCard() {
  const J = jointMoments(JOINT_INDEPENDENT), t = JOINT_INDEPENDENT;
  const terms = [];
  t.xs.forEach((x, i) => t.ys.forEach((y, j) => { if (x * y !== 0) terms.push(`${x}\\cdot ${y}\\cdot ${frac(t.p[i][j])}`); }));
  return card('The proof: independence ⇒ uncorrelated', [
    el('div', { class: 'inset' }, [
      p(`<strong>Theorem.</strong> ${T} If ${m`X`} and ${m`Y`} are independent and have finite means, then ${m`E[XY] = E[X]\,E[Y]`}, so ${m`\operatorname{Cov}(X, Y) = 0`}; if their variances are finite and positive, also ${m`\rho = 0`}.`),
    ]),
    el('div', { class: 'cols' }, [
      el('div', {}, [
        h3('Discrete variables'),
        disp('E[XY] &= \\sum_x \\sum_y x\\,y\\,P(X = x, Y = y) \\\\ &= \\sum_x \\sum_y x\\,y\\,P(X = x)\\,P(Y = y) \\\\ &= \\sum_x x\\,P(X = x) \\cdot \\sum_y y\\,P(Y = y) \\\\ &= E[X]\\,E[Y]'),
        el('ol', { class: 'steps small' }, [
          el('li', { html: 'the definition of the expectation of a function of the pair;' }),
          el('li', { html: '<strong>independence</strong>: each weight is a product;' }),
          el('li', { html: `the double sum splits: for fixed ${m`x`}, ${m`x\,P(X = x)`} comes out of the inner sum;` }),
          el('li', { html: 'the definition of each mean. ∎' }),
        ]),
      ]),
      el('div', {}, [
        h3('Continuous variables'),
        disp('E[XY] &= \\int\\!\\!\\int x\\,y\\,f(x, y)\\,dx\\,dy \\\\ &= \\int\\!\\!\\int x\\,y\\,f_X(x)\\,f_Y(y)\\,dx\\,dy \\\\ &= \\int x\\,f_X(x)\\,dx \\int y\\,f_Y(y)\\,dy \\\\ &= E[X]\\,E[Y]'),
        p(`The same four steps with integrals. Splitting the double integral (Fubini) is allowed because the same computation with ${m`|x|`} and ${m`|y|`} gives ${m`E|X|\,E|Y| < \infty`}: that is where finite means are needed.`, 'small'),
      ]),
    ]),
    h3('The proof on a table'),
    p(`Here ${m`X \in \{0, 1, 2\}`} and ${m`Y \in \{1, 2\}`}. Under each cell, the product of its row and column totals: every cell equals it.`),
    jointTable(t, true),
    p(`${m`E[XY] = ${terms.join(' + ')} = ${frac(J.EXY)}`}, and ${m`E[X]\,E[Y] = ${frac(J.EX)} \cdot ${frac(J.EY)} = ${frac(J.EX * J.EY)}`}. Equal, so ${m`\operatorname{Cov} = 0`}.`),
    explain([
      `More is true ${T}: for independent ${m`X, Y`} and <em>any</em> functions ${m`g, h`} with finite expectations, ${m`E[g(X)\,h(Y)] = E[g(X)]\,E[h(Y)]`}, by the same splitting. The covariance checks this only for ${m`g(x) = x`}, ${m`h(y) = y`}: independence is a statement about all functions, uncorrelation about one.`,
      `A sample of independent pairs does not have ${m`r = 0`} exactly: the theorem is about the population. For ${m`n`} independent pairs the sample ${m`r`} scatters around 0 with a standard deviation of about ${m`1/\sqrt n`}.`,
    ], 'More than the covariance'),
  ]);
}

/* ---------- 3 · the converse fails ---------- */

function circle(n, seed) {
  const rng = new SeededRng(seed), x = [], y = [];
  for (let i = 0; i < n; i++) { const a = 2 * Math.PI * rng.float(); x.push(Math.cos(a)); y.push(Math.sin(a)); }
  return { x, y };
}

function converseCard(seed) {
  const J = jointMoments(JOINT_DEPENDENT);
  const rng = new SeededRng(seed + 7), px = [], py = [];
  for (let i = 0; i < 400; i++) { const z = normal(rng); px.push(z); py.push(z * z); }
  const c = circle(400, seed + 8);
  const sp = summary(px, py), sc = summary(c.x, c.y);
  return card('The converse is false: uncorrelated, yet dependent', [
    p(`Take ${m`X`} equally likely to be −1, 0 or 1, and ${m`Y = X^2`}. Knowing ${m`X`} fixes ${m`Y`}: they could not be more dependent.`),
    jointTable(JOINT_DEPENDENT, true),
    p(`Cells and products disagree (≠, ✗), yet ${m`E[XY] = E[X^3] = (-1)\cdot\tfrac{1}{3} + 0 + 1\cdot\tfrac{1}{3} = 0`} and ${m`E[X] = 0`}, so ${m`\operatorname{Cov}(X, Y) = 0 - 0 \cdot ${frac(J.EY)} = 0`}. The positive and the negative rectangles cancel by symmetry. And ${m`P(Y = 0 \mid X = 0) = 1`}, while ${m`P(Y = 0) = \tfrac{1}{3}`}: knowing ${m`X`} changes everything.`),
    el('div', { class: 'cols' }, [
      el('figure', { class: 'mini' }, [
        cloudPlot({ x: px, y: py, width: 330, height: 300, r: 2.2, xTitle: 'x, normal', yTitle: 'y = x²', label: `400 points on the parabola y = x squared, r = ${sp.r.toFixed(3)}` }),
        el('figcaption', { html: `${m`Y = X^2`}, ${m`X`} standard normal: ${m`r = ${minus(sp.r.toFixed(3))}`}. Population: ${m`\operatorname{Cov} = E[X^3] = 0`}.` }),
      ]),
      el('figure', { class: 'mini' }, [
        cloudPlot({ x: c.x, y: c.y, width: 330, height: 300, r: 2.2, xTitle: 'x = cos θ', yTitle: 'y = sin θ', xr: [-1.3, 1.3], yr: [-1.25, 1.25], label: `400 points on a circle, r = ${sc.r.toFixed(3)}` }),
        el('figcaption', { html: `A circle, angle uniform: ${m`r = ${minus(sc.r.toFixed(3))}`}. Given ${m`x`}, ${m`y = \pm\sqrt{1 - x^2}`}.` }),
      ]),
    ]),
    legend([['dot', INK, '400 points (seeded)'], ['line', YX, 'y on x'], ['line', XY, 'x on y']]),
    p(`In both clouds the two ${link('two-lines.html', 'regression lines')} are flat and upright, as for independent data: the best <em>straight-line</em> prediction of ${m`y`} ignores ${m`x`}. Yet the points lie on a curve. Correlation measures the linear part of a dependence only.`),
  ]);
}

/* ---------- 4 · what each notion guarantees ---------- */

function summaryCard(seed) {
  const d = bivariateNormal({ n: 1000, rho: 0, seed: seed + 9 }), s = summary(d.x, d.y);
  return card('What each notion guarantees', [
    el('div', { class: 'cols' }, [
      el('div', { class: 'inset' }, [
        h3('Independent'),
        el('ul', {}, [
          el('li', { text: 'the joint law is the product of the margins, in every cell;' }),
          el('li', { html: `${m`E[g(X)\,h(Y)] = E[g(X)]\,E[h(Y)]`} for <em>all</em> functions ${m`g, h`};` }),
          el('li', { html: `knowing ${m`X`} never changes the law of ${m`Y`};` }),
          el('li', { text: 'so also uncorrelated: the population regression lines are horizontal and vertical.' }),
        ]),
      ]),
      el('div', { class: 'inset' }, [
        h3('Uncorrelated'),
        el('ul', {}, [
          el('li', { html: `one equation, ${m`E[XY] = E[X]\,E[Y]`};` }),
          el('li', { html: `the same split, but only for ${m`g(x) = x`}, ${m`h(y) = y`};` }),
          el('li', { html: `knowing ${m`X`} may change everything (${m`Y = X^2`});` }),
          el('li', { text: 'it says only that the best straight line through the cloud is flat.' }),
        ]),
      ]),
    ]),
    h3('When uncorrelated does imply independent'),
    el('ul', {}, [
      el('li', { html: `<strong>Jointly normal pairs</strong> ${T}: the bivariate normal density with ${m`\rho = 0`} is a product of two normal densities, so for them uncorrelated and independent are the same. That is why “uncorrelated” is often read as “independent”, and why the reading fails outside the normal world.` }),
      el('li', { html: `<strong>Two-valued variables</strong> ${T}: for ${m`X, Y \in \{0, 1\}`}, ${m`\operatorname{Cov} = P(X = 1, Y = 1) - P(X = 1)\,P(Y = 1)`}. If it is 0, the cell (1, 1) is the product of its margins, and the other three cells follow from the margins by subtraction, so all four factorise.` }),
    ]),
    p(`A sample check: 1 000 pairs drawn independently (seed ${seed}) give ${m`r = ${minus(s.r.toFixed(3))}`}, within ${m`1/\sqrt{1000} \approx 0.032`} of 0: chance, not correlation.`, 'small'),
  ]);
}

startPage({
  shell: hw09Shell('independence.html'),
  sticky: STICKY,
  memory: MEMORY,
  preserve: true,
  render: (api) => {
    const inputs = readInputs(api.state);
    dock(inputs, api.update);
    if (inputs.error) return [rejected(inputs.error)];
    return [
      abstract({
        question: 'Why are independent variables always uncorrelated, and why does the converse fail?',
        findings: [
          `Independence makes every probability a product, so the double sum (or integral) for ${m`E[XY]`} splits into ${m`E[X]\,E[Y]`}: the covariance is 0. The proof needs only finite means.`,
          `On a table: ${m`E[XY] = \tfrac{4}{3} = 1 \cdot \tfrac{4}{3}`}.`,
          `The converse fails: ${m`Y = X^2`} with ${m`X`} symmetric, or points on a circle, have covariance 0 although ${m`X`} determines ${m`Y`} (up to a sign).`,
          `Uncorrelated implies independent only in special cases: jointly normal pairs, two-valued variables.`,
        ],
        sections: [['definitions', 'Two definitions'], ['proof', 'The proof'], ['converse', 'The converse is false'], ['guarantees', 'What each notion guarantees']],
      }),
      anchor('definitions', definitionsCard()), anchor('proof', proofCard()), anchor('converse', converseCard(inputs.seed)), anchor('guarantees', summaryCard(inputs.seed)),
    ];
  },
});
