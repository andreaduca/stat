/* regression-page.js — the regression problem solved. The objective S(a, b); the two derivatives set to
   zero, giving a = ȳ − b x̄ and b = s_xy / s_x²; a worked example of five points by hand; a slope slider
   (in the dock) that turns a trial line about the centre and shows its squared residuals and S(b); the
   link with correlation (b = r s_y / s_x, the slope in standard units is r: regression to the mean);
   and R² = r², the share of the variance the line explains. */

import { el, field, pageLink, explain } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { table as dataTable } from '../../../assets/js/ui/lab.js';
import { plot, curve } from '../../../assets/js/ui/plot.js';
import { m, M } from '../../../assets/js/ui/math.js';
import { show, numberOr, setValue } from '../../../assets/js/ui/dock.js';

import { summary, leastSquares, sseAlongSlope, standardise } from '../core/bivariate.js';
import { bivariateNormal } from '../core/datasets.js';

import { readInputs, dock, rejected } from './inputs.js';
import { frame, svgNode } from '../../../assets/js/ui/frame.js';
import { legend, symbols, evidenceHtml, abstract, anchor, card, p, h3, YX, INK, MUTED } from './widgets.js';
import { hw09Shell, PAGES, STICKY, MEMORY } from './shell.js';

const T = evidenceHtml('T'), S = evidenceHtml('S');
const link = (href, text) => pageLink(PAGES, href, text);
const disp = (tex) => el('div', { class: 'eq', html: M`${tex}` });
const minus = (v) => String(v).replace('-', '−');
const f2 = (v) => minus((Math.abs(v) < 5e-3 ? 0 : v).toFixed(2)), f3 = (v) => minus(v.toFixed(3));

/** The five points worked by hand (small integers, so every step can be checked on paper). */
const W = { x: [1, 2, 3, 4, 5], y: [2, 4, 5, 4, 5] };
const WS = summary(W.x, W.y), WL = leastSquares(W.x, W.y);
const B_MIN = -0.6, B_MAX = 1.8;
const STRIP = 'var(--c-third)';   // the averages of y in strips: neither line's colour

/* ---------- the dock: the trial slope ---------- */

function readPage(state) {
  const b = numberOr(state.b, 0);
  const error = b >= B_MIN && b <= B_MAX ? null : `the trial slope b must be between ${minus(B_MIN)} and ${B_MAX} (got ${b}).`;
  return { b, error };
}

/* a drag must not rebuild the page: only the trial card is redrawn, through this hook */
let onSlope = () => {};
const OWN = {
  id: 'slope', label: 'this page',
  build(apply) {
    const out = el('span', { class: 'eq' });
    const slider = el('input', {
      type: 'range', min: B_MIN, max: B_MAX, step: 0.02, 'aria-label': 'trial slope b',
      oninput: (e) => { const b = Number(e.target.value); out.textContent = `b = ${f2(b)}`; setValue('slope', { b }); onSlope(b); },
      onchange: (e) => apply({ b: e.target.value }),
    });
    return {
      nodes: [el('div', { class: 'row' }, [field('trial slope b', slider), out])],
      refresh(v) { show(slider, v.b); out.textContent = `b = ${f2(v.b)}`; },
    };
  },
  summary: (v) => `trial b = ${f2(v.b)}`,
  notes: ['<strong>trial slope b</strong>: turns the trial line of “Find the minimum yourself” about the centre (x̄, ȳ), with the intercept kept at its best value a = ȳ − b x̄. Drag it and watch the squares and S(b).'],
};

/* ---------- 1 · the problem ---------- */

function problemCard() {
  return card('The problem', [
    p(`Given ${m`n`} points ${m`(x_i, y_i)`}, find the line ${m`\hat y = a + b\,x`} that predicts ${m`y`} from ${m`x`} best. Each point misses the line by its <strong>residual</strong> ${m`e_i = y_i - a - b\,x_i`}, measured vertically, because it is ${m`y`} we predict. “Best” means the smallest sum of squared residuals:`),
    disp('S(a, b) = \\sum_{i=1}^{n} \\left(y_i - a - b\\,x_i\\right)^2'),
    symbols([
      ['a', 'the intercept: the prediction at x = 0'],
      ['b', `the slope: how much ${m`\hat y`} changes when ${m`x`} grows by 1`],
      ['e_i', 'the residual of point i: positive above the line, negative below'],
    ]),
    p(`<strong>Why squares?</strong> They make ${m`S`} a smooth bowl, so calculus finds its bottom in closed form; a large miss costs more than two small ones; and the answer is unique. It is the same choice that makes the mean the best single guess: ${m`\sum (y_i - c)^2`} is smallest at ${m`c = \bar y`}.`),
  ]);
}

/* ---------- 2 · solving for a and b ---------- */

function solveCard() {
  const dx = W.x.map((v) => v - WS.mx), dy = W.y.map((v) => v - WS.my);
  const rows = W.x.map((v, i) => [String(v), String(W.y[i]), minus(dx[i]), minus(dy[i]), minus(dx[i] * dy[i]), String(dx[i] ** 2)]);
  rows.push([`Σ ${W.x.reduce((a, v) => a + v, 0)}`, String(W.y.reduce((a, v) => a + v, 0)), '0', '0', el('strong', { text: String(WS.Sxy) }), el('strong', { text: String(WS.Sxx) })]);
  return card('Solving for a and b', [
    el('div', { class: 'cols' }, [
      el('div', {}, [
        h3('Step 1 · the derivative in a'),
        disp('\\frac{\\partial S}{\\partial a} &= -2\\sum_{i=1}^{n} (y_i - a - b\\,x_i) = 0 \\\\ &\\Rightarrow\\; n\\bar y = n a + b\\, n \\bar x'),
        disp('a = \\bar y - b\\,\\bar x'),
        p(`The residuals add up to zero, and the line passes through the <strong>centre</strong> ${m`(\bar x, \bar y)`}.`),
      ]),
      el('div', {}, [
        h3('Step 2 · the derivative in b'),
        disp('\\frac{\\partial S}{\\partial b} = -2\\sum_{i=1}^{n} x_i\\,(y_i - a - b\\,x_i) = 0'),
        p(`Put ${m`a = \bar y - b\bar x`} inside: ${m`y_i - a - b x_i = (y_i - \bar y) - b(x_i - \bar x)`}. These terms add up to 0, so ${m`\bar x`} times them adds 0 and ${m`x_i`} can become ${m`x_i - \bar x`}:`),
        disp('\\sum (x_i - \\bar x)(y_i - \\bar y) - b \\sum (x_i - \\bar x)^2 = 0'),
      ]),
    ]),
    el('div', { class: 'inset' }, [
      h3('The solution'),
      disp('b = \\frac{\\sum (x_i - \\bar x)(y_i - \\bar y)}{\\sum (x_i - \\bar x)^2} = \\frac{s_{xy}}{s_x^2}'),
      disp('a = \\bar y - b\\,\\bar x'),
      symbols([['s_{xy}', 'the covariance of x and y'], ['s_x^2', 'the variance of x (both divided by n, which cancels)']]),
    ]),
    p(`<strong>Is it a minimum?</strong> ${T} ${m`S`} is a quadratic in ${m`(a, b)`} with second derivatives ${m`S_{aa} = 2n`}, ${m`S_{bb} = 2\sum x_i^2`} and ${m`S_{ab} = 2\sum x_i`}. Since ${m`S_{aa} > 0`} and ${m`S_{aa}S_{bb} - S_{ab}^2 = 4n\sum (x_i - \bar x)^2 > 0`}, ${m`S`} is a bowl with a single bottom, as long as the ${m`x_i`} are not all equal (then no slope is defined).`),
    h3('By hand: five points'),
    dataTable([m`x_i`, m`y_i`, m`x_i - \bar x`, m`y_i - \bar y`, 'product', 'square'], rows, 'tight'),
    p(`${m`\bar x = 15/5 = 3`}, ${m`\bar y = 20/5 = 4`}. So ${m`b = ${WS.Sxy}/${WS.Sxx} = ${WL.b.toFixed(1)}`} and ${m`a = 4 - ${WL.b.toFixed(1)} \cdot 3 = ${WL.a.toFixed(1)}`}: the line is ${m`\hat y = ${WL.a.toFixed(1)} + ${WL.b.toFixed(1)}\,x`}.`),
  ]);
}

/* ---------- 3 · find the minimum yourself ---------- */

function trialFigure(b) {
  const F = frame({ xr: [0, 6], yr: [0, 7.5], width: 400, height: 300, label: `the five points, the trial line with slope ${f2(b)} through the centre, and the squares of its residuals` });
  const a = WS.my - b * WS.mx, line = (x) => a + b * x;
  W.x.forEach((xv, i) => {
    const e = W.y[i] - line(xv), side = Math.abs(e) * F.unitY;
    F.layer.append(svgNode('rect', { x: F.X(xv), y: Math.min(F.Y(W.y[i]), F.Y(line(xv))), width: side, height: side, class: 'sq pos' }));
    F.layer.append(svgNode('line', { x1: F.X(xv), x2: F.X(xv), y1: F.Y(W.y[i]), y2: F.Y(line(xv)), class: 'res' }));
  });
  F.layer.append(svgNode('line', { x1: F.X(0), x2: F.X(6), y1: F.Y(WL.a), y2: F.Y(WL.a + WL.b * 6), class: 'best' }));
  F.layer.append(svgNode('line', { x1: F.X(0), x2: F.X(6), y1: F.Y(a), y2: F.Y(a + b * 6), class: 'trial' }));
  W.x.forEach((xv, i) => F.layer.append(svgNode('circle', { cx: F.X(xv), cy: F.Y(W.y[i]), r: 4, class: 'pt' })));
  F.layer.append(svgNode('circle', { cx: F.X(WS.mx), cy: F.Y(WS.my), r: 6, class: 'centre' }));
  return F.wrap;
}

function sseFigure(b) {
  const Sb = sseAlongSlope(WS, b), Smin = sseAlongSlope(WS, WL.b);
  return plot({
    x: { min: B_MIN, max: B_MAX, title: 'slope b' }, y: { min: 0, max: 16, title: 'S(b), sum of the squares' }, width: 400, height: 300,
    layers: [
      { type: 'line', points: curve((t) => sseAlongSlope(WS, t), B_MIN, B_MAX, 120), color: INK, label: 'S(b)' },
      { type: 'vline', at: WL.b, color: YX, text: `b̂ = ${WL.b.toFixed(1)}` },
      { type: 'points', points: [[WL.b, Smin]], color: YX, r: 5, label: 'minimum' },
      { type: 'points', points: [[b, Sb]], color: INK, r: 6, hollow: true, label: 'trial line' },
    ],
    label: `the sum of squares against the slope: a parabola with its bottom ${Smin.toFixed(2)} at b = ${WL.b}; the trial slope ${f2(b)} gives ${Sb.toFixed(2)}`,
  });
}

function trialCard(b0) {
  const left = el('div'), right = el('div'), status = p('', 'trial-status');
  const draw = (b) => {
    left.replaceChildren(trialFigure(b));
    right.replaceChildren(sseFigure(b));
    const Sb = sseAlongSlope(WS, b), Smin = sseAlongSlope(WS, WL.b);
    status.innerHTML = `Trial ${m`b = ${f2(b)}`}, ${m`a = ${f2(WS.my - b * WS.mx)}`}: ${m`S = ${Sb.toFixed(2)}`}. ${Math.abs(b - WL.b) < 0.011 ? '<strong>This is the bottom</strong>: no other line through the five points has a smaller sum of squares.' : `The bottom is ${m`S = ${Smin.toFixed(2)}`} at ${m`b = ${WL.b.toFixed(1)}`}, ${Sb > Smin ? `${(Sb - Smin).toFixed(2)} lower` : ''}.`}`;
  };
  draw(b0);
  onSlope = draw;
  return card('Find the minimum yourself', [
    p(`Drag <strong>trial slope b</strong> in the dock. The trial line turns about the centre (Step 1 says the best line passes there); each residual becomes a square, and ${m`S`} is their total area.`),
    el('div', { class: 'cols' }, [
      el('div', {}, [left, legend([['dot', INK, 'the five points'], ['line', INK, 'trial line'], ['dash', YX, 'best line ŷ = 2.2 + 0.6 x'], ['bar', YX, 'squared residuals']])]),
      el('div', {}, [right, legend([['line', INK, 'S along the slope, with a = ȳ − b x̄'], ['dot', YX, 'the minimum'], ['dot', INK, 'the trial line (hollow)']])]),
    ]),
    status,
    p(`With ${m`a`} kept at its best value, ${m`S(b) = S_{yy} - 2b\,S_{xy} + b^2 S_{xx}`} is a parabola: its bottom is where its derivative ${m`2(b\,S_{xx} - S_{xy})`} is zero, the same ${m`b = S_{xy}/S_{xx}`} as Step 2. At ${m`b = 0`} the line is flat at ${m`\bar y`} and ${m`S = S_{yy} = ${WS.Syy}`}: the error of ignoring ${m`x`}.`, 'small'),
  ]);
}

/* ---------- 4 · the link with correlation ---------- */

function strips(zx, zy, width = 0.5, minCount = 12) {
  const out = [];
  for (let lo = -3; lo < 3; lo += width) {
    let s = 0, k = 0;
    zx.forEach((v, i) => { if (v >= lo && v < lo + width) { s += zy[i]; k++; } });
    if (k >= minCount) out.push([lo + width / 2, s / k]);
  }
  return out;
}

function correlationCard(seed) {
  const d = bivariateNormal({ n: 600, rho: 0.5, seed }), zx = standardise(d.x), zy = standardise(d.y), s = summary(zx, zy);
  const lim = 3.2;
  return card('The link with correlation: the slope is r in standard units', [
    p(`Divide the top and bottom of ${m`b`} by ${m`s_x s_y`}:`),
    disp('b = \\frac{s_{xy}}{s_x^2} = \\frac{s_{xy}}{s_x s_y}\\cdot\\frac{s_y}{s_x} = r\\,\\frac{s_y}{s_x}'),
    p('so, measuring both variables in standard units,'),
    disp('\\frac{\\hat y - \\bar y}{s_y} = r\\,\\frac{x - \\bar x}{s_x}'),
    symbols([['r\\,s_y/s_x', `the slope is ${m`r`}, converted from y-units per x-unit`], ['(x - \\bar x)/s_x', 'x in standard units (a z-score); the same for y']]),
    p(`In standard units the slope <em>is</em> ${m`r`}. Since ${m`|r| \le 1`}, a point ${m`k`} standard deviations from the mean in ${m`x`} is predicted only ${m`r\,k`} from the mean in ${m`y`}: <strong>regression to the mean</strong>. Galton named it in 1886, from the heights of parents and children ${S}: tall parents have children who are tall, but on average less tall than they are (his data are on the ${link('nature.html', 'Nature')} page).`),
    el('div', { class: 'cols' }, [
      el('div', {}, [
        plot({
          x: { min: -lim, max: lim, title: 'x in standard units' }, y: { min: -lim, max: lim, title: 'y in standard units' }, width: 400, height: 320,
          layers: [
            { type: 'points', points: zx.map((v, i) => [v, zy[i]]), color: MUTED, r: 1.8, hover: false },
            { type: 'line', points: [[-lim, -lim], [lim, lim]], color: INK, dash: true, label: 'SD line, slope 1', hover: false },
            { type: 'line', points: [[-lim, -lim * s.r], [lim, lim * s.r]], color: YX, label: `regression line, slope r`, hover: false },
            { type: 'points', points: strips(zx, zy), color: STRIP, r: 5, label: 'average y in the strip' },
          ],
          label: `600 points in standard units with r = ${f3(s.r)}: the averages of y in vertical strips follow the regression line of slope r, not the diagonal of slope 1`,
        }),
        legend([['dot', MUTED, `600 points, r = ${f3(s.r)}`], ['dash', INK, 'the SD line, slope 1'], ['line', YX, 'the regression line, slope r'], ['dot', STRIP, 'average of y in each strip of width ½']]),
      ]),
      el('div', {}, [
        h3('How to read it'),
        el('ol', { class: 'steps' }, [
          el('li', { html: `The cloud leans along the dashed diagonal: that line, the “SD line”, is where the eye puts the trend.` }),
          el('li', { html: `Cut the cloud into vertical strips and average ${m`y`} in each (purple dots): the averages lie on the flatter teal line, of slope ${m`r = ${f2(s.r)}`}.` }),
          el('li', { html: 'The regression line is the line of averages: it is the best prediction, and it is flatter than the cloud.' }),
        ]),
        p(`Nothing pulls the points back: the effect is in the selection. Among people with a high ${m`x`}, some are high because of luck that does not carry over to ${m`y`}. It works in both directions, which is why there are ${link('two-lines.html', 'two regression lines')}.`, 'small'),
      ]),
    ]),
  ]);
}

/* ---------- 5 · how much the line explains ---------- */

function explainedCard() {
  const Smin = sseAlongSlope(WS, WL.b), R2 = 1 - Smin / WS.Syy;
  return card('How much does the line explain? R² = r²', [
    p(`Put ${m`b = S_{xy}/S_{xx}`} into the parabola: the smallest sum of squares is`),
    disp('S_{\\min} &= S_{yy} - \\frac{S_{xy}^2}{S_{xx}} = S_{yy}\\,(1 - r^2) \\\\ R^2 &= 1 - \\frac{S_{\\min}}{S_{yy}} = r^2'),
    symbols([['S_{yy}', `${m`\sum (y_i - \bar y)^2`}: the total variation of ${m`y`}, the error of the flat line at ${m`\bar y`}`], ['R^2', 'the share of that variation the line removes']]),
    el('div', { class: 'split', role: 'img', 'aria-label': `explained ${(100 * R2).toFixed(0)} percent, left over ${(100 * (1 - R2)).toFixed(0)} percent` }, [
      el('span', { class: 's-exp', style: `flex: ${R2}`, html: `<b>explained ${(100 * R2).toFixed(0)} %</b>` }),
      el('span', { class: 's-res', style: `flex: ${1 - R2}`, html: `<b>left over ${(100 * (1 - R2)).toFixed(0)} %</b>` }),
    ]),
    p(`For the five points: ${m`S_{yy} = ${WS.Syy}`}, ${m`S_{\min} = ${Smin.toFixed(1)}`}, so ${m`R^2 = 1 - ${Smin.toFixed(1)}/${WS.Syy} = ${R2.toFixed(2)}`}, and indeed ${m`r = ${WS.Sxy}/\sqrt{${WS.Sxx} \cdot ${WS.Syy}} = ${f3(WS.r)}`}, ${m`r^2 = ${(WS.r ** 2).toFixed(2)}`}. ${T} This is why ${m`r = 0.5`} is weak: the line removes only a quarter of the variation.`),
    explain([
      `The split is exact: ${m`\sum (y_i - \bar y)^2 = \sum (\hat y_i - \bar y)^2 + \sum (y_i - \hat y_i)^2`}, total = explained + left over. The cross term vanishes because the residuals add to zero and are uncorrelated with ${m`x`}: the two conditions of Steps 1 and 2.`,
      `Correlation is symmetric (${m`r_{xy} = r_{yx}`}); regression is not. The line that predicts ${m`x`} from ${m`y`} minimises horizontal residuals and is a different line: the ${link('two-lines.html', 'Two lines')} page draws both.`,
    ], 'Why the split is exact, and what is not symmetric'),
  ]);
}

startPage({
  shell: hw09Shell('regression.html'),
  sticky: STICKY,
  memory: MEMORY,
  preserve: true,
  render: (api) => {
    const inputs = readInputs(api.state), page = readPage(api.state);
    const error = inputs.error ?? page.error;
    dock({ ...inputs, error }, api.update, OWN, { b: page.b });
    if (error) { onSlope = () => {}; return [rejected(error)]; }
    return [
      abstract({
        question: 'Which line predicts y from x best, how are a and b found, and what has it to do with correlation?',
        findings: [
          `Minimising ${m`S(a, b) = \sum (y_i - a - b x_i)^2`}: setting both derivatives to zero gives ${m`a = \bar y - b\bar x`} (the line passes through the centre) and ${m`b = s_{xy}/s_x^2`}. For the five points of the example, ${m`\hat y = 2.2 + 0.6\,x`}.`,
          `${m`S`} is a bowl with a single bottom: drag the slope and watch the squares shrink to 2.40 and grow again.`,
          `${m`b = r\,s_y/s_x`}: in standard units the slope is ${m`r`}, so predictions sit closer to the mean than the data (regression to the mean).`,
          `${m`R^2 = r^2`}: the line removes the share ${m`r^2`} of the variation of ${m`y`} (60 % in the example).`,
        ],
        sections: [['problem', 'The problem'], ['solve', 'Solving for a and b'], ['trial', 'Find the minimum yourself'], ['link', 'The link with correlation'], ['r2', 'How much does the line explain?']],
      }),
      anchor('problem', problemCard()), anchor('solve', solveCard()), anchor('trial', trialCard(page.b)), anchor('link', correlationCard(inputs.seed)), anchor('r2', explainedCard()),
    ];
  },
});
