/* shell.js — what the header and the tab bar say on every page of this
   homework. One place to add a page to the navigation. hw08 has no footer
   (as hw04–hw07): the honesty note is NOTICE, shown on the home page. */

/* every page, in reading order; `built` turns a page on in the tabs and in
   the home page's list as its phase is finished */
export const PAGES = [
  { href: 'index.html', label: 'Home', built: true },
  { href: 'convergence.html', label: 'Convergence', built: true, phase: 'P2',
    blurb: 'Four ways a sequence of random variables can converge — almost surely, in probability, in L², in distribution — what each one promises, which implies which, and a counterexample for every arrow that is missing.' },
  { href: 'limits.html', label: 'LLN and CLT', built: true, phase: 'P2',
    blurb: 'Which limit theorem uses which mode, and why: the weak and the strong law side by side, the CLT as a histogram that settles and a path that does not, Slutsky, and the other results of statistics that rest on them.' },
  { href: 'root-n.html', label: 'Why √n', built: true, phase: 'P3',
    blurb: 'Variances add, standard deviations do not: where √n comes from, what correlation and heavy tails do to it, and why halving an error costs four times the data.' },
  { href: 'conditional.html', label: 'Conditional probability', built: true, phase: 'P3',
    blurb: 'Conditioning as restricting and renormalising, in probability and in statistics; Bayes’ theorem, and how independent pieces of evidence multiply the odds.' },
  { href: 'updating.html', label: 'Bayesian updating', built: true, phase: 'P4',
    blurb: 'Prior, likelihood, posterior: what each one is, how Bayes’ theorem combines them, and three beliefs learning from the same stream of data.' },
  { href: 'priors.html', label: 'Priors and conclusions', built: true, phase: 'P4',
    blurb: 'How much the prior decides, when it fades and when it does not: examples with their applications, advantages and limits, and Lindley’s paradox, where two schools read the same data in opposite ways.' },
  { href: 'nature.html', label: 'Nature', built: true, phase: 'P4',
    blurb: 'Convergence and updating outside mathematics: thermodynamics, Brownian motion, a game most players lose, the brain, a search in the ocean.' },
  { href: 'essay.html', label: 'Essay', built: true, phase: 'P5',
    blurb: 'The argument in prose, with the measured numbers and the evidence behind each claim.' },
];

/** Shell arguments for one page of hw08. @param {string} current its filename */
export const hw08Shell = (current) => ({
  title: 'HW08 · Convergence and Bayes',
  subtitle: 'Modes of convergence, the √n, and Bayesian inference',
  links: PAGES.filter((p) => p.built),
  current,
  home: '../index.html',
  footer: false,   // no site footer, as hw04–hw07; NOTICE is on the home page
});

/** The honesty note, shown once on the home page. */
export const NOTICE = 'An educational project. Every number is computed in your browser: exactly where a formula exists, otherwise by simulation with a seeded, non-cryptographic generator (xoshiro128**), so any run can be reproduced from its seed. The alarms, exploits and response times in the examples are invented to show the mathematics; nothing here describes a real system.';

/* What the pages share: the seed of every simulation. */
export const STICKY = ['seed'];
export const MEMORY = 'hw08';
