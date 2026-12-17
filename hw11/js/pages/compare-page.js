/* compare-page.js — Exercise 1, second half: GBM and OU compared on all the simulated paths against their
   exact laws: the mean and the spread over time (an explosion against a plateau), the law at the horizon T
   (lognormal against normal, most GBM paths below their own mean), and the memory of a shock (kept for ever
   against forgotten exponentially). A table says the differences in words. */

import { el, pageLink, explain } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { m } from '../../../assets/js/ui/math.js';
import { plot, histogram, curve } from '../../../assets/js/ui/plot.js';
import { table as dataTable, compareRow, COMPARE_HEAD } from '../../../assets/js/ui/lab.js';
import { moments, compare, quantile, kolmogorov } from '../../../assets/js/core/stats.js';
import { normCdf, normPdf } from '../../../assets/js/core/numeric.js';
import { nice } from '../../../assets/js/ui/format.js';

import { DT, gbmMoments, ouMoments, lognormalPdf, lognormalCdf } from '../core/processes.js';

import { readInputs, readProcess, processSection, runFor, dock, rejected } from './inputs.js';
import { legend, symbols, evidenceHtml, abstract, anchor, figure, card, p, h3, disp, result, sig, GBM, OU, INK, MUTED } from './widgets.js';
import { hw11Shell, PAGES, STICKY, MEMORY } from './shell.js';

const T = evidenceHtml('T'), MEAS = evidenceHtml('M');
const link = (href, text) => pageLink(PAGES, href, text);
const minus = (s) => s.replace(/^-/, '−');   // a real minus sign, not a hyphen
const f2 = (v) => minus(v.toFixed(2)), f3 = (v) => minus(v.toFixed(3));
const pct = (x) => `${(100 * x).toFixed(1)} %`;
const OWN = processSection();

/** Every k-th grid time as plot points, from a per-time array. */
const series = (t, values, f = (v) => v, max = 200) => {
  const every = Math.max(1, Math.ceil(t.length / max)), out = [];
  for (let k = 0; k < t.length; k += every) out.push([t[k], f(values[k], k)]);
  return out;
};

/* ---------- 1 · mean and spread over time ---------- */

function momentsCard(run, v) {
  const t = run.t, N = t.length, n = v.paths;
  const g = (s) => gbmMoments(v, s), o = (s) => ouMoments(v, s);
  const panel = (kind, color, exact, name) => {
    const s = run[kind];
    const band = series(t, s.mean, (mu, k) => [mu - s.sd[k], mu + s.sd[k]]).map(([x, [lo, hi]]) => [x, lo, hi]);
    const ex = (sign) => curve((x) => exact(x).mean + sign * Math.sqrt(exact(x).variance), 0, v.T, 120);
    const ys = band.flatMap(([, lo, hi]) => [lo, hi]).concat(ex(1).map(([, y]) => y), ex(-1).map(([, y]) => y));
    return plot({
      x: { min: 0, max: v.T, title: 'time t' }, y: { min: Math.min(...ys, 0), max: Math.max(...ys) * 1.05, title: name },
      layers: [
        { type: 'band', band, color, label: 'measured mean ± SD' },
        { type: 'line', points: series(t, s.mean), color, label: 'measured mean' },
        { type: 'line', points: curve((x) => exact(x).mean, 0, v.T, 120), color: INK, dash: true, label: 'exact mean' },
        { type: 'line', points: ex(1), color: INK, dash: '2 3', thin: true, label: 'exact mean + SD' },
        { type: 'line', points: ex(-1), color: INK, dash: '2 3', thin: true, label: 'exact mean − SD' },
      ],
      width: 440, height: 250, label: `${name}: the mean and one standard deviation either side over time, measured on ${n} paths and exact`,
    });
  };
  const k = N - 1;
  const fg = moments(run.final.gbm), fo = moments(run.final.ou);
  const gT = g(v.T), oT = o(v.T);
  const rows = [
    compareRow('GBM mean', compare(fg.mean, gT.mean, fg.seMean)),
    compareRow('GBM variance', compare(fg.variance, gT.variance, fg.seVar)),
    compareRow('OU mean', compare(fo.mean, oT.mean, fo.seMean)),
    compareRow('OU variance', compare(fo.variance, oT.variance, fo.seVar)),
  ];
  // when does OU's SD reach 95 % of its plateau: 1 − e^(−2θt) = 0.95² ⇒ t = −ln(1 − 0.9025)/2θ
  const t95 = -Math.log(1 - 0.9025) / (2 * v.theta);
  const maxZ = Math.max(...rows.map((r) => Math.abs(Number(r[5]))));
  return card('Mean and spread over time', [
    p(`Both laws are known exactly at every time ${m`t`} (proved in the notes of ${'<code>js/core/processes.js</code>'}: Itô's formula for GBM, the solution of a linear equation for OU) ${T}:`),
    disp(`\\mathrm{E}\\,S(t) &= x_0 e^{\\mu t} \\\\ \\operatorname{Var} S(t) &= x_0^2 e^{2\\mu t}\\big(e^{\\sigma^2 t} - 1\\big)`),
    disp(`\\mathrm{E}\\,X(t) &= m + (x_0 - m)\\, e^{-\\theta t} \\\\ \\operatorname{Var} X(t) &= \\frac{\\sigma^2}{2\\theta}\\big(1 - e^{-2\\theta t}\\big)`),
    symbols([
      ['e^{\\sigma^2 t} - 1', `grows without end: GBM's variance explodes (here ${f2(g(1).variance)} at ${m`t = 1`}, ${f2(gT.variance)} at ${m`t = ${v.T}`})`],
      ['e^{-2\\theta t}', `dies out: OU's variance climbs to ${m`\sigma^2/2\theta = ${f3(oT.stationaryVariance)}`} and stays (95 % of its SD by ${m`t = ${f2(t95)}`})`],
      ['e^{-\\theta t}', `OU's mean forgets the start ${m`x_0`}: half of the distance to ${m`m`} is gone every ${m`\ln 2/\theta = ${f2(oT.halfLife)}`}`],
    ]),
    el('p', { class: 'small', html: `How to read the plots: the coloured line is the mean of the ${nice(n)} simulated paths at each time, the shaded ribbon the mean ± one standard deviation across them; the black dashed line is the exact mean, the dotted ones the exact mean ± SD. If the simulation is right, the dotted lines follow the edges of the ribbon.` }),
    el('div', { class: 'cols' }, [
      figure(panel('gbm', GBM, g, 'GBM S(t)'), `GBM: the ribbon widens faster and faster.`),
      figure(panel('ou', OU, o, 'OU X(t)'), `OU: the ribbon reaches its width and keeps it.`),
    ]),
    legend([['band', GBM, 'GBM: measured mean ± SD'], ['band', OU, 'OU: measured mean ± SD'], ['dash', INK, 'exact mean (± SD dotted)']]),
    dataTable(COMPARE_HEAD, rows, 'tight'),
    maxZ <= 3
      ? result(`Both follow their formulas at ${m`T = ${v.T}`} (mean and variance within ${f2(maxZ)} standard errors) ${MEAS}. GBM's standard deviation is <strong>${sig(Math.sqrt(gT.variance), 3)}</strong> and still growing; OU's is <strong>${f2(Math.sqrt(oT.variance))}</strong>, the plateau ${m`\sigma/\sqrt{2\theta}`}.`)
      : result(`A measured moment is more than 3 standard errors from its formula (${m`\sigma^2 T = ${+(v.sigma ** 2 * v.T).toFixed(2)}`}). When ${m`\sigma^2 T`} is large, GBM's mean and variance are carried by a few enormous paths that ${nice(n)} paths rarely contain, so the sample mean is usually <strong>below</strong> the true mean and its standard error is itself underestimated. Lower ${m`\sigma`} or ${m`T`}, or raise the number of paths ${MEAS}.`, true),
    explain([
      `The ribbon of GBM dips below 0 although no path ever does: mean − SD is a poor summary of a skewed law, whose shape is in the next card. GBM's variance is large partly because a few paths are very large; its estimate wobbles more than its mean (the SE column), for the same reason. Brownian motion, for comparison, has variance ${m`\sigma^2 t`}: a straight line, between the explosion of GBM and the plateau of OU.`,
      `The plateau is a balance: the shocks add ${m`\sigma^2\,dt`} of variance in a time ${m`dt`}, the pull removes ${m`2\theta \operatorname{Var}X\,dt`}; they cancel at ${m`\operatorname{Var}X = \sigma^2/2\theta`}.`,
    ]),
  ]);
}

/* ---------- 2 · the law at T ---------- */

function lawCard(run, v) {
  const n = v.paths, g = gbmMoments(v, v.T), o = ouMoments(v, v.T), osd = Math.sqrt(o.variance);
  const sg = Float64Array.from(run.final.gbm).sort(), so = Float64Array.from(run.final.ou).sort();
  const kg = kolmogorov(sg, (x) => lognormalCdf(x, g.logMean, g.logSd));
  const ko = kolmogorov(so, (x) => normCdf((x - o.mean) / osd));
  const crit = 1.36 / Math.sqrt(n);
  const below = run.final.gbm.filter((x) => x < g.mean).length / n;
  const hiG = quantile(sg, 0.99);
  const coin = v.noise === 'coin';
  const ok = kg.D <= crit && ko.D <= crit;
  return card('The law at the horizon T', [
    p(`At time ${m`T`}, ${m`\ln S(T)`} is normal, so ${m`S(T)`} is <strong>lognormal</strong>: skewed, with a long right tail. ${m`X(T)`} is <strong>normal</strong> ${T}:`),
    disp(`\\ln S(T) &\\sim N\\big(\\ln x_0 + (\\mu - \\tfrac{\\sigma^2}{2})T,\\ \\sigma^2 T\\big) \\\\ X(T) &\\sim N\\big(\\mathrm{E}X(T),\\ \\operatorname{Var}X(T)\\big)`),
    p(`For GBM the median ${m`x_0 e^{(\mu - \sigma^2/2)T}`} is below the mean ${m`x_0 e^{\mu T}`}, and the share of paths that end below the mean is ${m`P(S(T) < \mathrm{E}S(T)) = \Phi(\sigma\sqrt T/2)`}, here ${pct(g.belowMean)}: the mean is pulled up by a few large paths.`),
    el('p', { class: 'small', html: 'How to read the plots: bars are the values at T of all the simulated paths, as a density; the orange curve is the exact law. On the left the two grey lines mark the median (dotted) and the mean (dashed) of the lognormal.' }),
    el('div', { class: 'cols' }, [
      figure(histogram({
        values: run.final.gbm, lo: 0, hi: hiG, bins: 45, color: GBM, barLabel: 'simulated S(T)',
        curves: [{ f: (x) => lognormalPdf(x, g.logMean, g.logSd), label: 'lognormal' }],
        refs: [{ at: g.median, color: MUTED, dash: '2 3' }, { at: g.mean, color: MUTED, dash: true }],
        xTitle: `S(T), T = ${v.T}`, label: `histogram of S(T) over ${n} paths with the lognormal density`, width: 440, height: 250,
      }), `GBM: median ${f2(g.median)}, mean ${f2(g.mean)}; the top 1 % (above ${f2(hiG)}) is counted, not drawn.`),
      figure(histogram({
        values: run.final.ou, lo: o.mean - 4.2 * osd, hi: o.mean + 4.2 * osd, bins: 45, color: OU, barLabel: 'simulated X(T)',
        curves: [{ f: (x) => normPdf((x - o.mean) / osd) / osd, label: 'normal' }],
        xTitle: `X(T), T = ${v.T}`, label: `histogram of X(T) over ${n} paths with the normal density`, width: 440, height: 250,
      }), `OU: normal, mean ${f2(o.mean)}, SD ${f3(osd)}, symmetric about its mean.`),
    ]),
    legend([['bar', GBM, 'simulated S(T)'], ['bar', OU, 'simulated X(T)'], ['line', 'var(--s2)', 'exact density']]),
    dataTable(COMPARE_HEAD, [
      compareRow('GBM paths below the mean', compare(below, g.belowMean, Math.sqrt(g.belowMean * (1 - g.belowMean) / n))),
    ], 'tight'),
    ok
      ? result(`Both laws fit: the largest distance between the measured and the exact CDF is <strong>D = ${f3(kg.D)}</strong> for GBM and <strong>${f3(ko.D)}</strong> for OU, below the ${f3(crit)} (${m`1.36/\sqrt n`}) that a correct law exceeds only 5 % of the time. <strong>${pct(below)}</strong> of the GBM paths end below their own mean ${MEAS}.`)
      : coin
        ? result(`With coin-flip shocks the values at T sit on a lattice (each path is a sum of ${run.steps} steps of ${m`\pm\sigma\sqrt\Delta`}), so the measured CDF moves in jumps: D = ${f3(kg.D)} (GBM) and ${f3(ko.D)} (OU) against ${f3(crit)}. The shapes are right, the fine detail is not continuous; switch the noise back to Gaussian and the distances fall below the threshold ${MEAS}.`, true)
        : result(`Here a distance is above ${f3(crit)} (${m`1.36/\sqrt n`}): D = ${f3(kg.D)} for GBM, ${f3(ko.D)} for OU. A correct law does this <strong>1 time in 20</strong> by chance, so press New seed: if it kept happening, the law would be wrong ${MEAS}.`, true),
    explain([
      `Why lognormal: GBM is Brownian motion of the logarithm, ${m`\ln S(T) = \ln x_0 + (\mu - \sigma^2/2)T + \sigma W(T)`}, and ${m`W(T)`} is normal. Products of many independent factors are lognormal for the same reason that sums are normal.`,
      `D is the Kolmogorov distance of hw10: the largest vertical gap between the measured share of paths below a value and the exact one. It shrinks like ${m`1/\sqrt n`}; with ${nice(n)} paths, ${f3(0.87 / Math.sqrt(n))} is typical.`,
    ]),
  ]);
}

/* ---------- 3 · memory ---------- */

function memoryCard(run, v) {
  const n = v.paths, t0 = run.t[run.i0], tau = run.memory.ou.map(([s]) => s);
  const o = ouMoments(v, 1e9), hl = o.halfLife, j = Math.min(tau.length - 1, Math.round(hl / DT));
  const sdOU0 = run.ou.sd[run.i0], sdLn0 = run.lng.sd[run.i0];
  // SE of a regression slope: √(residual variance / (n · var of the regressor)); the residual is the new noise after t₀
  const seOU = Math.sqrt((v.sigma ** 2 * -Math.expm1(-2 * v.theta * hl) / (2 * v.theta)) / (n * sdOU0 ** 2));
  const seG = Math.sqrt((v.sigma ** 2 * hl) / (n * sdLn0 ** 2));
  const tmax = tau[tau.length - 1];
  return card('Memory: is a shock forgotten?', [
    p(`Push a path up at time ${m`t_0`}: how much of the push is still there a time ${m`\tau`} later? Across the paths, regress the value at ${m`t_0 + \tau`} on the value at ${m`t_0`}; the slope is the share of a deviation that survives ${T}:`),
    disp(`\\ln S(t_0 + \\tau) &= \\ln S(t_0) + (\\mu - \\tfrac{\\sigma^2}{2})\\tau \\\\ &\\quad + \\sigma\\,(W(t_0 + \\tau) - W(t_0)) \\\\ X(t_0 + \\tau) - m &= (X(t_0) - m)\\, e^{-\\theta\\tau} \\\\ &\\quad + \\text{new noise}`),
    p(`For GBM (on the log scale, as for Brownian motion) the slope is ${m`1`} at every ${m`\tau`}: each shock stays for ever, and the next shocks are added on top. For OU it is ${m`e^{-\theta\tau}`}: after the half-life ${m`\ln 2/\theta = ${f2(hl)}`} half of the push is left, after ${m`3`} half-lives an eighth.`),
    el('p', { class: 'small', html: `How to read the plot: the horizontal axis is the delay τ after ${m`t_0 = ${f2(t0)}`}, the vertical the measured slope over ${nice(n)} paths (solid) and its exact value (dashed); the grey line marks the half-life.` }),
    figure(plot({
      x: { min: 0, max: tmax, title: 'delay τ' }, y: { min: Math.min(-0.1, ...run.memory.ou.map(([, s]) => s)), max: 1.2, title: 'share of a shock left' },
      layers: [
        { type: 'line', points: [[0, 1], [tmax, 1]], color: GBM, dash: true, label: 'GBM exact: 1', hover: false },
        { type: 'line', points: curve((s) => Math.exp(-v.theta * s), 0, tmax, 150), color: OU, dash: true, label: 'OU exact: e^(−θτ)' },
        { type: 'line', points: series(tau, run.memory.gbm.map(([, s]) => s)), color: GBM, label: 'GBM (ln S) measured' },
        { type: 'line', points: series(tau, run.memory.ou.map(([, s]) => s)), color: OU, label: 'OU measured' },
        { type: 'vline', at: hl, color: MUTED, dash: '2 3', text: 'half-life' },
        { type: 'hline', at: 0, color: MUTED },
      ],
      width: 620, height: 250, label: 'the share of a shock left after a delay τ: 1 for GBM, e^(−θτ) for OU, measured and exact',
    }), `GBM keeps every shock; OU forgets them exponentially.`),
    legend([['line', GBM, 'GBM (ln S; Brownian motion gives the same)'], ['line', OU, 'OU'], ['dash', INK, 'exact (dashed, same colour)']]),
    p(`The table compares the two slopes at the half-life with their exact values, 1 and ${m`\frac{1}{2}`}.`, 'small'),
    dataTable(COMPARE_HEAD, [
      compareRow('GBM slope', compare(run.memory.gbm[j][1], 1, seG)),
      compareRow('OU slope', compare(run.memory.ou[j][1], 0.5, seOU)),
    ], 'tight'),
    result(`After one half-life (${m`\tau = ${f2(hl)}`}) the OU paths keep <strong>${f3(run.memory.ou[j][1])}</strong> of their deviation (exact 0.5), the GBM paths <strong>${f3(run.memory.gbm[j][1])}</strong> of theirs (exact 1) ${MEAS}. This is the whole difference between the two processes in one number.`),
    h3('The differences in words'),
    dataTable(['', 'GBM', 'OU'], [
      ['sign', 'always positive', 'any sign'],
      ['in the long run', `mean grows like ${m`e^{\mu t}`}, a typical path like ${m`e^{(\mu - \sigma^2/2)t}`}`, `settles around ${m`m`}`],
      ['spread', 'explodes', `settles at ${m`\sigma/\sqrt{2\theta}`} (${f2(Math.sqrt(o.stationaryVariance))})`],
      ['law at T', 'lognormal: skewed, most paths below the mean', 'normal: symmetric'],
      ['memory', 'every shock kept for ever', `a shock halves every ${m`\ln 2/\theta`}`],
      ['a model of', 'prices, populations: growth by percentages', 'velocities, temperatures, rates: a quantity held to a level'],
    ].map((r) => r.map((c, i) => (i ? el('span', { html: c }) : c))), 'words prose wrap tight'),
    explain([
      `t₀ = ${f2(t0)} is far enough from the start for the paths to have spread, and leaves room to measure up to ${m`\tau = ${f2(tmax)}`}. For OU the slope does not depend on ${m`t_0`}; in its stationary state it is also the autocorrelation ${m`\operatorname{corr}(X(t), X(t + \tau)) = e^{-\theta\tau}`}.`,
      `Where these models live in nature (a particle slowed by friction, the temperature of the ocean, a population in a noisy world) is on the ${link('nature.html', 'Nature, universe, geometry')} page.`,
    ]),
  ]);
}

startPage({
  shell: hw11Shell('compare.html'),
  sticky: STICKY,
  memory: MEMORY,
  preserve: true,
  render: (api) => {
    const inputs = readInputs(api.state), v = readProcess(api.state);
    const error = inputs.error ?? v.error;
    dock({ ...inputs, error }, api.update, OWN, v);
    if (error) return [rejected(error)];
    const run = runFor(inputs.seed, v);
    const g = gbmMoments(v, v.T), o = ouMoments(v, v.T);
    const below = run.final.gbm.filter((x) => x < g.mean).length / v.paths;
    const hl = o.halfLife, j = Math.min(run.memory.ou.length - 1, Math.round(hl / DT));
    return [
      abstract({
        question: `Driven by the same shocks, how do GBM and OU differ over ${nice(v.paths)} paths, and does the simulation follow their exact laws?`,
        findings: [
          `<strong>Spread</strong>: GBM's variance ${m`x_0^2 e^{2\mu t}(e^{\sigma^2 t} - 1)`} explodes (SD ${sig(Math.sqrt(g.variance), 3)} at ${m`T = ${v.T}`}); OU's settles at ${m`\sigma^2/2\theta`} (SD ${f2(Math.sqrt(o.variance))}). The simulated ribbons follow both.`,
          `<strong>Law at T</strong>: lognormal against normal. ${pct(below)} of the GBM paths end below their own mean (exact ${m`\Phi(\sigma\sqrt T/2) = `}${pct(g.belowMean)}).`,
          `<strong>Memory</strong>: after the half-life ${m`\ln 2/\theta = ${f2(hl)}`}, OU keeps ${f3(run.memory.ou[j][1])} of a deviation (exact 0.5), GBM ${f3(run.memory.gbm[j][1])} (exact 1).`,
        ],
        sections: [['moments', 'Mean and spread over time'], ['law', 'The law at the horizon T'], ['memory', 'Memory: is a shock forgotten?']],
      }),
      anchor('moments', momentsCard(run, v)), anchor('law', lawCard(run, v)), anchor('memory', memoryCard(run, v)),
    ];
  },
});
