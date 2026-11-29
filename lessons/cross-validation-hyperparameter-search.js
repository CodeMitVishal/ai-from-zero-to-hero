// k-fold cross-validation and hyperparameter search on 12 points, with a polynomial ridge model fitted for real.
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const gauss = (r) => Math.sqrt(-2 * Math.log(Math.max(r(), 1e-12))) * Math.cos(2 * Math.PI * r());
const truth = (x) => Math.sin(3 * x);
const NOISE = 0.2, N = 12, N_TEST = 8;

// 12 training points, 8 test points, and a fixed shuffle that decides which point goes in which fold.
const DATA = (() => {
  const r = rng(21);
  const x = Array.from({ length: N }, (_, i) => -0.95 + (1.9 * i) / (N - 1) + 0.05 * (r() - 0.5));
  const y = x.map((v) => truth(v) + NOISE * gauss(r));
  const xt = Array.from({ length: N_TEST }, () => -0.95 + 1.9 * r());
  const yt = xt.map((v) => truth(v) + NOISE * gauss(r));
  const perm = Array.from({ length: N }, (_, i) => i);
  for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  return { x, y, xt, yt, perm };
})();

// Polynomial ridge regression: minimise Σ(y − Σ w_j x^j)² + λ Σ_{j≥1} w_j². Solved exactly from the normal equations.
function fit(xs, ys, degree, lam) {
  const p = degree + 1;
  const A = Array.from({ length: p }, (_, i) => Array.from({ length: p + 1 }, (_, j) => (j < p ? xs.reduce((s, x) => s + x ** (i + j), 0) + (i === j && i > 0 ? lam : 0) : xs.reduce((s, x, n) => s + x ** i * ys[n], 0))));
  for (let c = 0; c < p; c++) {
    let piv = c;
    for (let r = c + 1; r < p; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
    [A[c], A[piv]] = [A[piv], A[c]];
    for (let r = 0; r < p; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let j = c; j <= p; j++) A[r][j] -= f * A[c][j]; }
  }
  return A.map((row, i) => row[p] / row[i]);
}
const predict = (w, x) => w.reduce((s, c, j) => s + c * x ** j, 0);
const mse = (w, xs, ys) => xs.reduce((s, x, i) => s + (ys[i] - predict(w, x)) ** 2, 0) / xs.length;
const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const sd = (a) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };

function folds(k) { // same sizes as scikit-learn KFold: the first N % k folds get one extra point
  const out = []; let start = 0;
  for (let f = 0; f < k; f++) { const size = Math.floor(N / k) + (f < N % k ? 1 : 0); out.push(DATA.perm.slice(start, start + size)); start += size; }
  return out;
}
function cv(k, degree, lam) {
  const F = folds(k);
  const scores = F.map((held) => {
    const tr = DATA.perm.filter((i) => !held.includes(i));
    const w = fit(tr.map((i) => DATA.x[i]), tr.map((i) => DATA.y[i]), degree, lam);
    return mse(w, held.map((i) => DATA.x[i]), held.map((i) => DATA.y[i]));
  });
  return { scores, mean: mean(scores), sd: sd(scores) };
}

const DEGREES = [1, 2, 3, 4, 5], LAMBDAS = [0.001, 0.01, 0.1, 1];
const BASE = { degree: 3, lam: 0.001 };
// Random search draws: degree uniform on 1..5, λ log-uniform on [0.001, 1]. A fixed sequence, so a bigger budget only adds trials.
const DRAWS = (() => { const r = rng(5); return Array.from({ length: 20 }, () => ({ degree: 1 + Math.floor(r() * 5), logLam: -3 + 3 * r() })); })();
const FOLD_TONES = ['blue', 'teal', 'green', 'violet', 'rose', 'ink'];

export default {
  id: 'cross-validation-hyperparameter-search',
  title: 'Cross-validation and hyperparameter search',
  tagline: 'Rotate the held-out part so every row is tested once, then use that steadier score to choose the model\'s settings.',

  mechanism: [
    {
      h: 'One hold-out split is noisy',
      p: [
        'Holding out a quarter of a small dataset gives a score that depends heavily on which rows happened to land in that quarter. A different shuffle can move the score a long way, and a quarter of the data is never used for training.',
        'k-fold cross-validation removes most of that luck. Cut the training data into k equal parts, called folds. Train on k − 1 of them and score on the one left out. Repeat k times so that each fold is the held-out one exactly once. Report the mean of the k scores, and their spread.',
      ],
      formula: 'CV score = (1/k) · Σᵢ score( model trained on all folds except i, evaluated on fold i )',
    },
    {
      h: 'Variants',
      p: [
        'Stratified k-fold builds the folds so that each has the same class proportions as the whole, which matters when a class is rare. Leave-one-out is the extreme case k = n: n models, each tested on one row. Grouped and time-ordered variants keep related rows, or future rows, out of the training folds.',
        'The cost is k trainings instead of one. Five or ten folds is the usual compromise between cost and a stable estimate.',
      ],
    },
    {
      h: 'Hyperparameter search wraps cross-validation',
      p: [
        'Hyperparameters are settings chosen before training, such as a polynomial degree or a penalty strength. To choose them, run cross-validation once per candidate setting and keep the one with the best mean score.',
        'Grid search tries every combination of a fixed list of values per hyperparameter. Random search samples each trial from a distribution instead; for the same number of trials it tests many more distinct values of each hyperparameter, which helps when only a few of them matter. Bayesian optimisation fits a cheap model of score against settings and uses it to pick the next trial. Successive halving starts many trials on a small budget and keeps only the best fraction at each round.',
      ],
    },
    {
      h: 'The winner\'s score is optimistic',
      p: [
        'The best cross-validation score among many candidates was selected for being the best, so some of its lead is luck. It is a tool for choosing, not an estimate of future performance. For that, refit the chosen setting on all the training data and score it once on a test set that took no part in the search, or wrap the whole search in an outer cross-validation loop (nested cross-validation).',
        'Everything fitted from data, including scalers and imputers, has to be refitted inside each fold on that fold\'s training part. Otherwise the held-out fold has leaked into training.',
      ],
    },
  ],

  toolsNote: 'All of these run the same loop: for each candidate, for each fold, fit and score. They differ in how candidates are proposed and when weak ones are stopped.',
  tools: [
    { name: 'scikit-learn cross_val_score · KFold', kind: 'function', note: 'KFold yields the index sets; cross_val_score clones the estimator, fits it on each training part and returns the k scores.' },
    { name: 'scikit-learn GridSearchCV', kind: 'search', note: 'Builds the full Cartesian product of the value lists, cross-validates every combination, then refits the best one on all the data it was given.' },
    { name: 'scikit-learn RandomizedSearchCV', kind: 'search', note: 'Draws n_iter settings from the distributions you supply and cross-validates each, so the budget is fixed in advance whatever the number of hyperparameters.' },
    { name: 'scikit-learn HalvingRandomSearchCV', kind: 'search', note: 'Successive halving: evaluates many candidates on a small resource (rows or iterations), keeps the top fraction, and repeats with more resource. Behind an explicit experimental import at the time of writing.' },
    { name: 'Optuna', kind: 'optimiser', note: 'By default uses a tree-structured Parzen estimator: it models which regions of the settings gave good and bad scores and samples the next trial where good is likelier. Pruners stop unpromising trials early.' },
    { name: 'Ray Tune', kind: 'distributed', note: 'Schedules trials across many machines and plugs in search algorithms and early-stopping schedulers such as ASHA.' },
    { name: 'Weights & Biases Sweeps', kind: 'service', note: 'A controller hands settings (grid, random or Bayesian) to training agents and records each run\'s metrics for comparison.' },
  ],

  pipeline: {
    stages: ['Split off test set', 'Cross-validate candidates', 'Pick best setting', 'Refit on all training data', 'Score once on test'],
    active: 1,
    note: 'Cross-validation happens entirely inside the training data. The test set stays untouched until one final check.',
  },

  pitfalls: [
    'Preprocessing fitted once on all the data before cross-validating. Each held-out fold has then influenced its own training features. Put preprocessing in a pipeline so it is refitted per fold.',
    'Reporting the best cross-validation score from a search as the expected performance. It is biased upwards; use a separate test set or nested cross-validation.',
    'Plain k-fold on grouped or time-ordered data. Rows from the same customer, or from the future, end up in the training folds.',
    'Reading too much into small differences. If two settings differ by less than the spread across folds, the data cannot tell them apart.',
    'A grid that is too coarse on the hyperparameter that matters and needlessly fine on ones that do not.',
  ],

  takeaways: [
    'k-fold cross-validation trains k times so that every row is used for validation exactly once.',
    'Report the mean and the spread of the fold scores, not a single number.',
    'Hyperparameter search is cross-validation repeated for each candidate setting; grid, random and Bayesian methods differ in how candidates are chosen.',
    'The winning score is optimistic. Confirm it once on data the search never saw.',
  ],

  sources: [
    { title: 'scikit-learn user guide: Cross-validation', url: 'https://scikit-learn.org/stable/modules/cross_validation.html' },
    { title: 'scikit-learn user guide: Tuning the hyper-parameters of an estimator', url: 'https://scikit-learn.org/stable/modules/grid_search.html' },
    { title: 'Bergstra and Bengio, "Random Search for Hyper-Parameter Optimization", JMLR (2012)', url: 'https://www.jmlr.org/papers/v13/bergstra12a.html' },
    { title: 'James, Witten, Hastie, Tibshirani, "An Introduction to Statistical Learning", ch. 5: Resampling methods', url: 'https://www.statlearning.com/' },
    { title: 'Akiba et al., "Optuna: A Next-generation Hyperparameter Optimization Framework" (2019)', url: 'https://arxiv.org/abs/1907.10902' },
  ],

  build(s) {
    const { u } = s;
    const k = s.slider('k', { label: 'Folds k', min: 3, max: 6, step: 1, value: 4 });
    const budget = s.slider('budget', { label: 'Random-search trials', min: 4, max: 20, step: 1, value: 8 });

    // ---- the real computation
    const F = folds(k);
    const foldOf = (i) => F.findIndex((f) => f.includes(i));
    const base = cv(k, BASE.degree, BASE.lam);
    const byDegree = DEGREES.map((d) => cv(k, d, BASE.lam).mean);
    const bestD = DEGREES[byDegree.indexOf(Math.min(...byDegree))];
    const grid = LAMBDAS.map((lam) => DEGREES.map((d) => cv(k, d, lam).mean));
    let gBest = { score: Infinity };
    grid.forEach((row, r) => row.forEach((v, c) => { if (v < gBest.score) gBest = { score: v, r, c, degree: DEGREES[c], lam: LAMBDAS[r] }; }));
    const trials = DRAWS.slice(0, budget).map((t) => ({ ...t, lam: 10 ** t.logLam, score: cv(k, t.degree, 10 ** t.logLam).mean }));
    const rBest = trials.reduce((a, b) => (b.score < a.score ? b : a));
    const wFinal = fit(DATA.x, DATA.y, gBest.degree, gBest.lam);
    const testMse = mse(wFinal, DATA.xt, DATA.yt);
    const fmtLam = (l) => (l >= 0.1 ? l.toFixed(1) : l >= 0.01 ? l.toFixed(2) : l.toFixed(3));

    // ---- left: the data and the current fit
    const XR = [-1.1, 1.1], YR = [-1.8, 1.8], MAXF = Math.ceil(N / 3);
    const curve = (w) => u.sample((x) => u.clamp(predict(w, x), -5, 5), XR[0], XR[1], 60);
    const trainW = (held, d, lam) => { const tr = DATA.perm.filter((i) => !held.includes(i)); return fit(tr.map((i) => DATA.x[i]), tr.map((i) => DATA.y[i]), d, lam); };
    const wAll = (d, lam) => fit(DATA.x, DATA.y, d, lam);
    const view = ({ tones, w, held = [], test = 0, title }) => ({
      title,
      points: [
        ...DATA.x.map((x, i) => ({ x, y: DATA.y[i], tone: tones(i), r: held.includes(i) ? 9 : 7, opacity: 1 })),
        ...DATA.xt.map((x, i) => ({ x, y: DATA.yt[i], tone: 'green', r: 7, hollow: true, opacity: test })),
      ],
      series: [{ points: curve(w), tone: 'violet', width: 3, opacity: 1 }],
      lines: u.range(MAXF, (j) => { const i = held[j]; return i == null ? { x1: 0, y1: 0, x2: 0, y2: 0, tone: 'rose', width: 3, opacity: 0 } : { x1: DATA.x[i], y1: DATA.y[i], x2: DATA.x[i], y2: predict(w, DATA.x[i]), tone: 'rose', width: 3, opacity: 1 }; }),
    });
    const w0 = wAll(BASE.degree, BASE.lam);
    const dp = s.plot({ x: 255, y: 228, w: 470, h: 400, xRange: XR, yRange: YR, xLabel: 'x', yLabel: 'y', ...view({ tones: () => 'blue', w: w0, title: `${N} points · degree-${BASE.degree} polynomial` }) });
    const info = s.text({ x: 30, y: 492, anchor: 'start', size: 17, mono: true, text: '', opacity: 0 });

    // ---- right: folds and scores, then the search views
    const cell = k <= 4 ? 46 : 36;
    const fmVals = (upto) => u.range(k, (r) => u.range(k, (c) => (r <= upto && r === c ? 1 : 0.28)));
    const fm = s.matrix({ x: 770, y: 176, cell, gap: 5, values: fmVals(-1), tone: 'amber', rowLabels: u.range(k, (i) => `round ${i + 1}`), colLabels: u.range(k, (i) => `f${i + 1}`), title: 'amber = the fold held out for validation', opacity: 0 });
    const scoreMax = Math.max(...base.scores) * 1.15;
    const sb = s.bars({ x: 750, y: 430, w: 440, h: 210, labels: u.range(k, (i) => `round ${i + 1}`), values: u.range(k, () => 0), max: scoreMax, digits: 3, tone: 'rose', title: 'validation error (MSE) per round', opacity: 0 });
    const vc = s.plot({
      x: 750, y: 190, w: 440, h: 330, xRange: [0, 6], yRange: [0, Math.ceil(Math.max(...byDegree) * 5.5) / 5], xLabel: 'polynomial degree', yLabel: `${k}-fold CV error`, title: 'cross-validated error for each degree', opacity: 0,
      series: [{ points: DEGREES.map((d, i) => [d, byDegree[i]]), tone: 'rose', width: 3 }],
      points: DEGREES.map((d, i) => ({ x: d, y: byDegree[i], tone: 'rose', r: 6 })),
      marks: [{ x: bestD, y: Math.min(...byDegree), tone: 'amber', r: 9, label: `best: degree ${bestD}`, opacity: 1 }],
    });
    const hm = s.matrix({ x: 778, y: 200, cell: 62, gap: 5, values: grid, range: [gBest.score, Math.min(Math.max(...grid.flat()), gBest.score * 4)], showValues: true, digits: 2, tone: 'rose', rowLabels: LAMBDAS.map((l) => `λ ${l}`), colLabels: DEGREES.map((d) => `deg ${d}`), title: 'CV error for every combination · darker is worse', hl: [[gBest.r, gBest.c]], opacity: 0 });
    const rs = s.plot({
      x: 750, y: 210, w: 440, h: 370, xRange: [0, 6], yRange: [-3.5, 0.5], xLabel: 'polynomial degree', yLabel: "penalty λ, as a power of ten", title: `grey: the 20 grid points · amber: ${budget} random trials`, opacity: 0,
      points: [
        ...LAMBDAS.flatMap((l) => DEGREES.map((d) => ({ x: d, y: Math.log10(l), tone: 'muted', r: 5, hollow: true, opacity: 0.9 }))),
        ...trials.map((t) => ({ x: t.degree + 0.001, y: t.logLam, tone: 'amber', r: 7, opacity: 0.95 })),
      ],
      marks: [{ x: rBest.degree, y: rBest.logLam, tone: 'rose', r: 9, label: `best ${rBest.score.toFixed(3)}`, opacity: 1 }],
    });
    const ft = s.bars({ x: 750, y: 110, w: 440, h: 150, horizontal: true, labelW: 150, labels: ['best CV score', 'fresh test set'], values: [gBest.score, testMse], max: Math.max(gBest.score, testMse) * 1.2, digits: 3, tone: 'rose', hl: 1, hlTone: 'green', title: 'the score used to choose, and the score to report', opacity: 0 });
    const code = s.code({
      x: 750, y: 370, w: 440, title: 'the whole recipe', opacity: 0,
      lines: ['for setting in candidates:', `    for fold in ${k} folds:`, '        fit on the other folds', '        score on this fold', '    cv[setting] = mean of scores', 'best = lowest cv', 'refit best on all training data', 'score once on the test set'],
    });
    const note = s.text({ x: 750, y: 460, size: 16, tone: 'ink', text: '', opacity: 0 });
    const intro = s.text({ x: 750, y: 228, size: 21, tone: 'muted', text: 'How good is this model on new data?\nA single hold-out split would answer,\nbut the answer depends on the split.' });

    s.step('A model to judge', `${N} noisy points and a degree-${BASE.degree} polynomial fitted to them. We want to know how well this kind of model predicts points it has not seen, using only these ${N}.`, () => {});

    s.step(`Cut into ${k} folds`, `Shuffle the points once and deal them into ${k} folds of ${F.map((f) => f.length).join(', ')} points. Each colour is one fold. Every fold will take one turn as the validation set while the model trains on the others.`, () => {
      intro.hide();
      dp.set(view({ tones: (i) => FOLD_TONES[foldOf(i)], w: w0, title: `${N} points in ${k} folds` }));
      fm.show();
    });

    const round = (r) => () => {
      const w = trainW(F[r], BASE.degree, BASE.lam);
      dp.set(view({ tones: (i) => (F[r].includes(i) ? 'amber' : 'blue'), w, held: F[r], title: `round ${r + 1}: train on blue, validate on amber` }));
      fm.set({ values: fmVals(r), hlRow: r });
      sb.set({ opacity: 1, values: u.range(k, (i) => (i <= r ? base.scores[i] : 0)), hl: r });
    };
    s.step('Round 1', `Hide fold 1. Fit the polynomial on the other ${N - F[0].length} points, then measure its squared error on the ${F[0].length} hidden ones (red lines). Mean squared error: ${base.scores[0].toFixed(3)}.`, round(0));

    s.step('Round 2', `Put fold 1 back, hide fold 2, and fit again from scratch. This is a different model, trained on different points. Its error on fold 2 is ${base.scores[1].toFixed(3)}.`, round(1));

    s.step('Every fold takes a turn', `After ${k} rounds every point has been used for validation exactly once and for training ${k - 1} times. The ${k} scores range from ${Math.min(...base.scores).toFixed(3)} to ${Math.max(...base.scores).toFixed(3)}: a single split could have reported any of them.`, () => {
      round(k - 1)();
      fm.set({ hlRow: -1 });
      sb.set({ values: base.scores, hl: -1 });
    });

    s.step('Mean and spread', `The cross-validation score is the mean of the ${k}: ${base.mean.toFixed(3)}, with a standard deviation of ${base.sd.toFixed(3)} across folds. The spread tells you how much to trust the mean.`, () => {
      dp.set(view({ tones: () => 'blue', w: w0, title: `${N} points · degree-${BASE.degree} polynomial` }));
      info.set({ opacity: 1, text: `degree ${BASE.degree}, λ ${BASE.lam}\n${k}-fold CV error ${base.mean.toFixed(3)} ± ${base.sd.toFixed(3)}` });
    });

    s.step('Tune a setting', `Degree is a hyperparameter: chosen before training. Run the whole ${k}-fold procedure once per degree and compare the means. Degree ${bestD} gives the lowest error, ${Math.min(...byDegree).toFixed(3)}.${bestD > 1 ? ' Degree 1 is too stiff to follow the curve.' : ''}`, () => {
      fm.hide(); sb.hide();
      vc.show();
      dp.set(view({ tones: () => 'blue', w: wAll(bestD, BASE.lam), title: `degree ${bestD}, fitted on all ${N} points` }));
      info.set({ text: `degree ${bestD}, λ ${BASE.lam}\n${k}-fold CV error ${Math.min(...byDegree).toFixed(3)}` });
    });

    s.step('Grid search', `Add a second hyperparameter, the penalty λ that shrinks the weights. Grid search cross-validates every combination: ${DEGREES.length} degrees × ${LAMBDAS.length} penalties × ${k} folds = ${DEGREES.length * LAMBDAS.length * k} fits. Best: degree ${gBest.degree}, λ = ${gBest.lam}, error ${gBest.score.toFixed(3)}.`, () => {
      vc.hide();
      hm.show();
      dp.set(view({ tones: () => 'blue', w: wFinal, title: `grid winner: degree ${gBest.degree}, penalty ${gBest.lam}` }));
      info.set({ text: `degree ${gBest.degree}, λ ${gBest.lam}\n${k}-fold CV error ${gBest.score.toFixed(3)}` });
      note.set({ opacity: 1, text: `${DEGREES.length * LAMBDAS.length} settings × ${k} folds = ${DEGREES.length * LAMBDAS.length * k} model fits` });
    });

    s.step('Random search', `Instead of a grid, draw ${budget} settings at random: any degree, any λ between 0.001 and 1. That is ${budget * k} fits. ${budget > LAMBDAS.length ? `The grid tried only ${LAMBDAS.length} values of λ; these trials try ${budget}.` : `Each trial uses a different λ, where the grid reuses the same ${LAMBDAS.length}.`} Best found: degree ${rBest.degree}, λ = ${fmtLam(rBest.lam)}, error ${rBest.score.toFixed(3)}.`, () => {
      hm.hide();
      rs.show();
      note.set({ text: `${budget} settings × ${k} folds = ${budget * k} fits, against ${DEGREES.length * LAMBDAS.length * k} for the grid` });
      dp.set(view({ tones: () => 'blue', w: wAll(rBest.degree, rBest.lam), title: `random-search winner: degree ${rBest.degree}, penalty ${fmtLam(rBest.lam)}` }));
      info.set({ text: `degree ${rBest.degree}, λ ${fmtLam(rBest.lam)}\n${k}-fold CV error ${rBest.score.toFixed(3)}` });
    });

    s.step('Confirm on fresh data', `The winning score, ${gBest.score.toFixed(3)}, is for choosing, not reporting. Refit on all ${N} points and score on ${N_TEST} fresh ones: ${testMse.toFixed(3)}. ${testMse < gBest.score ? `Lower here: the final model learns from all ${N} points, each fold's model from fewer, and ${N_TEST} test points are a noisy sample` : `Higher, as expected of a score picked as the lowest of ${DEGREES.length * LAMBDAS.length}`}. Report the test score.`, () => {
      rs.hide(); note.hide();
      ft.show();
      dp.set(view({ tones: () => 'blue', w: wFinal, test: 1, title: `final model with ${N_TEST} test points (hollow)` }));
      info.set({ text: `degree ${gBest.degree}, λ ${gBest.lam}\ntest error ${testMse.toFixed(3)}` });
    });

    s.step('The whole recipe', 'Cross-validate every candidate inside the training data, keep the best, refit it on everything, and confirm once on a test set the search never touched. Refit any preprocessing inside each fold too.', () => {
      code.set({ opacity: 1, hl: [1, 2, 3] });
    });
  },
};
