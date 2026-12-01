/* limits-page.js — which limit theorem uses which mode, and why. The weak and the strong law with their proofs
   side by side; L1 the mean squared error and the two bounds, one summable and one not; L2 the CLT as histograms;
   L3 one run whose mean settles and whose normalised error never does, with the exact reason; Slutsky and the delta
   method in one interval; the table of roles. [[Strong law of large numbers]], [[Central limit theorem]],
   [[Slutsky's theorem and the delta method]], note 01. */

import { el, explain, pageLink } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { labPanel, section, table as dataTable } from '../../../assets/js/ui/lab.js';
import { plot } from '../../../assets/js/ui/plot.js';
import { m, M } from '../../../assets/js/ui/math.js';
import { nice, pct } from '../../../assets/js/ui/format.js';
import { normPdf } from '../../../assets/js/core/numeric.js';
import { logGrid, chebyshev, fourthMoment, FAIR_BIT, partialSums, exactTailFairBits, lilEnvelope, DOUBLING_VARIANCE } from '../core/convergence.js';
import { mseStudy, singlePath, doublingStudy } from '../core/experiments.js';
import { waldCI, logitCI, waldCoverage } from '../core/limits.js';
import { readInputs, dock, rejected } from './inputs.js';
import { legend, symbols, evidenceHtml, abstract, anchor, curve, getRun, pending, updatingFlag, card, p, h3, MUTED, INK } from './widgets.js';
import { hw08Shell, PAGES, STICKY, MEMORY } from './shell.js';

const HW = 'hw08', A = 'var(--s1)', B = 'var(--s2)', EPS = 0.05;
const T = evidenceHtml('T'), S = evidenceHtml('S');
const link = (href, text) => pageLink(PAGES, href, text);
const signed = (v) => v.toFixed(2).replace('-', '−');
const disp = (tex) => el('div', { class: 'eq', html: M`${tex}` });
const steps = (items) => el('ol', { class: 'proof' }, items.map((i) => el('li', { html: i })));

/* ---------- the two laws, side by side ---------- */

function laws() {
  const cheb = chebyshev(1000, EPS, FAIR_BIT.variance), four = fourthMoment(1000, EPS, FAIR_BIT), exact = exactTailFairBits(1000);
  return card('Two laws: the same limit, two different promises', [
    p(`Average independent copies of the same random quantity, ${m`\bar X_n = (X_1 + \cdots + X_n)/n`}. Both laws say it approaches the mean ${m`\mu`}; they differ in the mode.`),
    el('div', { class: 'cols' }, [
      el('div', { class: 'two-box' }, [
        h3('Weak law: in probability'),
        disp('P(|\\bar X_n - \\mu| > \\varepsilon) \\to 0'),
        p(`<strong>Promise:</strong> pick a large ${m`n`} in advance; at that ${m`n`} a large error is unlikely.`, 'small'),
        steps([
          `Variances of independent terms add: ${m`\operatorname{Var}(\bar X_n) = \sigma^2/n`}, so ${m`\mathbb{E}(\bar X_n - \mu)^2 = \sigma^2/n \to 0`}: convergence <strong>in L²</strong>.`,
          `Chebyshev turns L² into probability: ${m`P(|\bar X_n - \mu| > \varepsilon) \le \frac{\sigma^2}{n \varepsilon^2}`}.`,
          `This goes to 0. ∎ But ${m`\sum 1/n = \infty`}: the bounds cannot be added up, so nothing follows about a whole run.`,
        ]),
      ]),
      el('div', { class: 'two-box' }, [
        h3('Strong law: almost surely'),
        disp('P(\\bar X_n \\to \\mu) = 1'),
        p('<strong>Promise:</strong> the run you are actually observing settles at the mean, and stays there.', 'small'),
        steps([
          `Assume ${m`\mathbb{E}X^4 < \infty`}. Expanding the fourth power, every term where an index appears once has mean 0:${M`\mathbb{E}(S_n - n\mu)^4 &= n\mu_4 + 3n(n-1)\sigma^4 \\ &\le C n^2`}`,
          `Markov on the fourth power:${M`P(|\bar X_n - \mu| > \varepsilon) &\le \frac{C n^2}{n^4 \varepsilon^4} \\ &= \frac{C}{\varepsilon^4 n^2}`}`,
          `${m`\sum 1/n^2 < \infty`}: the bounds <strong>can</strong> be added up, and the first Borel–Cantelli lemma (<a href="convergence.html#bc">Convergence</a>) gives almost sure convergence. ∎`,
        ]),
      ]),
    ]),
    symbols([
      ['\\mu, \\sigma^2', 'the mean and the variance of one term (fair bit: ½ and ¼)'], ['S_n', `the sum ${m`X_1 + \cdots + X_n`}, so ${m`\bar X_n = S_n/n`}`],
      ['\\mu_4', `the fourth central moment ${m`\mathbb{E}(X - \mu)^4`} (fair bit: 1/16)`], ['\\varepsilon', 'the tolerance (below, 0.05)'], ['C', `a constant that does not depend on ${m`n`}`],
    ]),
    p(`In numbers, 1 000 fair bits and ${m`\varepsilon = 0.05`}: Chebyshev gives at most ${cheb.toFixed(2)}, the fourth moment at most ${four.toFixed(3)}, the exact probability is ${exact.toFixed(5)}. Bounds are loose; what matters for the strong law is only <strong>how fast</strong> they shrink, ${m`1/n`} or ${m`1/n^2`}.`),
    explain([
      `Why ${m`3n(n-1)`}: in ${m`\mathbb{E}(Y_1 + \cdots + Y_n)^4`} with centred independent ${m`Y_i = X_i - \mu`}, a product ${m`Y_i Y_j Y_k Y_l`} has mean 0 as soon as one index appears only once. Two kinds survive: all four indices equal (${m`n`} terms, each ${m`\mu_4`}), and two distinct pairs (${m`3n(n-1)`} ordered choices, each ${m`\sigma^4`}).`,
      `Neither proof is the most general. The weak and the strong law both hold as soon as ${m`\mathbb{E}|X| < \infty`}, with no variance at all ${S} (Khinchin; Kolmogorov): the variance and the fourth moment only make the proofs short. With ${m`\mathbb{E}|X| = \infty`} the strong law fails: the mean of Cauchy values never settles (${link('root-n.html', 'Why √n')}).`,
    ], 'Why 3n(n − 1), and what the proofs do not need'),
  ]);
}

/* ---------- L1 · the two bounds ---------- */

function l1(inputs) {
  const ns = [10, 30, 100, 300, 1000, 3000, 10000], mse = mseStudy({ ns, seed: inputs.seed });
  const from = 400, N = 1000000, grid = logGrid(N, 60, from);
  const sumC = partialSums((n) => chebyshev(n, EPS, FAIR_BIT.variance), grid, from), sumF = partialSums((n) => fourthMoment(n, EPS, FAIR_BIT), grid, from);
  return labPanel({
    hw: HW, id: 'L1', title: 'L1 · What each proof uses', name: `L1-seed${inputs.seed}`,
    question: `The weak law needs the mean squared error to vanish; the strong law needs a bound whose <em>sum over n</em> is finite. Both, for fair bits and ${m`\varepsilon = 0.05`}.`,
    steps: [
      'left: the mean squared error of the mean over 4 000 simulated samples (dots) against σ²/n (line), on log axes: a straight line of slope −1;',
      `right: the two bounds <strong>added up</strong> from n = ${from} on. A curve that levels off is a finite sum; one that keeps climbing is infinite.`,
    ],
    view: () => ({
      answer: { text: `The squared error follows σ²/n: ten times the data, a tenth of the squared error. Added up from n = ${from} to a million, the fourth-moment bounds stop at <strong>${sumF.at(-1).toFixed(1)}</strong>, while Chebyshev’s have reached <strong>${sumC.at(-1).toFixed(0)}</strong> and gain another ${(100 * Math.LN10).toFixed(0)} with every factor 10: only the first kind proves the strong law.` },
      body: [el('div', { class: 'cols' }, [
        el('div', {}, [
          ...section(1, 'L²: the mean squared error').filter(Boolean),
          plot({ x: { min: 10, max: 10000, log: true, title: 'n' }, y: { min: 1e-5, max: 0.06, log: true, title: 'average of (mean − ½)²' }, width: 420, height: 230, layers: [
            { type: 'line', points: [[10, 1 / 40], [10000, 1 / 40000]], color: B, label: 'σ²/n' }, { type: 'points', points: ns.map((n, i) => [n, mse[i]]), color: A, label: 'simulated' },
          ], label: 'the mean squared error of the mean against n on log axes, on the line sigma squared over n' }),
          legend([['dot', A, 'simulated, 4 000 samples each'], ['line', B, 'exact σ²/n = 1/(4n)']]),
        ]),
        el('div', {}, [
          ...section(2, 'The bounds, added up').filter(Boolean),
          plot({ x: { min: from, max: N, log: true, title: 'n' }, y: { min: 0, title: `sum of the bounds from ${from} to n` }, width: 420, height: 230, layers: [
            { type: 'line', points: grid.map((n, i) => [n, sumC[i]]), color: B, label: 'Chebyshev' }, { type: 'line', points: grid.map((n, i) => [n, sumF[i]]), color: A, label: 'fourth moment' },
          ], label: 'partial sums of the two bounds: Chebyshev keeps climbing, the fourth moment levels off at 75' }),
          legend([['line', B, 'Chebyshev, 100/n: no limit'], ['line', A, 'fourth moment, about 30 000/n²: levels off']]),
        ]),
      ])],
      summary: { seed: inputs.seed, ns, mse, from, sumChebyshev: sumC.at(-1), sumFourthMoment: sumF.at(-1) },
    }),
    notes: ['The sums start at n = 400 because at small n the fourth-moment bound is above 1 and says nothing (2.98 at n = 100, where Chebyshev gives 1; they cross at n ≈ 300). Dropping a finite number of terms never changes whether a sum is finite.'],
    why: `the gap between “unlikely at each time” and “settles on every run” is, in these proofs, the gap between bounds that go to 0 and bounds that can be summed. Summable bounds are enough for almost sure convergence, not necessary: the general strong law needs only a finite mean.`,
  });
}

/* ---------- L2 · the CLT ---------- */

function l2(inputs, redraw) {
  const spec = { kind: 'cltStudy', args: { seed: inputs.seed, ns: [10, 100, 1000], R: 20000 } };
  const got = getRun(spec, redraw, 'clt');
  return labPanel({
    hw: HW, id: 'L2', title: 'L2 · The central limit theorem: the histogram settles', name: `L2-seed${inputs.seed}`,
    question: `The error of the mean shrinks like ${m`1/\sqrt n`}, so magnify it by ${m`\sqrt n`}. What shape is the magnified error?`,
    steps: [
      `20 000 samples of n fair bits for each n; for each, ${m`Z_n = \sqrt n\,(\bar X_n - \mu)/\sigma`};`,
      'bars: the histogram of the 20 000 values; line: the standard normal density, the same in the three plots.',
    ],
    flag: updatingFlag(got), waiting: got.result ? null : pending(got, spec, redraw),
    view: got.result ? () => {
      const within = got.result.map(({ n, bars }) => ({ n, within1: bars.reduce((s, [a, b, h]) => s + (Math.abs((a + b) / 2) <= 1 ? (b - a) * h : 0), 0) }));
      return {
        answer: { text: 'The three histograms approach the same bell curve: <strong>convergence in distribution</strong>. Already at n = 10 the bars follow it; a larger n makes the steps finer.' },
        body: [
          disp('Z_n = \\frac{\\sqrt n\\,(\\bar X_n - \\mu)}{\\sigma} \\ \\to\\ N(0, 1) \\quad \\text{in distribution}'),
          symbols([['Z_n', 'the error of the mean in units of its standard deviation σ/√n; its mean is 0 and its variance 1 for every n'], ['N(0, 1)', 'the standard normal law, the limit of the histogram']]),
          el('div', { class: 'cols three' }, got.result.map(({ n, bars }) => el('div', {}, [
            h3(`n = ${nice(n)}`),
            plot({ x: { min: -4, max: 4, title: 'Zₙ' }, y: { min: 0, max: 0.48, title: 'density' }, width: 300, height: 200, layers: [
              { type: 'bars', bars, color: A, label: 'simulated' }, { type: 'line', points: curve(normPdf, -4, 4), color: B, label: 'N(0, 1)' },
            ], label: `histogram of 20000 values of Z_n at n = ${n} with the standard normal density` }),
          ]))),
          legend([['bar', A, '20 000 simulated values'], ['line', B, 'standard normal density']]),
        ],
        summary: { seed: inputs.seed, ns: within.map((w) => w.n) },
      };
    } : null,
    why: `it needs only a finite variance, and it does not depend on the law of the data: this is why the same normal quantiles (1.96 for 95 %) serve for means of anything.`,
    notes: [`${T} The theorem (Lindeberg–Lévy): for i.i.d. terms with variance ${m`\sigma^2 \in (0, \infty)`}, ${m`P(Z_n \le x) \to \Phi(x)`} for every ${m`x`}. Its usual proof goes through characteristic functions: ${m`\mathbb{E}e^{itZ_n} = (1 - t^2/(2n) + o(1/n))^n \to e^{-t^2/2}`}, the characteristic function of ${m`N(0, 1)`}. The bars hold a whole number of possible values each, so their width never invents a comb.`],
  });
}

/* ---------- L3 · one run ---------- */

function l3(inputs) {
  const z = singlePath({ N: 100000, seed: inputs.seed }), range = (a, b) => z.filter(([n]) => n > a && n <= b).map(([, v]) => v);
  const late = range(10000, 100000), d = doublingStudy({ seed: inputs.seed });
  const env = logGrid(100000, 80, 3).map((n) => [n, lilEnvelope(n)]);
  const meanPath = z.map(([n, v]) => [n, 0.5 + v / (2 * Math.sqrt(n))]);
  return labPanel({
    hw: HW, id: 'L3', title: 'L3 · The same run: its mean settles, its magnified error never does', name: `L3-seed${inputs.seed}`,
    question: `Follow one run of 100 000 flips. Its mean ${m`\bar X_n`} obeys the strong law. Does its magnified error ${m`Z_n`} converge too, to some number drawn from N(0, 1)?`,
    steps: [
      'left: the running mean of one run (dashed: ½);',
      `right: ${m`Z_n`} of the <strong>same</strong> run, magnified by ${m`\sqrt n`}; the thin curves are ${m`\pm\sqrt{2 \ln\, \ln\, n}`} ${S}, which a run keeps reaching, infinitely often, to the end of time.`,
    ],
    view: () => ({
      answer: { text: `The mean settles: at n = 100 000 it is ${meanPath.at(-1)[1].toFixed(4)}. Its magnified error does not: between n = 10 000 and 100 000 alone it wandered from <strong>${signed(Math.min(...late))}</strong> to <strong>${signed(Math.max(...late))}</strong>. The CLT is a statement about the <em>distribution</em> of ${m`Z_n`}, not about any run.` },
      body: [
        el('div', { class: 'cols' }, [
          el('div', {}, [
            ...section(1, 'The mean').filter(Boolean),
            plot({ x: { min: 1, max: 100000, log: true, title: 'n' }, y: { min: 0, max: 1, title: 'mean of the first n flips', ticks: [0, 0.25, 0.5, 0.75] }, width: 420, height: 230, layers: [{ type: 'hline', at: 0.5, dash: true, color: MUTED }, { type: 'line', points: meanPath, color: A, label: 'mean' }], label: 'the running mean of one run approaching one half' }),
          ]),
          el('div', {}, [
            ...section(2, 'Its magnified error').filter(Boolean),
            plot({ x: { min: 1, max: 100000, log: true, title: 'n' }, y: { min: -3.5, max: 3.5, title: 'Zₙ' }, width: 420, height: 230, layers: [
              { type: 'line', points: env, color: MUTED, thin: true, hover: false }, { type: 'line', points: env.map(([n, v]) => [n, -v]), color: MUTED, thin: true, hover: false }, { type: 'hline', at: 0, dash: true, color: MUTED }, { type: 'line', points: z, color: B, label: 'Zₙ' },
            ], label: 'the normalised error of the same run, oscillating without a limit' }),
          ]),
        ]),
        legend([['line', A, 'running mean'], ['line', B, 'magnified error'], ['line', MUTED, '±√(2 ln ln n)']]),
        h3('Why it cannot settle: look at time n, then at time 2n'),
        p(`${m`Z_{2n} = (Z_n + Z'_n)/\sqrt 2`}, where ${m`Z'_n`} is the magnified error of the <em>second</em> half, independent of ${m`Z_n`} and with the same law. Subtract ${m`Z_n`}:`),
        disp('\\operatorname{Var}(Z_{2n} - Z_n) = (1 - 1/\\sqrt 2)^2 + \\frac{1}{2} = 2 - \\sqrt 2 \\approx 0.586 \\quad \\text{for every } n'),
        dataTable(['n', `measured variance of ${m`Z_{2n} - Z_n`}`, 'theory'], d.map((r) => [nice(r.n), r.variance.toFixed(3), DOUBLING_VARIANCE.toFixed(3)])),
        p(`A sequence that converges makes the gap between ${m`Z_n`} and ${m`Z_{2n}`} vanish. This gap keeps a normal spread of ${m`\sqrt{0.586} \approx 0.77`} forever, so ${m`Z_n`} converges neither almost surely, nor in probability, nor in L²: <strong>only in distribution</strong> ${T}.`),
      ],
      rows: z.map(([n, v]) => ({ n, z: v })),
      summary: { seed: inputs.seed, lateMin: Math.min(...late), lateMax: Math.max(...late), doubling: d, theory: DOUBLING_VARIANCE },
    }),
    why: `the word “approximately normal” is a promise about many samples (the width of an error bar, the risk of a test), never about where this sample is going.`,
    notes: [`The gap is normal in the limit: the two halves are independent and each tends to N(0, 1) in distribution, so ${m`Z_{2n} - Z_n \to N(0, 2 - \sqrt 2)`}, which is not 0. If ${m`Z_n`} converged in probability, the gap would tend to 0 in probability: a contradiction. ${m`\sqrt{2 \ln\, \ln\, n}`} is the law of the iterated logarithm (Khinchin) ${S}; it grows so slowly that it is 2.2 at n = 100 000.`],
  });
}

/* ---------- Slutsky and the delta method ---------- */

function slutsky() {
  const w = waldCI(70, 200), g = logitCI(70, 200);
  const cov = [20, 200, 2000].map((n) => [nice(n), pct(waldCoverage(n, 0.35), 1), pct(waldCoverage(n, 0.05), 1)]);
  const f = (x) => x.toFixed(3);
  return card('Slutsky and the delta method: why 1.96 standard errors works', [
    p(`An interval for a proportion uses two unknowns: the shape of the error (the CLT, <strong>in distribution</strong>) and its size, ${m`\sigma`}, which we replace by an estimate (the LLN, <strong>in probability</strong>). Slutsky’s theorem ${S} says the two can be combined: if ${m`X_n \to X`} in distribution and ${m`Y_n \to c`} in probability, with ${m`c`} a constant, then ${m`X_n + Y_n \to X + c`}, ${m`X_n Y_n \to cX`} and, if ${m`c \ne 0`}, ${m`X_n / Y_n \to X/c`}, all in distribution.`),
    disp('\\frac{\\sqrt n\\,(\\hat p - p)}{\\sqrt{\\hat p (1 - \\hat p)}} = \\frac{\\sqrt n\\,(\\hat p - p) / \\sqrt{p (1 - p)}}{\\sqrt{\\hat p (1 - \\hat p)} / \\sqrt{p (1 - p)}} \\ \\to\\ N(0, 1)'),
    symbols([['p', 'the true proportion'], ['\\hat p', 'the observed share of successes (example: 70 of 200, 0.35)'], ['n', 'the sample size'], ['\\text{numerator}', 'tends to N(0, 1) in distribution (CLT)'], ['\\text{denominator}', `tends to 1 in probability, because the LLN makes ${m`\hat p`} approach ${m`p`}`]]),
    p(`So ${m`\hat p \pm 1.96\,\sqrt{\hat p (1 - \hat p)/n}`} covers ${m`p`} with probability tending to 95 %. For 70 of 200: ${m`0.35 \pm 1.96 \times ${w.se.toFixed(4)}`} = <strong>[${f(w.lo)}, ${f(w.hi)}]</strong>.`),
    h3('The delta method: the same interval for a function of the estimate'),
    p(`If ${m`\sqrt n\,(\hat p - p) \to N(0, \sigma^2)`} and ${m`g`} is differentiable at ${m`p`}, then${M`\sqrt n\,(g(\hat p) - g(p)) &\to N(0,\ g'(p)^2\, \sigma^2)`}Near ${m`p`} the curve ${m`g`} is its tangent, and a tangent only stretches the error by ${m`g'(p)`}. For the log-odds ${m`g(p) = \ln \frac{p}{1 - p}`}, ${m`g'(p) = \frac{1}{p(1 - p)}`}, so the standard error is ${m`1/\sqrt{n \hat p (1 - \hat p)}`} = ${f(g.se)}. Back on the scale of ${m`p`}: <strong>[${f(g.lo)}, ${f(g.hi)}]</strong>, and by construction it never leaves (0, 1).`),
    h3('“Tends to 95 %” is not “is 95 %”'),
    p(`The exact share of samples whose interval contains the true ${m`p`}, summed over every possible outcome:`),
    dataTable(['n', 'coverage when p = 0.35', 'coverage when p = 0.05'], cov),
    p(`At p = 0.35 it is close even for n = 20; at p = 0.05 with n = 20 it is far off, because a sample often has no success at all and the interval collapses to a single point. Asymptotic statements say nothing about which n is large enough: the mode says <em>that</em> it converges, not how fast.`, 'small'),
  ]);
}

/* ---------- the table of roles ---------- */

function roles() {
  const c = (html) => el('span', { html });
  return card('Which result uses which mode, and why', [
    dataTable(['result', 'statement', 'mode', 'why that mode'], [
      [c(`weak LLN ${T}`), c(m`\bar X_n \to \mu`), 'in probability, through L²', 'one inequality from the variance; a finite variance is enough'],
      [c(`strong LLN ${T}`), c(m`\bar X_n \to \mu`), 'almost surely', 'about each run; needs bounds that can be summed'],
      [c(`CLT ${T}`), c(m`\sqrt n\,(\bar X_n - \mu)/\sigma \to N(0, 1)`), 'in distribution only', 'the magnified error never settles on any run (L3)'],
      [c(`consistency ${T}`), c(m`\hat \theta_n \to \theta`), 'in probability (weak) or a.s. (strong)', 'usually an LLN applied to a function of the data'],
      [c(`bias and variance vanish ${T}`), c(m`\mathbb{E}(\hat \theta_n - \theta)^2 \to 0`), 'L²', 'the MSE is the L² distance; it implies consistency'],
      [c(`asymptotic normality, intervals, tests ${S}`), c(m`\sqrt n\,(\hat \theta_n - \theta) \to N(0, v)`), 'in distribution + Slutsky (P)', 'a CLT for the shape, an LLN for the plugged-in variance'],
      [c(`Glivenko–Cantelli ${S}`), c(`the largest gap ${m`|\hat F_n(x) - F(x)|`} over x ${m`\to 0`}`), 'almost surely', 'why one long simulation shows the whole distribution; at each single x it is the strong law'],
      [c(`Bayesian consistency ${T}`), c(`the posterior concentrates at ${m`\theta_0`}`), 'almost surely, along the data', 'the strong law drives the observed rate (Beta–Binomial case)'],
      [c(`Bernstein–von Mises ${S}`), c(`posterior ≈ ${m`N(\hat \theta, 1/(n I(\theta_0)))`}`), 'in total variation, in probability', 'the CLT inside Bayesian inference'],
    ], 'words prose wrap'),
    symbols([['\\hat \\theta_n', 'an estimator of the parameter from n data'], ['\\hat F_n, F', 'the empirical and the true distribution function'], ['I(\\theta_0)', 'the Fisher information of one observation: how much it says about the parameter']]),
    p('Read it as a ladder. To know that an estimate is <strong>right in the end</strong> you need a law of large numbers; to know <strong>how far off</strong> it is now, you need the CLT; to use the CLT with an estimated scale, Slutsky; to be sure that <strong>your own run</strong> will do it, almost sure convergence.'),
  ]);
}

startPage({
  shell: hw08Shell('limits.html'),
  sticky: STICKY,
  memory: MEMORY,
  preserve: true,
  render: (api) => {
    const inputs = readInputs(api.state);
    dock(inputs, api.update);
    if (inputs.error) return [rejected(inputs.error)];
    const redraw = () => api.draw();
    return [
      abstract({
        question: 'Which mode of convergence does each limit theorem give, and why not a stronger one?',
        findings: [
          '<strong>Weak law</strong>: in probability, from one inequality (Chebyshev) whose bounds, 1/n, cannot be added up. <strong>Strong law</strong>: almost surely, because the fourth moment gives 1/n², which can.',
          '<strong>CLT</strong>: in distribution only. The magnified error of a run never settles: the variance of ' + m`Z_{2n} - Z_n` + ' is 2 − √2 ≈ 0.586 for every n.',
          '<strong>Slutsky</strong> joins the two (the CLT in distribution, the estimated scale in probability): this is why “± 1.96 standard errors” works, asymptotically.',
          'Asymptotic means <em>in the limit</em>: at n = 20 and p = 0.05 a nominal 95 % interval covers only 64 % of the time.',
        ],
        sections: [['laws', 'Two laws, two promises'], ['L1', 'L1 · what each proof uses'], ['L2', 'L2 · the histogram settles'], ['L3', 'L3 · one run'], ['slutsky', 'Slutsky and the delta method'], ['roles', 'Which result uses which mode']],
      }),
      anchor('laws', laws()), anchor('L1', l1(inputs)), anchor('L2', l2(inputs, redraw)), anchor('L3', l3(inputs)), anchor('slutsky', slutsky()), anchor('roles', roles()),
      p(`Earlier in the course: ${'<a href="../hw04/lln.html">HW4, the law of large numbers</a>'} and ${'<a href="../hw04/clt.html">HW4, the central limit theorem</a>'} as simulations of a random walk.`, 'small muted'),
    ];
  },
});
