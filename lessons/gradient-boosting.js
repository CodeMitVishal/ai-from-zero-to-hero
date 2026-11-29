// Gradient boosting for squared loss on a 1-D toy: constant start, residuals, a stump per round, shrinkage.
const N = 14;            // training rows
const NV = 10;           // validation rows
const MAX_M = 60;
const GRID = 121;
const truth = (x) => 5 + 3 * Math.sin(0.8 * x);

export default {
  id: 'gradient-boosting',
  title: 'Gradient boosting',
  tagline: 'Build a model one small tree at a time, each tree trained on the mistakes the ensemble still makes.',

  mechanism: [
    {
      h: 'An additive model, built in sequence',
      p: [
        'Gradient boosting does not train one big model. It builds a sum of many small ones, usually shallow decision trees. It starts with the simplest possible prediction, a constant, and then adds trees one at a time. Each new tree is trained to correct what the current sum still gets wrong.',
        'Because every tree depends on all the trees before it, the trees are trained in order, not in parallel. That is the opposite of a random forest, whose trees are independent.',
      ],
      formula: 'F_M(x) = F₀ + ν·h₁(x) + ν·h₂(x) + … + ν·h_M(x)',
    },
    {
      h: 'Why "gradient"',
      p: [
        'For squared error, "what the model still gets wrong" is the residual, y − F(x). The residual is also the negative gradient of the loss with respect to the prediction: the direction in which each prediction should move to reduce the loss fastest.',
        'So fitting a tree to the residuals and adding it is a step of gradient descent, taken in the space of predictions instead of the space of weights. For any other differentiable loss (log loss for classification, absolute error, ranking losses) the recipe is the same with that loss\'s negative gradient, the pseudo-residuals, in place of plain residuals.',
      ],
      formula: 'rᵢ = − ∂L(yᵢ, F(xᵢ)) / ∂F(xᵢ)          squared loss ½(y − F)²  →  rᵢ = yᵢ − F(xᵢ)',
    },
    {
      h: 'Shrinkage: small steps',
      p: [
        'Each tree\'s contribution is multiplied by a learning rate ν between 0 and 1 before it is added. A small ν means each tree fixes only part of the remaining error, so more trees are needed, but the final model usually generalises better.',
        'The learning rate and the number of trees trade off against each other and are tuned together.',
      ],
      formula: 'F_m(x) = F_{m−1}(x) + ν · h_m(x)',
    },
    {
      h: 'Boosting can overfit',
      p: [
        'Every round reduces the training error, so with enough rounds the ensemble fits the training noise. Boosting mainly reduces bias; bagging mainly reduces variance. Unlike a random forest, adding more trees can make a boosted model worse on new data.',
        'The defences are a small learning rate, shallow trees, training each tree on a random subset of rows or columns, penalties on the leaf values, and early stopping: watch the error on validation data and stop when it stops improving.',
      ],
    },
  ],

  toolsNote: 'The libraries below all run this loop. They compete on how fast they find splits and on the extra regularisation they add.',
  tools: [
    { name: 'XGBoost', kind: 'library', note: 'Uses both the gradient and the second derivative of the loss to choose splits and leaf values, and adds explicit penalties on the number of leaves and the size of leaf values.' },
    { name: 'LightGBM', kind: 'library', note: 'Buckets feature values into histograms so split search is fast, and grows trees leaf-wise: it always splits the leaf that reduces the loss most, instead of level by level.' },
    { name: 'CatBoost', kind: 'library', note: 'Handles categorical features natively and uses ordered boosting, which computes each row\'s residual from a model that has not seen that row, to reduce a subtle form of target leakage.' },
    { name: 'scikit-learn HistGradientBoosting', kind: 'library', note: 'HistGradientBoostingClassifier and Regressor are histogram-based implementations with built-in handling of missing values and optional early stopping.' },
    { name: 'H2O GBM', kind: 'distributed', note: 'Runs the boosting loop across a cluster, building each tree from distributed histograms of the data.' },
  ],

  pipeline: {
    stages: ['Training table', 'Initial constant F₀', 'Compute residuals (negative gradient)', 'Fit a small tree', 'Add ν × tree', 'Check validation, repeat or stop'],
    active: 3,
    note: 'Gradient-boosted trees are the standard strong baseline for tabular data. The loop in the middle repeats hundreds or thousands of times, with early stopping on a validation set deciding when to end.',
  },

  pitfalls: [
    'Treating the number of trees like a random forest\'s. In a forest more trees never hurt; in boosting too many trees overfit. Use early stopping.',
    'Tuning the learning rate alone. A smaller ν needs more trees to reach the same fit, so the two are tuned together.',
    'Deep base trees. Boosting is built from weak learners: trees only a few levels deep are typical, and very deep ones overfit quickly.',
    'Confusing it with bagging. Bagging trains independent trees in parallel and averages them to cut variance. Boosting trains dependent trees in sequence and adds them to cut bias.',
  ],

  takeaways: [
    'Boosting builds an additive model: start with a constant, then repeatedly add a small tree fitted to the current errors.',
    'For squared loss those errors are the residuals, which equal the negative gradient of the loss; other losses use their own gradient.',
    'The learning rate shrinks every tree\'s contribution; smaller steps need more trees and usually generalise better.',
    'Training error keeps falling as trees are added, so the number of trees is set by validation error, with early stopping.',
  ],

  sources: [
    { title: 'Friedman, "Greedy Function Approximation: A Gradient Boosting Machine" (2001)', url: 'https://doi.org/10.1214/aos/1013203451' },
    { title: 'Chen and Guestrin, "XGBoost: A Scalable Tree Boosting System" (2016)', url: 'https://arxiv.org/abs/1603.02754' },
    { title: 'XGBoost documentation: Introduction to boosted trees', url: 'https://xgboost.readthedocs.io/en/stable/tutorials/model.html' },
    { title: 'scikit-learn user guide: Gradient-boosted trees', url: 'https://scikit-learn.org/stable/modules/ensemble.html#gradient-boosted-trees' },
  ],

  build(s) {
    const { u } = s;
    const nu = s.slider('nu', { label: 'Learning rate ν', min: 0.1, max: 1, step: 0.1, value: 0.3 });
    const M = s.slider('trees', { label: 'Number of trees (M)', min: 5, max: MAX_M, step: 1, value: 20 });

    // ---- synthetic data: training rows and a separate validation set from the same curve
    const rt = u.rng(21);
    const xs = u.range(N, (i) => u.round(0.5 + i * 0.68 + (rt() - 0.5) * 0.3, 2));
    const ys = xs.map((x) => u.round(truth(x) + u.gauss(rt) * 0.8, 2));
    const rv = u.rng(121);
    const xv = u.range(NV, (i) => u.round(0.8 + i * 0.92 + (rv() - 0.5) * 0.3, 2));
    const yv = xv.map((x) => u.round(truth(x) + u.gauss(rv) * 0.8, 2));
    const gx = u.range(GRID, (i) => (10 * i) / (GRID - 1));

    // ---- the real algorithm: each round fits a one-split tree (a stump) to the residuals
    const order = u.range(N).sort((a, b) => xs[a] - xs[b]);
    const stump = (res) => {
      let best = null;
      for (let j = 0; j < N - 1; j++) {
        const L = order.slice(0, j + 1), R = order.slice(j + 1);
        const mL = u.mean(L.map((i) => res[i])), mR = u.mean(R.map((i) => res[i]));
        const cost = u.sum(L.map((i) => (res[i] - mL) ** 2)) + u.sum(R.map((i) => (res[i] - mR) ** 2));
        if (!best || cost < best.cost - 1e-12) best = { cost, t: (xs[order[j]] + xs[order[j + 1]]) / 2, mL, mR };
      }
      return best;
    };
    const f0 = u.mean(ys);
    const rounds = [];           // rounds[m] = state after m trees
    let F = xs.map(() => f0), Fv = xv.map(() => f0), Fg = gx.map(() => f0);
    for (let m = 0; m <= MAX_M; m++) {
      const res = ys.map((y, i) => y - F[i]);
      const h = stump(res);
      rounds.push({ F, Fg, res, h, train: u.mean(res.map((r) => r * r)), val: u.mean(yv.map((y, i) => (y - Fv[i]) ** 2)) });
      const add = (x) => nu * (x <= h.t ? h.mL : h.mR);
      F = F.map((f, i) => f + add(xs[i])); Fv = Fv.map((f, i) => f + add(xv[i])); Fg = Fg.map((f, i) => f + add(gx[i]));
    }
    const vals = rounds.map((r) => r.val);
    const bestM = vals.indexOf(Math.min(...vals));
    const f2 = (v) => v.toFixed(2);
    const sg = (v) => `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(2)}`;
    const h1 = rounds[0].h;
    const RES = Math.ceil(Math.max(...rounds[0].res.map(Math.abs)));
    const errTop = Math.max(rounds[0].train, ...vals.slice(0, 3)) * 1.08;

    // ---- layout: fit on top, residuals underneath, algorithm and error curves on the right
    const curveOf = (m) => gx.map((x, i) => [x, rounds[m].Fg[i]]);
    const gaps = (m, on) => xs.map((x, i) => ({ x1: x, y1: ys[i], x2: x, y2: on ? rounds[m].F[i] : ys[i], tone: 'rose', width: 2, opacity: on ? 0.9 : 0 }));
    const dots = (val) => [
      ...xs.map((x, i) => ({ x, y: ys[i], tone: 'blue', r: 6 })),
      ...xv.map((x, i) => ({ x, y: yv[i], tone: 'teal', r: 5.5, hollow: true, opacity: val ? 1 : 0 })),
    ];
    const fit = s.plot({
      x: 290, y: 280, w: 540, h: 520, xRange: [0, 10], yRange: [0, 10], xLabel: 'feature x', yLabel: 'target y', title: 'training data and the ensemble so far',
      series: [{ points: curveOf(0), tone: 'violet', width: 3.5, opacity: 0 }, { points: curveOf(bestM), tone: 'green', width: 3.5, opacity: 0 }],
      lines: gaps(0, false), points: dots(false),
    });
    const stepLine = (h, k = 1) => gx.map((x) => [x, k * (x <= h.t ? h.mL : h.mR)]);
    const resPlot = s.plot({
      x: 290, y: 435, w: 540, h: 210, xRange: [0, 10], yRange: [-RES, RES], xLabel: 'feature x', yLabel: 'residual', title: 'what is still wrong: residual = y − F(x)', opacity: 0,
      lines: [{ x1: 0, y1: 0, x2: 10, y2: 0, tone: 'muted', width: 1.5 }],
      series: [{ points: stepLine(h1), tone: 'amber', width: 3.5, opacity: 0 }],
      points: xs.map((x, i) => ({ x, y: rounds[0].res[i], tone: 'rose', r: 5.5 })),
    });
    const code = s.code({
      x: 780, y: 100, w: 400, title: 'gradient boosting, squared loss',
      lines: ['F = mean(y)', 'for m = 1 … M:', '  r = y − F            # residuals', '  h = small tree fitted to r', '  F = F + ν · h'],
    });
    const rM = s.number({ x: 588, y: 207, anchor: 'start', value: 0, prefix: 'trees so far = ', digits: 0, size: 17, tone: 'ink', opacity: 0 });
    const rE = s.number({ x: 588, y: 235, anchor: 'start', value: rounds[0].train, prefix: 'training MSE = ', digits: 3, size: 17, tone: 'rose', opacity: 0 });
    const errSeries = (upto, valOn) => [
      { points: u.range(MAX_M + 1, (m) => [Math.min(m, upto), rounds[Math.min(m, upto)].train]), tone: 'rose', width: 3 },
      { points: u.range(MAX_M + 1, (m) => [Math.min(m, upto), rounds[Math.min(m, upto)].val]), tone: 'teal', width: 3, opacity: valOn ? 1 : 0 },
    ];
    const err = s.plot({
      x: 780, y: 400, w: 400, h: 280, xRange: [0, MAX_M], yRange: [0, errTop], xLabel: 'number of trees', yLabel: 'mean squared error', title: 'error as trees are added', opacity: 0,
      series: errSeries(0, false),
      marks: [{ x: 0, y: rounds[0].train, tone: 'rose', r: 7, label: '' }, { x: bestM, y: rounds[bestM].val, tone: 'green', r: 8, label: '', opacity: 0 }],
    });

    const setRound = (m, { stumpOn = false, shownRes = m, gapsOn = true } = {}) => {
      fit.set({ series: [{ points: curveOf(m), tone: 'violet', width: 3.5, opacity: 1 }, { points: curveOf(bestM), tone: 'green', width: 3.5, opacity: 0 }], lines: gaps(m, gapsOn) });
      resPlot.set({
        points: xs.map((x, i) => ({ x, y: rounds[shownRes].res[i], tone: 'rose', r: 5.5 })),
        series: [{ points: stepLine(rounds[shownRes].h), tone: 'amber', width: 3.5, opacity: stumpOn ? 1 : 0 }],
      });
      rM.set({ value: m }); rE.set({ value: rounds[m].train });
      err.set({ series: errSeries(m, false), marks: [{ x: m, y: Math.min(rounds[m].train, errTop), tone: 'rose', r: 7, label: `m = ${m}` }, { x: bestM, y: rounds[bestM].val, tone: 'green', r: 8, label: '', opacity: 0 }] });
    };

    s.step('The task', 'Fourteen noisy training rows, one feature. Instead of fitting one large model, boosting will build the prediction as a sum of many tiny trees, added one at a time.', () => {});

    s.step('Start with a constant', `The first model is the best single number: the mean of the targets, F₀ = ${f2(f0)}. It is wrong almost everywhere, with a training mean squared error of ${f2(rounds[0].train)}.`, () => {
      setRound(0, { gapsOn: false });
      code.set({ hl: [0] });
      s.show(rM, rE, err);
    });

    s.step('Look at the mistakes', `Subtract the prediction from each target: r = y − F. For the first row, ${f2(ys[0])} − ${f2(f0)} = ${sg(rounds[0].res[0])}. For squared loss these residuals are exactly the negative gradient: the direction each prediction should move.`, () => {
      fit.set({ y: 170, h: 300 });
      setRound(0);
      resPlot.show();
      code.set({ hl: [2] });
    });

    s.step('Fit a tree to the mistakes', `Train a tiny tree, one split, to predict the residuals instead of the targets. It chooses x ≤ ${f2(h1.t)}: predict ${sg(h1.mL)} on the left and ${sg(h1.mR)} on the right, the mean residual on each side.`, () => {
      setRound(0, { stumpOn: true });
      code.set({ hl: [3] });
    });

    s.step('Add a fraction of it', `Add the tree to the model, scaled by the learning rate ν = ${nu}: the left side moves by ${sg(nu * h1.mL)}, the right by ${sg(nu * h1.mR)}. Training MSE falls from ${f2(rounds[0].train)} to ${f2(rounds[1].train)}.`, () => {
      setRound(1, { stumpOn: true, shownRes: 0 });
      code.set({ hl: [4] });
    });

    s.step('New residuals, new tree', `Recompute the residuals against the updated model and fit a second tree to them. This one splits at x ≤ ${f2(rounds[1].h.t)}, the cut that now removes the most error. Adding it brings the MSE to ${f2(rounds[2].train)}.`, () => {
      setRound(2, { stumpOn: true, shownRes: 1 });
      code.set({ hl: [2, 3, 4] });
    });

    s.step('And again', `Third round: residuals, a tree at x ≤ ${f2(rounds[2].h.t)}, add ν times it. MSE ${f2(rounds[3].train)}. Every tree is trained on what all the earlier trees left behind, so the trees must be built in order.`, () => {
      setRound(3, { stumpOn: true, shownRes: 2 });
    });

    s.step(`After ${M} trees`, `Run the loop ${M} times: training MSE ${f2(rounds[M].train)}, down from ${f2(rounds[0].train)}. ${rounds[M].train < 0.25 * rounds[0].train ? `The sum of ${M} one-split trees now traces the shape of the data and the residuals have shrunk towards zero.` : `The sum of ${M} one-split trees has only begun to bend towards the data. With small steps, more trees are needed.`}`, () => {
      setRound(M);
      code.set({ hl: [1] });
    });

    s.step('Check on unseen data', `Training error only ever falls. Ten held-out rows (hollow) tell the real story: validation error is lowest at ${bestM} trees (${f2(rounds[bestM].val)})${bestM >= MAX_M - 5 ? `, so it is still improving near ${MAX_M}: a small learning rate needs more trees` :`, and by ${MAX_M} trees it is ${f2(rounds[MAX_M].val)}: the extra trees fit noise`}.`, () => {
      fit.set({ points: dots(true) });
      err.set({ series: errSeries(MAX_M, true), marks: [{ x: M, y: Math.min(rounds[M].train, errTop), tone: 'rose', r: 7, label: Math.abs(M - bestM) < 12 ? '' : `M = ${M}` }, { x: bestM, y: rounds[bestM].val, tone: 'green', r: 8, label: `best: ${bestM}`, opacity: 1 }] });
    });

    s.step('Stop early', `Early stopping keeps the model from the round with the best validation error: ${bestM} trees at ν = ${nu}. ${M > bestM ? `Your ${M} trees go ${M - bestM} rounds past it.` : M < bestM ? `Your ${M} trees stop ${bestM - M} rounds short of it.` : `Your ${M} trees are exactly that.`} Change ν and the best number of trees moves with it.`, () => {
      fit.set({ series: [{ points: curveOf(M), tone: 'violet', width: 3.5, opacity: 0.25 }, { points: curveOf(bestM), tone: 'green', width: 3.5, opacity: 1 }], lines: gaps(bestM, false) });
      code.set({ hl: [] });
    });

    s.step('Sequential error-fixing', `Boosting: a constant, then small trees added in sequence, each fitted to the current residuals and shrunk by ν. It reduces bias and can overfit. Bagging is the mirror image: independent deep trees, averaged, to reduce variance.`, () => {
      fit.set({ series: [{ points: curveOf(M), tone: 'violet', width: 3.5, opacity: 1 }, { points: curveOf(bestM), tone: 'green', width: 3.5, opacity: 1 }], lines: gaps(M, true) });
      code.set({ hl: [2, 3, 4] });
    });
  },
};
