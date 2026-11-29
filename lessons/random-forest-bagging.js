// Bagging and random forests on a 1-D regression toy: bootstrap samples, deep trees, averaging, out-of-bag rows.
const N = 12;            // training rows
const MAX_TREES = 50;
const DRAWN = 12;        // individual trees drawn as thin lines
const SHOWN = 6;         // bootstrap samples shown in the table
const GRID = 121;        // x positions used to draw and score a curve
const P_FEAT = 9, M_FEAT = 3;
const NOISE_SD = 0.9;    // standard deviation of the noise added to the true curve
const truth = (x) => 5 + 3 * Math.sin(0.8 * x);

// A regression tree on one feature: greedy splits that minimise the squared error, to a depth limit.
function fitTree(xs, ys, maxDepth) {
  const leaves = [];
  const rec = (idx, depth, lo, hi) => {
    const mean = idx.reduce((a, i) => a + ys[i], 0) / idx.length;
    const sse = (list) => { const m = list.reduce((a, i) => a + ys[i], 0) / list.length; return list.reduce((a, i) => a + (ys[i] - m) ** 2, 0); };
    let best = null;
    if (depth < maxDepth && idx.length > 1) {
      const sorted = [...idx].sort((a, b) => xs[a] - xs[b]);
      for (let j = 0; j < sorted.length - 1; j++) {
        if (xs[sorted[j]] === xs[sorted[j + 1]]) continue;
        const L = sorted.slice(0, j + 1), R = sorted.slice(j + 1);
        const cost = sse(L) + sse(R);
        if (!best || cost < best.cost - 1e-12) best = { cost, t: (xs[sorted[j]] + xs[sorted[j + 1]]) / 2, L, R };
      }
      if (best && best.cost >= sse(idx) - 1e-12) best = null;
    }
    if (!best) { leaves.push({ lo, hi, v: mean }); return; }
    rec(best.L, depth + 1, lo, best.t);
    rec(best.R, depth + 1, best.t, hi);
  };
  rec(xs.map((_, i) => i), 0, -Infinity, Infinity);
  return (x) => leaves.find((l) => x > l.lo && x <= l.hi).v;
}

export default {
  id: 'random-forest-bagging',
  title: 'Bagging and random forests',
  tagline: 'Train many deep trees on resampled data and average them: the individual errors differ, so they partly cancel.',

  mechanism: [
    {
      h: 'One deep tree is unstable',
      p: [
        'A fully grown decision tree fits its training data almost perfectly, noise included. Train it again on a slightly different sample and you get a noticeably different tree. In the language of bias and variance, a deep tree has low bias and high variance.',
        'High variance is a problem that averaging can fix. If you could train many trees on many independent datasets and average their predictions, the noise-chasing wiggles of each tree would tend to cancel while the shared signal would remain.',
      ],
    },
    {
      h: 'Bagging: bootstrap, then aggregate',
      p: [
        'You only have one dataset, so bagging (bootstrap aggregating) fakes many. A bootstrap sample draws n rows from the n training rows with replacement: some rows appear twice or more, others not at all. Each sample trains its own deep tree, independently of the others.',
        'To predict, every tree answers and the answers are combined: the mean for regression, a majority vote (or averaged probabilities) for classification.',
      ],
      formula: 'f_bag(x) = (1/B) · Σ_b  tree_b(x)          each tree_b trained on its own bootstrap sample',
    },
    {
      h: 'Random forest: decorrelate the trees',
      p: [
        'Averaging helps most when the things being averaged make different mistakes. Bagged trees are still similar: if one feature is very strong, nearly every tree splits on it first. The average of B trees with pairwise correlation ρ keeps a share ρ of the single-tree variance no matter how large B gets.',
        'A random forest adds one twist. At every split, the tree may only choose among a small random subset of the features (commonly about √p of p features for classification). Trees are forced to explore different features, their correlation drops, and the average improves.',
      ],
      formula: 'variance of the average ≈ ρ·σ² + (1 − ρ)·σ² / B',
    },
    {
      h: 'Out-of-bag rows: validation for free',
      p: [
        'Each bootstrap sample leaves out roughly a third of the rows: the chance that a given row is never drawn in n draws is (1 − 1/n)ⁿ, which tends to 1/e ≈ 36.8%. Those are the tree\'s out-of-bag (OOB) rows.',
        'Predict every row using only the trees that did not train on it, and you get an honest estimate of error on unseen data without setting aside a validation set.',
      ],
      formula: 'P(row not in a bootstrap sample) = (1 − 1/n)ⁿ → 1/e ≈ 0.368',
    },
  ],

  toolsNote: 'The trees are independent, so every implementation trains them in parallel. The differences are in how splits are randomised and where the work runs.',
  tools: [
    { name: 'scikit-learn RandomForestClassifier / Regressor', kind: 'library', note: 'Bootstraps the rows for each tree and restricts every split to a random subset of features (max_features; the square root of the feature count by default for classification). oob_score=True reports the out-of-bag estimate.' },
    { name: 'scikit-learn BaggingClassifier', kind: 'library', note: 'Plain bagging around any base model, not only trees: it resamples rows (and optionally features) and aggregates the predictions.' },
    { name: 'scikit-learn ExtraTreesClassifier', kind: 'library', note: 'Extremely randomised trees: split thresholds are drawn at random instead of searched for, which decorrelates the trees further and trains faster.' },
    { name: 'ranger (R)', kind: 'library', note: 'A fast C++ random forest for R, built for wide data with many features.' },
    { name: 'Spark MLlib', kind: 'distributed', note: 'Grows the trees of a forest across a cluster, using binned feature values so split statistics can be collected in parallel.' },
    { name: 'RAPIDS cuML', kind: 'GPU library', note: 'Builds the forest on a GPU with histogram-based split finding and a scikit-learn-like interface.' },
  ],

  pipeline: {
    stages: ['Training table', 'Bootstrap B samples', 'Grow B deep trees (random feature subsets)', 'Average or vote', 'Out-of-bag check', 'Predict'],
    active: 2,
    note: 'A random forest is an ensemble training step that needs little tuning and no feature scaling, which makes it a dependable baseline for tabular data.',
  },

  pitfalls: [
    'Expecting more trees to overfit. Adding trees only makes the average more stable; the error levels off. The cost is training and prediction time.',
    'Expecting bagging to fix bias. Averaging reduces variance. If each tree is too shallow to capture the pattern, the average is just as wrong.',
    'Reading impurity-based feature importance as truth. It favours features with many distinct values. Permutation importance on held-out data is safer.',
    'Extrapolating. A forest averages training targets, so it cannot predict a value outside the range it saw.',
  ],

  takeaways: [
    'Bagging trains many deep trees on bootstrap samples, independently, and averages or votes.',
    'Averaging models whose errors differ reduces variance without adding much bias.',
    'A random forest also samples features at every split, to make the trees less alike.',
    'Each tree\'s left-out rows (about 37%) give a built-in validation estimate.',
  ],

  sources: [
    { title: 'Breiman, "Bagging Predictors" (1996)', url: 'https://link.springer.com/article/10.1007/BF00058655' },
    { title: 'Breiman, "Random Forests" (2001)', url: 'https://link.springer.com/article/10.1023/A:1010933404324' },
    { title: 'scikit-learn user guide: Ensembles (random forests, bagging)', url: 'https://scikit-learn.org/stable/modules/ensemble.html' },
    { title: 'fast.ai Practical Deep Learning, Lesson 6: Random forests', url: 'https://course.fast.ai/' },
  ],

  build(s) {
    const { u } = s;
    const B = s.slider('trees', { label: 'Number of trees (B)', min: 1, max: MAX_TREES, step: 1, value: 25 });
    const depth = s.slider('depth', { label: 'Maximum tree depth', min: 1, max: 6, step: 1, value: 6 });

    // ---- data: noisy samples of a known curve (synthetic, so the truth is available for scoring)
    const rnd = u.rng(11);
    const xs = u.range(N, (i) => u.round(0.6 + i * 0.8 + (rnd() - 0.5) * 0.4, 2));
    const ys = xs.map((x) => u.round(u.clamp(truth(x) + u.gauss(rnd) * NOISE_SD, 0.3, 9.7), 2));
    const gx = u.range(GRID, (i) => (10 * i) / (GRID - 1));
    const gt = gx.map(truth);
    const mse = (pred) => u.mean(pred.map((p, i) => (p - gt[i]) ** 2));

    // ---- the real algorithm
    const single = fitTree(xs, ys, depth);
    const singleCurve = gx.map(single);
    const singleTrain = u.mean(xs.map((x, i) => (single(x) - ys[i]) ** 2));
    const rb = u.rng(7);
    const forest = u.range(MAX_TREES, () => {
      const draw = u.range(N, () => Math.floor(rb() * N));
      const count = u.range(N, (i) => draw.filter((d) => d === i).length);
      const f = fitTree(draw.map((i) => xs[i]), draw.map((i) => ys[i]), depth);
      return { count, f, curve: gx.map(f) };
    });
    const avgCurve = (b) => gx.map((_, i) => u.mean(forest.slice(0, b).map((t) => t.curve[i])));
    const forestMse = u.range(MAX_TREES, (b) => mse(avgCurve(b + 1)));
    const treeMse = forest.map((t) => mse(t.curve));
    const meanTreeMse = u.mean(treeMse.slice(0, B));
    const ens = avgCurve(B);
    const ensMse = forestMse[B - 1];
    // out-of-bag: score each row with the trees that never saw it
    const oob = xs.map((x, i) => forest.slice(0, B).filter((t) => t.count[i] === 0).map((t) => t.f(x)));
    const oobRows = oob.map((p, i) => (p.length ? (u.mean(p) - ys[i]) ** 2 : null)).filter((v) => v != null);
    const oobMse = oobRows.length ? u.mean(oobRows) : 0;
    const inBagMse = u.mean(xs.map((x, i) => (u.mean(forest.slice(0, B).map((t) => t.f(x))) - ys[i]) ** 2));
    // what a fresh noisy row would cost on average: error against the curve plus the noise variance
    const oobWord = oobMse > ensMse + NOISE_SD ** 2 ? 'a leak-free, here pessimistic, error estimate' : 'a leak-free error estimate';
    // does the error curve settle? compare its range from ten trees on with the drop from one tree
    const tail = forestMse.slice(9);
    const tailLo = Math.min(...tail), tailHi = Math.max(...tail);
    const settles = forestMse[0] > tailHi && tailHi - tailLo < 0.25 * (forestMse[0] - tailLo);
    const left1 = forest[0].count.filter((c) => c === 0).length;
    const oobShare = u.mean(forest.slice(0, B).map((t) => t.count.filter((c) => c === 0).length / N));
    const expectOob = (1 - 1 / N) ** N;
    const rf = u.rng(3);
    const featPick = u.range(3, () => {
      const pool = u.range(P_FEAT), row = u.range(P_FEAT, () => 0);
      for (let k = 0; k < M_FEAT; k++) row[pool.splice(Math.floor(rf() * pool.length), 1)[0]] = 1;
      return row;
    });
    const f2 = (v) => v.toFixed(2);
    const shownB = Math.min(B, DRAWN);

    // ---- layout
    const pts = (count) => xs.map((x, i) => (count
      ? { x, y: ys[i], tone: 'blue', r: count[i] ? 4 + 2.5 * count[i] : 5, hollow: count[i] === 0 }
      : { x, y: ys[i], tone: 'blue', r: 6.5, hollow: false }));
    const lines = ({ one = 0, trees = 0, avg = 0, focus = -1 } = {}) => [
      { points: gx.map((x, i) => [x, gt[i]]), tone: 'muted', width: 2.5, dashed: true },
      { points: gx.map((x, i) => [x, singleCurve[i]]), tone: 'violet', width: 3, opacity: one },
      ...u.range(DRAWN, (b) => ({ points: gx.map((x, i) => [x, forest[b].curve[i]]), tone: 'violet', width: b === focus ? 3 : 1.6, opacity: b < Math.min(trees, B) ? (b === focus ? 1 : 0.45) : 0 })),
      { points: gx.map((x, i) => [x, ens[i]]), tone: 'green', width: 4.5, opacity: avg },
    ];
    const main = s.plot({
      x: 500, y: 280, w: 960, h: 520, xRange: [0, 10], yRange: [0, 10], xLabel: 'feature x', yLabel: 'target y', title: '12 noisy training rows · dashed = the true curve',
      series: lines(), points: pts(null),
    });
    const tableVals = (rows) => u.range(SHOWN, (r) => (r < rows ? forest[r].count : u.range(N, () => 0)));
    const table = s.matrix({
      x: 771, y: 172, cell: 30, gap: 4, values: tableVals(1), range: [0, 3], showValues: true, digits: 0, tone: 'blue', opacity: 0,
      rowLabels: u.range(SHOWN, (r) => `T${r + 1}`), colLabels: u.range(N, (i) => String(i + 1)), title: 'times each training row was drawn', hlRow: 0,
    });
    const feats = s.matrix({
      x: 795, y: 172, cell: 34, gap: 4, values: featPick, range: [0, 1], tone: 'amber', opacity: 0,
      rowLabels: ['split 1', 'split 2', 'split 3'], colLabels: u.range(P_FEAT, (i) => `f${i + 1}`), title: `offered at each split: ${M_FEAT} of ${P_FEAT} features`,
    });
    const errBars = s.bars({
      x: 760, y: 415, w: 440, h: 220, horizontal: true, labelW: 172, labels: ['tree on all rows', 'bootstrap tree (avg)', `forest of ${B}`], values: [0, 0, 0],
      max: Math.max(meanTreeMse, mse(singleCurve), 0.1) * 1.1, tone: 'violet', hlTone: 'green', title: 'squared error against the true curve', opacity: 0,
    });
    const errPlot = s.plot({
      x: 760, y: 415, w: 440, h: 250, xRange: [1, MAX_TREES], yRange: [0, Math.max(...forestMse) * 1.15], xLabel: 'number of trees averaged', yLabel: 'error', title: 'error against the true curve', opacity: 0,
      series: [{ points: forestMse.map((v, b) => [b + 1, v]), tone: 'green', width: 3 }],
      marks: [{ x: B, y: ensMse, tone: 'amber', r: 8, label: `B = ${B}` }],
    });
    const zeros = (rows) => u.range(Math.min(rows, SHOWN), (r) => forest[r].count.map((c, i) => (c === 0 ? [r, i] : null)).filter(Boolean)).flat();

    s.step('Noisy data, hidden curve', 'Twelve training rows scattered around a smooth curve. The data is synthetic, so we know the true curve and can measure how far any model is from it. A real model sees only the dots.', () => {});

    s.step(depth >= 4 ? 'One deep tree' : `One tree of depth ${depth}`, `A single regression tree${depth >= 4 ? ', grown deep,' : ` of depth ${depth}`} predicts in flat steps. ${singleTrain < 0.005 ? 'It passes through every dot: training error 0. It has memorised the noise along with the signal.' : `Its training error is ${f2(singleTrain)}: at this depth it cannot follow every dot.`} Against the true curve its error is ${f2(mse(singleCurve))}.`, () => {
      main.set({ series: lines({ one: 1 }) });
    });

    s.step('A bootstrap sample', `Draw 12 rows from the 12, with replacement. Some are drawn twice or more (bigger dots), and ${left1} ${left1 === 1 ? 'is' : 'are'} not drawn at all (hollow). Row T1 of the table counts the draws.`, () => {
      main.set({ x: 270, w: 500, series: lines(), points: pts(forest[0].count), title: '12 training rows · dashed = true curve' });
      table.show();
    });

    s.step('A tree for that sample', 'Train a tree on the resampled rows only. It follows the rows it saw, weighted by how often they were drawn, and knows nothing about the rows that were left out.', () => {
      main.set({ series: lines({ trees: 1, focus: 0 }) });
    });

    s.step('Resample, retrain, repeat', `Do it again with fresh draws. Every sample is different, so every tree is different${B >= 3 ? ': here are 3 of them' : ''}. Each tree is trained on its own, so all of them can be built in parallel.`, () => {
      main.set({ series: lines({ trees: 3 }), points: pts(null) });
      table.set({ values: tableVals(Math.min(SHOWN, B)), hlRow: -1 });
    });

    s.step(B === 1 ? 'One tree, one opinion' : `${B} trees, ${B} opinions`, `${B === 1 ? 'A single bootstrap tree gives one jagged prediction.' : `With ${B} trees${B > DRAWN ? ` (${DRAWN} drawn here)` : ''} the predictions fan out, each jagged and wrong in its own way.`} Against the true curve a bootstrap tree's squared error averages ${f2(meanTreeMse)}; the tree that saw every row scores ${f2(mse(singleCurve))}.`, () => {
      main.set({ series: lines({ trees: DRAWN }) });
      errBars.set({ opacity: 1, values: [mse(singleCurve), meanTreeMse, 0], hl: -1 });
    });

    s.step('Average them', B === 1
      ? `With B = 1 there is nothing to average yet: the forest is one bootstrap tree, error ${f2(ensMse)}. Raise the number of trees and watch the averaged curve smooth out.`
      : `Take the mean of all ${B} predictions at every x. The individual wiggles point in different directions and largely cancel. The averaged curve has error ${f2(ensMse)}, against ${f2(meanTreeMse)} for a typical bootstrap tree.`, () => {
      main.set({ series: lines({ trees: DRAWN, avg: 1 }) });
      errBars.set({ values: [mse(singleCurve), meanTreeMse, ensMse], hl: 2 });
    });

    s.step('More trees: a plateau',`Error of the average as trees are added, from 1 to ${MAX_TREES}. ${settles ? 'It falls quickly, then levels off. Extra trees do not overfit; they only stop helping.' : `It is ${f2(forestMse[0])} with one tree and stays between ${f2(tailLo)} and ${f2(tailHi)} from ten trees on: a noisy plateau, not a steady fall. Extra trees do not overfit.`} The slider sets B.`, () => {
      errBars.hide();
      errPlot.show();
    });

    s.step('Random forest: random features', `This toy has one feature. On a real table a random forest adds a second source of variety: each split may only choose among a random few of the features, here ${M_FEAT} of ${P_FEAT}. Trees become less alike, so averaging removes more.`, () => {
      table.hide();
      feats.show();
    });

    s.step('Out-of-bag rows', `Each tree left out about a third of the rows (${(oobShare * 100).toFixed(0)}% here; ${(expectOob * 100).toFixed(0)}% expected for n = 12, tending to 36.8%). Scoring each row only with trees that never saw it gives ${oobWord} of ${f2(oobMse)}, against ${f2(inBagMse)} if every tree scores every row.`, () => {
      feats.hide();
      table.set({ opacity: 1, hl: zeros(B) });
    });

    s.step('Many trees, one answer', `Bagging: bootstrap samples, independent deep trees, average. A random forest also samples features at each split. Depth ${depth}, ${B} tree${B > 1 ? 's' : ''}: error ${f2(ensMse)} against ${f2(meanTreeMse)} for one tree. Averaging cuts variance, not bias.`, () => {
      table.set({ hl: [] });
      main.set({ series: lines({ trees: DRAWN, avg: 1, one: 0 }), points: pts(null) });
      errPlot.pulse();
    });
  },
};
