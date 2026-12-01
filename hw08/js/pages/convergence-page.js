/* convergence-page.js — the four modes of convergence. One bundle of runs looked at in four ways; the
   table of definitions; the implication diagram with a picture for every counterexample; E1 the runs of
   Bernoulli(1/n) and Bernoulli(1/n²) growing over n (the one animation of this page) with the Borel–Cantelli
   lemmas that explain them; E2 one time against the whole future; E3 where the runs, the mean and the shape
   tell different stories. [[Convergence modes - relations and proofs]], [[Borel-Cantelli lemmas]], examples C1–C4. */

import { el, explain, field, pageLink } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { labPanel, section, table as dataTable } from '../../../assets/js/ui/lab.js';
import { plot } from '../../../assets/js/ui/plot.js';
import { m, M } from '../../../assets/js/ui/math.js';
import { nice, pct } from '../../../assets/js/ui/format.js';
import { show, onCommit, numberOr } from '../../../assets/js/ui/dock.js';
import { normal } from '../../../assets/js/core/samplers.js';
import { normPdf } from '../../../assets/js/core/numeric.js';
import { logGrid, expectedOnes, laterOne, countUpTo, exactTailFairBits, deviates, typewriter, spike, meanPaths, cltSample, latticeHistogram } from '../core/convergence.js';
import { stream, ID, momentStudy } from '../core/experiments.js';
import { MODES } from './modes.js';
import { readInputs, dock, rejected } from './inputs.js';
import { implicationDiagram, legend, symbols, evidenceHtml, abstract, anchor, curve, densityBars, getRun, pending, updatingFlag, card, p, h3, MUTED, INK } from './widgets.js';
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
    el('div', { class: 'impl-partial' }, [
      h3('Four ways back, with an extra assumption'),
      el('ul', {}, [
        `Fast enough in probability, ${m`\sum_n P(|X_n - X| > \varepsilon) < \infty`} for every ${m`\varepsilon`}, gives <strong>almost surely</strong> ${T} (below).`,
        `In distribution to a <strong>constant</strong> gives <strong>in probability</strong> ${T}: a histogram that collapses on one point leaves no room elsewhere.`,
        `In probability gives almost surely <strong>along a subsequence</strong>: look only at times far enough apart ${S}.`,
        `In probability, with the ${m`X_n^2`} uniformly integrable (no mass escaping to huge values, as in C3), gives <strong>L²</strong> ${S}.`,
      ].map((t) => el('li', { html: t }))),
    ]),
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

/* ---------- Borel–Cantelli ---------- */

function borelCantelli() {
  return card('The tool behind E1: will it happen infinitely often?', [
    p(`Let ${m`A_n`} be an event at time ${m`n`} (in E1, “the run shows a 1”). The Borel–Cantelli lemmas read the answer off the sum of the probabilities ${T}:`),
    el('div', { class: 'cols' }, [
      el('div', { class: 'two-box' }, [h3('First lemma: the sum is finite'), disp('&\\sum_n P(A_n) < \\infty \\\\ &\\Rightarrow\\ P(A_n \\text{ infinitely often}) = 0'), p(`E1, right: ${m`\sum 1/n^2 = \pi^2/6 \approx 1.645`}. Almost every run shows finitely many ones. No independence needed.`, 'small')]),
      el('div', { class: 'two-box' }, [h3('Second lemma: the sum is infinite'), disp('&\\sum_n P(A_n) = \\infty,\\ A_n \\text{ independent} \\\\ &\\Rightarrow\\ P(A_n \\text{ infinitely often}) = 1'), p(`E1, left: ${m`\sum 1/n = \infty`} (${expectedOnes(1, 1e5).toFixed(2)} by n = 10⁵, ${expectedOnes(1, 1e6).toFixed(2)} by 10⁶, slowly without end). Almost every run shows infinitely many ones.`, 'small')]),
    ]),
    explain([
      `<strong>First lemma.</strong> “Infinitely often” means that after every ${m`n`} some ${m`A_k`}, ${m`k \ge n`}, still happens. The probability of that is at most ${m`\sum_{k \ge n} P(A_k)`}, the tail of a convergent series, which goes to 0. ∎`,
      `<strong>Second lemma.</strong> The probability that none of ${m`A_n, \ldots, A_M`} happens is, by independence and ${m`1 - x \le e^{-x}`}, ${m`\prod_{k=n}^{M} (1 - P(A_k)) \le \exp(-\sum_{k=n}^{M} P(A_k))`}, which goes to 0 as ${m`M \to \infty`}. So after every ${m`n`} another one comes, with probability 1. ∎`,
      `<strong>The consequence used for the strong law.</strong> If ${m`\sum_n P(|X_n - X| > \varepsilon) < \infty`} for every ${m`\varepsilon`}, the first lemma says that for each ${m`\varepsilon = 1/j`} only finitely many ${m`n`} deviate, outside an event of probability 0; a countable union of such events still has probability 0. Hence ${m`X_n \to X`} almost surely. ∎`,
    ], 'The proofs'),
    p(`This is the bridge between the two modes: “in probability” needs ${m`P(A_n) \to 0`}, “almost surely” is guaranteed when the ${m`P(A_n)`} are small enough to be <em>added up</em>. It is how the strong law of large numbers is proved (${link('limits.html', 'LLN and CLT')}).`),
  ]);
}

/* ---------- E2 · one time against the future ---------- */

const DEV_NS = [60, 100, 200, 400, 700, 1000, 2000];

function e2Panel(inputs, redraw) {
  const spec = { kind: 'deviationStudy', args: { seed: inputs.seed, ns: DEV_NS } };
  const got = getRun(spec, redraw, 'deviation');
  return labPanel({
    hw: HW, id: 'E2', title: 'E2 · A large error now, or ever again?', name: `E2-seed${inputs.seed}`,
    question: `Back to the share of heads ${m`\bar X_n`}. At time n: how likely is it to be outside ½ ± 0.05 <em>now</em>, and how likely to be outside it <em>now or at any later time</em>?`,
    steps: [
      '4 000 simulated runs of 20 000 flips; for each, the last time it was outside the band;',
      'orange: the share outside at time n (exact line, simulated dots) — what “in probability” is about;',
      'teal: the share that is outside at n or at some later time — what “almost surely” is about.',
    ],
    flag: updatingFlag(got), waiting: got.result ? null : pending(got, spec, redraw),
    view: got.result ? () => {
      const { ns, snapshot, future } = got.result;
      const exact = Array.from({ length: 98 }, (_, q) => 60 + 20 * q).map((n) => [n, exactTailFairBits(n)]);
      const i = ns.indexOf(100), j = ns.indexOf(400), ratio = future[j] / exactTailFairBits(400);
      return {
        answer: { text: `At n = 100 a run is outside the band with probability <strong>${exactTailFairBits(100).toFixed(2)}</strong>, but it will be outside now or later with probability about <strong>${future[i].toFixed(2)}</strong>. At n = 400: ${exactTailFairBits(400).toFixed(3)} against ${future[j].toFixed(3)}, ${ratio.toFixed(1)} times as much. The future is always the harder demand, yet here <strong>both go to 0</strong>: the mean converges in probability and almost surely.` },
        body: [
          plot({ x: { min: 60, max: 2000, log: true, title: 'n', ticks: [100, 200, 500, 1000, 2000] }, y: { min: 0, max: 0.95, title: 'probability', ticks: [0, 0.25, 0.5, 0.75] }, width: 620, height: 250, layers: [
            { type: 'line', points: exact, color: B, label: 'outside now (exact)' }, { type: 'points', points: ns.map((n, q) => [n, snapshot[q]]), color: B, label: 'outside now (simulated)' },
            { type: 'line', points: ns.map((n, q) => [n, future[q]]), color: A, label: 'now or later' }, { type: 'points', points: ns.map((n, q) => [n, future[q]]), color: A, hover: false },
          ], label: 'the probability of being outside the band at time n, and at n or any later time, against n' }),
          legend([['line', B, 'outside at time n (exact)'], ['dot', B, 'outside at time n (simulated)'], ['line', A, 'outside at n or later, up to 20 000 (simulated)']]),
        ],
        rows: ns.map((n, q) => ({ n, outsideNowExact: exactTailFairBits(n), outsideNowSimulated: snapshot[q], outsideNowOrLater: future[q] })),
        summary: { seed: inputs.seed, ns, snapshot: Array.from(snapshot), future: Array.from(future) },
      };
    } : null,
    why: `${m`\bar X_n \to \tfrac{1}{2}`} almost surely exactly when the teal curve goes to 0 for every band width ${T}: almost sure convergence is in probability convergence of the <em>worst error still to come</em>.`,
    notes: ['The simulation stops at n = 20 000, so the teal curve is a lower bound of the probability over the whole future; what is missed is tiny, since by then deviations of 0.05 are 14 standard deviations away. “Outside” is decided in integers (|20 S − 10 n| > n), never by comparing decimals. The exact line is drawn at the multiples of 20: between them the probability jumps up and down a little, because the band edges move across whole numbers of heads.'],
  });
}

/* ---------- E3 · the runs, the mean, the shape ---------- */

function e3Panel(inputs) {
  const st = momentStudy({ ns: logGrid(1000, 40), R: 20000, seed: inputs.seed });
  const g = stream(inputs.seed, ID.flip), xs = Float64Array.from({ length: 4000 }, () => normal(g));
  const last = st.ns.length - 1;
  const mean = (v) => v.reduce((s, x) => s + x, 0) / v.length;
  const bars = densityBars(xs, -4, 4, 32).bars, flipped = densityBars(xs.map((x) => -x), -4, 4, 32).bars;
  const both = plot({ x: { min: -4, max: 4, title: 'value' }, y: { min: 0, max: 0.5, title: 'density', ticks: [0, 0.2, 0.4] }, width: 420, height: 230, label: 'the histograms of X and of minus X, with the N(0, 1) density: they agree', layers: [
    { type: 'bars', bars, color: A, hover: false }, { type: 'step', points: flipped.map(([x0, , h]) => [x0, h]), color: B, hover: false }, { type: 'line', points: curve(normPdf, -4, 4), color: INK, thin: true, label: 'N(0, 1)' },
  ] });
  return labPanel({
    hw: HW, id: 'E3', title: 'E3 · The runs, the mean and the shape tell different stories', name: `E3-seed${inputs.seed}`,
    question: 'Two sequences where one mode holds and another fails. First, every run goes to 0 and the average does not. Then, the histogram does not change at all and the variables never approach each other.',
    steps: [
      `left, C3: ${m`X_n = n`} if ${m`U < 1/n`}, else 0, with one ${m`U`} per run. Teal: the share of runs already at 0 for good. Dots: the average of ${m`X_n`} over the same 20 000 runs at every n;`,
      `right, C4: ${m`X`} is normal and ${m`X_n = -X`}. The two histograms (bars and outline) agree; the table compares the variables run by run.`,
    ],
    view: () => ({
      answer: { text: `C3: at n = 1 000, <strong>${pct(st.shareZero[last], 2)}</strong> of the runs are already 0 for good, yet the average is ${st.meanX[last].toFixed(2)} (exactly 1 for every n): the few runs left carry it, so C3 converges almost surely but not in L². C4: same histogram forever, but <strong>the average of |X_n − X| is ${mean(Array.from(xs, (x) => 2 * Math.abs(x))).toFixed(2)}</strong> at every n: it converges in distribution only.` },
      body: [
        el('div', { class: 'cols' }, [
          el('div', {}, [
            ...section(1, 'C3: almost surely, not in L²').filter(Boolean),
            plot({ x: { min: 1, max: 1000, log: true, title: 'n' }, y: { min: 0, max: 2.5, title: 'share of runs · average' }, width: 420, height: 230, layers: [
              { type: 'line', points: [[1, 1], [1000, 1]], color: B, dash: true, label: 'exact mean', hover: false },
              { type: 'points', points: Array.from(st.ns, (n, i) => [n, st.meanX[i]]), color: B, r: 3, label: 'average of Xₙ' },
              { type: 'line', points: Array.from(st.ns, (n, i) => [n, st.shareZero[i]]), color: A, label: 'share of runs at 0' },
            ], label: 'C3: the share of runs at zero rises to one while the average stays at one' }),
            legend([['line', A, 'share of runs at 0 for good'], ['dot', B, 'simulated average of Xₙ'], ['dash', B, 'exact average, 1']]),
            p(`The squared average is worse: ${m`\mathbb{E}X_n^2 = n^2 \cdot \frac{1}{n} = n`}, growing without bound.`, 'small muted'),
          ]),
          el('div', {}, [
            ...section(2, 'C4: in distribution, not in probability').filter(Boolean),
            both, legend([['bar', A, 'X'], ['line', B, 'Xₙ = −X, the same for every n'], ['line', INK, 'N(0, 1) density']]),
            dataTable(['run', 'X', 'Xₙ', '|Xₙ − X|'], Array.from(xs.slice(0, 4), (x, i) => [String(i + 1), x.toFixed(2), (-x).toFixed(2), (2 * Math.abs(x)).toFixed(2)])),
          ]),
        ]),
      ],
      summary: { seed: inputs.seed, shareAtZero1000: st.shareZero[last], meanX1000: st.meanX[last], exactMeanX2At1000: 1000, meanAbsDifferenceC4: mean(Array.from(xs, (x) => 2 * Math.abs(x))) },
    }),
    why: 'a histogram that looks right, or an average that behaves, says nothing about the run you are actually living in: the mode of convergence says which guarantee you have.',
    notes: [`The dots of C3 scatter more and more around 1: for large n only about ${m`20\,000/n`} runs are non-zero, each worth n, so a few runs decide the average. That noise is C3’s point, not a fault of the simulation.`],
  });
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
        question: 'What can it mean that a sequence of random quantities converges, and how do the four meanings differ?',
        findings: [
          '<strong>Almost surely</strong> is about the whole future of a run; <strong>in probability</strong> about one time; <strong>in L²</strong> about the average squared error; <strong>in distribution</strong> about the histogram alone.',
          'Almost surely and L² each imply in probability, which implies in distribution. <strong>No other arrow holds</strong>, and each missing one has a counterexample here.',
          'For independent events, whether the runs settle is decided by a <strong>sum</strong>: with probabilities 1/n every run keeps showing ones (the sum diverges), with 1/n² every run stops (it is 1.645).',
          'For the mean of fair coins, at n = 100 an error above 0.05 has probability 0.27 at that time and about 0.59 at that time or later: the two questions differ, and both answers go to 0.',
        ],
        sections: [['ways', 'One bundle, four ways of looking'], ['definitions', 'The four definitions'], ['implications', 'Which implies which'], ['E1', 'E1 · does a run ever stop?'], ['bc', 'Borel–Cantelli'], ['E2', 'E2 · now or ever again'], ['E3', 'E3 · runs, mean, shape']],
      }),
      anchor('ways', fourWays(inputs.seed)), anchor('definitions', definitions()), anchor('implications', implications()),
      anchor('E1', e1Panel(inputs, page, redraw)), anchor('bc', borelCantelli()), anchor('E2', e2Panel(inputs, redraw)), anchor('E3', e3Panel(inputs)),
    ];
  },
});
