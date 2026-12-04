/* two-lines-page.js — any data set of two variables, both regression lines, and the check that r is the
   geometric mean of the two regression coefficients. The data: presets (Anscombe I–IV, Galton's heights,
   Kepler's planets, a generated cloud, a parabola) chosen in the dock, pairs pasted as text or two columns of
   a CSV file, and points dragged, added or removed on the scatter. Edited, pasted and loaded data live in
   this page's memory only: not uploaded, not stored, not in the address bar; a reload returns to the preset. */

import { el, field, pageLink, explain } from '../../../assets/js/ui/dom.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { table as dataTable } from '../../../assets/js/ui/lab.js';
import { m, M } from '../../../assets/js/ui/math.js';
import { show, onCommit, numberOr, setValue } from '../../../assets/js/ui/dock.js';
import { parseCSV } from '../../../assets/js/core/csv.js';

import { summary, regressionLines, geometricCheck, angleBetween, invalidReason } from '../core/bivariate.js';
import { ANSCOMBE, bivariateNormal, parabola, galton, kepler } from '../core/datasets.js';

import { readInputs, dock, rejected } from './inputs.js';
import { editor, MAX_EDIT } from './editor.js';
import { legend, symbols, evidenceHtml, abstract, anchor, viewSwitch, card, p, h3, YX, XY, INK } from './widgets.js';
import { hw09Shell, PAGES, STICKY, MEMORY } from './shell.js';

const T = evidenceHtml('T');
const link = (href, text) => pageLink(PAGES, href, text);
const disp = (tex) => el('div', { class: 'eq', html: M`${tex}` });
const minus = (v) => String(v).replace(/^-/, '−');
/** Four significant digits, written as a plain decimal or as a power of ten. */
const g4 = (v) => {
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e-3 && a < 1e6) return minus(String(+v.toPrecision(4)));
  const [mant, e] = v.toExponential(3).split('e');
  return `${minus(mant)} × 10^{${minus(String(Number(e)))}}`;
};
/** r and its kin: seven digits when close to ±1, where four would print a misleading 1. */
const gr = (v) => (Math.abs(v) > 0.999 && Math.abs(v) < 1 ? minus(v.toPrecision(7)) : g4(v));
const tiny = (v) => (v === 0 ? '0' : `${minus(v.toExponential(1).replace(/e([+-])(\d+)/, (_, s, d) => ` × 10^{${s === '-' ? '−' : ''}${d}}`))}`);

/* ---------- the data sets ---------- */

const PRESETS = {
  a1: { name: 'Anscombe I', note: 'a noisy straight line (Anscombe 1973)', get: () => ANSCOMBE[0], xt: 'x', yt: 'y' },
  a2: { name: 'Anscombe II', note: 'a smooth curve', get: () => ANSCOMBE[1], xt: 'x', yt: 'y' },
  a3: { name: 'Anscombe III', note: 'a line with one outlier', get: () => ANSCOMBE[2], xt: 'x', yt: 'y' },
  a4: { name: 'Anscombe IV', note: 'one far point fixes the slope', get: () => ANSCOMBE[3], xt: 'x', yt: 'y' },
  galton: { name: 'Galton’s heights', note: '928 children and their mid-parents, in inches (Galton 1886)', get: galton, xt: 'mid-parent height (in)', yt: 'child height (in)' },
  kepler: { name: 'Kepler: the planets', note: 'log₁₀ of the orbit size and of the year, Earth = 0 (NASA fact sheet)', get: kepler, xt: 'log₁₀ distance from the Sun (Earth = 0)', yt: 'log₁₀ orbital period (Earth = 0)' },
  normal: { name: 'generated cloud', note: 'n points from a normal law with correlation ρ (seeded)', xt: 'x', yt: 'y' },
  parabola: { name: 'parabola y = x²', note: 'y is a function of x, yet r = 0', get: () => parabola(), xt: 'x', yt: 'y = x²' },
  custom: { name: 'your data', note: 'pasted, loaded from a file, or edited on the scatter', xt: 'x', yt: 'y' },
};

/* edited, pasted or loaded data: this page's memory only */
let custom = { x: [...ANSCOMBE[0].x], y: [...ANSCOMBE[0].y], from: 'a copy of Anscombe I', xt: 'x', yt: 'y' };

function dataOf(page, seed) {
  if (page.data === 'custom') return { ...custom, names: null };
  if (page.data === 'normal') return { ...bivariateNormal({ n: page.n, rho: page.rho, seed }), xt: 'x', yt: 'y' };
  const d = PRESETS[page.data].get();
  return { x: d.x, y: d.y, names: d.names ?? null, xt: PRESETS[page.data].xt, yt: PRESETS[page.data].yt };
}

/* ---------- the dock ---------- */

function readPage(state) {
  const data = PRESETS[state.data] ? state.data : 'a1';
  const rho = numberOr(state.rho, 0.7), n = numberOr(state.n, 60);
  const mode = ['move', 'add', 'remove'].includes(state.mode) ? state.mode : 'move';
  const residuals = ['none', 'vertical', 'horizontal'].includes(state.res) ? state.res : 'none';
  let error = null;
  if (data === 'normal' && !(rho >= -1 && rho <= 1)) error = `the correlation ρ must be between −1 and 1 (got ${rho}).`;
  else if (data === 'normal' && !(Number.isInteger(n) && n >= 3 && n <= 2000)) error = `n must be an integer between 3 and 2 000 (got ${n}).`;
  return { data, rho, n, mode, residuals, error };
}

const OWN = {
  id: 'twolines', label: 'this page',
  build(apply, later) {
    const data = el('select', { 'aria-label': 'data set', onchange: (e) => apply({ data: e.target.value }) },
      Object.entries(PRESETS).map(([k, v]) => el('option', { value: k, text: v.name })));
    const rho = el('input', { type: 'number', class: 'num', min: -1, max: 1, step: 0.1, 'aria-label': 'correlation rho of the generated cloud' });
    const n = el('input', { type: 'number', class: 'num', min: 3, max: 2000, step: 10, 'aria-label': 'points n of the generated cloud' });
    onCommit(rho, () => apply({ rho: rho.value, data: 'normal' }), later);
    onCommit(n, () => apply({ n: n.value, data: 'normal' }), later);
    return {
      nodes: [el('div', { class: 'row' }, [field('data set', data), el('span', { class: 'vrule' }), field('generated: ρ', rho), field('n', n)])],
      refresh(v) { if (document.activeElement !== data) data.value = v.data; show(rho, v.rho); show(n, v.n); },
    };
  },
  summary: (v) => (v.data === 'normal' ? `generated, ρ = ${minus(v.rho)}, n = ${v.n}` : PRESETS[v.data].name),
  notes: [
    '<strong>data set</strong>: a preset, or “your data” (what you pasted, loaded or edited on this page; it stays in this page only, and a reload brings back the preset).',
    '<strong>generated: ρ, n</strong>: the correlation of the law and the number of points of the generated cloud; changing either selects it. The seed is the shared one.',
  ],
};

/* ---------- 1 · both lines ---------- */

function equations(d) {
  const why = invalidReason(d.x, d.y);
  if (why) return [el('p', { class: 'err', text: `No lines: ${why}` })];
  const s = summary(d.x, d.y), L = regressionLines(s);
  const sgn = (v) => (v < 0 ? `- ${g4(-v)}` : `+ ${g4(v)}`);
  return [
    h3('y on x: predict y from x'),
    disp(`\\hat y = ${g4(L.yOnX.a)} ${sgn(L.yOnX.b)}\\,x, \\qquad b_{yx} = \\frac{s_{xy}}{s_x^2}`),
    h3('x on y: predict x from y'),
    disp(`\\hat x = ${g4(L.xOnY.a)} ${sgn(L.xOnY.b)}\\,y, \\qquad b_{xy} = \\frac{s_{xy}}{s_y^2}`),
    dataTable(['', 'mean', 'SD'], [
      [el('span', { html: m`x` }), el('span', { html: m`\bar x = ${g4(s.mx)}` }), el('span', { html: m`s_x = ${g4(s.sx)}` })],
      [el('span', { html: m`y` }), el('span', { html: m`\bar y = ${g4(s.my)}` }), el('span', { html: m`s_y = ${g4(s.sy)}` })],
    ], 'tight'),
    p(`${m`n = ${s.n}`}, covariance ${m`s_{xy} = ${g4(s.cov)}`}, correlation ${m`r = ${gr(s.r)}`}.`),
    p(`Both lines pass through the centre ${m`(\bar x, \bar y)`}; the angle between them is <strong>${angleBetween(s).toFixed(1)}°</strong>.`, 'small'),
  ];
}

function linesCard(d, page, onData, redraw, about) {
  const eqHost = el('div', {}, equations(d));
  const tellChange = (x, y, done) => { const nd = { ...d, x, y }; eqHost.replaceChildren(...equations(nd)); onData(nd, done); };
  const editable = d.x.length <= MAX_EDIT;
  return card('Both regression lines', [
    about,
    el('div', { class: 'cols wide-first' }, [
      el('div', {}, [
        editable ? viewSwitch([['move', 'drag points'], ['add', 'add a point'], ['remove', 'remove a point']], page.mode, (k) => redraw({ mode: k }), 'what a click on the scatter does') : null,
        editor({ x: d.x, y: d.y, mode: page.mode, residuals: page.residuals, onChange: tellChange, xTitle: d.xt, yTitle: d.yt, names: d.names }),
        legend([['dot', INK, editable ? 'data (drag, add or remove)' : `data (discs grow with the number of equal pairs)`], ['line', YX, 'y on x'], ['line', XY, 'x on y'], ['dot', 'var(--accent)', 'centre (x̄, ȳ)']]),
        d.x.length <= 300 ? viewSwitch([['none', 'no residuals'], ['vertical', 'vertical residuals (y on x)'], ['horizontal', 'horizontal residuals (x on y)']], page.residuals, (k) => redraw({ res: k }), 'which residuals to draw') : null,
        editable ? null : p(`Editing on the scatter is off above ${MAX_EDIT} points, and residuals are drawn up to 300: paste an edited copy in “Your own data” instead.`, 'small muted'),
      ]),
      el('div', {}, [eqHost]),
    ]),
    explain([
      `<strong>Two questions, two lines.</strong> The line of ${m`y`} on ${m`x`} makes the <em>vertical</em> residuals as small as possible (it predicts ${m`y`}); the line of ${m`x`} on ${m`y`} makes the <em>horizontal</em> ones small (it predicts ${m`x`}). Switch the residuals on to see what each one minimises.`,
      `In the plane, the second line has slope ${m`1/b_{xy} = b_{yx}/r^2`}: steeper than the first unless ${m`|r| = 1`}. Each line regresses toward its own mean, so neither is the inverse of the other.`,
      `Try: drag one point of Anscombe I far from the others and watch both lines turn and the angle open; choose Kepler, where ${m`r`} is almost 1 and the two lines are one; choose the parabola, where ${m`r = 0`} and the lines are horizontal and vertical.`,
    ]),
  ]);
}

/* ---------- 2 · the check ---------- */

function checkRows(d) {
  const why = invalidReason(d.x, d.y);
  if (why) return [el('p', { class: 'err', text: `No check: ${why}` })];
  const s = summary(d.x, d.y), g = geometricCheck(s);
  const row = (name, tex, v) => [el('span', { html: `${name}, ${m`${tex}`}` }), el('span', { html: m`${v}` })];
  return [
    dataTable(['quantity', 'value'], [
      row('slope of y on x', 'b_{yx} = s_{xy}/s_x^2', g4(g.byx)),
      row('slope of x on y', 'b_{xy} = s_{xy}/s_y^2', g4(g.bxy)),
      row('their product', 'b_{yx}\\, b_{xy}', gr(g.product)),
      row('geometric mean, with the common sign', '\\operatorname{sign}(s_{xy})\\sqrt{b_{yx}\\, b_{xy}}', gr(g.root)),
      row('r, computed directly', 's_{xy}/(s_x s_y)', gr(g.r)),
      row('<strong>difference</strong>', '\\text{mean} - r', tiny(g.diff)),
    ], 'words prose wrap free'),
    p(Math.abs(g.diff) <= 1e-12 * Math.max(1, Math.abs(g.r))
      ? `<strong>Equal</strong>: ${g.diff === 0 ? 'identical to the last digit the computer keeps' : `the difference ${m`${tiny(g.diff)}`} is the rounding of a computer’s 16 digits`}. ${Math.abs(g.byx) > 1 || Math.abs(g.bxy) > 1 ? (() => { const [big, nb, other] = Math.abs(g.byx) > 1 ? [g.byx, 'b_{yx}', 'b_{xy}'] : [g.bxy, 'b_{xy}', 'b_{yx}']; return `Here ${m`|${nb}| = ${g4(Math.abs(big))} > 1`}, so ${m`|${other}|`} must stay below ${m`1/${g4(Math.abs(big))} = ${g4(1 / Math.abs(big))}`}: the product of the slopes is ${m`r^2 \le 1`}.`; })() : ''}`
      : `<strong>Not equal</strong> beyond rounding: this should never happen; please report the data.`),
  ];
}

function checkCard(d) {
  const host = el('div', {}, checkRows(d));
  const card_ = card('The check: r is the geometric mean of the two slopes', [
    disp('b_{yx}\\cdot b_{xy} = \\frac{s_{xy}}{s_x^2}\\cdot\\frac{s_{xy}}{s_y^2} = \\frac{s_{xy}^2}{s_x^2\\, s_y^2} = r^2'),
    symbols([['b_{yx}, b_{xy}', 'the two regression coefficients (slopes)'], ['s_{xy}', 'the covariance; it is in both slopes, so they always have the same sign as each other and as r']]),
    p(`${T} So ${m`|r| = \sqrt{b_{yx}\,b_{xy}}`}, the geometric mean, and ${m`r`} takes the common sign of the slopes: ${m`r = \operatorname{sign}(s_{xy})\sqrt{b_{yx}\,b_{xy}}`}. It holds for every data set with ${m`s_x, s_y > 0`}, not only on average. The table recomputes it for the data above, live while you drag:`),
    host,
  ]);
  card_.refresh = (nd) => host.replaceChildren(...checkRows(nd));
  return card_;
}

/* ---------- 3 · your own data ---------- */

function parsePairs(text) {
  const x = [], y = [];
  let skipped = 0;
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const parts = t.split(/[\s,;\t]+/).filter(Boolean).map(Number);
    if (parts.length >= 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) { x.push(parts[0]); y.push(parts[1]); } else skipped++;
  }
  return { x, y, skipped };
}

const fileState = { name: null, parsed: null, error: null, jx: 0, jy: 1 };

function ownCard(d, choose) {
  const box = el('textarea', { rows: 7, class: 'pairs', 'aria-label': 'pairs x, y, one per line', spellcheck: 'false' });
  const fill = (nd) => { box.value = nd.x.length <= 400 ? nd.x.map((v, i) => `${+v.toPrecision(6)}, ${+nd.y[i].toPrecision(6)}`).join('\n') : ''; };
  fill(d);
  const msg = el('p', { class: 'small', role: 'status' });
  const use = el('button', { type: 'button', class: 'primary', text: 'Use these points', onclick: () => {
    const r = parsePairs(box.value);
    const why = invalidReason(r.x, r.y);
    if (why) { msg.className = 'small err'; msg.textContent = `Not used: ${why}${r.skipped ? ` (${r.skipped} lines not read as two numbers)` : ''}`; return; }
    choose({ x: r.x, y: r.y, from: `${r.x.length} pasted pairs`, xt: 'x', yt: 'y' });
  } });
  const file = el('input', { type: 'file', accept: '.csv,.tsv,.txt,text/csv', 'aria-label': 'CSV file' });
  const cols = el('div');
  const showFile = () => {
    const P = fileState.parsed;
    if (fileState.error) { cols.replaceChildren(el('p', { class: 'small err', text: `Could not read ${fileState.name}: ${fileState.error}.` })); return; }
    if (!P) { cols.replaceChildren(); return; }
    const numeric = P.columns.map((c, j) => [c, j]).filter(([c]) => c.numeric);
    if (numeric.length < 2) { cols.replaceChildren(el('p', { class: 'small err', text: `${fileState.name} has fewer than two numeric columns.` })); return; }
    const pick = (label, key) => el('select', { 'aria-label': label, onchange: (e) => { fileState[key] = Number(e.target.value); } },
      numeric.map(([c, j]) => el('option', { value: j, text: c.name, selected: j === fileState[key] })));
    if (!numeric.some(([, j]) => j === fileState.jx)) fileState.jx = numeric[0][1];
    if (!numeric.some(([, j]) => j === fileState.jy) || fileState.jy === fileState.jx) fileState.jy = numeric.find(([, j]) => j !== fileState.jx)[1];
    cols.replaceChildren(el('div', { class: 'row' }, [
      field('x', pick('column for x', 'jx')), field('y', pick('column for y', 'jy')),
      el('button', { type: 'button', class: 'primary', text: 'Use these columns', onclick: () => {
        const x = [], y = [];
        for (const r of P.rows) {
          const a = Number(r[fileState.jx]), b = Number(r[fileState.jy]);
          if (r[fileState.jx]?.trim() && r[fileState.jy]?.trim() && Number.isFinite(a) && Number.isFinite(b)) { x.push(a); y.push(b); }
        }
        const why = invalidReason(x, y);
        if (why) { msg.className = 'small err'; msg.textContent = `Not used: ${why}`; return; }
        choose({ x, y, from: `${fileState.name}: ${P.header[fileState.jx]} and ${P.header[fileState.jy]}`, xt: P.header[fileState.jx], yt: P.header[fileState.jy] });
      } }),
    ]));
  };
  file.addEventListener('change', async () => {
    const f = file.files?.[0];
    if (!f) return;
    try { Object.assign(fileState, { name: f.name, parsed: parseCSV(await f.text()), error: null, jx: 0, jy: 1 }); }
    catch (e) { Object.assign(fileState, { name: f.name, parsed: null, error: e.message }); }
    showFile();
  });
  showFile();
  const node = card('Your own data', [
    p('Two ways, both read on your device only: <strong>nothing is uploaded, stored, or put in the address bar</strong>, and a reload brings back the preset.', 'small'),
    el('div', { class: 'cols' }, [
      el('div', {}, [h3('Paste pairs'), p('One pair per line, the two numbers separated by a comma, a space, a semicolon or a tab. The box starts with the data shown above.', 'small muted'), box, el('div', { class: 'row' }, [use])]),
      el('div', {}, [h3('Or load a CSV file'), p('With a header row; choose two numeric columns. Rows with a missing value are skipped.', 'small muted'), el('div', { class: 'row' }, [field(fileState.name ? `loaded: ${fileState.name}` : 'file', file)]), cols]),
    ]),
    msg,
  ]);
  node.refresh = fill;
  return node;
}

/* ---------- the page ---------- */

startPage({
  shell: hw09Shell('two-lines.html'),
  sticky: STICKY,
  memory: MEMORY,
  preserve: true,
  render: (api) => {
    const inputs = readInputs(api.state), page = readPage(api.state);
    const error = inputs.error ?? page.error;
    const mountDock = (pg) => dock({ ...inputs, error }, api.update, OWN, pg);
    mountDock(page);
    if (error) return [rejected(error)];
    const d = dataOf(page, inputs.seed);
    const check = checkCard(d), own = ownCard(d, (nd) => { custom = nd; api.update({ data: 'custom' }); });
    /* an edit on the scatter turns the data into "your data", without redrawing the scatter under the pointer */
    const onData = (nd, done) => {
      check.refresh(nd);
      if (!done) return;
      custom = { x: nd.x, y: nd.y, from: page.data === 'custom' ? custom.from : `an edited copy of ${page.data === 'normal' ? 'the generated cloud' : PRESETS[page.data].name}`, xt: nd.xt, yt: nd.yt };
      if (page.data !== 'custom') { page.data = 'custom'; api.patch({ data: 'custom' }); mountDock(page); setValue('twolines', page); }
      about.textContent = aboutText();
      own.refresh(nd);
    };
    const aboutText = () => (page.data === 'custom' ? `Your data: ${custom.from}, ${custom.x.length} points.` : null);
    const about = p(page.data === 'custom' ? `Your data: ${custom.from}, ${custom.x.length} points.` : page.data === 'normal' ? `A generated cloud: ${page.n} points with ρ = ${minus(page.rho)}, seed ${inputs.seed}.` : `${PRESETS[page.data].name}: ${PRESETS[page.data].note}.`);
    return [
      abstract({
        question: 'For any data set of two variables, what are the two regression lines, and is r really the geometric mean of their slopes?',
        findings: [
          `Two lines through the centre: ${m`y`} on ${m`x`} (vertical residuals) and ${m`x`} on ${m`y`} (horizontal residuals), with slopes ${m`b_{yx} = s_{xy}/s_x^2`} and ${m`b_{xy} = s_{xy}/s_y^2`}.`,
          `${m`b_{yx}\,b_{xy} = r^2`} exactly, so ${m`r = \pm\sqrt{b_{yx} b_{xy}}`}; on every preset and every edit the difference is rounding (at most a few times ${m`10^{-16}`}).`,
          `The lines coincide only when ${m`|r| = 1`} (Kepler’s planets: ${m`r = 0.9999993`}) and are horizontal and vertical when ${m`r = 0`} (the parabola). Galton’s heights: slopes 0.646 and 0.326, ${m`r = 0.459`}.`,
        ],
        sections: [['lines', 'Both regression lines'], ['check', 'The check'], ['own', 'Your own data']],
      }),
      anchor('lines', linesCard(d, page, onData, (ch) => api.update(ch), about)), anchor('check', check), anchor('own', own),
    ];
  },
});
