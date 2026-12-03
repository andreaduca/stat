/* pathological.js — where Riemann and Lebesgue part ways, as three panels shown at the end of the integration page
   (moved here from the pathological page when hw06 was shortened, Dec 2026): Dirichlet with symbolic tags (and why
   every float is rational), Thomae in exact integer arithmetic, and sin x/x on [0, ∞). The card before them says
   when the two integrals can disagree at all (Lebesgue's criterion). The sums for large N come from the worker.
   [[Riemann vs Lebesgue]], note 02. */

import { el } from '../../../assets/js/ui/dom.js';
import { labPanel, section, table } from '../../../assets/js/ui/lab.js';
import { plot } from '../../../assets/js/ui/plot.js';
import { nice, sig, sup } from '../../../assets/js/ui/format.js';
import { m, M } from '../../../assets/js/ui/math.js';
import { dirichletSum, thomaePoints } from '../core/pathological.js';
import { toFraction } from '../core/fparith.js';
import { RIEMANN, LEBESGUE, REF, legend, evidenceHtml, getRun, pending, updatingFlag } from './widgets.js';

const html = (s) => el('span', { html: s });

/* ---------- when do the two integrals disagree? ---------- */

export function whenTheyDiffer() {
  const rows = [
    ['Dirichlet (P1)', html(m`1_{\mathbb{Q}}`), '✗ (upper sum 1, lower sum 0)', '0', 'rational tags give 1, irrational tags 0; float tags always 1'],
    ['Thomae (P2)', html(m`1/q \text{ at } p/q`), '✓ = 0', '0', 'sums → 0, erratically, by the divisors of N'],
    ['sin x / x on [0, ∞) (P4)', html(m`\sin x / x`), '✓ improper = π/2', '✗ (∫|f| = ∞)', '∫₀ᵀ settles at π/2; ∫₀ᵀ|f| grows like (2/π) ln T'],
    ['1/√x on (0, 1] (f5)', html(m`1/\sqrt x`), '✓ improper = 2', '2', 'both converge; Riemann slowly (like N⁻¹ᐟ², E2)'],
  ];
  return el('div', { class: 'card' }, [
    el('h2', { text: 'Where the two approaches behave differently' }),
    el('p', { html: `For a bounded function on a closed interval, Lebesgue’s criterion ${evidenceHtml('T')} decides it:` }),
    el('div', { html: M`f \text{ is Riemann integrable} \iff \lambda\{x : f \text{ is discontinuous at } x\} = 0` }),
    el('p', { class: 'small', html: 'and then the two integrals are equal. So they can disagree only when f jumps on a set of positive measure (Dirichlet: everywhere), or when the domain or f is unbounded and Riemann’s integral is only an improper limit (sin x/x on [0, ∞)). Every other function of the collection gives the same value both ways (E2).' }),
    table(['', 'f', 'Riemann', 'Lebesgue', 'what the numerics show'], rows, 'prose words'),
  ]);
}

/* ---------- P1 · Dirichlet ---------- */

function fractionRow(label, x) {
  const { num, exp2 } = toFraction(x);
  return [label, String(x), exp2 ? `${num} / 2${sup(exp2)}` : String(num)];
}

export function p1() {
  const Ns = [10, 100, 1000, 10000];
  const sums = Ns.map((N) => [nice(N), String(dirichletSum(N, 'float')), String(dirichletSum(N, 'rational')), String(dirichletSum(N, 'irrational'))]);
  const fracs = [
    fractionRow('0.1', 0.1), fractionRow('1/3', 1 / 3), fractionRow('√2', Math.SQRT2), fractionRow('π', Math.PI),
  ];
  return labPanel({
    hw: 'hw06', id: 'P1', title: 'P1 · Dirichlet: the computer cannot see irrationals', name: 'P1-dirichlet',
    question: `${m`1_{\mathbb{Q}}(x)`} is 1 on rationals and 0 on irrationals. What do its Riemann sums give, and what does a computer give?`,
    steps: [
      `sum ${m`1_{\mathbb{Q}}(\xi_i)/N`} with rational tags ${m`\xi_i = i/N`}, then with irrational tags ${m`\xi_i = (i - 1 + \sqrt{2})/N`}, kept symbolic;`,
      'then with ordinary floating-point tags i/N;',
      'and write some doubles as exact fractions.',
    ],
    view: () => ({
      answer: { text: `Rational tags give <strong>1</strong>, irrational tags <strong>0</strong>, at every N: the limit depends on the tags, so there is no Riemann integral. Floating-point tags always give <strong>1</strong>, because every double is a fraction.` },
      body: [
        el('div', { class: 'cols' }, [
          el('div', {}, [...section(1, 'Riemann sums', 'Symbolic tags carry their own rationality; float tags are numbers.'),
            table(['N', 'float tags', 'rational tags', 'irrational tags'], sums)]),
          el('div', {}, [...section(2, 'What a double really is', `${m`m \cdot 2^{e}`}: an integer over a power of two.`),
            table(['', 'typed', 'exact value stored'], fracs)]),
        ]),
        ...section(3, 'The Lebesgue integral is 0', `${evidenceHtml('T')} The range is ${m`\{0, 1\}`}, so ${m`\int 1_{\mathbb{Q}} = 1 \cdot \lambda(\mathbb{Q} \cap [0,1]) + 0 \cdot \lambda(\text{irrationals})`}. The rationals are countable, ${m`q_1, q_2, \ldots`}: cover ${m`q_k`} by an interval of length ${m`\varepsilon/2^{k}`}, and the whole of them has measure at most ${m`\varepsilon`}, for every ${m`\varepsilon > 0`}. So the integral is ${m`0`}.`),
      ],
      rows: Ns.map((N, i) => ({ N, float: sums[i][1], rational: sums[i][2], irrational: sums[i][3] })),
    }),
    why: 'no measurement of finite precision can tell a rational from an irrational. Floats, like physical measurements, see functions only up to sets of measure zero, which is exactly Lebesgue’s point of view.',
    notes: ['The irrational tag (i − 1 + √2)/N is inside the cell [i/N, (i+1)/N] because 1 < √2 < 2. It is never turned into a double: the code only asks “is the √2 coefficient zero?”.'],
  });
}

/* ---------- P2 · Thomae ---------- */

const THOMAE_NS = [10, 20, 50, 97, 100, 128, 200, 500, 1000, 1009, 1024, 2000, 4096, 5000, 8192, 9973, 10000];
const THOMAE_TABLE = [10, 97, 100, 128, 1000, 1009, 1024];

export function p2(redraw) {
  const spec = { kind: 'thomae', args: { Ns: THOMAE_NS } };
  const got = getRun(spec, redraw, 'P2');
  const graph = plot({
    x: { min: 0, max: 1, title: 'x' }, y: { min: 0, max: 1.05, title: 'f(x)' }, width: 420, height: 280,
    layers: [{ type: 'points', points: thomaePoints(30), color: RIEMANN, r: 2.4, label: 'f(p/q) = 1/q' }],
    label: 'Thomae function: a dot of height one over q above every fraction p over q with q up to 30',
  });
  return labPanel({
    hw: 'hw06', id: 'P2', title: 'P2 · Thomae: integrable despite a dense set of jumps', name: 'P2-thomae',
    question: `${m`f(p/q) = 1/q`} in lowest terms, 0 at irrationals: discontinuous at every rational. Do its Riemann sums still converge?`,
    steps: [
      `left-tag sum with ${m`i/N`}: in lowest terms ${m`i/N = (i/g)/(N/g)`}, ${m`g = \operatorname{gcd}(i, N)`}, so ${m`S_N = \frac{1}{N^2}\sum_{i=1}^{N} \operatorname{gcd}(i, N)`}: integers only;`,
      `upper Darboux sum: each cell's sup is ${m`1/q`} for the smallest ${m`q`} with a fraction ${m`p/q`} in the cell;`,
      'both for N up to 10⁴, primes and powers of two included.',
    ],
    flag: updatingFlag(got), waiting: got.result ? null : pending(got, spec, redraw),
    view: () => {
      const res = got.result, at = (N) => res.find((r) => r.N === N);
      const ser = (k) => res.map((r) => [r.N, r[k]]);
      const sums = plot({
        x: { log: true, min: 10, max: 1e4, title: 'N' }, y: { log: true, title: 'sum' }, width: 420, height: 280,
        layers: [
          { type: 'line', points: ser('upper'), color: RIEMANN, label: 'upper Darboux', end: 'upper' },
          { type: 'points', points: ser('left'), color: LEBESGUE, r: 3, label: 'left tags' },
          { type: 'points', points: ser('mid'), color: LEBESGUE, r: 3, hollow: true, label: 'mid tags' },
        ],
        label: 'Thomae sums against N: upper Darboux sums and left and mid tag sums, all falling towards zero',
      });
      const rows = THOMAE_TABLE.map((N) => { const r = at(N); return [`${nice(N)}${[97, 1009].includes(N) ? ' (prime)' : [128, 1024].includes(N) ? ' (2ᵏ)' : ''}`, r.left.toFixed(5), r.mid.toFixed(5), r.upper.toFixed(5)]; });
      return {
        answer: { text: `Every sum goes to <strong>0</strong> (upper Darboux ${at(10000).upper.toFixed(4)} at N = 10⁴): Thomae is Riemann integrable with integral 0, like its Lebesgue integral. The left sums jump with the divisors of N: ${at(1000).left.toFixed(4)} at N = 1000, ${at(1009).left.toFixed(4)} at the prime 1009.` },
        body: [
          ...section(1, 'The function, and its sums', 'Left: the dots above fractions with q ≤ 30. Right: the sums against N; the scattered dots are the tag sums, steered by the arithmetic of N.'),
          el('div', { class: 'cols' }, [graph, sums]),
          legend([['dot', RIEMANN, 'f(p/q) = 1/q'], ['line', RIEMANN, 'upper Darboux sum'], ['dot', LEBESGUE, 'left-tag sum (hollow: mid tags)']]),
          ...section(2, 'Exact values', 'Integer arithmetic, so these digits are exact.'),
          table(['N', 'left tags', 'mid tags', 'upper Darboux'], rows),
        ],
        rows: res,
        summary: { rows: res },
      };
    },
    why: `"discontinuous at a dense set" does not stop Riemann: the jumps that matter are few (only finitely many fractions have ${m`1/q > \varepsilon`}), and the discontinuities, the rationals, are a null set. Lebesgue's criterion again.`,
    notes: [`${m`\sum_{i \le N} \operatorname{gcd}(i, N)`} is Pillai's arithmetical function: number theory inside a Riemann sum. For a prime it is ${m`2N - 1`}, the minimum, so the sum is smallest at primes.`],
  });
}

/* ---------- P4 · sin x / x on [0, ∞) ---------- */

export function p4(redraw) {
  const Ts = Array.from({ length: 81 }, (_, i) => 10 ** (0.5 + i * 0.045));   // 3 … 10⁴
  const spec = { kind: 'p4', args: { Ts } };
  const got = getRun(spec, redraw, 'P4');
  return labPanel({
    hw: 'hw06', id: 'P4', title: 'P4 · sin x / x on [0, ∞): Riemann wins, Lebesgue loses', name: 'P4-sinc',
    question: `Does ${m`\int_0^\infty \frac{\sin x}{x}\,dx`} exist?`,
    steps: [
      `compute ${m`I(T) = \int_0^T \frac{\sin x}{x}\,dx`} and ${m`A(T) = \int_0^T \frac{|\sin x|}{x}\,dx`} for ${m`T`} up to ${m`10^4`} (Simpson on each period);`,
      `compare ${m`I(T)`} with ${m`\pi/2`} and ${m`A(T)`} with ${m`\tfrac{2}{\pi} \ln T`}.`,
    ],
    flag: updatingFlag(got), waiting: got.result ? null : pending(got, spec, redraw),
    view: () => {
      const res = got.result, last = res.at(-1), c = last[2] - (2 / Math.PI) * Math.log(last[0]);
      const left = plot({
        x: { log: true, min: 3, max: 1e4, title: 'T' }, y: { min: 1.3, max: 1.9, title: 'I(T)' }, width: 420, height: 260,
        layers: [{ type: 'hline', at: Math.PI / 2, color: REF, dash: false, text: 'π/2', anchor: 'start' }, { type: 'line', points: res.map((r) => [r[0], r[1]]), color: RIEMANN, label: 'I(T)' }],
        label: 'the integral of sin x over x from 0 to T, settling at pi over 2',
      });
      const right = plot({
        x: { log: true, min: 3, max: 1e4, title: 'T' }, y: { min: 0, title: 'A(T)' }, width: 420, height: 260,
        layers: [
          { type: 'line', points: res.map((r) => [r[0], (2 / Math.PI) * Math.log(r[0]) + c]), color: REF, dash: '4 3', label: '(2/π) ln T + c' },
          { type: 'line', points: res.map((r) => [r[0], r[2]]), color: LEBESGUE, label: 'A(T)' },
        ],
        label: 'the integral of the absolute value of sin x over x from 0 to T, growing like a straight line on a log axis',
      });
      return {
        answer: { text: `<strong>I(T) → π/2</strong> (${sig(last[1], 7)} at T = 10⁴): the improper Riemann integral exists. <strong>A(T) grows without bound</strong> (${sig(last[2], 4)} and rising like (2/π) ln T): the Lebesgue integral does not exist.`, ok: false },
        body: [
          ...section(1, 'The two partial integrals', `Left: settles. Right: a straight line on a log axis, i.e. logarithmic growth (dashed: ${m`\tfrac{2}{\pi}\ln T + c`}, ${m`c`} fitted at ${m`T = 10^4`}).`),
          el('div', { class: 'cols' }, [left, right]),
        ],
        rows: res.map(([T, I, A]) => ({ T, I, A })),
        summary: { T: last[0], I: last[1], A: last[2] },
      };
    },
    why: 'Lebesgue integrability is absolute: ∫|f| < ∞. A conditionally convergent integral is like a conditionally convergent series: its value depends on the order of summation, and Lebesgue’s definition does not fix an order.',
    notes: ['Each period [kπ, (k+1)π] contributes about 2/(kπ) to A(T); the sum of 2/(kπ) is a harmonic series, (2/π) ln T plus a constant. To I(T) the same pieces contribute with alternating signs, and an alternating series with shrinking terms converges.'],
  });
}

