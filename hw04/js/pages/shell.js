/* shell.js — what the header, the tab bar and the footer say on every page
   of this homework. One place to add a page to the navigation. */

/* every page, in reading order; `built` turns a page on in the tabs and the
   home page's list as its phase is finished */
export const PAGES = [
  { href: 'index.html', label: 'Home', built: true },
  { href: 'model.html', label: 'Model & paths', built: true,
    blurb: 'The two step models and what a step means; up to 50 attackers’ paths drawn as Sₖ, Sₖ/k and Sₖ/√k, with their envelopes; the first 50 steps revealed one system at a time.' },
  { href: 'distributions.html', label: 'The three quantities', built: true,
    blurb: 'Histograms of Sₙ, Sₙ/n and Sₙ/√n as n grows, with the exact law and the limit drawn over them; their variances against n (slopes +1, −1, 0) and why √n is the only scaling that neither explodes nor vanishes.' },
  { href: 'lln.html', label: 'LLN', built: true,
    blurb: 'Convergence in probability of Sₙ/n: the tail P(|Sₙ/n − μ| > ε) measured, computed exactly and bounded; how many attackers m it takes to see it; the funnel of averages.' },
  { href: 'clt.html', label: 'CLT', built: true,
    blurb: 'Convergence in distribution of Sₙ/√n to N(0, 1) in the Rademacher case: the lattice histogram against φ, and the empirical CDF against Φ.' },
  { href: 'attackers.html', label: 'Systems & attackers', built: true,
    blurb: 'What system size n and the number of attackers m do to the aggregate score, the luckiest attacker, and what it all means.' },
  { href: 'essay.html', label: 'Essay', built: true,
    blurb: 'The argument in prose, with the measured numbers and the evidence behind each claim.' },
];

/** Shell arguments for one page of hw04. @param {string} current its filename */
export const hw04Shell = (current) => ({
  title: 'HW04 · Penetration as a random walk',
  subtitle: 'LLN, variance scaling and the CLT for n systems and m attackers',
  links: PAGES.filter((p) => p.built),
  current,
  home: '../index.html',
  footer: false,   // no site footer, by the user’s request (28 Oct 2026); the notice is on the home page instead
});

/** The honesty note, shown once on the home page (hw04 has no footer). */
export const NOTICE = 'An educational model, not attack data: every step is an independent coin by assumption, and the simulations use a seeded, non-cryptographic generator (xoshiro128**) so that any run can be reproduced from its seed. Everything runs in your browser; nothing is sent anywhere.';

/* What every page shares: the step model and the run (attackers and seed),
   so that each page looks at the same simulation. */
export const STICKY = ['model', 'p', 'm', 'seed'];
export const MEMORY = 'hw04';
