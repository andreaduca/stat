/* nature-page.js — correlation and regression in the sky and in living things, in five short items:
   Kepler's third law as a straight line on log axes (NASA data, r = 0.9999993), a circular orbit whose x and
   y are uncorrelated though one fixes the other, Galton's heights and regression to the mean (HistData),
   Leavitt's and Hubble's lines that measured the universe, and Kleiber's 3/4 law against the 2/3 of
   geometry. Three figures from published data; the sources were checked in Dec 2026 (docs/plans/hw09.md).
   No dock: nothing here is random. */

import { el, pageLink } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { plot } from '../../../assets/js/ui/plot.js';
import { m, M } from '../../../assets/js/ui/math.js';

import { summary, regressionLines, angleBetween, standardise } from '../core/bivariate.js';
import { kepler, galton, PLANETS } from '../core/datasets.js';

import { frame, svgNode } from '../../../assets/js/ui/frame.js';
import { legend, evidenceHtml, abstract, anchor, cloudPlot, card, p, YX, XY, INK, MUTED } from './widgets.js';
import { hw09Shell, PAGES, STICKY, MEMORY } from './shell.js';

const S = evidenceHtml('S'), T = evidenceHtml('T');
const link = (href, text) => pageLink(PAGES, href, text);
const why = (text) => p(`<em>Why this plot.</em> ${text}`, 'small fig-why');
const STRIP = 'var(--c-third)';

/* ---------- 1 · Kepler ---------- */

function keplerFigure() {
  const d = kepler(), s = summary(d.x, d.y), L = regressionLines(s).yOnX;
  const F = frame({ xr: [-0.6, 1.75], yr: [-0.9, 2.6], width: 560, height: 320, xTitle: 'log₁₀ (distance from the Sun ÷ Earth’s)', yTitle: 'log₁₀ (orbital period ÷ one year)', label: `the eight planets on logarithmic axes: a straight line with slope ${L.b.toFixed(3)}` });
  F.layer.append(svgNode('line', { x1: F.X(-0.6), x2: F.X(1.75), y1: F.Y(L.a + L.b * -0.6), y2: F.Y(L.a + L.b * 1.75), class: 'reg yx' }));
  d.x.forEach((xv, i) => {
    F.layer.append(svgNode('circle', { cx: F.X(xv), cy: F.Y(d.y[i]), r: 5, class: 'pt' }));
    F.layer.append(svgNode('text', { x: F.X(xv) + 9, y: F.Y(d.y[i]) + 15, class: 'plabel' }, d.names[i]));
  });
  return el('div', {}, [
    F.wrap,
    legend([['dot', INK, 'the eight planets (NASA fact sheet)'], ['line', YX, `least-squares line: slope ${L.b.toFixed(3)}, r = ${s.r.toFixed(7)}`]]),
    why(`From Mercury (88 days) to Neptune (165 years) the periods span a factor of 680, yet on logarithmic axes the planets sit on one line. Its slope, ${L.b.toFixed(3)}, is Kepler’s 3/2 (the small gap is the rounding of the table), and the two regression lines meet at an angle of ${angleBetween(s).toFixed(2)}°: with ${m`|r|`} this close to 1, predicting the year from the distance and the distance from the year is the same line (${link('two-lines.html', 'Two lines')} with the Kepler preset).`),
  ]);
}

/* ---------- 2 · a circular orbit ---------- */

function orbitFigure() {
  const x = [], y = [];
  for (let k = 0; k < 12; k++) { x.push(Math.cos((2 * Math.PI * k) / 12)); y.push(Math.sin((2 * Math.PI * k) / 12)); }
  const s = summary(x, y);
  return { s, node: el('figure', { class: 'mini' }, [
    cloudPlot({ x, y, width: 300, height: 290, r: 4.5, xr: [-1.35, 1.35], yr: [-1.3, 1.3], xTitle: 'x (AU)', yTitle: 'y (AU)', label: `Earth on a circular orbit at twelve monthly positions: r = ${Math.abs(s.r) < 1e-12 ? 0 : s.r.toFixed(3)}, the two regression lines horizontal and vertical` }),
    el('figcaption', { html: `Twelve monthly positions, ${m`r = ${Math.abs(s.r) < 1e-12 ? 0 : s.r.toExponential(0)}`}.` }),
  ]) };
}

/* ---------- 3 · Galton ---------- */

function galtonFigure() {
  const d = galton(), s = summary(d.x, d.y), L = regressionLines(s).yOnX;
  const cols = [...new Set(d.x)].sort((a, b) => a - b).map((xv) => {
    const ys = d.y.filter((_, i) => d.x[i] === xv);
    return { xv, k: ys.length, mean: ys.reduce((a, v) => a + v, 0) / ys.length };
  }).filter((c) => c.k >= 10);
  const sdSlope = s.sy / s.sx;
  const xr = [63.5, 73.5];
  return { s, L, node: el('div', {}, [
    plot({
      x: { min: xr[0], max: xr[1], title: 'mid-parent height (inches)' }, y: { min: 61, max: 75, title: 'child height (inches)' }, width: 560, height: 320,
      layers: [
        { type: 'points', points: d.x.map((v, i) => [v + 0.18 * Math.sin(i * 12.9898), d.y[i] + 0.18 * Math.cos(i * 78.233)]), color: MUTED, r: 1.7, hover: false },
        { type: 'line', points: xr.map((v) => [v, s.my + sdSlope * (v - s.mx)]), color: INK, dash: true, label: 'SD line', hover: false },
        { type: 'line', points: xr.map((v) => [v, L.a + L.b * v]), color: YX, label: 'regression line', hover: false },
        { type: 'points', points: cols.map((c) => [c.xv, c.mean]), color: STRIP, r: 5, label: 'average child height' },
      ],
      label: `Galton's 928 children against their mid-parents: the column averages follow the regression line of slope ${L.b.toFixed(2)}, flatter than the SD line`,
    }),
    legend([['dot', MUTED, '928 children (shifted by less than ¼ inch so equal pairs show)'], ['dash', INK, `SD line, slope s_y/s_x = ${sdSlope.toFixed(2)}`], ['line', YX, `regression line, slope ${L.b.toFixed(3)}`], ['dot', STRIP, 'average child height for each mid-parent height']]),
    why(`The averages of the children, column by column, lie on the flatter teal line, not on the dashed line that follows the cloud. Parents 3 inches above average have children about ${(3 * L.b).toFixed(1)} inches above average. The points were moved by less than a quarter of an inch for the picture only, because Galton recorded heights in classes and many pairs coincide; every number uses the data as published.`),
  ]) };
}

startPage({
  shell: hw09Shell('nature.html'),
  sticky: STICKY,
  memory: MEMORY,
  render: () => {
    const orbit = orbitFigure(), gal = galtonFigure(), kep = summary(kepler().x, kepler().y);
    const kLine = regressionLines(kep).yOnX;
    const hubbleTime = (H) => 977.8 / H;   // 1/H0 in billions of years, for H0 in km/s/Mpc (1 Mpc = 3.086 × 10¹⁹ km)
    const span = Math.log10(4000 / 0.02);   // decades of body mass from a mouse (20 g) to an elephant (4 t)
    return [
      abstract({
        question: 'Where do correlation and regression lines appear in nature and in the universe?',
        findings: [
          `<strong>Kepler’s third law</strong> is a straight line on log axes: the eight planets give slope ${kLine.b.toFixed(3)} (theory 3/2) and ${m`r = ${kep.r.toFixed(7)}`}.`,
          `<strong>A circular orbit</strong> has ${m`r = 0`} between x and y, though one fixes the other up to a sign: dependence without correlation, in the sky.`,
          `<strong>Galton’s heights</strong>: children of tall parents are tall, but less so; slope ${gal.L.b.toFixed(3)} from his 928 children (he reported about 2/3).`,
          `<strong>Lines that measured the universe</strong>: Leavitt’s period–luminosity line gave distances, Hubble’s velocity–distance line gave the expansion; a slope of 70 km/s/Mpc means ${m`1/H_0 \approx 14`} billion years.`,
          '<strong>Kleiber’s law</strong>: a regression slope (3/4) on log axes decides between two theories of how animals use energy.',
        ],
        sections: [['kepler', 'Kepler’s third law'], ['orbit', 'A circular orbit'], ['galton', 'Galton’s heights'], ['hubble', 'Leavitt and Hubble'], ['kleiber', 'Kleiber’s law']],
      }),
      anchor('kepler', card('Kepler’s third law: a straight line through the planets', [
        p(`Kepler found in 1619 that the square of a planet’s year grows like the cube of its distance from the Sun. Newton’s gravity explains it exactly ${T} (for a planet much lighter than the Sun, of mass ${m`M`}):`),
        el('div', { class: 'eq', html: M`T^2 &= \frac{4\pi^2}{G M}\, a^3 \\ \log T &= \tfrac{3}{2}\,\log a + \text{const}` }),
        p(`A power law becomes a straight line once both axes are logarithms, and its exponent becomes the slope. So a regression on the logarithms measures the law.`),
        keplerFigure(),
      ])),
      anchor('orbit', card('A circular orbit: dependence without correlation', [
        el('div', { class: 'cols' }, [
          orbit.node,
          el('div', {}, [
            p(`Earth’s orbit is nearly a circle of radius 1 AU. Take its position every month: ${m`x = \cos\theta`}, ${m`y = \sin\theta`}. Knowing ${m`x`} fixes ${m`y`} up to its sign, ${m`y = \pm\sqrt{1 - x^2}`}: as dependent as can be.`),
            p(`Yet ${m`r = 0`} ${T}. Over a full turn every point ${m`(x, y)`} has partners ${m`(x, -y)`} and ${m`(-x, y)`}, so the signed rectangles of the covariance cancel (${link('correlation.html', 'Correlation')}). Both regression lines are flat and upright: the best straight-line guess of ${m`y`} from ${m`x`} is always 0. The same as ${m`Y = X^2`} on the ${link('independence.html', 'Independence')} page: zero correlation says only that no straight line helps.`),
            p('Drawn as a circle for clarity: the real orbit is an ellipse so close to a circle that the picture would look the same.', 'small muted'),
          ]),
        ]),
      ])),
      anchor('galton', card('Galton’s heights: regression to the mean', [
        p(`Francis Galton measured 928 adult children and their parents (1886). Tall parents had tall children, but on average <em>less</em> tall; short parents, children less short. He called it “regression towards mediocrity”, and the word stayed: every least-squares line is still called a regression ${S}. Galton estimated the factor at about 2/3; the 928 pairs give ${gal.L.b.toFixed(3)}, with ${m`r = ${gal.s.r.toFixed(3)}`}.`),
        gal.node,
        p(`Nothing pulls children back to the average. Parents’ heights are part inheritance and part luck, and the luck is not inherited; selecting tall parents selects lucky ones too. It works backwards as well: tall children have parents taller than average, but less so (${link('two-lines.html', 'the other line')}).`, 'small'),
      ])),
      anchor('hubble', card('Leavitt and Hubble: lines that measured the universe', [
        p(`<strong>Leavitt, 1912.</strong> In the Small Magellanic Cloud, all at about the same distance from us, Henrietta Leavitt studied 25 Cepheid stars, which pulse with a regular period. Their apparent brightness (in magnitudes) against the logarithm of the period fell on a straight line ${S}. Once the line is calibrated, a Cepheid’s period gives its true brightness, and comparing it with how bright it looks gives its distance: the first rung of the ladder of cosmic distances.`),
        p(`<strong>Hubble, 1929.</strong> With distances of galaxies from that ladder, Edwin Hubble plotted their velocities (from the redshift of their light) against distance and found a line through the origin, ${m`v = H_0\, d`} ${S}. Lemaître had found the same ratio in 1927. The slope ${m`H_0`} is the expansion rate of the universe, and ${m`1/H_0`} is a time: for ${m`H_0 = 70`} km/s/Mpc it is ${hubbleTime(70).toFixed(1)} billion years, the order of the age of the universe.`),
        p(`Hubble’s own slope was about <strong>500</strong> km/s/Mpc, against 67.4 ± 0.5 from the Planck satellite (2018) and 73.0 ± 1.0 from Cepheids and supernovae (SH0ES, 2022) ${S}. The data were fine; the distances were miscalibrated. <strong>A regression slope is only as good as the scale of its x values</strong>: with 500, ${m`1/H_0`} would be ${hubbleTime(500).toFixed(1)} billion years, less than the age of the Earth. The gap between 67 and 73 that remains today, the “Hubble tension”, is an open question.`),
      ])),
      anchor('kleiber', card('Kleiber’s law: a slope decides between two theories', [
        p(`An animal loses heat through its skin. For animals of the same shape, the skin grows like the length squared, the body like the length cubed, so ${m`\text{surface} \propto \text{mass}^{2/3}`}: if metabolism had to match the heat lost, it would grow like ${m`\text{mass}^{2/3}`} (the “surface law”, Rubner 1883). Max Kleiber regressed the logarithm of metabolic rate on the logarithm of body mass and found a slope of about <strong>3/4</strong>, not 2/3 (Kleiber, <em>Hilgardia</em> 1932 ${S}).`),
        p(`On log axes both laws are straight lines, and only the slope tells them apart. The difference looks small, but from a mouse (20 g) to an elephant (4 t) the mass spans ${span.toFixed(1)} decades, and the two lines end ${(10 ** ((0.75 - 2 / 3) * span)).toFixed(1)} times apart. Why 3/4 is still debated; the slope itself is one of the best-established regressions in biology.`),
      ])),
      p('Sources looked up in December 2026: the NASA Planetary Fact Sheet and R’s HistData package (data downloaded and recomputed here); encyclopedia articles and bibliographic records for the history (details in the project notes).', 'small muted'),
    ];
  },
});
