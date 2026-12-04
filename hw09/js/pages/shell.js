/* shell.js — what the header and the tab bar say on every page of this
   homework. One place to add a page to the navigation. hw09 has no footer
   (as hw04–hw08): the honesty note is NOTICE, shown on the home page. */

/* every page, in reading order; `built` turns a page on in the tabs and in
   the home page's list as its phase is finished */
export const PAGES = [
  { href: 'index.html', label: 'Home', built: true },
  { href: 'correlation.html', label: 'Correlation', built: true,
    blurb: 'What r measures: the average signed rectangle around the centre, the cosine of an angle between two data vectors, and what it cannot see (Anscombe’s quartet, a parabola with r = 0).' },
  { href: 'regression.html', label: 'Least squares', built: true,
    blurb: 'The regression problem solved: minimise the squared residuals, set the two derivatives to zero, get b = s_xy / s_x² and a = ȳ − b x̄; then the slope as r in standard units, and regression to the mean.' },
  { href: 'two-lines.html', label: 'Two lines', built: true,
    blurb: 'Any data set (presets such as Galton’s heights and Kepler’s planets, pasted pairs, a CSV file, points you drag): both regression lines, and the check that r is the geometric mean of their slopes.' },
  { href: 'independence.html', label: 'Independence', built: true,
    blurb: 'Proof that independent variables are uncorrelated, and why the converse fails: zero correlation with total dependence.' },
  { href: 'nature.html', label: 'Nature', built: true,
    blurb: 'Straight lines in the sky and in living things: Kepler’s third law, a circular orbit with r = 0, Galton’s heights, the lines of Leavitt and Hubble that measured the universe, Kleiber’s 3/4 law.' },
  { href: 'essay.html', label: 'Essay', built: true,
    blurb: 'The argument in prose, with the measured numbers and the evidence behind each claim.' },
];

/** Shell arguments for one page of hw09. @param {string} current its filename */
export const hw09Shell = (current) => ({
  title: 'HW09 · Correlation and regression',
  subtitle: 'What r measures, the least-squares line, the two regression lines, independence',
  links: PAGES.filter((p) => p.built),
  current,
  home: '../index.html',
  footer: false,   // no site footer, as hw04–hw08; NOTICE is on the home page
});

/** The honesty note, shown once on the home page. */
export const NOTICE = 'An educational project. Every number is computed in your browser from the data shown: exactly, by the formulas on each page, and for the generated clouds with a seeded, non-cryptographic generator (xoshiro128**), so any cloud can be reproduced from its seed. Data you paste or load stay on your device; nothing is uploaded or stored.';

/* What the pages share: the seed of the generated clouds. */
export const STICKY = ['seed'];
export const MEMORY = 'hw09';
