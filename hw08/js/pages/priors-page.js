/* priors-page.js — how much the prior decides. E7 its influence against n; B4 a Normal mean, B3 and B5 events that
   never happened; three ways a prior (or a model) goes wrong: a zero, a scale, a wrong likelihood; credible against
   confidence; E8 Lindley's paradox; the table of examples and the balance of advantages and limits.
   [[Conjugate priors - Beta-Binomial and Normal-Normal]], examples B1–B6 and traps T5–T10, note 03 §3–4. */

import { el, field, pageLink } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { labPanel, section, table as dataTable } from '../../../assets/js/ui/lab.js';
import { plot } from '../../../assets/js/ui/plot.js';
import { m, M } from '../../../assets/js/ui/math.js';
import { nice, pct, sup } from '../../../assets/js/ui/format.js';
import { show, onCommit, numberOr } from '../../../assets/js/ui/dock.js';
import { normPdf, normCdf, betaPdf } from '../../../assets/js/core/numeric.js';
import { logGrid } from '../core/convergence.js';
import { betaPosterior, betaUpdate, normalPosterior, zeroEvents, laplaceFailure, lindley, cutPosterior, logisticPdf, credibleCoverage, waldSe } from '../core/bayes.js';
import { waldCoverage } from '../core/limits.js';
import { stickyStudy } from '../core/experiments.js';
import { readInputs, dock, rejected } from './inputs.js';
import { legend, symbols, evidenceHtml, abstract, anchor, curve, card, p, h3, MUTED, PRIOR, LIKELIHOOD, POSTERIOR } from './widgets.js';
import { hw08Shell, PAGES, STICKY, MEMORY } from './shell.js';

const HW = 'hw08', A = 'var(--s1)', B = 'var(--s2)', C = 'var(--c-third)';
const T = evidenceHtml('T'), S = evidenceHtml('S'), O = evidenceHtml('O');
const link = (href, text) => pageLink(PAGES, href, text);
const disp = (tex) => el('div', { class: 'eq', html: M`${tex}` });
const f3 = (x) => x.toFixed(3);
const iv = ([lo, hi]) => `[${f3(lo)}, ${f3(hi)}]`;

/* ---------- the dock ---------- */

function readPage(state) {
  const a = numberOr(state.pa, 5), b = numberOr(state.pb, 5), tau = numberOr(state.tau, 50), nn = numberOr(state.nn, 10), z = numberOr(state.z, 2.576);
  let error = null;
  if (!(a >= 0.5 && a <= 500 && b >= 0.5 && b <= 500)) error = `your prior’s a and b must be between 0.5 and 500 (got ${a}, ${b}).`;
  else if (!(tau >= 1 && tau <= 500)) error = `the prior’s SD τ must be between 1 and 500 (got ${tau}).`;
  else if (!(Number.isInteger(nn) && nn >= 1 && nn <= 1000)) error = `the number of measurements must be an integer between 1 and 1 000 (got ${nn}).`;
  else if (!(z >= 1 && z <= 5)) error = `z must be between 1 and 5 (got ${z}).`;
  return { a, b, tau, nn, z, error };
}

const OWN = {
  id: 'priors', label: 'this page (E7, B4, E8)',
  build(apply, later) {
    const num = (label, key, step = 'any') => { const i = el('input', { type: 'number', class: 'num', step, 'aria-label': label }); onCommit(i, () => apply({ [key]: i.value }), later); return i; };
    const a = num('your prior a', 'pa'), b = num('your prior b', 'pb'), tau = num('prior SD tau', 'tau'), nn = num('measurements', 'nn', 1), z = num('z of the test', 'z');
    return { nodes: [el('div', { class: 'row' }, [field('your prior a', a), field('your prior b', b), el('span', { class: 'vrule' }), field('prior SD τ', tau), field('measurements', nn), el('span', { class: 'vrule' }), field('z', z)])],
      refresh(v) { show(a, v.a); show(b, v.b); show(tau, v.tau); show(nn, v.nn); show(z, v.z); } };
  },
  summary: (v) => `E7: Beta(${v.a}, ${v.b}) · B4: τ = ${v.tau}, n = ${v.nn} · E8: z = ${v.z}`,
  notes: [
    '<strong>your prior a, b</strong> (E7): a fourth prior, beside the three fixed ones. a + b is its weight, in trials.',
    '<strong>τ, measurements</strong> (B4): the SD of the Normal prior and the number of measurements.',
    '<strong>z</strong> (E8): how many standard errors the observed number of heads is from a fair coin; 2.576 is a two-sided p of 0.01, 1.96 of 0.05.',
    'The seed only decides the sticky trials of “a wrong likelihood”.',
  ],
};

/* ---------- E7 · influence ---------- */

const FIXED = [{ a: 1, b: 1, name: 'uniform Beta(1, 1)', color: A }, { a: 2, b: 18, name: 'informative Beta(2, 18)', color: B }, { a: 10, b: 90, name: 'strong Beta(10, 90)', color: C }];
const DATA = [[7, 20], [70, 200], [700, 2000]];

function e7(page) {
  const all = [...FIXED, { a: page.a, b: page.b, name: `yours: Beta(${page.a}, ${page.b})`, color: MUTED }];
  const grid = logGrid(10000, 60, 10);
  const mean = (pr, n) => { const { A: x, B: y } = betaUpdate(pr.a, pr.b, 0.35 * n, n); return x / (x + y); };
  return labPanel({
    hw: HW, id: 'E7', title: 'E7 · How long does a prior matter?', name: `E7-a${page.a}-b${page.b}`,
    question: 'The success rate of an exploit. The observed rate is 0.35 in every column, only the number of trials changes. How much of the answer is the prior?',
    steps: [
      'table: the posterior mean and 95 % credible interval, for four priors and three sample sizes;',
      'plot: the posterior mean against n, always at an observed rate of 0.35 (dashed).',
    ],
    view: () => {
      const strong = FIXED[2], need = Math.ceil(9 * (page.a + page.b));
      return {
        answer: { text: `At n = 20 the same data give a mean of <strong>${f3(mean(FIXED[0], 20))}</strong> or <strong>${f3(mean(strong, 20))}</strong> depending on the prior: two different conclusions about the same exploit. At n = 2 000 the gap is ${(mean(FIXED[0], 2000) - mean(strong, 2000)).toFixed(3)}.` },
        body: [
          dataTable(['prior', ...DATA.map(([k, n]) => `${k} of ${nice(n)}`)], [
            ...all.map((pr) => [pr.name, ...DATA.map(([k, n]) => { const q = betaPosterior(pr.a, pr.b, k, n); return `${f3(q.mean)} ${iv(q.ci95)}`; })]),
            ['data alone (Wald interval)', ...DATA.map(([k, n]) => `${f3(k / n)} ${iv([k / n - 1.959964 * waldSe(k / n, n), k / n + 1.959964 * waldSe(k / n, n)])}`)],
          ], 'prose'),
          plot({ x: { min: 10, max: 10000, log: true, title: 'trials n' }, y: { min: 0, max: 0.6, title: 'posterior mean', ticks: [0, 0.1, 0.2, 0.3, 0.4, 0.5] }, width: 620, height: 250, layers: [
            { type: 'hline', at: 0.35, dash: true, color: MUTED }, ...all.map((pr) => ({ type: 'line', points: grid.map((n) => [n, mean(pr, n)]), color: pr.color, label: pr.name, dash: pr.color === MUTED ? '2 3' : false })),
          ], label: 'the posterior mean against the number of trials for four priors, all approaching 0.35' }),
          legend([...FIXED.map((pr) => ['line', pr.color, pr.name]), ['dash', MUTED, `yours: Beta(${page.a}, ${page.b}) (dotted)`], ['dash', MUTED, 'observed rate 0.35']]),
          disp('w = \\frac{a + b}{a + b + n}'),
          p(`The prior’s weight ${m`w`} counts it as ${m`a + b`} earlier trials. It falls below 10 % once ${m`n > 9(a + b)`}: 18 trials for the uniform prior, 900 for the strong one, <strong>${nice(need)}</strong> for yours.`),
        ],
        rows: all.flatMap((pr) => DATA.map(([k, n]) => { const q = betaPosterior(pr.a, pr.b, k, n); return { prior: pr.name, k, n, mean: q.mean, lo: q.ci95[0], hi: q.ci95[1] }; })),
        summary: { a: page.a, b: page.b, trialsForTenPercent: need },
      };
    },
    why: 'when the data are few, the prior is a decision, and an honest report shows what happens under several of them (a sensitivity analysis: this table). When the data are many, it stops mattering.',
  });
}

/* ---------- B4, B3, B5 · three applications ---------- */

function b4(page) {
  const mu0 = 200, sigma = 40, xbar = 150, q = normalPosterior({ mu0, tau: page.tau, sigma, n: page.nn, xbar });
  const se = sigma / Math.sqrt(page.nn), d = (c, s) => (x) => normPdf((x - c) / s) / s;
  const lo = Math.max(0, Math.min(mu0 - 2.6 * page.tau, xbar - 3 * se, 60)), hi = Math.max(mu0 + 2.6 * page.tau, xbar + 3 * se, 300);
  return labPanel({
    hw: HW, id: 'B4', title: 'B4 · Combining a prior with measurements: precisions add', name: `B4-tau${page.tau}-n${page.nn}`,
    question: `A response time is believed to be around ${mu0} ms (SD ${page.tau}). Then ${page.nn} measurement${page.nn > 1 ? 's' : ''}, each with error SD ${sigma} ms, average ${xbar} ms. Where do we end up?`,
    steps: [
      'dashed: the prior; orange: the likelihood, rescaled (what the measurements say); teal: the posterior;',
      'change τ and the number of measurements in the dock.',
    ],
    view: () => ({
      answer: { text: `The posterior is N(<strong>${q.mean.toFixed(1)}</strong>, ${q.sd.toFixed(2)}²): <strong>${(100 * q.wData).toFixed(0)} %</strong> of the weight is on the measurements. Their SE alone is ${se.toFixed(2)}; the prior ${q.sd < se * 0.97 ? `narrows it to ${q.sd.toFixed(2)}` : 'hardly changes it'}.` },
      body: [
        plot({ x: { min: lo, max: hi, title: 'response time μ (ms)' }, y: { min: 0, title: 'density' }, width: 620, height: 230, layers: [
          { type: 'line', points: curve(d(mu0, page.tau), lo, hi, 250), color: PRIOR, dash: true, label: 'prior' },
          { type: 'line', points: curve(d(xbar, se), lo, hi, 400), color: LIKELIHOOD, label: 'measurements' },
          { type: 'line', points: curve(d(q.mean, q.sd), lo, hi, 400), color: POSTERIOR, label: 'posterior' },
        ], label: 'the prior, the likelihood of the mean and the posterior for a response time' }),
        legend([['dash', PRIOR, `prior N(${mu0}, ${page.tau}²)`], ['line', LIKELIHOOD, `measurements: ${xbar} ± ${se.toFixed(1)}`], ['line', POSTERIOR, 'posterior']]),
        disp('\\frac{1}{\\tau_n^2} = \\frac{1}{\\tau^2} + \\frac{n}{\\sigma^2}, \\qquad \\mu_n = \\tau_n^2 \\left( \\frac{\\mu_0}{\\tau^2} + \\frac{n \\bar x}{\\sigma^2} \\right)'),
        symbols([['\\mu_0, \\tau', `prior mean and SD: ${mu0}, ${page.tau}`], ['\\bar x, \\sigma, n', `observed mean ${xbar}, SD of one measurement ${sigma}, ${page.nn} measurements`], ['1/\\tau^2', 'the precision: how much the prior weighs'], ['\\mu_n, \\tau_n', `posterior mean and SD: ${q.mean.toFixed(2)}, ${q.sd.toFixed(2)}`]]),
        p(`The posterior mean is pulled from ${xbar} towards ${mu0}: <em>shrinkage</em>. It is what a Kalman filter or a fusion of sensors does at every step, with the last estimate as the prior.`, 'small'),
      ],
      summary: { tau: page.tau, n: page.nn, mean: q.mean, sd: q.sd, weightOnData: q.wData },
    }),
    why: 'weak priors cost little and protect against silly answers; strong priors are worth as much as many measurements, so they must be justified.',
  });
}

function zero() {
  const z = zeroEvents(50), N = 1826213, small = laplaceFailure(N);
  return card('“It has never happened”: zero events, and Laplace’s sunrise', [
    p('A component has survived 50 trials without one failure. The point estimate of its failure rate is 0, which is useless: certain safety from 50 trials. Two ways to say something:'),
    dataTable(['', 'upper 95 % bound on the failure rate', 'how'], [
      ['exact frequentist', f3(z.exact), el('span', { html: m`1 - 0.05^{1/50}` })],
      ['Bayesian, uniform prior', f3(z.bayes), el('span', { html: `the posterior is Beta(1, 51): ${m`1 - 0.05^{1/51}`}` })],
      ['rule of three', f3(z.ruleOfThree), el('span', { html: m`3/n` })],
    ], 'prose'),
    plot({ x: { min: 0, max: 0.15, title: 'failure rate', ticks: [0, 0.05, 0.1, 0.15] }, y: { min: 0, title: 'posterior density' }, width: 620, height: 200, layers: [
      { type: 'line', points: curve((x) => betaPdf(x, 1, 51), 0.0005, 0.15, 200), color: POSTERIOR, label: 'posterior Beta(1, 51)' }, { type: 'band', band: curve((x) => betaPdf(x, 1, 51), 0.0005, z.bayes, 120).map(([x, y]) => [x, 0, y]), color: POSTERIOR }, { type: 'vline', at: z.bayes, dash: true, color: B, text: '95 % below' },
    ], label: 'the posterior of the failure rate after 50 trials without a failure: most of its mass is below 0.057' }),
    p(`The two approaches agree on the bound; the Bayesian one also gives a full distribution, with mean ${m`1/52`} = ${z.mean.toFixed(4)} instead of 0. Applications: reliability, rare attacks, safety of a drug, bugs per line of code.`),
    h3('The sunrise: the model matters more than the prior'),
    p(`Laplace asked for the probability that the sun rises tomorrow, after ${nice(N)} recorded days (5 000 years), starting from a uniform prior: ${m`(n + 1)/(n + 2)`}, so the chance of failure is ${m`${`${(small * 1e7).toFixed(2)} \\times 10^{-7}`}`}. He called it a bet of ${nice(N + 1)} to 1, then added that it is far too low for someone who knows the principle that governs days and seasons ${S}. The prior was not the weak point: the model “each day is an independent trial” was.`),
  ]);
}

/* ---------- where priors and models go wrong ---------- */

function wrong(inputs) {
  const st = stickyStudy({ seed: inputs.seed }), th = (r) => 2 * normCdf(1.959964 / Math.sqrt((1 + r) / (1 - r))) - 1;
  const lines = DATA.map(([k, n], i) => ({ type: 'line', points: curve((x) => cutPosterior(x, 0.2, k, n), 0.001, 0.1999, 400), color: [A, B, C][i], label: `${k} of ${n}` }));
  return card('Three ways to be confidently wrong', [
    el('div', { class: 'cols' }, [
      el('div', {}, [
        h3('A prior of zero (Cromwell’s rule)'),
        plot({ x: { min: 0, max: 0.4, title: 'p, the success rate', ticks: [0, 0.1, 0.2, 0.3, 0.4] }, y: { min: 0, max: 60, title: 'posterior density', ticks: [0, 20, 40] }, width: 420, height: 220, layers: [...lines, { type: 'vline', at: 0.35, dash: true, color: MUTED, text: 'truth' }], label: 'the posterior of a prior that is zero above 0.2, for more and more data: it piles up against 0.2 and never reaches the true value 0.35' }),
        legend([['line', A, '7 of 20'], ['line', B, '70 of 200'], ['line', C, '700 of 2 000'], ['dash', MUTED, 'the truth, 0.35']]),
        p(`The prior is uniform on [0, 0.2] and exactly 0 above. The truth is 0.35. The more the data insist, the more certain the posterior becomes that p is just below 0.2: ${m`P(p > 0.2 \mid \text{data}) = 0`} forever ${T}. Never give a possibility you cannot rule out a probability of exactly zero (Lindley named the rule after Cromwell ${S}).`, 'small'),
      ]),
      el('div', {}, [
        h3('A “neutral” prior that is not'),
        plot({ x: { min: -8, max: 8, title: 'log-odds ln(p/(1 − p))' }, y: { min: 0, max: 0.3, title: 'density of the log-odds', ticks: [0, 0.1, 0.2] }, width: 420, height: 220, layers: [{ type: 'line', points: curve(logisticPdf, -8, 8, 200), color: A, label: 'uniform p, seen as log-odds' }, { type: 'hline', at: 1 / 16, dash: true, color: MUTED }], label: 'the density of the log-odds when p is uniform: a bell, not a flat line' }),
        legend([['line', A, 'what a uniform prior on p says about the log-odds'], ['dash', MUTED, 'flat on this range']]),
        p(`Uniform on p is a bell on the log-odds: it says that odds near 1 : 1 are more likely than extreme ones. Ignorance about a parameter is not ignorance about its transformations ${T}. Jeffreys’ priors, built from the Fisher information, do not depend on the scale ${S}; they are a convention, not a certificate of neutrality.`, 'small'),
      ]),
    ]),
    h3('A wrong likelihood'),
    p(`The credible interval assumes independent trials. Let each trial repeat the previous one with probability ρ (sticky trials, the correlation of ${link('root-n.html', 'Why √n')}) and count how often a 95 % credible interval with n = 1 000 contains the true rate:`),
    dataTable(['correlation ρ', 'coverage, 4 000 simulated data sets', 'predicted'], st.map((r) => [String(r.rho), pct(r.coverage, 1), pct(th(r.rho), 1)])),
    p(`The prior is innocent here, and more data do not help: the interval gets narrower around a claim that is already too narrow by a factor ${m`\sqrt{(1+\rho)/(1-\rho)}`} = 3 at ρ = 0.8. In general, if the model is wrong the posterior concentrates on the parameter closest to the truth in the Kullback–Leibler sense, and its credible sets are not valid confidence sets (Kleijn & van der Vaart, 2012 ${S}). The frequentist interval has the same disease.`),
  ]);
}

/* ---------- credible against confidence ---------- */

function credible() {
  const rows = [[20, 0.35], [20, 0.05], [200, 0.35]];
  const cell = (n, q) => [pct(waldCoverage(n, q), 1), pct(credibleCoverage(1, 1, n, q), 1), pct(credibleCoverage(2, 18, n, q), 1), pct(credibleCoverage(10, 90, n, q), 1)];
  const q = betaPosterior(1, 1, 7, 20), se = waldSe(0.35, 20);
  return card('A credible interval is not a confidence interval', [
    el('div', { class: 'cols' }, [
      el('div', { class: 'two-box' }, [h3('Confidence (frequentist)'), p(`“In 95 % of repetitions, the interval computed like this contains p.” It speaks about the <em>procedure</em>. With 7 of 20: ${iv([0.35 - 1.959964 * se, 0.35 + 1.959964 * se])}.`, 'small')]),
      el('div', { class: 'two-box' }, [h3('Credible (Bayesian)'), p(`“Given these data and this prior, p is in the interval with probability 95 %.” It speaks about <em>p</em>. With 7 of 20 and a uniform prior: ${iv(q.ci95)}.`, 'small')]),
    ]),
    p('How often do they contain the true p, if one insists on repeating the experiment? Exactly, summing over every possible number of successes:'),
    dataTable(['n, true p', 'Wald 95 %', 'credible, uniform', 'credible, Beta(2, 18)', 'credible, Beta(10, 90)'], rows.map(([n, q0]) => [`n = ${n}, p = ${q0}`, ...cell(n, q0)])),
    p(`The uniform credible interval does well even where Wald’s breaks (n = 20, p = 0.05). The strong prior, believing p ≈ 0.1, covers p = 0.35 practically <strong>never</strong> at n = 20: a correct Bayesian statement and, for someone who repeats the experiment at p = 0.35, always wrong. A 95 % credible interval promises 95 % of the belief one has put in.`),
  ]);
}

/* ---------- E8 · Lindley ---------- */

function e8(page) {
  const ns = logGrid(1e8, 70, 10).filter((n) => n >= 10), rows = ns.map((n) => lindley(n, page.z)), small = (x) => (x >= 0.001 ? String(+x.toPrecision(2)) : `${+(x / 10 ** Math.floor(Math.log10(x))).toFixed(1)} × 10${sup(Math.floor(Math.log10(x)))}`), show4 = [100, 10000, 1000000, 100000000].map((n) => lindley(n, page.z));
  const cross = rows.find((r) => r.pH0 > 0.5);
  return labPanel({
    hw: HW, id: 'E8', title: 'E8 · Lindley’s paradox: the same data, opposite conclusions', name: `E8-z${page.z}`,
    question: `Flip a coin n times and get a number of heads that is z = ${page.z} standard errors from a fair coin. The p-value is fixed by z. What does the posterior say, starting from “fair” and “not fair” at 50 : 50, and if not fair, any bias equally likely?`,
    steps: [
      'orange: the p-value (two-sided, exact binomial). It stays about constant, because z does;',
      'teal: P(fair | data). It goes to 1 as n grows;',
      'n is logarithmic, from 10 to 100 million.',
    ],
    view: () => ({
      answer: { text: `At z = ${page.z} the p-value is about ${small(show4[2].p)} at every n${page.z >= 1.96 ? ', which rejects the fair coin at the usual 5 % level,' : ','} while P(fair | data) is ${show4[0].pH0.toFixed(2)} at n = 100, ${show4[1].pH0.toFixed(2)} at 10 000 and <strong>${show4[2].pH0.toFixed(2)}</strong> at a million${cross && cross.n > 10 ? `; it passes 50 % at n ≈ ${nice(cross.n)}` : ''}. ${page.z < 1.96 ? 'Here neither side rejects the fair coin; raise z above 1.96 to see them disagree.' : show4[2].pH0 > 0.5 ? 'Same data, opposite conclusions.' : `At this z the two still agree at a million flips: the disagreement needs an even larger n${show4[3].pH0 > 0.5 ? ' (it is there at 100 million)' : ''}.`}` },
      body: [
        plot({ x: { min: 10, max: 1e8, log: true, title: 'flips n' }, y: { min: 0, max: 1, title: 'probability', ticks: [0, 0.25, 0.5, 0.75] }, width: 620, height: 250, layers: [
          { type: 'hline', at: 0.05, dash: true, color: MUTED },
          { type: 'line', points: rows.map((r) => [r.n, r.p]), color: B, label: 'p-value' }, { type: 'line', points: rows.map((r) => [r.n, r.pH0]), color: A, label: 'P(fair | data)' },
        ], label: 'the p-value stays near its value while the posterior probability of a fair coin rises to one' }),
        legend([['line', B, 'p-value'], ['line', A, 'P(fair | data), prior 50 : 50'], ['dash', MUTED, '0.05']]),
        dataTable(['n', 'heads', 'p-value', 'Bayes factor for fair', 'P(fair | data)'], show4.map((r) => [nice(r.n), nice(r.k), r.p >= 0.001 ? r.p.toPrecision(3) : small(r.p), r.bf01 < 0.01 ? small(r.bf01) : r.bf01 < 1000 ? r.bf01.toFixed(2) : nice(Math.round(r.bf01)), r.pH0.toFixed(4)])),
        disp('\\text{BF}_{01} = \\frac{P(\\text{data} \\mid H_0)}{P(\\text{data} \\mid H_1)} = (n + 1) \\frac{n!}{k!\\,(n-k)!}\\, 2^{-n}, \\qquad P(H_0 \\mid \\text{data}) = \\frac{\\text{BF}_{01}}{1 + \\text{BF}_{01}}'),
        symbols([['H_0, H_1', 'the coin is fair (p = ½); any bias, all equally likely'], ['\\text{BF}_{01}', 'the Bayes factor: how many times better H₀ predicts the data than H₁'], ['k', 'the number of heads; rounded to an integer, so z and p are only approximately constant']]),
        p(`<strong>Why they disagree.</strong> They answer different questions. The p-value asks how surprising the data are if the coin is fair; it never looks at the alternative. With a million flips, z = ${page.z} means ${(show4[2].k / show4[2].n * 100).toFixed(2)} % heads. ${show4[2].pH0 > 0.5 ? 'That effect is so small that a fair coin predicts it better than' : 'The effect is tiny, but a large z still outweighs the penalty of'} “any bias, all equally likely”, a hypothesis that spends almost all its prior on biases the data have already excluded. The choice of that alternative decides the Bayesian answer too: with a prior concentrated near ½ the two would be closer.`),
        p(`Jeffreys had already described the effect; Lindley’s 1957 paper made it famous ${S}. Its practical side is Lindley’s: a 5 % result in a small sample does not mean the same as a 5 % result in a large one ${S}.`, 'small'),
      ],
      rows: rows.map((r) => ({ n: r.n, k: r.k, p: r.p, bf01: r.bf01, pH0: r.pH0 })),
      summary: { z: page.z, at: show4.map((r) => ({ n: r.n, k: r.k, p: r.p, pH0: r.pH0 })) },
    }),
    why: 'a significant result in a huge sample is usually a tiny effect. Report the effect and its interval, and say what alternative you have in mind.',
  });
}

/* ---------- the balance ---------- */

function balance() {
  const c = (html) => el('span', { html });
  return card('The balance: examples, advantages, limits, influence', [
    dataTable(['example', 'prior', 'likelihood', 'applied to', 'lesson'], [
      [c('<a href="conditional.html#B1">B1 alarms</a>'), 'base rate of attacks', 'sensitivity and specificity', 'alert triage, medical tests, spam', 'one piece of moderate evidence does not beat a small prior; odds multiply'],
      ['E7 exploit', 'Beta, weak to strong', 'binomial', 'success, defect, conversion rates', 'the prior decides at n = 20, fades by n = 2 000'],
      ['B4 response time', 'normal', 'normal, known σ', 'sensor fusion, calibration', 'precisions add; estimates shrink'],
      ['zero events', 'uniform', 'binomial, no events', 'reliability, rare events', 'a full posterior where the estimate 0 is useless'],
      ['sunrise', 'uniform', 'Bernoulli trials', 'prediction', 'the model matters more than the prior'],
      ['E8 Lindley', 'point null against “anything”', 'binomial, n large', 'testing', 'p-value and posterior can disagree sharply'],
    ], 'words prose wrap'),
    el('div', { class: 'cols' }, [
      el('div', { class: 'two-box' }, [h3('Advantages'), el('ul', {}, [
        'probability statements about the parameter itself;', 'knowledge from before is used, and written down where it can be criticised;', `updating is sequential and indifferent to the order ${T};`, 'it works for small samples and for events never seen, where point estimates fail;', `decisions follow from the expected cost under the posterior ${T}.`,
      ].map((t) => el('li', { html: t })))]),
      el('div', { class: 'two-box' }, [h3('Limits'), el('ul', {}, [
        'the prior is a choice, decisive for small n: report several;', `a zero prior can never be corrected ${T}, and a scale chosen for convenience is not neutral;`, 'outside conjugate models the evidence is an integral with no formula: simulation (MCMC) or approximations;', `a wrong model gives a narrow posterior around the wrong place ${S};`, 'the answer can contradict a p-value, and both can be reasonable.',
      ].map((t) => el('li', { html: t })))]),
    ]),
    p(`<strong>Influence on conclusions.</strong> The prior counts as ${m`a + b`} trials (Beta) or as a precision ${m`1/\tau^2`} (normal); its weight falls like ${m`(a + b)/(a + b + n)`}. It decides when the data are few, disappears when they are many, and stays forever if it is zero. The likelihood is used by both schools, so a wrong model hurts both. Where to be careful is therefore the same for everyone: a small sample, an unstated model, and an alternative that nobody has written down. ${O}`),
  ]);
}

startPage({
  shell: hw08Shell('priors.html'),
  sticky: STICKY,
  memory: MEMORY,
  preserve: true,
  render: (api) => {
    const inputs = readInputs(api.state), page = readPage(api.state);
    const error = inputs.error ?? page.error;
    dock({ ...inputs, error }, api.update, OWN, page);
    if (error) return [rejected(error)];
    return [
      abstract({
        question: 'How much do the prior and the likelihood influence the conclusion, when are they useful, and when do they mislead?',
        findings: [
          '<strong>The prior decides when the data are few</strong>: the same 7 of 20 give a mean of 0.36 or 0.14. At 2 000 trials the priors agree within 0.012; a prior worth a + b trials weighs less than 10 % after 9(a + b) of them.',
          '<strong>It is useful where a point estimate is not</strong>: after 50 trials without a failure the rate is not 0 but below 0.057 with probability 95 %.',
          '<strong>It misleads when it is zero, when its scale is arbitrary, or when the model is wrong</strong>: with a correlation of 0.8 between trials a “95 %” interval covers 49 %.',
          '<strong>It can contradict a p-value</strong> (Lindley): with a million flips, p = 0.01 and P(fair | data) = 0.97.',
        ],
        sections: [['E7', 'E7 · how long does a prior matter?'], ['B4', 'B4 · precisions add'], ['zero', 'Zero events and the sunrise'], ['wrong', 'Three ways to be confidently wrong'], ['credible', 'Credible against confidence'], ['E8', 'E8 · Lindley’s paradox'], ['balance', 'The balance']],
      }),
      anchor('E7', e7(page)), anchor('B4', b4(page)), anchor('zero', zero()), anchor('wrong', wrong(inputs)), anchor('credible', credible()), anchor('E8', e8(page)), anchor('balance', balance()),
    ];
  },
});
