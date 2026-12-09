/* nature-page.js — the two exercises outside the classroom, in five short items: Rutherford and
   Geiger's α-particle counts (1910) against the Poisson law, random bits from the timing of
   radioactive decay (comparing two gaps), mix networks that use exponential delays to hide who sent
   what (Loopix), keystroke timing that leaks through SSH because its gaps are not memoryless (Song,
   Wagner, Tian 2001), and Galileo's falling-body data, where a parabola reaches R² = 0.99 and still
   has the wrong shape. Sources checked in December 2026 (docs/plans/hw10.md). No dock: the published
   data are fixed, and the one simulated number uses the default seed. */

import { el, pageLink } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { m } from '../../../assets/js/ui/math.js';
import { plot, curve } from '../../../assets/js/ui/plot.js';
import { SeededRng } from '../../../assets/js/core/rng.js';

import { poissonPmf, slottedGap } from '../core/poisson.js';
import { compareFits } from '../core/polyfit.js';
import { DEFAULTS } from './inputs.js';
import { legend, evidenceHtml, abstract, anchor, figure, card, p, disp, result, SIM, THEORY, LINE, PARA, INK, MUTED } from './widgets.js';
import { hw10Shell, PAGES, STICKY, MEMORY } from './shell.js';

const T = evidenceHtml('T'), S = evidenceHtml('S'), MEAS = evidenceHtml('M');
const link = (href, text) => pageLink(PAGES, href, text);
const f2 = (v) => v.toFixed(2), f3 = (v) => v.toFixed(3);
/** A small number as a × 10^e, for a formula. */
const sci = (v) => { const [a, e] = v.toExponential(2).split('e'); return `${a} \\times 10^{${Number(e)}}`; };

/* ---------- 1 · Rutherford and Geiger, 1910 ---------- */

/* Phil. Mag. S. 6, vol. 20, no. 118, p. 701: intervals of 1/8 minute holding k = 0 … 14 α particles
   (the "Sum" row), and the authors' "Theoretical values" row, both as printed. */
const RG = {
  observed: [57, 203, 383, 525, 532, 408, 273, 139, 45, 27, 10, 4, 0, 1, 1],
  printed: [54, 210, 407, 525, 508, 394, 254, 140, 68, 29, 11, 4, 1, 4, 1],
  particles: 10097, intervals: 2608,
};

function rutherford() {
  const { observed, intervals, particles } = RG;
  const mu = particles / intervals;
  const expected = observed.map((_, k) => intervals * poissonPmf(k, mu));
  let variance = 0;
  observed.forEach((o, k) => { variance += o * (k - mu) ** 2; });
  variance /= intervals;
  const chart = plot({
    x: { min: -0.6, max: 14.6, title: 'α particles in one interval of 7.5 s' }, y: { min: 0, max: 580, title: 'intervals' },
    layers: [
      { type: 'bars', bars: observed.map((o, k) => [k - 0.4, k + 0.4, o]), color: SIM, label: 'observed' },
      { type: 'points', points: expected.map((e, k) => [k, e]), color: THEORY, r: 4, label: 'Poisson' },
    ],
    width: 560, height: 260,
    label: `Rutherford and Geiger's 2608 intervals: the number holding k particles against 2608 times the Poisson probability with mean ${f2(mu)}`,
  });
  return { mu, variance, expected, node: el('div', {}, [
    figure(chart, `The bars are the counts as published; the dots are ${m`2608 \cdot P(N = k)`} for a Poisson law with the measured mean, recomputed here with the same formula as the ${link('arrivals.html', 'Arrival times')} page.`),
    legend([['bar', SIM, 'intervals with k particles (Rutherford and Geiger)'], ['dot', THEORY, `Poisson with mean ${f2(mu)}, computed here`]]),
  ]) };
}

/* ---------- 2 · random bits from two gaps ---------- */

/** Bits from pairs of simulated gaps, as HotBits makes them: 0 if the first gap is shorter, 1 if longer, equal pairs thrown away. */
function bitsFromGaps(pairs) {
  const rng = new SeededRng(DEFAULTS.seed);
  let ones = 0, zeros = 0, ties = 0;
  for (let i = 0; i < pairs; i++) {
    const a = slottedGap(rng, DEFAULTS.lambda), b = slottedGap(rng, DEFAULTS.lambda);
    if (a === b) ties++; else if (a < b) zeros++; else ones++;
  }
  return { ones, zeros, ties, share: ones / (ones + zeros) };
}

/* ---------- 5 · Galileo ---------- */

/* Ramsey and Schafer, The Statistical Sleuth, case 10.1: initial height and horizontal distance, in punti. */
const GALILEO = { h: [100, 200, 300, 450, 600, 800, 1000], d: [253, 337, 395, 451, 495, 534, 573] };

function galileo() {
  const c = compareFits(GALILEO.h, GALILEO.d);
  const lg = compareFits(GALILEO.h.map(Math.log), GALILEO.d.map(Math.log));
  const vertex = -c.quad.b / (2 * c.quad.c);
  const q = (x) => c.quad.a + c.quad.b * x + c.quad.c * x * x;
  const power = (x) => Math.exp(lg.line.a) * x ** lg.line.b;
  const xr = [0, 1600];
  const chart = plot({
    x: { min: xr[0], max: xr[1], title: 'initial height (punti)' }, y: { min: 150, max: 700, title: 'distance (punti)' },
    layers: [
      { type: 'line', points: xr.map((x) => [x, c.line.a + c.line.b * x]), color: LINE, label: 'line', hover: false },
      { type: 'line', points: curve(q, 0, 1000, 80), color: PARA, label: 'parabola' },
      { type: 'line', points: curve(q, 1000, xr[1], 60), color: PARA, dash: true, label: 'parabola, beyond the data', hover: false },
      { type: 'line', points: curve(power, 20, xr[1], 120), color: MUTED, dash: '2 3', label: 'power law', hover: false },
      { type: 'vline', at: vertex, color: PARA, dash: true },
      { type: 'points', points: GALILEO.h.map((x, i) => [x, GALILEO.d[i]]), color: INK, r: 4.5, label: 'Galileo' },
    ],
    width: 560, height: 280,
    label: `Galileo's seven heights and distances with the least-squares line, parabola and power law; the parabola turns down after height ${vertex.toFixed(0)}`,
  });
  return { c, lg, vertex, q, node: el('div', {}, [
    figure(chart, `The parabola is drawn solid over the data and dashed beyond; the vertical line is its top, at height ${vertex.toFixed(0)}.`),
    legend([['dot', INK, 'Galileo’s seven measurements'], ['line', LINE, `line, R² = ${f3(c.line.R2)}`], ['line', PARA, `parabola, R² = ${f3(c.quad.R2)}`], ['dash', MUTED, `power law d ∝ h^${f2(lg.line.b)}, R² = ${f3(lg.line.R2)} on log axes`]]),
  ]) };
}

startPage({
  shell: hw10Shell('nature.html'),
  sticky: STICKY,
  memory: MEMORY,
  render: () => {
    const rg = rutherford(), bits = bitsFromGaps(100000), gal = galileo();
    const pairs = bits.ones + bits.zeros + bits.ties;
    return [
      abstract({
        question: 'Where do Poisson arrivals and least-squares parabolas matter outside the classroom, in nature and in privacy?',
        findings: [
          `<strong>Radioactive decay is a Poisson process.</strong> Rutherford and Geiger’s 2608 intervals have mean ${f2(rg.mu)} and variance ${f2(rg.variance)}, and their counts follow the Poisson law.`,
          `<strong>Two gaps make a fair bit.</strong> Two independent exponential gaps are equally likely to come in either order, so comparing them gives a bit with probability exactly 1/2, whatever the rate. HotBits makes random numbers this way.`,
          `<strong>Memorylessness gives anonymity.</strong> When a mix network holds each message for an exponential time, a message that has waited longer is no more likely to leave next. The order of leaving then says nothing about the order of arrival.`,
          `<strong>Timing that is not memoryless leaks.</strong> SSH sends one packet per keystroke. The gaps between keystrokes depend on the keys, and that made password search 50 times faster.`,
          `<strong>A good R² is not the right law.</strong> On Galileo’s data the parabola has ${m`R^2 = ${f3(gal.c.quad.R2)}`}, yet it turns down just past the last measurement.`,
        ],
        sections: [['rutherford', 'Rutherford and Geiger'], ['bits', 'Random bits from decay'], ['mix', 'Mix networks'], ['ssh', 'Keystroke timing'], ['galileo', 'Galileo’s parabola']],
      }),

      anchor('rutherford', card('Rutherford and Geiger, 1910: α particles arrive at random', [
        p(`Do atoms decay independently, or does one decay set off its neighbours? Rutherford and Geiger put a polonium source in front of a zinc sulphide screen. Over five days they counted <strong>10 097</strong> flashes of α particles by eye, in <strong>2608</strong> intervals of 1/8 minute ${S}. If the decays are independent, the count in an interval is Poisson with mean ${m`10\,097/2608 = ${f2(rg.mu)}`}.`),
        rg.node,
        p(`Two checks. A Poisson law has variance equal to its mean, and the counts have variance ${f2(rg.variance)} against a mean of ${f2(rg.mu)} ${MEAS}. The expected counts recomputed here match the paper’s “theoretical values” row to the unit, with one exception: for 13 particles the paper prints 4 where the formula gives ${rg.expected[13].toFixed(1)}, probably a misprint. A year later E. C. Snow ran Pearson’s chi-square test on the same table and found ${m`\chi^2 = 13.98`}, ${m`P = 0.17`} ${S}. Deviations that large happen about one time in six by chance alone.`),
        p(`The mathematical note at the end of the paper, by H. Bateman, derives the law. He writes ${m`W_n(t)`} for the probability of ${m`n`} particles in time ${m`t`} and obtains`),
        disp('\\frac{dW_0}{dt} &= -\\lambda W_0 \\\\ \\frac{dW_{n+1}}{dt} &= \\lambda\\,(W_n - W_{n+1})'),
        p(`These are the equations whose sum telescopes in the proof on the ${link('arrivals.html', 'Arrival times')} page.`, 'small'),
        result(`The authors concluded that “the α particles are emitted at random” ${S}: as far as the counts can tell, decays arrive as a Poisson process.`),
      ])),

      anchor('bits', card('Random bits from radioactive decay', [
        p(`Decay is unpredictable even in principle, which makes it a good source of random bits. The HotBits service at Fourmilab times the clicks of a radiation detector next to a radioactive source ${S}. It measures two gaps, ${m`T_1`} between one pair of counts and ${m`T_2`} between the next pair. It emits 0 if ${m`T_1 < T_2`}, emits 1 if ${m`T_1 > T_2`}, and throws the measurement away if the two are equal.`),
        p(`<strong>Why the bit is fair</strong> ${T}. The gaps are independent with the same law (${link('interarrival.html', 'Interarrival times')}), so the pair ${m`(T_1, T_2)`} has the same law as ${m`(T_2, T_1)`}. The two orders are therefore equally likely:`),
        disp('P(T_1 < T_2) = P(T_2 < T_1) = \\frac{1}{2}'),
        p(`This holds for any rate ${m`\lambda`}, so nobody needs to know how strong the source is. The obvious alternative, emitting 1 when one gap exceeds its median ${m`\ln 2/\lambda`}, would need ${m`\lambda`} exactly, and ${m`\lambda`} drops as the source decays. HotBits also reverses the meaning of the comparison from one bit to the next, to cancel “any residual bias” ${S}.`),
        p(`Measured here ${MEAS}: ${pairs.toLocaleString('en')} pairs of gaps from this homework’s simulator (seed ${DEFAULTS.seed}) gave ${bits.ones.toLocaleString('en')} ones and ${bits.zeros.toLocaleString('en')} zeros, a share of ${bits.share.toFixed(4)}. ${bits.ties} pairs were equal and thrown away. Ties happen because the simulator’s clock ticks in slots, and a counter’s clock does too, which is why the rule is needed.`),
      ])),

      anchor('mix', card('Mix networks: memorylessness as anonymity', [
        p(`Encryption hides what a message says, but an observer can still see who sends to whom, and when. A <strong>mix</strong> is a relay that receives many messages and sends them on out of order, so outgoing messages cannot be matched to incoming ones. In the Loopix design (Piotrowska, Hayes, Elahi, Meiser, Danezis, 2017) each client picks, for every relay its message passes through, a delay drawn from an exponential distribution ${S}.`),
        p(`<strong>Why exponential</strong> ${T}. Suppose two messages are both inside a mix at time ${m`t`}: one arrived long ago, the other just now. By memorylessness, ${m`P(D > s + u \mid D > s) = P(D > u)`} (${link('interarrival.html', 'Interarrival times')}), so each one’s remaining wait is a fresh ${m`\text{Exp}(\mu)`}, whatever it has already waited. The two are equally likely to leave first:`),
        disp('P(\\text{the older one leaves first}) = \\frac{\\mu}{\\mu + \\mu} = \\frac{1}{2}'),
        p(`The paper puts it this way: “any two messages in the same pool are emitted next with equal probability” ${S}. A fixed delay would do the opposite: messages would leave in the order they came, and the order would give them away.`),
        p(`The send times must not leak either. In Loopix, clients send real messages, “loop” messages back to themselves and dummy “drop” messages as Poisson processes, so all the traffic a user sends “can be modeled by a Poisson process” ${S}. An observer sees the same Poisson stream whether or not the user is talking.`),
      ])),

      anchor('ssh', card('Keystroke timing over SSH: gaps that are not memoryless', [
        p(`SSH encrypts everything typed, but in interactive mode it sends each keystroke in its own packet as soon as the key is pressed. An eavesdropper therefore sees the time between keystrokes. Song, Wagner and Tian (USENIX Security 2001) found that these gaps depend on the keys ${S}. For a given pair of keys the gap is roughly Gaussian, with a standard deviation of about 30 ms. Pairs typed with alternating hands take under 150 ms, pairs typed with one finger longer.`),
        p(`Each gap gave about 1.2 bits of information about the pair of keys typed. Their attack program, Herbivore, used a hidden Markov model to rank candidate passwords. On random 8-character passwords it cut the search <strong>by a factor of 50</strong>, about 5.7 bits per password ${S}.`),
        p(`This is the opposite of a Poisson process. There, a gap is exponential and independent of everything else, so it carries no information. Here, each gap depends on the keys. The authors rejected random delays as a fix: an attacker who sees the same password typed 50 times can average the noise away. They recommended sending packets at a constant rate, one every 50 ms, real or dummy ${S}. That is the same idea as Loopix’s cover traffic, with a fixed rhythm in place of a Poisson one.`),
      ])),

      anchor('galileo', card('Galileo’s data: a parabola with R² = 0.99 and the wrong shape', [
        p(`In 1609 Galileo proved that a body thrown horizontally falls along a parabola. The Statistical Sleuth (Ramsey and Schafer, case 10.1) reproduces seven measurements from one of his experiments: an initial height and the horizontal distance the body reached, in <em>punti</em> ${S}. Fitting the ${link('parabola.html', 'Parabola')} page’s least squares to distance against height gives:`),
        gal.node,
        p(`The line explains ${m`R^2 = r^2 = ${f3(gal.c.line.R2)}`} and the parabola ${f3(gal.c.quad.R2)} ${MEAS}, the 99.0 % the textbook reports. The fitted ${m`\hat c = ${sci(gal.c.quad.c)}`} is negative, so the parabola has a top, at height ${gal.vertex.toFixed(0)} punti. That is barely past the last measurement, 1000. A higher drop would then give a <em>shorter</em> distance (${gal.q(1500).toFixed(0)} punti from height 1500, against ${gal.q(1000).toFixed(0)} from height 1000), which no experiment would show.`),
        p(`On logarithmic axes the data are close to a straight line, with slope ${f2(gal.lg.line.b)}: distance grows like a power of height, about ${m`h^{0.35}`}, which keeps rising and never turns down. The parabola describes the seven points well, but only inside their range. Galileo’s parabola is something else: it is the <em>path</em> of the body, height against distance along the way, not this curve of distance against starting height.`),
        result(`${m`R^2`} measures how close the curve passes to the points; it says nothing about whether the curve has the right form. ${m`R^2 = ${f3(gal.c.quad.R2)}`} here comes with a prediction that fails just outside the data (${link('r-squared.html', 'R²')}).`),
      ])),

      p('Sources checked in December 2026: Rutherford and Geiger (with Bateman), Phil. Mag. S. 6, vol. 20, pp. 698–707 (1910), and Snow, Phil. Mag. vol. 22, pp. 198–200 (1911), read in the original; the HotBits pages at fourmilab.ch; the Loopix paper (arXiv:1703.00536); Song, Wagner and Tian, Proc. 10th USENIX Security Symposium (2001), read in full; Galileo’s data from the StatLib copy of the Statistical Sleuth data sets and the Sleuth3 R package documentation. Details in the project notes.', 'small muted'),
    ];
  },
});
