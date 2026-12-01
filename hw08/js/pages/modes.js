/* modes.js — the four modes of convergence and the eight possible arrows between them, as data:
   where each sits in the diagram, the theorem behind each arrow that holds, the counterexample behind
   each arrow that does not. Shared by the home page and the Convergence page, so they cannot disagree.
   [[Convergence modes - relations and proofs]], [[Convergence and Bayes - examples, traps and limitations]]. */

import { m } from '../../../assets/js/ui/math.js';

/** id → { x, y in a 480 × 300 box, name, tex for the diagram label, promise in plain words } */
export const MODES = {
  as: { x: 95, y: 46, name: 'almost surely', tex: '\\text{almost surely}', promise: 'my own run settles, whole future included' },
  l2: { x: 385, y: 46, name: 'in L²', tex: '\\text{in } L^2', promise: 'the average squared error goes to 0' },
  p: { x: 240, y: 150, name: 'in probability', tex: '\\text{in probability}', promise: 'at each large n, a big error is unlikely' },
  d: { x: 240, y: 254, name: 'in distribution', tex: '\\text{in distribution}', promise: 'only the shape (the histogram) settles' },
};

/* `title` is a label; `text` the one-line reason; `ex` the counterexample a missing arrow points to */
export const ARROWS = [
  { id: 'as-p', from: 'as', to: 'p', holds: true, title: 'almost surely ⇒ in probability',
    text: `Let ${m`A_n`} be the event “some ${m`k \ge n`} deviates by more than ${m`\varepsilon`}”. The ${m`A_n`} shrink to “deviates infinitely often”, which has probability 0, so ${m`P(A_n) \to 0`}; and “${m`n`} itself deviates” is part of ${m`A_n`}.` },
  { id: 'l2-p', from: 'l2', to: 'p', holds: true, title: 'in L² ⇒ in probability',
    text: `Chebyshev (Markov’s inequality on the squared error): ${m`P(|X_n - X| > \varepsilon) \le \mathbb{E}|X_n - X|^2 / \varepsilon^2 \to 0`}.` },
  { id: 'p-d', from: 'p', to: 'd', holds: true, title: 'in probability ⇒ in distribution',
    text: `${m`F_n(x)`} is squeezed between ${m`F(x - \varepsilon)`} and ${m`F(x + \varepsilon)`}, up to ${m`P(|X_n - X| > \varepsilon) \to 0`}; then ${m`\varepsilon \to 0`} where ${m`F`} is continuous.` },
  { id: 'p-as', from: 'p', to: 'as', holds: false, title: 'in probability ⇏ almost surely', ex: 'C1',
    text: `C1, independent ${m`X_n \sim \text{Bernoulli}(1/n)`}: ${m`P(X_n = 1) = 1/n \to 0`}, yet ${m`\sum 1/n = \infty`}, so every run shows a 1 infinitely often (second Borel–Cantelli lemma).` },
  { id: 'p-l2', from: 'p', to: 'l2', holds: false, title: 'in probability ⇏ in L²', ex: 'C3',
    text: `C3, ${m`X_n = n \cdot \mathbf{1}\{U < 1/n\}`}: ${m`P(X_n \ne 0) = 1/n \to 0`}, but ${m`\mathbb{E}X_n^2 = n^2 \cdot \frac{1}{n} = n`}.` },
  { id: 'as-l2', from: 'as', to: 'l2', holds: false, title: 'almost surely ⇏ in L²', ex: 'C3',
    text: `C3 again: every path is 0 from ${m`n \ge 1/U`} on, so it converges almost surely, while ${m`\mathbb{E}X_n = 1`} and ${m`\mathbb{E}X_n^2 = n`} for every ${m`n`}. A rare huge value keeps the mean up.` },
  { id: 'l2-as', from: 'l2', to: 'as', holds: false, title: 'in L² ⇏ almost surely', ex: 'typewriter',
    text: `The typewriter: ${m`X_n = 1`} when a fixed random ${m`U`} falls in the ${m`n`}-th interval of the sweeps [0, 1]; [0, ½], [½, 1]; thirds; quarters… In the ${m`k`}-th sweep ${m`\mathbb{E}X_n^2 = 1/k \to 0`}, yet every sweep passes over ${m`U`} once: ${m`X_n = 1`} again and again, forever. No independence needed.` },
  { id: 'd-p', from: 'd', to: 'p', holds: false, title: 'in distribution ⇏ in probability', ex: 'C4',
    text: `C4, ${m`X \sim N(0, 1)`} and ${m`X_n = -X`}: the same histogram for every ${m`n`}, while ${m`|X_n - X| = 2|X|`} never shrinks. (It does hold when the limit is a constant.)` },
];
