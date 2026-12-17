/* poisson-limit-page.js — Exercise 2: the multinomial law of the counts of two rare outcomes in n trials tends to
   two independent Poisson laws as n → ∞ with λ₁, λ₂ fixed. The setting, the proof term by term (with each factor
   measured at a few n), the bars against the Poisson dots at the n of a live slider, and the exact distance
   between the two laws shrinking like 1/n under Le Cam's bound. Exact computation, no simulation. */

import { el, pageLink, explain } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { m } from '../../../assets/js/ui/math.js';
import { plot } from '../../../assets/js/ui/plot.js';
import { table as dataTable } from '../../../assets/js/ui/lab.js';
import { poissonPmf } from '../../../assets/js/core/stats.js';
import { nice } from '../../../assets/js/ui/format.js';

import { multinomialPmf, marginalPmf, tvDistance, leCam, dependence } from '../core/multinomial.js';

import { readInputs, readLimit, limitSection, dock, rejected } from './inputs.js';
import { legend, symbols, evidenceHtml, abstract, anchor, figure, card, p, h3, disp, result, sig, SIM, THEORY, MUTED } from './widgets.js';
import { hw11Shell, PAGES, STICKY, MEMORY } from './shell.js';

const T = evidenceHtml('T'), CALC = evidenceHtml('M');
const link = (href, text) => pageLink(PAGES, href, text);
const minus = (s) => s.replace(/^-/, '−');
const f3 = (v) => minus(v.toFixed(3)), f4 = (v) => minus(v.toFixed(4));
/** A small number in prose: 1.22 × 10⁻⁵ (as MathML) below 10⁻⁴, else 3 significant digits. */
const num = (v) => {
  if (v === 0 || Math.abs(v) >= 1e-4) return minus(sig(v, 3));
  const e = Math.floor(Math.log10(Math.abs(v))), mant = (v / 10 ** e).toFixed(2);
  return m`${minus(mant)} \times 10^{${e}}`;
};
const live = { onLive: null };
const OWN = limitSection(live);

/* ---------- 1 · the setting ---------- */

function settingCard(v) {
  const n = v.n, a = 1, b = 2;
  const M = multinomialPmf(n, v.l1, v.l2, a, b), P = poissonPmf(a, v.l1) * poissonPmf(b, v.l2);
  return card('The setting', [
    p(`Repeat a trial ${m`n`} times, independently. Each trial ends in outcome 1 with probability ${m`p_1`}, in outcome 2 with probability ${m`p_2`}, or in neither. The counts ${m`A`} and ${m`B`} of the two outcomes, with the rest ${m`n - A - B`}, are <strong>multinomial</strong>:`),
    disp(`P(A = a, B = b) = \\frac{n!}{a!\\, b!\\, (n-a-b)!}\\; p_1^{a}\\, p_2^{b}\\, (1 - p_1 - p_2)^{n-a-b}`),
    p(`Now let ${m`n`} grow while the outcomes get rarer, so that their <strong>expected counts stay fixed</strong>: ${m`p_1 = \lambda_1/n`}, ${m`p_2 = \lambda_2/n`}, hence ${m`\mathrm{E}A = \lambda_1`} and ${m`\mathrm{E}B = \lambda_2`} at every ${m`n`}. The claim ${T}:`),
    disp(`P(A = a, B = b) \\;\\to\\; e^{-\\lambda_1}\\frac{\\lambda_1^{a}}{a!}\\cdot e^{-\\lambda_2}\\frac{\\lambda_2^{b}}{b!}`),
    symbols([
      ['n', `the number of trials (here ${nice(n)}, the slider in the dock)`],
      ['\\lambda_1,\\ \\lambda_2', `the expected counts, fixed while ${m`n`} grows (here ${v.l1} and ${v.l2})`],
      ['A,\\ B', 'the counts of outcome 1 and outcome 2'],
      ['a,\\ b', 'the values they take: 0, 1, 2, …'],
    ]),
    p(`The limit is a product: in the limit ${m`A`} and ${m`B`} are <strong>independent</strong> Poisson variables, although for every finite ${m`n`} they are not (a trial spent on one outcome cannot give the other). Worked number at ${m`n = ${nice(n)}`}: ${m`P(A = 1, B = 2) = ${f4(M)}`}, the Poisson product gives ${f4(P)}.`),
  ]);
}

/* ---------- 2 · the proof ---------- */

function proofCard(v) {
  const lam = v.l1 + v.l2, a = 1, b = 2, j = a + b;
  const ns = [10, 100, 1000, 10000].filter((n) => n >= lam);
  const fall = (n) => { let s = 1; for (let i = 0; i < j; i++) s *= (n - i) / n; return s; };
  const rows = ns.map((n) => [nice(n), f4(fall(n)), f4((1 - lam / n) ** n), f4((1 - lam / n) ** -j)]);
  rows.push(['limit', '1', `${f4(Math.exp(-lam))}`, '1']);
  const dep = (n) => dependence(n, v.l1, v.l2);
  return card('Proof: term by term', [
    p(`Put ${m`p_i = \lambda_i/n`} and ${m`\lambda = \lambda_1 + \lambda_2`}, and regroup the multinomial probability, written ${m`P(a, b)`} for short, into factors that each have a limit. The ${m`n!/(n-a-b)!`} is a product of ${m`a + b`} factors ${m`n(n-1)\cdots(n-a-b+1)`}, one for each power of ${m`1/n`}:`),
    disp(`P(a, b) &= \\frac{n(n-1)\\cdots(n-a-b+1)}{n^{a+b}} \\\\ &\\quad\\cdot \\frac{\\lambda_1^{a}}{a!}\\cdot\\frac{\\lambda_2^{b}}{b!} \\\\ &\\quad\\cdot \\Big(1 - \\frac{\\lambda}{n}\\Big)^{n} \\cdot \\Big(1 - \\frac{\\lambda}{n}\\Big)^{-a-b}`),
    p('Now let n grow with a and b fixed:'),
    el('ol', { class: 'steps' }, [
      el('li', { html: `the first fraction is ${m`\big(1 - \tfrac{0}{n}\big)\big(1 - \tfrac{1}{n}\big)\cdots\big(1 - \tfrac{a+b-1}{n}\big)`}, a fixed number of factors each tending to 1, so it ${m`\to 1`};` }),
      el('li', { html: `the middle factors do not depend on ${m`n`};` }),
      el('li', { html: `${m`(1 - \lambda/n)^n \to e^{-\lambda}`}, because ${m`n\ln(1 - \lambda/n) = -\lambda - \lambda^2/2n - \cdots \to -\lambda`};` }),
      el('li', { html: `${m`(1 - \lambda/n)^{-a-b} \to 1`}: a fixed power of something tending to 1.` }),
    ]),
    p(`Multiplying the limits, and splitting ${m`e^{-\lambda} = e^{-\lambda_1}e^{-\lambda_2}`}:`),
    disp(`P(A = a, B = b) \\to e^{-\\lambda_1}\\frac{\\lambda_1^{a}}{a!}\\cdot e^{-\\lambda_2}\\frac{\\lambda_2^{b}}{b!} \\qquad \\blacksquare`),
    p(`The limit is a probability law (the Poisson probabilities add up to 1), so nothing is lost: the counts converge in distribution to two independent Poisson variables ${T}. With one outcome only (${m`\lambda_2 = 0`}) this is the classical ${m`\text{Binomial}(n, \lambda/n) \to \text{Poisson}(\lambda)`}, the “law of small numbers”.`),
    h3('Each factor, measured'),
    el('p', { class: 'small', html: `For ${m`a = 1,\ b = 2`} and ${m`\lambda = ${lam}`}, the three factors that depend on ${m`n`}:` }),
    dataTable([
      m`n`, m`n(n-1)(n-2)/n^3`, m`(1 - ${lam}/n)^n`, m`(1 - ${lam}/n)^{-3}`,
    ], rows, 'tight'),
    p(`The middle column converges slowest: its error is about ${m`e^{-\lambda}\lambda^2/2n`}, so the whole approximation improves like ${m`1/n`}, as the next card measures.`),
    h3('Independence appears'),
    p(`For finite ${m`n`} the counts are negatively correlated, ${m`\operatorname{Cov}(A, B) = -n p_1 p_2 = -\lambda_1\lambda_2/n`}: at ${m`n = ${ns[0]}`} the covariance is ${f3(dep(ns[0]).cov)}, at ${m`n = 10\,000`} only ${sig(dep(10000).cov, 2).replace(/^-/, '−')} ${T}. In the limit it vanishes, as it must for independent variables.`),
    explain([
      `A second proof, in one line, with the probability generating function ${m`G(z_1, z_2) = \mathrm{E}\,z_1^{A} z_2^{B}`}. One trial contributes the factor ${m`1 + p_1(z_1 - 1) + p_2(z_2 - 1)`}, and the ${m`n`} trials are independent, so ${m`G = \big(1 + \tfrac{c}{n}\big)^n`} with ${m`c = \lambda_1(z_1-1) + \lambda_2(z_2-1)`}, and ${m`G \to e^{c} = e^{\lambda_1(z_1-1)}\, e^{\lambda_2(z_2-1)}`}, the generating function of two independent Poissons.`,
      `The same limit built the Poisson process of hw10: time was cut into slots of width ${m`h`}, each with an arrival with probability ${m`\lambda h`}. The count in ${m`[0, t]`} was ${m`\text{Binomial}(t/h, \lambda h)`}, and as ${m`h \to 0`} (more trials, rarer arrivals, the same mean ${m`\lambda t`}) it became Poisson${m`(\lambda t)`}.`,
    ]),
  ]);
}

/* ---------- 3 · watching it converge ---------- */

const K = (lam) => Math.ceil(lam + 4 * Math.sqrt(lam) + 3);

function barsFor(n, lam, which) {
  const k = K(lam);
  const yMax = Math.max(...Array.from({ length: k + 1 }, (_, a) => Math.max(poissonPmf(a, lam), marginalPmf(n, lam, a)))) * 1.12;
  return plot({
    x: { min: -0.6, max: k + 0.6, title: which === 1 ? 'count a of outcome 1' : 'count b of outcome 2' }, y: { min: 0, max: yMax, title: 'probability' },
    layers: [
      { type: 'bars', bars: Array.from({ length: k + 1 }, (_, a) => [a - 0.4, a + 0.4, marginalPmf(n, lam, a)]), color: SIM, label: `n = ${n}` },
      { type: 'points', points: Array.from({ length: k + 1 }, (_, a) => [a, poissonPmf(a, lam)]), color: THEORY, r: 4, label: `Poisson(${lam})` },
    ],
    width: 420, height: 230, label: `the count of outcome ${which} in ${n} trials against the Poisson law with mean ${lam}`,
  });
}

function convergeCard(v) {
  const lam = v.l1 + v.l2;
  const nMin = Math.max(1, Math.ceil(lam));
  const grid = [];
  for (let x = Math.log10(nMin); x <= 5.0001; x += 0.08) grid.push(Math.max(nMin, Math.round(10 ** x)));
  grid.push(100000);   // the table and the Result quote n = 100 000 exactly
  const pts = [...new Set(grid)].map((n) => ({ n, tv: tvDistance(n, v.l1, v.l2), lc: leCam(n, v.l1, v.l2) }));
  const cur = tvDistance(v.n, v.l1, v.l2);
  const last = pts[pts.length - 1];
  const c = last.n * last.tv.joint;   // n · d_TV → a constant
  const lo = Math.min(...pts.map((q) => q.tv.marginal)) / 2;

  const bars = el('div', { class: 'cols' }), status = el('p', { class: 'small k-status', role: 'status' });
  const drawBars = (n) => {
    const d = tvDistance(n, v.l1, v.l2);
    bars.replaceChildren(
      figure(barsFor(n, v.l1, 1), `Outcome 1: ${m`\text{Binomial}(n, ${v.l1}/n)`} against Poisson(${v.l1}).`),
      figure(barsFor(n, v.l2, 2), `Outcome 2: ${m`\text{Binomial}(n, ${v.l2}/n)`} against Poisson(${v.l2}).`),
    );
    status.innerHTML = `${m`n = ${nice(n)}`} · distance of the joint law ${m`d_{TV} = ${sig(d.joint, 3)}`} · ${m`\operatorname{Cov}(A, B) = ${sig(dependence(n, v.l1, v.l2).cov, 3).replace(/^-/, '−')}`}`;
  };
  drawBars(v.n);
  live.onLive = drawBars;

  const sample = [10, 100, 1000, 10000, 100000].filter((n) => n >= nMin);
  return card('Watching it converge', [
    p(`Drag the ${m`n`} slider in the dock: the bars are the exact law of each count for that ${m`n`}, the dots the Poisson limit. Each count alone is binomial, ${m`A \sim \text{Binomial}(n, \lambda_1/n)`}, because every trial either gives outcome 1 or not.`),
    el('p', { class: 'small', html: 'How to read the plots: teal bars are the exact probabilities at the chosen n, orange dots the Poisson probabilities with the same mean. The line under them reports the distance between the two joint laws.' }),
    status, bars,
    legend([['bar', SIM, 'exact law at n'], ['dot', THEORY, 'Poisson limit']]),
    h3('How far, exactly'),
    p(`The <strong>total-variation distance</strong> is the largest error made on any event by using the Poisson pair instead of the true counts:`),
    disp(`d_{TV} = \\max_{E}\\, \\big|P((A, B) \\in E) - Q((A, B) \\in E)\\big| = \\frac{1}{2} \\sum_{a,b} \\big|P(a, b) - Q(a, b)\\big|`),
    p(`Here it is summed exactly over all ${m`(a, b)`}. <strong>Le Cam's bound</strong> says, for every ${m`n`} ${T}:`),
    disp(`d_{TV} \\le n\\, q\\,(1 - e^{-q}) \\le \\frac{(\\lambda_1 + \\lambda_2)^2}{n}, \\qquad q = \\frac{\\lambda_1 + \\lambda_2}{n}`),
    el('p', { class: 'small', html: `Its proof couples one trial at a time: one trial and a pair of tiny Poisson variables differ in law by ${m`q(1 - e^{-q}) \le q^2`}, and ${m`n`} independent trials add at most ${m`n`} times that.` }),
    el('p', { class: 'small', html: 'How to read the plot: both axes are logarithmic. Teal is the exact distance of the joint law (solid) and of one count alone (dashed); orange dashed is Le Cam’s bound; the grey line is the n of the slider. A straight line falling one decade per decade means 1/n.' }),
    figure(plot({
      x: { min: nMin, max: 1e5, log: true, title: 'number of trials n' }, y: { min: lo, max: 1, log: true, title: 'distance d_TV' },
      layers: [
        { type: 'line', points: pts.map((q) => [q.n, Math.min(1, q.lc.tight)]), color: THEORY, dash: true, label: 'Le Cam bound' },
        { type: 'line', points: pts.map((q) => [q.n, q.tv.joint]), color: SIM, label: 'joint (A, B)' },
        { type: 'line', points: pts.map((q) => [q.n, q.tv.marginal]), color: SIM, dash: '2 3', label: 'A alone' },
        { type: 'vline', at: v.n, color: MUTED, dash: true },
      ],
      width: 620, height: 260, label: 'the exact total-variation distance between the multinomial counts and the Poisson pair, against n, with Le Cam’s bound',
    }), `Exact distance against ${m`n`}, for ${m`\lambda_1 = ${v.l1},\ \lambda_2 = ${v.l2}`}.`),
    legend([['line', SIM, 'joint law of (A, B)'], ['dash', SIM, 'A alone (dotted)'], ['dash', THEORY, 'Le Cam’s bound']]),
    dataTable([m`n`, `exact ${m`d_{TV}`}`, m`n\cdot d_{TV}`, 'Le Cam bound'], sample.map((n) => {
      const d = tvDistance(n, v.l1, v.l2);
      return [nice(n), sig(d.joint, 3), (n * d.joint).toFixed(3), sig(Math.min(1, leCam(n, v.l1, v.l2).tight), 3)];
    }), 'tight'),
    result(`The distance falls like <strong>${c.toFixed(2)}/n</strong>: at ${m`n = ${nice(v.n)}`} it is ${num(cur.joint)}, at ${m`n = 100\,000`} ${num(last.tv.joint)}, always below Le Cam's ${m`(\lambda_1 + \lambda_2)^2/n`} ${CALC}. Ten times more trials, ten times less error: the Poisson limit is reached, and with it the independence of the two counts.`),
    explain([
      `The constant ${c.toFixed(2)} is smaller than Le Cam's ${(lam * lam).toFixed(0)} because the bound adds up the worst case trial by trial; the true errors partly cancel. Still, the bound has the right ${m`1/n`} rate, and it holds at every ${m`n`}, not only in the limit.`,
      `In practice: with 1 000 trials and rare outcomes, the Poisson pair is wrong by about a thousandth on any event, which is why counts of rare events (decays, typos, rare diseases, ${link('nature.html', 'bombs on a map')}) are modelled as Poisson without knowing ${m`n`}.`,
    ]),
  ]);
}

startPage({
  shell: hw11Shell('poisson-limit.html'),
  sticky: STICKY,
  memory: MEMORY,
  preserve: true,
  render: (api) => {
    const inputs = readInputs(api.state), v = readLimit(api.state);
    const error = inputs.error ?? v.error;
    dock({ ...inputs, error }, api.update, OWN, v);
    if (error) { live.onLive = null; return [rejected(error)]; }
    const d = tvDistance(v.n, v.l1, v.l2), d1000 = tvDistance(Math.max(1000, v.n), v.l1, v.l2);
    return [
      abstract({
        question: `With ${m`n`} trials and two rare outcomes of probabilities ${m`\lambda_1/n`} and ${m`\lambda_2/n`}, why do the counts become Poisson as ${m`n \to \infty`}, and how fast?`,
        findings: [
          `<strong>The limit</strong>: the multinomial probability factors into ${m`\tfrac{n(n-1)\cdots}{n^{a+b}} \to 1`}, ${m`(1 - \lambda/n)^n \to e^{-\lambda}`} and constants, leaving ${m`e^{-\lambda_1}\lambda_1^a/a!\cdot e^{-\lambda_2}\lambda_2^b/b!`}: two <strong>independent</strong> Poisson laws.`,
          `<strong>Independence appears</strong>: ${m`\operatorname{Cov}(A, B) = -\lambda_1\lambda_2/n \to 0`}.`,
          `<strong>How fast</strong>: the exact distance between the laws is ${num(d.joint)} at ${m`n = ${nice(v.n)}`} and ${num(d1000.joint)} at ${m`n = ${nice(Math.max(1000, v.n))}`}, falling like ${m`1/n`} under Le Cam's bound ${m`(\lambda_1 + \lambda_2)^2/n`}.`,
        ],
        sections: [['setting', 'The setting'], ['proof', 'Proof: term by term'], ['converge', 'Watching it converge']],
      }),
      anchor('setting', settingCard(v)), anchor('proof', proofCard(v)), anchor('converge', convergeCard(v)),
    ];
  },
});
