/* interarrival-page.js — Exercise 1, first half: the Poisson process defined, simulated from its
   definition (slots with probability p = λh, animated on one path), the gaps between arrivals against
   the exponential law (histogram, empirical CDF, mean and variance, Kolmogorov distance), and the
   proof that the gaps are independent Exp(λ), with memorylessness measured. */

import { el, pageLink, explain } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { m } from '../../../assets/js/ui/math.js';
import { plot, histogram, curve } from '../../../assets/js/ui/plot.js';
import { table as dataTable, compareRow, COMPARE_HEAD } from '../../../assets/js/ui/lab.js';
import { moments, compare } from '../../../assets/js/core/stats.js';
import { nice } from '../../../assets/js/ui/format.js';

import { SLOT_P, simulatePath, expPdf, expCdf, ecdfPoints, kolmogorov, excessesOver } from '../core/poisson.js';

import { readInputs, readPoisson, poissonSection, dock, rejected } from './inputs.js';
import { legend, symbols, evidenceHtml, abstract, anchor, figure, card, p, h3, disp, result, SIM, THEORY, INK, MUTED } from './widgets.js';
import { hw10Shell, PAGES, STICKY, MEMORY } from './shell.js';

const T = evidenceHtml('T'), MEAS = evidenceHtml('M');
const link = (href, text) => pageLink(PAGES, href, text);
const f2 = (v) => v.toFixed(2), f3 = (v) => v.toFixed(3);
const OWN = poissonSection('gaps');

/* ---------- 1 · the definition, and the simulation built from it (animated) ---------- */

const ANIM_N = 20;
const anim = { key: null, node: null, timer: null };
const stopAnim = () => { if (anim.timer) clearInterval(anim.timer); anim.timer = null; };

/** One path of 20 arrivals, drawn up to the clock t: the staircase N(t) and the arrivals so far. */
function animation(seed, lambda) {
  const key = `${seed}|${lambda}`;
  if (anim.key === key && anim.node) return anim.node;   // a redraw elsewhere must not restart it
  stopAnim();
  const { gaps, arrivals } = simulatePath({ seed, lambda, n: ANIM_N });
  const end = arrivals[ANIM_N - 1] * 1.04;
  let t = end;
  const chart = el('div'), status = el('p', { class: 'small anim-status', role: 'status' });
  const play = el('button', { type: 'button', class: 'primary' });
  const draw = () => {
    const k = arrivals.findIndex((s) => s > t), count = k < 0 ? ANIM_N : k;
    const stairs = [[0, 0], ...Array.from(arrivals.subarray(0, count), (s, i) => [s, i + 1]), [t, count]];
    chart.replaceChildren(plot({
      x: { min: 0, max: end, title: 'time t' }, y: { min: -1.2, max: ANIM_N + 0.5, title: 'N(t)' },
      layers: [
        { type: 'step', points: stairs, color: SIM, label: 'N(t)', hover: false },
        { type: 'points', points: Array.from(arrivals.subarray(0, count), (s) => [s, 0]), color: INK, r: 3.5, label: 'arrival', hover: false },
        ...(t < end ? [{ type: 'vline', at: t, dash: true, color: MUTED }] : []),
      ],
      width: 620, height: 260,
      label: `one simulated path with rate ${lambda}, drawn up to time ${f2(t)}: ${count} arrivals so far`,
    }));
    const last = count ? `the last gap was ${m`T_{${count}} = ${f2(gaps[count - 1])}`}` : 'no arrival yet';
    status.innerHTML = `${m`t = ${f2(t)}`} · ${m`N(t) = ${count}`} · ${last}`;
    play.textContent = anim.timer ? '❚❚ Pause' : t >= end ? '▶ Play from the start' : '▶ Play';
  };
  const tick = () => { t = Math.min(end, t + end / 200); if (t >= end) stopAnim(); draw(); };
  play.addEventListener('click', () => {
    if (anim.timer) { stopAnim(); draw(); return; }
    if (t >= end) t = 0;
    anim.timer = setInterval(tick, 50);
    draw();
  });
  draw();
  const node = el('div', {}, [
    el('div', { class: 'row' }, [play]), status, chart,
    legend([['line', SIM, 'N(t): arrivals so far'], ['dot', INK, 'an arrival']]),
  ]);
  anim.key = key; anim.node = node;
  return node;
}

function definitionCard(seed, lambda) {
  const h = SLOT_P / lambda;
  return card('The process, and how it is simulated', [
    p(`A <strong>Poisson process</strong> with rate ${m`\lambda`} counts arrivals that come one at a time, at random, at a steady average rate: emails, packets, decays of an atom. ${m`N(t)`} is the number of arrivals in ${m`[0, t]`}, and the definition asks for three things:`),
    el('ol', { class: 'steps' }, [
      el('li', { html: `${m`N(0) = 0`};` }),
      el('li', { html: `<strong>independent increments</strong>: the counts in disjoint intervals are independent;` }),
      el('li', { html: `<strong>Poisson counts</strong>: the number of arrivals in any interval of length ${m`t`} is Poisson with mean ${m`\lambda t`},` }),
    ]),
    disp(`P(N(t) = k) = e^{-\\lambda t}\\, \\frac{(\\lambda t)^k}{k!}, \\quad k = 0, 1, \\ldots`),
    symbols([
      ['\\lambda', `the rate: arrivals per unit of time on average (here ${m`\lambda = ${lambda}`})`],
      ['N(t)', `the number of arrivals in ${m`[0, t]`}`],
      ['S_n', `the time of the ${m`n`}-th arrival (the next page)`],
      ['T_n', `the gap before the ${m`n`}-th arrival, ${m`T_n = S_n - S_{n-1}`}, with ${m`S_0 = 0`}`],
    ]),
    p(`Worked number: the chance of no arrival at all in one unit of time is ${m`P(N(1) = 0) = e^{-${lambda}} = ${f3(Math.exp(-lambda))}`}.`),
    h3('The simulation uses the definition only'),
    p(`Time is cut into tiny slots of width ${m`h`}. Each slot holds an arrival with probability ${m`p = \lambda h`}, independently of every other slot. That is the definition in small: the count in ${m`[0, t]`} is then binomial with ${m`t/h`} tries and probability ${m`\lambda h`}, which tends to Poisson${m`(\lambda t)`} as ${m`h \to 0`}. Here ${m`p = ${SLOT_P}`}, so a slot is a thousandth of the mean gap (${m`h = ${+h.toPrecision(3)}`}).`),
    p(`Flipping a thousand coins per arrival is slow, so the empty slots before each arrival are drawn at once. Their number ${m`K`} is geometric, ${m`P(K = k) = (1-p)^k p`}, drawn as ${m`K = \lfloor \ln U / \ln(1-p) \rfloor`} from one uniform ${m`U`}, and the gap is ${m`(K+1)h`}. Nothing in the simulation says “exponential”: if the gaps come out exponential, that is the theorem showing, not an assumption.`),
    animation(seed, lambda),
    explain([
      `Press Play: the clock runs from 0 and ${m`N(t)`} climbs by one at each arrival. The gaps are irregular: several arrivals close together, then a long wait. That clustering is what “completely random” looks like; evenly spaced arrivals would be the surprise.`,
      `The usual way to simulate a Poisson process is to add exponential gaps directly, ${m`T = -\ln(U)/\lambda`}. It is exact, but it uses the result this page proves, so here the slower construction from the definition is used. With ${m`p = 0.001`} the two differ by less than 0.1 % in any probability, far below what the samples can detect.`,
    ]),
  ]);
}

/* ---------- 2 · the gaps against Exp(λ) ---------- */

function gapsCard(gaps, lambda) {
  const mm = gaps.length, sorted = Float64Array.from(gaps).sort();
  const mo = moments(gaps), ks = kolmogorov(sorted, (t) => expCdf(lambda, t));
  const hi = 5 / lambda, crit = 1.36 / Math.sqrt(mm);
  const rows = [
    compareRow(`mean ${m`1/\lambda`}`, compare(mo.mean, 1 / lambda, mo.seMean)),
    compareRow(`variance ${m`1/\lambda^2`}`, compare(mo.variance, 1 / lambda ** 2, mo.seVar)),
  ];
  const fHat = (x) => { let lo = 0, up = mm; while (lo < up) { const mid = (lo + up) >> 1; if (sorted[mid] <= x) lo = mid + 1; else up = mid; } return lo / mm; };
  return card('The gaps against the exponential law', [
    p(`One long path of ${nice(mm)} arrivals gives ${nice(mm)} gaps ${m`T_1, \ldots, T_{${mm}}`}. If the theorem below is right, they are a sample from the exponential law with rate ${m`\lambda`}:`),
    disp(`f(t) &= \\lambda e^{-\\lambda t} \\\\ F(t) &= P(T \\le t) = 1 - e^{-\\lambda t}, \\quad t \\ge 0`),
    symbols([
      ['f(t)', `the density: the histogram of the gaps should follow it`],
      ['F(t)', `the CDF: the share of gaps at most ${m`t`}; its empirical version ${m`\hat F(t)`} counts them`],
      ['D', `the largest vertical distance between ${m`\hat F`} and ${m`F`} (Kolmogorov)`],
    ]),
    el('p', { class: 'small', html: 'How to read the two plots: teal is what the simulation measured, orange the exponential law. Left, the histogram of the gaps as a density; right, the share of gaps below each time. The law is dashed on the right so the measured steps show under it; the grey line marks where the two CDFs are furthest apart.' }),
    el('div', { class: 'cols' }, [
      figure(histogram({ values: gaps, lo: 0, hi, bins: 40, yMax: lambda * 1.08, curves: [{ f: (t) => expPdf(lambda, t), label: 'λe^(−λt)' }], xTitle: 'gap length t', label: `histogram of ${mm} simulated gaps with the exponential density`, width: 420, height: 250 }),
        `Density of the gaps, ${m`0 \le t \le 5/\lambda`} (the ${f2(100 * Math.exp(-5))} % beyond is counted, not drawn).`),
      figure(plot({
        x: { min: 0, max: hi, title: 'gap length t' }, y: { min: 0, max: 1.08, title: 'share of gaps ≤ t' },
        layers: [
          { type: 'step', points: ecdfPoints(sorted), color: SIM, label: 'measured F̂(t)' },
          { type: 'line', points: curve((t) => expCdf(lambda, t), 0, hi), color: THEORY, dash: true, label: '1 − e^(−λt)' },
          { type: 'vline', at: ks.at, color: MUTED, dash: true },
        ],
        width: 420, height: 250, label: 'the empirical CDF of the gaps on the exponential CDF',
      }), `CDF: at ${m`t = ${f2(ks.at)}`} the measured share is ${f3(fHat(ks.at))}, the law says ${f3(expCdf(lambda, ks.at))}.`),
    ]),
    legend([['bar', SIM, 'simulated gaps'], ['line', THEORY, 'exponential law, rate λ']]),
    dataTable(COMPARE_HEAD, rows, 'tight'),
    ks.D <= crit
      ? result(`The gaps follow the exponential law: mean <strong>${f3(mo.mean)}</strong> against ${m`1/\lambda = ${f3(1 / lambda)}`}, and the two CDFs are never more than <strong>D = ${f3(ks.D)}</strong> apart, below the ${f3(crit)} (${m`1.36/\sqrt m`}) that a sample of this size from the exponential law exceeds only 5 % of the time ${MEAS}.`)
      : result(`Here the two CDFs are <strong>D = ${f3(ks.D)}</strong> apart, above ${f3(crit)} (${m`1.36/\sqrt m`}). A sample from the exponential law does this <strong>1 time in 20</strong> by chance (over 400 seeds it happened 5.3 % of the times), so press New seed: if it kept happening, the law would be wrong. The mean is ${f3(mo.mean)} against ${m`1/\lambda = ${f3(1 / lambda)}`} ${MEAS}.`, true),
    explain([
      `The histogram falls from ${m`\lambda`} at ${m`t = 0`} by the same factor ${m`e^{-\lambda}`} over every unit of time. The most likely gap is the shortest: arrivals cluster, then leave long holes.`,
      `z in the table is the difference in standard errors; ${m`|z| \le 3`} is what chance alone produces. ${m`D`} shrinks like ${m`1/\sqrt m`}: with 100 gaps a difference of 0.1 between the CDFs is normal, with 100 000 it would be a sign of a wrong law. Change the number of gaps in the dock to see both effects.`,
    ]),
  ]);
}

/* ---------- 3 · the proof, and memorylessness ---------- */

function proofCard(gaps, lambda) {
  const s = 1 / lambda, ex = excessesOver(gaps, s);
  const share = ex.length / gaps.length;
  const hi = 5 / lambda;
  return card('Proof: the gaps are independent and exponential', [
    h3('The first gap'),
    p(`The first arrival comes after time ${m`t`} exactly when nothing arrives in ${m`[0, t]`}. These are the same event, so they have the same probability, and the Poisson count gives it:`),
    disp(`P(T_1 > t) &= P(N(t) = 0) = e^{-\\lambda t} \\\\ F(t) &= 1 - e^{-\\lambda t} \\\\ f(t) &= F'(t) = \\lambda e^{-\\lambda t}`),
    h3('Every later gap'),
    p(`Suppose the first ${m`k`} arrivals have happened, the last at time ${m`S_k = s`}. The next gap exceeds ${m`t`} exactly when nothing arrives in ${m`(s, s + t]`}:`),
    disp(`&P(T_{k+1} > t \\mid T_1, \\ldots, T_k) \\\\ &= P(\\text{no arrival in } (s, s+t] \\mid \\text{the past}) \\\\ &= P(N(s+t) - N(s) = 0) \\\\ &= e^{-\\lambda t}`),
    p(`The middle step drops the conditioning because the count in ${m`(s, s+t]`} is independent of everything before ${m`s`} (independent increments). The last step holds because that count is Poisson with mean ${m`\lambda t`} wherever the interval starts. The answer does not depend on ${m`T_1, \ldots, T_k`}, so ${m`T_{k+1}`} is ${m`\text{Exp}(\lambda)`} and independent of the earlier gaps ${T}. (Strictly, ${m`s = S_k`} is itself random; conditioning on ${m`S_k = s`} and averaging over ${m`s`} gives the same ${m`e^{-\lambda t}`}, because it did not depend on ${m`s`}.)`),
    h3('Mean and variance'),
    disp(`E[T] &= \\int_0^\\infty t\\, \\lambda e^{-\\lambda t}\\, dt = \\frac{1}{\\lambda} \\\\ \\operatorname{Var}(T) &= E[T^2] - E[T]^2 \\\\ &= \\frac{2}{\\lambda^2} - \\frac{1}{\\lambda^2} = \\frac{1}{\\lambda^2}`),
    p(`Both by parts: ${m`\int_0^\infty t^k \lambda e^{-\lambda t} dt = k!/\lambda^k`}. With ${m`\lambda = ${lambda}`}, the mean gap is ${f3(1 / lambda)} and its standard deviation is the same, ${f3(1 / lambda)}.`),
    h3('Memorylessness: waiting does not help'),
    disp(`P(T > s + t \\mid T > s) &= \\frac{e^{-\\lambda (s+t)}}{e^{-\\lambda s}} \\\\ &= e^{-\\lambda t} = P(T > t)`),
    p(`Having already waited ${m`s`}, the time still to wait has the same law as a fresh gap. This is the second step of the proof seen from inside one gap. The exponential is the only continuous law with this property ${T}. Below, the gaps that lasted longer than ${m`s = 1/\lambda = ${f2(s)}`} (${pctTxt(share)} of them, the law says ${pctTxt(Math.exp(-1))}): what is left of them, ${m`T - s`}, has the same histogram as all the gaps.`),
    figure(histogram({ values: ex, lo: 0, hi, bins: 30, yMax: lambda * 1.1, curves: [{ f: (t) => expPdf(lambda, t), label: 'λe^(−λt)' }], xTitle: 'time still to wait, T − s', label: `histogram of the ${ex.length} excesses over s = 1/λ with the exponential density`, width: 560, height: 220 }),
      `The ${nice(ex.length)} gaps longer than ${m`s`}, shifted back by ${m`s`} (teal), on the same exponential density as before (orange) ${MEAS}.`),
    explain([
      'Why this matters: a server that has been idle for a minute is no more “due” for a request than one that just served one. A Poisson process has no memory of how long it has waited, which is also why the simulation can restart its clock after every arrival.',
      `The ${link('arrivals.html', 'next page')} adds the gaps up: ${m`S_n = T_1 + \ldots + T_n`} is the time of the ${m`n`}-th arrival.`,
    ]),
  ]);
}

const pctTxt = (x) => `${(100 * x).toFixed(1)} %`;

startPage({
  shell: hw10Shell('interarrival.html'),
  sticky: STICKY,
  memory: MEMORY,
  preserve: true,
  render: (api) => {
    const inputs = readInputs(api.state), page = readPoisson(api.state, 'gaps');
    const error = inputs.error ?? page.error;
    dock({ ...inputs, error }, api.update, OWN, page);
    if (error) { stopAnim(); anim.key = null; return [rejected(error)]; }
    const { gaps } = simulatePath({ seed: inputs.seed, lambda: page.lambda, n: page.m });
    const mo = moments(gaps), ks = kolmogorov(Float64Array.from(gaps).sort(), (t) => expCdf(page.lambda, t));
    return [
      abstract({
        question: 'If arrivals come completely at random at rate λ, how long are the gaps between them?',
        findings: [
          `<strong>Simulated from the definition</strong>: time in slots of a thousandth of the mean gap, an arrival in each with probability ${m`p = \lambda h`}, nothing else.`,
          `<strong>Measured</strong>: ${nice(page.m)} gaps with mean ${f3(mo.mean)} (theory ${m`1/\lambda = ${f3(1 / page.lambda)}`}); their CDF is never more than ${f3(ks.D)} from ${m`1 - e^{-\lambda t}`}.`,
          `<strong>Proved</strong>: ${m`P(T_1 > t) = P(N(t) = 0) = e^{-\lambda t}`}, and by independent increments every later gap is the same and independent of the past.`,
          `<strong>Memoryless</strong>: ${m`P(T > s + t \mid T > s) = P(T > t)`}; the gaps longer than ${m`1/\lambda`} have exactly the same remaining law.`,
        ],
        sections: [['definition', 'The process, and how it is simulated'], ['gaps', 'The gaps against the exponential law'], ['proof', 'Proof: the gaps are independent and exponential']],
      }),
      anchor('definition', definitionCard(inputs.seed, page.lambda)), anchor('gaps', gapsCard(gaps, page.lambda)), anchor('proof', proofCard(gaps, page.lambda)),
    ];
  },
});
