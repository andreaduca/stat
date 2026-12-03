/* shell.js — what the header and the tab bar say on every page of this
   homework. One place to add a page to the navigation. hw08 has no footer
   (as hw04–hw07): the honesty note is NOTICE, shown on the home page. */

/* every page, in reading order; `built` turns a page on in the tabs and in
   the home page's list as its phase is finished */
export const PAGES = [
  { href: 'index.html', label: 'Home', built: true },
  { href: 'convergence.html', label: 'Convergence', built: true,
    blurb: 'The four modes of convergence, which implies which (with a counterexample for each arrow that fails), and their roles: the weak and the strong law of large numbers, the CLT, and the other results that rest on them.' },
  { href: 'root-n.html', label: 'Why √n', built: true,
    blurb: 'Variances add, standard deviations do not: where √n comes from, what independence adds, what correlation and heavy tails do to it, and the √n of intervals, tests and posteriors.' },
  { href: 'conditional.html', label: 'Conditional probability', built: true,
    blurb: 'Conditioning as restricting and renormalising, in probability and in statistics; Bayes’ theorem as one tree; independent pieces of evidence multiply the odds.' },
  { href: 'updating.html', label: 'Prior → posterior', built: true,
    blurb: 'Prior, likelihood, posterior: how Bayes combines them, three beliefs learning from the same data, why updating is central, and examples of how much the prior and the likelihood decide.' },
  { href: 'nature.html', label: 'Nature', built: true,
    blurb: 'The same ideas in the world: a litre of gas, random walks in water and in the Sun, a game most players lose, a search in the ocean, the way we see.' },
  { href: 'essay.html', label: 'Essay', built: true,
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
