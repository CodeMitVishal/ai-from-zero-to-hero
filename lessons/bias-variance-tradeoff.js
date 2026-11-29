// Bias–variance for polynomial least squares. Because the fit is linear in the y values, bias² and
// variance are computed exactly (no simulation): mean fit = H·f, variance = σ²·‖row of H‖².
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const gauss = (r) => Math.sqrt(-2 * Math.log(Math.max(r(), 1e-12))) * Math.cos(2 * Math.PI * r());
const truth = (x) => Math.sin(2 * Math.PI * x);
const LO = 0.04, HI = 0.96, N = 12, MAXD = 8, DRAWS = 8;
const xs = (n) => Array.from({ length: n }, (_, i) => LO + ((HI - LO) * i) / (n - 1));
const GRID = xs(47); // where the error is averaged
const CURVE = xs(60); // where curves are drawn

// Chebyshev basis on [0,1]: the same polynomials as 1, x, x², … but numerically well behaved.
const basis = (x, d) => { const t = 2 * x - 1, b = [1, t]; for (let j = 2; j <= d; j++) b.push(2 * t * b[j - 1] - b[j - 2]); return b.slice(0, d + 1); };
// Solve A·X = R for several right-hand sides by Gauss–Jordan elimination with pivoting.
function solve(A, R) {
  const p = A.length, M = A.map((row, i) => [...row, ...R[i]]);
  for (let c = 0; c < p; c++) {
    let piv = c;
    for (let r = c + 1; r < p; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
    [M[c], M[piv]] = [M[piv], M[c]];
    for (let r = 0; r < p; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let j = c; j < M[r].length; j++) M[r][j] -= f * M[c][j]; }
  }
  return M.map((row, i) => row.slice(p).map((v) => v / row[i]));
}
// P maps training y values to coefficients: w = P·y, with P = (BᵀB)⁻¹Bᵀ.
const cache = new Map();
function model(d, n) {
  const key = `${d}:${n}`;
  if (cache.has(key)) return cache.get(key);
  const x = xs(n), B = x.map((v) => basis(v, d)), p = d + 1;
  const G = Array.from({ length: p }, (_, i) => Array.from({ length: p }, (_, j) => B.reduce((s, row) => s + row[i] * row[j], 0)));
  const P = solve(G, Array.from({ length: p }, (_, i) => B.map((row) => row[i])));
  const hat = (at) => { const b = basis(at, d); return x.map((_, k) => b.reduce((s, bj, j) => s + bj * P[j][k], 0)); }; // prediction at `at` = hat(at)·y
  const f = x.map(truth), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  const H = GRID.map(hat);
  const bias2 = H.reduce((s, h, g) => s + (dot(h, f) - truth(GRID[g])) ** 2, 0) / GRID.length;
  const varUnit = H.reduce((s, h) => s + dot(h, h), 0) / GRID.length; // multiply by σ²
  const Ht = x.map(hat);
  const trainBias = Ht.reduce((s, h, i) => s + (dot(h, f) - f[i]) ** 2, 0) / n;
  const out = { x, f, p, hat, bias2, varUnit, trainBias, meanCurve: CURVE.map((v) => [v, dot(hat(v), f)]), fitCurve: (y) => CURVE.map((v) => [v, dot(hat(v), y)]) };
  cache.set(key, out);
  return out;
}
const NOISE_Z = (() => { const r = rng(8); return Array.from({ length: DRAWS }, () => Array.from({ length: N }, () => gauss(r))); })();

export default {
  id: 'bias-variance-tradeoff',
  title: 'The bias–variance trade-off',
  tagline: 'Too simple a model misses the pattern; too flexible a model chases the noise. Test error is the sum of both mistakes.',

  mechanism: [
    {
      h: 'Two ways to be wrong',
      p: [
        'Imagine training the same kind of model many times, each time on a fresh sample from the same source. Two things can go wrong. The models may agree with each other but all miss the truth in the same way: that is bias, the error of a model too simple to represent the pattern. Or they may be right on average but differ wildly from one sample to the next: that is variance, sensitivity to the particular training set.',
        'A straight line fitted to a curve has high bias and low variance. A degree-8 polynomial fitted to twelve points has low bias and high variance: it bends to pass near every point, including their noise.',
      ],
    },
    {
      h: 'The decomposition',
      p: [
        'For squared error, the expected test error at a point splits into exactly three parts. Bias squared: how far the average prediction is from the truth. Variance: how much predictions scatter around their own average. Irreducible noise: the randomness in the target itself, which no model can remove.',
        'The split is exact for squared loss. For other losses, such as classification error, the same intuition holds but the terms do not simply add.',
      ],
      formula: 'E[(y − f̂(x))²] = ( E[f̂(x)] − f(x) )² + Var[f̂(x)] + σ²   =   bias² + variance + noise',
    },
    {
      h: 'Reading the symptoms',
      p: [
        'You never see bias and variance directly; you see training error and validation error. High bias (underfitting): both are high and close together, because the model cannot even fit the data it was given. High variance (overfitting): training error is low and validation error is much higher.',
        'A validation curve plots both errors against model complexity. A learning curve plots them against the number of training rows. If the two curves have converged at a high error, more data will not help and you need a richer model. If there is a wide gap, more data, a simpler model or regularisation will narrow it.',
      ],
    },
    {
      h: 'Moving along the trade-off',
      p: [
        'Complexity can be turned up by adding features, raising polynomial degree, deepening a tree or training longer, and turned down by regularisation, pruning, early stopping or averaging many models. More training data lowers variance without raising bias.',
        'The classic U-shaped test error is not universal. Very over-parameterised models, including large neural networks, can show double descent: test error rises as the model becomes just able to fit the training data perfectly, then falls again as it grows further.',
      ],
    },
  ],

  toolsNote: 'Bias and variance cannot be measured exactly on real data, because that would need many fresh training sets. Most tools plot the two errors you can measure; one estimates the terms by resampling.',
  tools: [
    { name: 'scikit-learn validation_curve', kind: 'function', note: 'Cross-validates the model at each value of one hyperparameter and returns training and validation scores, which is the error-against-complexity plot.' },
    { name: 'scikit-learn learning_curve', kind: 'function', note: 'Retrains on growing subsets of the training data and returns training and validation scores for each size.' },
    { name: 'scikit-learn ValidationCurveDisplay · LearningCurveDisplay', kind: 'visualisation', note: 'Run those two functions and draw the mean training and validation scores, with their standard deviation across folds as a shaded band.' },
    { name: 'TensorBoard · Weights & Biases', kind: 'experiment tracking', note: 'Log training and validation loss at every step; the point where validation loss turns upwards while training loss keeps falling marks the onset of overfitting.' },
    { name: 'MLflow', kind: 'experiment tracking', note: 'Records parameters and metrics per run so that runs of different complexity can be compared side by side.' },
    { name: 'mlxtend bias_variance_decomp', kind: 'function', note: 'Estimates average loss, bias and variance empirically by refitting the model on many bootstrap resamples of the training set and comparing predictions on a held-out set. It does not separate out the noise term.' },
  ],

  pipeline: {
    stages: ['Train', 'Compare train and validation error', 'Diagnose: bias or variance', 'Adjust complexity, data or regularisation', 'Retrain'],
    active: 2,
    note: 'The diagnosis decides the next move. High bias calls for a richer model or better features; high variance calls for more data, a simpler model or regularisation.',
  },

  pitfalls: [
    'Collecting more data to fix an underfitting model. If training error is already high, more rows of the same kind will not lower it.',
    'Judging a model by training error. It falls as complexity rises, whether or not the model is getting better.',
    'Treating the three-term sum as a general law. It is exact for squared error only.',
    'Assuming the U-shape always holds. Large over-parameterised models can show double descent, where test error falls again beyond the point of perfect fit.',
    'Confusing statistical bias in this sense with social bias in data or model behaviour. They are different ideas that share a word.',
  ],

  takeaways: [
    'Expected squared test error = bias² + variance + irreducible noise.',
    'Simple models err through bias, flexible ones through variance; the best complexity balances the two.',
    'Both errors high means underfitting; a large gap between training and validation error means overfitting.',
    'More data and regularisation reduce variance; a richer model or better features reduce bias.',
  ],

  sources: [
    { title: 'Geman, Bienenstock and Doursat, "Neural Networks and the Bias/Variance Dilemma" (1992)', url: 'https://doi.org/10.1162/neco.1992.4.1.1' },
    { title: 'Stanford CS229 (autumn 2018) syllabus and notes: bias/variance trade-off', url: 'https://cs229.stanford.edu/syllabus-autumn2018.html' },
    { title: 'scikit-learn user guide: Validation curves: plotting scores to evaluate models', url: 'https://scikit-learn.org/stable/modules/learning_curve.html' },
    { title: 'Belkin et al., "Reconciling modern machine-learning practice and the classical bias–variance trade-off" (2019)', url: 'https://arxiv.org/abs/1812.11118' },
  ],

  build(s) {
    const { u } = s;
    const d = s.slider('degree', { label: 'Polynomial degree', min: 1, max: MAXD, step: 1, value: 3 });
    const sigma = s.slider('noise', { label: 'Noise σ', min: 0.1, max: 0.5, step: 0.1, value: 0.3 });

    // ---- exact numbers for every degree
    const all = u.range(MAXD, (i) => { const m = model(i + 1, N); return { bias2: m.bias2, variance: sigma * sigma * m.varUnit, train: m.trainBias + (sigma * sigma * (N - m.p)) / N }; });
    const noise = sigma * sigma;
    all.forEach((a) => { a.total = a.bias2 + a.variance + noise; });
    const me = all[d - 1], M = model(d, N);
    const bestD = all.indexOf(all.reduce((a, b) => (b.total < a.total ? b : a))) + 1;
    const var4 = sigma * sigma * model(d, 4 * N).varUnit, bias4 = model(d, 4 * N).bias2;
    const ys = NOISE_Z.map((z) => M.f.map((f, i) => f + sigma * z[i]));
    const verdict = d < bestD ? `too simple for this data: ${me.bias2 > me.variance ? 'bias dominates' : 'bias can still be cut'}` : d > bestD ? 'too flexible for this much data: variance dominates' : 'the degree with the lowest expected test error';

    // ---- left: the function, one sample, and the fits
    const clampC = (c) => c.map(([x, y]) => [x, u.clamp(y, -4, 4)]);
    const truthC = CURVE.map((x) => [x, truth(x)]);
    const fitOf = (deg, y) => clampC(model(deg, N).fitCurve(y));
    const series = ({ single = null, spaghetti = 0, meanO = 0 }) => [
      { points: truthC, tone: 'muted', width: 2.5, dashed: true, opacity: 1 },
      ...ys.map((y) => ({ points: fitOf(d, y), tone: 'violet', width: 1.5, opacity: spaghetti })),
      { points: clampC(M.meanCurve), tone: 'teal', width: 3.5, opacity: meanO },
      { points: single ? fitOf(single, ys[0]) : fitOf(1, ys[0]), tone: 'violet', width: 3, opacity: single ? 1 : 0 },
    ];
    const fp = s.plot({
      x: 265, y: 250, w: 490, h: 440, xRange: [0, 1], yRange: [-2, 2], xLabel: 'x', yLabel: 'y', title: 'dashed: the true curve · dots: one noisy sample',
      points: M.x.map((x, i) => ({ x, y: ys[0][i], tone: 'blue', r: 6.5, opacity: 1 })),
      series: series({}),
    });
    const info = s.text({ x: 30, y: 512, anchor: 'start', size: 17, mono: true, text: '', opacity: 0 });

    // ---- right: the three parts, then the sweep over degree
    const decMax = Math.max(...all.map((a) => a.total)) * 1.05;
    const dec = s.bars({ x: 760, y: 126, w: 440, h: 212, horizontal: true, labelW: 110, labels: ['bias²', 'variance', 'noise σ²', 'total'], values: [0, 0, 0, 0], max: decMax, digits: 3, tone: 'rose', hlTone: 'amber', title: `expected test error of a degree-${d} fit`, opacity: 0 });
    const yTop = Math.min(decMax, Math.max(me.total, all[bestD - 1].total * 4, all[0].total) * 1.1);
    const sweep = (o) => [
      { points: all.map((a, i) => [i + 1, a.bias2]), tone: 'teal', width: 3, opacity: o[0] },
      { points: all.map((a, i) => [i + 1, a.variance]), tone: 'amber', width: 3, opacity: o[0] },
      { points: all.map((a, i) => [i + 1, a.total]), tone: 'rose', width: 3.5, opacity: o[0] },
      { points: all.map((a, i) => [i + 1, a.train]), tone: 'blue', width: 2.5, dashed: true, opacity: o[1] },
    ];
    const uc = s.plot({
      x: 760, y: 396, w: 440, h: 290, xRange: [0, MAXD], yRange: [0, yTop], xLabel: 'polynomial degree (model complexity)', yLabel: 'squared error', title: 'teal bias² · amber variance · red total test error', opacity: 0,
      series: sweep([1, 0]),
      marks: [{ x: d, y: Math.min(me.total, yTop), tone: 'rose', r: 8, label: `degree ${d}`, opacity: 1 }],
      lines: [{ x1: bestD, y1: 0, x2: bestD, y2: yTop, tone: 'muted', width: 1.5, dashed: true, opacity: 0 }],
    });
    const intro = s.text({ x: 760, y: 250, size: 21, tone: 'muted', text: 'The dashed curve is the truth.\nThe model only ever sees the dots:\nthe truth plus random noise.' });

    s.step('Truth, noise, sample', `A true relationship (dashed) and ${N} measurements of it, each off by random noise with standard deviation ${sigma}. The model's job is to recover the curve from the dots alone.`, () => {});

    s.step('Too simple', 'Fit a straight line. It cannot bend, so it misses the curve however the dots fall. That systematic miss is bias. A model like this is said to underfit.', () => {
      intro.set({ text: 'degree 1: two parameters\ncannot follow a wave' });
      fp.set({ series: series({ single: 1 }), title: 'a degree-1 fit to this sample' });
    });

    s.step('Too flexible', `Fit a degree-${MAXD} polynomial: ${MAXD + 1} parameters for ${N} dots. It passes close to every dot, bending to follow their noise as well as the pattern. A model like this is said to overfit.`, () => {
      intro.set({ text: `degree ${MAXD}: ${MAXD + 1} parameters\nfree to chase every dot` });
      fp.set({ series: series({ single: MAXD }), title: `a degree-${MAXD} fit to this sample` });
    });

    s.step('Draw new samples', `Now take your model, degree ${d}, and train it on ${DRAWS} different samples from the same source: same x positions, fresh noise. Each sample gives a different curve. How much they disagree is what variance measures.`, () => {
      intro.set({ text: 'same x positions,\nfresh noise each time,\na different curve each time' });
      fp.set({ series: series({ spaghetti: 0.6 }), points: M.x.map((x, i) => ({ x, y: ys[0][i], tone: 'blue', r: 6.5, opacity: 0.25 })), title: `${DRAWS} degree-${d} fits, each from a different sample` });
      info.set({ opacity: 1, text: `degree ${d}: ${d + 1} parameters, ${N} points per sample` });
    });

    s.step('Bias: the average miss', `Average the fits over every possible sample (teal). The squared gap between that average and the truth, averaged along x, is the bias²: ${me.bias2.toFixed(3)}. ${me.bias2 > 0.02 ? 'Even the average model misses the curve.' : me.bias2.toFixed(3) === '0.000' ? 'On average this model gets the curve right.' : 'On average this model gets the curve almost exactly right.'}`, () => {
      fp.set({ series: series({ spaghetti: 0.25, meanO: 1 }), title: 'teal: the average fit · dashed: the truth' });
      intro.hide();
      dec.set({ opacity: 1, values: [me.bias2, 0, 0, 0], hl: 0 });
    });

    s.step('Variance: the wobble', `Variance is how far individual fits scatter around their own average: ${me.variance.toFixed(3)} here. It grows with the number of parameters and with the noise, and shrinks with more training points.`, () => {
      fp.set({ series: series({ spaghetti: 0.75, meanO: 1 }), title: 'thin lines: individual fits around their average' });
      dec.set({ values: [me.bias2, me.variance, 0, 0], hl: 1 });
    });

    s.step('Three parts of the error', `Add the noise in the target itself, σ² = ${noise.toFixed(2)}, which no model can remove. Expected test error = ${me.bias2.toFixed(3)} + ${me.variance.toFixed(3)} + ${noise.toFixed(3)} = ${me.total.toFixed(3)}. For squared error this sum is exact.`, () => {
      dec.set({ values: [me.bias2, me.variance, noise, me.total], hl: 3 });
      info.set({ text: `bias² + variance + noise = ${me.total.toFixed(3)}` });
    });

    s.step('Sweep the complexity', `Repeat for every degree. Bias falls as the model gains freedom; variance rises. Total test error is lowest at degree ${bestD} (${all[bestD - 1].total.toFixed(3)}). Your degree ${d} is ${verdict}.`, () => {
      uc.show();
      fp.set({ series: series({ spaghetti: 0.4, meanO: 1 }) });
    });

    s.step('What you can measure', `In practice you see two numbers. Training error (dashed blue) keeps falling with complexity: ${all[0].train.toFixed(3)} at degree 1, ${all[MAXD - 1].train.toFixed(3)} at degree ${MAXD}. Test error turns back up. Both high means underfitting; a wide gap means overfitting.`, () => {
      uc.set({ series: sweep([1, 1]), title: 'red: test error · dashed blue: training error' });
      info.set({ text: `degree ${d}: train ${me.train.toFixed(3)}, test ${me.total.toFixed(3)}` });
    });

    s.step('More data cuts variance', `With ${4 * N} training points instead of ${N}, the variance of a degree-${d} fit drops from ${me.variance.toFixed(3)} to ${var4.toFixed(3)}. Bias² barely moves (${me.bias2.toFixed(3)} to ${bias4.toFixed(3)}): ${me.bias2 > 0.02 ? 'more data cannot make a stiff model bend' : 'all of the gain from more data is in the variance'}.`, () => {
      dec.set({ labels: ['bias²', `var, n=${N}`, `var, n=${4 * N}`, 'noise σ²'], values: [me.bias2, me.variance, var4, noise], hl: 2, title: `degree ${d}: four times the training data` });
    });

    s.step('Find the balance', `The best model is complex enough to follow the pattern and no more: degree ${bestD} for this curve, this noise and ${N} points. The U-shape is the classic picture, not a law: very large networks can show test error falling again.`, () => {
      dec.set({ labels: ['bias²', 'variance', 'noise σ²', 'total'], values: [me.bias2, me.variance, noise, me.total], hl: 3, title: `expected test error of a degree-${d} fit` });
      uc.set({ lines: [{ x1: bestD, y1: 0, x2: bestD, y2: yTop, tone: 'muted', width: 1.5, dashed: true, opacity: 1 }] });
      fp.set({ series: series({ spaghetti: 0.3, meanO: 1 }), points: M.x.map((x, i) => ({ x, y: ys[0][i], tone: 'blue', r: 6.5, opacity: 1 })), title: `degree ${d}: ${verdict}` });
    });
  },
};
