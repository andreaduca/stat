/* home-page.js — the hw11 home page: the abstract, the honesty note, the three exercises and where each part
   is answered, the whole homework in one picture (one path of BM, GBM and OU on the same shocks; the
   multinomial count against its Poisson limit; an exponential tail under Markov's bound), and the pages in
   reading order. No dock: the paths are drawn from the default seed and parameters. */

import { el, pageLink, pageList } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { m, M } from '../../../assets/js/ui/math.js';
import { plot, curve } from '../../../assets/js/ui/plot.js';
import { table as dataTable } from '../../../assets/js/ui/lab.js';
import { poissonPmf } from '../../../assets/js/core/stats.js';
import { simulate, gbmMoments, ouMoments } from '../core/processes.js';
import { marginalPmf, tvDistance } from '../core/multinomial.js';
import { LAWS, markov } from '../core/inequalities.js';
import { DEFAULTS } from './inputs.js';
import { abstract, anchor, legend, pathPoints, GBM, OU, BM, SIM, THEORY, p, h3 } from './widgets.js';
import { hw11Shell, PAGES, STICKY, MEMORY, NOTICE } from './shell.js';

const link = (href, text) => pageLink(PAGES, href, text);
const f2 = (v) => v.toFixed(2), f3 = (v) => v.toFixed(3);
const P = DEFAULTS.process, L = DEFAULTS.limit;

function exercise() {
  return el('div', { class: 'card' }, [
    el('h2', { text: 'The exercise' }),
    el('ol', { class: 'steps' }, [
      el('li', { html: 'Modify the previous simulation to generate (1) <strong>Geometric Brownian Motion</strong> and (2) <strong>mean-reverting (Ornstein–Uhlenbeck)</strong> processes, and compare their trajectories.' }),
      el('li', { html: `Show that the <strong>Poisson distribution</strong> is the limiting distribution of the <strong>multinomial</strong> distribution as ${m`n \to \infty`}, while keeping ${m`\lambda`} fixed.` }),
      el('li', { html: 'Prove <strong>Markov’s</strong> and <strong>Chebyshev’s</strong> inequalities, optionally extending the argument to continuous distributions.' }),
    ]),
    h3('Where each part is answered'),
    dataTable(['page', 'question'], [
      [el('span', { html: link('processes.html', 'GBM and OU') }), 'the random walk of hw04 becomes Brownian motion; one line changed gives GBM, another gives OU'],
      [el('span', { html: link('compare.html', 'Comparing the paths') }), 'mean, spread, the law at the end and the memory of each, measured against the exact formulas'],
      [el('span', { html: link('poisson-limit.html', 'The Poisson limit') }), 'multinomial → independent Poissons: the proof and the distance against n'],
      [el('span', { html: link('inequalities.html', 'Markov and Chebyshev') }), 'the proofs, for sums and for integrals; when they are equalities; how loose they are'],
      [el('span', { html: link('nature.html', 'Nature, universe, geometry') }), 'the same laws in atoms, particles, oceans, populations, bombs and high-dimensional spheres'],
    ], 'words prose wrap'),
  ]);
}

/* ---------- the overview: three small pictures ---------- */

function pathsPicture(run) {
  const t = run.t, T = P.T;
  const ys = [...run.shown.bm[0], ...run.shown.gbm[0], ...run.shown.ou[0]];
  const lo = Math.min(0, ...ys), hi = Math.max(...ys) * 1.05;
  return el('div', {}, [
    plot({
      x: { min: 0, max: T, title: 'time t' }, y: { min: lo, max: hi, title: 'value' },
      layers: [
        { type: 'hline', at: P.m, color: OU, dash: true, text: `m = ${P.m}`, anchor: 'start' },
        { type: 'line', points: pathPoints(t, run.shown.bm[0]), color: BM, thin: true, label: 'BM', hover: false },
        { type: 'line', points: pathPoints(t, run.shown.gbm[0]), color: GBM, label: 'GBM' },
        { type: 'line', points: pathPoints(t, run.shown.ou[0]), color: OU, label: 'OU' },
      ],
      width: 340, height: 230,
      label: 'one path each of Brownian motion, Geometric Brownian Motion and the Ornstein–Uhlenbeck process, driven by the same random shocks',
    }),
    legend([['line', BM, 'Brownian motion'], ['line', GBM, 'GBM'], ['line', OU, 'OU']]),
    p(`Same shocks, three rules. GBM’s steps grow with its level; OU is pulled back to ${m`m = ${P.m}`} and wanders within about ${m`\pm ${f2(Math.sqrt(ouMoments(P, 1e9).stationaryVariance))}`} of it.`),
  ]);
}

function limitPicture() {
  const n = L.n, lam = L.l1, K = 9;
  return el('div', {}, [
    plot({
      x: { min: -0.6, max: K + 0.6, title: 'count a' }, y: { min: 0, max: 0.32, title: 'probability' },
      layers: [
        { type: 'bars', bars: Array.from({ length: K + 1 }, (_, a) => [a - 0.4, a + 0.4, marginalPmf(n, lam, a)]), color: SIM, label: `binomial, n = ${n}` },
        { type: 'points', points: Array.from({ length: K + 1 }, (_, a) => [a, poissonPmf(a, lam)]), color: THEORY, r: 4, label: 'Poisson' },
      ],
      width: 340, height: 230,
      label: `the count of one rare outcome in ${n} trials against the Poisson law with mean ${lam}`,
    }),
    legend([['bar', SIM, `count in n = ${n} trials, p = ${lam}/${n}`], ['dot', THEORY, `Poisson(${lam})`]]),
    p(`Already at ${m`n = ${n}`} the bars almost reach the dots; the largest error in any probability is ${f3(tvDistance(n, L.l1, L.l2).marginal)}, and it halves each time ${m`n`} doubles.`),
  ]);
}

function boundPicture() {
  const law = LAWS.exponential;
  return el('div', {}, [
    plot({
      x: { min: 0.5, max: 6, title: 'a' }, y: { min: 0, max: 1, title: 'P(X ≥ a)' },
      layers: [
        { type: 'line', points: curve((a) => markov(1, a), 0.5, 6, 120), color: THEORY, dash: true, label: 'Markov E X / a' },
        { type: 'line', points: curve(law.tail, 0.5, 6, 120), color: SIM, label: 'exact tail' },
      ],
      width: 340, height: 230,
      label: 'the tail of an exponential law with mean 1 under Markov’s bound 1/a',
    }),
    legend([['line', SIM, 'exact tail of Exponential(1)'], ['dash', THEORY, 'Markov’s bound E X / a']]),
    p(`Knowing only ${m`\mathrm{E}X = 1`}, Markov promises ${m`P(X \ge 3) \le ${f3(1 / 3)}`}; the exponential’s true tail is ${f3(law.tail(3))}. The bound is loose for this law, but some law reaches it.`),
  ]);
}

function overview(run) {
  return el('div', { class: 'card' }, [
    el('h2', { text: 'The whole homework in one picture' }),
    el('div', { class: 'cols three' }, [
      el('div', {}, [h3('Exercise 1: growth or a pull back'), pathsPicture(run)]),
      el('div', {}, [h3('Exercise 2: rare events become Poisson'), limitPicture()]),
      el('div', {}, [h3('Exercise 3: a tail from the mean alone'), boundPicture()]),
    ]),
    p(`Each exercise is one idea in one line. The two processes, driven by the same noise ${m`\sigma\,dW`}:`),
    el('div', { html: M`dS &= \mu S\,dt + \sigma S\,dW \\ dX &= \theta(m - X)\,dt + \sigma\,dW` }),
    p(`The count of an outcome of probability ${m`\lambda/n`} in ${m`n`} trials, as ${m`n \to \infty`}:`),
    el('div', { html: M`\text{Binomial}(n, \lambda/n) \to \text{Poisson}(\lambda)` }),
    p('And the whole proof of Markov, for any law:'),
    el('div', { html: M`a\,\mathbf{1}_{X \ge a} \le X \;\Rightarrow\; P(X \ge a) \le \frac{\mathrm{E}X}{a}` }),
  ]);
}

const run = simulate({ seed: DEFAULTS.seed, ...P, paths: 1, show: 1 });
const g = gbmMoments(P, P.T), o = ouMoments(P, P.T);
const tv20 = tvDistance(L.n, L.l1, L.l2).joint, tv1000 = tvDistance(1000, L.l1, L.l2).joint;

startPage({
  shell: hw11Shell('index.html'),
  sticky: STICKY,
  memory: MEMORY,
  render: () => [
    abstract({
      question: 'What changes when the same random shocks drive growth instead of a pull back; why rare events in many trials become Poisson; and what the mean and the variance alone say about the tails of any law?',
      findings: [
        `<strong>GBM</strong> multiplies its shocks: its mean grows like ${m`e^{\mu t}`} but its typical path like ${m`e^{(\mu - \sigma^2/2)t}`}. At ${m`T = ${P.T}`} with ${m`\mu = ${P.mu}, \sigma = ${P.sigma}`}: mean ${f2(g.mean)}, median ${f2(g.median)}, and ${Math.round(100 * g.belowMean)} % of paths end below the mean. Its variance grows without bound.`,
        `<strong>OU</strong> forgets: a deviation from ${m`m`} halves every ${m`\ln 2/\theta = ${f2(o.halfLife)}`}, and the variance settles at ${m`\sigma^2/2\theta = ${f2(o.stationaryVariance)}`}. Same shocks, same ${m`\sigma`}, opposite fates.`,
        `<strong>The Poisson limit</strong>: with ${m`p_i = \lambda_i/n`} the multinomial counts tend to independent Poisson(${m`\lambda_i`}) variables. For ${m`\lambda = (${L.l1}, ${L.l2})`} the exact distance is ${f3(tv20)} at ${m`n = ${L.n}`} and ${tv1000.toFixed(4)} at ${m`n = 1000`}, about ${m`1.2/n`}.`,
        `<strong>Markov and Chebyshev</strong> follow from one pointwise inequality, ${m`a\,\mathbf{1}_{X \ge a} \le X`}, for sums and integrals alike. They hold for every law and some law reaches each of them, so they cannot be improved without knowing more about the law.`,
      ],
      scope: 'homework',
      sections: [['exercise', 'The exercise'], ['overview', 'The whole homework in one picture'], ['pages', 'The pages']],
    }),
    el('p', { class: 'notice', text: NOTICE }),
    anchor('exercise', exercise()), anchor('overview', overview(run)), anchor('pages', pageList(PAGES)),
  ],
});
