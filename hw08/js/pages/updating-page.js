/* updating-page.js — prior, likelihood, posterior. Bayes by hand on three hypotheses; the same with a continuum
   (U1, three curves and the weighted average); E6 three priors learning from one stream of data (the second and last
   animation); sequential = batch; why updating is central; examples of priors and likelihoods and how much they
   decide; advantages and limits. [[Bayesian updating - prior, likelihood, posterior]], [[Conjugate priors -
   Beta-Binomial and Normal-Normal]], note 03 §2–4, examples B1–B6. */

import { el, field, pageLink } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { labPanel, table as dataTable } from '../../../assets/js/ui/lab.js';
import { plot } from '../../../assets/js/ui/plot.js';
import { barChart } from '../../../assets/js/ui/barchart.js';
import { m, M } from '../../../assets/js/ui/math.js';
import { nice } from '../../../assets/js/ui/format.js';
import { show, onCommit, numberOr } from '../../../assets/js/ui/dock.js';
import { logGrid } from '../core/convergence.js';
import { betaPosterior, betaUpdate, priorCurve, likelihoodCurve, posteriorCurve, posteriorPath, discretePosterior, normalPosterior, zeroEvents, lindley } from '../core/bayes.js';
import { updatingStream } from '../core/experiments.js';
import { readInputs, dock, rejected } from './inputs.js';
import { legend, symbols, evidenceHtml, abstract, anchor, curve, card, p, h3, MUTED, PRIOR, LIKELIHOOD, POSTERIOR } from './widgets.js';
import { hw08Shell, PAGES, STICKY, MEMORY } from './shell.js';

const HW = 'hw08';
const T = evidenceHtml('T'), S = evidenceHtml('S');
const link = (href, text) => pageLink(PAGES, href, text);
const disp = (tex) => el('div', { class: 'eq', html: M`${tex}` });
const f3 = (x) => x.toFixed(3);

/* ---------- the dock: U1 (a, b, k, n) and E6 (p0) ---------- */

function readPage(state) {
  const a = numberOr(state.a, 2), b = numberOr(state.b, 18), k = numberOr(state.k, 7), n = numberOr(state.n, 20), p0 = numberOr(state.p0, 0.35);
  let error = null;
  if (!(a >= 0.5 && a <= 500 && b >= 0.5 && b <= 500)) error = `the prior’s a and b must be between 0.5 and 500 (got ${a}, ${b}).`;
  else if (!(Number.isInteger(n) && n >= 0 && n <= 2000)) error = `n must be an integer between 0 and 2 000 (got ${n}).`;
  else if (!(Number.isInteger(k) && k >= 0 && k <= n)) error = `k must be an integer between 0 and n = ${n} (got ${k}).`;
  else if (!(p0 >= 0.02 && p0 <= 0.98)) error = `the true rate p₀ must be between 0.02 and 0.98 (got ${p0}).`;
  return { a, b, k, n, p0, error };
}

const OWN = {
  id: 'updating', label: 'this page (U1, E6)',
  build(apply, later) {
    const num = (label, key, step = 'any') => { const i = el('input', { type: 'number', class: 'num', step, 'aria-label': label }); onCommit(i, () => apply({ [key]: i.value }), later); return i; };
    const a = num('prior a', 'a'), b = num('prior b', 'b'), k = num('successes k', 'k', 1), n = num('trials n', 'n', 1), p0 = num('true rate', 'p0', 0.05);
    return { nodes: [el('div', { class: 'row' }, [field('prior a', a), field('prior b', b), field('successes k', k), field('trials n', n), el('span', { class: 'vrule' }), field('true rate p₀ (E6)', p0)])],
      refresh(v) { show(a, v.a); show(b, v.b); show(k, v.k); show(n, v.n); show(p0, v.p0); } };
  },
  summary: (v) => `U1: Beta(${v.a}, ${v.b}), ${v.k} of ${v.n} · E6: p₀ = ${v.p0}`,
  notes: [
    '<strong>a, b</strong> (U1): the prior Beta(a, b). Read it as a + b earlier trials, a of them successes: Beta(1, 1) is uniform, Beta(10, 90) is “I have seen 100 trials, 10 successes”.',
    '<strong>k, n</strong> (U1): the data, k successes in n trials. n = 0 leaves the prior as it is.',
    '<strong>p₀</strong> (E6): the true success rate from which the stream of data is drawn. The seed decides the draws.',
  ],
};

/* ---------- the three components ---------- */

const THETA = [0.2, 0.5, 0.8], HAND_PRIOR = [0.5, 0.25, 0.25];
const HAND_LIK = THETA.map((t) => 3 * t * t * (1 - t));   // 2 successes in 3 trials

function components() {
  const d = discretePosterior(HAND_PRIOR, HAND_LIK);
  const cell = (html) => el('span', { html });
  return card('Three components, one multiplication', [
    disp('\\pi(\\theta \\mid x) = \\frac{L(\\theta; x)\\, \\pi(\\theta)}{m(x)} \\qquad m(x) = \\sum_{\\theta} L(\\theta; x)\\, \\pi(\\theta)'),
    dataTable(['component', 'symbol', 'it answers', 'a distribution over θ?'], [
      ['prior', cell(m`\pi(\theta)`), 'what do we believe before the data? (past studies, physics, experts, or deliberate vagueness)', 'yes'],
      ['likelihood', cell(m`L(\theta; x) = p(x \mid \theta)`), 'how well does each θ predict the data we saw?', 'no: it ranks the values of θ'],
      ['posterior', cell(m`\pi(\theta \mid x)`), 'what do we believe after the data?', 'yes'],
      ['evidence', cell(m`m(x)`), 'how probable were these data, all θ considered? It makes the posterior add up to 1', 'no: one number'],
    ], 'words prose wrap'),
    h3('By hand, with nothing hidden'),
    p(`An exploit works with probability θ, and only three values are possible: 0.2 (patched), 0.5 (partly), 0.8 (vulnerable). We believe ½, ¼, ¼. We try it 3 times and it works <strong>2</strong>. The likelihood of each θ is ${m`3\,\theta^2 (1 - \theta)`}.`),
    el('div', { class: 'cols' }, [
      el('div', {}, [dataTable(['θ', 'prior', 'likelihood', 'prior × likelihood', 'posterior'], [
        ...THETA.map((t, i) => [String(t), f3(HAND_PRIOR[i]), f3(HAND_LIK[i]), f3(d.product[i]), f3(d.posterior[i])]),
        ['sum', '1', '', `m(x) = ${f3(d.evidence)}`, '1'],
      ]), p('1. multiply each row; 2. add the products: that is the evidence; 3. divide each product by it.', 'small')]),
      el('div', {}, [
        barChart({ categories: THETA.map((t) => `θ = ${t}`), yTitle: '', width: 420, height: 220, series: [{ label: 'prior', color: PRIOR, values: HAND_PRIOR }, { label: 'posterior', color: POSTERIOR, values: d.posterior }] }),
        legend([['bar', PRIOR, 'prior'], ['bar', POSTERIOR, 'posterior']]),
      ]),
    ]),
    p(`Two successes out of three moved belief from 0.2 towards 0.5 and 0.8: ${f3(d.posterior[0])}, ${f3(d.posterior[1])}, ${f3(d.posterior[2])}. θ = 0.2 fell from 0.50 to ${d.posterior[0].toFixed(2)}, but did not vanish: it was the favourite before. With a continuum of θ the sum becomes an integral and nothing else changes.`),
  ]);
}

/* ---------- U1 · three curves ---------- */

function u1(page) {
  const { a, b, k, n } = page, q = betaPosterior(a, b, k, n), priorMean = a / (a + b), mle = n ? k / n : null;
  const xs = [0.002, 0.998], top = Math.min(40, Math.max(...curve((x) => Math.max(priorCurve(x, a, b), posteriorCurve(x, a, b, k, n)), 0.02, 0.98, 150).map(([, y]) => y)) * 1.1);
  return labPanel({
    hw: HW, id: 'U1', title: 'U1 · Prior × likelihood = posterior', name: `U1-a${a}-b${b}-k${k}-n${n}`,
    question: `A success rate p anywhere between 0 and 1, a prior Beta(${a}, ${b}), and ${k} successes in ${n} trials. What do we believe now?`,
    steps: [
      'dashed: the prior; orange: the likelihood, rescaled to have area 1 so that it can be drawn on the same axis; teal: the posterior;',
      'where the prior or the likelihood is low, the product is low: the posterior lives where <em>both</em> allow it;',
      'change a, b, k, n in the dock.',
    ],
    view: () => ({
      answer: { text: n === 0 ? `No data yet: the posterior <strong>is</strong> the prior, with mean ${f3(priorMean)}.`
        : `The posterior is Beta(${q.A}, ${q.B}): mean <strong>${f3(q.mean)}</strong>, 95 % credible interval [${f3(q.ci95[0])}, ${f3(q.ci95[1])}]. The data alone would say ${f3(mle)}; the prior, ${f3(priorMean)}, has weight <strong>${(100 * q.w).toFixed(0)} %</strong>.` },
      body: [
        plot({ x: { min: 0, max: 1, title: 'p, the success rate', ticks: [0, 0.2, 0.4, 0.6, 0.8, 1] }, y: { min: 0, max: top, title: 'density' }, width: 620, height: 250, layers: [
          { type: 'line', points: curve((x) => priorCurve(x, a, b), ...xs, 250), color: PRIOR, dash: true, label: 'prior' },
          ...(n ? [{ type: 'line', points: curve((x) => likelihoodCurve(x, k, n), ...xs, 250), color: LIKELIHOOD, label: 'likelihood, rescaled' }] : []),
          { type: 'line', points: curve((x) => posteriorCurve(x, a, b, k, n), ...xs, 400), color: POSTERIOR, label: 'posterior' },
        ], label: 'the prior, the rescaled likelihood and the posterior densities of the success rate' }),
        legend([['dash', PRIOR, `prior Beta(${a}, ${b})`], ['line', LIKELIHOOD, 'likelihood, rescaled to area 1'], ['line', POSTERIOR, `posterior Beta(${q.A}, ${q.B})`]]),
        disp('\\text{Beta}(a, b) \\ \\to\\ \\text{Beta}(a + k,\\ b + n - k)'),
        p(`Updating is <strong>adding counts</strong> ${T}:${M`p^k (1-p)^{n-k} \cdot p^{a-1} (1-p)^{b-1} \\ &= p^{a+k-1} (1-p)^{b+n-k-1}`}A prior that stays in its family is called <em>conjugate</em>. The posterior mean is a weighted average of the prior’s mean and the observed rate:`),
        disp('\\frac{a + k}{a + b + n} = w\\,\\frac{a}{a + b} + (1 - w)\\,\\frac{k}{n}, \\qquad w = \\frac{a + b}{a + b + n}'),
        n ? el('div', { class: 'wbar', role: 'img', 'aria-label': `weight of the prior ${(100 * q.w).toFixed(0)} percent, of the data ${(100 - 100 * q.w).toFixed(0)} percent` }, [
          el('span', { class: 'w-prior', style: `flex: ${q.w} 1 0` }, [el('b', { text: `prior ${(100 * q.w).toFixed(0)} %` })]), el('span', { class: 'w-data', style: `flex: ${1 - q.w} 1 0` }, [el('b', { text: `data ${(100 - 100 * q.w).toFixed(0)} %` })]),
        ]) : null,
        n ? p(`${(100 * q.w).toFixed(0)} % × ${f3(priorMean)} + ${(100 - 100 * q.w).toFixed(0)} % × ${f3(mle)} = ${f3(q.mean)} (the weights are rounded).`, 'small') : null,
        symbols([['a + b', 'the weight of the prior, counted in trials'], ['k, n', 'successes and trials observed'], ['w', 'the share of the prior in the posterior mean; it fades like (a + b)/n'], ['\\text{credible interval}', 'the interval that contains p with probability 95 %, given the data and the prior']]),
      ].filter(Boolean),
      summary: { a, b, k, n, posterior: [q.A, q.B], mean: q.mean, ci95: q.ci95, sd: q.sd, weightPrior: q.w },
    }),
    why: 'every Bayesian result has this shape: what was believed, weighed by how well each possibility predicts what was seen.',
    notes: ['The likelihood alone is not a distribution over p: its area is 1/(n + 1). Rescaled to area 1 it equals the posterior of a uniform prior, which is why Beta(1, 1) makes the orange and the teal curves coincide.'],
  });
}

/* ---------- E6 · three priors learning (animated) ---------- */

const PRIORS = [
  { a: 1, b: 1, name: 'uniform Beta(1, 1)', color: 'var(--s1)' },
  { a: 2, b: 18, name: 'informative Beta(2, 18)', color: 'var(--s2)' },
  { a: 10, b: 90, name: 'strong Beta(10, 90)', color: 'var(--c-third)' },
];
const E6_N = 2000;
const e6 = { key: null, node: null, timer: null };
const stopE6 = () => { if (e6.timer) clearInterval(e6.timer); e6.timer = null; };

function e6Panel(inputs, page) {
  const key = `${inputs.seed}|${page.p0}`;
  if (e6.key === key) return e6.node;   // the dock’s other values (U1) must not restart the animation
  stopE6();
  e6.key = key;
  e6.node = e6Build(inputs, page.p0);
  return e6.node;
}

function e6Build(inputs, p0) {
  const data = updatingStream({ p0, n: E6_N, seed: inputs.seed });
  const cum = new Int32Array(E6_N + 1);
  data.forEach((x, i) => { cum[i + 1] = cum[i] + x; });
  const grid = [...new Set([0, ...logGrid(E6_N, 90)])];
  const ribbons = PRIORS.map((pr) => posteriorPath({ a: pr.a, b: pr.b, data, grid }));
  const frames = [];
  for (let n = 0; n <= E6_N; n = n < 50 ? n + 1 : Math.min(E6_N, Math.ceil(n * 1.06)) + (n === E6_N ? 1 : 0)) frames.push(n);
  const marks = [0, 1, 5, 20, 50, 200, 1000, 2000];
  let cur = E6_N;
  const status = el('p', { class: 'small e1-status', role: 'status' }), top = el('div'), bottom = el('div'), cards = el('div');
  const play = el('button', { type: 'button', class: 'primary' });
  const xMax = Math.min(1, p0 + 0.45);
  const draw = () => {
    const k = cum[cur], posts = PRIORS.map((pr) => betaPosterior(pr.a, pr.b, k, cur));
    status.innerHTML = cur === 0 ? 'No data yet: three different beliefs.' : `After <strong>${nice(cur)}</strong> trials, <strong>${nice(k)}</strong> successes (rate ${(k / cur).toFixed(3)}; true rate ${p0}). Last trial: ${data[cur - 1] ? 'success' : 'failure'}.`;
    top.replaceChildren(plot({
      x: { min: 0, max: xMax, title: 'p, the success rate' }, y: { min: 0, title: 'posterior density' }, width: 620, height: 240,
      layers: [
        ...PRIORS.map((pr, i) => ({ type: 'line', points: curve((x) => posteriorCurve(x, pr.a, pr.b, k, cur), 0.001, xMax - 0.0005, 600), color: pr.color, label: pr.name, hover: cur > 0 || i > 0 })),
        { type: 'vline', at: p0, dash: true, color: MUTED, text: 'true rate' },
      ],
      label: `the three posterior densities after ${cur} trials`,
    }));
    bottom.replaceChildren(plot({
      x: { min: 1, max: E6_N, log: true, title: 'trials n' }, y: { min: 0, max: 1, title: '95 % credible interval', ticks: [0, 0.25, 0.5, 0.75] }, width: 620, height: 240,
      layers: [
        ...PRIORS.flatMap((pr, i) => {
          const upto = ribbons[i].filter((r) => r.n >= 1 && r.n <= cur);
          return [{ type: 'band', band: upto.map((r) => [r.n, r.lo, r.hi]), color: pr.color }, { type: 'line', points: upto.map((r) => [r.n, r.mean]), color: pr.color, label: `${pr.name}, mean` }];
        }),
        { type: 'hline', at: p0, dash: true, color: MUTED },
        ...(cur < E6_N && cur > 0 ? [{ type: 'vline', at: cur, dash: true, color: MUTED }] : []),
      ],
      label: 'the posterior means and their 95 percent credible intervals against the number of trials',
    }));
    cards.replaceChildren(dataTable(['prior', 'posterior mean', '95 % credible interval', 'weight of the prior'], PRIORS.map((pr, i) => [pr.name, f3(posts[i].mean), `[${f3(posts[i].ci95[0])}, ${f3(posts[i].ci95[1])}]`, `${(100 * posts[i].w).toFixed(posts[i].w < 0.1 ? 1 : 0)} %`])));
    play.textContent = e6.timer ? '❚❚ Pause' : cur >= E6_N ? '▶ Play from the start' : '▶ Play';
  };
  const tick = () => { const next = frames.find((n) => n > cur); cur = next ?? E6_N; if (cur >= E6_N) stopE6(); draw(); };
  play.addEventListener('click', () => {
    if (e6.timer) { stopE6(); draw(); return; }
    if (cur >= E6_N) cur = 0;
    e6.timer = setInterval(tick, 120);
    draw();
  });
  const step = el('button', { type: 'button', text: 'Step ▸', onclick: () => { stopE6(); cur = cur >= E6_N ? 0 : marks.find((v) => v > cur) ?? E6_N; draw(); } });
  draw();
  const at = (n) => PRIORS.map((pr) => betaPosterior(pr.a, pr.b, cum[n], n)), a20 = at(20), aN = at(E6_N);
  const means = (q) => q.map((v) => v.mean), spread = (q) => Math.max(...means(q)) - Math.min(...means(q));
  const misses = PRIORS.filter((pr, i) => !(aN[i].ci95[0] <= p0 && p0 <= aN[i].ci95[1])), gap = spread(a20);
  const verdict = !misses.length ? ' and all three intervals contain the true rate' : misses.some((pr) => pr.a === 1) ? ', and the uniform prior’s interval misses the true rate, as happens about once in twenty runs' : `, and the interval of the ${misses.map((pr) => pr.name).join(' and the ')} still misses the true rate: far from the truth, a heavy prior needs more than 2 000 trials to be outweighed`;
  return labPanel({
    hw: HW, id: 'E6', title: 'E6 · Three beliefs, one stream of data', name: `E6-p${p0}-seed${inputs.seed}`,
    question: `Three people believe different things about a success rate. They watch the same 2 000 trials (true rate ${p0}) and update after each one. Do they end up believing the same thing, and how fast?`,
    steps: [
      'top: the three beliefs about p, after the trials seen so far. Dashed: the true rate;',
      'bottom: their means and 95 % credible intervals against n (logarithmic axis);',
      'press ▶ Play: one trial at a time for the first 50, then in batches; or Step.',
    ],
    controls: [play, step],
    view: () => ({
      answer: { text: `At n = 20 the three beliefs differ by <strong>${spread(a20).toFixed(2)}</strong> (means ${means(a20).map(f3).join(', ')})${gap > 0.1 ? ': the prior decides' : ': the priors happen to point to the same place'}. After 2 000 trials they differ by <strong>${spread(aN).toFixed(3)}</strong> (${means(aN).map(f3).join(', ')})${verdict}. Each belief narrows like ${m`1/\sqrt n`}.` },
      body: [status, top, bottom, legend([...PRIORS.map((pr) => ['line', pr.color, pr.name]), ['dash', MUTED, 'true rate']]), cards],
      rows: grid.map((n, j) => ({ n, ...Object.fromEntries(PRIORS.flatMap((pr, i) => [[`mean_${pr.a}_${pr.b}`, ribbons[i][j].mean], [`lo_${pr.a}_${pr.b}`, ribbons[i][j].lo], [`hi_${pr.a}_${pr.b}`, ribbons[i][j].hi]])) })),
      summary: { seed: inputs.seed, p0, at20: means(a20), at2000: means(aN) },
    }),
    why: `this is where the two halves of the homework meet. The observed rate converges to p₀ almost surely (strong law, ${link('convergence.html', 'Convergence')}), the weight of the prior goes to 0, and the posterior’s SD shrinks like ${m`1/\sqrt n`} (${link('root-n.html', 'Why √n')}): so the posterior concentrates on the truth ${T}.`,
    notes: [`The concentration is proved by the same tools: the posterior mean is ${m`w\,\frac{a}{a+b} + (1 - w)\,\frac{k}{n}`}, with ${m`w \to 0`} and ${m`k/n \to p_0`} a.s.; the posterior variance is ${m`\frac{\mu(1-\mu)}{a+b+n+1} \to 0`}, with ${m`\mu`} the posterior mean; Chebyshev does the rest. For regular models in general the posterior becomes normal, centred at the maximum-likelihood estimate with variance ${m`1/(n\,I(\theta_0))`} (Bernstein–von Mises, van der Vaart 1998 ${S}), provided that the model contains the truth and the prior does not exclude it.`],
  });
}

/* ---------- sequential = batch ---------- */

function sequential() {
  const chunks = [[2, 5], [3, 10], [2, 5]];
  const run = (order) => { let a = 2, b = 18; return order.map((i) => { const [k, n] = chunks[i]; ({ A: a, B: b } = betaUpdate(a, b, k, n)); return `Beta(${a}, ${b})`; }); };
  const x = run([0, 1, 2]), y = run([2, 0, 1]);
  return card('Today’s posterior is tomorrow’s prior', [
    p('The data arrive in three pieces: 2 of 5, 3 of 10, 2 of 5. Update after each, in two different orders, and once at the end with all 7 of 20:'),
    dataTable(['', 'start', 'after the first', 'after the second', 'after the third'], [
      ['in order 1, 2, 3', 'Beta(2, 18)', ...x], ['in order 3, 1, 2', 'Beta(2, 18)', ...y], ['all at once: 7 of 20', 'Beta(2, 18)', '', '', `Beta(${betaUpdate(2, 18, 7, 20).A}, ${betaUpdate(2, 18, 7, 20).B})`],
    ], 'prose'),
    disp('\\pi(\\theta \\mid x_1, x_2) &\\propto p(x_1 \\mid \\theta)\\, p(x_2 \\mid \\theta)\\, \\pi(\\theta) \\\\ &\\propto p(x_2 \\mid \\theta)\\, \\pi(\\theta \\mid x_1)'),
    p(`The result is the same ${T}, as long as the observations are independent given θ: a product does not depend on the order or the grouping of its factors. So the posterior is a complete <strong>state</strong>: the old data can be forgotten (like Welford’s running mean and variance in ${'<a href="../hw05/welford.html">HW5</a>'}).`),
  ]);
}

/* ---------- why updating is central ---------- */

function why() {
  return card('Why updating is central', [
    el('ul', {}, [
      `<strong>It is coherent.</strong> Planning to change one’s probabilities any other way exposes one to bets that lose for certain (Lewis, published by Teller 1973 ${S}; the assumptions are debated).`,
      `<strong>It answers the question asked</strong>: a probability for θ given these data, “p is in [0.18, 0.57] with probability 95 %”.`,
      `<strong>It learns online</strong>: the posterior is a complete state, and it concentrates on the truth (E6).`,
      `<strong>It predicts and decides</strong>: the next trial succeeds with probability ${m`(a + k)/(a + b + n)`}; under squared cost the best estimate is the posterior mean ${T}.`,
    ].map((t) => el('li', { html: t }))),
  ]);
}

/* ---------- examples: how much the prior decides ---------- */

const FIXED = [[1, 1, 'uniform Beta(1, 1)'], [2, 18, 'informative Beta(2, 18)'], [10, 90, 'strong Beta(10, 90)']];
const DATA = [[7, 20], [70, 200], [700, 2000]];

function examples() {
  const cell = ([k, n], a, b) => { const q = betaPosterior(a, b, k, n); return `${f3(q.mean)} [${f3(q.ci95[0])}, ${f3(q.ci95[1])}]`; };
  const b4 = normalPosterior({ mu0: 200, tau: 50, sigma: 40, n: 10, xbar: 150 }), z = zeroEvents(50), L = [100, 1e4, 1e6].map((n) => lindley(n));
  return card('Examples: what the prior and the likelihood decide', [
    h3('The success rate of an exploit: the same observed rate, 0.35, three priors'),
    dataTable(['prior', ...DATA.map(([k, n]) => `${k} of ${nice(n)}`)], [
      ...FIXED.map(([a, b, name]) => [name, ...DATA.map((d) => cell(d, a, b))]),
    ], 'prose'),
    p(`Posterior mean [95 % credible interval]. At n = 20 the prior <strong>decides</strong> (0.364 or 0.142: two conclusions about the same exploit); at n = 2 000 the three agree within 0.012. A prior counts as ${m`a + b`} earlier trials, and its weight falls below 10 % after ${m`9(a + b)`}: 18 trials for the uniform prior, 900 for the strong one.`),
    dataTable(['example', 'prior × likelihood', 'what it shows'], [
      ['a response time (B4)', `normal N(200, 50²) × 10 measurements, mean 150, σ = 40`, `precisions add: posterior ${b4.mean.toFixed(1)} ± ${b4.sd.toFixed(1)}, ${(100 * b4.wData).toFixed(0)} % of the weight on the data (shrinkage, as in a Kalman filter)`],
      ['50 trials, no failure (B3)', 'uniform × binomial with 0 events', `the estimate 0 is useless; the posterior Beta(1, 51) says the rate is below ${z.bayes.toFixed(3)} with 95 % (exact frequentist bound ${z.exact.toFixed(3)})`],
      ['a prior of zero (Cromwell)', 'uniform on [0, 0.2], truth 0.35', 'the posterior piles up ever more confidently just below 0.2: data cannot revive what the prior excluded'],
      ['a coin, n large (Lindley)', '“fair” vs “any bias, all equally likely”, 50 : 50', `with z = 2.576 the p-value stays at about 0.01 (reject), while P(fair | data) is ${L[0].pH0.toFixed(2)}, ${L[1].pH0.toFixed(2)}, ${L[2].pH0.toFixed(2)} at n = 100, 10⁴, 10⁶: same data, opposite conclusions`],
    ], 'words prose wrap'),
    p(`The applications are the same everywhere: alert triage and medical tests (base rates, ${link('conditional.html', 'Conditional probability')}), success, defect and conversion rates, sensor fusion, reliability and rare events, testing.`, 'small'),
  ]);
}

function balance() {
  const box = (title, items) => el('div', { class: 'two-box' }, [h3(title), el('ul', {}, items.map((t) => el('li', { html: t })))]);
  return card('Advantages, limits, influence on conclusions', [
    el('div', { class: 'cols' }, [
      box('Advantages', ['probability statements about the parameter itself;', 'knowledge from before is used, and written down where it can be criticised;', `sequential, order-free updating ${T};`, 'works for small samples and events never seen;', 'decisions follow from expected costs.']),
      box('Limits', ['the prior is a choice, decisive for small n: show several (the table above);', `a zero prior can never be corrected ${T}, and “neutral” priors are neutral on one scale only (uniform on p is not uniform on the log-odds);`, 'outside conjugate models the integral has no formula (simulation, MCMC);', `a wrong likelihood gives a narrow posterior around the wrong value ${S};`, 'it can contradict a p-value, and both can be reasonable.']),
    ]),
    p(`<strong>Influence.</strong> The prior weighs ${m`(a + b)/(a + b + n)`} in a Beta model (a precision ${m`1/\tau^2`} in a normal one): it decides when data are few, fades when they are many, and stays forever where it is zero. The likelihood is shared by both schools, so a wrong model hurts both. ${evidenceHtml('O')}`),
  ]);
}

startPage({
  shell: hw08Shell('updating.html'),
  sticky: STICKY,
  memory: MEMORY,
  preserve: true,
  render: (api) => {
    const inputs = readInputs(api.state), page = readPage(api.state);
    const error = inputs.error ?? page.error;
    dock({ ...inputs, error }, api.update, OWN, page);
    if (error) { stopE6(); e6.key = null; return [rejected(error)]; }
    return [
      abstract({
        question: 'What are the prior, the likelihood and the posterior, how does Bayes’ theorem combine them, why is updating central, and how much do the prior and the likelihood decide?',
        findings: [
          '<strong>Posterior = prior × likelihood, renormalised.</strong> The prior is a distribution over the unknown; the likelihood only ranks its values; the posterior is a distribution again.',
          '<strong>For a success rate, updating is adding counts</strong>: Beta(a, b) becomes Beta(a + k, b + n − k), and its mean is a weighted average of the prior’s and the observed rate.',
          '<strong>Three beliefs that differ by 0.26 after 20 trials differ by 0.012 after 2 000</strong>: the prior decides small samples, the data decide large ones.',
          '<strong>Priors help and mislead</strong>: they give answers where a point estimate cannot (50 trials, no failure), but a zero prior never learns, and a p-value and a posterior can disagree (Lindley).',
        ],
        sections: [['components', 'Three components, one multiplication'], ['U1', 'U1 · prior × likelihood = posterior'], ['E6', 'E6 · three beliefs, one stream'], ['sequential', 'Today’s posterior is tomorrow’s prior'], ['why', 'Why updating is central'], ['examples', 'Examples'], ['balance', 'Advantages, limits, influence']],
      }),
      anchor('components', components()), anchor('U1', u1(page)), anchor('E6', e6Panel(inputs, page)), anchor('sequential', sequential()), anchor('why', why()), anchor('examples', examples()), anchor('balance', balance()),
    ];
  },
});
