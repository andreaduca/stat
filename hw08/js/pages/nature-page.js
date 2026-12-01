/* nature-page.js — the same ideas outside mathematics: convergence and √n (gas, Brownian motion, the Sun, heavy
   tails), the run against the average (the multiplicative game, bet-hedging), Bayes (perception, a search in the
   ocean, the mass of Saturn, natural selection). Each item says what kind of claim it is and cites a source checked
   on 1 Dec 2026 (docs/plans/hw08.md). Two figures: the random walk and the game. Note 04. */

import { el, pageLink } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { plot } from '../../../assets/js/ui/plot.js';
import { m, M } from '../../../assets/js/ui/math.js';
import { nice, pct } from '../../../assets/js/ui/format.js';
import { game } from '../core/bayes.js';
import { walkPaths, gamePaths } from '../core/experiments.js';
import { readInputs, dock, rejected } from './inputs.js';
import { legend, evidenceHtml, abstract, anchor, curve, card, p, MUTED } from './widgets.js';
import { hw08Shell, PAGES, STICKY, MEMORY } from './shell.js';

const A = 'var(--s1)', B = 'var(--s2)', C = 'var(--c-third)';
const S = evidenceHtml('S'), T = evidenceHtml('T');
const link = (href, text) => pageLink(PAGES, href, text);

const item = (title, kind, kids) => el('div', { class: 'nature-item' }, [
  el('h3', {}, [title, el('span', { class: `kind ${kind}`, text: kind })]), ...kids,
]);
const why = (text) => p(`<em>Why this plot.</em> ${text}`, 'small fig-why');

/* ---------- the walk ---------- */

function walkFigure(seed) {
  const N = 1000, paths = walkPaths({ R: 30, N, seed }), many = walkPaths({ R: 2000, N, seed, points: 10 });
  const rms = Math.sqrt(many.reduce((s, q) => s + q.at(-1)[1] ** 2, 0) / many.length);
  return el('div', {}, [
    plot({ x: { min: 0, max: N, title: 'steps' }, y: { min: -120, max: 120, title: 'distance from the start' }, width: 620, height: 240, layers: [
      { type: 'paths', paths, color: A, label: 'walker' },
      { type: 'line', points: curve((n) => Math.sqrt(n), 0, N), color: B, label: '√n' }, { type: 'line', points: curve((n) => -Math.sqrt(n), 0, N), color: B, hover: false },
      { type: 'line', points: curve((n) => 2 * Math.sqrt(n), 0, N), color: MUTED, dash: true, label: '2√n' }, { type: 'line', points: curve((n) => -2 * Math.sqrt(n), 0, N), color: MUTED, dash: true, hover: false },
    ], label: 'thirty random walks of one thousand steps, with the curves plus and minus the square root of the number of steps' }),
    legend([['path', A, '30 walkers'], ['line', B, '±√n, the typical distance'], ['dash', MUTED, '±2√n, where 95 % stay']]),
    why(`1 000 steps of length 1 could end anywhere between −1 000 and 1 000. They end about √1 000 = 31.6 from the start (${rms.toFixed(1)} over 2 000 simulated walkers): each new step is independent of the sum so far, the Pythagoras of ${link('root-n.html', 'Why √n')}.`),
  ]);
}

/* ---------- the game ---------- */

function gameFigure(seed) {
  const g = gamePaths({ seed, R: 2000, rounds: 100, shown: 40 }), ex = game(100), logs = [0, 20, 40, 60, 80, 100];
  return el('div', {}, [
    plot({ x: { min: 0, max: 100, title: 'rounds' }, y: { min: 1e-8, max: 1e6, log: true, title: 'wealth', ticks: [1e-8, 1e-6, 1e-4, 0.01, 1, 100, 10000] }, width: 620, height: 270, layers: [
      { type: 'paths', paths: g.paths, color: A, label: 'player' },
      { type: 'line', points: logs.map((n) => [n, 1.05 ** n]), color: B, label: 'average of everyone, 1.05ⁿ' },
      { type: 'line', points: logs.map((n) => [n, (1.5 * 0.6) ** (n / 2)]), color: C, label: 'typical player, 0.9^(n/2)' },
      { type: 'hline', at: 1, dash: true, color: MUTED },
    ], label: 'forty players of the multiplicative game on a log scale: the mean rises, the typical player falls' }),
    legend([['path', A, '40 players'], ['line', B, 'the mean, 1.05ⁿ: 131.5 after 100 rounds'], ['line', C, 'the typical player: 0.0052 after 100 rounds'], ['dash', MUTED, 'the starting wealth']]),
    why(`The mean line rises and almost nobody is near it. Of 2 000 simulated players ${pct(g.below1, 0)} end below their starting wealth (${pct(ex.pBelow1, 1)} exactly). The average of the 2 000 is ${g.average.toFixed(1)}, against a true mean of ${ex.mean.toFixed(1)}: ${g.average < ex.mean ? 'too few players here to contain the extremely lucky ones who carry the mean' : 'a few extremely lucky players carry it'} (the luckiest of them ends with ${nice(Math.round(g.best))}). Change the seed and this average jumps.`),
  ]);
}

startPage({
  shell: hw08Shell('nature.html'),
  sticky: STICKY,
  memory: MEMORY,
  preserve: true,
  render: (api) => {
    const inputs = readInputs(api.state);
    dock(inputs, api.update);
    if (inputs.error) return [rejected(inputs.error)];
    const c22 = 6.02214076e23 / 22.414;   // molecules in a litre of gas at 0 °C and 1 atm
    return [
      abstract({
        question: 'Where do convergence, √n and Bayesian updating appear outside mathematics?',
        findings: [
          '<strong>√n is why averages of many things are sharp</strong>: the relative fluctuations of a litre of gas are about 6 × 10⁻¹², and it is also why a pollen grain, or a photon in the Sun, wanders so slowly.',
          '<strong>The average and the run can disagree</strong>: in a game whose mean grows by 5 % per round, 86 % of the players end below where they started.',
          '<strong>Bayes</strong> describes how perception combines evidence with expectation, how a lost aircraft was found, and, formally, how natural selection updates a population.',
        ],
        sections: [['limits', 'Limits and √n'], ['runs', 'The run against the average'], ['bayes', 'Bayes']],
      }),
      anchor('limits', card('Limits and √n', [
        item('Why the world looks deterministic', 'rigorous', [
          p(`A litre of gas at 0 °C and 1 atmosphere holds ${m`N = 6.022 \times 10^{23}/22.4 = ${(c22 / 1e22).toFixed(1)} \times 10^{22}`} molecules. The pressure is an average over them, so its relative fluctuations are of order ${m`1/\sqrt N \approx ${(1e12 / Math.sqrt(c22)).toFixed(1)} \times 10^{-12}`}: thermodynamics is the law of large numbers. Temperature and pressure look like numbers because they are means of so many terms.`),
        ]),
        item('Brownian motion', 'rigorous', [
          p(`A grain in water is hit by molecules from all sides and performs a random walk: its distance grows like ${m`\sqrt t`}, not like ${m`t`} (Einstein, 1905). Perrin measured it and, with the same law, the Avogadro number (from 1908; the 1909 paper <em>Mouvement brownien et réalité moléculaire</em>): it helped to convince the doubters that atoms exist, and earned the 1926 Nobel prize ${S}.`),
          walkFigure(inputs.seed),
        ]),
        item('Light leaving the Sun', 'rigorous', [
          p(`Between the core and the surface a photon is scattered again and again, so it random-walks. With a mean free path of about 0.09 cm and the Sun’s radius of 6.96 × 10¹⁰ cm it needs some ${m`(R/\ell)^2 \approx 6 \times 10^{23}`} steps: the √n law turns a straight-line time of 2.3 seconds into about ${m`R^2/(\ell c)`}, some 57 000 years by this rough estimate and <strong>about 170 000 years</strong> in the solar model of Mitalas & Sills (1992 ${S}), which also gives the 0.09 cm.`),
          p(`The photon that arrives is not the one that left (it is absorbed and re-emitted), and how long the <em>energy</em> takes is a different question: Stix (2003) argues for about 30 million years, because the matter stores most of the heat ${S}.`, 'small muted'),
        ]),
        item('Where √n fails', 'rigorous', [
          p(`It needs a finite variance. Without one, sums can grow like ${m`n^{1/\alpha}`} instead of ${m`\sqrt n`} (${link('root-n.html', 'Why √n')}): with heavy power-law tails one event can carry the whole sum, and averages settle slowly or never. Earthquake energies and financial losses are studied as such. <strong>Caution is needed even in the claim</strong>: the flights of the wandering albatross were reported as Lévy flights (Viswanathan et al., <em>Nature</em> 1996); a re-analysis with better data found gamma-distributed flight times and no evidence of Lévy flights, with Viswanathan among the authors (Edwards et al., <em>Nature</em> 2007 ${S}).`),
        ]),
      ])),
      anchor('runs', card('The run against the average', [
        item('A game that grows on average and ruins almost everyone', 'rigorous', [
          p(`Start with 1. Each round a fair coin multiplies your wealth by 1.5 or by 0.6. The average over all players grows by ${m`\tfrac{1}{2}(1.5 + 0.6) = 1.05`} per round. But one player’s wealth after ${m`n`} rounds is a product: its logarithm is a sum with mean ${m`\tfrac{1}{2} \ln(1.5 \times 0.6) = \tfrac{1}{2} \ln 0.9 < 0`} per round, and the strong law sends it to ${m`-\infty`}, so ${m`W_n \to 0`} <strong>almost surely</strong> ${T}. A relative of C3 in ${link('convergence.html', 'Convergence')}: an almost sure limit of 0 and a mean that diverges.`),
          gameFigure(inputs.seed),
          p(`Ole Peters used this game to argue that expected wealth is the wrong criterion for one person who plays repeatedly (<em>Nature Physics</em>, 2019 ${S}); his reading of economics is disputed. The mathematics is not: an expectation describes a population, an almost sure limit describes your life.`, 'small'),
        ]),
        item('Bet-hedging', 'rigorous', [
          p(`A population multiplies by a random factor each season, so its long-run growth is the geometric mean of the factors, not the arithmetic mean. Spreading the risk can then pay even at the cost of a lower average. Cohen (<em>J. Theor. Biol.</em> 12, 1966) modelled the dormancy of seeds this way; Philippi & Seger (1989) reviewed the idea, and Gremer & Venable (<em>Ecology Letters</em> 2014) found, from long-term data on Sonoran desert winter annuals, delayed germination that meets the criteria for a bet-hedging strategy ${S}. The link to the game is exact, the biology is an inference from models.`),
        ]),
      ])),
      anchor('bayes', card('Bayes', [
        item('Perception as inference', 'model', [
          p(`The senses give noisy evidence (likelihood); the brain adds expectations (prior). Weiss, Simoncelli & Adelson (<em>Nature Neuroscience</em> 2002) assume noisy local measurements and a prior that motion is slow, and reproduce a number of motion illusions: many are then optimal inferences under that prior. The shading of a disc is read as a bump or a hollow on the assumption that light comes from above, a prior that experience can shift (Adams, Graf & Ernst, 2004). Whether neurons encode such probabilities is an open question (Knill & Pouget, 2004 ${S}).`),
        ]),
        item('Finding Air France 447', 'historical', [
          p(`Two years after the crash (1 June 2009), the third season of undersea search found the wreckage after about a week, in 2011, where a posterior computed by Stone, Keller, Kratzke & Strumpfer said it would probably be (<em>Statistical Science</em> 2014). They had allowed that the beacons had failed, so that areas where no signal had been heard were not discarded; and each unsuccessful search lowered, but did not erase, the probability of the area searched. Bayes gives the rule: if a cell with prior ${m`p`} is searched and a wreck there would have been seen with probability ${m`q`}, then`),
          el('div', { class: 'eq', html: M`p' = \frac{p\,(1 - q)}{1 - p\,q}` }),
          p(`A cell with p = 0.40, searched with q = 0.90, keeps ${((0.4 * 0.1) / (1 - 0.36)).toFixed(4)}, and the rest of the map gains what it loses. The search for the submarine <em>Scorpion</em> (1968) used the same idea; it was found within 260 yards of the cell with the largest prior probability (Richardson & Stone, 1971 ${S}).`),
        ]),
        item('Weighing Saturn', 'historical', [
          p(`Bouvard estimated the mass of Saturn (with its ring and moons) as 1/3 512 of the Sun’s from the perturbations it causes. Laplace, with the methods of inverse probability, computed that the error was less than one hundredth of the value with odds of about 11 000 to 1 (11 327 to 1; the figure is often quoted without Bouvard’s name). The modern value differs by about 0.5 %, so the bet would have been won, although one re-analysis calls the odds lucky ${S}.`),
        ]),
        item('Natural selection as Bayes’ rule', 'analogy', [
          p(`In the discrete replicator equation the new frequency of a type is its old frequency times its fitness, divided by the mean fitness: frequency plays the prior, fitness the likelihood, mean fitness the evidence. The formulas are the same (Harper, arXiv:0911.1763; Shalizi, <em>Electronic Journal of Statistics</em> 3, 2009, appendix ${S}). The formal identity is exact; “populations learn” is an image.`),
        ]),
        item('Weighing the universe', 'historical', [
          p(`The same scheme, with far more parameters, gives the standard cosmological figures: the Hubble constant 67.4 ± 0.5 km/s/Mpc and the matter density 0.315 ± 0.007 (Planck 2018, <em>A&A</em> 641, A6 ${S}). The published ± are intervals that depend on the model assumed, and the same paper reports a 3.6σ tension with a local measurement of the Hubble constant: a case where the model, not only the data, is under test.`),
        ]),
      ])),
      p('Every source on this page was looked up on 1 December 2026, from abstracts and bibliographic records. Where the full text was not read, the claim above is limited to what the abstract or record states.', 'small muted'),
    ];
  },
});
