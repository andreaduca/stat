/* processes-page.js — Exercise 1, first half: the previous simulation (hw04's ±1 random walk) rescaled into
   Brownian motion, then changed by one line into Geometric Brownian Motion and into the Ornstein–Uhlenbeck
   process; the three driven by the same shocks, drawn side by side, with one path animated in all three. */

import { el, pageLink, explain } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { m } from '../../../assets/js/ui/math.js';
import { plot, curve } from '../../../assets/js/ui/plot.js';
import { table as dataTable } from '../../../assets/js/ui/lab.js';
import { nice } from '../../../assets/js/ui/format.js';

import { DT, walkToBrownian, gbmMoments, ouMoments } from '../core/processes.js';

import { readInputs, readProcess, processSection, runFor, dock, rejected } from './inputs.js';
import { legend, symbols, evidenceHtml, abstract, anchor, figure, card, p, h3, disp, result, pathPoints, GBM, OU, BM, MUTED } from './widgets.js';
import { hw11Shell, PAGES, STICKY, MEMORY } from './shell.js';

const T = evidenceHtml('T'), MEAS = evidenceHtml('M');
const link = (href, text) => pageLink(PAGES, href, text);
const minus = (s) => s.replace(/^-/, '−');   // a real minus sign, not a hyphen
const f2 = (v) => minus(v.toFixed(2)), f3 = (v) => minus(v.toFixed(3));
const OWN = processSection();

/* ---------- 1 · three processes, one loop ---------- */

function theoryCard(v) {
  // one step of each from x₀ with the same shock Z = 1 (the exact transitions)
  const z = 1, sq = Math.sqrt(DT);
  const b1 = v.x0 + v.sigma * sq * z;
  const s1 = v.x0 * Math.exp((v.mu - v.sigma ** 2 / 2) * DT + v.sigma * sq * z);
  const x1 = v.m + (v.x0 - v.m) * Math.exp(-v.theta * DT) + v.sigma * Math.sqrt(-Math.expm1(-2 * v.theta * DT) / (2 * v.theta)) * z;
  const o = ouMoments(v, 1e9);
  return card('Three processes, one loop', [
    p(`The previous simulation (${'<a href="../hw04/index.html">hw04</a>'}) added a step of ${m`\pm 1`} at each attack. Make the steps small and frequent, ${m`\pm\sqrt{\Delta}`} every ${m`\Delta`} units of time, and the walk becomes <strong>Brownian motion</strong> ${m`W(t)`} (the next card). The exercise changes what is done with each small shock ${m`dW`}:`),
    disp(`dB &= \\sigma\\, dW \\\\ dS &= \\mu S\\, dt + \\sigma S\\, dW \\\\ dX &= \\theta\\,(m - X)\\, dt + \\sigma\\, dW`),
    symbols([
      ['dW', `the shock in a short time ${m`dt`}: normal, mean 0, variance ${m`dt`}; in the loop ${m`\sqrt{\Delta}\,Z`} with ${m`Z`} standard normal (or ${m`\pm 1`})`],
      ['\\sigma', `the volatility, the size of the shocks (here ${v.sigma}, the same in all three)`],
      ['\\mu', `GBM's drift: the mean grows like ${m`e^{\mu t}`} (here ${v.mu})`],
      ['\\theta,\\ m', `OU's pull and level: the drift ${m`\theta(m - X)`} points back to ${m`m`} (here ${v.theta} and ${v.m})`],
      ['x_0', `the common start ${m`B(0) = S(0) = X(0)`} (here ${v.x0})`],
    ]),
    h3('One line changes'),
    p(`In the loop of the simulation, with time step ${m`\Delta = ${DT}`} and one shock ${m`Z_k`} per step, the three processes differ by the line that uses it:`),
    disp(`B_{k+1} &= B_k + \\sigma\\sqrt{\\Delta}\\, Z_k \\\\ S_{k+1} &= S_k + \\mu S_k \\Delta + \\sigma S_k \\sqrt{\\Delta}\\, Z_k \\\\ X_{k+1} &= X_k + \\theta\\,(m - X_k)\\Delta + \\sigma\\sqrt{\\Delta}\\, Z_k`),
    p(`GBM multiplies the shock by the level: a path that has doubled takes steps twice as large, so the <strong>percentages</strong> are random, not the amounts. OU adds a pull proportional to the distance from ${m`m`}: far above, it falls; far below, it rises.`),
    h3('Exact steps instead of Euler'),
    p(`The lines above (Euler's method) are right only as ${m`\Delta \to 0`}. The simulation uses the exact one-step laws, which give the true law at every grid time whatever ${m`\Delta`} is, and the <strong>same</strong> ${m`Z_k`} for all three ${T}:`),
    disp(`S_{k+1} &= S_k\\, e^{(\\mu - \\sigma^2/2)\\Delta + \\sigma\\sqrt{\\Delta}\\, Z_k} \\\\ X_{k+1} &= m + (X_k - m)\\, e^{-\\theta\\Delta} \\\\ &\\quad + \\sigma\\sqrt{\\tfrac{1 - e^{-2\\theta\\Delta}}{2\\theta}}\\; Z_k`),
    p(`Worked step: from ${m`x_0 = ${v.x0}`} with the shock ${m`Z = 1`}, Brownian motion goes to ${f3(b1)}, GBM to ${f3(s1)}, OU to ${f3(x1)}. The same push, three answers: OU gets an extra lift because it starts below its level ${m`m = ${v.m}`}.`),
    dataTable(['', 'drift', 'shock', 'where the path goes'], [
      ['BM', 'none', m`\sigma`, `wanders, any sign; spread ${m`\sigma\sqrt t`}`],
      ['GBM', m`\mu S`, m`\sigma S`, 'grows by percentages, always above 0; spread explodes'],
      ['OU', m`\theta(m - X)`, m`\sigma`, `back to ${m`m`}, any sign; spread settles at ${m`\sigma/\sqrt{2\theta}`} (${f2(Math.sqrt(o.stationaryVariance))})`],
    ].map((r) => r.map((c, i) => (i ? el('span', { html: c }) : c))), 'words prose wrap tight'),
    explain([
      `Why ${m`\sigma^2/2`} in the exact GBM step: ${m`\ln S`} is the natural variable (GBM is a Brownian motion of the logarithm), and Itô's formula gives ${m`d\ln S = (\mu - \sigma^2/2)\,dt + \sigma\,dW`}. The ${m`-\sigma^2/2`} is the price of volatility: a ${m`+10\,\%`} then a ${m`-10\,\%`} leaves ${m`0.99`}, not 1.`,
      `Why the OU step: the equation is linear, so ${m`e^{\theta t}(X - m)`} has no drift; over one step the old deviation shrinks by ${m`e^{-\theta\Delta}`} and the new noise is normal with variance ${m`\sigma^2(1 - e^{-2\theta\Delta})/2\theta`}, slightly less than ${m`\sigma^2\Delta`}. Euler with ${m`\Delta = 0.001`} gives the same mean and variance at ${m`t = 1`} to the third digit.`,
    ]),
  ]);
}

/* ---------- 2 · the walk becomes Brownian motion ---------- */

function walkCard(seed) {
  const ns = [10, 100, 1000], walks = ns.map((n) => walkToBrownian({ seed, n }));
  const all = walks.flat().map(([, w]) => w), lo = Math.min(-1, ...all) * 1.1, hi = Math.max(1, ...all) * 1.1;
  return card('From the walk to Brownian motion', [
    p(`Take ${m`n`} steps of ${m`\pm 1`} in one unit of time and shrink each to ${m`\pm 1/\sqrt n`}. After the ${m`k`}-th step, at time ${m`t = k/n`}, the walk has variance ${m`k/n = t`}, whatever ${m`n`} is: the scaling keeps the spread and lets the steps vanish.`),
    disp(`W_n(t) &= \\frac{1}{\\sqrt n}\\sum_{i=1}^{\\lfloor nt \\rfloor} (\\pm 1) \\\\ &\\to W(t) \\sim N(0, t)`),
    el('p', { class: 'small', html: 'How to read the plots: each panel is one walk on the time interval [0, 1], with 10, 100 and 1 000 steps. The vertical axis is the same in the three.' }),
    el('div', { class: 'cols three' }, walks.map((w, i) => figure(plot({
      x: { min: 0, max: 1, title: 'time t' }, y: { min: lo, max: hi, title: 'W(t)' },
      layers: [
        { type: 'hline', at: 0, color: MUTED },
        i === 0 ? { type: 'step', points: w, color: BM, label: `n = ${ns[i]}`, hover: false } : { type: 'line', points: w, color: BM, label: `n = ${ns[i]}`, hover: false },
      ],
      width: 320, height: 200, label: `one random walk of ${ns[i]} steps of size 1/√${ns[i]} on [0, 1]`,
    }), `${m`n = ${ns[i]}`}: steps of ${m`\pm ${+(1 / Math.sqrt(ns[i])).toFixed(3)}`}, ends at ${f2(w[ns[i]][1])}.`))),
    result(`The three walks are made of steps from 0.32 down to 0.032, yet they look alike: the same spread, no slope, rough at every scale. That limit, the same whatever the steps were, is Brownian motion (Donsker's theorem, a CLT for whole paths) ${T}.`),
    explain([
      `The ${m`\sqrt n`} is the only scaling that works. Divide by ${m`n`} instead and the walk flattens to 0 (the law of large numbers, hw04); do not divide and it leaves the picture (it spreads like ${m`\sqrt n`}, the envelope of hw08). In between, ${m`\sqrt n`} is the CLT's scale.`,
      `The coin does not matter: any steps with mean 0 and variance 1 give the same limit. This is why the dock can switch the shocks between Gaussian and coin flips and the processes below hardly change.`,
    ]),
  ]);
}

/* ---------- 3 · the three processes on the same shocks, one path animated ---------- */

const anim = { key: null, node: null, timer: null };
const stopAnim = () => { if (anim.timer) clearInterval(anim.timer); anim.timer = null; };

function pathsCard(run, v, key) {
  if (anim.key === key && anim.node) return anim.node;   // a redraw elsewhere must not restart it
  stopAnim();
  const t = run.t, N = t.length, Tend = v.T;
  const g = gbmMoments(v, Tend), o = ouMoments(v, Tend);
  const sh = run.shown;
  // one vertical axis for the three, so the spreads compare; GBM's rare huge paths are clipped at its 97.5 % quantile
  const flat = (arrs) => arrs.flatMap((a) => Array.from(a));
  const gCap = Math.exp(g.logMean + 1.96 * g.logSd);
  const lo = Math.min(...flat(sh.bm), ...flat(sh.ou), 0);
  const hi = Math.max(...flat(sh.bm), ...flat(sh.ou), Math.min(Math.max(...flat(sh.gbm)), gCap), v.m) * 1.05;
  const others = (arrs) => arrs.slice(1).map((a) => pathPoints(t, a, 150));
  const bundles = { bm: others(sh.bm), gbm: others(sh.gbm), ou: others(sh.ou) };
  const full = { bm: pathPoints(t, sh.bm[0]), gbm: pathPoints(t, sh.gbm[0]), ou: pathPoints(t, sh.ou[0]) };
  const guides = {
    bm: [{ type: 'line', points: [[0, v.x0], [Tend, v.x0]], color: MUTED, dash: true, label: 'start x₀', hover: false }],
    gbm: [
      { type: 'line', points: curve((s) => gbmMoments(v, s).mean, 0, Tend, 80), color: MUTED, dash: true, label: 'mean', hover: false },
      { type: 'line', points: curve((s) => gbmMoments(v, s).median, 0, Tend, 80), color: MUTED, dash: '2 3', label: 'median', hover: false },
    ],
    ou: [{ type: 'line', points: curve((s) => ouMoments(v, s).mean, 0, Tend, 80), color: MUTED, dash: true, label: 'mean', hover: false }],
  };
  const NAME = { bm: 'Brownian motion', gbm: 'GBM', ou: 'OU' }, COL = { bm: BM, gbm: GBM, ou: OU };
  const charts = { bm: el('div'), gbm: el('div'), ou: el('div') };
  let clock = Tend;
  const status = el('p', { class: 'small anim-status', role: 'status' });
  const play = el('button', { type: 'button', class: 'primary' });
  const draw = () => {
    const k = Math.min(N - 1, Math.round(clock / DT));
    for (const kind of ['bm', 'gbm', 'ou']) {
      const upTo = full[kind].filter(([s]) => s <= clock + 1e-9);
      charts[kind].replaceChildren(plot({
        x: { min: 0, max: Tend, title: 'time t' }, y: { min: lo, max: hi, title: NAME[kind] },
        layers: [
          { type: 'paths', paths: bundles[kind], color: COL[kind] },
          ...guides[kind],
          { type: 'line', points: upTo, color: kind === 'bm' ? 'var(--ink)' : COL[kind], label: 'the highlighted path', hover: false },
          ...(clock < Tend ? [{ type: 'vline', at: clock, dash: true, color: MUTED }] : []),
        ],
        width: 340, height: 230, label: `${NAME[kind]}: 20 paths on the same shocks as the other two panels, one highlighted`,
      }));
    }
    status.innerHTML = `${m`t = ${f2(t[k])}`} · ${m`B = ${f2(sh.bm[0][k])}`} · ${m`S = ${f2(sh.gbm[0][k])}`} · ${m`X = ${f2(sh.ou[0][k])}`}`;
    play.textContent = anim.timer ? '❚❚ Pause' : clock >= Tend ? '▶ Play from the start' : '▶ Play';
  };
  const tick = () => { clock = Math.min(Tend, clock + Tend / 200); if (clock >= Tend) stopAnim(); draw(); };
  play.addEventListener('click', () => {
    if (anim.timer) { stopAnim(); draw(); return; }
    if (clock >= Tend) clock = 0;
    anim.timer = setInterval(tick, 50);
    draw();
  });
  draw();
  const ends = (kind) => { const e = sh[kind].map((a) => a[N - 1]); return [Math.min(...e), Math.max(...e)]; };
  const [gl, gh] = ends('gbm'), [ol, oh] = ends('ou'), [bl, bh] = ends('bm');
  const node = card('The three processes on the same shocks', [
    p(`Twenty paths of each process, all driven by the same ${m`Z_k`}: the ${m`j`}-th path of each panel saw exactly the same shocks. One path is drawn darker in all three; press Play to watch it grow.`),
    el('p', { class: 'small', html: 'How to read the plots: the three panels share the vertical axis. Faint lines are the other 19 paths; grey dashed lines are the exact mean of each process (for GBM also the median, dotted). Hover a faint path to light it up.' }),
    el('div', { class: 'row' }, [play]), status,
    el('div', { class: 'cols three' }, [charts.bm, charts.gbm, charts.ou]),
    legend([['line', 'var(--ink)', 'Brownian motion'], ['line', GBM, 'GBM'], ['line', OU, 'OU'], ['dash', MUTED, 'exact mean'], ['dash', MUTED, 'GBM median (dotted)']]),
    result(`Same shocks, different fates. At ${m`T = ${Tend}`} the 20 Brownian paths end between ${f2(bl)} and ${f2(bh)}, the GBM paths between <strong>${f2(gl)} and ${f2(gh)}</strong> (a spread that keeps growing with the level), the OU paths between <strong>${f2(ol)} and ${f2(oh)}</strong>, held near ${m`m = ${v.m}`} ${MEAS}. GBM's mean is ${f2(g.mean)}, its median only ${f2(g.median)}; OU's mean is ${f2(o.mean)}.`),
    explain([
      `Follow the highlighted path: when the Brownian path jumps up, GBM and OU jump up too, at the same instant, because the shock is the same. What differs is the size of the jump (GBM's is proportional to its level) and what happens next (OU drifts back towards ${m`m`}, the other two do not).`,
      `GBM's mean and median part ways: a few paths grow very large and pull the mean up, while most paths stay below it. ${link('compare.html', 'Comparing the paths')} measures this on ${nice(v.paths)} paths.`,
    ]),
  ]);
  anim.key = key; anim.node = node;
  return node;
}

startPage({
  shell: hw11Shell('processes.html'),
  sticky: STICKY,
  memory: MEMORY,
  preserve: true,
  render: (api) => {
    const inputs = readInputs(api.state), v = readProcess(api.state);
    const error = inputs.error ?? v.error;
    dock({ ...inputs, error }, api.update, OWN, v);
    if (error) { stopAnim(); anim.key = null; return [rejected(error)]; }
    const run = runFor(inputs.seed, v), key = JSON.stringify([inputs.seed, v]);
    const g = gbmMoments(v, v.T), o = ouMoments(v, v.T);
    return [
      abstract({
        question: 'How does the random walk of hw04 become Geometric Brownian Motion and a mean-reverting process, and how do their paths differ when the shocks are the same?',
        findings: [
          `<strong>The walk becomes Brownian motion</strong> when its steps shrink to ${m`\pm 1/\sqrt n`}: the variance at time ${m`t`} stays ${m`t`} and the path looks the same at every ${m`n`}.`,
          `<strong>One line changes</strong>: GBM multiplies each shock by its level, ${m`dS = \mu S\,dt + \sigma S\,dW`}; OU adds a pull, ${m`dX = \theta(m - X)\,dt + \sigma\,dW`}. The simulation uses their exact one-step laws, with the same ${m`Z`} in all three.`,
          `<strong>GBM</strong> stays positive and fans out: at ${m`T = ${v.T}`} its mean is ${f2(g.mean)} but its median ${f2(g.median)}.`,
          `<strong>OU</strong> is held near ${m`m = ${v.m}`}: mean ${f2(o.mean)}, spread ${m`\sigma/\sqrt{2\theta} = ${f2(Math.sqrt(o.stationaryVariance))}`} for ever.`,
        ],
        sections: [['theory', 'Three processes, one loop'], ['walk', 'From the walk to Brownian motion'], ['paths', 'The three processes on the same shocks']],
      }),
      anchor('theory', theoryCard(v)), anchor('walk', walkCard(inputs.seed)), anchor('paths', pathsCard(run, v, key)),
    ];
  },
});
