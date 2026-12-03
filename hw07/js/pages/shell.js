/* shell.js — what the header and the tab bar say on every page of this
   homework. One place to add a page to the navigation. hw07 has no footer
   (as hw04–hw06): the honesty note is NOTICE, shown on the home page. */

/* every page, in reading order; `built` turns a page on in the tabs and in
   the home page's list as its phase is finished */
export const PAGES = [
  { href: 'index.html', label: 'Home', built: true },
  { href: 'procedure.html', label: 'Procedure', built: true,
    blurb: 'The whole exercise on one page: what independence means in probability and in statistics, then on any dataset (Berkeley, a generator, or your own CSV) the table, its marginal and conditional frequencies, the expected counts, χ² and its p-value, the decision, and the table filling as the data arrive.' },
  { href: 'causality.html', label: 'Association vs causality', built: true,
    blurb: 'Why a dependence found by χ² is not yet a cause: Berkeley 1973 and Simpson’s paradox, a common cause, a mediator, a selection, what randomisation does, and why a 99 % accurate alarm is mostly wrong.' },
  { href: 'generators.html', label: 'Random generators', built: true,
    blurb: 'One application: randomness is independence of consecutive outputs. The last bits of a linear congruential generator (LCG) fail at once; its first bits pass and are still predictable.' },
  { href: 'nature.html', label: 'Nature', built: true,
    blurb: 'Independence and its failures outside mathematics: Mendel’s peas and linked genes, Snow’s cholera map, storks and babies, Shannon’s secrecy.' },
  { href: 'essay.html', label: 'Essay', built: true,
    blurb: 'The argument in prose, with the measured numbers and the evidence behind each claim.' },
];

/** Shell arguments for one page of hw07. @param {string} current its filename */
export const hw07Shell = (current) => ({
  title: 'HW07 · Statistical independence',
  subtitle: 'Contingency tables, χ², and association vs causality',
  links: PAGES.filter((p) => p.built),
  current,
  home: '../index.html',
  footer: false,   // no site footer, as hw04–hw06; NOTICE is on the home page
});

/** The honesty note, shown once on the home page. */
export const NOTICE = 'An educational project. Every number is computed in your browser; the Berkeley counts are the published 1973 data, everything else is simulated with a seeded, non-cryptographic generator (xoshiro128**), so any run can be reproduced from its seed. The weak generators and the side-channel traces are deliberate, labelled simulations. A CSV you load is read on your device and never leaves it.';

/* What the pages share: the seed of every simulation. */
export const STICKY = ['seed'];
export const MEMORY = 'hw07';
