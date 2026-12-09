/* shell.js — what the header and the tab bar say on every page of this
   homework. One place to add a page to the navigation. hw10 has no footer
   (as hw04–hw09): the honesty note is NOTICE, shown on the home page. */

/* every page, in reading order; `built` turns a page on in the tabs and in
   the home page's list as its phase is finished */
export const PAGES = [
  { href: 'index.html', label: 'Home', built: true },
  { href: 'interarrival.html', label: 'Interarrival times', built: true,
    blurb: 'The process simulated from its definition, and the gaps between arrivals against the exponential law λe^(−λt), with the proof and memorylessness.' },
  { href: 'arrivals.html', label: 'Arrival times', built: true,
    blurb: 'The time of the n-th arrival over many simulated paths, against the Erlang (Gamma) law, proved by counting: Sₙ ≤ t exactly when N(t) ≥ n.' },
  { href: 'parabola.html', label: 'Parabola', built: true,
    blurb: 'Least squares with y = a + bx + cx²: three derivatives, three normal equations, solved by hand on hw09’s five points and drawn against the line.' },
  { href: 'r-squared.html', label: 'R²', built: true,
    blurb: 'The coefficient of determination of the line and of the parabola, and the exact condition under which the parabola’s R² equals Pearson’s r².' },
  { href: 'nature.html', label: 'Nature and privacy', built: true,
    blurb: 'Where Poisson arrivals and parabolas show up: radioactive decay, random numbers from it, mix networks that hide who sent what, timing leaks, Galileo’s falling bodies.' },
  { href: 'essay.html', label: 'Essay', built: true,
    blurb: 'The argument in prose, with the measured numbers and the evidence behind each claim.' },
];

/** Shell arguments for one page of hw10. @param {string} current its filename */
export const hw10Shell = (current) => ({
  title: 'HW10 · The Poisson process and the parabola',
  subtitle: 'Arrival and interarrival times; the least-squares parabola and its R²',
  links: PAGES.filter((p) => p.built),
  current,
  home: '../index.html',
  footer: false,   // no site footer, as hw04–hw09; NOTICE is on the home page
});

/** The honesty note, shown once on the home page. */
export const NOTICE = 'An educational project. Every number is computed in your browser: the Poisson paths and the generated curve with a seeded, non-cryptographic generator (xoshiro128**), so any figure can be reproduced from its seed; the fits and the theoretical laws exactly, by the formulas on each page. Nothing is uploaded or stored.';

/* What the pages share: the seed, the rate λ of the Poisson pages, the data set of the regression pages. */
export const STICKY = ['seed', 'lambda', 'data', 'k', 'sigma', 'npts'];
export const MEMORY = 'hw10';
