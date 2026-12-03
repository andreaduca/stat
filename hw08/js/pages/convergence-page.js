/* convergence-page.js — the four modes of convergence and their roles. One bundle of runs looked at in four ways;
   the table of definitions; the implication diagram with a picture for every counterexample; E1 the runs of
   Bernoulli(1/n) and Bernoulli(1/n²) growing over n (the one animation of this page); the two laws of large
   numbers and the lemma that separates them; the CLT, whose histogram settles while no run does; the table of
   which result uses which mode. [[Convergence modes - relations and proofs]], [[Borel-Cantelli lemmas]],
   [[Strong law of large numbers]], note 01. */

import { el, field, pageLink } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { labPanel, table as dataTable } from '../../../assets/js/ui/lab.js';
import { plot } from '../../../assets/js/ui/plot.js';
import { m, M } from '../../../assets/js/ui/math.js';
import { nice, pct } from '../../../assets/js/ui/format.js';
import { show, onCommit, numberOr } from '../../../assets/js/ui/dock.js';
import { normal } from '../../../assets/js/core/samplers.js';
import { normPdf } from '../../../assets/js/core/numeric.js';
import { logGrid, expectedOnes, laterOne, exactTailFairBits, deviates, typewriter, spike, meanPaths, cltSample, latticeHistogram, lilEnvelope } from '../core/convergence.js';
import { stream, ID, singlePath } from '../core/experiments.js';
import { MODES } from './modes.js';
import { readInputs, dock, rejected } from './inputs.js';
import { implicationDiagram, legend, symbols, evidenceHtml, abstract, anchor, curve, getRun, pending, updatingFlag, card, p, h3, MUTED, INK } from './widgets.js';
import { hw08Shell, PAGES, STICKY, MEMORY } from './shell.js';

const HW = 'hw08', A = 'var(--s1)', B = 'var(--s2)';
const T = evidenceHtml('T'), S = evidenceHtml('S');
const link = (href, text) => pageLink(PAGES, href, text);
const disp = (tex) => el('div', { class: 'eq', html: M`${tex}` });

/* ---------- the dock: the runs of E1 ---------- */

const NS = [1000, 10000, 100000, 1000000];

function readPage(state) {
  const N = numberOr(state.N, 100000), R = numberOr(state.R, 30);
  let error = null;
  if (!NS.includes(N)) error = `the last n must be one of 1 000, 10 000, 100 000, 1 000 000 (got ${N}).`;
  else if (!(Number.isInteger(R) && R >= 5 && R <= 50)) error = `the number of runs must be an integer between 5 and 50 (got ${R}).`;
  return { N, R, error };
}

const OWN = {
  id: 'convergence', label: 'this page (E1)',
  build(apply, later) {
    const N = el('select', { 'aria-label': 'last n', onchange: (e) => apply({ N: e.target.value }) }, NS.map((v) => el('option', { value: v, text: nice(v) })));
    const R = el('input', { type: 'number', class: 'num', min: 5, max: 50, 'aria-label': 'number of runs' });
    onCommit(R, () => apply({ R: R.value }), later);
    return { nodes: [el('div', { class: 'row' }, [field('last n', N), field('runs', R)])], refresh(v) { show(N, v.N); show(R, v.R); } };
  },
  summary: (v) => `E1: ${v.R} runs to n = ${nice(v.N)}`,
  notes: [
    '<strong>last n</strong>: how far the runs of E1 go. The longer they are, the more the left side keeps producing ones; the right side does not change.',
    '<strong>runs</strong>: how many independent sequences E1 draws, one per row.',
  ],
};

/* ---------- one bundle, four ways of looking ---------- */

function fourWays(seed) {
  const R = 25, grid = logGrid(1000, 90), at = grid.reduce((b, n, i) => (Math.abs(n - 100) < Math.abs(grid[b] - 100) ? i : b), 0);
  grid[at] = 100;
  const runs = meanPaths({ R, grid, rng: stream(seed, ID.bundle) });
  const paths = runs.map((r) => grid.map((n, j) => [n, r.means[j]]));
  const slice = runs.map((r, i) => [i + 1, r.means[at]]);
  const isOut = ([, v]) => deviates(Math.round(v * 100), 100);
  const out = slice.filter(isOut), inside = slice.filter((q) => !isOut(q));
  const mse = slice.reduce((s, [, v]) => s + (v - 0.5) ** 2, 0) / R;
  const many = Float64Array.from(cltSample({ n: 100, R: 4000, rng: stream(seed, ID.bundle, 1) }));
  const bars = latticeHistogram(many, 100, { maxBins: 30 }).map(([a, b, h]) => [0.5 + a / 20, 0.5 + b / 20, h * 20]);   // x̄ = ½ + z/(2√n), n = 100
  const one = 0;
  const y = { min: 0.3, max: 0.7, title: 'mean so far', ticks: [0.3, 0.4, 0.5, 0.6] };
  const band = { type: 'shade', y0: 0.45, y1: 0.55, color: MUTED };
  const cell = (key, node, text) => el('div', {}, [h3(MODES[key].name[0].toUpperCase() + MODES[key].name.slice(1)), node, p(text, 'small')]);
  return card('One bundle of runs, four ways of looking', [
    p(`Flip a fair coin again and again and track the share of heads, ${m`\bar X_n`}. Below, ${R} people do it, each with their own coin. They all approach ½; the four modes are four different questions about <em>how</em>.`),
    el('div', { class: 'cols two' }, [
      cell('as', plot({ x: { min: 10, max: 1000, log: true, title: 'n, flips so far' }, y, width: 420, height: 210, layers: [
        band, { type: 'paths', paths, color: MUTED, label: 'run' }, { type: 'line', points: paths[one], color: A, hover: false },
      ], label: 'the running means of 25 runs, one highlighted, with the band one half plus or minus 0.05' }),
      `Follow <strong>one run</strong> (teal) over its <strong>whole future</strong>. It is outside the band ½ ± 0.05 for the last time at n = ${runs[one].last} (as far as we looked, n = 1 000). Almost surely: every run, except a set of probability 0, has such a last time, for every band width.`),
      cell('p', plot({ x: { min: 0, max: R + 1, title: 'run', ticks: [1, 5, 10, 15, 20, 25] }, y: { ...y, title: 'mean at n = 100' }, width: 420, height: 210, layers: [
        band, { type: 'points', points: inside, color: A, r: 4, label: 'inside' }, { type: 'points', points: out, color: B, r: 4, hollow: true, label: 'outside' },
      ], label: `the 25 means at n = 100: ${out.length} outside the band` }),
      `Freeze <strong>one time</strong>, n = 100, and count the runs outside the band: ${out.length} of ${R} here, probability ${exactTailFairBits(100).toFixed(3)} exactly. In probability: this share goes to 0 as n grows. Nothing is said about the same run at two different times.`),
      cell('l2', plot({ x: { min: 0, max: R + 1, title: 'run', ticks: [1, 5, 10, 15, 20, 25] }, y: { ...y, title: 'mean at n = 100' }, width: 420, height: 210, layers: [
        { type: 'hline', at: 0.5, dash: true, color: MUTED }, { type: 'points', points: slice, err: slice.map(([i, v]) => [i, Math.min(v, 0.5), Math.max(v, 0.5)]), color: A, r: 4, label: 'mean' },
      ], label: 'the 25 errors at n = 100, as vertical segments from one half' }),
      `Same time, but <strong>measure</strong> each error (the segment), square it and average: ${mse.toFixed(5)} over these ${R} runs; the exact value is ${m`\sigma^2/n = 1/400 = 0.0025`}. In L²: this average goes to 0. Large errors weigh more, so it can fail when the other modes hold.`),
      cell('d', plot({ x: { min: 0.3, max: 0.7, title: 'mean at n = 100' }, y: { min: 0, title: 'density' }, width: 420, height: 210, layers: [
        { type: 'bars', bars, color: A, label: 'simulated' }, { type: 'line', points: curve((x) => 20 * normPdf(20 * (x - 0.5)), 0.3, 0.7), color: INK, label: 'normal curve' },
      ], label: 'histogram of 4000 means at n = 100 with the normal curve of the same centre and spread' }),
      'Forget <em>which</em> run had which value and keep only the <strong>histogram</strong> (here 4 000 runs; the line is the normal curve). In distribution: the histograms approach the limit’s. Here they pile up on ½, the limit; magnified by √n they approach the normal curve instead. Two sequences with the same histograms are the same for this mode, even if they never agree.'),
    ]),
    legend([['line', A, 'the run or the runs being looked at'], ['dot', B, 'outside the band (hollow)'], ['band', MUTED, 'the band ½ ± 0.05']]),
  ]);
}

/* ---------- the definitions ---------- */

function definitions() {
  const cell = (html) => el('span', { html });
  return card('The four definitions', [
    dataTable(['mode', 'definition', 'it controls', 'usual proof'], [
      [cell('<strong>almost surely</strong> (a.s.)'), cell(m`P(X_n \to X) = 1`), 'each whole run, all times at once', 'Borel–Cantelli'],
      [cell('<strong>in probability</strong> (P)'), cell(`${m`P(|X_n - X| > \varepsilon) \to 0`} for every ${m`\varepsilon > 0`}`), 'one time n at a time', 'Markov, Chebyshev'],
      [cell('<strong>in mean square</strong> (L²)'), cell(m`\mathbb{E}|X_n - X|^2 \to 0`), 'the average squared error', 'a variance computation'],
      [cell('<strong>in distribution</strong> (d)'), cell(`${m`F_n(x) \to F(x)`} wherever ${m`F`} is continuous`), 'the shape only', 'characteristic functions'],
    ], 'words prose wrap'),
    symbols([
      ['X_n', 'the n-th random variable of the sequence (above, the mean of n flips)'], ['X', 'the limit, a random variable or a constant (above, ½)'],
      ['\\varepsilon', 'a tolerance: how far from X counts as a deviation (above, 0.05)'], ['F_n, F', `the distribution functions ${m`F_n(x) = P(X_n \le x)`} and ${m`F(x) = P(X \le x)`}`],
    ]),
    p(`The first three compare ${m`X_n`} with ${m`X`} run by run, so both must live on the same experiment. The last compares only two distributions: ${m`X_n`} and ${m`X`} need not even be defined together.`, 'small'),
  ]);
}

/* ---------- which implies which ---------- */

const picked = { id: 'p-as' };

function c1Picture() {
  const rng = stream(1, ID.paths, 99), pts = [];
  for (let r = 1; r <= 8; r++) for (let n = 1; n <= 10000; n++) if (rng.float() * n < 1) pts.push([n, r]);
  return plot({ x: { min: 1, max: 10000, log: true, title: 'n' }, y: { min: 0.3, max: 8.7, title: 'run', ticks: [1, 4, 8] }, width: 420, height: 150, layers: [{ type: 'points', points: pts, color: A, r: 2.5, hover: false }], label: 'eight runs of independent Bernoulli(1/n): a dot at every 1, and the dots never stop' });
}
function c3Picture() {
  const us = [0.04, 0.09, 0.2, 0.45];
  return plot({ x: { min: 0, max: 40, title: 'n' }, y: { min: 0, max: 26, title: 'Xₙ' }, width: 420, height: 170, layers: us.map((u, i) => ({ type: 'line', points: Array.from({ length: 40 }, (_, k) => [k + 1, spike(u, k + 1)]), color: `var(--m${i + 1})`, label: `U = ${u}` })), label: 'four runs of n times the indicator of U below 1/n: each climbs like n and then drops to 0 for good' });
}
function typewriterPicture() {
  const U = 0.4, bars = [];
  for (let n = 1; n <= 28; n++) bars.push({ n, ...typewriter(n) });
  const hit = bars.filter((b) => b.lo <= U && U < b.hi);
  const seg = (list, color, label) => ({ type: 'points', points: list.map((b) => [b.n, (b.lo + b.hi) / 2]), err: list.map((b) => [b.n, b.lo, b.hi]), r: 2, color, label, hover: false });
  return el('div', {}, [
    plot({ x: { min: 0, max: 29, title: 'n' }, y: { min: 0, max: 1, title: 'interval' }, width: 420, height: 180, layers: [{ type: 'hline', at: U, dash: true, color: MUTED, text: 'U = 0.4', anchor: 'start' }, seg(bars.filter((b) => !hit.includes(b)), MUTED, 'misses U'), seg(hit, B, 'contains U')], label: 'the first 28 intervals of the typewriter; one interval of every sweep contains U = 0.4' }),
    legend([['line', B, 'contains U: Xₙ = 1'], ['line', MUTED, 'misses U: Xₙ = 0']]),
  ]);
}
function c4Picture() {
  const rng = stream(2, ID.flip), pts = Array.from({ length: 150 }, () => { const x = normal(rng); return [x, -x]; });
  return el('div', {}, [
    plot({ x: { min: -3.5, max: 3.5, title: 'X' }, y: { min: -3.5, max: 3.5, title: 'Xₙ' }, width: 300, height: 210, layers: [{ type: 'line', points: [[-3.5, -3.5], [3.5, 3.5]], dash: true, color: MUTED, hover: false }, { type: 'points', points: pts, color: A, r: 2.5, hover: false }], label: 'X_n against X: every point is on the opposite diagonal' }),
    legend([['dot', A, 'one run'], ['dash', MUTED, 'where Xₙ = X would be']]),
  ]);
}
const PICTURES = { 'p-as': c1Picture, 'p-l2': c3Picture, 'as-l2': c3Picture, 'l2-as': typewriterPicture, 'd-p': c4Picture };

function implications() {
  return card('Which implies which', [
    p('Choose an arrow (click, or Tab and Enter). Solid: a theorem, with its proof in a line. Dashed with a ✗: false in general, with a sequence that shows it.'),
    implicationDiagram({ side: true, selected: picked.id, onPick: (id) => { picked.id = id; }, picture: (id) => PICTURES[id]?.() ?? null }),
    p(`One arrow comes back with an assumption: in distribution to a <strong>constant</strong> gives in probability ${T}, because a histogram that collapses on one point leaves no room elsewhere.`, 'small'),
  ]);
}

/* ---------- E1 · runs over n (animated) ---------- */

const e1 = { key: null, node: null, timer: null };
const stopE1 = () => { if (e1.timer) clearInterval(e1.timer); e1.timer = null; };

function e1Panel(inputs, page, redraw) {
  const spec = { kind: 'pathStudy', args: { seed: inputs.seed, N: page.N, R: page.R } };
  const got = getRun(spec, redraw, 'paths');
  const key = JSON.stringify(spec);
  // another panel's redraw must not restart the animation: the same runs keep the same node
  if (got.result && !got.stale && e1.key === key) return e1.node;
  stopE1();
  const node = e1Build(got, spec, inputs, page, redraw);
  e1.key = got.result && !got.stale ? key : null;
  e1.node = node;
  return node;
}

function e1Build(got, spec, inputs, page, redraw) {
  const base = {
    hw: HW, id: 'E1', title: 'E1 · Does a run ever stop? Bernoulli(1/n) against Bernoulli(1/n²)', name: `E1-N${page.N}-seed${inputs.seed}`,
    question: `At each time n a run shows a 1 with probability 1/n (left) or 1/n² (right), independently of the past, and 0 otherwise. Both probabilities go to 0, so both sequences converge to 0 in probability and in L². <strong>Do the runs themselves settle at 0?</strong>`,
    steps: [
      'top: each row is a run, each dot a 1. The horizontal axis is logarithmic: every decade (10 to 100, 100 to 1 000, …) is equally wide;',
      'bottom: the average number of ones so far, against the sum of the probabilities (dashed);',
      'press ▶ Play to let n grow, or Step to jump a half decade.',
    ],
    flag: updatingFlag(got), waiting: got.result ? null : pending(got, spec, redraw),
    why: `a.s. is a question about the whole future of one run (“does anything still happen after n?”); in probability is a question about one time. The two can differ, and for independent events the sum of the probabilities tells when.`,
  };
  if (!got.result) return labPanel(base);

  const { N, R, grid, sets } = got.result;
  const [one, two] = sets;
  const n0 = N / 100;
  const still = (set, n) => set.paths.filter((q) => q.length && q[q.length - 1] > n).length;
  const marks = [];
  for (let d = 1; d < N; d *= 10) marks.push(d, 3 * d);
  marks.push(N);
  const theory = { 1: grid.map((n) => [n, expectedOnes(1, n)]), 2: grid.map((n) => [n, expectedOnes(2, n)]) };
  let cur = N;
  const status = el('p', { class: 'small e1-status', role: 'status' });
  const left = el('div'), right = el('div'), below = el('div');
  const play = el('button', { type: 'button', class: 'primary' });
  const raster = (set, color, name) => plot({
    x: { min: 1, max: N, log: true, title: 'n' }, y: { min: 0, max: R + 1, title: 'run', ticks: [1, Math.round(R / 2), R] }, width: 420, height: 250,
    layers: [
      { type: 'points', points: set.paths.flatMap((q, r) => Array.from(q).filter((n) => n <= cur).map((n) => [n, r + 1])), color, r: 2.6, hover: false },
      ...(cur < N ? [{ type: 'vline', at: cur, dash: true, color: MUTED }] : []),
    ],
    label: `${name}: a dot for every 1 of ${R} runs up to n = ${cur}`,
  });
  const draw = () => {
    const tex = (pow) => {
      const v = cur ** -pow;
      if (v >= 0.001) return String(+v.toPrecision(2));
      const e = Math.floor(Math.log10(v) + 1e-9);
      return m`${`${+(v / 10 ** e).toFixed(1)} \\times 10^{${e}}`}`;
    };
    status.innerHTML = `n = <strong>${nice(cur)}</strong> · probability of a 1 now: <strong>${tex(1)}</strong> (left), <strong>${tex(2)}</strong> (right)`
      + (cur < N ? ` · runs that show another 1 later, up to ${nice(N)}: <strong>${still(one, cur)} of ${R}</strong> (left), <strong>${still(two, cur)} of ${R}</strong> (right)` : '');
    left.replaceChildren(h3('probability 1/n'), raster(one, A, 'Bernoulli(1/n)'));
    right.replaceChildren(h3('probability 1/n²'), raster(two, B, 'Bernoulli(1/n²)'));
    const upto = (pts) => pts.filter(([n]) => n <= cur);
    below.replaceChildren(plot({
      x: { min: 1, max: N, log: true, title: 'n' }, y: { min: 0, max: Math.ceil(expectedOnes(1, N) + 1), title: 'ones so far, average of the runs' }, width: 620, height: 220,
      layers: [
        { type: 'line', points: theory[1], color: A, dash: true, label: 'sum of 1/k' }, { type: 'line', points: theory[2], color: B, dash: true, label: 'sum of 1/k²' },
        { type: 'line', points: upto(grid.map((n, j) => [n, one.meanCount[j]])), color: A, label: 'measured, 1/n' }, { type: 'line', points: upto(grid.map((n, j) => [n, two.meanCount[j]])), color: B, label: 'measured, 1/n²' },
      ],
      label: 'the average number of ones so far: it keeps growing for 1/n and stays below 1.645 for 1/n squared',
    }));
    play.textContent = e1.timer ? '❚❚ Pause' : cur >= N ? '▶ Play from the start' : '▶ Play';
  };
  const tick = () => { const next = grid.find((n) => n > cur); cur = next ?? N; if (cur >= N) stopE1(); draw(); };
  play.addEventListener('click', () => {
    if (e1.timer) { stopE1(); draw(); return; }
    if (cur >= N) cur = 1;
    e1.timer = setInterval(tick, 90);
    draw();
  });
  const step = el('button', { type: 'button', text: 'Step ▸', onclick: () => { stopE1(); cur = cur >= N ? 1 : marks.find((d) => d > cur) ?? N; draw(); } });
  draw();
  const after = [still(one, n0), still(two, n0)];
  return labPanel({
    ...base,
    controls: [play, step],
    view: () => ({
      answer: { text: `After n = ${nice(n0)}, <strong>${after[0]} of ${R}</strong> runs on the left show at least one more 1 (exact probability ${pct(laterOne(1, n0, N), 0)}) and <strong>${after[1]} of ${R}</strong> on the right (${pct(laterOne(2, n0, N), 2)}). ${after[0] < R ? `Follow the runs further and the missing ${R - after[0] === 1 ? 'one comes' : 'ones come'} back too. ` : ''}With 1/n (almost) every run shows ones forever: convergence in probability but <strong>not almost surely</strong>. With 1/n² (almost) every run stops: convergence <strong>almost surely</strong>.` },
      body: [status, el('div', { class: 'cols' }, [left, right]), below, legend([['line', A, 'measured, 1/n'], ['dash', A, `sum of 1/k: ${expectedOnes(1, N).toFixed(2)} at the end, growing like ln n`], ['line', B, 'measured, 1/n²'], ['dash', B, `sum of 1/k²: at most π²/6 = 1.645`]])],
      summary: { seed: inputs.seed, N, R, meanOnes: [one.meanCount.at(-1), two.meanCount.at(-1)], expected: [expectedOnes(1, N), expectedOnes(2, N)], after: { n0, left: after[0], right: after[1] } },
    }),
    notes: [`At n = 1 both probabilities are 1, so every run starts with a 1: the counts include it. On a logarithmic axis the left dots are spread evenly because ${m`\sum_{n = a}^{10a} 1/n \approx \ln 10 = 2.3`}: about 2.3 new ones per decade, forever.`],
  });
}

/* ---------- the laws of large numbers ---------- */

function laws() {
  const box = (title, tex, text) => el('div', { class: 'two-box' }, [h3(title), disp(tex), p(text, 'small')]);
  return card('From E1 to the laws of large numbers', [
    p(`E1 is decided by the <strong>sum of the probabilities</strong> (the Borel–Cantelli lemmas ${T}):`),
    el('div', { class: 'cols' }, [
      box('The sum is finite', '&\\sum_n P(A_n) < \\infty \\\\ &\\Rightarrow\\ P(A_n \\text{ infinitely often}) = 0', `E1, right: ${m`\sum 1/n^2 = 1.645`}. Almost every run stops. No independence needed.`),
      box('The sum is infinite (and independent)', '&\\sum_n P(A_n) = \\infty \\\\ &\\Rightarrow\\ P(A_n \\text{ infinitely often}) = 1', `E1, left: ${m`\sum 1/n = \infty`} (${expectedOnes(1, 1e5).toFixed(1)} by n = 10⁵, without end). Almost every run keeps showing ones.`),
    ]),
    p(`The same test separates the two laws of large numbers. Both say that the mean ${m`\bar X_n`} of independent copies approaches ${m`\mu`}; they differ in the mode, because they bound ${m`P(|\bar X_n - \mu| > \varepsilon)`} differently:`),
    el('div', { class: 'cols' }, [
      box('Weak law: in probability', 'P(|\\bar X_n - \\mu| > \\varepsilon) \\le \\frac{\\sigma^2}{n\\,\\varepsilon^2}', `Chebyshev, from ${m`\mathbb{E}(\bar X_n - \mu)^2 = \sigma^2/n`} (so through L²). The bound goes to 0, but ${m`\sum 1/n = \infty`}: nothing follows about a whole run.`),
      box('Strong law: almost surely', 'P(|\\bar X_n - \\mu| > \\varepsilon) \\le \\frac{C}{\\varepsilon^4\\, n^2}', `Markov on the fourth power, if ${m`\mathbb{E}X^4 < \infty`}. Now ${m`\sum 1/n^2 < \infty`}, so by the first lemma the run itself settles. (The general strong law needs only a finite mean.)`),
    ]),
    symbols([['\\bar X_n', 'the mean of the first n observations'], ['\\mu, \\sigma^2', 'the mean and variance of one observation'], ['\\varepsilon', 'the tolerance'], ['C', 'a constant, from the fourth moment']]),
  ]);
}

/* ---------- the CLT: the histogram settles, the run does not ---------- */

function clt(inputs, redraw) {
  const spec = { kind: 'cltStudy', args: { seed: inputs.seed, ns: [10, 100, 1000], R: 20000 } };
  const got = getRun(spec, redraw, 'clt');
  const z = singlePath({ N: 100000, seed: inputs.seed }), late = z.filter(([n]) => n > 10000).map(([, v]) => v);
  const signed = (v) => v.toFixed(2).replace('-', '−');
  const env = logGrid(100000, 80, 3).map((n) => [n, lilEnvelope(n)]);
  return labPanel({
    hw: HW, id: 'CLT', title: 'The central limit theorem: in distribution only', name: `CLT-seed${inputs.seed}`,
    question: `The error of the mean shrinks like ${m`1/\sqrt n`}; magnify it by ${m`\sqrt n`}: ${m`Z_n = \sqrt n\,(\bar X_n - \mu)/\sigma`}. Its histogram approaches the normal curve. Does one run of ${m`Z_n`} settle too?`,
    steps: [
      'top: histograms of 20 000 values of Zₙ (fair coin flips) for three n, against the standard normal curve;',
      'bottom: ONE run of 100 000 flips: Zₙ along the way.',
    ],
    flag: updatingFlag(got), waiting: got.result ? null : pending(got, spec, redraw),
    view: got.result ? () => ({
      answer: { text: `The histograms settle on the bell curve: <strong>convergence in distribution</strong>. The run does not: between n = 10 000 and 100 000 alone it went from <strong>${signed(Math.min(...late))}</strong> to <strong>${signed(Math.max(...late))}</strong>. The CLT speaks about many samples, never about where one is going.` },
      body: [
        el('div', { class: 'cols three' }, got.result.map(({ n, bars }) => el('div', {}, [
          h3(`n = ${nice(n)}`),
          plot({ x: { min: -4, max: 4, title: 'Zₙ' }, y: { min: 0, max: 0.48, title: 'density', ticks: [0, 0.2, 0.4] }, width: 300, height: 190, layers: [
            { type: 'bars', bars, color: A, label: 'simulated' }, { type: 'line', points: curve(normPdf, -4, 4), color: B, label: 'N(0, 1)' },
          ], label: `histogram of 20000 values of Z_n at n = ${n} with the standard normal density` }),
        ]))),
        h3('One run of 100 000 flips'),
        plot({ x: { min: 1, max: 100000, log: true, title: 'n' }, y: { min: -3.5, max: 3.5, title: 'Zₙ' }, width: 620, height: 210, layers: [
          { type: 'line', points: env, color: MUTED, thin: true, hover: false }, { type: 'line', points: env.map(([n, v]) => [n, -v]), color: MUTED, thin: true, hover: false }, { type: 'hline', at: 0, dash: true, color: MUTED }, { type: 'line', points: z, color: B, label: 'Zₙ' },
        ], label: 'the normalised error of one run, oscillating without a limit' }),
        legend([['bar', A, '20 000 simulated values'], ['line', B, 'normal curve / one run'], ['line', MUTED, '±√(2 ln ln n), reached again and again']]),
        p(`Why no run settles ${T}: ${m`Z_{2n} = (Z_n + Z'_n)/\sqrt 2`}, with ${m`Z'_n`} the second half, independent of the first. So ${m`\operatorname{Var}(Z_{2n} - Z_n) = 2 - \sqrt 2 \approx 0.586`} for every n: the gap never closes.`),
      ],
      summary: { seed: inputs.seed, lateMin: Math.min(...late), lateMax: Math.max(...late) },
    }) : null,
    why: 'this is why the same 1.96 serves for means of anything with a finite variance, and why “approximately normal” is a statement about samples in general.',
  });
}

/* ---------- which result uses which mode ---------- */

function roles() {
  const c = (html) => el('span', { html });
  return card('Which result uses which mode', [
    dataTable(['result', 'statement', 'mode', 'why that mode'], [
      [c(`weak law ${T}`), c(m`\bar X_n \to \mu`), 'in probability (via L²)', 'one inequality from the variance'],
      [c(`strong law ${T}`), c(m`\bar X_n \to \mu`), 'almost surely', 'about each run; bounds that can be summed'],
      [c(`CLT ${T}`), c(m`\sqrt n\,(\bar X_n - \mu)/\sigma \to N(0, 1)`), 'in distribution only', 'no run of the magnified error settles'],
      ['consistency of an estimator', c(m`\hat\theta_n \to \theta`), 'in probability or a.s.', 'a law of large numbers'],
      ['intervals and tests (Slutsky)', c(m`\hat p \pm 1.96\sqrt{\hat p(1 - \hat p)/n}`), 'in distribution + in probability', 'the CLT for the shape, the LLN for the estimated σ'],
      [c(`posterior concentration ${T}`), 'the posterior piles up on the truth', 'almost surely', c(`the strong law drives the observed rate (${link('updating.html', 'Prior → posterior')})`)],
    ], 'words prose wrap'),
    p('Read it as a ladder: a law of large numbers says an estimate is <strong>right in the end</strong>; the CLT says <strong>how far off</strong> it is now; almost sure convergence says that <strong>your own run</strong> will get there.'),
  ]);
}

startPage({
  shell: hw08Shell('convergence.html'),
  sticky: STICKY,
  memory: MEMORY,
  preserve: true,
  render: (api) => {
    const inputs = readInputs(api.state), page = readPage(api.state);
    const error = inputs.error ?? page.error;
    dock({ ...inputs, error }, api.update, OWN, page);
    if (error) { stopE1(); e1.key = null; return [rejected(error)]; }
    const redraw = () => api.draw();
    return [
      abstract({
        question: 'What are the four modes of convergence, how do they differ, and which one does each limit theorem use?',
        findings: [
          '<strong>Almost surely</strong>: the whole future of a run; <strong>in probability</strong>: one time at a time; <strong>in L²</strong>: the average squared error; <strong>in distribution</strong>: only the histogram.',
          'Almost surely and L² each imply in probability, which implies in distribution; <strong>no other arrow holds</strong>.',
          'With probabilities 1/n every run keeps showing ones; with 1/n² every run stops: <strong>the sum of the probabilities decides</strong>, and the same test separates the weak law (in probability) from the strong law (almost surely).',
          '<strong>The CLT holds in distribution only</strong>: the histogram of the magnified error settles, one run of it never does.',
        ],
        sections: [['ways', 'One bundle, four ways of looking'], ['definitions', 'The four definitions'], ['implications', 'Which implies which'], ['E1', 'E1 · does a run ever stop?'], ['laws', 'The laws of large numbers'], ['CLT', 'The central limit theorem'], ['roles', 'Which result uses which mode']],
      }),
      anchor('ways', fourWays(inputs.seed)), anchor('definitions', definitions()), anchor('implications', implications()),
      anchor('E1', e1Panel(inputs, page, redraw)), anchor('laws', laws()), anchor('CLT', clt(inputs, redraw)), anchor('roles', roles()),
    ];
  },
});
