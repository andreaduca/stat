/* conditional-page.js — conditional probability as restricting and renormalising, the tree that holds the chain rule,
   total probability and Bayes' theorem in one drawing; the same P(data | θ) read in two directions, by the frequentist and
   by the Bayesian; B1 alerts that multiply the odds. [[Conditional probability]], [[Bayes theorem and base rates]],
   [[Bayesian updating - prior, likelihood, posterior]] Lemma 4, note 03 §1. */

import { el, explain, field, pageLink } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { labPanel, section, table as dataTable } from '../../../assets/js/ui/lab.js';
import { plot } from '../../../assets/js/ui/plot.js';
import { m, M } from '../../../assets/js/ui/math.js';
import { nice, sup } from '../../../assets/js/ui/format.js';
import { show, onCommit, numberOr } from '../../../assets/js/ui/dock.js';
import { binomialPmf } from '../../../assets/js/core/stats.js';
import { oddsUpdate, repeatLR, tree } from '../core/bayes.js';
import { readInputs, dock, rejected } from './inputs.js';
import { legend, symbols, evidenceHtml, abstract, anchor, curve, card, p, h3, MUTED } from './widgets.js';
import { hw08Shell, PAGES, STICKY, MEMORY } from './shell.js';

const HW = 'hw08', A = 'var(--s1)', B = 'var(--s2)';
const T = evidenceHtml('T'), S = evidenceHtml('S');
const link = (href, text) => pageLink(PAGES, href, text);
const disp = (tex) => el('div', { class: 'eq', html: M`${tex}` });
/** A number as a short text: 0.098, 9.7, 1.0 × 10⁻⁵. */
const tens = (x) => { if (x >= 0.001 && x < 10000) return String(+x.toPrecision(2)); const e = Math.floor(Math.log10(x) + 1e-9), a = +(x / 10 ** e).toPrecision(2); return a === 1 ? `10${sup(e)}` : `${a} × 10${sup(e)}`; };
/** A probability as a short text: 60 %, 0.099 %, 8.9 × 10⁻⁶. */
const prob = (x) => (x > 0.99999 ? 'more than 99.999 %' : x >= 0.9995 ? `${(100 * x).toFixed(3)} %` : x >= 0.1 ? `${+(100 * x).toFixed(1)} %` : x >= 1e-4 ? `${+(100 * x).toPrecision(2)} %` : tens(x));

/* ---------- the dock: the alarms of B1 ---------- */

function readPage(state) {
  const pi = numberOr(state.pi, 1e-5), s = numberOr(state.s, 0.99), t = numberOr(state.t, 0.99), k = numberOr(state.k, 3);
  let error = null;
  if (!(pi >= 1e-7 && pi <= 0.5)) error = `the base rate must be between 10⁻⁷ and 0.5 (got ${pi}).`;
  else if (!(s > 0 && s <= 1)) error = `the sensitivity must be in (0, 1] (got ${s}).`;
  else if (!(t >= 0.5 && t < 1)) error = `the specificity must be in [0.5, 1) (got ${t}).`;
  else if (!(s > 1 - t)) error = `an alert must favour a target: the sensitivity must exceed 1 − specificity (got ${s} against ${+(1 - t).toFixed(4)}).`;
  else if (!(Number.isInteger(k) && k >= 1 && k <= 6)) error = `the number of alerts must be an integer between 1 and 6 (got ${k}).`;
  return { pi, s, t, k, error };
}

const OWN = {
  id: 'conditional', label: 'this page (B1)',
  build(apply, later) {
    const num = (label, key) => { const i = el('input', { type: 'number', class: 'num', step: 'any', 'aria-label': label }); onCommit(i, () => apply({ [key]: i.value }), later); return i; };
    const pi = num('base rate', 'pi'), s = num('sensitivity', 's'), t = num('specificity', 't'), k = num('number of alerts', 'k');
    pi.style.width = '13ch';
    return { nodes: [el('div', { class: 'row' }, [field('base rate π', pi), field('sensitivity s', s), field('specificity t', t), field('alerts', k)])], refresh(v) { show(pi, v.pi); show(s, v.s); show(t, v.t); show(k, v.k); } };
  },
  summary: (v) => `B1: π = ${v.pi}, s = ${v.s}, t = ${v.t}, ${v.k} alert${v.k > 1 ? 's' : ''}`,
  notes: [
    '<strong>base rate π</strong>: the share of real attacks before any alert: the prior (10⁻⁵ = 1 event in 100 000).',
    '<strong>sensitivity s</strong>: the share of attacks that raise an alert. <strong>specificity t</strong>: the share of harmless events that do not.',
    '<strong>alerts</strong>: how many independent detectors fire, one after the other.',
    'This page has no simulation: the seed changes nothing here.',
  ],
};

/* ---------- the example used by the first two cards ---------- */

/* 1000 messages: 100 phishing, 90 of them flagged; 900 legitimate, 60 of them flagged */
const EX = { N: 1000, phish: 100, tp: 90, fn: 10, fp: 60, tn: 840 };
const F = EX.tp + EX.fp;

const bar = (parts, label, total) => el('div', { class: 'cbar', role: 'img', 'aria-label': label }, parts.map(([n, cls, text]) => el('span', { class: cls, style: `flex: ${Math.max(n, total * 0.008)} 1 0` }, [text ? el('b', { text }) : null])));

function restricting() {
  return card('Conditioning: restrict, then renormalise', [
    p('A mail filter, 1 000 messages. 100 are phishing, and the filter flags 90 of them; of the 900 legitimate ones it flags 60. Pick one message at random.'),
    h3('All 1 000 messages'),
    bar([[EX.tp, 'c-tp', '90'], [EX.fn, 'c-fn', ''], [EX.fp, 'c-fp', '60'], [EX.tn, 'c-tn', '840']], '1000 messages: 90 phishing flagged, 10 phishing not flagged, 60 legitimate flagged, 840 legitimate not flagged', EX.N),
    h3('Told that it was flagged: keep only those 150, and stretch them to the whole bar'),
    bar([[EX.tp, 'c-tp', '90 phishing = 60 %'], [EX.fp, 'c-fp', '60 legitimate = 40 %']], 'the 150 flagged messages: 90 phishing, 60 legitimate', F),
    legend([['bar', A, 'phishing, flagged'], ['bar', 'var(--c-third)', 'phishing, not flagged (10)'], ['bar', B, 'legitimate, flagged'], ['bar', MUTED, 'legitimate, not flagged']]),
    disp('P(A \\mid B) = \\frac{P(A \\cap B)}{P(B)} = \\frac{90/1000}{150/1000} = 0.6'),
    symbols([['A', 'the event we ask about: the message is phishing'], ['B', 'the event we have learned: the message was flagged'], ['P(A \\cap B)', 'both happen: 90 of 1 000'], ['P(B)', 'what we learned: 150 of 1 000; it must be positive']]),
    p(`Restricting throws away everything outside B; dividing by ${m`P(B)`} makes what is left add up to 1 again. The result is a full probability ${T}: every rule and theorem (the LLN, Bayes, independence) also holds “given B”.`),
    el('div', { class: 'cols' }, [
      el('div', { class: 'two-box' }, [h3('The direction matters'), p(`Flagged, given phishing: 90/100 = 0.90. Phishing, given flagged: 90/150 = 0.60. Same two events, opposite question: swapping them is the most common error about probability.`, 'small')]),
      el('div', { class: 'two-box' }, [h3('When nothing changes'), p(`If ${m`P(A \mid B) = P(A)`} the events are independent: learning B says nothing about A. Here ${m`0.6 \ne 0.1`}: being flagged multiplies the probability of phishing by 6.`, 'small')]),
    ]),
    explain([
      `The proof that ${m`P(\cdot \mid B)`} is a probability: it is non-negative, ${m`P(\Omega \mid B) = P(B)/P(B) = 1`}, and for disjoint events${M`P(\cup A_k \mid B) &= P(\cup (A_k \cap B))/P(B) \\ &= \sum P(A_k \mid B)`}because ${m`P`} is countably additive. ∎`,
      `<strong>With densities.</strong> For continuous quantities the same idea gives ${m`f(x \mid y) = f(x, y)/f_Y(y)`}. Here the event ${m`Y = y`} has probability 0, so this is a definition through densities, and it depends on how the event is approached (the Borel–Kolmogorov paradox ${S}): the direction of the limit must be fixed in advance.`,
    ], 'Why it is a probability, and the case of densities'),
  ]);
}

/* ---------- the tree ---------- */

const SVG = 'http://www.w3.org/2000/svg';
const node = (tag, attrs = {}, text = null) => { const x = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(attrs)) x.setAttribute(k, v); if (text !== null) x.textContent = text; return x; };

function treeFigure() {
  const t = tree({ prior: 0.1, sens: 0.9, spec: 14 / 15 });
  const s = node('svg', { viewBox: '0 0 640 300', role: 'img', class: 'tree', 'aria-label': 'probability tree: phishing 0.1 or legitimate 0.9, then flagged or not; the products along the branches are 0.09, 0.01, 0.06 and 0.84' });
  const edge = (x1, y1, x2, y2, lbl, cls) => {
    s.append(node('line', { x1, y1, x2, y2, class: cls }));
    s.append(node('text', { x: (x1 + x2) / 2, y: (y1 + y2) / 2 - 7, 'text-anchor': 'middle', class: 'tl' }, lbl));
  };
  const dot = (x, y, lbl, anchor, dx) => { s.append(node('circle', { cx: x, cy: y, r: 5, class: 'tn' })); if (lbl) s.append(node('text', { x: x + dx, y: y + 5, 'text-anchor': anchor, class: 'tnl' }, lbl)); };
  const leaf = (y, text, value, cls) => { s.append(node('text', { x: 440, y: y + 5, class: 'tnl' }, text)); s.append(node('text', { x: 632, y: y + 5, 'text-anchor': 'end', class: `tv ${cls}` }, value)); };
  edge(40, 150, 220, 70, '0.1', 'e'); edge(40, 150, 220, 230, '0.9', 'e');
  edge(220, 70, 420, 30, '0.9', 'e hot'); edge(220, 70, 420, 105, '0.1', 'e'); edge(220, 230, 420, 190, '1/15', 'e hot2'); edge(220, 230, 420, 270, '14/15', 'e');
  dot(40, 150, null); dot(220, 70, 'phishing', 'middle', 0); dot(220, 230, 'legitimate', 'middle', 0);
  for (const g of s.children) if (g.getAttribute('class') === 'tnl') g.setAttribute('y', Number(g.getAttribute('y')) + (Number(g.getAttribute('y')) > 150 ? 21 : -18));
  for (const [y, txt, v, cls] of [[30, 'phishing, flagged', t.truePos, 'on'], [105, 'phishing, not', t.falseNeg, ''], [190, 'legitimate, flagged', t.falsePos, 'on2'], [270, 'legitimate, not', t.trueNeg, '']]) leaf(y, txt, v.toFixed(2), cls);
  return el('div', { class: 'chart' }, [s]);
}

function bayesCard() {
  return card('Chain rule, total probability, Bayes: one tree, three readings', [
    treeFigure(),
    el('ol', { class: 'steps' }, [
      el('li', { html: `<strong>Multiply along a branch</strong> (chain rule): phishing <em>and</em> flagged has probability 0.1 × 0.9 = 0.09, that is ${m`P(A \cap B) = P(A)\,P(B \mid A)`}.` }),
      el('li', { html: `<strong>Add the branches that end in “flagged”</strong> (total probability): flagged has probability 0.09 + 0.9 × 1/15 = 0.09 + 0.06 = 0.15.` }),
      el('li', { html: `<strong>Divide one of them by the sum</strong> (Bayes): phishing, given flagged, has probability 0.09/0.15 = 0.60.` }),
    ]),
    el('div', { class: 'cols' }, [
      el('div', { class: 'two-box' }, [h3('Total probability'), disp('P(A) = \\sum_i P(A \\mid B_i)\\, P(B_i)'), p(`The ${m`B_i`} split everything into exclusive cases. Proof: A is the union of the disjoint pieces ${m`A \cap B_i`}. ∎`, 'small')]),
      el('div', { class: 'two-box' }, [h3('Bayes’ theorem'), disp('P(B_i \\mid A) = \\frac{P(A \\mid B_i)\\, P(B_i)}{\\sum_j P(A \\mid B_j)\\, P(B_j)}'), p('Proof: the numerator is the probability of one branch, the denominator the sum of all branches that end in A. ∎', 'small')]),
    ]),
    symbols([['B_i', 'the possible explanations (phishing, legitimate)'], ['A', 'what was observed (flagged)'], ['P(B_i)', 'what we knew before: the prior'], ['P(A \\mid B_i)', 'how well the explanation predicts the observation: the likelihood'], ['P(B_i \\mid A)', 'what we know after: the posterior']]),
    p(`Bayes’ theorem turns a question around: the model gives ${m`P(\text{data} \mid \text{cause})`}, and we want ${m`P(\text{cause} \mid \text{data})`}. It contains nothing beyond the definition of conditional probability. What makes it powerful, and debated, is what one puts in the place of the ${m`B_i`} (next card).`),
  ]);
}

/* ---------- probability and statistics ---------- */

const BN = 20, BK = 7, BTH = 0.35;

function twoReadings() {
  const pmf = Array.from({ length: BN + 1 }, (_, k) => [k, binomialPmf(BN, k, BTH)]);
  const lik = (th) => (th <= 0 || th >= 1 ? 0 : binomialPmf(BN, BK, th));
  return card('In probability and in statistics: the same P(data | θ), read in two directions', [
    p(`In <strong>probability</strong> the model is known and we compute the probability of events: ${m`P(A \mid B)`} follows from it. In <strong>statistics</strong> the data are known and the model is not. A conditional probability then appears in two roles:`),
    el('ul', {}, [
      el('li', { html: `<strong>conditional frequencies</strong>: the data’s own version, ${m`O_{ij}/R_i`} in a contingency table: the rows of HW7 (${'<a href="../hw07/procedure.html">the procedure</a>'});` }),
      el('li', { html: `<strong>the model of the data</strong>, ${m`P(\text{data} \mid \theta)`}: how probable the data are if the unknown parameter is ${m`\theta`}. Both schools use it; they differ in what else has a probability.` }),
    ]),
    p(`A concrete case: ${BN} trials, ${BK} successes, unknown success probability ${m`\theta`}. One formula, two pictures:`),
    disp('P(k \\mid \\theta) = \\frac{n!}{k!\\,(n-k)!}\\,\\theta^k (1 - \\theta)^{n-k}'),
    el('div', { class: 'cols' }, [
      el('div', {}, [
        h3('Fix θ, vary the data'),
        plot({ x: { min: -0.5, max: BN + 0.5, title: 'number of successes k', ticks: [0, 5, 10, 15, 20] }, y: { min: 0, title: 'P(k | θ = 0.35)' }, width: 420, height: 220, layers: [
          { type: 'bars', bars: pmf.filter(([k]) => k !== BK).map(([k, v]) => [k - 0.4, k + 0.4, v]), color: MUTED, hover: false }, { type: 'bars', bars: [[BK - 0.4, BK + 0.4, pmf[BK][1]]], color: A, label: 'k = 7' },
        ], label: 'the distribution of the number of successes in 20 trials when theta is 0.35' }),
        p(`<strong>A distribution over data.</strong> The bars add up to ${pmf.reduce((s, [, v]) => s + v, 0).toFixed(0)}. The frequentist works here: θ is a fixed unknown number, and the probabilities are about the samples we could have drawn (7, in teal, has probability ${pmf[BK][1].toFixed(3)}).`, 'small'),
      ]),
      el('div', {}, [
        h3('Fix the data, vary θ'),
        plot({ x: { min: 0, max: 1, title: 'θ, the success probability', ticks: [0, 0.2, 0.4, 0.6, 0.8, 1] }, y: { min: 0, title: 'P(k = 7 | θ)' }, width: 420, height: 220, layers: [
          { type: 'line', points: curve(lik, 0.001, 0.999, 200), color: B, label: 'likelihood of θ' }, { type: 'vline', at: BTH, dash: true, color: MUTED },
        ], label: 'the likelihood of theta given 7 successes in 20 trials, highest at 0.35' }),
        p(`<strong>Not a distribution over θ.</strong> The area under the curve is 1/(n + 1) = 1/21 ≈ ${(1 / (BN + 1)).toFixed(3)}, not 1. It is the <em>likelihood</em>: it ranks the values of θ by how well they predict the data (best: 0.35), and says nothing yet about how probable each is.`, 'small'),
      ]),
    ]),
    legend([['bar', A, 'the data we saw, k = 7'], ['line', B, 'likelihood of each θ'], ['dash', MUTED, 'the best θ, 7/20']]),
    dataTable(['', 'frequentist', 'Bayesian'], [
      ['θ is', 'a fixed, unknown number', 'uncertain, so it has a distribution'],
      ['what is random', 'the data (repetitions of the experiment)', 'the parameter, given these data'],
      ['the result says', '“this procedure covers θ in 95 % of repetitions”', '“θ is in this interval with probability 95 %, given the data and the prior”'],
      ['it needs', 'a sampling plan', 'a prior distribution'],
    ], 'words prose wrap'),
    p(`To turn the right picture into a distribution over θ, multiply it by a prior and normalise: that is ${link('updating.html', 'Bayesian updating')}. It is legitimate mathematics in either school, since Bayes’ theorem is a theorem; what is disputed is whether θ may be given a distribution at all.`),
    explain([`Why the area is ${m`1/(n+1)`} ${T}: ${M`\int_0^1 \theta^k (1 - \theta)^{n-k}\, d\theta = \frac{k!\,(n - k)!}{(n + 1)!}`}so multiplying by ${m`\frac{n!}{k!\,(n-k)!}`} leaves ${m`1/(n + 1)`}. It does not depend on k: a data set with a tall likelihood is not “more probable” than one with a low one.`], 'Why the area is 1/(n + 1)'),
  ]);
}

/* ---------- B1 · alerts ---------- */

/** Base-10 log-odds as a number line: the prior, and one arrow per alert, all of the same length log₁₀ LR. */
function oddsLine(pi, s, t, k) {
  const first = oddsUpdate({ prior: pi, sens: s, spec: t, m: 1 }), step = Math.log10(first.lr);
  const at = (i) => Math.log10(first.priorOdds) + i * step, lo = Math.floor(Math.min(at(0), -1)) - 0.4, hi = Math.ceil(Math.max(at(k), 1)) + 0.4;
  const X = (v) => 30 + ((v - lo) / (hi - lo)) * 660;
  const s1 = node('svg', { viewBox: '0 0 720 150', role: 'img', class: 'odds', 'aria-label': `a line of log odds: prior ${at(0).toFixed(1)}, then ${k} steps of ${step.toFixed(2)} each, ending at ${at(k).toFixed(1)}; even odds at 0` });
  s1.append(node('line', { x1: 30, y1: 100, x2: 690, y2: 100, class: 'ax' }));
  const every = hi - lo > 12 ? 2 : 1;
  for (let v = Math.ceil(lo); v <= hi; v++) {
    s1.append(node('line', { x1: X(v), y1: 97, x2: X(v), y2: 104, class: 'ax' }));
    if (v % every === 0) s1.append(node('text', { x: X(v), y: 122, 'text-anchor': 'middle', class: 'tick' }, v === 0 ? '1 : 1' : v > 0 ? `${nice(10 ** v)} : 1` : `1 : ${nice(10 ** -v)}`));
  }
  s1.append(node('line', { x1: X(0), y1: 22, x2: X(0), y2: 100, class: 'even' }));
  s1.append(node('text', { x: X(0) + 4, y: 20, class: 'tick' }, 'even odds (50 %)'));
  for (let i = 0; i < k; i++) {
    const a = X(at(i)), b = X(at(i + 1));
    s1.append(node('path', { d: `M${a} 96 Q ${(a + b) / 2} ${62} ${b} 96`, class: 'hop' }));
    s1.append(node('text', { x: (a + b) / 2, y: 66, 'text-anchor': 'middle', class: 'hopl' }, `× ${+first.lr.toPrecision(3)}`));
  }
  s1.append(node('circle', { cx: X(at(0)), cy: 100, r: 6, class: 'prior' }));
  s1.append(node('circle', { cx: X(at(k)), cy: 100, r: 6, class: 'post' }));
  s1.append(node('text', { x: X(at(0)), y: 142, 'text-anchor': 'middle', class: 'tick' }, 'prior'));
  if (k > 0) s1.append(node('text', { x: X(at(k)), y: 142, 'text-anchor': 'middle', class: 'tick' }, `after ${k} alert${k > 1 ? 's' : ''}`));
  return el('div', { class: 'chart' }, [s1]);
}

function b1(page) {
  const { pi, s, t, k } = page;
  const after = Array.from({ length: k + 1 }, (_, i) => oddsUpdate({ prior: pi, sens: s, spec: t, m: i }));
  const one = oddsUpdate({ prior: pi, sens: s, spec: t, m: 1 });
  const base = curve((v) => v, -7, Math.log10(0.5), 120).map(([v]) => 10 ** v);
  const pos = (i) => base.map((b) => [b, oddsUpdate({ prior: b, sens: s, spec: t, m: i }).ppv]);
  const rep = repeatLR(0.1, s, t), dep = one.priorOdds * one.lr * rep, depP = dep / (1 + dep);
  const at2 = oddsUpdate({ prior: pi, sens: s, spec: t, m: 2 }).ppv;
  return labPanel({
    hw: HW, id: 'B1', title: 'B1 · Alerts multiply the odds', name: `B1-pi${pi}-s${s}-t${t}-k${k}`,
    question: `An intrusion detector catches ${prob(s)} of attacks and clears ${prob(t)} of harmless events; attacks are ${pi >= 0.01 ? prob(pi) : `1 event in ${nice(Math.round(1 / pi))}`}. It fires. How probable is an attack? And if a second, independent detector fires too?`,
    steps: [
      `work with <strong>odds</strong> instead of probabilities: odds = p/(1 − p), so 1 : 99 is 1 % and 1 : 1 is 50 %;`,
      `each alert multiplies the odds by the <strong>likelihood ratio</strong> ${m`\text{LR} = \frac{s}{1 - t}`} = ${+one.lr.toPrecision(3)}: how much more often an attack raises it than a harmless event;`,
      'on the line, whose scale is logarithmic, every alert is a hop of the same length.',
    ],
    view: () => ({
      answer: { text: `After one alert the probability of an attack is <strong>${prob(one.ppv)}</strong>${one.ppv < 0.5 ? ', still small: the prior dominates one piece of evidence' : ''}. ${k > 1 ? `After ${k} independent alerts it is <strong>${prob(after[k].ppv)}</strong>.` : 'A second independent alert would bring it to ' + `<strong>${prob(at2)}</strong>.`}` },
      body: [
        oddsLine(pi, s, t, k),
        disp('\\frac{P(H_1 \\mid x)}{P(H_0 \\mid x)} = \\frac{P(H_1)}{P(H_0)} \\times \\frac{P(x \\mid H_1)}{P(x \\mid H_0)}'),
        symbols([['H_1, H_0', 'attack, no attack'], ['x', 'the evidence: the detector fired'], ['\\frac{P(H_1)}{P(H_0)}', `prior odds: ${tens(one.priorOdds)} here`], ['\\frac{P(x \\mid H_1)}{P(x \\mid H_0)}', `likelihood ratio: ${+one.lr.toPrecision(3)} here, the weight of one alert`]]),
        dataTable(['alerts', 'posterior odds', 'P(attack | alerts)'], after.map((a, i) => [String(i), tens(a.posteriorOdds), prob(a.ppv)])),
        ...section(1, 'The base rate decides how much one alert is worth', 'The same detectors for every base rate. The dashed line is the base rate of the dock.').filter(Boolean),
        plot({ x: { min: 1e-7, max: 0.5, log: true, title: 'base rate (prior probability of an attack)' }, y: { min: 0, max: 1, title: 'P(attack | alerts)', ticks: [0, 0.25, 0.5, 0.75] }, width: 620, height: 240, layers: [
          { type: 'line', points: pos(1), color: A, label: '1 alert' }, { type: 'line', points: pos(2), color: B, label: '2 alerts' }, { type: 'line', points: pos(3), color: 'var(--c-third)', label: '3 alerts' }, { type: 'vline', at: pi, dash: true, color: MUTED },
        ], label: 'the posterior probability of an attack against the base rate, after one, two and three alerts' }),
        legend([['line', A, 'after 1 alert'], ['line', B, 'after 2'], ['line', 'var(--c-third)', 'after 3'], ['dash', MUTED, 'the base rate in the dock']]),
        ...section(2, 'The odds multiply only if the alerts are independent', '').filter(Boolean),
        p(`Independent <em>given the truth</em>: given an attack, and given a harmless event. Two detectors reading the same log line are not. If, with probability 10 %, the second detector merely repeats the first, its likelihood ratio drops from ${+one.lr.toPrecision(3)} to <strong>${+rep.toPrecision(3)}</strong>, and after two alerts the probability is ${prob(depP)} instead of ${prob(at2)}. Ten copies of the same evidence are still one piece of evidence.`),
      ],
      rows: after.map((a, i) => ({ alerts: i, posteriorOdds: a.posteriorOdds, probability: a.ppv })),
      summary: { pi, s, t, alerts: k, likelihoodRatio: one.lr, afterOne: one.ppv, afterAll: after[k].ppv, repeatLR: rep, dependentAfterTwo: depP },
    }),
    why: `the same arithmetic as ${'<a href="../hw07/causality.html">HW7’s base-rate card</a>'}, now with more evidence: log-odds add, so evidence accumulates like the length of a path (Turing’s “weight of evidence” ${S}).`,
    notes: [`The proof: write Bayes’ theorem for ${m`H_1`} and for ${m`H_0`} and divide: the denominator ${m`P(x)`} is the same and cancels. For several pieces of evidence independent given the hypothesis, the joint likelihood is the product, so the ratios multiply. ∎ If the prior is 0 or 1 no evidence changes it (Cromwell’s rule, ${link('priors.html', 'Priors and conclusions')}).`],
  });
}

startPage({
  shell: hw08Shell('conditional.html'),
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
        question: 'What does it mean to condition, what does it mean in statistics, and what does Bayes’ theorem add?',
        findings: [
          '<strong>Conditioning</strong> keeps only the outcomes compatible with what was learned and rescales them: 60 % of the flagged messages are phishing, while 90 % of the phishing is flagged.',
          '<strong>Bayes’ theorem</strong> is the definition of conditional probability read backwards: multiply along a branch, add the branches, divide.',
          '<strong>The same</strong> P(data | θ) is a distribution over the data for a fixed θ (it adds up to 1), and a likelihood over θ for fixed data (area 1/(n + 1), not a distribution).',
          '<strong>Evidence multiplies odds</strong>: a 99 % accurate alert for a 1 in 100 000 attack gives 0.099 %; two independent alerts give 8.9 %, three 91 %; correlated alerts add much less.',
        ],
        sections: [['restrict', 'Restrict, then renormalise'], ['bayes', 'One tree, three readings'], ['readings', 'In probability and in statistics'], ['B1', 'B1 · alerts multiply the odds']],
      }),
      anchor('restrict', restricting()), anchor('bayes', bayesCard()), anchor('readings', twoReadings()), anchor('B1', b1(page)),
    ];
  },
});
