/* widgets.js — the visual language of the hw09 plots and the shared figure helpers re-exported, so a
   page imports its drawing kit from one place. Colours have fixed roles, always written in a legend
   too: YX (teal) is the line of y on x and its vertical residuals, XY (orange) the line of x on y and
   its horizontal residuals; the data points are ink. hw09's own drawing: a cloud with its lines. */

import { el } from '../../../assets/js/ui/dom.js';
import { plot } from '../../../assets/js/ui/plot.js';
import { summary, regressionLines } from '../core/bivariate.js';

export { legend, evidence, evidenceHtml, figure, svgButton, symbols, viewSwitch } from '../../../assets/js/ui/figure.js';
export { sig } from '../../../assets/js/ui/format.js';
export { abstract, anchor } from '../../../assets/js/ui/dom.js';

export const YX = 'var(--s1)', XY = 'var(--s2)', INK = 'var(--ink)', MUTED = 'var(--muted)';

/** The visible range of some values, widened by a margin on each side. */
export function range(vals, margin = 0.08) {
  let lo = Infinity, hi = -Infinity;
  for (const v of vals) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const pad = (hi - lo || Math.abs(hi) || 1) * margin;
  return [lo - pad, hi + pad];
}

/**
 * A scatter of (x, y) with, on request, the line of y on x, the line of x on y and the centre (x̄, ȳ).
 * The axes are fixed to the data (plus a margin) so the lines are clipped at the frame.
 * @param {{x: number[], y: number[], yx?: boolean, xy?: boolean, centre?: boolean, layers?: object[],
 *          xTitle?: string, yTitle?: string, width?: number, height?: number, label?: string, r?: number}} o
 *        `layers` are drawn under the points (residuals, a trial line)
 */
export function cloudPlot({ x, y, yx = true, xy = true, centre = true, layers = [], xTitle = 'x', yTitle = 'y', width = 460, height = 300, label = '', r = 3.5, xr = null, yr = null }) {
  const [x0, x1] = xr ?? range(x), [y0, y1] = yr ?? range(y);
  const s = summary(x, y), L = regressionLines(s);
  const all = [...layers];
  if (yx) all.push({ type: 'line', points: [[x0, L.yOnX.a + L.yOnX.b * x0], [x1, L.yOnX.a + L.yOnX.b * x1]], color: YX, label: 'y on x', hover: false });
  if (xy) all.push({ type: 'line', points: [[L.xOnY.a + L.xOnY.b * y0, y0], [L.xOnY.a + L.xOnY.b * y1, y1]], color: XY, label: 'x on y', hover: false });
  all.push({ type: 'points', points: x.map((v, i) => [v, y[i]]), color: INK, r, label: 'data' });
  if (centre) all.push({ type: 'points', points: [[s.mx, s.my]], color: 'var(--accent)', r: 6, hollow: true, label: 'centre (x̄, ȳ)' });
  return plot({ x: { min: x0, max: x1, title: xTitle }, y: { min: y0, max: y1, title: yTitle }, layers: all, width, height, label });
}

/** A card title, a paragraph with formulas, a display formula: the small vocabulary of the theory pages. */
export const card = (title, kids) => el('div', { class: 'card' }, [el('h2', { text: title }), ...kids]);
export const p = (html, cls = null) => el('p', { class: cls, html });
export const h3 = (text) => el('h3', { class: 'panel-title', text });
