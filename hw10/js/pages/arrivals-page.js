/* arrivals-page.js — Exercise 1, second half: the time Sₙ of the n-th arrival. Many simulated paths
   (one value of Sₙ each), their histogram and empirical CDF against the Erlang law Gamma(n, λ), the
   moments n/λ and n/λ², and the proof by counting: {Sₙ ≤ t} = {N(t) ≥ n}, differentiated, telescopes. */

import { el, pageLink, explain } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { m } from '../../../assets/js/ui/math.js';
import { plot, histogram, curve } from '../../../assets/js/ui/plot.js';
import { table as dataTable, compareRow, COMPARE_HEAD } from '../../../assets/js/ui/lab.js';
import { moments, compare } from '../../../assets/js/core/stats.js';
import { nice } from '../../../assets/js/ui/format.js';

import { simulatePath, arrivalSamples, erlangPdf, erlangCdf, erlangCdfSum, poissonPmf, ecdfPoints, kolmogorov } from '../core/poisson.js';

import { readInputs, readPoisson, poissonSection, dock, rejected } from './inputs.js';
import { legend, symbols, evidenceHtml, abstract, anchor, figure, card, p, h3, disp, result, SIM, THEORY, INK, MUTED } from './widgets.js';
import { hw10Shell, PAGES, STICKY, MEMORY } from './shell.js';

const T = evidenceHtml('T'), MEAS = evidenceHtml('M');
const link = (href, text) => pageLink(PAGES, href, text);
const f2 = (v) => v.toFixed(2), f3 = (v) => v.toFixed(3);
const OWN = poissonSection('arrivals');
const SHOWN = 20;   // paths drawn in the first figure

/** The visible time range for Sₙ: up to the mean plus 4.5 standard deviations. */
const tMax = (n, lambda) => (n + 4.5 * Math.sqrt(n)) / lambda;

/* ---------- 1 · one path, one value ---------- */

function pathsCard(seed, lambda, n, paths) {
  const hi = tMax(n, lambda);
  const drawn = [], hits = [];
  for (let j = 0; j < SHOWN; j++) {
    // each path is drawn only until it reaches level n: its last step is its Sₙ
    const { arrivals } = simulatePath({ seed: seed + 1 + j, lambda, n });
    const pts = [[0, 0]];
    for (let i = 0; i < n; i++) pts.push([arrivals[i], i], [arrivals[i], i + 1]);
    drawn.push(pts);
    hits.push([arrivals[n - 1], n]);
  }
  const yTop = n + Math.max(1, Math.ceil(n / 5));
  return card('One path gives one value', [
    p(`${m`S_n`} is the time of the ${m`n`}-th arrival: the moment the count ${m`N(t)`} reaches ${m`n`}. Each simulated path reaches it once, so one path gives <strong>one</strong> value of ${m`S_n`}. To see its law the process is run ${nice(paths)} times, each time from the start, built from the definition as on the ${link('interarrival.html', 'Interarrival times')} page.`),
    disp(`S_n &= \\sum_{k=1}^{n} T_k \\\\ \\{S_n \\le t\\} &= \\{N(t) \\ge n\\}`),
    symbols([
      ['S_n', `the time of the ${m`n`}-th arrival (here ${m`n = ${n}`})`],
      ['T_k', `the ${m`k`}-th gap, ${m`\text{Exp}(\lambda)`} and independent (previous page)`],
      ['N(t)', `the number of arrivals in ${m`[0, t]`}, Poisson with mean ${m`\lambda t`}`],
    ]),
    el('p', { class: 'small', html: `How to read the plot: each grey staircase is one path of ${m`N(t)`}, drawn until it reaches the dashed level ${m`n`}; the dot where it stops is that path’s ${m`S_n`}. Point at a path to light it up.` }),
    figure(plot({
      x: { min: 0, max: hi, title: 'time t' }, y: { min: 0, max: yTop, title: 'N(t)' },
      layers: [
        { type: 'paths', paths: drawn, color: MUTED, label: 'path' },
        { type: 'hline', at: n, color: SIM, dash: true, text: `level n = ${n}`, anchor: 'start' },
        { type: 'points', points: hits.filter(([t]) => t <= hi), color: SIM, r: 3.5, label: `S${n}`, hover: false },
      ],
      width: 620, height: 270, label: `${SHOWN} simulated paths of N(t) with rate ${lambda}, each crossing the level ${n} at its own time`,
    }), `${SHOWN} of the ${nice(paths)} paths. The crossing times spread from ${f2(Math.min(...hits.map(([t]) => t)))} to ${f2(Math.max(...hits.map(([t]) => t)))}: ${m`S_${n}`} is random, and its law is what the next card measures.`),
    legend([['line', MUTED, 'one path of N(t)'], ['dot', SIM, `where it reaches n: its S${n === 1 ? '₁' : 'ₙ'}`]]),
  ]);
}

/* ---------- 2 · Sₙ against the Erlang law ---------- */

function lawCard(values, lambda, n) {
  const R = values.length, sorted = Float64Array.from(values).sort();
  const mo = moments(values), ks = kolmogorov(sorted, (t) => erlangCdf(n, lambda, t));
  const hi = tMax(n, lambda), crit = 1.36 / Math.sqrt(R);
  const mode = (n - 1) / lambda, peak = erlangPdf(n, lambda, mode);
  // one probability by counting, the form the proof uses: P(Sₙ ≤ n/λ)
  const t0 = n / lambda, below = sorted.findIndex((v) => v > t0), share = (below < 0 ? R : below) / R;
  const pTheory = erlangCdf(n, lambda, t0);
  const rows = [
    compareRow(`mean ${m`n/\lambda`}`, compare(mo.mean, n / lambda, mo.seMean)),
    compareRow(`variance ${m`n/\lambda^2`}`, compare(mo.variance, n / lambda ** 2, mo.seVar)),
    compareRow(`${m`P(S_n \le n/\lambda)`}`, compare(share, pTheory, Math.sqrt(pTheory * (1 - pTheory) / R))),
  ];
  return card('The n-th arrival against the Erlang law', [
    p(`The theorem below says ${m`S_n`} follows the <strong>Erlang law</strong>, a Gamma law with whole shape ${m`n`} and rate ${m`\lambda`}:`),
    disp(`f_n(t) &= \\lambda e^{-\\lambda t}\\, \\frac{(\\lambda t)^{n-1}}{(n-1)!}, \\qquad t \\ge 0 \\\\ F_n(t) &= 1 - \\sum_{k=0}^{n-1} e^{-\\lambda t}\\, \\frac{(\\lambda t)^k}{k!}`),
    symbols([
      ['f_n(t)', `the density of ${m`S_n`}; its peak is at ${m`(n-1)/\lambda`} (here ${f2(mode)})`],
      ['F_n(t)', `${m`P(S_n \le t)`}: one minus the chance of fewer than ${m`n`} arrivals by ${m`t`}`],
    ]),
    p(`Worked number (${m`n = ${n}`}, ${m`\lambda = ${lambda}`}): the ${m`n`}-th arrival comes by its average time ${m`n/\lambda = ${f2(t0)}`} with probability ${m`F_${n}(${f2(t0)}) = ${f3(pTheory)}`}${n === 1 ? '' : ', a little over one half, because the law leans right: a few very late paths pull the mean past the median'}.`),
    el('p', { class: 'small', html: 'How to read the two plots: teal is what the simulation measured, orange the Erlang law. Left, the histogram of the arrival times as a density; right, the share of paths whose n-th arrival came by each time.' }),
    el('div', { class: 'cols' }, [
      figure(histogram({ values, lo: 0, hi, bins: 40, yMax: peak * 1.15, curves: [{ f: (t) => erlangPdf(n, lambda, t), label: 'Erlang density' }], xTitle: `arrival time of the ${n === 1 ? 'first' : `${n}-th`} arrival`, label: `histogram of ${R} simulated values of S${n} with the Erlang density`, width: 420, height: 250 }),
        `Density of ${m`S_${n}`} over ${nice(R)} paths.`),
      figure(plot({
        x: { min: 0, max: hi, title: `time t` }, y: { min: 0, max: 1.08, title: `share of paths with S ≤ t` },
        layers: [
          { type: 'step', points: ecdfPoints(sorted), color: SIM, label: 'measured' },
          { type: 'line', points: curve((t) => erlangCdf(n, lambda, t), 0, hi), color: THEORY, dash: true, label: 'Erlang CDF' },
          { type: 'vline', at: ks.at, color: MUTED, dash: true },
        ],
        width: 420, height: 250, label: `the empirical CDF of S${n} on the Erlang CDF`,
      }), `CDF, the law dashed so the measured steps show under it; the grey line is where the two are furthest apart, ${m`D = ${f3(ks.D)}`}.`),
    ]),
    legend([['bar', SIM, `simulated S${n === 1 ? '₁' : 'ₙ'}`], ['line', THEORY, `Erlang law, shape n = ${n}, rate λ = ${lambda}`]]),
    dataTable(COMPARE_HEAD, rows, 'tight'),
    ks.D <= crit
      ? result(`${m`S_${n}`} follows the Erlang law: mean <strong>${f3(mo.mean)}</strong> against ${m`n/\lambda = ${f3(n / lambda)}`}, variance <strong>${f3(mo.variance)}</strong> against ${m`n/\lambda^2 = ${f3(n / lambda ** 2)}`}, and the CDFs never more than <strong>D = ${f3(ks.D)}</strong> apart (5 % threshold ${f3(crit)}) ${MEAS}.`)
      : result(`Here the CDFs are <strong>D = ${f3(ks.D)}</strong> apart, above the 5 % threshold ${f3(crit)}: a sample from the Erlang law does this 1 time in 20 by chance, so press New seed; only if it kept happening would the law be wrong. Mean ${f3(mo.mean)} against ${m`n/\lambda = ${f3(n / lambda)}`} ${MEAS}.`, true),
    explain([
      `Change ${m`n`} in the dock. At ${m`n = 1`} the histogram is the exponential of the previous page, highest at 0. From ${m`n = 2`} it starts at 0 (two arrivals cannot both come at once) and has a peak. As ${m`n`} grows it becomes a symmetric bell around ${m`n/\lambda`} of width ${m`\sqrt n/\lambda`}: a sum of ${m`n`} independent gaps, so the central limit theorem of hw04 takes over.`,
      `The mean grows like ${m`n`} but the spread only like ${m`\sqrt n`}: relative to its mean, the time of the 50th arrival is far more predictable (±${(100 / Math.sqrt(50)).toFixed(0)} %) than that of the first (±100 %).`,
    ]),
  ]);
}

/* ---------- 3 · the proof by counting ---------- */

function proofCard(lambda, n) {
  const t1 = 1;
  const terms = Array.from({ length: Math.min(n, 6) }, (_, k) => poissonPmf(k, lambda * t1));
  const F1 = erlangCdfSum(n, lambda, t1);
  return card('Proof: the n-th arrival is Erlang', [
    h3('Step 1: an arrival time is a count'),
    p(`The ${m`n`}-th arrival has happened by time ${m`t`} exactly when at least ${m`n`} arrivals fell in ${m`[0, t]`}. These are the same event, so they have the same probability, and the count is Poisson:`),
    disp(`F_n(t) &= P(S_n \\le t) = P(N(t) \\ge n) \\\\ &= 1 - \\sum_{k=0}^{n-1} p_k(t) \\\\ p_k(t) &= e^{-\\lambda t}\\, \\frac{(\\lambda t)^k}{k!}`),
    p(`Worked number (${m`\lambda = ${lambda}`}, ${m`t = 1`}, ${m`n = ${n}`}): the Poisson terms ${m`p_0, p_1, \ldots`} are ${terms.map((v) => f3(v)).join(', ')}${n > 6 ? ', …' : ''}; one minus the first ${n} of them gives ${m`F_${n}(1) = ${f3(F1)}`}.`),
    h3('Step 2: differentiate; the sum telescopes'),
    p(`By the product rule, each Poisson term changes at a rate that is the difference of two neighbours (with ${m`p_{-1} = 0`}):`),
    disp(`p_k'(t) &= \\lambda e^{-\\lambda t} \\frac{(\\lambda t)^{k-1}}{(k-1)!} - \\lambda e^{-\\lambda t} \\frac{(\\lambda t)^k}{k!} \\\\ &= \\lambda \\big(p_{k-1}(t) - p_k(t)\\big)`),
    p(`Adding them up, each ${m`p_k`} appears once with a plus and once with a minus, except the last:`),
    disp(`f_n(t) &= F_n'(t) = -\\lambda \\sum_{k=0}^{n-1} \\big(p_{k-1} - p_k\\big) \\\\ &= \\lambda\\, p_{n-1}(t) \\\\ &= \\lambda e^{-\\lambda t}\\, \\frac{(\\lambda t)^{n-1}}{(n-1)!}`),
    p(`That is the Erlang density ${T}. Check with ${m`n = 1`}: ${m`f_1(t) = \lambda e^{-\lambda t}`}, the exponential of the first gap, as it must be since ${m`S_1 = T_1`}. With ${m`n = 2`}: ${m`f_2(t) = \lambda^2 t\, e^{-\lambda t}`}, zero at ${m`t = 0`}.`),
    h3('Mean and variance'),
    p(`${m`S_n`} is a sum of ${m`n`} gaps. Means always add; variances add because the gaps are independent (previous page):`),
    disp(`E[S_n] &= n \\cdot \\frac{1}{\\lambda} = \\frac{n}{\\lambda} \\\\ \\operatorname{Var}(S_n) &= n \\cdot \\frac{1}{\\lambda^2} = \\frac{n}{\\lambda^2}`),
    p(`With ${m`\lambda = ${lambda}`} and ${m`n = ${n}`}: mean ${f3(n / lambda)}, standard deviation ${f3(Math.sqrt(n) / lambda)}.`),
    explain([
      `The same law also comes from adding the gaps: the density of ${m`T_1 + T_2`} is the convolution ${m`\int_0^t \lambda e^{-\lambda s} \lambda e^{-\lambda (t-s)} ds = \lambda^2 t e^{-\lambda t}`}, and induction on ${m`n`} gives ${m`f_n`}. The counting proof is shorter because the Poisson law already did the adding.`,
      `Step 1 is the bridge between the two ways of looking at the process: counts in fixed time (Poisson, discrete) and times to a fixed count (Erlang, continuous). Each is the other read sideways.`,
    ]),
  ]);
}

startPage({
  shell: hw10Shell('arrivals.html'),
  sticky: STICKY,
  memory: MEMORY,
  preserve: true,
  render: (api) => {
    const inputs = readInputs(api.state), page = readPoisson(api.state, 'arrivals');
    const error = inputs.error ?? page.error;
    dock({ ...inputs, error }, api.update, OWN, page);
    if (error) return [rejected(error)];
    const { lambda, n, paths } = page;
    const { values } = arrivalSamples({ seed: inputs.seed, lambda, n, paths });
    const mo = moments(values);
    return [
      abstract({
        question: 'When does the n-th arrival of a Poisson process come?',
        findings: [
          `<strong>One path, one value</strong>: ${m`S_n`} is where a path of ${m`N(t)`} reaches ${m`n`}; ${nice(paths)} simulated paths give its distribution.`,
          `<strong>Measured</strong>: for ${m`n = ${n}`}, ${m`\lambda = ${lambda}`}, mean ${f3(mo.mean)} and variance ${f3(mo.variance)}, against ${m`n/\lambda = ${f3(n / lambda)}`} and ${m`n/\lambda^2 = ${f3(n / lambda ** 2)}`}; histogram and CDF on the Erlang law.`,
          `<strong>Proved</strong>: ${m`P(S_n \le t) = P(N(t) \ge n)`}; differentiating the Poisson sum, it telescopes to ${m`\lambda e^{-\lambda t} (\lambda t)^{n-1}/(n-1)!`}.`,
          `<strong>Shape</strong>: from the exponential at ${m`n = 1`} to a bell around ${m`n/\lambda`} of width ${m`\sqrt n/\lambda`} as ${m`n`} grows.`,
        ],
        sections: [['paths', 'One path gives one value'], ['law', 'The n-th arrival against the Erlang law'], ['proof', 'Proof: the n-th arrival is Erlang']],
      }),
      anchor('paths', pathsCard(inputs.seed, lambda, n, paths)), anchor('law', lawCard(values, lambda, n)), anchor('proof', proofCard(lambda, n)),
    ];
  },
});
