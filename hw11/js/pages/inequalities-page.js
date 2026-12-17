/* inequalities-page.js — Exercise 3: Markov's and Chebyshev's inequalities proved for sums (discrete laws), for
   integrals (continuous laws) and in one line for any law; the laws that reach them exactly; how far they are from
   the true tails of common laws; and both applied to the simulated GBM and OU of Exercise 1. */

import { el, explain } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { m } from '../../../assets/js/ui/math.js';
import { plot, curve } from '../../../assets/js/ui/plot.js';
import { table as dataTable } from '../../../assets/js/ui/lab.js';
import { normSf } from '../../../assets/js/core/numeric.js';
import { nice } from '../../../assets/js/ui/format.js';

import { LAWS, markov, chebyshev, markovExtremal, chebyshevExtremal, markovSplit } from '../core/inequalities.js';
import { gbmMoments, ouMoments } from '../core/processes.js';

import { readInputs, readTouch, touchSection, readProcess, runFor, dock, rejected } from './inputs.js';
import { legend, symbols, evidenceHtml, abstract, anchor, figure, card, p, h3, disp, result, sig, THEORY, INK } from './widgets.js';
import { hw11Shell, STICKY, MEMORY } from './shell.js';

const T = evidenceHtml('T'), MEAS = evidenceHtml('M');
const f3 = (v) => v.toFixed(3), f4 = (v) => v.toFixed(4);
const pct = (x) => `${(100 * x).toFixed(x < 0.01 ? 2 : 1)} %`;
const OWN = touchSection();
/* one colour per law, the same in both charts; the bound is orange and dashed, the extremal law in the text colour */
const COL = { exponential: 'var(--m1)', uniform: 'var(--m3)', poisson: 'var(--m5)', normal: 'var(--m5)' };   // Poisson and normal never share a chart

/* ---------- 1 · Markov ---------- */

function markovCard() {
  const e = markovSplit(LAWS.exponential, 3), q = markovSplit(LAWS.poisson, 3);
  return card('Markov’s inequality', [
    p(`If ${m`X \ge 0`} and ${m`a > 0`}, then ${T}`),
    disp(`P(X \\ge a) \\le \\frac{\\mathrm{E}X}{a}`),
    symbols([
      ['X', 'any random variable that cannot be negative (a waiting time, a size, a count)'],
      ['a', 'a threshold above 0'],
      ['\\mathrm{E}X', 'its mean: the only thing the inequality needs to know'],
    ]),
    p(`In words: a variable that cannot be negative cannot be often far above its mean. At most ${m`1/3`} of a population can have three times the average, whatever the population.`),
    el('div', { class: 'cols' }, [
      el('div', {}, [
        h3('Discrete law: sums'),
        p(`${m`X`} takes values ${m`x`} with probabilities ${m`p(x)`}. Split the mean at ${m`a`}:`),
        disp(`\\mathrm{E}X &= \\sum_{x < a} x\\,p(x) + \\sum_{x \\ge a} x\\,p(x) \\\\ &\\ge \\sum_{x \\ge a} x\\,p(x) \\\\ &\\ge \\sum_{x \\ge a} a\\,p(x) = a\\,P(X \\ge a)`),
      ]),
      el('div', {}, [
        h3('Continuous law: integrals'),
        p(`${m`X`} has a density ${m`f`} on ${m`[0, \infty)`}. The same split, with integrals:`),
        disp(`\\mathrm{E}X &= \\int_0^a x f(x)\\,dx + \\int_a^\\infty x f(x)\\,dx \\\\ &\\ge \\int_a^\\infty x f(x)\\,dx \\\\ &\\ge a\\int_a^\\infty f(x)\\,dx = a\\,P(X \\ge a)`),
      ]),
    ]),
    p(`The first ${m`\ge`} drops a part that is not negative, because ${m`x \ge 0`}; the second replaces ${m`x`} by the smaller ${m`a`} where ${m`x \ge a`}. Divide by ${m`a`}. ${m`\blacksquare`}`),
    h3('Any law, in one line'),
    p(`Both proofs are one pointwise inequality. The indicator ${m`\mathbf{1}_{X \ge a}`} is 1 when ${m`X \ge a`} and 0 otherwise, so ${m`a\,\mathbf{1}_{X \ge a} \le X`} always (if ${m`X \ge a`}, it reads ${m`a \le X`}; if not, ${m`0 \le X`}). Take expectations, which keep inequalities, and use ${m`\mathrm{E}\,\mathbf{1}_{X \ge a} = P(X \ge a)`}:`),
    disp(`a\\,\\mathbf{1}_{X \\ge a} \\le X \\;\\Longrightarrow\\; a\\,P(X \\ge a) \\le \\mathrm{E}X`),
    p('This covers laws that are neither discrete nor continuous (a waiting time that is 0 with probability ½ and exponential otherwise): sums and integrals are two ways of computing the same expectation.'),
    h3('The proof, in numbers'),
    dataTable(['at a = 3', 'Exponential(1)', 'Poisson(1)'], [
      [m`\mathrm{E}X`, '1', '1'],
      [m`\mathrm{E}[X;\ X < a]`, f3(e.below), f3(q.below)],
      [m`\mathrm{E}[X;\ X \ge a]`, f3(e.above), f3(q.above)],
      [m`a\,P(X \ge a)`, f3(e.aTail), f3(q.aTail)],
      [m`P(X \ge a)`, f3(e.tail), f3(q.tail)],
      [m`\text{bound } \mathrm{E}X/a`, f3(e.bound), f3(q.bound)],
    ].map((r) => r.map((c, i) => (i ? c : el('span', { html: c })))), 'tight'),
    p(`Read down a column: the mean 1 splits into the part below ${m`a`} and the part above, and each step of the proof loses something. The exponential loses ${f3(e.below)} in the first step and ${f3(e.above - e.aTail)} in the second, so the bound ${f3(e.bound)} is ${(e.bound / e.tail).toFixed(1)} times the true ${f3(e.tail)}.`),
    h3('When it is an equality'),
    p(`Both steps lose nothing exactly when there is no probability strictly between 0 and ${m`a`} and none above ${m`a`}: ${m`X`} takes only the values 0 and ${m`a`}. With mean ${m`\mu`} that law is ${m`P(X = a) = \mu/a`}, ${m`P(X = 0) = 1 - \mu/a`}, and it reaches the bound: ${m`P(X \ge a) = \mu/a`}. So Markov cannot be improved using the mean alone ${T}.`),
  ]);
}

/* ---------- 2 · Chebyshev ---------- */

function chebyshevCard() {
  return card('Chebyshev’s inequality', [
    p(`If ${m`X`} has mean ${m`\mu`} and finite variance ${m`\sigma^2`}, then for every ${m`k > 0`} ${T}`),
    disp(`P(|X - \\mu| \\ge k\\sigma) \\le \\frac{1}{k^2} \\qquad\\text{equivalently}\\qquad P(|X - \\mu| \\ge \\varepsilon) \\le \\frac{\\sigma^2}{\\varepsilon^2}`),
    symbols([
      ['\\mu,\\ \\sigma', 'the mean and the standard deviation of X'],
      ['k', `the distance from the mean, counted in standard deviations (${m`\varepsilon = k\sigma`})`],
    ]),
    h3('Proof: Markov on the squared distance'),
    p(`${m`Y = (X - \mu)^2`} is never negative and has mean ${m`\mathrm{E}Y = \sigma^2`}. Being ${m`k\sigma`} away from the mean is the same event as ${m`Y \ge k^2\sigma^2`}, so Markov with ${m`a = k^2\sigma^2`} gives`),
    disp(`P(|X - \\mu| \\ge k\\sigma) = P\\big(Y \\ge k^2\\sigma^2\\big) \\le \\frac{\\mathrm{E}Y}{k^2\\sigma^2} = \\frac{\\sigma^2}{k^2\\sigma^2} = \\frac{1}{k^2} \\qquad \\blacksquare`),
    p(`Written out for a density ${m`f`} (for a discrete law, the same with sums), the integral over the whole line keeps only the region ${m`|x - \mu| \ge k\sigma`}, where ${m`(x - \mu)^2 \ge k^2\sigma^2`}:`),
    disp(`\\sigma^2 &= \\int_{-\\infty}^{\\infty} (x - \\mu)^2 f(x)\\,dx \\\\ &\\ge \\int_{|x - \\mu| \\ge k\\sigma} (x - \\mu)^2 f(x)\\,dx \\\\ &\\ge k^2\\sigma^2\\, P(|X - \\mu| \\ge k\\sigma)`),
    h3('When it is an equality'),
    p(`Equality needs ${m`(X - \mu)^2`} to take only the values 0 and ${m`k^2\sigma^2`}: ${m`X = \mu \pm k\sigma`} with probability ${m`1/2k^2`} each, ${m`X = \mu`} otherwise. Its variance is ${m`k^2\sigma^2 \cdot 1/k^2 = \sigma^2`} and ${m`P(|X - \mu| \ge k\sigma) = 1/k^2`} exactly ${T}.`),
    h3('The pattern, and why it matters'),
    p(`Markov applied to ${m`g(X)`} for an increasing ${m`g \ge 0`} gives ${m`P(X \ge a) \le \mathrm{E}\,g(X)/g(a)`}: ${m`g(x) = x^2`} is Chebyshev, ${m`g(x) = e^{tx}`} is the Chernoff bound of <a href="../hw04/lln.html">hw04</a>, exponentially small. Chebyshev on a mean of ${m`n`} independent values, whose variance is ${m`\sigma^2/n`}, is the weak law of large numbers in one line: ${m`P(|\bar X_n - \mu| \ge \varepsilon) \le \sigma^2/(n\varepsilon^2) \to 0`}.`),
    p(`Worked numbers: Chebyshev promises that at most ${pct(chebyshev(2))} of any law lies 2 standard deviations from its mean, at most ${pct(chebyshev(3))} beyond 3. For a normal law the true shares are ${pct(LAWS.normal.twoSided(2))} and ${pct(LAWS.normal.twoSided(3))}: the 95 % and 99.7 % rule is a property of the normal, Chebyshev is what holds for every law.`),
  ]);
}

/* ---------- 3 · how tight ---------- */

function tightCard(t) {
  const me = markovExtremal(1, t.aStar), ce = chebyshevExtremal(t.kStar);
  const A1 = 8, K1 = 5;
  const step = (p, at, lo, hi) => [[lo, p], [at, p], [at, 0], [hi, 0]];
  const mk = ['exponential', 'uniform', 'poisson'], ck = ['exponential', 'uniform', 'normal'];
  const as = [2, 3, 5], ks = [1.5, 2, 3];
  // the exact tail, and under it how many times the bound exceeds it
  const cell = (v, bound) => el('span', { html: v > 0 ? `${sig(v, 3)}<br><span class="small muted">bound ×${(bound / v) >= 100 ? Math.round(bound / v) : (bound / v).toFixed(1)}</span>` : '0' });
  return card('How tight are they?', [
    p(`Each law below has mean 1 (and, for the right-hand chart, is measured in its own standard deviations). The bound is the same curve for all of them, because it uses nothing but the mean or the variance.`),
    el('p', { class: 'small', html: `How to read the plots: the orange dashed curve is the bound, each coloured curve the exact tail of one law, the step in the colour of the text an extremal law built to touch the bound at ${m`a^* = ${t.aStar}`} (left) or ${m`k^* = ${t.kStar}`} (right; both can be changed in the dock). Every curve stays under the orange one.` }),
    el('div', { class: 'cols' }, [
      el('div', {}, [figure(plot({
        x: { min: 0.25, max: A1, title: 'threshold a' }, y: { min: 0, max: 1.02, title: 'P(X ≥ a)' },
        layers: [
          { type: 'line', points: curve((a) => markov(1, a), 0.25, A1, 300), color: THEORY, dash: true, label: 'Markov 1/a' },
          ...mk.map((k) => ({ type: 'line', points: curve(LAWS[k].tail, 0.25, A1, 600), color: COL[k], label: LAWS[k].label })),
          { type: 'line', points: step(1 / t.aStar, t.aStar, 0.25, A1), color: INK, label: `extremal, a* = ${t.aStar}` },
          { type: 'points', points: [[t.aStar, 1 / t.aStar]], color: INK, r: 4.5, label: 'equality', hover: false },
        ],
        width: 440, height: 260, label: 'exact upper tails of several laws with mean 1 under Markov’s bound 1/a',
      }), `Markov: ${m`P(X \ge a)`} against ${m`\mathrm{E}X/a = 1/a`}.`),
      legend([['dash', THEORY, 'Markov 1/a'], ...mk.map((k) => ['line', COL[k], LAWS[k].label]), ['line', INK, `extremal, a* = ${t.aStar}`]])]),
      el('div', {}, [figure(plot({
        x: { min: 0.25, max: K1, title: 'distance k (in SDs)' }, y: { min: 0, max: 1.02, title: 'P(|X − μ| ≥ kσ)' },
        layers: [
          { type: 'line', points: curve(chebyshev, 0.25, K1, 300), color: THEORY, dash: true, label: 'Chebyshev 1/k²' },
          ...ck.map((k) => ({ type: 'line', points: curve(LAWS[k].twoSided, 0.25, K1, 600), color: COL[k], label: LAWS[k].label })),
          { type: 'line', points: step(1 / t.kStar ** 2, t.kStar, 0.25, K1), color: INK, label: `extremal, k* = ${t.kStar}` },
          { type: 'points', points: [[t.kStar, 1 / t.kStar ** 2]], color: INK, r: 4.5, label: 'equality', hover: false },
        ],
        width: 440, height: 260, label: 'exact two-sided tails of several laws under Chebyshev’s bound 1/k²',
      }), `Chebyshev: ${m`P(|X - \mu| \ge k\sigma)`} against ${m`1/k^2`}.`),
      legend([['dash', THEORY, 'Chebyshev 1/k²'], ...ck.map((k) => ['line', COL[k], LAWS[k].label]), ['line', INK, `extremal, k* = ${t.kStar}`]])]),
    ]),
    p('The exact tails at a few thresholds; under each, how many times larger the bound is:', 'small'),
    dataTable(['Markov', ...as.map((a) => m`a = ${a}`)], [
      [m`\text{bound } 1/a`, ...as.map((a) => f3(markov(1, a)))],
      ...mk.map((k) => [LAWS[k].label, ...as.map((a) => cell(LAWS[k].tail(a), markov(1, a)))]),
      [`extremal, a* = ${t.aStar}`, ...as.map((a) => cell(me.tail(a), markov(1, a)))],
    ].map((r) => r.map((c, i) => (i ? c : el('span', { html: c })))), 'words wrap tight'),
    dataTable(['Chebyshev', ...ks.map((k) => m`k = ${k}`)], [
      [m`\text{bound } 1/k^2`, ...ks.map((k) => f3(chebyshev(k)))],
      ...ck.map((k) => [LAWS[k].label, ...ks.map((x) => cell(LAWS[k].twoSided(x), chebyshev(x)))]),
      [`extremal, k* = ${t.kStar}`, ...ks.map((x) => cell(ce.twoSided(x), chebyshev(x)))],
    ].map((r) => r.map((c, i) => (i ? c : el('span', { html: c })))), 'words wrap tight'),
    result(`Every tail stays under its bound, and the extremal laws touch it (at ${m`a = ${t.aStar}`}: ${f3(me.tail(t.aStar))} = ${m`1/a`}; at ${m`k = ${t.kStar}`}: ${f3(ce.twoSided(t.kStar))} = ${m`1/k^2`}). For common laws the bounds are loose: at ${m`k = 3`} Chebyshev allows ${f3(chebyshev(3))}, the normal has ${f4(LAWS.normal.twoSided(3))}, ${Math.round(chebyshev(3) / LAWS.normal.twoSided(3))} times less ${T}.`),
    explain([
      'The bounds are loose because they must hold for the extremal laws too: a guarantee for every law with mean 1 cannot be better than the worst of them. Knowing more (a variance, all the moments, independence) gives tighter bounds: Chebyshev, then Chernoff.',
      'The Poisson curve is a staircase because a count jumps; Markov holds at every point of it, including just before each jump.',
    ]),
  ]);
}

/* ---------- 4 · on the simulated processes ---------- */

function processCard(seed, v) {
  if (v.error) return card('On the simulated processes', [p(`The process parameters remembered from the GBM and OU pages are not valid (${v.error}); set them there.`)]);
  const run = runFor(seed, v), n = v.paths;
  const g = gbmMoments(v, v.T), o = ouMoments(v, v.T), osd = Math.sqrt(o.variance);
  const a = 2 * g.mean, k = 2;
  const measG = run.final.gbm.filter((x) => x >= a).length / n;
  const exactG = normSf((Math.log(a) - g.logMean) / g.logSd);
  const measO = run.final.ou.filter((x) => Math.abs(x - o.mean) >= k * osd).length / n;
  const exactO = LAWS.normal.twoSided(k);
  return card('On the simulated processes', [
    p(`The ${nice(n)} paths of the ${'<a href="compare.html">comparison page</a>'} at ${m`T = ${v.T}`} (${m`x_0 = ${v.x0},\ \sigma = ${v.sigma},\ \mu = ${v.mu},\ \theta = ${v.theta},\ m = ${v.m}`}). GBM is positive, so Markov applies to ${m`S(T)`} (here ${m`2\,\mathrm{E}S(T) = ${f3(a)}`}); OU has a finite variance, so Chebyshev applies to ${m`X(T)`}, with ${m`\sigma_X`} its standard deviation:`),
    dataTable(['event', 'measured', 'exact', 'bound'], [
      [el('span', { html: `GBM, ${m`S \ge 2\,\mathrm{E}S`}` }), f4(measG), f4(exactG), el('span', { html: `${f3(0.5)}<br><span class="small muted">Markov</span>` })],
      [el('span', { html: `OU, ${m`|X - \mathrm{E}X| \ge 2\sigma_X`}` }), f4(measO), f4(exactO), el('span', { html: `${f3(0.25)}<br><span class="small muted">Chebyshev</span>` })],
    ], 'words wrap tight'),
    result(`Both bounds hold with room to spare: ${pct(measG)} of the GBM paths end above twice their mean (Markov allows 50 %, the lognormal law says ${pct(exactG)}), and ${pct(measO)} of the OU paths end two standard deviations from theirs (Chebyshev allows 25 %, the normal law says ${pct(exactO)}) ${MEAS}.`),
    explain([
      `GBM is the case where Markov is least wasteful among these: its right tail is long, so a share of the mean really sits far above it. Still, a bound that needs only ${m`\mathrm{E}S(T)`} cannot know that the law is lognormal.`,
      `For OU the exact share does not depend on the parameters at all: ${m`X(T)`} is normal, and every normal has ${pct(exactO)} beyond 2 SD.`,
    ]),
  ]);
}

startPage({
  shell: hw11Shell('inequalities.html'),
  sticky: STICKY,
  memory: MEMORY,
  preserve: true,
  render: (api) => {
    const inputs = readInputs(api.state), t = readTouch(api.state);
    const error = inputs.error ?? t.error;
    dock({ ...inputs, error }, api.update, OWN, t);
    if (error) return [rejected(error)];
    const e3 = LAWS.exponential.tail(3);
    return [
      abstract({
        question: 'What can the mean alone, or the mean and the variance, say about how often a variable lands far away, and why can it not say more?',
        findings: [
          `<strong>Markov</strong>, ${m`P(X \ge a) \le \mathrm{E}X/a`} for ${m`X \ge 0`}, proved by splitting a sum (discrete laws), an integral (continuous laws), or in one line for any law: ${m`a\,\mathbf{1}_{X \ge a} \le X`}.`,
          `<strong>Chebyshev</strong>, ${m`P(|X - \mu| \ge k\sigma) \le 1/k^2`}, is Markov applied to ${m`(X - \mu)^2`}; the weak law of large numbers follows in one line.`,
          `<strong>Neither can be improved</strong>: a two-point law reaches Markov, a three-point law reaches Chebyshev. For common laws they are loose: ${m`P(X \ge 3) = ${f3(e3)}`} for Exponential(1) against the bound ${f3(1 / 3)}; ${f4(LAWS.normal.twoSided(3))} for a normal 3 SD away against ${f3(1 / 9)}.`,
        ],
        sections: [['markov', 'Markov’s inequality'], ['chebyshev', 'Chebyshev’s inequality'], ['tight', 'How tight are they?'], ['process', 'On the simulated processes']],
      }),
      anchor('markov', markovCard()), anchor('chebyshev', chebyshevCard()), anchor('tight', tightCard(t)), anchor('process', processCard(inputs.seed, readProcess(api.state))),
    ];
  },
});
