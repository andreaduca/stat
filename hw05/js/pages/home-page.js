/* home-page.js — the hw05 home page: the honesty note, the exercise, the
   whole homework in one picture (one hacker's running mean settling, many
   hackers' means centred on μ), the results, and the pages in reading order. The picture is simulated here,
   synchronously: 2 000 hackers × n systems take a few milliseconds at n = 10. */

import { el, explain, pageLink, pageList } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { plot } from '../../../assets/js/ui/plot.js';
import { nice } from '../../../assets/js/ui/format.js';
import { m } from '../../../assets/js/ui/math.js';
import { RunningStats } from '../core/running.js';
import { hackerExperiment, stream, ID } from '../core/experiments.js';
import { normPdf } from '../../../assets/js/core/numeric.js';
import { readInputs, scoreOf, DEFAULTS } from './inputs.js';
import { SIM, THEORY, MUTED, legend, densityBars, curve, sig } from './widgets.js';
import { hw05Shell, PAGES, STICKY, MEMORY, NOTICE } from './shell.js';

const STREAM = 1000, HACKERS = 2000;
const link = (href, text) => pageLink(PAGES, href, text);

function exercise() {
  return el('div', { class: 'card' }, [
    el('h2', { text: 'The exercise' }),
    el('p', { html: `<strong>Ex. 1 · Welford's recurrences.</strong> Derive Welford's recurrences for the sum of squares (SS) and the variance, following the same approach as Knuth's recurrence for the mean, and write the code: its core is about three lines. → ${link('welford.html', 'Welford')}` }),
    el('p', { html: `<strong>Ex. 2 · Sampling mean and variance.</strong> Extend HW4: every penetration attempt gets a score from 0 to 10, from a fixed distribution with mean ${m`\mu`} and variance ${m`\sigma^2`}. ${m`m`} hackers each attack ${m`n`} systems; for each hacker, Welford gives the sample mean and variance of their ${m`n`} scores. Average them across the hackers and compare with ${m`\mu`} and ${m`\sigma^2`}: what can be concluded, and why is it useful in inferential statistics? → ${link('hackers.html', 'Hackers')}. Repeat for different ${m`n`}: how does the variability of the sample means and variances change? → ${link('n-effect.html', 'Effect of n')}` }),
  ]);
}

/** The overview figure: one hacker against many hackers. */
function overview(run) {
  const d = scoreOf(run), n = run.n;
  // left: one hacker attacking STREAM systems, Welford after every score
  const rng = stream(run.seed, ID.overview);
  const s = new RunningStats(), pts = [], meanLine = [], band = [];
  for (let k = 1; k <= STREAM; k++) {
    const x = d.sample(rng);
    s.push(x);
    pts.push([k, x]);
    meanLine.push([k, s.mean]);
    if (k >= 2) band.push([k, s.mean - s.std(), s.mean + s.std()]);
  }
  const left = plot({
    x: { log: true, min: 1, max: STREAM, title: 'k (systems attacked so far)', ticks: [1, 10, 100, 1000] },
    y: { min: 0, max: 10, title: 'score' },
    width: 420, height: 260,
    layers: [
      { type: 'points', points: pts, color: MUTED, r: 1.1, label: 'scores' },
      { type: 'band', band, color: SIM, label: 'running M ± s' },
      { type: 'hline', at: d.mean, color: THEORY, dash: false },
      { type: 'hline', at: d.mean + d.sd, color: THEORY, dash: '4 3' },
      { type: 'hline', at: Math.max(0, d.mean - d.sd), color: THEORY, dash: '4 3' },
      { type: 'line', points: meanLine, color: SIM, label: 'running mean Mₖ' },
    ],
    label: `one hacker's ${STREAM} scores with the running mean and the band of one running standard deviation, against the true mean and standard deviation`,
  });
  // right: HACKERS hackers, n systems each: the spread of their sample means
  const r = hackerExperiment({ dist: run.spec, m: HACKERS, n, seed: run.seed, keep: 0 });
  const sd = Math.sqrt(d.variance / n), lo = Math.max(d.support[0], d.mean - 4.5 * sd), hi = Math.min(d.support[1], d.mean + 4.5 * sd);
  const { bars } = densityBars(r.means, lo, hi, 36);
  const right = plot({
    x: { min: lo, max: hi, title: `x̄ⱼ (mean of a hacker's ${n} scores)` },
    y: { min: 0, title: 'density' },
    width: 420, height: 260,
    layers: [
      { type: 'bars', bars, color: SIM, label: `${nice(HACKERS)} hackers` },
      { type: 'line', points: curve((x) => normPdf((x - d.mean) / sd) / sd, lo, hi), color: THEORY, label: 'N(μ, σ²/n)' },
      { type: 'vline', at: d.mean, color: THEORY, dash: false },
    ],
    label: `histogram of the sample means of ${HACKERS} hackers with ${n} systems each, against the normal density with mean mu and variance sigma squared over n`,
  });
  return el('div', { class: 'card' }, [
    el('h2', { text: 'The whole homework in one picture' }),
    el('p', { html: `Scores from ${d.label()}, seed ${run.seed}. Left: <strong>one hacker</strong> attacking ${nice(STREAM)} systems, with Welford\'s running mean and standard deviation updated after every score. Right: <strong>${nice(HACKERS)} hackers</strong> attacking n = ${n} systems each, and where their ${nice(HACKERS)} sample means land.` }),
    el('div', { class: 'cols' }, [
      el('div', {}, [el('h3', { class: 'panel-title', html: `One hacker, many systems <span class="muted small">→ ${link('welford.html', 'Welford')}</span>` }), left,
        el('p', { class: 'small muted', html: `<strong>Settles.</strong> The running mean jumps early and settles near ${m`\mu`}; the band ${m`M \pm s`} settles near ${m`\mu \pm \sigma`}. After ${nice(STREAM)} systems: ${m`M = ${sig(s.mean)}`}, ${m`s^2 = ${sig(s.variance())}`} (${m`\mu = ${sig(d.mean)}`}, ${m`\sigma^2 = ${sig(d.variance)}`}). Three numbers kept, none of the ${nice(STREAM)} scores stored.` })]),
      el('div', {}, [el('h3', { class: 'panel-title', html: `Many hackers, n systems <span class="muted small">→ ${link('hackers.html', 'Hackers')}</span>` }), right,
        el('p', { class: 'small muted', html: `<strong>Centred on ${m`\mu`}.</strong> One hacker's ${m`\bar x_j`} is off by about ${m`\sigma/\sqrt{n} = ${sig(sd, 3)}`}; the average of the ${nice(HACKERS)} is ${sig(r.mom.means.mean)} (${m`\mu = ${sig(d.mean)}`}), off by about ${m`\sigma/\sqrt{nm} = ${sig(sd / Math.sqrt(HACKERS), 2)}`}. The average of their ${m`s_j^2`} is ${sig(r.mom.vars.mean)} (${m`\sigma^2 = ${sig(d.variance)}`}).` })]),
    ]),
    legend([['dot', MUTED, 'one hacker\'s scores'], ['line', SIM, 'running mean Mₖ'], ['band', SIM, 'running M ± s'], ['bar', SIM, 'sample means of the hackers'], ['line', THEORY, 'theory: μ, the normal density'], ['dash', THEORY, 'theory: μ ± σ']]),
    explain([
      `The two panels are the two questions of the homework. Left: what one stream of observations tells you, and how a running mean and variance can be kept in three numbers without storing the stream (Ex. 1). Right: what happens across many independent samples: their means scatter around ${m`\mu`} with spread ${m`\sigma/\sqrt{n}`}, and the average of their sample variances lands on ${m`\sigma^2`} (Ex. 2 and the experiment).`,
      `Change ${m`n`} in the dock of any experiment page and come back: the histogram on the right narrows like ${m`1/\sqrt{n}`} around the same centre. The left panel is always 1 000 systems, on a logarithmic axis so that the first ten get as much room as the last nine hundred.`,
    ]),
  ]);
}

/** The results in a few lines (default run: 10·Beta(2, 5), m = 2 000, n = 10, seed 20261105; the pages recompute them). */
function results() {
  return el('div', { class: 'card' }, [
    el('h2', { text: 'The results in five lines' }),
    el('ul', {}, [
      el('li', { html: `<strong>Welford.</strong> ${m`S_k = S_{k-1} + d_k(x_k - M_k)`}, one application of the shift decomposition: three statements, one pass, three numbers of memory. On ${m`10^9 + \{4, 7, 13, 16\}`} the textbook formula returns −170.67 for a variance of 30; Welford returns 30.` }),
      el('li', { html: `<strong>Unbiased at every n.</strong> Across 2 000 hackers × 10 systems, ${m`\overline{\bar x} = 2.852`} (μ = 2.857, z = −0.42) and ${m`\overline{s^2} = 2.540`} (σ² = 2.551, z = −0.41); the divisor-n variance misses by ${m`\sigma^2/n`}.` }),
      el('li', { html: `<strong>One hacker vs many.</strong> One hacker's ${m`s_j^2`} from 10 systems is off by about 46 %; the average over 2 000 hackers by about 1 %.` }),
      el('li', { html: `<strong>1/n, with a tail constant.</strong> Both spreads fall like 1/n (fitted slopes −0.995, −1.02), but the variance's constant is ${m`(2+\kappa)\sigma^4`}: about 980 systems pin a hacker's mean to ±0.1, about 720 their variance to ±10 %.` }),
      el('li', { html: '<strong>Inference.</strong> t-intervals for μ recover their 95 % for every shape; χ² intervals for σ² do not (Exp(1): 0.69 at n = 100, limit 0.67).' }),
    ]),
  ]);
}

startPage({
  shell: hw05Shell('index.html'),
  sticky: STICKY,
  memory: MEMORY,
  render: ({ state }) => {
    let run = readInputs(state);
    if (run.error) run = readInputs(DEFAULTS);   // the home page has no dock: fall back to the defaults
    return [el('p', { class: 'notice', text: NOTICE }), exercise(), overview(run), results(), pageList(PAGES)];
  },
});
