/* home-page.js — the hw08 home page: the abstract, the honesty note, the exercise and where each part
   is answered, the whole homework in two pictures (the implication diagram of the four modes; prior ×
   likelihood → posterior on one small data set), and the pages in reading order. No dock: nothing random. */

import { el, pageLink, pageList } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { plot } from '../../../assets/js/ui/plot.js';
import { m } from '../../../assets/js/ui/math.js';
import { table as dataTable } from '../../../assets/js/ui/lab.js';
import { betaPosterior, priorCurve, posteriorCurve, likelihoodCurve } from '../core/bayes.js';
import { implicationDiagram, abstract, anchor, legend, curve, PRIOR, LIKELIHOOD, POSTERIOR, p, h3 } from './widgets.js';
import { hw08Shell, PAGES, STICKY, MEMORY, NOTICE } from './shell.js';

const link = (href, text) => pageLink(PAGES, href, text);

function exercise() {
  return el('div', { class: 'card' }, [
    el('h2', { text: 'The exercise' }),
    el('ol', { class: 'steps' }, [
      el('li', { html: '<strong>Modes of convergence.</strong> Explain the differences between convergence in probability, almost sure, in mean square (L²) and in distribution; their roles in the law of large numbers, the central limit theorem and other results; and why √n keeps appearing, in relation to the additivity of variance and to independence, in probability and in inference.' }),
      el('li', { html: '<strong>Conditional probability and Bayes.</strong> Conditional probability in probability and in statistics; the prior, the likelihood and the posterior, how Bayes’ theorem produces the posterior and why this updating is central in Bayesian inference; examples of priors and likelihoods, their applications, advantages and limitations, and their influence on the conclusions.' }),
    ]),
    el('h3', { class: 'panel-title', text: 'Where each part is answered' }),
    dataTable(['question', 'page'], [
      ['the four modes, and what separates them', el('span', { html: link('convergence.html', 'Convergence') })],
      ['their role in the LLN, the CLT and other results', el('span', { html: link('limits.html', 'LLN and CLT') })],
      ['why √n, and what independence has to do with it', el('span', { html: link('root-n.html', 'Why √n') })],
      ['conditional probability and Bayes’ theorem', el('span', { html: link('conditional.html', 'Conditional probability') })],
      ['prior, likelihood, posterior, and updating', el('span', { html: link('updating.html', 'Bayesian updating') })],
      ['examples, advantages, limits, influence of the prior', el('span', { html: link('priors.html', 'Priors and conclusions') })],
      ['the same ideas in nature', el('span', { html: link('nature.html', 'Nature') })],
    ], 'words prose wrap'),
  ]);
}

/* ---------- the overview: two pictures ---------- */

const A = 2, B = 18, K = 7, N = 20;   // the small example of the second picture: prior Beta(2, 18), data 7/20

function bayesPicture() {
  const q = betaPosterior(A, B, K, N);
  const hi = 0.8;
  return [
    plot({
      x: { min: 0, max: hi, title: 'p, the success rate' }, y: { min: 0 }, width: 420, height: 220,
      layers: [
        { type: 'line', points: curve((x) => priorCurve(x, A, B), 0.001, hi, 160), color: PRIOR, dash: true, label: 'prior' },
        { type: 'line', points: curve((x) => likelihoodCurve(x, K, N), 0.001, hi, 160), color: LIKELIHOOD, label: 'likelihood (rescaled)' },
        { type: 'line', points: curve((x) => posteriorCurve(x, A, B, K, N), 0.001, hi, 160), color: POSTERIOR, label: 'posterior' },
      ],
      label: `prior Beta(2, 18), likelihood of 7 successes in 20 and posterior Beta(9, 31) with mean ${q.mean.toFixed(3)}`,
    }),
    legend([['dash', PRIOR, `prior Beta(${A}, ${B}), mean ${(A / (A + B)).toFixed(2)}`], ['line', LIKELIHOOD, `likelihood of ${K} out of ${N} (${(K / N).toFixed(2)}), rescaled to area 1`], ['line', POSTERIOR, `posterior, mean ${q.mean.toFixed(3)}`]]),
    p(`The posterior is proportional to prior times likelihood. Its mean, ${q.mean.toFixed(3)}, lies between what we believed (${(A / (A + B)).toFixed(2)}) and what we saw (${(K / N).toFixed(2)}): the prior counts as ${A + B} earlier trials against the ${N} we made.`, 'small muted'),
  ];
}

function overview() {
  return el('div', { class: 'card' }, [
    el('h2', { text: 'The whole homework in two pictures' }),
    el('div', { class: 'cols' }, [
      el('div', {}, [
        h3('Part 1 · Four ways to converge'),
        implicationDiagram(),
        p('Solid arrows are theorems; dashed arrows with a ✗ are false in general, each with its counterexample. Choose an arrow (click, or Tab and Enter) to read why.', 'small muted'),
      ]),
      el('div', {}, [h3('Part 2 · Prior × likelihood = posterior'), ...bayesPicture()]),
    ]),
    p(`The two parts meet in the posterior itself: along the data, the observed rate converges to the truth <em>almost surely</em> (part 1), and the posterior concentrates around it with a spread of order ${m`\frac{1}{\sqrt n}`} (part 2, and the √n of part 1).`),
  ]);
}

startPage({
  shell: hw08Shell('index.html'),
  sticky: STICKY,
  memory: MEMORY,
  render: () => [
    abstract({
      question: 'In what senses can random quantities converge, why does √n keep appearing when they do, and how does Bayes’ theorem turn evidence into knowledge?',
      findings: [
        '<strong>Four modes</strong>: almost sure convergence controls the whole future of a run, in probability only one time at a time, L² the average squared error, in distribution only the shape. Independent Bernoulli(1/n) trials converge to 0 in probability and in L², yet every run keeps showing ones: about 12 expected by n = 100 000, and never a last one.',
        '<strong>√n</strong>: variances of uncorrelated terms add, so the error of a mean shrinks like 1/√n and halving it costs four times the data. 1000 observations with correlation 0.9 between neighbours are worth only about 53 independent ones; averaging Cauchy values gains nothing.',
        '<strong>Bayes</strong>: the posterior is proportional to likelihood × prior. The same 7 successes in 20 give a mean of 0.36, 0.23 or 0.14 under three priors; after 2000 trials at the same rate they agree within 0.012.',
        '<strong>Where they disagree</strong>: with a million flips a p-value of 0.01 rejects a fair coin while its posterior probability is 0.97 (Lindley’s paradox).',
      ],
      scope: 'homework',
      sections: [['exercise', 'The exercise'], ['overview', 'The whole homework in two pictures'], ['pages', 'The pages']],
    }),
    el('p', { class: 'notice', text: NOTICE }),
    anchor('exercise', exercise()), anchor('overview', overview()), anchor('pages', pageList(PAGES)),
  ],
});
