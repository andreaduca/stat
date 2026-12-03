/* generators-page.js — dataset D1: randomness as independence of consecutive outputs.
   The method step by step (input → categories → pairs → table → χ² → verdict) with a
   worked example on real outputs; the four generators; the test on each (E5); why the
   linear congruential generator's low bits fail and why its high bits are still unsafe
   (with the Coldcard case of HW2). [[Randomness testing by independence]], note 02 D1. */

import { el, field, pageLink } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { labPanel, table as dataTable } from '../../../assets/js/ui/lab.js';

import { m, M } from '../../../assets/js/ui/math.js';
import { nice } from '../../../assets/js/ui/format.js';
import { show, onCommit, numberOr } from '../../../assets/js/ui/dock.js';
import { SeededRng } from '../../../assets/js/core/rng.js';
import { chiSquare, effectSizes } from '../core/tests.js';
import { lcg } from '../core/generators.js';
import { generatorTables, stream, ID } from '../core/experiments.js';
import { pText } from '../core/interpret.js';
import { readInputs, readAlpha, dock, rejected } from './inputs.js';
import { residualGrid, legend, evidenceHtml, abstract, anchor, symbols } from './widgets.js';
import { hw07Shell, PAGES, STICKY, MEMORY } from './shell.js';

const HW = 'hw07', K = 16, DF = (K - 1) ** 2;
const thin = (n) => nice(n);
const link = (href, text) => pageLink(PAGES, href, text);
const T = evidenceHtml('T'), S = evidenceHtml('S');
const hex = (w) => w.toString(16).toUpperCase().padStart(8, '0');

/** The key under a formula (as on the procedure page). */

/* ---------- this page's row in the dock ---------- */

function readPage(state) {
  const N = Math.round(numberOr(state.N, 10000)), eps = numberOr(state.eps, 0.05);
  const { alpha, error: aErr } = readAlpha(state, 0.01);
  let error = aErr;
  if (!error && !(N >= 100 && N <= 1e6)) error = `the number of pairs must be between 100 and 1 000 000 (got ${N}).`;
  if (!error && !(eps > 0 && eps <= 0.5)) error = `ε must be in (0, 0.5] (got ${eps}).`;
  return { N, eps, alpha, error };
}

const OWN = {
  id: 'generators', label: 'this page',
  build(apply, later) {
    const num = (label, key, step) => { const i = el('input', { type: 'number', class: 'num', step, 'aria-label': label }); onCommit(i, () => apply({ [key]: i.value }), later); return i; };
    const N = num('number of pairs', 'N', 1000), eps = num('stickiness epsilon', 'eps', 0.01), alpha = num('significance level alpha', 'alpha', 0.001);
    return {
      nodes: [el('div', { class: 'row' }, [field('pairs N', N), field('sticky ε', eps), field('α', alpha)])],
      refresh(v) { show(N, v.N); show(eps, v.eps); show(alpha, v.alpha); },
    };
  },
  summary: (v) => `N = ${thin(v.N)} pairs · ε = ${v.eps} · α = ${v.alpha}`,
  notes: [
    '<strong>pairs N</strong>: how many (current, next) pairs each generator is tested on (100 – 1 000 000).',
    '<strong>sticky ε</strong>: the defect of the sticky generator: with probability ε it repeats its previous output.',
    '<strong>α</strong>: the false-alarm rate (default 0.01: generator batteries run many tests, so each one is strict).',
  ],
};

/* ---------- the method ---------- */

function method(inputs) {
  // the first 8 raw outputs of the xoshiro stream used in E5, so the example is the real thing
  const rng = new SeededRng(stream(inputs.seed, ID.fourTables, 0).u32());
  const words = Array.from({ length: 8 }, () => rng.u32());
  const rows = [0, 1, 2, 3].map((k) => {
    const a = words[2 * k], b = words[2 * k + 1], sa = a >>> 28, sb = b >>> 28;
    const w = (x) => el('span', { class: 'mono' }, [el('strong', { class: 'hexkeep', text: hex(x)[0] }), hex(x).slice(1)]);
    return [`pair ${k + 1}`, el('span', {}, [w(a), ' , ', w(b)]), `${sa} , ${sb}`, `+1 in row ${sa}, column ${sb}`];
  });
  return el('div', { class: 'card' }, [
    el('h2', { text: 'The method: is each output independent of the one before?' }),
    el('p', { html: 'A random generator promises that its next output cannot be guessed from the current one. On data that becomes a question this homework can answer with a contingency table: <strong>does the next value depend on the current one?</strong> The method works for any sequence — a generator, dice rolls, the bytes of a key file.' }),
    el('div', { class: 'eq', html: M`\text{random} \iff P(\text{next} = j \mid \text{current} = i) = \tfrac{1}{16} \quad \text{for every } i, j` }),
    el('ol', { class: 'steps method' }, [
      '<strong>Input</strong>: a stream of outputs of the generator, here 32-bit numbers.',
      '<strong>Make categories</strong>: keep the first 4 bits of each number, a value 0 … 15 (the first hexadecimal digit). Any fixed rule works; it must be chosen before looking at the result.',
      '<strong>Make pairs</strong>: (output 1, output 2), (output 3, output 4), …: each pair is (current, next), and each output is used once.',
      '<strong>Count</strong> the pairs in a 16 × 16 table: row = current value, column = next value. N pairs, so about N/256 per square if the generator is good.',
      `<strong>Test</strong>: the χ² test of the ${link('procedure.html', 'procedure')} page, with ${m`\text{df} = (16 - 1)^2 = 225`}.`,
      '<strong>Read the result</strong>: p ≤ α → some pairs come up too often: the next output depends on the current one, the generator <strong>fails</strong>. p > α → no dependence visible with N pairs: it <strong>passes this test</strong> — which is not a proof that it is random (E5b, and the cards below).',
    ].map((h) => el('li', { html: h }))),
    el('h3', { class: 'panel-title', text: 'Steps 1–4 on the first outputs of a real generator (xoshiro, used in E5)' }),
    dataTable(['', 'two outputs (hexadecimal)', 'first 4 bits', 'counted as'], rows, 'words'),
    el('p', { class: 'small muted', text: 'The kept digit is in bold: the first hexadecimal digit is exactly the first 4 bits. E5 does this for 10 000 pairs (2 × 10 000 outputs) per generator.' }),
  ]);
}

/* ---------- the four generators ---------- */

const NAMES = {
  good: ['xoshiro128**', 'a modern generator'],
  lcgLow: ['LCG, low 4 bits', 'the LCG, last 4 bits of each number'],
  lcgHigh: ['LCG, high 4 bits', 'the same LCG, first 4 bits'],
  sticky: ['sticky', 'repeats its last output with probability ε'],
};

function generators(page) {
  return el('div', { class: 'card' }, [
    el('h2', { text: 'The four generators under test' }),
    dataTable(['generator', 'how it makes the next number', 'why it is here'], [
      ['xoshiro128**', 'a modern non-cryptographic generator (xor, shift, rotate on a 128-bit state)', 'the good reference: it should pass'],
      ['linear congruential generator (LCG), low 4 bits', el('span', { html: `${m`x_{n+1} = (a\,x_n + c) \ \text{mod}\ 2^{32}`} with ${m`a = 1664525`}, ${m`c = 1013904223`}; we keep the <em>last</em> 4 bits` }), 'the textbook generator of old libraries; it should fail'],
      ['the same LCG, high 4 bits', 'the same numbers; we keep the <em>first</em> 4 bits', 'passes the test, yet is predictable'],
      [`sticky (ε = ${page.eps})`, 'like xoshiro, but with probability ε it repeats its last output', 'a small, controllable defect: is it caught?'],
    ].map((r) => r.map((c) => (typeof c === 'string' ? el('span', { html: c }) : c))), 'words prose wrap'),
    symbols([
      ['x_n', 'the n-th number of the LCG, a 32-bit integer'],
      ['\\text{mod}\\ 2^{32}', 'keep the remainder after dividing by 2³²: the last 32 bits (what a 32-bit processor does anyway)'],
      ['a,\\ c', 'two fixed constants (these are the “Numerical Recipes” ones)'],
    ]),
  ]);
}

/* ---------- E5 · four generators ---------- */

function e5(page, inputs) {
  const runs = generatorTables({ seed: inputs.seed, N: page.N, eps: page.eps }).map(({ kind, table }) => {
    const x = chiSquare(table);
    return { kind, table, x, V: effectSizes(x).cramerV, pass: x.p > page.alpha };
  });
  const by = Object.fromEntries(runs.map((r) => [r.kind, r]));
  const blocks = runs.map(({ kind, table, x, V, pass }) => el('div', {}, [
    el('h3', { class: 'panel-title', text: NAMES[kind][0] + (kind === 'sticky' ? ` (ε = ${page.eps})` : '') }),
    el('p', { class: 'small muted', text: NAMES[kind][1] }),
    residualGrid({ table, label: `residuals of the pair table of ${NAMES[kind][0]}` }),
    el('ul', { class: 'facts' }, [
      ['χ²', `${x.chi2 >= 1e4 ? thin(Math.round(x.chi2)) : x.chi2.toFixed(1)} (df ${x.df})`], ['p', pText(x)], ['V', V.toFixed(3)],
    ].map(([k, v]) => el('li', {}, [el('span', { class: 'k', text: k }), el('span', { text: v })]))),
    el('p', { class: pass ? 'ok' : 'err', text: pass ? '✓ passes' : '✗ fails' }),
  ]));
  const low = by.lcgLow, used = low.table.O.reduce((s, o) => s + (o > 0 ? 1 : 0), 0);
  const per = page.N / 256;
  return labPanel({
    hw: HW, id: 'E5', title: 'E5 · Four generators, one test', name: `E5-N${page.N}-seed${inputs.seed}`,
    question: `Does each generator’s next output depend on the current one? ${thin(page.N)} pairs each.`,
    steps: [
      `each grid is the 16 × 16 table of step 4: row = current value (top to bottom 0 … 15), column = next value (left to right); every square is one (current, next) combination;`,
      `a good generator puts about ${per >= 10 ? Math.round(per) : per.toFixed(1)} pairs in every square; <strong>orange</strong> = more pairs than that, <strong>blue</strong> = fewer, pale = about right (hover a square for its count);`,
      `a scattered, pale pattern is chance; a <em>structure</em> (a line, a few bright squares) is dependence. Under each grid: χ², p, V and the verdict at α = ${page.alpha}.`,
    ],
    view: () => ({
      answer: { text: `${runs.filter((r) => !r.pass).length} of 4 fail. The LCG’s low bits use only <strong>${used} of 256</strong> squares (χ² = ${thin(Math.round(low.x.chi2))}, V = 1: the next output is fixed by the current one); the sticky generator shows a diagonal, its repeats (p = ${pText(by.sticky.x)}). xoshiro and the LCG’s high bits pass (p = ${pText(by.good.x)} and ${pText(by.lcgHigh.x)}).` },
      body: [el('div', { class: 'gen-grid' }, blocks), legend([['bar', 'var(--m2)', 'more pairs than expected'], ['bar', 'var(--m1)', 'fewer pairs than expected']]),
        el('p', { class: 'small muted', text: 'Colour saturates at a residual of ±4. For the LCG’s low bits, the rows and columns that never occur are left out of the test (8 × 8 table, df 49).' })],
      rows: runs.map(({ kind, x, V, pass }) => ({ generator: kind, chi2: x.chi2, df: x.df, p: x.p, log10p: x.log10p, V, pass })),
      summary: { N: page.N, eps: page.eps, alpha: page.alpha, seed: inputs.seed },
    }),
    why: 'independence of consecutive outputs is what a random generator promises; the test finds the generators that break that promise in a visible way.',
  });
}

/* ---------- the LCG ---------- */

function lcgCard(inputs) {
  const a = 1664525 & 15, c = 1013904223 & 15;
  return el('div', { class: 'card' }, [
    el('h2', { text: 'The linear congruential generator: why the last bits fail, and why the first bits are not safe either' }),
    el('div', { class: 'cols' }, [
      el('div', {}, [
        el('h3', { class: 'panel-title', text: 'Why the last 4 bits fail' }),
        el('p', { html: `${T} The last 4 bits of ${m`a x + c`} depend only on the last 4 bits of ${m`a`}, ${m`x`} and ${m`c`} (as the last digit of a product depends only on the last digits). So they follow their own tiny generator, with only 16 states:` }),
        el('div', { class: 'eq', html: M`y_{n+1} = (${a}\, y_n + ${c}) \ \text{mod}\ 16` }),
        el('p', { class: 'small', text: 'Each value fixes the next, and after 16 outputs everything repeats: in the pair table only 8 different pairs ever occur — the 8 orange squares of E5.' }),
      ]),
      el('div', {}, [
        el('h3', { class: 'panel-title', text: 'Why the first 4 bits pass, and are still predictable' }),
        el('p', { html: `They collect carries from all the lower bits, so their pairs look independent and pass the test. Yet the whole generator is one 32-bit number ${m`x_n`}, and each output shows 4 of its bits: <strong>8 outputs carry the 32 bits of the state</strong> ${T}. Trying the ${m`2^{28}`} possible hidden bits behind the first output (about 270 million, a short job for a computer) and keeping the one that reproduces the next outputs reveals ${m`x_n`} — and every future output.` }),
        el('p', { class: 'small', text: 'A test asks “does it look random?”; cryptography asks “can anyone predict it?”.' }),
      ]),
    ]),
    el('p', { class: 'small', html: `${S} A real case: for five years Coldcard hardware wallets made their seeds with a small deterministic generator whose output passed such tests, and whose seeds could be enumerated (<a href="../hw02/incidents.html">HW2, incidents</a>).` }),
  ]);
}

startPage({
  shell: hw07Shell('generators.html'),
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
        question: 'A random generator promises that each output is independent of the one before. Can a χ² test on consecutive pairs tell good generators from bad ones — and what can it not tell?',
        findings: [
          '<strong>A method for any sequence</strong>: cut each output to a category, pair each output with the next, count the pairs in a table, run the χ² test; p ≤ α means the next output depends on the current one.',
          '<strong>Two generators fail at once.</strong> The last 4 bits of a textbook linear congruential generator (LCG) fill only 8 of 256 squares (χ² = 70 000, V = 1); a generator that repeats itself 5 % of the time shows a diagonal (p ≈ 10⁻³⁸ with 10 000 pairs).',
          '<strong>Passing is not safety.</strong> The LCG’s first 4 bits pass, yet 8 outputs reveal its whole 32-bit state; the Coldcard wallets (2021–2026) passed the tests and were still guessable.',
        ],
        sections: [['method', 'The method'], ['four', 'The four generators'], ['E5', 'E5 · the test'], ['lcg', 'Why the LCG fails, and why passing is not safety']],
      }),
      anchor('method', method(inputs)), anchor('four', generators(page)), anchor('E5', e5(page, inputs)),
      anchor('lcg', lcgCard(inputs)),
    ];
  },
});
