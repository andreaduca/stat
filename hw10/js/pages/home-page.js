/* home-page.js — the hw10 home page: the abstract, the honesty note, the two exercises and where each
   part is answered, the whole homework in one picture (one simulated path of the process, its arrivals
   and gaps; hw09's five points with the line and the parabola, and their R²), and the pages in reading
   order. No dock: the path is drawn from the default seed and rate. */

import { el, pageLink, pageList } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { m, M } from '../../../assets/js/ui/math.js';
import { plot, curve } from '../../../assets/js/ui/plot.js';
import { table as dataTable } from '../../../assets/js/ui/lab.js';
import { simulatePath } from '../core/poisson.js';
import { compareFits } from '../core/polyfit.js';
import { FIVE, ANSCOMBE_II, symmetric } from '../core/datasets.js';
import { DEFAULTS } from './inputs.js';
import { abstract, anchor, legend, SIM, LINE, PARA, INK, p, h3 } from './widgets.js';
import { hw10Shell, PAGES, STICKY, MEMORY, NOTICE } from './shell.js';

const link = (href, text) => pageLink(PAGES, href, text);
const f2 = (v) => v.toFixed(2), f3 = (v) => v.toFixed(3);

function exercise() {
  return el('div', { class: 'card' }, [
    el('h2', { text: 'The exercise' }),
    el('ol', { class: 'steps' }, [
      el('li', { html: `Simulate a <strong>Poisson process</strong> with rate ${m`\lambda`}. Determine the empirical distributions of the <strong>arrival times</strong> and <strong>interarrival times</strong>, compare them with the corresponding theoretical distributions, and prove the theoretical results.` }),
      el('li', { html: `Perform the regression exercise using a <strong>parabola</strong> instead of a straight line. Discuss the coefficient of determination ${m`R^2`}, highlighting the differences from the linear case and examining whether, and under what conditions, it coincides with the square of the Pearson correlation coefficient.` }),
    ]),
    h3('Where each part is answered'),
    dataTable(['page', 'question'], [
      [el('span', { html: link('interarrival.html', 'Interarrival times') }), 'simulate the process; the gaps against the exponential law, with the proof'],
      [el('span', { html: link('arrivals.html', 'Arrival times') }), 'the n-th arrival against the Erlang (Gamma) law, with the proof'],
      [el('span', { html: link('parabola.html', 'Parabola') }), 'least squares with a parabola: the normal equations, solved'],
      [el('span', { html: link('r-squared.html', 'R²') }), 'R² of the line and of the parabola; when it equals r²'],
      [el('span', { html: link('nature.html', 'Nature and privacy') }), 'the same laws in decay, randomness, anonymity and falling bodies'],
    ], 'words prose wrap'),
  ]);
}

/* ---------- the overview: one path, one parabola ---------- */

const N_ARR = 12;

function pathPicture() {
  const lambda = DEFAULTS.lambda;
  const { gaps, arrivals } = simulatePath({ seed: DEFAULTS.seed, lambda, n: N_ARR });
  const end = arrivals[N_ARR - 1] * 1.04;
  const stairs = [[0, 0], ...Array.from(arrivals, (t, i) => [t, i + 1]), [end, N_ARR]];
  let longest = 0;
  for (let i = 1; i < N_ARR; i++) if (gaps[i] > gaps[longest]) longest = i;
  return el('div', {}, [
    plot({
      x: { min: 0, max: end, title: 'time t' }, y: { min: -0.9, max: N_ARR + 0.5, title: 'N(t)' },
      layers: [
        { type: 'step', points: stairs, color: SIM, label: 'N(t)' },
        { type: 'points', points: Array.from(arrivals, (t) => [t, 0]), color: INK, r: 3.5, label: 'arrival', hover: false },
      ],
      width: 460, height: 260,
      label: `one simulated path of a Poisson process with rate ${lambda}: the count N(t) climbs by one at each of ${N_ARR} arrivals`,
    }),
    legend([['line', SIM, 'N(t), arrivals counted up to time t'], ['dot', INK, `the arrival times S₁ … S${N_ARR === 12 ? '₁₂' : N_ARR}`]]),
    p(`Rate ${m`\lambda = ${lambda}`} per unit of time, so ${m`1/\lambda = ${f2(1 / lambda)}`} between arrivals on average. On this path the gaps go from ${f2(Math.min(...gaps))} to ${f2(gaps[longest])}: short gaps are the most common, long ones rare. The 12th arrival comes at ${m`S_{12} = ${f2(arrivals[N_ARR - 1])}`}, against an average of ${m`12/\lambda = ${f2(N_ARR / lambda)}`}.`),
  ]);
}

function fitPicture(c) {
  const xr = [0.5, 5.5], yr = [1, 6.5];
  return el('div', {}, [
    plot({
      x: { min: xr[0], max: xr[1], title: 'x' }, y: { min: yr[0], max: yr[1], title: 'y' },
      layers: [
        { type: 'line', points: [[xr[0], c.line.a + c.line.b * xr[0]], [xr[1], c.line.a + c.line.b * xr[1]]], color: LINE, label: 'line', hover: false },
        { type: 'line', points: curve((x) => c.quad.a + c.quad.b * x + c.quad.c * x * x, xr[0], xr[1], 80), color: PARA, label: 'parabola', hover: false },
        { type: 'points', points: FIVE.x.map((x, i) => [x, FIVE.y[i]]), color: INK, r: 4.5, label: 'data' },
      ],
      width: 460, height: 260,
      label: 'five points with the least-squares line and the least-squares parabola',
    }),
    legend([['dot', INK, 'hw09’s five points'], ['line', LINE, `line, R² = ${f3(c.line.R2)}`], ['line', PARA, `parabola, R² = ${f3(c.quad.R2)}`]]),
    p(`The same five points as hw09. The line explains ${m`R^2 = r^2 = ${f2(c.line.R2)}`} of the variation of ${m`y`}; the parabola, which can bend, explains ${f2(c.quad.R2)}. It can never explain less, because the line is the parabola with ${m`c = 0`}.`),
  ]);
}

function overview(c) {
  return el('div', { class: 'card' }, [
    el('h2', { text: 'The whole homework in one picture' }),
    el('div', { class: 'cols' }, [
      el('div', {}, [h3('Exercise 1: arrivals at random'), pathPicture()]),
      el('div', {}, [h3('Exercise 2: a line or a parabola'), fitPicture(c)]),
    ]),
    p(`Two laws are proved, both from one fact, ${m`N(t) \sim \text{Poisson}(\lambda t)`}, the number of arrivals in ${m`[0, t]`}. The gaps are exponential, and the ${m`n`}-th arrival is Erlang:`),
    el('div', { html: M`P(T_1 > t) &= P(N(t) = 0) = e^{-\lambda t} \\ P(S_n \le t) &= P(N(t) \ge n)` }),
    p(`For the regression, the parabola’s ${m`R^2`} is the square of the correlation between ${m`y`} and the fitted ${m`\hat y`}. It equals Pearson’s ${m`r^2`} only when the fitted ${m`\hat c`} is exactly 0, when ${m`x^2`} adds nothing that ${m`x`} did not already say.`),
  ]);
}

const five = compareFits(FIVE.x, FIVE.y), ans = compareFits(ANSCOMBE_II.x, ANSCOMBE_II.y);
const sym = symmetric(), sy = compareFits(sym.x, sym.y);

startPage({
  shell: hw10Shell('index.html'),
  sticky: STICKY,
  memory: MEMORY,
  render: () => [
    abstract({
      question: 'How are the arrivals of a Poisson process spread in time, and how much more of the data does a parabola explain than a line?',
      findings: [
        `<strong>Interarrival times</strong> are independent and exponential, ${m`T_n \sim \text{Exp}(\lambda)`}, mean ${m`1/\lambda`}: no arrival in ${m`[0, t]`} has probability ${m`e^{-\lambda t}`}, and after each arrival the process starts afresh. The simulation is built from the definition, so the exponential law comes out of it instead of being put in.`,
        `<strong>Arrival times</strong> are Erlang, ${m`S_n \sim \text{Gamma}(n, \lambda)`}, mean ${m`n/\lambda`}, variance ${m`n/\lambda^2`}, because the ${m`n`}-th arrival has come by time ${m`t`} exactly when ${m`N(t) \ge n`}.`,
        `<strong>The parabola</strong> comes from three normal equations instead of two. On hw09’s five points, ${m`R^2`} rises from ${f3(five.line.R2)} to ${f3(five.quad.R2)}; on Anscombe’s set II from ${f3(ans.line.R2)} to ${f3(ans.quad.R2)}.`,
        `<strong>R² = r²</strong> holds for the line and fails for the parabola unless ${m`\hat c = 0`}. On ${m`y = x^2`} with symmetric ${m`x`}, ${m`r = ${Math.abs(sy.line.r) < 1e-12 ? 0 : f3(sy.line.r)}`} yet the parabola’s ${m`R^2 = ${f3(sy.quad.R2)}`}.`,
      ],
      scope: 'homework',
      sections: [['exercise', 'The exercise'], ['overview', 'The whole homework in one picture'], ['pages', 'The pages']],
    }),
    el('p', { class: 'notice', text: NOTICE }),
    anchor('exercise', exercise()), anchor('overview', overview(five)), anchor('pages', pageList(PAGES)),
  ],
});
