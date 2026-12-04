/* home-page.js — the hw09 home page: the abstract, the honesty note, the exercise and where each part
   is answered, the whole homework in one picture (a cloud with its two regression lines crossing at the
   centre, and the check r² = b_yx · b_xy on it), and the pages in reading order. No dock: the cloud is
   drawn from the default seed. */

import { el, pageLink, pageList } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { m, M } from '../../../assets/js/ui/math.js';
import { table as dataTable } from '../../../assets/js/ui/lab.js';
import { summary, geometricCheck, angleBetween, regressionLines } from '../core/bivariate.js';
import { bivariateNormal, ANSCOMBE } from '../core/datasets.js';
import { DEFAULTS } from './inputs.js';
import { abstract, anchor, legend, cloudPlot, YX, XY, INK, p, h3 } from './widgets.js';
import { hw09Shell, PAGES, STICKY, MEMORY, NOTICE } from './shell.js';

const link = (href, text) => pageLink(PAGES, href, text);
const f3 = (v) => v.toFixed(3);

function exercise() {
  return el('div', { class: 'card' }, [
    el('h2', { text: 'The exercise' }),
    el('ol', { class: 'steps' }, [
      el('li', { html: 'Explore the concept of <strong>correlation</strong> and its relationship with <strong>regression</strong>.' }),
      el('li', { html: `Solve the regression problem to find ${m`a`} and ${m`b`}.` }),
      el('li', { html: `Given any dataset of two variables, compute <strong>both regression lines</strong>, and verify that ${m`r`} is equal to the geometric average of the regression coefficients.` }),
      el('li', { html: 'Prove that <strong>independence implies uncorrelation</strong>.' }),
    ]),
    h3('Where each part is answered'),
    dataTable(['page', 'question'], [
      [el('span', { html: link('correlation.html', 'Correlation') }), 'what correlation measures, and what it misses'],
      [el('span', { html: link('regression.html', 'Least squares') }), 'least squares: a and b, and the slope as r in standard units'],
      [el('span', { html: link('two-lines.html', 'Two lines') }), 'both lines on any data set; r as the geometric mean of the slopes'],
      [el('span', { html: link('independence.html', 'Independence') }), 'independence ⇒ uncorrelated, and why not the converse'],
      [el('span', { html: link('nature.html', 'Nature') }), 'the same lines in nature and in the sky'],
    ], 'words prose wrap'),
  ]);
}

/* ---------- the overview: one cloud, two lines ---------- */

const RHO = 0.6, N = 150;

function overview() {
  const d = bivariateNormal({ n: N, rho: RHO, seed: DEFAULTS.seed, mx: 50, my: 50, sx: 10, sy: 10 });
  const s = summary(d.x, d.y), L = regressionLines(s), g = geometricCheck(s);
  return el('div', { class: 'card' }, [
    el('h2', { text: 'The whole homework in one picture' }),
    el('div', { class: 'cols' }, [
      el('div', {}, [
        cloudPlot({ x: d.x, y: d.y, xTitle: 'x', yTitle: 'y', label: `a cloud of ${N} points with r = ${f3(s.r)} and its two regression lines, crossing at the centre` }),
        legend([['dot', INK, `${N} points (generated, ρ = ${RHO})`], ['line', YX, `y on x: slope ${f3(L.yOnX.b)}`], ['line', XY, `x on y: ${f3(L.xOnY.b)} in x per unit of y`]]),
      ]),
      el('div', {}, [
        h3('Two questions, two lines'),
        p(`Predicting ${m`y`} from ${m`x`} minimises the <em>vertical</em> distances to the line; predicting ${m`x`} from ${m`y`} minimises the <em>horizontal</em> ones. Both lines pass through the centre ${m`(\bar x, \bar y)`}, and they open like scissors: the weaker the correlation, the wider the angle (here ${angleBetween(s).toFixed(1)}°).`),
        h3('One number ties them together'),
        el('div', { html: M`b_{yx} \cdot b_{xy} = \frac{s_{xy}}{s_x^2} \cdot \frac{s_{xy}}{s_y^2} = r^2` }),
        p(`Here ${m`${f3(g.byx)} \times ${f3(g.bxy)} = ${f3(g.product)}`}, and ${m`\sqrt{${f3(g.product)}} = ${f3(g.root)}`} is exactly ${m`r = ${f3(g.r)}`} (to ${Math.abs(g.diff) < 1e-15 ? 'the last digit a computer keeps' : 'rounding'}).`),
      ]),
    ]),
    p(`The lines are not inverses of each other: each predicts <em>closer to its own mean</em> than a perfect line would (regression to the mean), and only when ${m`|r| = 1`} do they become one line. When ${m`r = 0`} they are horizontal and vertical: knowing ${m`x`} does not move the best linear guess of ${m`y`} at all, which is what independence guarantees, but not all it means.`),
  ]);
}

const a1 = summary(ANSCOMBE[0].x, ANSCOMBE[0].y);

startPage({
  shell: hw09Shell('index.html'),
  sticky: STICKY,
  memory: MEMORY,
  render: () => [
    abstract({
      question: 'What does a correlation coefficient measure, how is it tied to the line that best predicts one variable from another, and what does it say about independence?',
      findings: [
        `<strong>Correlation</strong> is the cosine of the angle between the two centred data vectors, so ${m`-1 \le r \le 1`}; it measures <em>linear</em> association only. Anscombe’s four data sets all have ${m`r = ${a1.r.toFixed(3)}`} and the same line, with four different shapes.`,
        `<strong>Least squares</strong>: setting both derivatives of ${m`\sum (y_i - a - b x_i)^2`} to zero gives ${m`b = s_{xy}/s_x^2`} and ${m`a = \bar y - b \bar x`}; equivalently ${m`b = r \, s_y / s_x`}.`,
        `<strong>Two lines</strong>: y on x and x on y; their slopes multiply to ${m`r^2`}, so ${m`r = \pm\sqrt{b_{yx} b_{xy}}`} on every data set, to rounding error.`,
        `<strong>Independence ⇒ uncorrelated</strong>, because ${m`E[XY] = E[X]\,E[Y]`} when the joint law factorises; the converse is false (${m`Y = X^2`} has ${m`r = 0`}).`,
      ],
      scope: 'homework',
      sections: [['exercise', 'The exercise'], ['overview', 'The whole homework in one picture'], ['pages', 'The pages']],
    }),
    el('p', { class: 'notice', text: NOTICE }),
    anchor('exercise', exercise()), anchor('overview', overview()), anchor('pages', pageList(PAGES)),
  ],
});
