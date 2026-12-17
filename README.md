# Statistics · homework

No dependencies, no build step, no network requests: plain
HTML, CSS and JavaScript ES modules.

## Layout

```
index.html        hub linking the homeworks
assets/           the shared shell and maths, reused by every homework
  css/base.css      design tokens, layout, light and dark themes
  js/core/
    field.js        the prime field F_p (BigInt, no DOM)
    curve.js        elliptic-curve points, group law, scalar multiplication
    secp256k1.js    secp256k1 at full size, Jacobian coordinates (hw02 keys, hw03 ElGamal and searches)
    stats.js        χ² with exact p-values, z-tests, Bonferroni, Wilson, reference laws, entropy, sample moments,
                    quantiles, correlation, measured-vs-theory z-scores; since hw11 the Poisson pmf, the ECDF and
                    the Kolmogorov distance (moved from hw10)
    numeric.js      erfc, Φ, Φ⁻¹, incomplete gamma and beta, t and χ² laws and quantiles, line fit (hw04–hw06)
    samplers.js     normal, Gamma and Beta draws from the seeded generator (hw04–hw06)
    csv.js          RFC 4180 parsing in the browser (hw07's χ² page, hw09's two lines)
    anscombe.js     Anscombe's quartet (hw09, hw10)
    rng.js          seeded xoshiro128** for reproducible simulations (never for keys)
  js/ui/
    site.js         author, course, repository link — edit here
    dom.js          el(), the page shell, the "What am I looking at?" box, facts(), the home page's list of pages
    dock.js         the input dock at the bottom of the window, shared by every homework; seeds, the "rejected" card
    lab.js          the experiment frame: question, steps, result, evidence sections, notes, export; the measured-vs-theory row
    run.js          runner(worker): a per-page cache of worker runs, the previous result kept while a new one computes
    figure.js       legends whose keys show the mark, evidence labels, figures, SVG export
    math.js         formulas in a small LaTeX subset as native MathML (m``, M``, renderMath), and as SVG text
    format.js       numbers for reading: thousands separators, significant digits, percentages, durations, byte counts
    page.js         startPage(): state in the URL, remembered between pages; optional in-place redraws
    grid.js         SVG scatter on an integer lattice
    linechart.js    small multi-series line chart
    frame.js        an empty SVG scatter frame with its scales, for drawings plot() cannot make (hw09, hw10)
    plot.js         continuous axes (linear/log): lines, steps, error bars, histograms on a real axis, paths; density histograms
    barchart.js     bars (histograms, counts) with a theory overlay
    heatmap.js      an n × n grid on a canvas (2-D spectra), with hover and click
    worker.js       run a job in a module Web Worker, with progress and cancel
    export.js       CSV / JSON download
    params.js       read and write the query string
    store.js        guarded localStorage
hw01/             homework 1 — elliptic-curve scalar multiplication
  index.html curve.html keygen.html visualiser.html
  css/hw01.css      styles only this homework needs
  js/core/          curves.js: the toy curve presets (the maths is in assets/js/core)
  js/pages/         shell.js, curve-dock.js (the input dock), saved-curves.js, one *-page.js per page
hw02/             homework 2 — from wallet seed to Ethereum address
  index.html pipeline.html bip39.html bip32.html address.html history.html primitives.html stats.html
  incidents.html structure.html wallet-lab.html essay.html
  css/hw02.css      category badges, hex values, bit groups, reveal marks, timeline and diagrams
  data/             the official BIP-39 English wordlist (SHA-256 checked at load), timeline.json,
                    incidents.json
  js/core/          the maths, documented for study: bytes, sha256 (sync, with length extension),
                    hash (Web Crypto), keccak, entropy, bip39, bip32, address, pipeline, data,
                    yasmarang (the Coldcard generator model), toycurves, ecdsa, lamport,
                    lab/ (one module per experiment, S2–S11)
  js/workers/lab.js the Web Worker that runs the statistics-lab experiments
  js/pages/         shell.js, wallet-input.js (the input dock), widgets.js, one *-page.js per page
hw03/             homework 3 — Caesar vs toy EC-ElGamal on secp256k1
  index.html ecc.html caesar.html break-caesar.html break-ecc.html compare.html essay.html
  css/hw03.css      public/secret tags, alphabet strips, n-gram tiles, diagrams, essay
  data/             model.json (letter, bigram and entropy statistics of four Gutenberg books),
                    quadgrams.bin (26⁴ quadgram counts), test.txt (two test books, letters only)
  js/core/          the maths, documented for study: elgamal (textbook EC-ElGamal, Koblitz encoding),
                    caesar (cipher and letter statistics), attack (Caesar recognisers, experiment),
                    ecdlp (brute force, baby-step giant-step, Pollard kangaroo, experiment), data
  js/workers/       experiment.js (Caesar experiment), ecdlp.js (the key searches and their experiment)
  js/pages/         shell.js, toykey.js (the shared toy key), toy-dock.js (the input dock), widgets.js, one *-page.js per page
hw04/             homework 4 — penetration as a random walk: LLN, variance scaling, CLT
  index.html model.html distributions.html lln.html clt.html attackers.html essay.html
  css/hw04.css      the m × n model table, word tables, the step strip, small multiples
  js/core/          the maths, documented for study (numeric functions and samplers now in assets/js/core):
                    models (Bernoulli, Rademacher), exact (binomial laws and tails, LLN tail, exact KS,
                    reflection, expected maximum of m normals), bounds (Chebyshev, Hoeffding, KL–Chernoff, CLT),
                    estimate (moments, lattice histograms, ECDF, KS), sampling, simulate (the Monte Carlo engine)
  js/workers/sim.js the Web Worker that runs a simulation
  js/pages/         shell.js, run-input.js (the input dock at the bottom of the window), lab-panel.js (experiment frame),
                    widgets.js (plot encoding, worker + cache), one *-page.js per page
hw05/             homework 5 — Welford's recurrences, sampling mean and variance, m hackers × n systems
  index.html welford.html hackers.html n-effect.html intervals.html nature.html essay.html
  css/hw05.css      mechanism drawings, heat strip, box strips, the Nature page's labels and shot-noise picture
  js/core/          the maths, documented for study: running (Welford, Chan merge, traced stats), variance-algos
                    (naive, two-pass, Welford with rounding; exact BigInt variance), dists (Normal, Exponential,
                    Uniform, scaled Beta, Binomial), theory (Var(s²), c₄, standard errors, χ² coverage limit, sample
                    sizes), experiments (the worker's experiments), nature
  js/workers/sim.js the Web Worker that runs the experiments
  js/pages/         shell.js, inputs.js (the input dock), widgets.js, one *-page.js per page
hw06/             homework 6 — Riemann vs Lebesgue integration, and computing the normal CDF
  index.html integration.html normal.html liouville.html monte-carlo.html nature.html essay.html
  css/hw06.css      the Nature page's labels, wrapping references in the essay
  data/             generated by tools/reference.py (do not edit): phi-reference.js (Φ, Q, ln Φ at 80 digits on
                    the test points and a 2 001-point grid), chebyshev.js (M8 coefficients); nist-table.js (NIST rows,
                    transcribed by hand)
  tools/reference.py the 80-digit reference, Python standard library only (python3 hw06/tools/reference.py [--check])
  js/core/          the maths, documented for study: functions (the integrands), riemann, lebesgue (layer cake,
                    measure providers), roots (Brent), pathological (Dirichlet, Thomae, fat Cantor, sin x/x),
                    fparith (exact value of a double), normal (Φ by ten methods, Φ⁻¹, ln Φ), liouville (R′ − 2xR),
                    montecarlo, nature, experiments (the worker's experiments)
  js/workers/sim.js the Web Worker that runs the experiments
  js/pages/         shell.js, inputs.js (the input dock), widgets.js (encoding, worker, the abstract),
                    pathological.js (the panels where the two integrals differ), one *-page.js per page
hw07/             homework 7 — statistical independence: contingency tables, χ², association vs causality
  index.html procedure.html causality.html generators.html nature.html essay.html
  css/hw07.css      mosaics, tables with margins and residual tints, the method flow, the annotated χ² curve, the
                    Simpson animation, causal diagrams
  data/berkeley.js  Berkeley 1973, the six largest departments (Bickel et al. 1975)
  js/core/          the maths, documented for study: table (contingency table, margins, profiles, expected counts,
                    binning), tests (χ² with log p-values, effect sizes, G and mutual information, power), datasets,
                    generators (xoshiro, LCG, sticky), causal (fork, chain, collider, back-door, PPV),
                    interpret (the result triple), experiments (seeded streams)
  js/pages/         shell.js, inputs.js (the input dock), widgets.js (mosaic, residual grids, causal diagrams),
                    simpson.js (Simpson's paradox, animated), essay-figures.js, one *-page.js per page
hw08/             homework 8 — modes of convergence, the √n, and Bayesian inference
  index.html convergence.html root-n.html conditional.html updating.html nature.html essay.html
  css/hw08.css      the implication diagram, errors as vectors, the probability tree, the line of odds
  js/core/          the maths, documented for study: convergence (the four modes, counterexamples, the CLT and
                    its single path), rootn (additivity, AR(1) and effective sample size, Cauchy), bayes (Beta and
                    Normal updates, odds, zero events, Lindley, the multiplicative game), experiments (simulations)
  js/workers/sim.js the Web Worker that runs the experiments
  js/pages/         shell.js, inputs.js (the input dock), modes.js (the four modes and the eight arrows, as data),
                    widgets.js (the clickable diagram), essay-figures.js, one *-page.js per page
hw09/             homework 9 — correlation, least squares, the two regression lines, independence vs correlation
  index.html correlation.html regression.html two-lines.html independence.html nature.html essay.html
  css/hw09.css      signed rectangles, residual squares, the editable scatter, joint tables
  js/core/          the maths, documented for study: bivariate (summary, least squares, both lines, the geometric-
                    mean check, the angle, joint moments), datasets (Anscombe from assets, Galton, the planets, generated clouds,
                    the joint tables)
  js/pages/         shell.js, inputs.js (the input dock), widgets.js,
                    editor.js (drag, add, remove points), essay-figures.js, one *-page.js per page
hw10/             homework 10 — the Poisson process (arrival and interarrival times), the parabola and R²
  index.html interarrival.html arrivals.html parabola.html r-squared.html nature.html essay.html
  css/hw10.css      steps, the split bar of R², tight data tables
  js/core/          the maths, documented for study: poisson (the slotted simulation with geometric skipping,
                    Exponential, Erlang and Poisson laws, ECDF, Kolmogorov distance), polyfit (normal equations,
                    3×3 elimination, line and parabola, R², the bridge R²_par = r² + ĉ²Σq²/SST, adjusted R²),
                    datasets (hw09's five points, Anscombe II, symmetric y = x², a generated noisy curve)
  js/pages/         shell.js, inputs.js (the input dock), widgets.js, essay-figures.js, one *-page.js per page
hw11/             homework 11 — GBM and Ornstein–Uhlenbeck from hw04's walk, the Poisson limit of the multinomial,
                  Markov's and Chebyshev's inequalities
  index.html processes.html compare.html poisson-limit.html inequalities.html nature.html essay.html
  css/hw11.css      steps, tight data tables
  js/core/          the maths, documented for study: processes (walk → Brownian motion, GBM and OU on the same
                    shocks with exact steps, their moments, lognormal law, memory slopes), multinomial (pmf and
                    marginal in logs, exact total-variation distance to the Poisson laws, Le Cam's bound,
                    covariance), inequalities (Markov, Chebyshev, four reference laws, the extremal laws)
  js/pages/         shell.js, inputs.js (the input dock), widgets.js, essay-figures.js, one *-page.js per page
tools/            development aids; not part of the published site
docs/             the specification and the conventions (not committed)
```

## Running it locally

```sh
python3 -m http.server
```

then open <http://localhost:8000>. Opening the files directly with `file://` does not
work: browsers refuse to load ES modules from the filesystem, and hw02's Web Crypto calls
need a secure context (`http://localhost` or `https://`).

## Publishing

1. Push the repository to GitHub, then Settings → Pages → deploy from the `main` branch, root folder.
   GitHub Pages serves over HTTPS, which Web Crypto requires.
2. Put the repository's address in `sourceUrl` in `assets/js/ui/site.js`; the footer of hw01 then
   links to it.
3. Send the homework's own home page, e.g. `https://<user>.github.io/<repo>/hw02/index.html`.
4. Check it in a private window and on a phone. In the browser's developer tools, the Network tab
   must show only the site's own files: no page requests anything from elsewhere.

**Safety.** The pages are educational: the cryptography is not constant-time, and the default
mnemonic is the public test vector. Random keys are drawn with `crypto.getRandomValues` and kept in
the tab only; nothing is stored, logged or sent. Never type a real seed phrase into any website.

## Tools

```sh
node tools/check.mjs hw01                 # build every page of a homework, report what came out
node tools/check.mjs hw01 '?curve=C2&k=7' # ...with those parameters
tools/shot.sh hw01/curve.html out.png     # screenshot a page (starts a server if needed)
node tools/new-homework.mjs hw 02 "Title" "subtitle"   # scaffold the next homework
node tools/new-homework.mjs page 02 entropy "Entropy"  # add a page to it
node tools/build-corpus.mjs <dir>                     # rebuild hw03/data from Gutenberg books (see its header)
```

`check.mjs` renders the pages under a minimal DOM in Node. It verifies that they build
and that the shell is intact — it is a development aid, not a test suite, and it makes no
claim about whether the mathematics is right.
