// Linear regression on eight points: residuals, squared error, the closed-form fit and R².
const XS = [1, 2, 3, 4, 5, 6, 7, 8];
const YS = [2.4, 2.6, 3.9, 3.7, 5.0, 4.8, 6.2, 6.0];
const N = XS.length;

export default {
  id: 'linear-regression',
  title: 'Linear regression',
  tagline: 'Draw the straight line that makes the squared prediction errors as small as possible.',

  mechanism: [
    {
      h: 'A weighted sum plus an offset',
      p: [
        'Linear regression predicts a number. The model multiplies each input feature by a weight, adds them up and adds an offset (the bias or intercept). With one feature that is a straight line; with many it is a flat plane in more dimensions.',
        'The weights are the whole model. Each one says how much the prediction moves when its feature goes up by one unit while the others stay fixed.',
      ],
      formula: 'ŷ = w₁x₁ + w₂x₂ + … + b = wᵀx + b',
    },
    {
      h: 'The loss: mean squared error',
      p: [
        'For every training example the residual is the gap between the prediction and the true value. Square each residual, so that positive and negative gaps cannot cancel and large misses count more, then average. That average is the mean squared error (MSE).',
        'Fitting the model means choosing the weights that minimise the MSE. Because the MSE is a quadratic bowl in the weights, it has a single lowest point and no other local minima, provided no feature is an exact linear combination of the others.',
      ],
      formula: 'MSE = (1/n) · Σ (ŷᵢ − yᵢ)²',
    },
    {
      h: 'Two ways to reach the minimum',
      p: [
        'Set the gradient of the MSE to zero and you get a system of linear equations, the normal equations, which can be solved directly. With one feature the answer is the covariance of x and y divided by the variance of x, and the line always passes through the point of means (x̄, ȳ).',
        'The direct solution costs roughly the cube of the number of features, so for very wide or very large data the same minimum is reached by gradient descent instead. Both find the same line.',
      ],
      formula: 'w = (XᵀX)⁻¹ Xᵀy          one feature:  w = Σ(x − x̄)(y − ȳ) / Σ(x − x̄)²,   b = ȳ − w·x̄',
    },
    {
      h: 'Judging the fit',
      p: [
        'RMSE (the square root of the MSE) and MAE (the mean absolute residual) are in the units of the target, so they answer "how far off is a typical prediction?".',
        'R² compares the model with the simplest possible baseline, always predicting the mean. It is 1 minus the ratio of the model\'s squared error to the baseline\'s. 1 is a perfect fit, 0 is no better than the mean, and on held-out data it can be negative.',
      ],
      formula: 'R² = 1 − SS_res / SS_tot',
    },
  ],

  toolsNote: 'Every tool below minimises the same squared error. They differ in how they solve it and in what they report afterwards.',
  tools: [
    { name: 'scikit-learn LinearRegression', kind: 'library', note: 'Solves the least-squares problem directly with a LAPACK routine (via scipy.linalg.lstsq) and exposes the result as coef_ and intercept_.' },
    { name: 'scikit-learn SGDRegressor', kind: 'library', note: 'Reaches the same kind of fit by stochastic gradient descent, one example at a time, which suits data too large to factorise in memory.' },
    { name: 'statsmodels OLS', kind: 'library', note: 'Fits the same line and adds the statistics around it: a standard error, t-statistic, p-value and confidence interval for each coefficient.' },
    { name: 'R lm()', kind: 'language built-in', note: 'Solves least squares with a QR decomposition of the feature matrix, which is numerically safer than inverting XᵀX.' },
    { name: 'Spark MLlib', kind: 'distributed', note: 'Fits linear regression across a cluster. With up to 4,096 features, the workers add up XᵀX and Xᵀy over their share of the rows in one pass and one machine solves the normal equations; wider data is fitted iteratively with L-BFGS.' },
    { name: 'BigQuery ML', kind: 'warehouse', note: 'CREATE MODEL with model_type = \'LINEAR_REG\' trains the model inside the data warehouse with SQL, so the data never leaves it.' },
  ],

  pipeline: {
    stages: ['Collect data', 'Clean & split', 'Features', 'Fit weights', 'Evaluate (RMSE, R²)', 'Predict'],
    active: 3,
    note: 'Linear regression is the training step. It is usually the first model tried on a numeric target, because it is fast, hard to get wrong and gives a baseline every later model must beat.',
  },

  pitfalls: [
    '"Linear" means linear in the weights, not in the inputs. Add x² as an extra feature and the same method fits a curve; it is still linear regression.',
    'Squaring makes the fit sensitive to outliers: a residual of 4 costs sixteen times as much as a residual of 1, so one bad point can drag the whole line.',
    'A high R² on the training data says nothing about new data. Measure it on a held-out set, where it can even be negative.',
    'A weight describes association in this data, not cause. A large coefficient does not prove that changing the feature would change the outcome.',
  ],

  takeaways: [
    'The model is ŷ = wᵀx + b; fitting means choosing w and b to minimise the mean squared error.',
    'The squared-error surface is a bowl with one minimum, reachable in one shot by the normal equations or step by step by gradient descent.',
    'R² measures improvement over always predicting the mean; RMSE and MAE report error in the target\'s own units.',
    'Squared loss punishes large errors heavily, which is why outliers matter so much.',
  ],

  sources: [
    { title: 'Google ML Crash Course: Linear regression', url: 'https://developers.google.com/machine-learning/crash-course/linear-regression' },
    { title: 'James, Witten, Hastie, Tibshirani, "An Introduction to Statistical Learning", ch. 3', url: 'https://www.statlearning.com/' },
    { title: 'Stanford CS229 syllabus and lecture notes (supervised learning, least squares)', url: 'https://cs229.stanford.edu/syllabus-autumn2018.html' },
    { title: 'scikit-learn user guide: Linear models', url: 'https://scikit-learn.org/stable/modules/linear_model.html' },
  ],

  build(s) {
    const { u } = s;
    const yLast = s.slider('outlier', { label: 'Move the last point (salary at 8 years)', min: 1, max: 9.5, step: 0.5, value: 6 });
    const ys = YS.slice(0, N - 1).concat(yLast);

    // ---- the real arithmetic
    const xm = u.mean(XS), ym = u.mean(ys);
    const sxx = u.sum(XS.map((x) => (x - xm) ** 2));
    const sxy = u.sum(XS.map((x, i) => (x - xm) * (ys[i] - ym)));
    const sst = u.sum(ys.map((y) => (y - ym) ** 2));
    const wBest = sxy / sxx;
    const bOf = (w) => ym - w * xm;                         // every line here passes through (x̄, ȳ)
    const pred = (w, x) => bOf(w) + w * x;
    const mse = (w) => u.mean(XS.map((x, i) => (pred(w, x) - ys[i]) ** 2));
    const bBest = bOf(wBest);
    const ssr = mse(wBest) * N;
    const r2 = 1 - ssr / sst;
    const rmse = Math.sqrt(mse(wBest));
    const wHalf = wBest / 2, wSteep = wBest * 1.7;
    const worst = XS.map((x, i) => Math.abs(pred(wBest, x) - ys[i]));
    const iWorst = worst.indexOf(Math.max(...worst));
    const xNew = 9, yNew = pred(wBest, xNew);
    const f2 = (v) => v.toFixed(2);

    // ---- layout: data on the left, model and loss on the right
    const WR = [-0.3, 1.5];
    const mseTop = Math.max(mse(0), mse(WR[1]), 0.5) * 1.08;
    const lineOf = (w) => [[0, pred(w, 0)], [10, pred(w, 10)]];
    const resid = (w, on) => XS.map((x, i) => ({ x1: x, y1: ys[i], x2: x, y2: on ? pred(w, x) : ys[i], tone: 'rose', width: 2.5, opacity: on ? 1 : 0 }));
    const squares = (w, on) => XS.map((x, i) => {
      const r = Math.abs(pred(w, x) - ys[i]) * (on ? 1 : 0);
      return { x0: x, y0: ys[i], x1: x + (x < xm ? r : -r), y1: on ? pred(w, x) : ys[i], tone: 'rose', opacity: on ? 1.6 : 0 };
    });
    const base = (o) => ({ x1: 0, y1: ym, x2: 10, y2: ym, tone: 'muted', width: 2, dashed: true, opacity: o });

    const data = s.plot({
      x: 277, y: 280, w: 514, h: 520, xRange: [0, 10], yRange: [0, 10], xLabel: 'years of experience', yLabel: 'salary (£10k)', title: 'training data',
      regions: squares(0, false),
      series: [{ points: lineOf(0), tone: 'violet', width: 3.5, opacity: 0 }],
      lines: [...resid(0, false), base(0)],
      points: XS.map((x, i) => ({ x, y: ys[i], tone: 'blue', r: 6.5 })),
      marks: [{ x: xNew, y: u.clamp(yNew, 0, 10), tone: 'green', r: 8, label: '', opacity: 0 }, { x: XS[N - 1], y: yLast, tone: 'amber', r: 8, label: '', opacity: 0 }],
    });
    const code = s.code({
      x: 767, y: 90, w: 426, title: 'model, loss, closed-form fit', opacity: 0,
      lines: ['ŷ = w·x + b', 'MSE = mean( (ŷ − y)² )', 'w = Σ(x − x̄)(y − ȳ) / Σ(x − x̄)²', 'b = ȳ − w·x̄'],
    });
    const rW = s.number({ x: 560, y: 190, anchor: 'start', value: 0, prefix: 'w   = ', digits: 3, size: 17, tone: 'violet', opacity: 0 });
    const rB = s.number({ x: 560, y: 220, anchor: 'start', value: ym, prefix: 'b   = ', digits: 3, size: 17, tone: 'violet', opacity: 0 });
    const rM = s.number({ x: 775, y: 190, anchor: 'start', value: mse(0), prefix: 'MSE = ', digits: 3, size: 17, tone: 'rose', opacity: 0 });
    const rR = s.number({ x: 775, y: 220, anchor: 'start', value: 0, prefix: 'R²  = ', digits: 3, size: 17, tone: 'green', opacity: 0 });
    const bowl = s.plot({
      x: 767, y: 395, w: 426, h: 290, xRange: WR, yRange: [0, mseTop], xLabel: 'slope w', yLabel: 'MSE', title: 'loss for every slope', opacity: 0,
      series: [{ points: u.sample(mse, WR[0], WR[1], 50), tone: 'rose', width: 3 }],
      marks: [{ x: 0, y: mse(0), tone: 'amber', r: 8, label: '' }],
    });

    const setLine = (w, { res = true, sq = true, baseline = 0 } = {}) => {
      data.set({ series: [{ points: lineOf(w), tone: 'violet', width: 3.5, opacity: 1 }], lines: [...resid(w, res), base(baseline)], regions: squares(w, sq) });
      rW.set({ value: w }); rB.set({ value: bOf(w) }); rM.set({ value: mse(w) });
      bowl.set({ marks: [{ x: u.clamp(w, WR[0], WR[1]), y: Math.min(mse(w), mseTop), tone: 'amber', r: 8, label: `w = ${f2(w)}` }] });
    };

    s.step('Eight people, two numbers', 'Each dot is one person: years of experience and salary. The task is to predict salary for someone new. The dots roughly follow a line, so the model will be a line.', () => {
      code.set({ opacity: 1, hl: [0] });
    });

    s.step('Baseline: predict the mean', `The simplest model ignores experience and always predicts the average salary, ȳ = ${f2(ym)}. That is a flat line: slope w = 0, intercept b = ${f2(ym)}.`, () => {
      setLine(0, { res: false, sq: false });
      code.set({ opacity: 1, hl: [0] });
      s.show(rW, rB);
    });

    s.step('Measure the misses', 'A residual is the vertical gap between a prediction and the true value. Some are positive, some negative. Added up as they are, they would cancel out.', () => {
      setLine(0, { res: true, sq: false });
    });

    s.step('Square, then average', `Squaring makes every miss positive and makes big misses count far more. Each square's area is one squared residual. Their average is the mean squared error: ${f2(mse(0))}.`, () => {
      setLine(0);
      code.set({ hl: [1] });
      rM.show().pulse();
    });

    s.step('Tilt the line', `Pivot the line on the point of means and raise the slope to ${f2(wHalf)}. The squares shrink and the MSE falls from ${f2(mse(0))} to ${f2(mse(wHalf))}. The right-hand plot tracks the MSE for every slope.`, () => {
      setLine(wHalf);
      bowl.show();
    });

    s.step('Too steep', `Keep tilting to w = ${f2(wSteep)} and the line overshoots: the squares grow again and the MSE climbs back to ${f2(mse(wSteep))}. The loss is a bowl with exactly one lowest point.`, () => {
      setLine(wSteep);
    });

    s.step('The best slope', `The bottom of the bowl is at w = ${wBest.toFixed(3)}, where the MSE is ${mse(wBest).toFixed(3)}. No other straight line has a smaller total area of squares.`, () => {
      setLine(wBest);
    });

    s.step('No search needed', `Setting the slope of the bowl to zero gives a formula. Here w = ${f2(sxy)} / ${f2(sxx)} = ${wBest.toFixed(3)} and b = ${ym.toFixed(3)} − ${wBest.toFixed(3)} × ${xm} = ${bBest.toFixed(3)}. With many features this becomes the normal equations.`, () => {
      setLine(wBest, { sq: false });
      code.set({ hl: [2, 3] });
      rW.pulse(); rB.pulse();
    });

    s.step('How good is the fit', `Compare with the mean baseline (dashed). R² = 1 − ${f2(ssr)} / ${f2(sst)} = ${f2(r2)}: the line removes ${(r2 * 100).toFixed(0)}% of the baseline's squared error. RMSE = ${f2(rmse)}, a typical miss of about £${(rmse * 10).toFixed(1)}k.`, () => {
      setLine(wBest, { sq: false, baseline: 1 });
      code.set({ hl: [] });
      rR.set({ opacity: 1, value: r2 }).pulse();
    });

    s.step('Predict', `For someone with ${xNew} years of experience: ŷ = ${wBest.toFixed(3)} × ${xNew} + ${bBest.toFixed(3)} = ${f2(yNew)}, about £${(yNew * 10).toFixed(0)}k. Each extra year adds w = ${f2(wBest)}, about £${(wBest * 10).toFixed(1)}k.`, () => {
      setLine(wBest, { res: false, sq: false });
      code.set({ hl: [0] });
      data.set({ marks: [{ x: xNew, y: u.clamp(yNew, 0, 10), tone: 'green', r: 8, label: `ŷ = ${f2(yNew)}`, opacity: 1 }, { x: XS[N - 1], y: yLast, tone: 'amber', r: 8, label: '', opacity: 0 }] });
    });

    s.step('One line, least squares', `The fit minimises squared error, so far-off points pull hardest: the largest residual here is ${f2(worst[iWorst])}, at ${XS[iWorst]} years. Drag the slider to move the amber point and watch the line and R² follow it.`, () => {
      setLine(wBest);
      data.set({ marks: [{ x: xNew, y: u.clamp(yNew, 0, 10), tone: 'green', r: 8, label: `ŷ = ${f2(yNew)}`, opacity: 1 }, { x: XS[N - 1], y: yLast, tone: 'amber', r: 8, label: 'slider point', opacity: 1 }] });
      code.set({ hl: [0, 1] });
    });
  },
};
