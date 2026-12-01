/* widgets.js — the visual language of the hw08 plots, the runner around this homework's worker, and
   the shared figure helpers re-exported, so a page imports its drawing kit from one place.
   Colours have fixed roles, always written in a legend too: PRIOR, LIKELIHOOD and POSTERIOR for the Bayes
   pages, SIM and THEORY as in the earlier homeworks. hw08's own drawing: the implication diagram. */

import { el } from '../../../assets/js/ui/dom.js';
import { svgTex } from '../../../assets/js/ui/math.js';
import { runner } from '../../../assets/js/ui/run.js';
import { MODES, ARROWS } from './modes.js';

export { legend, evidence, evidenceHtml, figure, svgButton, symbols, viewSwitch } from '../../../assets/js/ui/figure.js';
export { densityBars, curve, histogram } from '../../../assets/js/ui/plot.js';
export { compareRow, COMPARE_HEAD } from '../../../assets/js/ui/lab.js';
export { sig } from '../../../assets/js/ui/format.js';
export { abstract, anchor } from '../../../assets/js/ui/dom.js';

export const SIM = 'var(--s1)', THEORY = 'var(--s2)', INK = 'var(--ink)', MUTED = 'var(--muted)';
/** The three Bayesian curves: prior (muted), likelihood (orange), posterior (teal, the one to look at). */
export const PRIOR = 'var(--muted)', LIKELIHOOD = 'var(--s2)', POSTERIOR = 'var(--s1)';

/** hw08's experiments, run in its worker with a per-page cache (shared runner). */
export const { getRun, forget, pending, updatingFlag } = runner(new URL('../workers/sim.js', import.meta.url));

const SVG = 'http://www.w3.org/2000/svg';
const node = (tag, attrs = {}, text = null) => {
  const n = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text !== null) n.textContent = text;
  return n;
};

let diagramId = 0;

/**
 * The implication diagram: four modes, a solid arrow for every implication, a dashed arrow with a ✗ for
 * every one that fails. Each arrow is a button (mouse and keyboard) that fills the detail box below with
 * its proof or its counterexample. Never colour alone: solid/dashed and ✓/✗ are written too.
 * @param {{selected?: string, picture?: (id: string) => (Node|null), onPick?: (id: string) => void, side?: boolean}} [o]
 *        the arrow shown first; what to draw under its reason (the Convergence page); called on every choice; `side` puts the reason beside the diagram
 * @returns {HTMLElement} diagram + detail box
 */
export function implicationDiagram({ selected = 'as-p', picture = () => null, onPick = () => {}, side = false } = {}) {
  const id = `impl${++diagramId}`;
  const svg = node('svg', { viewBox: '0 0 480 300', class: 'impl', role: 'group', 'aria-label': 'the four modes of convergence and which implies which' });
  const defs = node('defs');
  for (const [cls, fill] of [['h', 'var(--s1)'], ['f', 'var(--muted)']]) {
    const mk = node('marker', { id: `${id}-${cls}`, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' });
    mk.append(node('path', { d: 'M0 0L10 5L0 10z', style: `fill:${fill}` }));
    defs.append(mk);
  }
  svg.append(defs);

  const detail = el('div', { class: 'impl-detail', role: 'status' });
  const groups = new Map();
  const show = (a) => {
    for (const [k, g] of groups) {
      g.setAttribute('class', `arrow ${g.getAttribute('data-kind')}${k === a.id ? ' on' : ''}`);
      g.setAttribute('aria-pressed', String(k === a.id));
    }
    detail.replaceChildren(
      el('p', { class: 'impl-title', html: `${a.holds ? '✓' : '✗'} ${a.title}` }),
      el('p', { html: a.text }),
      ...[picture(a.id)].filter(Boolean),
    );
  };

  /* where a ray that starts inside a box, at (ox, oy) from its centre, leaves it in the direction (ux, uy) */
  const halfWidth = (mode) => 8 + mode.name.length * 3.7;
  const exit = (mode, ox, oy, ux, uy, gap) => {
    const tx = ux ? (Math.sign(ux) * halfWidth(mode) - ox) / ux : Infinity, ty = uy ? (Math.sign(uy) * 17 - oy) / uy : Infinity;
    const t = Math.min(tx, ty) + gap;
    return [mode.x + ox + ux * t, mode.y + oy + uy * t];
  };
  for (const a of ARROWS) {
    const from = MODES[a.from], to = MODES[a.to];
    const dx = to.x - from.x, dy = to.y - from.y, len = Math.hypot(dx, dy);
    // an arrow and its converse are drawn side by side, each shifted to its own right
    const off = 9, ox = (-dy / len) * off, oy = (dx / len) * off;
    const ux = dx / len, uy = dy / len;
    const [x1, y1] = exit(from, ox, oy, ux, uy, 2), [x2, y2] = exit(to, ox, oy, -ux, -uy, 4);
    const kind = a.holds ? 'holds' : 'fails';
    const g = node('g', { class: `arrow ${kind}`, 'data-kind': kind, tabindex: '0', role: 'button', 'aria-label': `${a.title}: show why`, 'aria-pressed': 'false' });
    const line = { x1, y1, x2, y2 };
    g.append(node('line', { ...line, class: 'hit' }));
    g.append(node('line', { ...line, class: 'draw', 'marker-end': `url(#${id}-${a.holds ? 'h' : 'f'})` }));
    const mx = (line.x1 + line.x2) / 2, my = (line.y1 + line.y2) / 2;
    if (!a.holds) g.append(node('text', { x: mx, y: my + 5, 'text-anchor': 'middle', class: 'cross' }, '✗'));
    const pick = () => { onPick(a.id); show(a); };
    g.addEventListener('click', pick);
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    groups.set(a.id, g);
    svg.append(g);
  }
  for (const mode of Object.values(MODES)) {
    const w = 2 * halfWidth(mode);
    svg.append(node('rect', { x: mode.x - w / 2, y: mode.y - 17, width: w, height: 34, rx: 17, class: 'impl-box' }));
    const label = node('text', { x: mode.x, y: mode.y + 5, 'text-anchor': 'middle', class: 'impl-label' });
    svg.append(svgTex(label, mode.tex));
  }
  show(ARROWS.find((a) => a.id === selected) ?? ARROWS[0]);
  return el('div', { class: side ? 'impl-wrap cols' : 'impl-wrap' }, side ? [el('div', {}, [svg]), el('div', {}, [detail])] : [svg, detail]);
}

/** A card title, a paragraph with formulas, a display formula: the small vocabulary of the theory pages. */
export const card = (title, kids) => el('div', { class: 'card' }, [el('h2', { text: title }), ...kids]);
export const p = (html, cls = null) => el('p', { class: cls, html });
export const h3 = (text) => el('h3', { class: 'panel-title', text });
