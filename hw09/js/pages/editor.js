/* editor.js — the scatter of the Two lines page, whose points can be dragged, added and removed, with
   both regression lines and (on request) their residuals redrawn live. Points sharing a position (Galton's
   grouped heights) are drawn once, as a disc whose area grows with the count. Editing is offered up to
   MAX_EDIT points; past that a drag would move a whole class of heights, so the data are edited as text.
   Keyboard: Tab to a point, arrow keys move it (Shift: ten times further), Delete removes it. */

import { el } from '../../../assets/js/ui/dom.js';
import { summary, regressionLines, invalidReason } from '../core/bivariate.js';
import { frame, svgNode } from '../../../assets/js/ui/frame.js';
import { range } from './widgets.js';

export const MAX_EDIT = 150;

/**
 * @param {object} o
 * @param {number[]} o.x @param {number[]} o.y   the data (copied; the editor works on its own copy)
 * @param {'move'|'add'|'remove'} o.mode         what a click does
 * @param {'none'|'vertical'|'horizontal'} o.residuals  which residuals to draw
 * @param {(x: number[], y: number[], done: boolean) => void} o.onChange  after every change; done = the gesture ended
 * @param {string} [o.xTitle] @param {string} [o.yTitle] @param {string[]} [o.names]  labels for the points' tooltips
 * @returns {HTMLElement}
 */
export function editor({ x: x0, y: y0, mode, residuals, onChange, xTitle = 'x', yTitle = 'y', names = null }) {
  const x = [...x0], y = [...y0];
  const editable = x.length <= MAX_EDIT;
  const F = frame({ xr: range(x, 0.12), yr: range(y, 0.12), width: 520, height: 360, xTitle, yTitle, label: `the data, ${x.length} points, with the regression line of y on x and of x on y` });
  F.svg.classList.add('editor', `mode-${editable ? mode : 'off'}`);
  const [xa, xb] = F.fromPx(F.px.l, 0), [xc] = F.fromPx(F.px.l + F.px.w, 0);
  const [, yb] = F.fromPx(0, F.px.t + F.px.h), [, yt] = F.fromPx(0, F.px.t);
  const lines = svgNode('g'), dots = svgNode('g');
  F.layer.append(lines, dots);

  const toData = (e) => {
    const pt = F.svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(F.svg.getScreenCTM().inverse());
    const [dx, dy] = F.fromPx(p.x, p.y);
    return [Math.min(xc, Math.max(xa, dx)), Math.min(yt, Math.max(yb, dy))];
  };

  function drawLines() {
    lines.replaceChildren();
    if (invalidReason(x, y)) return;
    const s = summary(x, y), L = regressionLines(s);
    const fy = (v) => L.yOnX.a + L.yOnX.b * v, fx = (v) => L.xOnY.a + L.xOnY.b * v;
    if (residuals !== 'none' && x.length <= 300) {
      x.forEach((xv, i) => {
        const v = residuals === 'vertical'
          ? { x1: F.X(xv), x2: F.X(xv), y1: F.Y(y[i]), y2: F.Y(fy(xv)), class: 'res yx' }
          : { x1: F.X(xv), x2: F.X(fx(y[i])), y1: F.Y(y[i]), y2: F.Y(y[i]), class: 'res xy' };
        lines.append(svgNode('line', v));
      });
    }
    lines.append(svgNode('line', { x1: F.X(xa), x2: F.X(xc), y1: F.Y(fy(xa)), y2: F.Y(fy(xc)), class: 'reg yx' }));
    lines.append(svgNode('line', { x1: F.X(fx(yb)), x2: F.X(fx(yt)), y1: F.Y(yb), y2: F.Y(yt), class: 'reg xy' }));
    lines.append(svgNode('circle', { cx: F.X(s.mx), cy: F.Y(s.my), r: 6, class: 'centre' }));
  }

  function drawDots() {
    dots.replaceChildren();
    const groups = new Map();
    x.forEach((xv, i) => { const k = `${xv},${y[i]}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(i); });
    const grouped = groups.size < x.length;   // some pairs repeat: draw every disc the same, translucent, so overlaps show
    for (const idx of groups.values()) {
      const i = idx[0];
      const c = svgNode('circle', { cx: F.X(x[i]), cy: F.Y(y[i]), r: idx.length > 1 ? 2.2 + 1.6 * Math.sqrt(idx.length) : 4.5, class: `pt${grouped ? ' group' : ''}`, 'data-i': i });
      const t = svgNode('title', {}, `${names?.[i] ? `${names[i]}: ` : ''}(${+x[i].toPrecision(4)}, ${+y[i].toPrecision(4)})${idx.length > 1 ? ` × ${idx.length}` : ''}`);
      c.append(t);
      if (editable) {
        c.setAttribute('tabindex', '0');
        c.setAttribute('role', 'button');
        c.setAttribute('aria-label', `point ${i + 1} at (${+x[i].toPrecision(4)}, ${+y[i].toPrecision(4)}); arrow keys move it, Delete removes it`);
      }
      dots.append(c);
    }
  }

  const changed = (done) => { drawLines(); if (done) drawDots(); onChange([...x], [...y], done); };

  if (editable) {
    let drag = null;
    F.svg.addEventListener('pointerdown', (e) => {
      const i = e.target.getAttribute?.('data-i');
      if (mode === 'add' && i === null) {
        const [dx, dy] = toData(e);
        x.push(dx); y.push(dy);
        changed(true);
      } else if (mode === 'remove' && i !== null) {
        x.splice(Number(i), 1); y.splice(Number(i), 1);
        changed(true);
      } else if (mode === 'move' && i !== null) {
        drag = { i: Number(i), node: e.target };
        try { F.svg.setPointerCapture(e.pointerId); } catch { /* a synthetic event has no pointer to capture */ }
        e.preventDefault();
      }
    });
    F.svg.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const [dx, dy] = toData(e);
      x[drag.i] = dx; y[drag.i] = dy;
      drag.node.setAttribute('cx', F.X(dx)); drag.node.setAttribute('cy', F.Y(dy));
      changed(false);
    });
    const end = () => { if (drag) { drag = null; changed(true); } };
    F.svg.addEventListener('pointerup', end);
    F.svg.addEventListener('pointercancel', end);
    F.svg.addEventListener('keydown', (e) => {
      const i = e.target.getAttribute?.('data-i');
      if (i === null || i === undefined) return;
      const k = Number(i), step = (e.shiftKey ? 10 : 1) * 0.01;
      const moves = { ArrowLeft: [-(xc - xa) * step, 0], ArrowRight: [(xc - xa) * step, 0], ArrowUp: [0, (yt - yb) * step], ArrowDown: [0, -(yt - yb) * step] };
      if (moves[e.key]) {
        e.preventDefault();
        x[k] = Math.min(xc, Math.max(xa, x[k] + moves[e.key][0])); y[k] = Math.min(yt, Math.max(yb, y[k] + moves[e.key][1]));
        changed(true);
        F.svg.querySelector(`circle[data-i="${k}"]`)?.focus();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        x.splice(k, 1); y.splice(k, 1);
        changed(true);
      }
    });
  }
  drawLines();
  drawDots();
  return el('div', { class: 'editor-wrap' }, [F.wrap]);
}
