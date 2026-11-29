// L1 and L2 regularisation in weight space: error contours against a circle and a diamond.
// Two standardised features with correlation RHO. For standardised features the training
// error of a linear model is  MSE(w) = MSE(ŵ) + (w − ŵ)ᵀ A (w − ŵ),  A = correlation matrix.
const RHO = 0.5;
const A = [[1, RHO], [RHO, 1]];
const W_HAT = [2.0, 0.6];          // unpenalised least-squares weights
const LMAX = 5;
const NP = 49;

const excess = (w) => {
  const d = [w[0] - W_HAT[0], w[1] - W_HAT[1]];
  return A[0][0] * d[0] * d[0] + 2 * A[0][1] * d[0] * d[1] + A[1][1] * d[1] * d[1];
};
// ridge: minimise excess(w) + λ‖w‖²  →  (A + λI) w = A ŵ
const ridge = (lam) => {
  const r = [A[0][0] * W_HAT[0] + A[0][1] * W_HAT[1], A[1][0] * W_HAT[0] + A[1][1] * W_HAT[1]];
  const a = A[0][0] + lam, b = A[0][1], d = A[1][1] + lam, det = a * d - b * b;
  return [(d * r[0] - b * r[1]) / det, (a * r[1] - b * r[0]) / det];
};
// lasso: minimise excess(w) + λ‖w‖₁  by coordinate descent with soft-thresholding
const soft = (v, t) => Math.sign(v) * Math.max(0, Math.abs(v) - t);
const lasso = (lam) => {
  const w = [W_HAT[0], W_HAT[1]];
  for (let it = 0; it < 200; it++) {
    for (const j of [0, 1]) {
      const k = 1 - j;
      w[j] = soft(A[j][j] * W_HAT[j] + A[j][k] * (W_HAT[k] - w[k]), lam / 2) / A[j][j];
    }
  }
  return w;
};

export default {
  id: 'regularization-l1-l2',
  title: 'Regularisation (L1 and L2)',
  tagline: 'Add a price for large weights: L2 shrinks them all, L1 switches some off. A little bias can buy a lot less variance.',

  mechanism: [
    {
      h: 'Why penalise weights',
      p: [
        'A model fitted only to minimise training error will use whatever weights do that, including huge ones that happen to fit the noise in this particular sample. Such a model changes a lot if you retrain it on slightly different data: it has high variance.',
        'Regularisation changes the objective. The model now minimises training error plus a penalty that grows with the size of the weights. The strength λ sets the exchange rate between the two. The fit to the training data gets slightly worse (more bias) and the model gets more stable (less variance).',
      ],
      formula: 'minimise   Loss(w) + λ · Penalty(w)',
    },
    {
      h: 'L2 (ridge): shrink everything',
      p: [
        'The L2 penalty is the sum of squared weights. Its pull on each weight is proportional to the weight itself, 2λw, so large weights are pulled hard and small weights gently. The weights as a whole shrink towards zero, but the pull fades as a weight gets close, so weights end up small rather than exactly zero. With correlated features one weight can rise a little at first, as it takes over part of its partner\'s share.',
        'In weight space, points with equal L2 penalty form a circle around the origin. The solution is where a contour of the error just touches the smallest circle it can reach.',
      ],
      formula: 'L2 penalty = λ · Σ wⱼ²',
    },
    {
      h: 'L1 (lasso): switch features off',
      p: [
        'The L1 penalty is the sum of absolute weights. Its pull is the same size, λ, however small the weight already is. If a feature\'s benefit to the error is worth less than that constant pull, its weight is driven all the way to zero and the feature drops out of the model.',
        'Points with equal L1 penalty form a diamond whose corners lie on the axes. Error contours tend to touch the diamond at a corner, and a corner is a point where one weight is exactly zero. This is why L1 does feature selection.',
      ],
      formula: 'L1 penalty = λ · Σ |wⱼ|',
    },
    {
      h: 'Choosing and combining',
      p: [
        'λ is a hyperparameter. Too small and nothing changes; too large and the model is squashed towards predicting a constant. It is chosen by cross-validation: try a range of values and keep the one with the best held-out error.',
        'Elastic net uses both penalties at once, which keeps the selection behaviour of L1 while handling groups of correlated features more stably. In the formula α is the L1 share; libraries name the two knobs differently and scale the two terms by slightly different constants. The bias term is normally left unpenalised.',
      ],
      formula: 'elastic net = λ · ( α · Σ|wⱼ| + (1 − α) · Σ wⱼ² )',
    },
  ],

  toolsNote: 'The idea is the same everywhere; the name of the knob and its direction are not. Check whether the parameter is λ or its inverse.',
  tools: [
    { name: 'scikit-learn Ridge / Lasso / ElasticNet', kind: 'library', note: 'Linear regression with an L2, L1 or mixed penalty. alpha is the strength λ, and in ElasticNet l1_ratio is the L1 share. Lasso and ElasticNet are solved by coordinate descent, updating one weight at a time with a soft-threshold.' },
    { name: 'scikit-learn LogisticRegression', kind: 'library', note: 'Penalised by default. Its parameter C is the inverse of λ: a smaller C means stronger regularisation.' },
    { name: 'glmnet (R)', kind: 'library', note: 'Fits the whole path of lasso or elastic-net solutions over a grid of λ values by coordinate descent, reusing each solution as the starting point for the next.' },
    { name: 'XGBoost', kind: 'library', note: 'reg_lambda is an L2 penalty and reg_alpha an L1 penalty on the values in the leaves of each tree, so the same idea limits tree ensembles.' },
    { name: 'PyTorch optimisers', kind: 'framework', note: 'weight_decay shrinks every weight a little on each step. In plain SGD this is exactly an L2 penalty; AdamW applies the decay separately from Adam\'s adaptive step, which is not the same thing.' },
    { name: 'statsmodels', kind: 'library', note: 'fit_regularized on a regression model fits an elastic-net penalty, with the L1 share set by L1_wt.' },
  ],

  pipeline: {
    stages: ['Split data', 'Standardise features', 'Pick λ grid', 'Fit with penalty', 'Cross-validate', 'Refit with best λ'],
    active: 3,
    note: 'Regularisation is part of the training objective, and its strength is tuned in the validation loop around training. Standardising comes first, so that the penalty treats every feature alike.',
  },

  pitfalls: [
    'Not standardising. The penalty acts on the raw size of each weight, and that size depends on the feature\'s units. Rescale a feature and an unstandardised fit changes.',
    'Reading C as strength. In scikit-learn\'s LogisticRegression and SVMs, C is the inverse of λ, so a large C means weak regularisation.',
    'Assuming weight decay and an L2 penalty are the same. They coincide for plain SGD but not for adaptive optimisers such as Adam, which is the reason AdamW exists.',
    'Trusting which of two correlated features the lasso keeps. It will often keep one and drop the other almost arbitrarily; that is not evidence the dropped one is irrelevant.',
    'Tuning λ on the test set. Choose it by cross-validation on the training data, then test once.',
  ],

  takeaways: [
    'Regularisation minimises loss plus λ times a measure of weight size, trading a little bias for less variance.',
    'L2 pulls in proportion to the weight, so it shrinks everything smoothly and leaves no exact zeros.',
    'L1 pulls with constant force, so it sets some weights to exactly zero and selects features.',
    'Standardise first, and choose λ by cross-validation.',
  ],

  sources: [
    { title: 'James, Witten, Hastie, Tibshirani, "An Introduction to Statistical Learning", ch. 6: Linear model selection and regularization', url: 'https://www.statlearning.com/' },
    { title: 'Hastie, Tibshirani, Friedman, "The Elements of Statistical Learning", ch. 3.4', url: 'https://hastie.su.domains/ElemStatLearn/' },
    { title: 'scikit-learn user guide: Linear models (Ridge, Lasso, Elastic-Net)', url: 'https://scikit-learn.org/stable/modules/linear_model.html' },
    { title: 'Loshchilov and Hutter, "Decoupled Weight Decay Regularization" (AdamW)', url: 'https://arxiv.org/abs/1711.05101' },
  ],

  build(s) {
    const { u } = s;
    const lam = s.slider('lambda', { label: 'Penalty strength λ', min: 0, max: LMAX, step: 0.25, value: 2 });

    // ---- the real arithmetic
    const wr = ridge(lam), wl = lasso(lam);
    const grid = u.range(NP, (i) => (LMAX * i) / (NP - 1));
    const pathR = grid.map(ridge), pathL = grid.map(lasso);
    // λ at which the lasso first sets w₂ to exactly zero (bisection)
    let lo = 0, hi = LMAX;
    for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (lasso(mid)[1] === 0) hi = mid; else lo = mid; }
    const lamZero = hi;
    const f2 = (v) => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2);
    const vec = (w) => `(${f2(w[0])}, ${f2(w[1])})`;
    const zeros = wl.filter((v) => v === 0).length;

    // ---- geometry helpers (all curves have NP points so they morph)
    const e1 = [Math.SQRT1_2, Math.SQRT1_2], e2 = [Math.SQRT1_2, -Math.SQRT1_2];
    const ellipse = (c) => u.range(NP, (i) => {
      const t = (2 * Math.PI * i) / (NP - 1);
      const a = Math.sqrt(c / (1 + RHO)) * Math.cos(t), b = Math.sqrt(c / (1 - RHO)) * Math.sin(t);
      return [W_HAT[0] + a * e1[0] + b * e2[0], W_HAT[1] + a * e1[1] + b * e2[1]];
    });
    const circle = (r) => u.range(NP, (i) => { const t = (2 * Math.PI * i) / (NP - 1); return [r * Math.cos(t), r * Math.sin(t)]; });
    const diamond = (r) => u.range(NP, (i) => {
      const t = (2 * Math.PI * i) / (NP - 1), k = r / (Math.abs(Math.cos(t)) + Math.abs(Math.sin(t)));
      return [k * Math.cos(t), k * Math.sin(t)];
    });
    const l2 = (w) => Math.hypot(w[0], w[1]), l1 = (w) => Math.abs(w[0]) + Math.abs(w[1]);
    const LEVELS = [0.15, 0.6, 1.35, 2.4];

    const mapSeries = ({ touch = null, shape = null, shapeTone = 'violet', path = null, pathTone = 'violet', path2 = null }) => [
      ...LEVELS.map((c) => ({ points: ellipse(c), tone: 'blue', width: 1.5, opacity: 0.4 })),
      { points: ellipse(touch ?? 0.0001), tone: 'blue', width: 3, opacity: touch == null ? 0 : 1 },
      { points: shape ?? circle(l2(W_HAT)), tone: shapeTone, width: 3, opacity: shape ? 1 : 0 },
      { points: path ?? pathR, tone: pathTone, width: 2.5, dashed: true, opacity: path ? 0.9 : 0 },
      { points: path2 ?? pathL, tone: 'teal', width: 2.5, dashed: true, opacity: path2 ? 0.9 : 0 },
    ];
    const mapMarks = (a, b) => [
      { x: W_HAT[0], y: W_HAT[1], tone: 'blue', r: 7, label: 'least squares ŵ' },
      { x: a ? a.w[0] : W_HAT[0], y: a ? a.w[1] : W_HAT[1], tone: a ? a.tone : 'violet', r: 9, label: a ? a.label : '', opacity: a ? 1 : 0 },
      { x: b ? b.w[0] : W_HAT[0], y: b ? b.w[1] : W_HAT[1], tone: b ? b.tone : 'teal', r: 9, label: b ? b.label : '', opacity: b ? 1 : 0 },
    ];

    const map = s.plot({
      x: 277, y: 280, w: 514, h: 520, xRange: [-0.9, 2.9], yRange: [-1.6, 2.2], xLabel: 'weight w₁', yLabel: 'weight w₂', title: 'weight space · rings = equal training error',
      lines: [{ x1: -0.9, y1: 0, x2: 2.9, y2: 0, tone: 'muted', width: 1.5 }, { x1: 0, y1: -1.6, x2: 0, y2: 2.2, tone: 'muted', width: 1.5 }],
      series: mapSeries({}),
      marks: mapMarks(null, null),
    });
    const bars = s.bars({ x: 767, y: 150, w: 426, h: 200, horizontal: true, labels: ['w₁', 'w₂'], values: W_HAT, max: 2.2, labelW: 44, tone: 'blue', title: 'weights at the solution' });
    const formula = s.text({ x: 767, y: 300, text: 'minimise   MSE(w)', mono: true, size: 18, tone: 'ink' });
    const pathSeries = (r, l) => [
      { points: grid.map((g, i) => [g, pathR[i][0]]), tone: 'violet', width: 3, opacity: r },
      { points: grid.map((g, i) => [g, pathR[i][1]]), tone: 'violet', width: 3, dashed: true, opacity: r },
      { points: grid.map((g, i) => [g, pathL[i][0]]), tone: 'teal', width: 3, opacity: l },
      { points: grid.map((g, i) => [g, pathL[i][1]]), tone: 'teal', width: 3, dashed: true, opacity: l },
    ];
    const pathMarks = (w, tone, on) => [
      { x: lam, y: w[0], tone, r: 7, label: 'w₁', opacity: on ? 1 : 0 },
      { x: lam, y: w[1], tone, r: 7, label: 'w₂', opacity: on ? 1 : 0 },
    ];
    const paths = s.plot({
      x: 767, y: 372, w: 426, h: 336, xRange: [0, LMAX], yRange: [-0.2, 2.2], xLabel: 'penalty strength λ', yLabel: 'weight', title: 'weights as λ grows · solid w₁, dashed w₂', opacity: 0,
      series: pathSeries(0, 0),
      lines: [{ x1: 0, y1: 0, x2: LMAX, y2: 0, tone: 'muted', width: 1.5 }],
      marks: pathMarks(wr, 'violet', false),
    });

    s.step('Training error as a map', `A linear model with two standardised features. Each point on the map is one choice of the two weights; each ring joins weights with equal training error. Least squares picks the centre, ŵ = ${vec(W_HAT)}.`, () => {});

    s.step('Charge for weight size', `Now add a penalty to the objective: λ times the sum of squared weights (L2). Every point on this circle pays the same penalty, because it is the same distance from the origin, where all weights are 0.`, () => {
      map.set({ series: mapSeries({ shape: circle(l2(W_HAT)) }) });
      formula.set({ text: 'minimise   MSE(w) + λ·(w₁² + w₂²)' });
    });

    s.step('The compromise', lam === 0 ? 'With λ = 0 the penalty costs nothing, so the best weights are still the least-squares ones. Raise λ and the solution starts to move towards the origin.' : `With λ = ${lam} the lowest total is at w = ${vec(wr)}. There the error ring and the penalty circle just touch: moving closer to the origin would add more error than the penalty it saves.`, () => {
      map.set({ series: mapSeries({ touch: excess(wr), shape: circle(l2(wr)) }), marks: mapMarks({ w: wr, tone: 'violet', label: `ridge ${vec(wr)}` }, null) });
      bars.set({ values: wr, tone: 'violet' });
    });

    s.step('Turn λ up', `Sweep λ from 0 to ${LMAX} and the ridge solution slides along the dashed path towards the origin, reaching ${vec(pathR[NP - 1])} at λ = ${LMAX}. The weights get small, yet neither reaches exactly 0: the pull 2λw fades as a weight shrinks.`, () => {
      map.set({ series: mapSeries({ touch: excess(wr), shape: circle(l2(wr)), path: pathR }) });
      bars.set({ y: 85, h: 130 });
      formula.set({ y: 180, size: 16 });
      paths.set({ opacity: 1, series: pathSeries(1, 0), marks: pathMarks(wr, 'violet', true) });
    });

    s.step('Swap the penalty', 'Replace squares with absolute values (L1). Points with equal penalty now form a diamond, and its corners sit on the axes, where one of the weights is exactly 0.', () => {
      map.set({ series: mapSeries({ shape: diamond(l1(W_HAT)), shapeTone: 'teal' }), marks: mapMarks(null, null) });
      bars.set({ values: W_HAT, tone: 'blue' });
      formula.set({ text: 'minimise   MSE(w) + λ·(|w₁| + |w₂|)' });
      paths.set({ series: pathSeries(0.25, 0), marks: pathMarks(wl, 'teal', false) });
    });

    s.step(zeros ? 'It lands on a corner' : 'Not at a corner yet', zeros === 2
      ? `With λ = ${lam} the penalty outweighs both features and the lasso sets both weights to exactly 0. The model now predicts a constant.`
      : zeros === 1
        ? `With λ = ${lam} the error ring first meets the diamond at a corner: w = ${vec(wl)}. The second weight is not small, it is exactly 0. The lasso has removed that feature from the model.`
        : lam === 0 ? `With λ = 0 the penalty costs nothing, so the solution stays at ŵ. Raise λ past ${lamZero.toFixed(1)} and it reaches a corner of the diamond.` : `With λ = ${lam} the lasso solution is w = ${vec(wl)}: both weights have dropped by the same amount, ${f2(W_HAT[0] - wl[0])}, but w₂ is not yet 0. Raise λ past ${lamZero.toFixed(1)} and the solution reaches the corner.`, () => {
      map.set({ series: mapSeries({ touch: excess(wl), shape: diamond(l1(wl)), shapeTone: 'teal' }), marks: mapMarks(null, { w: wl, tone: 'teal', label: `lasso ${vec(wl)}` }) });
      bars.set({ values: wl.map(Math.abs), tone: 'teal' });
    });

    s.step('The lasso path', `Sweep λ again. The lasso solution heads for the axis, hits it at λ = ${lamZero.toFixed(1)}, where w₂ becomes exactly 0, then runs along the axis to the origin. In the right-hand plot the dashed line reaches zero and stays there.`, () => {
      map.set({ series: mapSeries({ touch: excess(wl), shape: diamond(l1(wl)), shapeTone: 'teal', path2: pathL }) });
      paths.set({ series: pathSeries(0, 1), marks: pathMarks(wl, 'teal', true) });
    });

    s.step('Why exactly zero', 'The L1 pull on a weight is a constant λ, however small the weight is. Once a feature is worth less than that pull, its weight goes to 0 and stays. The L2 pull, 2λw, fades to nothing near 0, so ridge weights only approach it.', () => {
      paths.set({ series: pathSeries(1, 1), marks: pathMarks(wl, 'teal', true) });
      map.set({ series: mapSeries({ path: pathR, path2: pathL }), marks: mapMarks({ w: wr, tone: 'violet', label: 'ridge' }, { w: wl, tone: 'teal', label: 'lasso' }) });
      formula.set({ text: 'pull on wⱼ:   L2 = 2λ·wⱼ      L1 = λ' });
    });

    s.step('Same λ, two characters', lam === 0 ? `At λ = 0 there is no penalty, so ridge and lasso both return the least-squares weights ${vec(W_HAT)}. Raise λ: ridge shrinks the weights and keeps both, lasso drops one. Standardise features first, and choose λ by cross-validation.` : `At λ = ${lam}: ridge gives ${vec(wr)}, small but dense; lasso gives ${vec(wl)}, ${zeros ? 'sparse' : 'not sparse yet'}. Both pay some training error for stability. Standardise features first, and choose λ by cross-validation.`, () => {
      map.set({ series: mapSeries({ shape: circle(l2(wr)), path: pathR, path2: pathL }), marks: mapMarks({ w: wr, tone: 'violet', label: `ridge ${vec(wr)}` }, { w: wl, tone: 'teal', label: `lasso ${vec(wl)}` }) });
      formula.set({ text: 'minimise   MSE(w) + λ·Penalty(w)' });
      bars.set({ values: wr, tone: 'violet', title: 'ridge weights at the solution' });
    });
  },
};
