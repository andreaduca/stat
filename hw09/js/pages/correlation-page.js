/* correlation-page.js — what r measures. Covariance as the average signed rectangle around the centre;
   r as the covariance of standardised variables; the geometry (r is the cosine of the angle between the
   two centred data vectors, so |r| ≤ 1, and the projection that becomes the regression slope); a row of
   clouds to calibrate the eye; what r cannot see (Anscombe's quartet, a parabola with r = 0). */

import { el, field, pageLink, explain } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { table as dataTable } from '../../../assets/js/ui/lab.js';
import { m, M, svgTex } from '../../../assets/js/ui/math.js';
import { show, onCommit, numberOr } from '../../../assets/js/ui/dock.js';

import { summary } from '../core/bivariate.js';
import { bivariateNormal, ANSCOMBE, parabola } from '../core/datasets.js';

import { readInputs, dock, rejected } from './inputs.js';
import { frame, svgNode } from '../../../assets/js/ui/frame.js';
import { legend, symbols, evidenceHtml, abstract, anchor, cloudPlot, range, card, p, h3, YX, XY, INK, MUTED } from './widgets.js';
import { hw09Shell, PAGES, STICKY, MEMORY } from './shell.js';

const T = evidenceHtml('T');
const link = (href, text) => pageLink(PAGES, href, text);
const disp = (tex) => el('div', { class: 'eq', html: M`${tex}` });
const minus = (v) => String(v).replace('-', '−');
const f2 = (v) => minus(v.toFixed(2)), f3 = (v) => minus(v.toFixed(3));

/* ---------- the dock: ρ and n of the cloud in the first two cards ---------- */

function readPage(state) {
  const rho = numberOr(state.rho, 0.6), n = numberOr(state.n, 30);
  let error = null;
  if (!(rho >= -1 && rho <= 1)) error = `the correlation ρ must be between −1 and 1 (got ${rho}).`;
  else if (!(Number.isInteger(n) && n >= 5 && n <= 300)) error = `n must be an integer between 5 and 300 (got ${n}).`;
  return { rho, n, error };
}

const OWN = {
  id: 'corr', label: 'this page',
  build(apply, later) {
    const rho = el('input', { type: 'number', class: 'num', min: -1, max: 1, step: 0.1, 'aria-label': 'population correlation rho' });
    const n = el('input', { type: 'number', class: 'num', min: 5, max: 300, step: 5, 'aria-label': 'number of points n' });
    onCommit(rho, () => apply({ rho: rho.value }), later);
    onCommit(n, () => apply({ n: n.value }), later);
    return { nodes: [el('div', { class: 'row' }, [field('correlation ρ', rho), field('points n', n)])], refresh(v) { show(rho, v.rho); show(n, v.n); } };
  },
  summary: (v) => `ρ = ${minus(v.rho)}, n = ${v.n}`,
  notes: [
    '<strong>correlation ρ</strong>: the correlation of the law the cloud of the first two cards is drawn from (−1 to 1). The cloud’s own r scatters around it, more for small n.',
    '<strong>points n</strong>: how many points that cloud has (5 to 300). Few points make the rectangles easy to see.',
  ],
};

/* ---------- 1 · covariance: the average signed rectangle ---------- */

function rectangles(d, s) {
  const xr = range(d.x), yr = range(d.y);
  const F = frame({ xr, yr, width: 460, height: 320, label: `the cloud of ${d.x.length} points, each joined to the centre by a rectangle: teal where the signs of the two deviations agree, orange where they differ` });
  const cx = F.X(s.mx), cy = F.Y(s.my);
  d.x.forEach((xv, i) => {
    const px = F.X(xv), py = F.Y(d.y[i]), pos = (xv - s.mx) * (d.y[i] - s.my) >= 0;
    F.layer.append(svgNode('rect', { x: Math.min(px, cx), y: Math.min(py, cy), width: Math.abs(px - cx), height: Math.abs(py - cy), class: `sq ${pos ? 'pos' : 'neg'}` }));
  });
  F.layer.append(svgNode('line', { x1: cx, x2: cx, y1: F.px.t, y2: F.px.t + F.px.h, class: 'axis-mean' }));
  F.layer.append(svgNode('line', { y1: cy, y2: cy, x1: F.px.l, x2: F.px.l + F.px.w, class: 'axis-mean' }));
  for (const [qx, qy, sign] of [[1, -1, '+'], [-1, 1, '+'], [-1, -1, '−'], [1, 1, '−']]) {
    F.layer.append(svgNode('text', { x: cx + qx * (F.px.w / 4), y: cy + qy * (F.px.h / 4) + 10, class: `quad ${sign === '+' ? 'pos' : 'neg'}`, 'text-anchor': 'middle' }, sign));
  }
  d.x.forEach((xv, i) => F.layer.append(svgNode('circle', { cx: F.X(xv), cy: F.Y(d.y[i]), r: 3.2, class: 'pt' })));
  F.layer.append(svgNode('circle', { cx, cy, r: 6, class: 'centre' }));
  return F.wrap;
}

function covarianceCard(d, s, rho) {
  let pos = 0, neg = 0, np = 0;
  d.x.forEach((xv, i) => { const a = (xv - s.mx) * (d.y[i] - s.my); if (a >= 0) { pos += a; np++; } else neg -= a; });
  return card('Covariance: the average signed rectangle', [
    el('div', { class: 'cols' }, [
      el('div', {}, [
        rectangles(d, s),
        legend([['bar', YX, `positive: x and y on the same side of their means (${np})`], ['bar', XY, `negative: opposite sides (${d.x.length - np})`], ['dot', 'var(--accent)', 'the centre (x̄, ȳ)']]),
      ]),
      el('div', {}, [
        p(`Join each point to the centre ${m`(\bar x, \bar y)`}. The rectangle has sides ${m`x_i - \bar x`} and ${m`y_i - \bar y`}; its area counts as <strong>positive</strong> when both deviations have the same sign (up-right or down-left of the centre) and <strong>negative</strong> otherwise. The covariance is their average:`),
        disp('s_{xy} = \\frac{1}{n}\\sum_{i=1}^{n} (x_i - \\bar x)(y_i - \\bar y)'),
        symbols([
          ['x_i, y_i', `the two measurements of point ${m`i`}, out of ${m`n`}`],
          ['\\bar x, \\bar y', `the means: here ${f2(s.mx)} and ${f2(s.my)}`],
          ['s_{xy}', 'the covariance: positive if the points rise together, negative if one falls as the other rises'],
        ]),
        p(`Here: positive area ${f2(pos)}, negative ${f2(neg)}, so ${m`s_{xy} = (${f2(pos)} - ${f2(neg)})/${d.x.length} = ${f2(s.cov)}`}.`),
        p(`<strong>Its flaw: units.</strong> Measure ${m`x`} in centimetres instead of metres and every rectangle, so ${m`s_{xy}`}, grows 100 times, though nothing about the relationship changed.`),
      ]),
    ]),
    h3('The fix: measure each deviation in its own standard deviations'),
    disp('r = \\frac{s_{xy}}{s_x\\, s_y} = \\frac{1}{n}\\sum_{i=1}^{n} \\frac{x_i - \\bar x}{s_x}\\cdot\\frac{y_i - \\bar y}{s_y}'),
    symbols([
      ['s_x, s_y', `the standard deviations, ${m`s_x = \sqrt{\tfrac{1}{n}\sum (x_i - \bar x)^2}`}: here ${f2(s.sx)} and ${f2(s.sy)}`],
      ['r', `the correlation coefficient: the covariance of the z-scores. Here ${m`r = ${f2(s.cov)} / (${f2(s.sx)} \cdot ${f2(s.sy)}) = ${f3(s.r)}`}`],
    ]),
    p(`Rescaling or shifting ${m`x`} or ${m`y`} leaves ${m`r`} unchanged (a negative factor only flips its sign). The cloud was drawn from a law with ${m`\rho = ${minus(rho)}`}; its own ${m`r = ${f3(s.r)}`} differs by chance, less as ${m`n`} grows. Dividing by ${m`n`} or ${m`n - 1`} does not matter: the factor cancels between the top and the bottom.`),
  ]);
}

/* ---------- 2 · the geometry: r is a cosine ---------- */

function vectors(r) {
  const s = svgNode('svg', { viewBox: '0 0 380 230', class: 'vec', role: 'img', 'aria-label': `two unit vectors at an angle whose cosine is r = ${f3(r)}; the projection of one on the other has length r` });
  const ox = 150, oy = 190, L = 150, th = Math.acos(Math.max(-1, Math.min(1, r)));
  const vx = ox + L * Math.cos(th), vy = oy - L * Math.sin(th), fx = ox + L * r;
  s.append(svgNode('line', { x1: ox - L, x2: ox + L + 20, y1: oy, y2: oy, class: 'base' }));
  s.append(svgNode('line', { x1: ox, y1: oy, x2: fx, y2: oy, class: 'proj' }));
  s.append(svgNode('line', { x1: vx, y1: vy, x2: fx, y2: oy, class: 'resid' }));
  s.append(svgNode('line', { x1: ox, y1: oy, x2: ox + L, y2: oy, class: 'u' }));
  s.append(svgNode('line', { x1: ox, y1: oy, x2: vx, y2: vy, class: 'v' }));
  const a = 28, arc = svgNode('path', { d: `M${ox + a} ${oy} A${a} ${a} 0 0 0 ${ox + a * Math.cos(th)} ${oy - a * Math.sin(th)}`, class: 'arc' });
  s.append(arc);
  const lab = (x, y, tex, cls = 'vlbl', anchor = 'middle') => { const t = svgNode('text', { x, y, 'text-anchor': anchor, class: cls }); s.append(svgTex(t, tex)); };
  lab(ox + L + 4, oy + 20, 'u', 'vlbl u', 'end');
  lab(vx + (Math.cos(th) >= 0 ? 10 : -10), vy - 4, 'v', 'vlbl v', Math.cos(th) >= 0 ? 'start' : 'end');
  lab(ox + (a + 14) * Math.cos(th / 2), oy - (a + 14) * Math.sin(th / 2) + 4, '\\theta');
  lab((ox + fx) / 2, oy + 20, `r = ${f2(r)}`, 'vlbl proj');
  return el('div', { class: 'chart' }, [s]);
}

function geometryCard(s) {
  const deg = (Math.acos(Math.max(-1, Math.min(1, s.r))) * 180) / Math.PI;
  return card('The geometry: r is a cosine', [
    el('div', { class: 'cols' }, [
      el('div', {}, [
        p(`Write the ${m`n`} deviations of each variable as one vector: ${m`u = (x_1 - \bar x, \ldots, x_n - \bar x)`} and ${m`v = (y_1 - \bar y, \ldots, y_n - \bar y)`}. The sum in ${m`r`} is their dot product, and the two square roots are their lengths:`),
        disp('r &= \\frac{\\sum (x_i - \\bar x)(y_i - \\bar y)}{\\sqrt{\\sum (x_i - \\bar x)^2}\\,\\sqrt{\\sum (y_i - \\bar y)^2}} \\\\ &= \\frac{u \\cdot v}{|u|\\,|v|} = \\cos\\theta'),
        symbols([['u, v', `two arrows in ${m`n`}-dimensional space, one coordinate per data point`], ['\\theta', `the angle between them: here ${deg.toFixed(1)}°, so ${m`\cos\theta = ${f3(s.r)}`}`]]),
        p(`Two vectors always lie in one plane, so the picture is exact whatever ${m`n`} is. ${T} A cosine lies between −1 and 1, hence ${m`-1 \le r \le 1`}. ${m`r = \pm 1`} when ${m`v`} is a multiple of ${m`u`}, which means every point lies on one straight line; ${m`r = 0`} when they are perpendicular.`),
      ]),
      el('div', {}, [
        vectors(s.r),
        legend([['line', INK, 'u and v scaled to length 1'], ['line', YX, 'the shadow of v on u: length r'], ['dash', MUTED, 'what is left, perpendicular to u']]),
        p(`<strong>The shadow is the regression.</strong> The multiple of ${m`u`} closest to ${m`v`} is its perpendicular shadow, and in standard units its length is ${m`r`}. That is the least-squares slope: the dashed leftover is the residual, perpendicular to ${m`u`} because the best fit leaves nothing of ${m`x`} in it (${link('regression.html', 'Least squares')}).`, 'small'),
      ]),
    ]),
    explain([
      `Why |r| ≤ 1 without pictures (Cauchy–Schwarz): for every number ${m`t`}, ${m`|v - t u|^2 = |v|^2 - 2t\,(u \cdot v) + t^2 |u|^2 \ge 0`}. A quadratic in ${m`t`} that is never negative has at most one root, so its discriminant is not positive: ${m`4(u\cdot v)^2 - 4|u|^2|v|^2 \le 0`}, that is ${m`(u\cdot v)^2 \le |u|^2|v|^2`}, which is ${m`r^2 \le 1`}. Equality means ${m`v = t u`} for some ${m`t`}: all points on one line.`,
      `The same picture holds for random variables, with ${m`E[(X - \mu_X)(Y - \mu_Y)]`} as the dot product: the population correlation ${m`\rho`} is a cosine too.`,
    ], 'Why |r| ≤ 1, without the picture'),
  ]);
}

/* ---------- 3 · calibrating the eye ---------- */

function rowCard(seed) {
  const rhos = [-0.9, -0.5, 0, 0.5, 0.9];
  return card('What r looks like', [
    el('div', { class: 'minis' }, rhos.map((rho, k) => {
      const d = bivariateNormal({ n: 100, rho, seed: seed + k + 1 }), s = summary(d.x, d.y);
      return el('figure', { class: 'mini' }, [
        cloudPlot({ x: d.x, y: d.y, yx: false, xy: false, centre: false, width: 220, height: 200, r: 2.4, xr: [-3.3, 3.3], yr: [-3.3, 3.3], xTitle: '', yTitle: '', label: `100 points with r = ${f2(s.r)}` }),
        el('figcaption', { html: `${m`r = ${f2(s.r)}`}` }),
      ]);
    })),
    p(`100 points each, drawn from laws with ${m`\rho`} = −0.9, −0.5, 0, 0.5, 0.9. Even ${m`r = 0.5`} is a fat cloud: ${m`r^2 = 0.25`}, so a line explains only a quarter of the variation of ${m`y`} (${link('regression.html', 'Least squares')}). The sign gives the direction, the size how tightly the points hug a line, <em>not</em> how steep it is.`),
  ]);
}

/* ---------- 4 · what r cannot see ---------- */

function trapsCard() {
  const par = parabola(), sp = summary(par.x, par.y);
  const items = [
    ...ANSCOMBE.map((d) => ({ d, title: `${d.name}: ${d.note}`, r: summary(d.x, d.y).r, xr: [3, 20], yr: [2, 14], digits: 4 })),
    { d: par, title: `y = x²: y depends entirely on x`, r: sp.r, xr: [-3.5, 3.5], yr: [-0.8, 10], digits: 0 },
  ];
  return card('What r cannot see', [
    el('div', { class: 'minis' }, items.map(({ d, title, r, xr, yr, digits }) => el('figure', { class: 'mini' }, [
      cloudPlot({ x: d.x, y: d.y, xy: false, centre: false, width: 220, height: 200, r: 3, xr, yr, xTitle: '', yTitle: '', label: `${title}; r = ${f3(r)}` }),
      el('figcaption', { html: `${title} · ${m`r = ${(Math.abs(r) < 1e-12 ? 0 : r).toFixed(digits)}`}` }),
    ]))),
    legend([['dot', INK, 'data'], ['line', YX, 'least-squares line of y on x']]),
    p(`<strong>Anscombe’s quartet</strong> (1973): four data sets with the same means, the same variances, the same ${m`r \approx 0.816`} (they differ only in the fourth decimal) and the same line ${m`\hat y = 3.00 + 0.500\,x`}. Only the first is what those numbers suggest. A curve (II), one outlier (III) or one far point (IV) gives the same summary. <strong>The parabola</strong> has ${m`r = 0`}: the rising half and the falling half cancel, though ${m`y`} is a function of ${m`x`}.`),
    p(`So ${m`r`} measures <strong>linear</strong> association only: plot the data before trusting it. And a strong ${m`r`} does not say which variable drives the other, or whether a third drives both (hw07’s <a href="../hw07/causality.html">causality page</a>). ${m`r = 0`} does not mean independent: ${link('independence.html', 'Independence')} proves the direction that does hold.`),
  ]);
}

startPage({
  shell: hw09Shell('correlation.html'),
  sticky: STICKY,
  memory: MEMORY,
  preserve: true,
  render: (api) => {
    const inputs = readInputs(api.state), page = readPage(api.state);
    const error = inputs.error ?? page.error;
    dock({ ...inputs, error }, api.update, OWN, page);
    if (error) return [rejected(error)];
    const d = bivariateNormal({ n: page.n, rho: page.rho, seed: inputs.seed, mx: 50, my: 50, sx: 10, sy: 10 });
    const s = summary(d.x, d.y);
    return [
      abstract({
        question: 'What does the correlation coefficient r measure, and what does it miss?',
        findings: [
          '<strong>Covariance</strong> is the average signed rectangle between each point and the centre; it changes with the units.',
          `<strong>r</strong> is the covariance of the z-scores, free of units, and geometrically the <strong>cosine</strong> of the angle between the two centred data vectors: hence ${m`-1 \le r \le 1`}, with ${m`\pm 1`} only for points on one line.`,
          `The shadow of one vector on the other has length ${m`r`}: that projection is the <strong>least-squares slope</strong> in standard units.`,
          `r sees only <strong>straight lines</strong>: Anscombe’s four data sets share ${m`r = 0.816`}, and ${m`y = x^2`} has ${m`r = 0`}.`,
        ],
        sections: [['covariance', 'Covariance: the average signed rectangle'], ['geometry', 'The geometry: r is a cosine'], ['looks', 'What r looks like'], ['traps', 'What r cannot see']],
      }),
      anchor('covariance', covarianceCard(d, s, page.rho)), anchor('geometry', geometryCard(s)), anchor('looks', rowCard(inputs.seed)), anchor('traps', trapsCard()),
    ];
  },
});
