/* nature-page.js — the three exercises outside the classroom, in six short cards: Einstein's √t law and
   Perrin's five measurements of Avogadro's number (1926 Nobel lecture); a bead held by an optical trap,
   which is an Ornstein–Uhlenbeck process whose variance gives the trap's stiffness (Neuman and Block 2004);
   Hasselmann's ocean, which integrates the weather the way a grain integrates molecular kicks (1976);
   growth in a random environment, where the mean grows and the typical path shrinks (Lewontin and Cohen
   1969); Clarke's flying bombs on 576 squares of south London, a multinomial with a Poisson limit (1946);
   and Chebyshev's concentration, which keeps a gas spread out and puts a high-dimensional Gaussian on a
   thin shell. Sources checked in December 2026 (docs/plans/hw11.md). No dock: the published data are
   fixed, and the simulated numbers use the default seed. */

import { el, pageLink } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { m } from '../../../assets/js/ui/math.js';
import { plot, curve } from '../../../assets/js/ui/plot.js';
import { SeededRng } from '../../../assets/js/core/rng.js';
import { normal } from '../../../assets/js/core/samplers.js';
import { poissonPmf, binomialPmf, chiSquare, gammaQ, lnGamma } from '../../../assets/js/core/stats.js';
import { normCdf } from '../../../assets/js/core/numeric.js';
import { nice } from '../../../assets/js/ui/format.js';

import { simulate } from '../core/processes.js';
import { DEFAULTS } from './inputs.js';
import { legend, symbols, evidenceHtml, abstract, anchor, figure, card, p, disp, result, GBM, SIM, THEORY, INK, MUTED } from './widgets.js';
import { hw11Shell, PAGES, STICKY, MEMORY } from './shell.js';

const T = evidenceHtml('T'), S = evidenceHtml('S'), MEAS = evidenceHtml('M');
const link = (href, text) => pageLink(PAGES, href, text);
const f1 = (v) => v.toFixed(1), f2 = (v) => v.toFixed(2), f3 = (v) => v.toFixed(3);
const pct = (x) => `${(100 * x).toFixed(1)} %`;

/* ---------- 1 · Einstein and Perrin ---------- */

/* Perrin, Nobel lecture of 11 December 1926, "Discontinuous structure of matter": his summary of
   Avogadro's number from emulsions, in units of 10²², as printed; the translational range 55–72 is
   the spread of the measurements with other grains and liquids, also as printed. */
const PERRIN = [
  { v: 68, what: 'height distribution of an emulsion (like a gas)' },
  { v: 62, what: 'compressibility of an emulsion (like a liquid)' },
  { v: 60, what: 'fluctuations in concentrated emulsions' },
  { v: 64, what: 'translational Brownian movement', lo: 55, hi: 72 },
  { v: 65, what: 'rotational Brownian movement' },
];
const AVOGADRO = 60.2214076;   // today's value in units of 10²², exact since the 2019 SI

function perrinChart() {
  const chart = plot({
    x: { min: 0.5, max: 5.5, ticks: [1, 2, 3, 4, 5], format: (v) => String(v), title: 'method (see the list below)' },
    y: { min: 52, max: 74, title: 'N (× 10²²)' },
    layers: [
      { type: 'hline', at: AVOGADRO, color: THEORY, text: 'today: 60.22' },
      { type: 'hline', at: 64, color: MUTED, dash: true, text: 'Perrin’s average: 64', anchor: 'start' },
      { type: 'points', points: PERRIN.map((r, i) => [i + 1, r.v]), err: [[4, 55, 72]], color: INK, r: 5, label: 'Perrin' },
    ],
    width: 560, height: 250,
    label: 'Perrin’s five values of Avogadro’s number, 60 to 68 times 10 to the 22, against today’s 60.22',
  });
  return el('div', {}, [
    figure(chart, 'The five values from Perrin’s summary; the bar on method 4 is the range his collaborators found with other grains and liquids.'),
    legend([['dot', INK, 'Perrin’s value'], ['line', THEORY, 'today’s value, 60.22 × 10²²'], ['dash', MUTED, 'Perrin’s “crude average”, 64 × 10²²']]),
    el('ol', { class: 'steps small' }, PERRIN.map((r) => el('li', { text: r.what }))),
  ]);
}

/* ---------- 2 · a bead in an optical trap ---------- */

/* Neuman and Block (2004), Fig. 10: a 0.5 µm polystyrene bead, roll-off frequency 2.43 kHz, stiffness
   0.08 pN/nm. Room temperature 22 °C gives k_B·T = 4.07 pN·nm. Units here: nm and µs. */
const TRAP = { f0: 2430, alpha: 0.08, kT: 1.380649e-23 * 295.15 * 1e21 };

/** An overdamped bead in a harmonic trap: OU with m = 0, θ = α/β = 2π f₀, stationary variance kT/α.
 *  Exact steps of length dt (µs), started from the stationary law. */
function beadPath(rng, steps, dt) {
  const theta = 2 * Math.PI * TRAP.f0 * 1e-6, sd = Math.sqrt(TRAP.kT / TRAP.alpha);
  const a = Math.exp(-theta * dt), s = sd * Math.sqrt(1 - a * a);
  const x = new Float64Array(steps + 1);
  x[0] = sd * normal(rng);
  for (let k = 1; k <= steps; k++) x[k] = a * x[k - 1] + s * normal(rng);
  return { x, theta, sd };
}

function trap() {
  const rng = new SeededRng(DEFAULTS.seed);
  const show = beadPath(rng, 1000, 2);                // 2 ms seen every 2 µs
  const record = beadPath(rng, 100000, 10).x;         // 1 s sampled at 100 kHz, for the calibration
  let s2 = 0;
  for (const v of record) s2 += v * v;
  const variance = s2 / record.length, alphaHat = TRAP.kT / variance;
  const sd = show.sd;
  const chart = plot({
    x: { min: 0, max: 2000, title: 'time (µs)' }, y: { min: -26, max: 26, title: 'position (nm)' },
    layers: [
      { type: 'hline', at: 0, color: MUTED },
      { type: 'hline', at: sd, color: THEORY, dash: true }, { type: 'hline', at: -sd, color: THEORY, dash: true },
      { type: 'hline', at: 2 * sd, color: THEORY, dash: '2 3' }, { type: 'hline', at: -2 * sd, color: THEORY, dash: '2 3' },
      { type: 'line', points: Array.from(show.x, (v, k) => [2 * k, v]), color: SIM, label: 'bead' },
    ],
    width: 560, height: 250,
    label: `A simulated bead in a trap of stiffness 0.08 pN/nm: it jitters around the centre with standard deviation ${f1(sd)} nm`,
  });
  return { variance, alphaHat, sd, theta: show.theta, node: el('div', {}, [
    figure(chart, `Two milliseconds of a simulated bead with the trap of Neuman and Block’s Fig. 10, drawn with the exact OU step from the ${link('processes.html', 'GBM and OU')} page.`),
    legend([['line', SIM, 'bead position'], ['dash', THEORY, `±1 and ±2 standard deviations (${f1(sd)} nm each)`]]),
  ]) };
}

/* ---------- 4 · growth in a noisy world ---------- */

function growthChart(mu) {
  const crit = Math.sqrt(2 * mu);
  const chart = plot({
    x: { min: 0, max: 1, title: 'volatility σ' }, y: { min: -0.36, max: 0.22, title: 'growth rate per unit time' },
    layers: [
      { type: 'hline', at: 0, color: MUTED },
      { type: 'line', points: [[0, mu], [1, mu]], color: MUTED, dash: true, label: 'mean' },
      { type: 'line', points: curve((s) => mu - s * s / 2, 0, 1, 100), color: GBM, label: 'median' },
      { type: 'vline', at: crit, color: MUTED, dash: '2 3', text: `σ = ${f2(crit)}` },
      { type: 'points', points: [[0.4, mu - 0.08], [0.6, mu - 0.18]], color: INK, r: 4.5, label: 'σ = 0.4 and 0.6' },
    ],
    width: 560, height: 250,
    label: `GBM with μ = ${mu}: the mean grows at rate μ whatever σ, the median at μ − σ²/2, which is negative beyond σ = ${f2(crit)}`,
  });
  return el('div', {}, [
    figure(chart, `μ = ${mu} as in the dock’s default; the dots are the default σ = 0.4 and the σ = 0.6 measured below.`),
    legend([['dash', MUTED, 'growth rate of the mean, μ'], ['line', GBM, 'growth rate of the median (and of almost every path), μ − σ²/2']]),
  ]);
}

function growth() {
  const v = { ...DEFAULTS.process, sigma: 0.6 };
  const r = simulate({ seed: DEFAULTS.seed, ...v });
  const fin = [...r.final.gbm].sort((a, b) => a - b);
  const n = fin.length, below = fin.filter((s) => s < v.x0).length / n;
  const drift = v.mu - v.sigma ** 2 / 2;
  return {
    v, below, mean: r.gbm.mean[r.gbm.mean.length - 1], median: fin[Math.floor(n / 2)],
    exactMean: v.x0 * Math.exp(v.mu * v.T), exactMedian: v.x0 * Math.exp(drift * v.T),
    exactBelow: normCdf(-drift * Math.sqrt(v.T) / v.sigma), n,
  };
}

/* ---------- 5 · flying bombs on south London ---------- */

/* Clarke, J. Inst. Actuaries 72 (1946), p. 481: 576 squares of ¼ km², 537 bombs; the number of squares
   with 0, 1, 2, 3, 4 and "5 and over" hits, and Clarke's expected (Poisson) column, as printed. */
const CLARKE = { actual: [229, 211, 93, 35, 7, 1], printed: [226.74, 211.39, 98.54, 30.62, 7.14, 1.57], squares: 576, bombs: 537 };

function clarke() {
  const { actual, squares: N, bombs: H } = CLARKE, mu = H / N;
  const expected = [0, 1, 2, 3, 4].map((k) => N * poissonPmf(k, mu));
  expected.push(N - expected.reduce((s, e) => s + e, 0));
  const chi = chiSquare(actual, expected).stat, p4 = gammaQ(2, chi / 2);   // 6 classes − 1 − 1 estimated mean = 4 df
  let tv = 0;
  for (let k = 0; k <= H; k++) tv += Math.abs(binomialPmf(H, k, 1 / N) - poissonPmf(k, mu));
  tv /= 2;
  const chart = plot({
    x: { min: -0.6, max: 5.6, ticks: [0, 1, 2, 3, 4, 5], format: (v) => (v === 5 ? '5+' : String(v)), title: 'flying bombs in one square of ¼ km²' },
    y: { min: 0, max: 250, title: 'squares' },
    layers: [
      { type: 'bars', bars: actual.map((o, k) => [k - 0.4, k + 0.4, o]), color: SIM, label: 'counted' },
      { type: 'points', points: expected.map((e, k) => [k, e]), color: THEORY, r: 4.5, label: 'Poisson' },
    ],
    width: 560, height: 250,
    label: 'Clarke’s 576 squares of south London: the number with 0 to 5 or more flying bombs against 576 times the Poisson probability with mean 537/576',
  });
  return { mu, expected, chi, p4, tv, node: el('div', {}, [
    figure(chart, `The bars are Clarke’s counts as published; the dots are ${m`576 \cdot P(N = k)`} for a Poisson law with mean ${m`537/576`}, recomputed here (the last dot is “5 and over”).`),
    legend([['bar', SIM, 'squares with k hits (Clarke 1946)'], ['dot', THEORY, `Poisson with mean ${f3(mu)}, computed here`]]),
  ]) };
}

/* ---------- 6 · concentration ---------- */

/** Density of |X|/√d for X standard normal in d dimensions (a chi law with d degrees of freedom, rescaled). */
function shellPdf(d) {
  const c = 0.5 * Math.log(d) - (d / 2 - 1) * Math.LN2 - lnGamma(d / 2);
  return (u) => (u <= 0 ? 0 : Math.exp(c + (d - 1) * Math.log(Math.sqrt(d) * u) - d * u * u / 2));
}

function shellChart() {
  const D = [[2, 'var(--m1)'], [10, 'var(--m3)'], [100, 'var(--m5)'], [1000, INK]];
  const chart = plot({
    x: { min: 0, max: 2, title: 'distance from the centre ÷ √d' }, y: { min: 0, max: 19, title: 'density' },
    layers: D.map(([d, c]) => ({ type: 'line', points: curve(shellPdf(d), 0.001, 2, 400), color: c, label: `d = ${d}` })),
    width: 560, height: 250,
    label: 'The distance of a standard Gaussian point from the centre, divided by the square root of the dimension, for d = 2, 10, 100 and 1000: the law narrows around 1',
  });
  return el('div', {}, [
    figure(chart, 'Exact densities (the chi law), not a simulation. The peak for d = 1000 is about 18 high and 0.045 wide.'),
    legend(D.map(([d, c]) => ['line', c, `d = ${d}`])),
  ]);
}

startPage({
  shell: hw11Shell('nature.html'),
  sticky: STICKY,
  memory: MEMORY,
  render: () => {
    const tr = trap(), gr = growth(), cl = clarke();
    const air = 101325 / (1.380649e-23 * 293.15);   // molecules per m³ at 1 atm and 20 °C, n = p/(k_B T)
    return [
      abstract({
        question: 'Where do Brownian motion, mean reversion, the Poisson limit and Chebyshev’s inequality appear in nature, in the universe and in geometry?',
        findings: [
          `<strong>The √t law weighed atoms.</strong> Einstein turned the spread of a grain in water into a formula containing Avogadro’s number; Perrin measured it five ways and found 60 to 68 × 10²², against today’s 60.22 × 10²².`,
          `<strong>A trapped bead is an OU process.</strong> The trap is the pull θ, heat is the noise, and the plateau σ²/2θ becomes ${m`k_BT/\alpha`}: measuring the jitter measures the trap.`,
          `<strong>The ocean is the weather’s integral.</strong> Hasselmann’s climate model is Brownian motion with a pull back: without it, climate would wander like √t.`,
          `<strong>Noise slows growth.</strong> A population’s mean can grow while almost every path shrinks, because the typical growth rate is ${m`\mu - \sigma^2/2`}.`,
          `<strong>Bombs fell like a multinomial.</strong> 537 V-1s on 576 squares of south London match the Poisson law (${m`\chi^2 = ${f2(cl.chi)}`}): no clusters.`,
          `<strong>Chebyshev makes the world predictable.</strong> It keeps the air spread evenly through a room, and it puts almost every point of a high-dimensional Gaussian on a thin shell.`,
        ],
        sections: [['perrin', 'Einstein and Perrin'], ['trap', 'A bead in a light trap'], ['ocean', 'The ocean and the weather'], ['growth', 'Growth in a noisy world'], ['bombs', 'Flying bombs'], ['shell', 'Concentration']],
      }),

      anchor('perrin', card('Einstein and Perrin: the √t law weighs atoms', [
        p(`In 1905 Einstein explained why a microscopic grain in water never stops moving: it is kicked from every side by molecules too small to see. Each kick is a tiny random step, so the grain performs the random walk that the ${link('processes.html', 'GBM and OU')} page rescales into Brownian motion, and its spread grows like ${m`\sqrt{t}`}. Perrin, in his Nobel lecture, puts it this way: “the mean horizontal displacement of a grain is doubled when the duration of the displacement is quadrupled” ${S}. Einstein’s formula, as Perrin quotes it, is ${T}`),
        disp('\\langle x^2 \\rangle = 2Dt, \\qquad D = \\frac{RT}{N} \\cdot \\frac{1}{6\\pi a \\eta}'),
        symbols([
          ['\\langle x^2 \\rangle', 'the mean square displacement along one axis after a time t'],
          ['D', 'the diffusion coefficient, half the rate at which the mean square grows'],
          ['R,\\ T', 'the gas constant and the absolute temperature'],
          ['N', 'Avogadro’s number: the molecules in a gram-molecule, the one unknown'],
          ['a,\\ \\eta', 'the radius of the grain and the viscosity of the liquid'],
        ]),
        p(`Everything in the formula can be measured under a microscope except ${m`N`}. So measuring how fast the mean square grows <em>counts molecules</em>. Perrin spent months sorting grains of gamboge by size, keeping a fraction “with a diameter of approximately three-quarters of a thousandth of a millimetre” ${S}, and measured ${m`N`} in five independent ways:`),
        perrinChart(),
        p(`<strong>How precise can such a measurement be?</strong> ${T} Each value comes from an average of squared displacements. For a normal displacement ${m`\mathrm{Var}(x^2) = 2\sigma^4`}, so an average of ${m`n`} of them has a relative standard error ${m`\sqrt{2/n}`}. For the rotation, Perrin reports “approximately 200” measurements ${S}: ${m`\sqrt{2/200} = 10\%`}. By ${link('inequalities.html', 'Chebyshev')}, a result more than two standard errors off happens at most a quarter of the time. His 65 is 8 % above today’s value.`),
        result(`Five methods resting on different physics gave 60 to 68 × 10²², averaging 64 × 10²². Today’s value is 60.22 × 10²². Perrin headed the section that lists them “The molecular reality” ${S}, and received the 1926 Nobel Prize for this work.`),
      ])),

      anchor('trap', card('A bead in a beam of light: the Ornstein–Uhlenbeck process in the lab', [
        p(`Optical tweezers hold a microscopic bead in the focus of a laser. For small displacements “the optical trap acts as Hookean spring” ${S} (Neuman and Block 2004): it pulls back with force ${m`-\alpha x`}, where ${m`\alpha`} is the stiffness. The water around the bead adds friction ${m`\beta`} and thermal kicks. A bead this small has negligible inertia, so friction balances the other two forces. Dividing by ${m`\beta`} gives exactly the OU equation of this homework, with level ${m`m = 0`} ${T}:`),
        disp('dX = -\\frac{\\alpha}{\\beta}\\, X\\, dt + \\sqrt{\\frac{2k_BT}{\\beta}}\\, dW \\\\ &\\theta = \\frac{\\alpha}{\\beta}, \\qquad \\sigma^2 = \\frac{2k_BT}{\\beta}'),
        symbols([
          ['X', 'the bead’s distance from the centre of the trap'],
          ['\\alpha', 'the trap stiffness (force per unit of displacement)'],
          ['\\beta', 'the drag coefficient of the bead in water'],
          ['k_BT', 'Boltzmann’s constant times the temperature: the energy of the thermal kicks'],
        ]),
        p(`The ${link('compare.html', 'Comparing the paths')} page showed that OU’s variance settles at ${m`\sigma^2/2\theta`}. Here the drag cancels:`),
        disp('\\mathrm{Var}\\, X = \\frac{\\sigma^2}{2\\theta} = \\frac{2k_BT/\\beta}{2\\alpha/\\beta} = \\frac{k_BT}{\\alpha}'),
        p(`This is the equipartition formula Neuman and Block use to calibrate a trap, ${m`\frac{1}{2}k_BT = \frac{1}{2}\alpha\langle x^2 \rangle`} ${S}: “by measuring the positional variance of a trapped object, the stiffness can be determined.” The pull also sets the memory. The bead forgets where it was at rate ${m`\theta = \alpha/\beta`}, and its spectrum rolls off at ${m`f_0 = \alpha/(2\pi\beta) = \theta/2\pi`} ${S}.`),
        tr.node,
        p(`Their Fig. 10 shows a 0.5 µm bead with ${m`f_0 = 2.43`} kHz and ${m`\alpha = 0.08`} pN/nm ${S}. In OU terms ${T}: ${m`\theta = 2\pi f_0 \approx ${String(Math.round(tr.theta * 1e4) * 100).replace(/(\d+)(\d{3})$/, '$1\\,$2')}`} per second, so the bead forgets its position in about ${m`1/\theta = ${Math.round(1 / tr.theta)}`} µs, and at room temperature (${m`k_BT = ${f2(TRAP.kT)}`} pN·nm) its standard deviation is ${m`\sqrt{k_BT/\alpha} = ${f1(tr.sd)}`} nm. Calibrating the simulated trap the way the lab does, from one second of positions sampled at 100 kHz ${MEAS}: variance ${f1(tr.variance)} nm², so ${m`\hat\alpha = k_BT/\mathrm{Var} = ${f3(tr.alphaHat)}`} pN/nm against the true 0.080.`),
        result(`The two numbers of an OU process are physical here: ${m`\theta`} is the spring over the friction, and the plateau ${m`\sigma^2/2\theta`} is temperature over stiffness. The process is named after Uhlenbeck and Ornstein’s 1930 paper “On the theory of the Brownian motion” ${S}.`),
      ])),

      anchor('ocean', card('The ocean and the weather: Hasselmann’s random walk with a pull back', [
        p(`Why does climate vary from year to year with no change in the Sun? In 1976 Klaus Hasselmann proposed that the slow parts of the Earth (the ocean, the ice, the vegetation) add up the fast, random forcing of the weather ${S}. Weather changes in “a few days”; the climate variables respond over “several months, years or longer”. The paper makes the analogy itself: the climate system “exhibits the same random-walk response characteristics as large particles” in Brownian motion ${S}.`),
        p(`This is the progression of the first two pages of this homework, one scale up ${T}:`),
        disp('\\text{no feedback: } dY = \\sigma\\, dW \\\\ &\\Rightarrow\\ \\mathrm{sd}\\, Y(t) = \\sigma\\sqrt{t} \\\\ \\text{feedback: } dY = -\\theta Y\\, dt + \\sigma\\, dW \\\\ &\\Rightarrow\\ \\mathrm{Var}\\, Y \\to \\frac{\\sigma^2}{2\\theta}'),
        p(`Without feedback, Hasselmann writes, the r.m.s. climate variations “increase as the square root of time” ${S}. Applied to the ice sheets, the pure random walk would produce changes as large as an ice age within about a century, so a stabilising pull must exist. With linear feedback the climate settles into a stationary normal law, a first-order Markov process ${S}: OU, under another name. Its spectrum is “red”: flat at slow frequencies and falling like ${m`1/\omega^2`} at fast ones, “in qualitative agreement with observations” ${S}.`),
        p(`The memory of the ${link('compare.html', 'Comparing the paths')} page is the point. Hasselmann’s example is the temperature of the sea surface: the weather that drives it can be described from “a few weeks” of data, while the response it produces lasts “of the order of several months” ${S}. Fast forgetting in the forcing, slow forgetting in the response: a random sequence of storms leaves slow, persistent anomalies.`),
        result(`Hasselmann shared the 2021 Nobel Prize in Physics “for the physical modelling of Earth’s climate, quantifying variability and reliably predicting global warming” ${S}. The model at its root is the OU process of this homework.`),
      ])),

      anchor('growth', card('Growth in a noisy world: the mean grows, the typical path shrinks', [
        p(`A population that multiplies by a random factor each generation is a discrete GBM. Lewontin and Cohen (1969) showed that its logarithm becomes normally distributed, and that “even though the expectation of population size may grow infinitely large with time”, “the probability of extinction may approach unity” ${S}. The reason is the gap between the arithmetic and the geometric mean of the growth rates. The <a href="../hw08/nature.html">coin game of hw08</a> (×1.5 or ×0.6, mean +5 % a round, typical −5 %) is the same effect with two outcomes.`),
        p(`In continuous time the ${link('compare.html', 'Comparing the paths')} page gives both rates ${T}: the mean ${m`\mathrm{E}S(t) = S_0 e^{\mu t}`} grows at rate ${m`\mu`}, but ${m`\ln S(t)`} drifts at ${m`\mu - \sigma^2/2`}, so the median and almost every single path grow at that rate. Noise subtracts ${m`\sigma^2/2`}, and past ${m`\sigma = \sqrt{2\mu}`} the typical path shrinks while the mean still grows:`),
        growthChart(gr.v.mu),
        p(`Measured on ${nice(gr.n)} paths with ${m`\mu = 0.15`}, ${m`\sigma = 0.6`}, ${m`T = 5`} (seed ${DEFAULTS.seed}) ${MEAS}: the mean ends at ${f2(gr.mean)} (exact ${f2(gr.exactMean)}), the median at ${f2(gr.median)} (exact ${f2(gr.exactMedian)}). <strong>${pct(gr.below)}</strong> of the paths end below where they started (exact ${pct(gr.exactBelow)}). A few large paths carry the mean. Set ${m`\sigma = 0.6`} in the dock of the ${link('processes.html', 'GBM and OU')} page to watch it.`),
        result(`In a random environment, the arithmetic mean describes the population average and the geometric mean describes the fate of a single lineage. The two differ by ${m`\sigma^2/2`}, so variability alone can drive a population with positive mean growth toward extinction.`),
      ])),

      anchor('bombs', card('Flying bombs on south London: the Poisson limit in the field', [
        p(`During the flying-bomb attack on London in the Second World War, “frequent assertions were made” that the hits came in clusters. R. D. Clarke, an actuary of the Prudential, tested the claim ${S}. He took 144 km² of south London, divided it into <strong>576</strong> squares of ¼ km², and counted the <strong>537</strong> bombs that fell there.`),
        p(`If every bomb falls independently, each lands in a given square with probability ${m`1/576`}, and the counts of the 576 squares are multinomial with ${m`n = 537`} trials. That is the setting of ${link('poisson-limit.html', 'The Poisson limit')} page: many trials, each category rare, so the count in one square is ${m`\text{Binomial}(537, 1/576)`}, practically ${m`\text{Poisson}(537/576 = ${f3(cl.mu)})`} (their exact distance is ${m`d_{TV} = ${cl.tv.toFixed(4)}`}) ${T}.`),
        cl.node,
        p(`The expected counts recomputed here match Clarke’s column to the last printed digit. Pearson’s chi-square test gives ${m`\chi^2 = ${f2(cl.chi)}`} on 4 degrees of freedom, ${m`P = ${f2(cl.p4)}`} ${MEAS}, the 1.17 and .88 of the paper ${S}. Clustering would have shown as too many empty squares and too many crowded ones, with a gap in between. Clarke: “The closeness of fit which in fact appears lends no support to the clustering hypothesis.”`),
        result(`Within the area, the bombs fell like independent random points: aimed at London, not at a particular square. The clusters people saw are what pure chance produces: by the Poisson law, about ${Math.round(cl.expected[3] + cl.expected[4] + cl.expected[5])} of the 576 squares should get three or more hits.`),
      ])),

      anchor('shell', card('Concentration: a gas fills its room, and a Gaussian cloud is a thin shell', [
        p(`<strong>The air in a room</strong> ${T}. Put ${m`N`} molecules in a box, each independently in the left half with probability ${m`1/2`}. The share ${m`L/N`} in the left half has mean ${m`1/2`} and variance ${m`1/(4N)`}, so ${link('inequalities.html', 'Chebyshev')} gives`),
        disp('P\\Big(\\Big|\\frac{L}{N} - \\frac{1}{2}\\Big| \\ge \\varepsilon\\Big) \\le \\frac{1}{4N\\varepsilon^2}'),
        p(`At 20 °C and 1 atm a cubic metre of air holds ${m`N = p/k_BT \approx ${(air / 1e25).toFixed(1)} \times 10^{25}`} molecules. Even an imbalance of one part in a million, ${m`\varepsilon = 10^{-6}`}, has probability at most ${m`${(1 / (4 * air * 1e-12) * 1e14).toFixed(1)} \times 10^{-14}`}. The true probability is smaller still, but the cruder bound already shows why a gas never gathers in one half: its fluctuations are of relative size ${m`1/\sqrt{N}`}. Matter made of ${m`10^{25}`} independent parts behaves deterministically.`),
        p(`<strong>A Gaussian in many dimensions</strong> ${T}. Take ${m`X = (X_1, \ldots, X_d)`} with independent standard normal coordinates. Its squared length ${m`|X|^2 = X_1^2 + \cdots + X_d^2`} has mean ${m`d`} and variance ${m`2d`}, so`),
        disp('P\\Big(\\Big|\\frac{|X|^2}{d} - 1\\Big| \\ge \\varepsilon\\Big) \\le \\frac{2}{d\\,\\varepsilon^2}'),
        p(`As ${m`d`} grows, the point lies with high probability near the sphere of radius ${m`\sqrt d`}, although the density is highest at the centre. The centre is a tiny region; the shell has almost all the volume.`),
        shellChart(),
        p(`The same is true of the ball itself: the share of its volume within radius ${m`1 - \varepsilon`} is ${m`(1-\varepsilon)^d`}. For ${m`d = 1000`} and ${m`\varepsilon = 1\%`} that is ${m`${(0.99 ** 1000 * 1e5).toFixed(1)} \times 10^{-5}`}: almost all of a 1000-dimensional ball lies within 1 % of its surface ${T}.`),
        result(`Chebyshev needs only a mean and a variance. For a sum of many independent parts, the variance grows like the number of parts and the mean like the number of parts too, so relative fluctuations shrink like ${m`1/\sqrt{N}`}. That is why a room of gas, a long sum of random steps and a high-dimensional cloud all look nearly certain.`),
      ])),

      p('Sources checked in December 2026: Perrin, Nobel lecture “Discontinuous structure of matter” (11 December 1926), read in full; Neuman and Block, “Optical trapping”, Rev. Sci. Instrum. 75, 2787 (2004), the calibration sections and Fig. 10; Hasselmann, “Stochastic climate models, Part I: Theory”, Tellus 28, 473–485 (1976), read in the original; Uhlenbeck and Ornstein, “On the theory of the Brownian motion”, Phys. Rev. 36, 823 (1930), catalogue record only; the 2021 Nobel Prize in Physics announcement; Lewontin and Cohen, “On population growth in a randomly varying environment”, PNAS 62, 1056–1060 (1969), the abstract; Clarke, “An application of the Poisson distribution”, J. Inst. Actuaries 72, 481 (1946), read in the original. Details in the project notes.', 'small muted'),
    ];
  },
});
