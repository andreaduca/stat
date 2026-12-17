/* shell.js — what the header and the tab bar say on every page of this
   homework. One place to add a page to the navigation. hw11 has no footer
   (as hw04–hw10): the honesty note is NOTICE, shown on the home page. */

/* every page, in reading order; `built` turns a page on in the tabs and in
   the home page's list as its phase is finished */
export const PAGES = [
  { href: 'index.html', label: 'Home', built: true },
  { href: 'processes.html', label: 'GBM and OU', built: false,
    blurb: 'hw04’s random walk, rescaled into Brownian motion, then changed by one line into Geometric Brownian Motion (the step grows with the level) and into the Ornstein–Uhlenbeck process (a pull back to a level), all three on the same random shocks.' },
  { href: 'compare.html', label: 'Comparing the paths', built: false,
    blurb: 'The three processes measured on 2 000 paths against their exact laws: a spread that explodes or settles, a lognormal against a normal, a shock never forgotten or forgotten exponentially.' },
  { href: 'poisson-limit.html', label: 'The Poisson limit', built: false,
    blurb: 'n trials with two rare outcomes of probability λ₁/n and λ₂/n: the multinomial counts tend to two independent Poisson variables, proved term by term, with the exact distance shrinking like 1/n.' },
  { href: 'inequalities.html', label: 'Markov and Chebyshev', built: false,
    blurb: 'Both inequalities proved for sums and for integrals, the laws that reach them exactly, and how far they are from the true tails of common laws and of the simulated processes.' },
  { href: 'nature.html', label: 'Nature, universe, geometry', built: false,
    blurb: 'Where the same mathematics appears: Brownian motion and the size of atoms, a particle held by friction, the ocean as a memory of the weather, growth in a noisy world, bombs falling at random, and the thin shell of a high-dimensional sphere.' },
  { href: 'essay.html', label: 'Essay', built: false,
    blurb: 'The argument in prose, with the measured numbers and the evidence behind each claim.' },
];

/** Shell arguments for one page of hw11. @param {string} current its filename */
export const hw11Shell = (current) => ({
  title: 'HW11 · Random growth, mean reversion, rare events and tail bounds',
  subtitle: 'GBM and Ornstein–Uhlenbeck; the Poisson limit of the multinomial; Markov and Chebyshev',
  links: PAGES.filter((p) => p.built),
  current,
  home: '../index.html',
  footer: false,   // no site footer, as hw04–hw10; NOTICE is on the home page
});

/** The honesty note, shown once on the home page. */
export const NOTICE = 'An educational project. Every number is computed in your browser: the paths with a seeded, non-cryptographic generator (xoshiro128**), so any figure can be reproduced from its seed; the exact laws, the multinomial probabilities and the bounds by the formulas on each page. Nothing is uploaded or stored.';

/* What the pages share: the seed, the parameters of the processes, the rates and n of the Poisson limit. */
export const STICKY = ['seed', 'x0', 'sigma', 'mu', 'theta', 'm', 'T', 'paths', 'noise', 'l1', 'l2', 'n'];
export const MEMORY = 'hw11';
