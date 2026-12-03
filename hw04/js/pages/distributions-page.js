/* distributions-page.js — the three quantities page (E2, E3): histograms of
   Sₙ, Sₙ/n and Sₙ/√n across the m attackers at each checkpoint, each with its
   exact law and its limit; the same with n on a slider; their variances
   against n on log-log axes (slopes +1, −1, 0) and a slider for the exponent α
   in Sₙ/n^α, showing why √n; and the Bernoulli drift of raw Sₙ/√n against the
   centred version. One simulation (in the worker) feeds every panel. */

import { el, field } from '../../../assets/js/ui/dom.js';
import { nice } from '../../../assets/js/ui/format.js';
import { startPage } from '../../../assets/js/ui/page.js';
import { plot, short } from '../../../assets/js/ui/plot.js';
import { modelFrom } from '../core/models.js';
import { GRID, column } from '../core/simulate.js';
import { lawOfTotal } from '../core/exact.js';
import { normPdf, linFit } from '../../../assets/js/core/numeric.js';
import { moments, scaleMoments, atoms, latticeHistogram } from '../core/estimate.js';
import { readRun, runCard } from './run-input.js';
import { labPanel, section, table, verdict } from './lab-panel.js';
import { SIM, EXACT, LIMIT, legend, figure, layersLegend, svgButton, getRun, pending, updatingFlag } from './widgets.js';
import { hw04Shell, STICKY, MEMORY } from './shell.js';

const DECADES = [10, 100, 1000, 10000];
let timer = null;   // the n-slider animation, stopped at every redraw

/* The three quantities as Sₙ/n^α. `center` subtracts nμ first (the centred
   Bernoulli version of the last panel). */
const QUANTITIES = [
  { id: 'S', label: 'Sₙ', alpha: 0 },
  { id: 'avg', label: 'Sₙ/n', alpha: 1 },
  { id: 'norm', label: 'Sₙ/√n', alpha: 0.5 },
];

/** Everything measured at one checkpoint, computed once per run. */
function checkpoint(res, model, c) {
  const n = res.grid[c], col = column(res, c);
  const at = atoms(col), law = lawOfTotal(model, n);
  return { n, col, at, law, mom: moments(col) };
}

/** The x range of a row, shared by its cells so the eye can compare widths. */
function rowRange(model, cps, q, center = false) {
  if (q.alpha === 1) return [model.values[0], model.values[1]];
  if (q.alpha === 0.5 && (model.kind === 'rademacher' || center)) {
    const s = center ? model.sd : 1;
    return [-4.2 * s, 4.2 * s];
  }
  let lo = Infinity, hi = -Infinity;
  for (const cp of cps) {
    const sc = cp.n ** q.alpha, sh = center ? cp.n * model.mean : 0;
    lo = Math.min(lo, (cp.at.values[0] - sh) / sc);
    hi = Math.max(hi, (cp.at.values.at(-1) - sh) / sc);
  }
  const pad = 0.04 * (hi - lo || 1);
  return [model.kind === 'bernoulli' && !center ? Math.max(model.values[0], lo - pad) : lo - pad, hi + pad];
}

/** One histogram with its three layers. */
function cell(model, cp, q, xr, { width = 300, height = 170, center = false, maxBins = 45, title = true } = {}) {
  const n = cp.n, sc = n ** q.alpha, sh = center ? n * model.mean : 0;
  const map = (s) => (s - sh) / sc;
  const h = latticeHistogram(cp.at, cp.law, model.lattice, { map, scale: sc, maxBins });
  const layers = [
    { type: 'bars', bars: h.bars, color: SIM, label: 'simulated density' },
    { type: 'points', points: h.exact.filter(([x]) => x >= xr[0] && x <= xr[1]), color: EXACT, r: 2.5, label: 'exact' },
  ];
  // the limit layer: a point mass for the average, a normal density when there is one
  if (q.alpha === 1) layers.push({ type: 'vline', at: model.mean, color: LIMIT, text: 'limit: μ' });
  if (q.alpha === 0.5 && (model.kind === 'rademacher' || center)) {
    const s = center ? model.sd : 1;
    const xs = Array.from({ length: 121 }, (_, i) => xr[0] + (i / 120) * (xr[1] - xr[0]));
    layers.push({ type: 'line', points: xs.map((x) => [x, normPdf(x / s) / s]), color: LIMIT, dash: true, label: center ? `N(0, ${+model.variance.toPrecision(3)})` : 'N(0, 1)' });
  }
  return el('div', { class: 'mcell' }, [
    title ? el('div', { class: 'mtitle', html: `n = ${nice(n)}${h.g > 1 ? ` <span class="muted">· ${h.g} atoms per bar</span>` : ''}` }) : null,
    plot({ x: { min: xr[0], max: xr[1] }, y: { min: 0 }, width, height, layers,
      label: `histogram of ${q.label} at n = ${n}: simulation, exact law${layers.length > 2 ? ' and limit' : ''}` }),
  ]);
}

/* ---------- E2a: small multiples ---------- */

function multiples(model, run, cps, which) {
  const pick = cps.filter((cp) => which.includes(cp.n));
  const v = (q, cp) => scaleMoments(cp.mom, cp.n ** q.alpha).variance;
  const first = pick[0], last = pick.at(-1);
  const ber = model.kind === 'bernoulli';
  return {
    answer: { text: `From n = ${nice(first.n)} to n = ${nice(last.n)}, the measured variance of <strong>Sₙ</strong> goes from ${short(v(QUANTITIES[0], first))} to ${short(v(QUANTITIES[0], last))} (it spreads), that of <strong>Sₙ/n</strong> from ${short(v(QUANTITIES[1], first))} to ${short(v(QUANTITIES[1], last))} (it collapses onto μ = ${model.mean}), and that of <strong>Sₙ/√n</strong> from ${short(v(QUANTITIES[2], first))} to ${short(v(QUANTITIES[2], last))} (it stays near σ² = ${+model.variance.toPrecision(3)}${ber ? ', while its centre drifts' : ''}).` },
    body: [
      ...QUANTITIES.flatMap((q, i) => {
        const xr = rowRange(model, pick, q);
        const caps = [
          'One axis for the whole row: the histogram widens like √n. Its height falls to match.',
          `Same axis in every cell: the histogram closes in on μ = ${model.mean}. The vertical line is the limit, a point mass at μ.`,
          ber ? 'Same width in every cell, but the centre moves right like p√n: raw Sₙ/√n has no limit for Bernoulli. The centred version is in the last panel.'
            : 'Same shape and width in every cell: this is the quantity with a limit, N(0, 1) (dashed).',
        ];
        const cells = el('div', { class: 'multiples' }, pick.map((cp) => cell(model, cp, q, xr, { width: 300, height: 165 })));
        return [...section(i + 1, q.label, caps[i]), cells, el('div', { class: 'row end' }, [svgButton(cells, `dist-${q.id}-${run.model}-${run.seed}`)])];
      }),
      layersLegend({ limit: ber ? 'limit: point mass at μ (no limit for raw Sₙ/√n)' : 'limit: point mass at μ, or N(0, 1)' }),
    ],
    rows: pick.flatMap((cp) => QUANTITIES.map((q) => { const s = scaleMoments(cp.mom, cp.n ** q.alpha); return { n: cp.n, quantity: q.label, mean: s.mean, variance: s.variance }; })),
    summary: { model: model.label(), m: run.m, seed: run.seed, checkpoints: pick.map((cp) => cp.n) },
  };
}

/* ---------- E2b: one quantity, n on a slider ---------- */

function slider(model, run, cps, state, patch, flag) {
  const holder = el('div');
  const ranges = QUANTITIES.map((q) => rowRange(model, cps, q));
  let i = Math.min(cps.length - 1, Math.max(0, Number(state.ni ?? cps.length - 1)));
  const out = el('span', { class: 'eq' });
  const draw = () => {
    out.textContent = `n = ${nice(cps[i].n)}`;
    holder.replaceChildren(el('div', { class: 'cols three' }, QUANTITIES.map((q, k) => el('div', {}, [
      el('h3', { class: 'panel-title', text: q.label }),
      cell(model, cps[i], q, ranges[k], { width: 360, height: 220, maxBins: 70, title: false }),
    ]))));
  };
  const input = el('input', { type: 'range', min: 0, max: cps.length - 1, step: 1, value: String(i), 'aria-label': 'checkpoint n',
    oninput: (e) => { stop(); i = Number(e.target.value); patch({ ni: i }); draw(); } });
  const stop = () => { if (timer) { clearInterval(timer); timer = null; play.textContent = '▶ play'; } };
  const play = el('button', { type: 'button', text: '▶ play', onclick: () => {
    if (timer) { stop(); return; }
    play.textContent = '❚❚ pause';
    if (i === cps.length - 1) i = -1;
    timer = setInterval(() => { if (i >= cps.length - 1) { stop(); return; } i++; input.value = String(i); patch({ ni: i }); draw(); }, 900);
  } });
  if (timer) { clearInterval(timer); timer = null; }
  draw();
  return el('div', { class: `card lab${flag ? ' is-stale' : ''}` }, [
    flag,
    el('h2', { text: 'Move n and watch the three histograms' }),
    el('p', { html: `The same ${nice(run.m)} attackers at each checkpoint n = ${cps.map((c) => nice(c.n)).join(', ')}. The x axes stay fixed while n moves.` }),
    el('div', { class: 'row' }, [field('checkpoint', input), out, play]),
    holder,
    layersLegend(),
  ]);
}

/* ---------- E2c: Bernoulli, raw against centred ---------- */

function drift(bmodel, bres, run, own) {
  const cps = DECADES.map((n) => checkpoint(bres, bmodel, bres.grid.indexOf(n)));
  const q = QUANTITIES[2];
  const rawRange = rowRange(bmodel, cps, q), cRange = rowRange(bmodel, cps, q, true);
  const p = bmodel.p, sd = bmodel.sd;
  const means = cps.map((cp) => scaleMoments(cp.mom, Math.sqrt(cp.n)).mean);
  const rawCells = el('div', { class: 'multiples' }, cps.map((cp) => cell(bmodel, cp, q, rawRange, { width: 300, height: 160 })));
  const cenCells = el('div', { class: 'multiples' }, cps.map((cp) => cell(bmodel, cp, q, cRange, { width: 300, height: 160, center: true })));
  return {
    answer: { text: `The mean of raw Sₙ/√n is ${means.map((m) => m.toFixed(2)).join(' → ')} (theory p√n = ${cps.map((cp) => (p * Math.sqrt(cp.n)).toFixed(2)).join(' → ')}): it never settles. After subtracting np, (Sₙ − np)/√n stays centred at 0 with spread σ = ${sd.toFixed(3)} and approaches N(0, p(1 − p)).` },
    body: [
      own ? null : el('p', { class: 'small muted', html: `The step model above is Rademacher, which has no drift, so this panel runs its own Bernoulli(${p}) simulation with the same m = ${nice(run.m)} and seed ${run.seed}.` }),
      ...section(1, 'Raw Sₙ/√n', `Each histogram has the same width (σ = ${sd.toFixed(3)}), but the centre p√n runs to the right: no limiting distribution.`),
      rawCells,
      ...section(2, 'Centred (Sₙ − np)/√n', `Subtract the mean first and the histograms stop moving: they settle on N(0, p(1 − p)) (dashed). ${p < 0.2 ? 'For small p the left side is cut off at −p√n at small n (no fewer than 0 penetrations): the skewness that slows the CLT for a rare-event coin.' : ''}`),
      cenCells,
      layersLegend({ limit: `N(0, ${+bmodel.variance.toPrecision(3)}) for the centred version` }),
    ],
    rows: cps.map((cp, k) => ({ n: cp.n, mean_raw: means[k], theory_raw: p * Math.sqrt(cp.n) })),
  };
}

/* ---------- the variance: moments of Sₙ at every checkpoint (Var(Sₙ/c) = Var(Sₙ)/c²) ---------- */

/** A signed number with a real minus sign: +0.999, −1.001. */
const signed = (x, d) => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(d)}`;
const SERIES = [
  { alpha: 0, label: 'Var Sₙ', color: 'var(--m1)', slope: 1 },
  { alpha: 1, label: 'Var(Sₙ/n)', color: 'var(--m2)', slope: -1 },
  { alpha: 0.5, label: 'Var(Sₙ/√n)', color: 'var(--m3)', slope: 0 },
];
const X_AXIS = { log: true, min: 8, max: 12500, ticks: [10, 100, 1000, 10000], title: 'n (systems)' };


/** The measured variance of Sₙ/n^α with its standard error, and the theory nσ²/n^{2α}. */
function varianceSeries(model, cps, alpha) {
  return cps.map(({ n, mom }) => {
    const s = scaleMoments(mom, n ** alpha);
    return { n, v: s.variance, se: s.seVar, th: (n * model.variance) / n ** (2 * alpha) };
  });
}

/** Least-squares slope of log₁₀ Var against log₁₀ n. */
const fit = (rows) => {
  const ok = rows.filter((r) => r.v > 0);   // a run of a few attackers can have zero spread at small n
  return ok.length > 2 ? linFit(ok.map((r) => Math.log10(r.n)), ok.map((r) => Math.log10(r.v))) : { slope: NaN, slopeSE: NaN, r2: NaN, intercept: NaN };
};

/* ---------- E3: the variance under the three normalisations ---------- */

function threeVariances(model, run, cps) {
  const data = SERIES.map((q) => ({ q, rows: varianceSeries(model, cps, q.alpha) }));
  const fits = data.map(({ rows }) => fit(rows));
  const ns = Array.from({ length: 41 }, (_, i) => 10 ** (1 + (3 * i) / 40));
  const chart = plot({
    x: X_AXIS, y: { log: true, title: 'variance across attackers' }, height: 300,
    layers: data.flatMap(({ q, rows }) => [
      { type: 'line', points: ns.map((n) => [n, (n * model.variance) / n ** (2 * q.alpha)]), color: q.color, dash: true, thin: true, hover: false, end: `slope ${q.slope ? signed(q.slope, 0) : '0'}` },
      { type: 'points', points: rows.map((r) => [r.n, r.v]), err: rows.map((r) => [r.n, r.v - 2 * r.se, r.v + 2 * r.se]), color: q.color, label: q.label },
    ]),
    label: 'log-log plot of the variance of the three quantities against n, with theory lines of slope +1, −1 and 0',
  });
  const ok = fits.map((f, i) => Math.abs(f.slope - SERIES[i].slope) <= Math.max(0.05, 3 * f.slopeSE));
  return {
    answer: {
      ok: ok.every(Boolean),
      text: `Fitted log-log slopes: <strong>${fits.map((f, i) => `${SERIES[i].label} ${signed(f.slope, 3)}`).join(', ')}</strong> (theory +1, −1, 0). Dividing by n kills the spread, dividing by √n freezes it at σ² = ${+model.variance.toPrecision(3)}, not dividing at all lets it grow in proportion to n.` +
        (run.m < 1000 ? ` With only m = ${run.m} attackers each variance is uncertain by about √(2/m) = ${Math.round(100 * Math.sqrt(2 / run.m))} %, so these slopes are rough.` : ''),
    },
    body: [
      ...section(1, 'Variance against n, log-log', 'Points are the measured variances across the m attackers, with bars at ±2 standard errors (about the size of the dots at m = 10⁴); dashed lines are nσ²/n<sup>2α</sup>. On log-log axes a power of n is a straight line, and its exponent is the slope.'),
      figure(chart, `${model.label()}, m = ${nice(run.m)}, seed ${run.seed}.`),
      el('div', { class: 'row end' }, [svgButton(chart, `variance-${run.model}-${run.seed}`)]),
      legend([...SERIES.map((q) => ['dot', q.color, `${q.label} (measured ± 2 SE)`]), ['dash', 'var(--muted)', 'theory nσ²/n^(2α)']]),
      ...section(2, 'Fitted slopes', 'A least-squares line through the seven points (log₁₀ Var against log₁₀ n). The intercept 10^a estimates σ², the same for all three.'),
      table(['quantity', 'α', 'slope fitted', 'theory', 'R²', 'σ² from intercept', ''], data.map(({ q }, i) => [q.label, String(q.alpha),
        `${signed(fits[i].slope, 4)} ± ${fits[i].slopeSE.toFixed(4)}`, q.slope ? signed(q.slope, 0) : '0', fits[i].r2.toFixed(5),
        `${short(10 ** fits[i].intercept)} (σ² = ${short(model.variance)})`, verdict(ok[i], 'agrees', 'off')])),
    ],
    rows: cps.flatMap((cp, c) => data.map(({ q, rows }) => ({ n: cp.n, quantity: q.label, alpha: q.alpha, variance: rows[c].v, se: rows[c].se, theory: rows[c].th }))),
    summary: { model: model.label(), m: run.m, seed: run.seed, slopes: fits.map((f, i) => ({ quantity: SERIES[i].label, slope: f.slope, se: f.slopeSE, r2: f.r2 })) },
  };
}

/* ---------- the α slider ---------- */

function alphaPanel(model, run, cps, state, patch, flag) {
  let alpha = Math.min(1.5, Math.max(0, Number(state.alpha ?? 0.5)));
  const holder = el('div');
  const readout = el('span', { class: 'eq' });
  const draw = () => {
    const rows = varianceSeries(model, cps, alpha), f = fit(rows), pred = 1 - 2 * alpha;
    const ns = Array.from({ length: 41 }, (_, i) => 10 ** (1 + (3 * i) / 40));
    readout.textContent = `α = ${alpha.toFixed(2)}`;
    const regime = alpha < 0.5 - 1e-9
      ? `<strong>α < ½: the variance grows like n<sup>${pred.toFixed(2)}</sup>.</strong> The spread explodes; there is no limit law.`
      : alpha > 0.5 + 1e-9
        ? `<strong>α > ½: the variance shrinks like n^${pred.toFixed(2)}.</strong> Everything collapses onto ${alpha === 1 ? 'μ' : 'one value'}: a limit exists but it is a point, carrying no information about the fluctuations.`
        : '<strong>α = ½: the variance stays at σ² for every n.</strong> This is the only exponent with a limit that is neither infinite nor a single point: the normal law of the CLT.';
    holder.replaceChildren(
      el('div', { class: 'row' }, [
        el('span', { html: `predicted slope 1 − 2α = <strong>${signed(pred, 2)}</strong> · fitted <strong>${signed(f.slope, 3)} ± ${f.slopeSE.toFixed(3)}</strong>` }),
        Math.abs(alpha - 0.5) < 1e-9 ? el('span', { class: 'badge stable', text: '★ the only stable scaling' }) : null,
      ]),
      plot({
        x: X_AXIS, y: { log: true, title: `Var(Sₙ/n^${alpha.toFixed(2)})`, min: Math.min(...rows.map((r) => r.th)) / 3, max: Math.max(...rows.map((r) => r.th)) * 3 }, height: 260,
        layers: [
          { type: 'line', points: ns.map((n) => [n, (n * model.variance) / n ** (2 * alpha)]), color: LIMIT, dash: true, label: 'theory nσ²/n^(2α)' },
          { type: 'points', points: rows.map((r) => [r.n, r.v]), err: rows.map((r) => [r.n, r.v - 2 * r.se, r.v + 2 * r.se]), color: SIM, label: 'measured' },
        ],
      }),
      el('p', { class: 'small', html: regime }),
    );
  };
  const input = el('input', { type: 'range', min: 0, max: 1.5, step: 0.05, value: String(alpha), 'aria-label': 'exponent α',
    oninput: (e) => { alpha = Number(e.target.value); patch({ alpha: alpha === 0.5 ? null : alpha }); draw(); } });
  draw();
  return el('div', { class: `card lab${flag ? ' is-stale' : ''}` }, [
    flag,
    el('h2', { text: 'Why √n? Slide the exponent' }),
    el('p', { html: 'Sₙ/n<sup>α</sup> for any α between 0 and 1.5, from the same simulation. Var(Sₙ/n<sup>α</sup>) = n<sup>1 − 2α</sup>σ²: the slope of the line is 1 − 2α, positive below ½, negative above.' }),
    el('div', { class: 'row' }, [field('exponent α', input), readout,
      ...[0, 0.5, 1].map((a) => el('button', { type: 'button', class: 'mini', text: `α = ${a}`, onclick: () => { alpha = a; input.value = String(a); patch({ alpha: a === 0.5 ? null : a }); draw(); } }))]),
    holder,
    legend([['dot', SIM, 'measured ± 2 SE'], ['dash', LIMIT, 'theory']]),
  ]);
}

startPage({
  shell: hw04Shell('distributions.html'),
  sticky: STICKY,
  memory: MEMORY,
  preserve: true,
  render: (api) => {
    const { state, update, patch } = api;
    const run = readRun(state);
    const model = modelFrom(run);
    const redraw = () => api.draw();
    const spec = { model: { model: run.model, p: run.p }, run: { m: run.m, grid: GRID, seed: run.seed, keepPaths: 0 } };
    const got = getRun(spec, redraw, 'main');
    const ready = got.result ? got.result : null;
    const cps = ready ? ready.grid.map((_, c) => checkpoint(ready, model, c)) : null;
    const waiting = ready ? null : pending(got, spec, redraw);
    const tail = ready ? `<span class="muted">Run: ${model.label()}, m = ${nice(run.m)}, seed ${run.seed}, ${got.seconds.toFixed(2)} s in a Web Worker.</span>` : '';

    // the Bernoulli comparison: the current run if it is Bernoulli, else its own Bernoulli(0.1) run
    const own = run.model === 'ber';
    const bSpec = own ? spec : { model: { model: 'ber', p: 0.1 }, run: { ...spec.run } };
    const bGot = own ? got : getRun(bSpec, redraw, 'drift');
    const bModel = modelFrom(bSpec.model);

    return [
      runCard(run, update),
      labPanel({
        id: 'E2', title: 'The three quantities at increasing n', name: `E2-${run.model}-${run.seed}`,
        question: 'How do the distributions of Sₙ, Sₙ/n and Sₙ/√n across the attackers change as the number of systems n grows?',
        steps: [
          `Simulate m = ${nice(run.m)} attackers (${model.label()}), each probing up to 10 000 systems; record Sₙ at n = ${GRID.map(nice).join(', ')}.`,
          'At each n, divide every attacker’s Sₙ by 1, n or √n.',
          'Draw the histogram of the m values with one bar per lattice point (or a fixed number of lattice points per bar), the exact law over it, and the limit where there is one.',
        ],
        flag: updatingFlag(got), waiting, view: () => { const r = multiples(model, run, cps, DECADES); r.answer.text += ` ${tail}`; return r; },
        why: 'This is the whole homework in three rows: one scaling makes the spread grow, one makes it vanish, one keeps it fixed. The LLN and the CLT are statements about the second and the third row.',
        notes: [
          'Bars are densities: the fraction of attackers in a bar divided by its width. That is what makes them comparable with a density such as φ. Every bar covers a whole number of lattice points (Sₙ moves in steps of 1 for Bernoulli and 2 for Rademacher), so no bar is artificially empty or doubled.',
          'The dots are the exact probabilities over the same lattice points, from the binomial law. Bars and dots differ only by Monte Carlo noise, which shrinks like 1/√m. Dots and the dashed limit differ by the error of the theorem at this n.',
          'In the Sₙ row the tall narrow spike at n = 10 and the low wide hump at n = 10 000 hold the same total area: one. The Sₙ/n row is the LLN: the mass piles up on μ. The Sₙ/√n row is the CLT: the shape stops changing.',
        ],
      }),
      ready ? slider(model, run, cps, state, patch, updatingFlag(got)) : null,
      labPanel({
        id: 'E3', title: 'The variance under the three normalisations', name: `E3-${run.model}-${run.seed}`,
        question: 'How does the variance of Sₙ, Sₙ/n and Sₙ/√n across the attackers change as n grows, and why do the three behave so differently?',
        steps: [
          `Simulate m = ${nice(run.m)} attackers (${model.label()}) and record Sₙ at n = ${GRID.map(nice).join(', ')}.`,
          'At each n compute the sample variance of Sₙ across the attackers, and its standard error.',
          'Divide by n² and by n to get the variances of Sₙ/n and Sₙ/√n; plot all three against n on log-log axes and fit a line to each.',
        ],
        flag: updatingFlag(got), waiting,
        view: () => threeVariances(model, run, cps),
        why: 'This one plot answers "the behaviour of the variance under the different normalisations": the three slopes are +1, −1 and 0 because Var(Sₙ/n<sup>α</sup>) = n<sup>1 − 2α</sup>σ², for any step with finite variance.',
        notes: [
          'Var(Sₙ) = nσ² because the steps are independent: variances of independent terms add (Expectation and variance of sums, lemma 3). Dividing by c divides the variance by c², so Var(Sₙ/n<sup>α</sup>) = n<sup>1 − 2α</sup>σ². Taking logs: log Var = (1 − 2α) log n + log σ², a line with slope 1 − 2α and intercept log σ².',
          'The standard error of a variance is σ²·√(2/(m − 1) + κ/m), with κ the excess kurtosis: relatively ≈ √(2/m), 1.4 % at m = 10⁴. On a log axis that is the same height at every n, which is why the error bars look alike.',
          'The seven points come from the same attackers followed to larger n, so they are correlated (a nested design). The marginal law at each n is exact, but the slope\'s standard error from the fit assumes independent points and is only a rough guide.',
        ],
      }),
      cps ? alphaPanel(model, run, cps, state, patch, updatingFlag(got)) : null,
      labPanel({
        id: 'E2-drift', title: 'Bernoulli: raw Sₙ/√n drifts, the centred version converges', name: `E2-drift-${bSpec.model.p}-${run.seed}`,
        question: 'Why does the CLT need the mean subtracted, and what happens to Sₙ/√n for Bernoulli steps if it is not?',
        steps: ['Take the Bernoulli attackers at n = 10, 100, 1 000 and 10 000.', 'Draw Sₙ/√n as it is, then (Sₙ − np)/√n.'],
        flag: updatingFlag(bGot), waiting: bGot.result ? null : pending(bGot, bSpec, redraw),
        view: () => drift(bModel, bGot.result, run, own),
        why: 'The CLT is a statement about fluctuations around the mean. When the mean grows like n, dividing by √n is not enough: the drift p√n dominates. Rademacher has no drift, which is why the assignment states the CLT for it directly.',
        notes: ['Var(Sₙ/√n) = p(1 − p) for every n, so the raw histograms all have the same width. But E[Sₙ/√n] = p√n → ∞, so they march off to the right. Subtracting np removes the march, and the de Moivre–Laplace theorem gives the limit N(0, p(1 − p)).'],
      }),
    ];
  },
});
