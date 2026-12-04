/* frame.js — an empty scatter frame (grid, ticks, axis titles, a clipped drawing layer) with its
   scales, for the hw09 drawings that plot() cannot make: the signed rectangles of the covariance,
   the residual squares of least squares, and (P3) the editor whose points can be dragged.
   Same look as assets/js/ui/plot.js (its .chart styles and tick rules). */

import { el } from '../../../assets/js/ui/dom.js';
import { autoTicks, short } from '../../../assets/js/ui/plot.js';

const SVG = 'http://www.w3.org/2000/svg';
/** An SVG element with attributes (null/undefined skipped) and optional text. */
export const svgNode = (tag, attrs = {}, text = null) => {
  const n = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined) n.setAttribute(k, v);
  if (text !== null) n.textContent = text;
  return n;
};

let clipId = 0;

/**
 * @param {{xr: [number, number], yr: [number, number], width?: number, height?: number, xTitle?: string, yTitle?: string, label: string}} o
 * @returns {{wrap: HTMLElement, svg: SVGSVGElement, layer: SVGGElement, X: (v: number) => number, Y: (v: number) => number,
 *            fromPx: (px: number, py: number) => [number, number], px: {l, t, w, h}, unitY: number}}
 *   X, Y map data to SVG units; fromPx maps back; unitY is the SVG length of one unit of y
 */
export function frame({ xr, yr, width = 460, height = 300, xTitle = 'x', yTitle = 'y', label }) {
  const pad = { l: 48, r: 12, t: 16, b: 40 };
  const w = width - pad.l - pad.r, h = height - pad.t - pad.b;
  const [x0, x1] = xr, [y0, y1] = yr;
  const X = (v) => pad.l + ((v - x0) / (x1 - x0)) * w;
  const Y = (v) => pad.t + h - ((v - y0) / (y1 - y0)) * h;
  const fromPx = (px, py) => [x0 + ((px - pad.l) / w) * (x1 - x0), y0 + ((pad.t + h - py) / h) * (y1 - y0)];
  const svg = svgNode('svg', { viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-label': label });
  const id = `h9clip${++clipId}`;
  const defs = svgNode('defs'), clip = svgNode('clipPath', { id });
  clip.append(svgNode('rect', { x: pad.l, y: pad.t, width: w, height: h }));
  defs.append(clip);
  svg.append(defs);
  for (const t of autoTicks(y0, y1, false, 4)) {
    svg.append(svgNode('line', { class: 'grid', x1: pad.l, x2: pad.l + w, y1: Y(t), y2: Y(t) }));
    svg.append(svgNode('text', { class: 'tick', x: pad.l - 7, y: Y(t) + 4, 'text-anchor': 'end' }, short(t)));
  }
  for (const t of autoTicks(x0, x1, false, 6)) {
    svg.append(svgNode('line', { class: 'grid', x1: X(t), x2: X(t), y1: pad.t + h, y2: pad.t + h + 4 }));
    svg.append(svgNode('text', { class: 'tick', x: X(t), y: pad.t + h + 17, 'text-anchor': 'middle' }, short(t)));
  }
  svg.append(svgNode('line', { class: 'frame', x1: pad.l, y1: pad.t, x2: pad.l, y2: pad.t + h }));
  svg.append(svgNode('line', { class: 'frame', x1: pad.l, y1: pad.t + h, x2: pad.l + w, y2: pad.t + h }));
  svg.append(svgNode('text', { class: 'axis-ttl', x: pad.l + w / 2, y: height - 4, 'text-anchor': 'middle' }, xTitle));
  svg.append(svgNode('text', { class: 'axis-ttl', x: 4, y: 11 }, yTitle));
  const layer = svgNode('g', { 'clip-path': `url(#${id})` });
  svg.append(layer);
  const wrap = el('div', { class: 'chart' }, [svg]);
  return { wrap, svg, layer, X, Y, fromPx, px: { l: pad.l, t: pad.t, w, h }, unitY: h / (y1 - y0) };
}
