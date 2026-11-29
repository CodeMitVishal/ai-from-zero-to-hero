// Logistic regression on one feature: score, sigmoid, cross-entropy, gradient steps, threshold.
const XS = [0.5, 1.5, 2, 3, 4, 5.5, 2.5, 4.5, 5, 6.5, 7.5, 9];   // hours studied
const YS = [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1];                 // 0 = fail, 1 = pass
const N = XS.length;
const ETA = 0.1;
const SNAPS = [0, 1, 10, 100, 1000, 10000];

export default {
  id: 'logistic-regression',
  title: 'Logistic regression',
  tagline: 'A linear score squeezed through a sigmoid into a probability. Despite the name, it is a classifier.',

  mechanism: [
    {
      h: 'From a score to a probability',
      p: [
        'Logistic regression answers yes-or-no questions with a probability. It starts exactly like linear regression: multiply each feature by a weight, add them up, add a bias. That gives a score z that can be any number.',
        'The sigmoid function then squeezes z into the range 0 to 1. A score of 0 becomes 0.5, large positive scores approach 1, large negative scores approach 0. The output is read as P(y = 1 | x).',
      ],
      formula: 'z = wᵀx + b          p = σ(z) = 1 / (1 + e⁻ᶻ)',
    },
    {
      h: 'The loss: cross-entropy',
      p: [
        'Squared error is a poor fit for probabilities. The loss used instead is binary cross-entropy, also called log loss: the negative log of the probability the model gave to the true answer. Being right and confident costs almost nothing; being confident and wrong costs a great deal.',
        'Minimising the average cross-entropy is the same as maximum likelihood: choosing the weights under which the observed labels were most probable.',
      ],
      formula: 'loss = −[ y · ln p + (1 − y) · ln(1 − p) ]',
    },
    {
      h: 'Training by gradient descent',
      p: [
        'Unlike linear regression there is no formula that gives the best weights directly. But the gradient is remarkably simple: for each example it is the error (p − y) times the input. So the weights are found iteratively, by gradient descent or a faster relative such as L-BFGS or Newton\'s method.',
        'The loss is convex, so as long as the classes overlap there is one minimum and any sensible optimiser finds it.',
      ],
      formula: '∂loss/∂w = (p − y) · x          ∂loss/∂b = (p − y)',
    },
    {
      h: 'A linear boundary, linear log-odds',
      p: [
        'To classify, compare p with a threshold. With a threshold of 0.5 the boundary is where z = 0, which is a straight line (a hyperplane) in feature space. That is why this is called a linear classifier.',
        'The model is linear in the log-odds: ln(p / (1 − p)) = wᵀx + b. Raising a feature by one unit adds w to the log-odds, which multiplies the odds by eʷ. For more than two classes, compute one score per class and replace the sigmoid with a softmax.',
      ],
      formula: 'ln( p / (1 − p) ) = wᵀx + b',
    },
  ],

  toolsNote: 'All of these fit the same model. What differs is the optimiser, whether a penalty is added by default, and what is reported.',
  tools: [
    { name: 'scikit-learn LogisticRegression', kind: 'library', note: 'Minimises cross-entropy with the L-BFGS optimiser by default and adds an L2 penalty unless told otherwise. C is the inverse of the penalty strength, so a smaller C means more regularisation.' },
    { name: 'statsmodels Logit', kind: 'library', note: 'Fits by maximum likelihood without a penalty and reports a standard error and p-value per coefficient. Exponentiate a coefficient to get an odds ratio.' },
    { name: 'PyTorch', kind: 'framework', note: 'nn.Linear produces the score z; BCEWithLogitsLoss applies the sigmoid and the cross-entropy in one numerically stable step. This is also the last layer of most neural classifiers.' },
    { name: 'Spark MLlib', kind: 'distributed', note: 'LogisticRegression computes the gradient across a cluster and supports L1, L2 and elastic-net penalties, for data that does not fit on one machine.' },
    { name: 'Vowpal Wabbit', kind: 'online learner', note: 'Trains with stochastic gradient descent one example at a time and hashes feature names into a fixed-size weight vector, so memory stays constant on huge sparse data.' },
  ],

  pipeline: {
    stages: ['Collect labelled data', 'Split', 'Scale features', 'Fit weights', 'Choose threshold', 'Evaluate', 'Serve probabilities'],
    active: 3,
    note: 'Logistic regression is the training step for a binary target, and the standard baseline for classification. The threshold is chosen afterwards, from the costs of the two kinds of mistake.',
  },

  pitfalls: [
    'The name says regression, but the model is used for classification. It regresses the log-odds, not the label.',
    'If the classes can be separated perfectly, the unpenalised weights grow without limit as the sigmoid tries to become a step. A small L2 penalty prevents this.',
    'scikit-learn regularises by default. Coefficients from it will not match an unpenalised fit from statsmodels unless you switch the penalty off.',
    '0.5 is not a law. When false alarms and misses have different costs, or one class is rare, pick the threshold on validation data.',
    'The boundary is a straight line in the features you supply. Curved boundaries need engineered features or a different model.',
  ],

  takeaways: [
    'Logistic regression is a linear score passed through a sigmoid: p = σ(wᵀx + b).',
    'It is trained by minimising cross-entropy; the gradient per example is simply (p − y)·x.',
    'There is no closed-form solution, but the loss is convex, so iterative optimisers reliably find the minimum.',
    'The decision boundary is linear, and each weight is a change in log-odds per unit of its feature.',
  ],

  sources: [
    { title: 'Google ML Crash Course: Logistic regression', url: 'https://developers.google.com/machine-learning/crash-course/logistic-regression' },
    { title: 'Stanford CS229 syllabus and lecture notes (classification and logistic regression)', url: 'https://cs229.stanford.edu/syllabus-autumn2018.html' },
    { title: 'scikit-learn user guide: Logistic regression', url: 'https://scikit-learn.org/stable/modules/linear_model.html#logistic-regression' },
    { title: 'PyTorch docs: BCEWithLogitsLoss', url: 'https://docs.pytorch.org/docs/stable/generated/torch.nn.BCEWithLogitsLoss.html' },
  ],

  build(s) {
    const { u } = s;
    const thr = s.slider('threshold', { label: 'Decision threshold', min: 0.1, max: 0.9, step: 0.05, value: 0.5 });
    const hrs = s.slider('hours', { label: 'New student: hours studied', min: 0, max: 10, step: 0.5, value: 6 });

    // ---- the real arithmetic: batch gradient descent from w = 0, b = 0
    const prob = (w, b, x) => u.sigmoid(w * x + b);
    const lossOf = (w, b) => -u.mean(XS.map((x, i) => Math.log(YS[i] ? prob(w, b, x) : 1 - prob(w, b, x))));
    const gradOf = (w, b) => [u.mean(XS.map((x, i) => (prob(w, b, x) - YS[i]) * x)), u.mean(XS.map((x, i) => prob(w, b, x) - YS[i]))];
    const hist = [];
    let w = 0, b = 0;
    for (let t = 0; t <= SNAPS[SNAPS.length - 1]; t++) {
      if (SNAPS.includes(t)) hist.push({ t, w, b, loss: lossOf(w, b) });
      const [gw, gb] = gradOf(w, b);
      w -= ETA * gw; b -= ETA * gb;
    }
    const [g0w, g0b] = gradOf(0, 0);
    const fin = hist[hist.length - 1];
    const gFin = Math.hypot(...gradOf(fin.w, fin.b));
    const z0 = (v, d = 3) => (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d);

    // ordinary least squares line, to show why it is the wrong tool
    const xm = u.mean(XS), ym = u.mean(YS);
    const ols = u.sum(XS.map((x, i) => (x - xm) * (YS[i] - ym))) / u.sum(XS.map((x) => (x - xm) ** 2));
    const olsAt = (x) => ym + ols * (x - xm);

    // threshold, odds and the new student
    const logit = Math.log(thr / (1 - thr));
    const xCut = (logit - fin.b) / fin.w;
    const correct = XS.filter((x, i) => (prob(fin.w, fin.b, x) >= thr ? 1 : 0) === YS[i]).length;
    const pA = prob(fin.w, fin.b, 4), pB = prob(fin.w, fin.b, 5);
    const zNew = fin.w * hrs + fin.b, pNew = u.sigmoid(zNew);
    const passNew = pNew >= thr;

    // ---- layout
    const YR = [-0.25, 1.25];
    const curve = (cw, cb) => u.sample((x) => prob(cw, cb, x), 0, 10, 60);
    const resid = (cw, cb, on) => XS.map((x, i) => ({ x1: x, y1: YS[i], x2: x, y2: on ? prob(cw, cb, x) : YS[i], tone: 'rose', width: 2, opacity: on ? 0.9 : 0 }));
    const cutLines = (on) => [
      { x1: xCut, y1: YR[0], x2: xCut, y2: YR[1], tone: 'amber', width: 3, opacity: on ? 1 : 0 },
      { x1: 0, y1: thr, x2: 10, y2: thr, tone: 'amber', width: 1.5, dashed: true, opacity: on ? 1 : 0 },
    ];
    const zones = (on) => [
      { x0: 0, y0: YR[0], x1: xCut, y1: YR[1], tone: 'teal', opacity: on ? 1 : 0 },
      { x0: xCut, y0: YR[0], x1: 10, y1: YR[1], tone: 'blue', opacity: on ? 1 : 0 },
    ];
    const marks = (odds, stu) => [
      { x: 4, y: pA, tone: 'violet', r: 7, label: `odds ${(pA / (1 - pA)).toFixed(2)}`, opacity: odds ? 1 : 0 },
      { x: 5, y: pB, tone: 'violet', r: 7, label: `odds ${(pB / (1 - pB)).toFixed(2)}`, opacity: odds ? 1 : 0 },
      { x: hrs, y: pNew, tone: 'amber', r: 9, label: `p = ${pNew.toFixed(2)}`, opacity: stu ? 1 : 0 },
    ];

    const main = s.plot({
      x: 500, y: 280, w: 960, h: 520, xRange: [0, 10], yRange: YR, xLabel: 'hours studied', yLabel: 'probability of passing', title: 'twelve students · pass = 1 (blue), fail = 0 (teal)',
      regions: zones(false),
      series: [
        { points: [[0, olsAt(0)], [10, olsAt(10)]], tone: 'muted', width: 2.5, dashed: true, opacity: 0 },
        { points: curve(0, 0), tone: 'violet', width: 3.5, opacity: 0 },
      ],
      lines: [...resid(0, 0, false), ...cutLines(false)],
      points: XS.map((x, i) => ({ x, y: YS[i], tone: YS[i] ? 'blue' : 'teal', r: 7 })),
      marks: marks(false, false),
    });
    const code = s.code({
      x: 790, y: 101, w: 380, title: 'model, loss, update', opacity: 0,
      lines: ['z = w·x + b', 'p = 1 / (1 + e^(−z))', 'loss = −[ y·ln p + (1−y)·ln(1−p) ]', 'w ← w − η · mean( (p − y)·x )', 'b ← b − η · mean( p − y )'],
    });
    const rW = s.number({ x: 606, y: 212, anchor: 'start', value: 0, prefix: 'w = ', digits: 3, size: 17, tone: 'violet', opacity: 0 });
    const rB = s.number({ x: 606, y: 242, anchor: 'start', value: 0, prefix: 'b = ', digits: 3, size: 17, tone: 'violet', opacity: 0 });
    const rL = s.number({ x: 790, y: 212, anchor: 'start', value: hist[0].loss, prefix: 'loss  = ', digits: 4, size: 17, tone: 'rose', opacity: 0 });
    const rT = s.number({ x: 790, y: 242, anchor: 'start', value: 0, prefix: 'steps = ', digits: 0, size: 17, tone: 'ink', opacity: 0 });
    const bars = s.bars({
      x: 790, y: 405, w: 380, h: 270, labels: ['0', '1', '10', '100', '1k', '10k'], values: SNAPS.map(() => 0), max: 0.78, digits: 3, tone: 'rose',
      title: 'average loss after n gradient steps', opacity: 0,
    });

    const setFit = (k, { res = true } = {}) => {
      const h = hist[k];
      main.set({
        series: [{ points: [[0, olsAt(0)], [10, olsAt(10)]], tone: 'muted', width: 2.5, dashed: true, opacity: 0 }, { points: curve(h.w, h.b), tone: 'violet', width: 3.5, opacity: 1 }],
        lines: [...resid(h.w, h.b, res), ...cutLines(false)],
      });
      rW.set({ value: h.w }); rB.set({ value: h.b }); rL.set({ value: h.loss }); rT.set({ value: h.t });
      bars.set({ values: hist.map((q, i) => (i <= k ? q.loss : 0)), hl: k });
    };

    s.step('Pass or fail', 'Twelve students: hours studied, and whether they passed (1) or failed (0). The target is a category, not a quantity. We want the probability of passing for any number of hours.', () => {});

    s.step('A straight line fails', `Fit ordinary linear regression to the 0/1 labels and it predicts ${olsAt(0).toFixed(2)} at 0 hours and ${olsAt(10).toFixed(2)} at 10 hours. Those are not probabilities. The output must stay between 0 and 1.`, () => {
      main.set({ series: [{ points: [[0, olsAt(0)], [10, olsAt(10)]], tone: 'muted', width: 2.5, dashed: true, opacity: 1 }, { points: curve(0, 0), tone: 'violet', width: 3.5, opacity: 0 }] });
    });

    s.step('Score, then squash', 'Keep the linear score z = w·x + b, but pass it through the sigmoid, which maps any number into 0 to 1. Training starts at w = 0, b = 0, so z = 0 and p = 0.5 for everyone.', () => {
      main.set({ x: 300, w: 560 });
      setFit(0, { res: false });
      code.set({ opacity: 1, hl: [0, 1] });
      s.show(rW, rB);
    });

    s.step('Cross-entropy loss', `Each student costs −ln of the probability given to what actually happened. At p = 0.5 that is −ln 0.5 = ${hist[0].loss.toFixed(3)} each. Saying 0.01 for a student who passed would cost ${(-Math.log(0.01)).toFixed(2)}.`, () => {
      setFit(0);
      code.set({ hl: [2] });
      s.show(rL, rT, bars);
    });

    s.step('One gradient step', `The gradient is just error times input: mean((p − y)·x) = ${z0(g0w)} for w and mean(p − y) = ${z0(g0b)} for b. Step against it with η = ${ETA}: w becomes ${z0(hist[1].w)}, b becomes ${z0(hist[1].b)}. The curve starts to tilt.`, () => {
      setFit(1);
      code.set({ hl: [3, 4] });
    });

    s.step('Ten steps', `Repeat. After 10 steps w = ${z0(hist[2].w)} and b = ${z0(hist[2].b)}. The loss has fallen from ${hist[0].loss.toFixed(3)} to ${hist[2].loss.toFixed(3)}: the gaps between each student and the curve are shrinking.`, () => {
      setFit(2);
    });

    s.step('A hundred steps', `After 100 steps w = ${z0(hist[3].w)}, b = ${z0(hist[3].b)}, loss ${hist[3].loss.toFixed(3)}. The bias moves slowly because hours are not centred; scaling the feature first would speed this up.`, () => {
      setFit(3);
    });

    s.step('A thousand steps', `After 1,000 steps w = ${z0(hist[4].w)}, b = ${z0(hist[4].b)}, loss ${hist[4].loss.toFixed(4)}. The S-curve now rises through the region where passes and fails overlap.`, () => {
      setFit(4);
    });

    s.step('Converged', `After 10,000 steps the gradient is ${gFin < 0.001 ? 'almost zero' : 'small'} and the loss settles at ${fin.loss.toFixed(4)}: w = ${z0(fin.w)}, b = ${z0(fin.b)}. It cannot reach 0 because the classes overlap, and there is no formula that jumps straight here.`, () => {
      setFit(5);
      code.set({ hl: [] });
    });

    s.step('Decision boundary', `To classify, cut at p = ${thr}. That happens where z = ln(${thr}/${u.round(1 - thr, 2)}) = ${z0(logit, 2)}, at ${xCut.toFixed(2)} hours. Students to the right are predicted to pass: ${correct} of ${N} training labels are right.`, () => {
      setFit(5, { res: false });
      main.set({ regions: zones(true), lines: [...resid(fin.w, fin.b, false), ...cutLines(true)] });
    });

    s.step('Linear in log-odds', `Odds are p / (1 − p), and ln(odds) = w·x + b. At 4 hours the odds are ${(pA / (1 - pA)).toFixed(2)}, at 5 hours ${(pB / (1 - pB)).toFixed(2)}. Every extra hour multiplies the odds by e^w = ${Math.exp(fin.w).toFixed(2)}.`, () => {
      main.set({ regions: zones(false), lines: [...resid(fin.w, fin.b, false), ...cutLines(false)], marks: marks(true, false) });
      code.set({ hl: [0] });
    });

    s.step('Predict a new student', `${hrs} hours: z = ${z0(fin.w)} × ${hrs} + (${z0(fin.b)}) = ${z0(zNew, 2)}, so p = ${pNew.toFixed(2)}. With the threshold at ${thr} the prediction is ${passNew ? 'pass' : 'fail'}. A linear score, a sigmoid, a threshold: that is the whole model.`, () => {
      main.set({ regions: zones(true), lines: [...resid(fin.w, fin.b, false), ...cutLines(true)], marks: marks(false, true) });
      code.set({ hl: [0, 1] });
    });
  },
};
