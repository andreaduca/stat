/* shell.js — what the header and the tab bar say on every page of this
   homework. One place to add a page to the navigation. hw05 has no footer
   (as hw04, user's choice 5 Nov 2026): the honesty note is NOTICE, shown on
   the home page. */

/* every page, in reading order; `built` turns a page on in the tabs and in
   the home page's list as its phase is finished */
export const PAGES = [
  { href: 'index.html', label: 'Home', built: true },
  { href: 'welford.html', label: 'Welford (Ex. 1)', built: true,
    blurb: 'The recurrences for SS and the variance derived the way Knuth derives the running mean; the mechanism drawn step by step; the 3-line code; and why it is stable where the textbook formula returns a negative variance.' },
  { href: 'hackers.html', label: 'Hackers (Ex. 2)', built: true,
    blurb: 'HW4 with 0–10 scores: m hackers attack n systems each, Welford per hacker, the averages of the sample means and variances against μ and σ², and why this is what inference rests on.' },
  { href: 'n-effect.html', label: 'Effect of n', built: true,
    blurb: 'The same experiment for n from 2 to 1000: the spread of the sample means and variances falls like 1/n around centres that do not move.' },
  { href: 'intervals.html', label: 'Intervals', built: true,
    blurb: 'Extension: do 95 % intervals contain the truth 95 % of the time? Yes for the mean, as n grows; not for the variance, by an amount set by the tails.' },
  { href: 'nature.html', label: 'Nature', built: true,
    blurb: 'The same facts in nature: the wisdom of crowds, a gas and photon shot noise (1/√N), Brownian motion (a variance as a measurement).' },
  { href: 'essay.html', label: 'Essay', built: true,
    blurb: 'The argument in prose, with the measured numbers and the evidence behind each claim.' },
];

/** Shell arguments for one page of hw05. @param {string} current its filename */
export const hw05Shell = (current) => ({
  title: 'HW05 · Welford, sampling mean and variance',
  subtitle: 'Running statistics, unbiased estimators, and m hackers × n systems',
  links: PAGES.filter((p) => p.built),
  current,
  home: '../index.html',
  footer: false,   // no site footer, as hw04 (user's choice, 5 Nov 2026); NOTICE is on the home page
});

/** The honesty note, shown once on the home page. */
export const NOTICE = 'An educational model, not attack data: the 0–10 scores come from a distribution chosen by assumption, and every simulation uses a seeded, non-cryptographic generator (xoshiro128**) so that any run can be reproduced from its seed. The differential-privacy noise is a simulation of the mechanism, not a deployable implementation. Everything runs in your browser; nothing is sent anywhere.';

/* What every page shares: the score distribution and the run (hackers m,
   systems n, seed), so that each page looks at the same experiment. */
export const STICKY = ['dist', 'p', 'a', 'b', 'm', 'n', 'seed'];
export const MEMORY = 'hw05';
