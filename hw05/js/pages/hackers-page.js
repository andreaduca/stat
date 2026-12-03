/* hackers-page.js — Ex. 2: HW4's penetration model with 0–10 scores. The
   score distribution and what theory predicts; m hackers attack n systems
   each, Welford per hacker gives x̄ⱼ and sⱼ², and their averages across
   hackers are compared with μ and σ² (E5); then why this is what inference
   rests on. The runs are in the Web Worker (hackerExperiment); this file only
   draws. */

import { el } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { labPanel, section, table } from '../../../assets/js/ui/lab.js';
import { plot } from '../../../assets/js/ui/plot.js';
import { nice } from '../../../assets/js/ui/format.js';
import { m, M } from '../../../assets/js/ui/math.js';
import { normPdf } from '../../../assets/js/core/numeric.js';
import { TracedRunningStats } from '../core/running.js';

import { varMean, varS2, meanPlugIn, seAvgMean, seAvgS2, seAvgPlugIn, compare, seOfVariance } from '../core/theory.js';
import { readInputs, scoreOf, dock, rejected } from './inputs.js';
import { SIM, THEORY, MUTED, legend, evidenceHtml, figure, svgButton, sig, compareRow, COMPARE_HEAD, getRun, pending, updatingFlag, histogram, curve, quantile } from './widgets.js';
import { hw05Shell, STICKY, MEMORY } from './shell.js';

/* ---------- page state: the hacker whose trace is shown (a click on the heat strip) ---------- */

function readPage(state) {
  return { h: Math.max(0, Math.min(49, Math.round(Number(state.h) || 0))) };
}

/* ---------- 1. the score, and what theory predicts ---------- */

function scoreCard(run) {
  const d = scoreOf(run), [lo, hi] = d.support;
  const shape = d.discrete
    ? plot({ x: { min: lo - 0.5, max: hi + 0.5, title: 'score x' }, y: { min: 0, title: 'P(X = x)' }, width: 420, height: 200,
      layers: [{ type: 'bars', bars: Array.from({ length: d.N + 1 }, (_, k) => [k - 0.35, k + 0.35, d.pmf(k)]), color: THEORY, label: 'mass function' },
        { type: 'vline', at: d.mean, color: 'var(--ink)', dash: false, text: 'μ' }], label: `mass function of ${d.label()}` })
    : plot({ x: { min: lo, max: hi, title: 'score x' }, y: { min: 0, title: 'density' }, width: 420, height: 200,
      layers: [{ type: 'line', points: curve((x) => d.density(x), lo + 1e-9, hi - 1e-9, 300), color: THEORY, label: 'density' },
        { type: 'vline', at: d.mean, color: 'var(--ink)', dash: false, text: 'μ' }], label: `density of ${d.label()}` });
  return el('div', { class: 'card' }, [
    el('h2', { text: 'The score, and what theory predicts' }),
    el('p', { html: `Every attempt scores from <strong>${d.label()}</strong> (change it in the dock): ${m`\mu = ${sig(d.mean)}`}, ${m`\sigma^2 = ${sig(d.variance)}`}, excess kurtosis ${m`\kappa = ${sig(d.exKurtosis, 3)}`}. A hacker's n scores are a sample of size n; Welford gives its mean ${m`\bar x_j`} and variance ${m`s_j^2 = \mathrm{SS}_j/(n-1)`}.` }),
    el('div', { class: 'cols wide-first' }, [
      el('div', {}, [
        el('p', { html: 'For a sample of size n from any distribution with these moments:' }),
        el('div', { html: M`\mathbb{E}\,\bar x = \mu, \quad \operatorname{Var}(\bar x) = \frac{\sigma^2}{n} \\ \mathbb{E}\,s^2 = \sigma^2, \quad \operatorname{Var}(s^2) = \sigma^4\left(\frac{2}{n-1} + \frac{\kappa}{n}\right) \\ \mathbb{E}\,\frac{\mathrm{SS}}{n} = \frac{n-1}{n}\sigma^2 \quad \text{(biased by } -\sigma^2/n\text{)}` }),
      ]),
      figure(shape),
    ]),
    el('p', { html: `${evidenceHtml('T')} The first two follow from linearity and from "variances of independent terms add". ${m`\mathbb{E}\,s^2 = \sigma^2`} is Bessel's correction: the shift decomposition of the Welford page with ${m`c = \mu`} gives ${m`\mathbb{E}\,\mathrm{SS} = n\sigma^2 - \sigma^2`}, so dividing by ${m`n - 1`} removes the bias. The variance of ${m`s^2`} needs the fourth moment, hence ${m`\kappa`}.` }),
  ]);
}

/* ---------- E5: the main experiment ---------- */

/** The first 50 hackers × 50 systems as a heat strip; a click on a row shows that hacker's trace. */
function heatStrip(res, h, update) {
  const [kh, kn] = res.heatShape, cell = 11, pad = 34;
  const W = pad + kn * cell + 4, H = 14 + kh * cell + 22;
  const NS = 'http://www.w3.org/2000/svg';
  const node = (tag, a, text) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(a)) n.setAttribute(k, v); if (text) n.textContent = text; return n; };
  const svg = node('svg', { viewBox: `0 0 ${W} ${H}`, width: Math.round(W * 1.25), height: Math.round(H * 1.25), role: 'img', class: 'heat', 'aria-label': `scores of the first ${kh} hackers on the first ${kn} systems, coloured from 0 (light) to 10 (dark); click a row to see that hacker's trace` });
  svg.append(node('text', { class: 'tick', x: pad, y: 10 }, `system 1 … ${kn} →`));
  for (let j = 0; j < kh; j++) {
    const row = node('g', { class: `row${j === h ? ' sel' : ''}`, tabindex: '0', role: 'button', 'aria-label': `hacker ${j + 1}` });
    for (let i = 0; i < kn; i++) {
      const v = res.heat[j * kn + i];
      row.append(node('rect', { x: pad + i * cell, y: 14 + j * cell, width: cell - 1, height: cell - 1, style: `fill: color-mix(in srgb, var(--s1) ${Math.round(v * 10)}%, var(--panel))` }));
    }
    if (j % 5 === 0 || j === h) row.append(node('text', { class: 'tick', x: pad - 4, y: 14 + j * cell + 9, 'text-anchor': 'end' }, String(j + 1)));
    row.addEventListener('click', () => update({ h: j }));
    row.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); update({ h: j }); } });
    svg.append(row);
  }
  svg.append(node('text', { class: 'tick', x: pad, y: H - 4 }, '0 ▢ light … dark ■ 10'));
  return svg;
}

/** One hacker's stream through Welford: running mean and band, and the first and last trace rows. */
function hackerTrace(res, d, h, n) {
  const sn = res.streamShape[1], xs = res.streams.subarray(h * sn, (h + 1) * sn);
  const t = new TracedRunningStats();
  for (const x of xs) t.push(x);
  const tr = t.trace;
  const pts = tr.map((r) => [r.k, r.mean]);
  const band = tr.filter((r) => r.k > 1).map((r) => { const s = Math.sqrt(r.ss / (r.k - 1)); return [r.k, r.mean - s, r.mean + s]; });
  const chart = plot({
    x: { log: n > 60, min: 1, max: n, title: `system k (hacker ${h + 1})` }, y: { min: 0, max: 10, title: 'score' }, width: 520, height: 230,
    layers: [
      { type: 'points', points: tr.map((r) => [r.k, r.x]), color: MUTED, r: 2, label: 'score' },
      { type: 'band', band, color: SIM, label: 'Mₖ ± sₖ' },
      { type: 'hline', at: d.mean, color: THEORY, dash: false, text: 'μ', anchor: 'start' },
      { type: 'line', points: pts, color: SIM, label: 'running mean' },
    ],
    label: `hacker ${h + 1}: scores and running mean with one running standard deviation`,
  });
  const show = tr.length <= 12 ? tr : [...tr.slice(0, 8), null, ...tr.slice(-2)];
  const rows = show.map((r) => (r ? [String(r.k), sig(r.x, 4), sig(r.d, 4), sig(r.mean, 4), sig(r.ss, 5), r.k > 1 ? sig(r.ss / (r.k - 1), 4) : '—'] : ['…', '', '', '', '', '']));
  const last = tr.at(-1), s2 = last.ss / (last.k - 1);
  return [
    figure(chart, `Hacker ${h + 1}: ${m`\bar x_{${h + 1}} = ${sig(last.mean)}`}, ${m`s_{${h + 1}}^2 = ${sig(s2)}`}, standard error of the mean ${m`s/\sqrt{n} = ${sig(Math.sqrt(s2 / n), 3)}`}${n < res.n ? '' : ''}.`),
    table([m`k`, m`x_k`, m`d_k`, m`M_k`, m`S_k`, m`s_k^2`], rows),
  ];
}

function e5View(run, page, got, update) {
  const d = scoreOf(run), n = run.n, mm = run.m, res = got.result, mom = res.mom;
  const cM = compare(mom.means.mean, d.mean, seAvgMean(d, n, mm));
  const cV = compare(mom.vars.mean, d.variance, seAvgS2(d, n, mm));
  const cP = compare(mom.plugIn.mean, meanPlugIn(d, n), seAvgPlugIn(d, n, mm));
  const VxT = varMean(d, n), VsT = varS2(d, n);
  const cVx = compare(mom.means.variance, VxT, seOfVariance(VxT, mm, d.exKurtosis / n));
  const cVs = compare(mom.vars.variance, VsT, seOfVariance(VsT, mm, mom.vars.exKurtosis));
  const rows = [
    compareRow(`${m`\overline{\bar x}`} vs ${m`\mu`}`, cM),
    compareRow(`${m`\overline{s^2}`} vs ${m`\sigma^2`}`, cV),
    compareRow(`${m`\overline{\mathrm{SS}/n}`} vs ${m`\frac{n-1}{n}\sigma^2`}`, cP),
    compareRow(`variance of the ${m`\bar x_j`} vs ${m`\sigma^2/n`}`, cVx),
    compareRow(`variance of the ${m`s_j^2`} vs ${m`\operatorname{Var}(s^2)`}`, cVs),
  ];
  // histograms
  const sdx = Math.sqrt(VxT);
  const xLo = Math.max(0, d.mean - 4.5 * sdx), xHi = Math.min(10, d.mean + 4.5 * sdx);
  const meansHist = histogram({ values: res.means, lo: xLo, hi: xHi, bins: 40, width: 480, height: 230, xTitle: `x̄ⱼ (mean of a hacker's ${n} scores)`,
    curves: [{ f: (x) => normPdf((x - d.mean) / sdx) / sdx, label: 'N(μ, σ²/n)' }], refs: [{ at: d.mean }],
    label: `histogram of the ${mm} hackers' sample means against the normal density` });
  const vHi = Math.max(quantile(res.vars, 0.995), d.variance * 2);
  const varsHist = histogram({ values: res.vars, lo: 0, hi: vHi, bins: 40, width: 480, height: 230, xTitle: `sⱼ² (variance of a hacker's ${n} scores)`,
    refs: [{ at: d.variance }, { at: mom.vars.mean, color: 'var(--ink)', dash: '4 3' }],
    label: `histogram of the ${mm} hackers' sample variances, with sigma squared and their average` });
  const relOne = Math.sqrt(VsT) / d.variance, relAvg = Math.sqrt(VsT / mm) / d.variance;
  const ok = cM.ok && cV.ok && cP.ok;
  return {
    answer: {
      text: `Across m = ${nice(mm)} hackers with n = ${n} systems each, ${m`\overline{\bar x} = ${sig(mom.means.mean)}`} against ${m`\mu = ${sig(d.mean)}`} (z = ${cM.z.toFixed(2)}) and ${m`\overline{s^2} = ${sig(mom.vars.mean)}`} against ${m`\sigma^2 = ${sig(d.variance)}`} (z = ${cV.z.toFixed(2)}): ${ok ? 'no systematic error' : 'a difference beyond 3 SE: try another seed'}. One hacker's ${m`s_j^2`} is off by about ${sig(100 * relOne, 2)} % (relative SD); the average over the ${nice(mm)} by about ${sig(100 * relAvg, 2)} %.`,
      ok,
    },
    body: [
      ...section(1, 'The scores', `The first ${res.heatShape[0]} hackers × ${res.heatShape[1]} systems, one cell per attempt, darker = higher score. Click a row (or focus it and press Enter) to follow that hacker through Welford below.`),
      el('div', { class: 'cols wide-first' }, [
        el('div', { class: 'scroll-x' }, [heatStrip(res, page.h, update)]),
        el('div', {}, hackerTrace(res, d, page.h, Math.min(n, res.streamShape[1]))),
      ]),
      ...section(2, el('span', { html: `Where the ${m`\bar x_j`} and the ${m`s_j^2`} land` }), `Left: the hackers' sample means against ${m`N(\mu, \sigma^2/n)`}. Right: their sample variances, with ${m`\sigma^2`} (solid) and their average (dashed); the two lines nearly coincide, although single values scatter widely${d.skewness > 0 ? ', with a right tail' : ''}.`),
      el('div', { class: 'cols' }, [figure(meansHist), figure(varsHist)]),
      legend([['bar', SIM, `${nice(mm)} hackers`], ['line', THEORY, 'theory: N(μ, σ²/n); μ and σ²'], ['dash', 'var(--ink)', 'average of the sⱼ²']]),
      el('div', { class: 'row end' }, [svgButton(meansHist, 'hw05-E5-means'), svgButton(varsHist, 'hw05-E5-vars')]),
      ...section(3, 'Measured against theory', `Averages compared in units of their standard error; spreads compared with ${m`\operatorname{SE}(\hat V) \approx V\sqrt{2/(m-1) + \kappa_T/m}`}, where ${m`\kappa_T`} is the excess kurtosis of the statistic itself (${m`\kappa/n`} for ${m`\bar x_j`}, measured for ${m`s_j^2`}).`),
      table(COMPARE_HEAD, rows, 'cmp'),
      conclusions(d, run, mom, cM, cV, cP, relOne, relAvg),
    ],
    rows: [['mean', cM], ['s2', cV], ['plugIn', cP], ['var_of_means', cVx], ['var_of_s2', cVs]].map(([k, c]) => ({ statistic: k, ...c })),
    summary: { distribution: d.label(), m: mm, n, seed: run.seed, mean: cM, s2: cV, plugIn: cP, varOfMeans: cVx, varOfS2: cVs },
  };
}

function conclusions(d, run, mom, cM, cV, cP, relOne, relAvg) {
  const n = run.n;
  return el('div', { class: 'conclusions' }, [
    el('h3', { class: 'section', text: 'Conclusions' }),
    el('ol', {}, [
      el('li', { html: `${evidenceHtml('T')} ${evidenceHtml('M')} <strong>No systematic error, at every n.</strong> Measured here at n = ${n}: ${m`\overline{\bar x}`} and ${m`\overline{s^2}`} are within ${Math.max(Math.abs(cM.z), Math.abs(cV.z)).toFixed(1)} standard errors of ${m`\mu`} and ${m`\sigma^2`}. Try n = 2 in the dock: still unbiased. The divisor-n version misses by ${m`\sigma^2/n = ${sig(d.variance / n, 3)}`} (measured ${sig(d.variance - mom.plugIn.mean, 3)}).` }),
      el('li', { html: `${evidenceHtml('T')} <strong>One hacker tells you little; many hackers tell you a lot.</strong> One ${m`s_j^2`} from ${n} systems has a relative SD of ${sig(100 * relOne, 2)} %; the average over ${nice(run.m)} hackers, ${sig(100 * relAvg, 2)} %. Pooling unbiased estimates is what makes small samples useful.` }),
      el('li', { html: `${evidenceHtml('T')} <strong>The two averages answer different questions.</strong> ${m`\overline{\bar x}`} is the typical success level of the population; ${m`\overline{s^2}`} is the typical <em>inconsistency</em> of one hacker across systems.` }),
    ]),
    el('p', { class: 'small muted', html: `${evidenceHtml('O')} The score distribution is a modelling assumption, not data. Change it in the dock: the averages stay unbiased for every shape, while the spread of ${m`s_j^2`} changes with the kurtosis (${m`\kappa = ${sig(d.exKurtosis, 3)}`} now).` }),
  ]);
}

/* ---------- 3. why it matters ---------- */

function inference() {
  return el('div', { class: 'card' }, [
    el('h2', { text: 'Why this matters for inferential statistics' }),
    el('ol', {}, [
      el('li', { html: `<strong>We never know ${m`\mu`} and ${m`\sigma^2`}; we have one sample.</strong> Unbiasedness says the estimator is right <em>on average over repetitions</em>: no systematic error. The averages across hackers are exactly those repetitions. ${evidenceHtml('T')} ${evidenceHtml('M')}` }),
      el('li', { html: `<strong>The spread of the estimates is the uncertainty of one estimate.</strong> ${m`\mathrm{SE}(\bar x) = \sigma/\sqrt{n}`} is estimated by ${m`s/\sqrt{n}`}: ${m`s^2`} is what says how wrong ${m`\bar x`} might be, so the two estimators work together. ${evidenceHtml('T')}` }),
      el('li', { html: `<strong>Known sampling distributions give intervals and tests.</strong> The ${m`\bar x_j`} histogram above is already close to normal (CLT); that is what a confidence interval for ${m`\mu`} uses (Intervals page). ${evidenceHtml('T')}` }),
      el('li', { html: `<strong>Unbiasedness is what makes pooling work.</strong> Averaging unbiased estimates from many independent sources (hackers, labs, sensors) converges to the truth; averaging biased ones, like ${m`\mathrm{SS}/n`}, converges to the wrong value however many are collected. ${evidenceHtml('T')}` }),
    ]),
  ]);
}

startPage({
  shell: hw05Shell('hackers.html'),
  sticky: STICKY,
  memory: MEMORY,
  preserve: true,
  render: (api) => {
    const { state, update } = api;
    const run = readInputs(state), page = readPage(state);
    dock(run, update);
    if (run.error) return [rejected(run.error)];
    const redraw = () => api.draw();
    const s5 = { kind: 'hackers', args: { dist: run.spec, m: run.m, n: run.n, seed: run.seed } };
    const g5 = getRun(s5, redraw, 'e5');
    const d = scoreOf(run);
    return [
      scoreCard(run),
      labPanel({
        hw: 'hw05', id: 'E5', title: 'E5 · m hackers × n systems', name: `E5-${run.dist}-m${run.m}-n${run.n}-seed${run.seed}`,
        question: `${nice(run.m)} hackers each attack ${run.n} systems, every attempt scoring from ${d.label()}. Do the averages of their sample means and variances land on μ and σ²?`,
        steps: [
          `for each hacker j = 1…${nice(run.m)}, draw ${run.n} scores (seed ${run.seed}) and stream them through Welford: ${m`\bar x_j`}, ${m`s_j^2`}, ${m`\mathrm{SS}_j/n`};`,
          `average across hackers: ${m`\overline{\bar x} = \frac{1}{m}\sum_j \bar x_j`}, ${m`\overline{s^2} = \frac{1}{m}\sum_j s_j^2`};`,
          `compare with ${m`\mu`}, ${m`\sigma^2`} using ${m`\mathrm{SE} = \sigma/\sqrt{nm}`} and ${m`\mathrm{SD}(s^2)/\sqrt{m}`}; compare the spreads of the ${m`\bar x_j`} and ${m`s_j^2`} with ${m`\sigma^2/n`} and ${m`\operatorname{Var}(s^2)`}.`,
        ],
        flag: updatingFlag(g5), waiting: g5.result ? null : pending(g5, s5, redraw),
        view: () => e5View(run, page, g5, update),
        why: 'this is Ex. 2 with samples called hackers. The same unbiasedness that makes the averages hit the truth is what lets a defender pool what many small observations say.',
        notes: [
          `${m`S_n/n`} of HW4 is exactly ${m`\bar x_j`} here, so HW4's law of large numbers is the consistency of ${m`\bar x_j`}. This homework adds its rate, ${m`\sigma/\sqrt{n}`}, and the second estimator ${m`s_j^2`}, whose own spread depends on the tails.`,
          'm is the number of replications (it sharpens the averages across hackers like 1/√m); n is each hacker\'s sample size (it sharpens one hacker\'s estimates like 1/√n). The Effect of n page varies n.',
        ],
      }),
      inference(),
    ];
  },
});
