// Train / validation / test on twenty days of orders, with a nearest-days model simple enough to check by hand.
const N = 20, N_TRAIN = 12, N_VAL = 4;
const SPLITS = ['random', 'by time'];

// mulberry32, so the module can build its data once without the scene helpers
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const gauss = (r) => Math.sqrt(-2 * Math.log(Math.max(r(), 1e-12))) * Math.cos(2 * Math.PI * r());

// Daily orders: a random walk that drifts upwards by about 1.2 a day.
const Yv = (() => { const r = rng(11); const y = [20]; for (let t = 1; t < N; t++) y.push(Math.round((y[t - 1] + 1.2 + 2 * gauss(r)) * 10) / 10); return y; })();
const ORDER = (() => { const r = rng(4); const idx = Array.from({ length: N }, (_, i) => i); for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; } return idx; })();

const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
// The model: predict a day as the mean of the k training days nearest in time (ties go to the earlier day).
const predict = (train, k, t) => mean([...train].sort((a, b) => Math.abs(a - t) - Math.abs(b - t) || a - b).slice(0, k).map((i) => Yv[i]));
const mae = (train, k, days) => mean(days.map((t) => Math.abs(Yv[t] - predict(train, k, t))));

function evaluate(kind) {
  const idx = kind === 'random' ? ORDER : Array.from({ length: N }, (_, i) => i);
  const train = idx.slice(0, N_TRAIN).sort((a, b) => a - b), val = idx.slice(N_TRAIN, N_TRAIN + N_VAL).sort((a, b) => a - b), test = idx.slice(N_TRAIN + N_VAL).sort((a, b) => a - b);
  const v1 = mae(train, 1, val), v3 = mae(train, 3, val);
  const k = v1 <= v3 ? 1 : 3;
  return { train, val, test, v1, v3, k, trainErr: mae(train, 1, train), testErr: mae(train, k, test) };
}

export default {
  id: 'train-val-test-split-leakage',
  title: 'Train, validation, test and data leakage',
  tagline: 'Hold data back so the score means something, and stop information from the held-back part sneaking into training.',

  mechanism: [
    {
      h: 'Why hold data back',
      p: [
        'A model is useful only if it works on data it has not seen. Its score on the rows it was trained on cannot tell you that: a model that simply memorises every training row scores perfectly on them and may be useless elsewhere.',
        'So before training, some rows are set aside. The model never sees them while it learns, and its score on them estimates how it will do on new data.',
      ],
    },
    {
      h: 'Three sets, three jobs',
      p: [
        'The training set fits the model\'s parameters. The validation set is used to make choices: which model, which settings, when to stop. The test set is used once, at the end, to report how the chosen model performs.',
        'Validation and test must be separate because choosing is a form of fitting. If you try twenty settings and keep the one with the best validation score, part of that score is luck, and the same rows cannot then give an unbiased estimate. The test set was not involved in any choice, so its score is honest, but only the first time.',
        'In practice the chosen model is often refitted on the training and validation rows together before the test score is taken. The animation skips that step to keep the arithmetic easy to follow.',
      ],
    },
    {
      h: 'Leakage',
      p: [
        'Leakage is any route by which information that will not be available at prediction time reaches the model during training. The symptom is an excellent offline score and a poor one in production.',
        'The common routes: preprocessing statistics (means, scalers, vocabularies) computed on all the data before splitting; the same row, or rows from the same customer or patient, on both sides of the split; rows from the future used to predict the past; and a feature that is recorded after the outcome and so encodes the answer.',
      ],
    },
    {
      h: 'The split must imitate deployment',
      p: [
        'A random split assumes rows are independent and that future data looks like a shuffle of past data. When rows are ordered in time, split by time: train on the past, test on the future. When rows come in groups, split by group so that no group straddles the boundary.',
        'The question to ask is always the same: at the moment the model makes a real prediction, what will it have seen? The test set should stand in the same relation to the training set.',
      ],
    },
  ],

  toolsNote: 'Splitting is index bookkeeping. The tools differ in which rows they keep together and which they keep apart.',
  tools: [
    { name: 'scikit-learn train_test_split', kind: 'function', note: 'Shuffles row indices with a seeded generator and cuts them at the requested fraction; stratify keeps class proportions equal on both sides.' },
    { name: 'scikit-learn Pipeline', kind: 'composition', note: 'Bundles preprocessing with the model so that fit learns scalers and imputers from the training rows only, which closes the most common leak.' },
    { name: 'scikit-learn GroupKFold', kind: 'splitter', note: 'Assigns whole groups (a customer, a patient, a document) to one side of each split, so the same entity never appears in both.' },
    { name: 'scikit-learn TimeSeriesSplit', kind: 'splitter', note: 'Produces splits where the training indices always come before the test indices, growing the training window each time.' },
    { name: 'scikit-learn StratifiedKFold', kind: 'splitter', note: 'Builds folds that each keep the same class proportions as the whole dataset, which matters when one class is rare.' },
    { name: 'DVC', kind: 'data versioning', note: 'Stores a hash of each data file alongside the code, so the exact rows in each split can be reproduced and audited later.' },
    { name: 'Held-out eval sets for LLM apps', kind: 'practice', note: 'The same idea applied to prompts: examples used to judge a system are never used as few-shot examples or to tune the prompt.' },
  ],

  pipeline: {
    stages: ['Collect', 'Clean', 'Split', 'Fit preprocessing + model on train', 'Choose on validation', 'Report on test', 'Deploy'],
    active: 2,
    note: 'The split comes before anything that learns from the data. Everything fitted afterwards, including preprocessing, sees only the training rows.',
  },

  pitfalls: [
    'Fitting a scaler, imputer or encoder on the full table before splitting. The test rows have then shaped the training features.',
    'Tuning against the test set. After the tenth round of "fix and re-check" the test set has become a validation set, and you no longer have an unbiased estimate.',
    'A random split on time-ordered data. The model is graded on filling gaps between days it has seen, which is far easier than forecasting.',
    'Duplicates or near-duplicates on both sides, or the same person in train and test. The model is rewarded for recognising, not for generalising.',
    'A feature that is only known after the outcome, such as a "refund issued" flag when predicting returns. It will not exist at prediction time.',
  ],

  takeaways: [
    'Training rows fit the model, validation rows choose between options, test rows give one final estimate.',
    'A score is only as honest as the wall between the rows that produced the model and the rows that grade it.',
    'Split the way the model will be used: by time for forecasts, by group for repeated entities.',
    'Split first, then fit every learned step on the training rows only.',
  ],

  sources: [
    { title: 'scikit-learn: Common pitfalls and recommended practices (data leakage)', url: 'https://scikit-learn.org/stable/common_pitfalls.html' },
    { title: 'scikit-learn user guide: Cross-validation, evaluating estimator performance', url: 'https://scikit-learn.org/stable/modules/cross_validation.html' },
    { title: 'Chip Huyen, "Designing Machine Learning Systems" (2022), ch. 5: data leakage', url: 'https://github.com/chiphuyen/dmls-book' },
    { title: 'James, Witten, Hastie, Tibshirani, "An Introduction to Statistical Learning", ch. 5', url: 'https://www.statlearning.com/' },
  ],

  build(s) {
    const { u } = s;
    const kind = s.select('split', { label: 'How to split', options: SPLITS, value: 'random' });
    const E = evaluate(kind), Er = evaluate('random'), Et = evaluate('by time');
    const { train, val, test, k } = E;
    const role = (t) => (train.includes(t) ? 'blue' : val.includes(t) ? 'amber' : 'green');
    const muAll = mean(Yv), muTrain = mean(train.map((t) => Yv[t]));
    const YR = [Math.floor(Math.min(...Yv) / 20) * 20, Math.ceil(Math.max(...Yv) / 20) * 20];

    // ---- the chart
    const curve = (kk) => u.range(81, (i) => { const t = -0.5 + i * 0.25; return [t + 1, predict(train, kk, t)]; }); // days are shown 1..20
    const flat = u.range(81, (i) => [0.5 + i * 0.25, muTrain]);
    const pts = (coloured, dimOthers) => Yv.map((y, t) => ({ x: t + 1, y, tone: coloured ? role(t) : 'blue', r: 7, opacity: dimOthers && !dimOthers.includes(t) ? 0.3 : 1 }));
    const resid = (days, kk, o) => days.map((t) => ({ x1: t + 1, y1: Yv[t], x2: t + 1, y2: predict(train, kk, t), tone: 'rose', width: 3, opacity: o }));
    const meanLines = (o) => [
      { x1: 0, y1: muAll, x2: 22, y2: muAll, tone: 'rose', width: 2, dashed: true, opacity: o },
      { x1: 0, y1: muTrain, x2: 22, y2: muTrain, tone: 'blue', width: 2, dashed: true, opacity: o },
    ];
    const plot = s.plot({
      x: 310, y: 280, w: 580, h: 520, xRange: [0, 22], yRange: YR, xLabel: 'day', yLabel: 'orders', title: 'twenty days of orders',
      points: pts(false), series: [{ points: flat, tone: 'violet', width: 2.5, opacity: 0 }],
      lines: [...resid(val, 1, 0), ...resid(test, 1, 0), ...meanLines(0)],
    });
    const draw = ({ coloured = true, focus = null, kk = 0, rv = 0, rt = 0, means = 0, title }) => plot.set({
      points: pts(coloured, focus),
      series: [{ points: kk ? curve(kk) : flat, tone: 'violet', width: 2.5, opacity: kk ? 1 : 0 }],
      lines: [...resid(val, kk || 1, rv), ...resid(test, kk || 1, rt), ...meanLines(means)],
      ...(title ? { title } : {}),
    });

    // ---- right: legend that grows into the summary, error bars, notes
    const leg = [
      s.box({ x: 690, y: 44, w: 104, h: 38, radius: 12, label: `train · ${N_TRAIN}`, size: 15, tone: 'blue', opacity: 0 }),
      s.box({ x: 808, y: 44, w: 128, h: 38, radius: 12, label: `validation · ${N_VAL}`, size: 15, tone: 'amber', opacity: 0 }),
      s.box({ x: 922, y: 44, w: 84, h: 38, radius: 12, label: `test · ${N - N_TRAIN - N_VAL}`, size: 15, tone: 'green', opacity: 0 }),
    ];
    const errB = s.bars({ x: 800, y: 180, w: 360, h: 190, horizontal: true, labelW: 132, labels: ['seen rows'], values: [0], max: Math.max(Et.testErr, Er.testErr, E.v3, E.v1) * 1.1, digits: 1, tone: 'violet', hlTone: 'rose', title: 'mean absolute error, in orders', opacity: 0 });
    const cmp = s.bars({ x: 800, y: 362, w: 360, h: 130, horizontal: true, labelW: 132, labels: ['random split', 'split by time'], values: [0, 0], max: Math.max(Et.testErr, Er.testErr) * 1.1, digits: 1, tone: 'green', hlTone: 'rose', title: 'test error under each kind of split', opacity: 0 });
    const note = s.text({ x: 800, y: 486, size: 16, tone: 'ink', text: '', opacity: 0 });
    const intro = s.text({ x: 800, y: 250, size: 21, tone: 'muted', text: 'The goal: predict orders\non days the model\nhas not seen.' });

    s.step('Twenty days of data', `Orders per day for ${N} days, rising over the period. The model used here is deliberately simple: to predict a day, average the k training days nearest to it in time.`, () => {});

    s.step('Scoring on seen rows', `Train on all ${N} days with k = 1 and ask for any of those days back: the nearest day is itself, so the error is ${E.trainErr.toFixed(1)}. A perfect score on rows the model has stored says nothing about days it has not seen.`, () => {
      intro.hide();
      plot.set({ series: [{ points: u.range(81, (i) => { const t = -0.5 + i * 0.25; return [t + 1, Yv[u.clamp(Math.round(t - 0.001), 0, N - 1)]]; }), tone: 'violet', width: 2.5, opacity: 1 }], title: 'a model that memorises every day' });
      errB.set({ opacity: 1, values: [0], labels: ['seen rows'] });
    });

    s.step('Hold rows back', kind === 'random'
      ? `Shuffle the days and deal them out: ${N_TRAIN} to train, ${N_VAL} to validation, ${N - N_TRAIN - N_VAL} to test. The model will learn from the training days only. The other eight are hidden from it.`
      : `Cut by date: the first ${N_TRAIN} days train, the next ${N_VAL} validate, the last ${N - N_TRAIN - N_VAL} test. The model will learn from the training days only. Everything after day ${N_TRAIN} is hidden from it.`, () => {
      draw({ title: `split ${kind === 'random' ? 'at random' : 'by time'}` });
      s.show(leg);
      errB.set({ opacity: 0.25 });
    });

    s.step('Fit on the training set', `With k = 1 the model predicts each day as the nearest training day. The violet line is its prediction for every day. ${kind === 'by time' ? `After day ${N_TRAIN} it can only repeat the last value it saw.` : 'Between training days it holds the nearest known value.'}`, () => {
      draw({ kk: 1, focus: train });
      leg[0].glow();
    });

    s.step('Choose on validation', `Which k is better? Score both on the validation days, which the model has not seen. k = 1 is off by ${E.v1.toFixed(1)} orders on average, k = 3 by ${E.v3.toFixed(1)}. Keep k = ${k}. The validation set exists to make choices like this one.`, () => {
      draw({ kk: k, focus: [...train, ...val], rv: 1 });
      leg[0].glow(false); leg[1].glow();
      errB.set({ opacity: 1, labels: ['seen rows', 'validation k=1', 'validation k=3'], values: [0, E.v1, E.v3], hl: k === 1 ? 1 : 2, hlTone: 'amber' });
    });

    s.step('Test once', `The validation score helped pick k, so it is slightly flattering. The test days played no part in any choice. Scored once with k = ${k}, the model is off by ${E.testErr.toFixed(1)} orders. That is the number to report.`, () => {
      draw({ kk: k, rt: 1 });
      leg[1].glow(false); leg[2].glow();
      errB.set({ labels: ['seen rows', 'validation k=1', 'validation k=3', 'test'], values: [0, E.v1, E.v3, E.testErr], hl: 3, hlTone: 'green' });
    });

    s.step('Leak: the future', `The same model and data give a test error of ${Er.testErr.toFixed(1)} with a random split and ${Et.testErr.toFixed(1)} split by time. The random split only asks it to fill gaps between known days. A forecast has no later days to lean on, so the time split is the honest score.`, () => {
      leg[2].glow(false);
      cmp.set({ opacity: 1, values: [Er.testErr, Et.testErr], hl: kind === 'random' ? 0 : 1, hlTone: kind === 'random' ? 'rose' : 'green' });
    });

    s.step('Leak: preprocessing', `Suppose the data is centred before training. The mean of all ${N} days is ${muAll.toFixed(1)}; the mean of the training days alone is ${muTrain.toFixed(1)}. Using the first puts information from the hidden days into every training feature. Fit preprocessing on training rows only.`, () => {
      draw({ kk: 0, means: 1 });
      note.set({ opacity: 1, text: `mean of all days ${muAll.toFixed(1)}  (uses hidden rows)\nmean of training days ${muTrain.toFixed(1)}` });
    });

    s.step('Leak: the same thing twice', 'Two more routes. The same record, customer or patient on both sides of the split lets the model score by recognising. And a feature recorded after the outcome hands it the answer. Neither will help on a real prediction.', () => {
      draw({ kk: 0, means: 0 });
      note.set({ text: 'one entity on both sides: split by group\na feature known only afterwards: remove it' });
    });

    s.step('Do not reuse the test set', 'Every time a test score changes a decision, the test set has done a validation set\'s job, and the score drifts optimistic. Look once. If you must iterate, set aside a fresh test set.', () => {
      draw({ kk: k, focus: test, rt: 1 });
      leg[2].glow();
      note.set({ text: 'each decision made from the test score\nturns it a little more into a validation score' });
    });

    s.step('Three sets, three jobs', 'Training rows fit the model. Validation rows choose between options. Test rows give one final estimate. Split first, in the way the model will be used, and fit everything else on the training rows only.', () => {
      draw({ kk: k });
      errB.hide(); cmp.hide();
      note.set({ text: 'Split first, the way the model will be used.\nFit everything else on training rows only.' });
      leg[0].set({ x: 800, y: 120, w: 340, h: 84, size: 19, label: 'Training set', sub: 'fits the parameters' });
      leg[1].set({ x: 800, y: 240, w: 340, h: 84, size: 19, label: 'Validation set', sub: 'chooses models and settings' });
      leg[2].set({ x: 800, y: 360, w: 340, h: 84, size: 19, label: 'Test set', sub: 'one final, unbiased estimate' }).glow(false);
    });
  },
};
