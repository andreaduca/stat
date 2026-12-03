/* nature-page.js — the same ideas outside mathematics, in five short items: a litre of gas (the law of large
   numbers), Brownian motion and the light of the Sun (√n), a game most players lose (almost surely vs on average),
   the search for Air France 447 and perception (Bayes). Each cites a source checked on 1 Dec 2026
   (docs/plans/hw08.md). Two figures: the random walk and the game. Note 04. */

import { el, pageLink } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { plot } from '../../../assets/js/ui/plot.js';
import { m } from '../../../assets/js/ui/math.js';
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
        question: 'Where do convergence, √n and Bayes’ theorem show up in the world?',
        findings: [
          '<strong>Averages of very many things are sharp</strong>: that is why a gas has a definite pressure.',
          '<strong>Random steps add up like √n</strong>: a pollen grain, or light inside the Sun, gets away slowly.',
          '<strong>The average and your own run can disagree</strong>: in a game whose average grows, 86 % of players end poorer.',
          '<strong>Bayes</strong> found a lost aircraft, and describes how we see.',
        ],
        sections: [['gas', 'A litre of gas'], ['walk', 'Random walks'], ['game', 'A game most players lose'], ['bayes', 'Bayes at work']],
      }),
      anchor('gas', card('A litre of gas: the law of large numbers', [
        p(`A litre of air holds about ${m`2.7 \times 10^{22}`} molecules. Its pressure is an <strong>average</strong> of their pushes, so it wobbles only by about ${m`1/\sqrt N \approx ${(1e12 / Math.sqrt(c22)).toFixed(0)} \times 10^{-12}`} of its value: far too little to notice. That is why the gas seems to have one exact pressure and temperature: thermodynamics is the law of large numbers.`),
      ])),
      anchor('walk', card('Random walks: √n in nature', [
        p(`A pollen grain in water is pushed at random by molecules. After n pushes it is typically only √n away, not n (Einstein, 1905). Perrin measured exactly this √n law, and with it the number of molecules in a mole: it helped to convince scientists that atoms exist (Nobel prize 1926 ${S}).`),
        walkFigure(inputs.seed),
        p(`Light inside the Sun does the same: each photon is absorbed and re-emitted again and again, in random directions. A straight path out would take two seconds; the random walk takes of the order of 10⁵ years (about 170 000 in the solar model of Mitalas & Sills, 1992 ${S}).`, 'small'),
      ])),
      anchor('game', card('A game most players lose: almost surely vs on average', [
        p(`Start with 1 €. Each round a coin decides: your money is multiplied by 1.5 or by 0.6. On average you gain 5 % a round, so the <em>average</em> over many players grows. But for <em>one</em> player two rounds, one up and one down, give 1.5 × 0.6 = 0.9: you lose 10 %. Over many rounds the law of large numbers makes this the typical result, and each player’s money goes to 0 <strong>almost surely</strong> ${T}.`),
        gameFigure(inputs.seed),
        p(`An expectation describes a crowd; an almost sure limit describes one life (Peters, <em>Nature Physics</em> 2019 ${S}).`, 'small'),
      ])),
      anchor('bayes', card('Bayes at work', [
        item('Finding Air France 447', 'historical', [
          p(`The plane fell into the Atlantic in 2009. After two failed years of search, a team built a probability map of where the wreck could be (the prior) and updated it with every search that found nothing. A searched area does not drop to zero, because the search can miss; the rule is ${m`p' = p(1 - q)/(1 - pq)`}, with ${m`q`} the chance of seeing the wreck if it is there. They also allowed that the beacons might have failed. The wreck was found in 2011 after about a week, in a high-probability area (Stone et al., <em>Statistical Science</em> 2014 ${S}).`),
        ]),
        item('How we see', 'model', [
          p(`The eye gives noisy evidence (the likelihood); the brain adds what it expects (the prior): light comes from above, objects move slowly. Many illusions are what a good Bayesian would conclude from such a prior (Weiss, Simoncelli & Adelson, <em>Nature Neuroscience</em> 2002; Knill & Pouget 2004 ${S}).`),
        ]),
      ])),
      p('Sources looked up on 1 December 2026, from abstracts and bibliographic records.', 'small muted'),
    ];
  },
});
