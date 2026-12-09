/* widgets.js — the visual language of the hw10 plots and the shared figure helpers re-exported, so a
   page imports its drawing kit from one place. Colours have fixed roles, always written in a legend
   too. Exercise 1: SIM (teal) is what the simulation measured, THEORY (orange) the proved law.
   Exercise 2: LINE (teal, as hw09's line of y on x) and PARA (orange) the least-squares parabola;
   the data points are ink. */

import { el } from '../../../assets/js/ui/dom.js';
import { M } from '../../../assets/js/ui/math.js';

export { legend, evidence, evidenceHtml, figure, svgButton, symbols, viewSwitch } from '../../../assets/js/ui/figure.js';
export { sig } from '../../../assets/js/ui/format.js';
export { abstract, anchor } from '../../../assets/js/ui/dom.js';

export const SIM = 'var(--s1)', THEORY = 'var(--s2)';
export const LINE = 'var(--s1)', PARA = 'var(--s2)', INK = 'var(--ink)', MUTED = 'var(--muted)';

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
