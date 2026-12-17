/* widgets.js — the visual language of the hw11 plots and the shared figure helpers re-exported, so a
   page imports its drawing kit from one place. Colours have fixed roles, always written in a legend too.
   Exercise 1: GBM (teal) and OU (orange), Brownian motion, their common ancestor, in muted ink.
   Exercises 2 and 3: SIM/EXACT (teal) is the true law or what was measured, THEORY (orange) the limit or the bound. */

import { el } from '../../../assets/js/ui/dom.js';
import { M } from '../../../assets/js/ui/math.js';

export { legend, evidence, evidenceHtml, figure, svgButton, symbols, viewSwitch } from '../../../assets/js/ui/figure.js';
export { sig } from '../../../assets/js/ui/format.js';
export { abstract, anchor } from '../../../assets/js/ui/dom.js';

export const GBM = 'var(--s1)', OU = 'var(--s2)', BM = 'var(--muted)';
export const SIM = 'var(--s1)', THEORY = 'var(--s2)', INK = 'var(--ink)', MUTED = 'var(--muted)';

/** The visible range of some values, widened by a margin on each side. */
export function range(vals, margin = 0.08) {
  let lo = Infinity, hi = -Infinity;
  for (const v of vals) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const pad = (hi - lo || Math.abs(hi) || 1) * margin;
  return [lo - pad, hi + pad];
}

/** A card title, a paragraph with formulas, a small heading: the vocabulary of the theory pages. */
export const card = (title, kids) => el('div', { class: 'card' }, [el('h2', { text: title }), ...kids]);
export const p = (html, cls = null) => el('p', { class: cls, html });
export const h3 = (text) => el('h3', { class: 'panel-title', text });

/** The answer of an evidence card: a "Result" label and one or two sentences, key numbers in bold. */
export const result = (html, warn = false) => el('div', { class: `answer${warn ? ' warn' : ''}` }, [el('div', { class: 'label', text: 'Result' }), el('p', { html })]);
/** A display formula. */
export const disp = (tex) => el('div', { class: 'eq', html: M`${tex}` });

/** A path stored as values on the time grid t, as plot() points [t, v], thinned to at most `max` points. */
export function pathPoints(t, values, max = 250) {
  const every = Math.max(1, Math.ceil(values.length / max)), out = [];
  for (let k = 0; k < values.length; k += every) out.push([t[k], values[k]]);
  if ((values.length - 1) % every) out.push([t[values.length - 1], values[values.length - 1]]);
  return out;
}
