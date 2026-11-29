// Feature scaling: eight customers, two features in very different units, and a nearest-neighbour distance.
const AGE = [22, 25, 35, 38, 45, 51, 60, 28];
const INCOME = [28000, 61000, 57000, 75000, 40000, 96000, 50500, 33000];
const QUERY = [30, 50000];
const A = 2, B = 6, OUT = 5; // A: close on both features. B: same income, 30 years older. OUT: the row that becomes an outlier.
const SCALERS = ['standardise (z-score)', 'min-max', 'robust'];

const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const pstd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / a.length); }; // population std, as StandardScaler
const quantile = (a, q) => { const b = [...a].sort((x, y) => x - y); const h = (b.length - 1) * q, lo = Math.floor(h); return b[lo] + (h - lo) * ((b[Math.min(lo + 1, b.length - 1)]) - b[lo]); }; // linear interpolation, the NumPy default
const money = (v) => Math.round(v).toLocaleString('en-US');
const sig = (v) => (Math.abs(v) >= 100 ? money(v) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2));

export default {
  id: 'feature-scaling',
  title: 'Feature scaling',
  tagline: 'Put every feature on a comparable scale, so that none dominates a distance or a gradient just by having big numbers.',

  mechanism: [
    {
      h: 'The problem: units leak into the maths',
      p: [
        'Many algorithms combine features arithmetically. A distance adds up squared differences across features. A linear model adds up weight times value. Neither knows that one column is in years and another in pounds.',
        'If income differs by thousands and age by tens, the squared income difference is millions of times larger, and age is ignored. Change the unit of income from pounds to thousands of pounds and the model\'s answers change, which is a sign that something is wrong.',
      ],
      formula: 'd(a, b) = √( (age_a − age_b)² + (income_a − income_b)² )',
    },
    {
      h: 'Three ways to rescale a column',
      p: [
        'Standardisation subtracts the column mean and divides by its standard deviation, giving mean 0 and standard deviation 1. Min-max scaling subtracts the minimum and divides by the range, giving values between 0 and 1. Robust scaling subtracts the median and divides by the interquartile range (the width of the middle half of the data).',
        'All three are a shift and a stretch of one column at a time. They do not change the shape of the distribution or the order of the values. They differ in which statistics set the stretch, and therefore in how one extreme value affects everything else: a single outlier sets the min-max range and inflates the standard deviation, but hardly moves the median or the quartiles.',
      ],
      formula: 'z = (x − μ) / σ        x′ = (x − min) / (max − min)        x′ = (x − median) / IQR',
    },
    {
      h: 'Who needs it and who does not',
      p: [
        'Anything built on distances needs it: k-nearest neighbours, k-means, support vector machines with distance-based kernels, and PCA, which looks for directions of largest variance. Anything trained by gradient descent benefits, because unequal scales make the loss surface a long narrow valley that is slow to descend. Any model with an L1 or L2 penalty needs it, because the penalty treats all weights alike and a weight\'s size depends on its feature\'s unit.',
        'Decision trees and the forests and boosted ensembles built from them do not. A split asks only whether a value is above a threshold, so any rescaling that keeps the order of values gives the same tree.',
      ],
    },
    {
      h: 'A scaler is fitted, then reused',
      p: [
        'The mean, standard deviation, minimum or quartiles are learned from the training rows. The same numbers are then applied to validation rows, test rows and every request in production. Recomputing them on new data would give each batch its own coordinate system, and computing them on all data before splitting leaks information from the test set.',
      ],
    },
  ],

  toolsNote: 'Every scaler below is two steps: fit stores a few statistics per column, transform applies the shift and the stretch.',
  tools: [
    { name: 'scikit-learn StandardScaler', kind: 'transformer', note: 'fit stores each column\'s mean and standard deviation; transform computes (x − mean) / std.' },
    { name: 'scikit-learn MinMaxScaler', kind: 'transformer', note: 'fit stores each column\'s minimum and maximum; transform maps that range onto [0, 1] or another range you choose.' },
    { name: 'scikit-learn RobustScaler', kind: 'transformer', note: 'fit stores the median and the 25th and 75th percentiles; transform computes (x − median) / IQR.' },
    { name: 'scikit-learn Pipeline', kind: 'composition', note: 'Chains the scaler and the model so that fit learns the statistics from training rows only, including inside every cross-validation fold.' },
    { name: 'Keras Normalization layer', kind: 'layer', note: 'adapt() computes mean and variance from a dataset; the layer then standardises inputs inside the model, so the statistics ship with it.' },
    { name: 'Spark MLlib scalers', kind: 'distributed', note: 'StandardScaler and MinMaxScaler compute the same kind of statistics in one pass over a distributed table. By default its StandardScaler divides by the n − 1 standard deviation and does not subtract the mean unless withMean is set.' },
    { name: 'Feast · Databricks Feature Store', kind: 'feature store', note: 'Serve the same feature transformation to training jobs and to the live service, so both see identically scaled values.' },
  ],

  pipeline: {
    stages: ['Clean', 'Split', 'Fit scaler on train', 'Transform all splits', 'Train model', 'Serve with same scaler'],
    active: 2,
    note: 'Scaling sits after the split and before the model. The fitted statistics are part of the model artefact and travel with it to production.',
  },

  pitfalls: [
    '"Normalisation" is ambiguous. It can mean min-max scaling, z-scoring, or scaling each row to unit length. Name the formula.',
    'Fitting the scaler on all the data before splitting. The test rows have then shaped the training features. Fit on the training split only.',
    'Using min-max scaling on a column with outliers. One extreme value sets the range and squeezes every ordinary value into a sliver.',
    'Forgetting the scaler at inference time. A model trained on scaled inputs and served raw ones will give confident nonsense.',
    'Assuming scaling makes data normally distributed. It shifts and stretches; a skewed column stays skewed.',
  ],

  takeaways: [
    'Scaling is a per-column shift and stretch that removes the effect of units.',
    'Distance-based, gradient-trained and regularised models need it; tree-based models do not.',
    'Standardise by default, min-max when you need a fixed range, robust scaling when there are outliers.',
    'Fit the scaler on training data and reuse the same numbers everywhere.',
  ],

  sources: [
    { title: 'scikit-learn user guide: Preprocessing data', url: 'https://scikit-learn.org/stable/modules/preprocessing.html' },
    { title: 'scikit-learn example: Compare the effect of different scalers on data with outliers', url: 'https://scikit-learn.org/stable/auto_examples/preprocessing/plot_all_scaling.html' },
    { title: 'Google Machine Learning Crash Course: Numerical data, normalization', url: 'https://developers.google.com/machine-learning/crash-course/numerical-data/normalization' },
    { title: 'Chip Huyen, "Designing Machine Learning Systems" (2022), ch. 5: Feature engineering', url: 'https://github.com/chiphuyen/dmls-book' },
  ],

  build(s) {
    const { u } = s;
    const scaler = s.select('scaler', { label: 'Scaler', options: SCALERS, value: SCALERS[0] });
    const outlier = s.toggle('outlier', { label: 'One income is 400,000', value: false });
    const kind = SCALERS.indexOf(scaler); // 0 z, 1 min-max, 2 robust
    const name = ['standardisation', 'min-max scaling', 'robust scaling'][kind];

    // ---- the real arithmetic
    const fitCol = (col) => (kind === 0 ? [mean(col), pstd(col)] : kind === 1 ? [Math.min(...col), Math.max(...col) - Math.min(...col)] : [quantile(col, 0.5), quantile(col, 0.75) - quantile(col, 0.25)]);
    const run = (withOutlier) => {
      const inc = INCOME.map((v, i) => (withOutlier && i === OUT ? 400000 : v));
      const fa = fitCol(AGE), fi = fitCol(inc);
      const tr = ([a, m]) => [(a - fa[0]) / fa[1], (m - fi[0]) / fi[1]];
      const pts = AGE.map((a, i) => tr([a, inc[i]]));
      const q = tr(QUERY);
      const others = pts.filter((_, i) => i !== OUT).map((p) => p[1]);
      return { inc, fa, fi, pts, q, dist: pts.map((p) => Math.hypot(p[0] - q[0], p[1] - q[1])), span7: Math.max(...others) - Math.min(...others) };
    };
    const R = run(outlier), R0 = run(false);
    const rawD = AGE.map((a, i) => Math.hypot(a - QUERY[0], R.inc[i] - QUERY[1]));
    const sq = (i) => [(AGE[i] - QUERY[0]) ** 2, (R.inc[i] - QUERY[1]) ** 2];
    const sqS = (i) => [(R.pts[i][0] - R.q[0]) ** 2, (R.pts[i][1] - R.q[1]) ** 2];
    const near = R.dist.indexOf(Math.min(...R.dist));
    const statNames = [['μ', 'σ'], ['min', 'range'], ['median', 'IQR']][kind];
    const formula = ['z = (x − μ) / σ', "x' = (x − min) / range", "x' = (x − median) / IQR"][kind];

    // ---- plot (left): three coordinate systems for the same nine points
    const yTop = outlier ? 420000 : 110000;
    const rawView = { xRange: [15, 65], yRange: [0, yTop], xLabel: 'age (years)', yLabel: 'income (pounds a year)', title: 'eight customers and one new one' };
    const sameView = { xRange: [-yTop / 2, yTop / 2], yRange: [0, yTop], xLabel: 'age, drawn in the same units as income', yLabel: 'income (pounds a year)', title: 'what a distance calculation sees' };
    const vis = [...R.pts.filter((_, i) => !(outlier && i === OUT)), R.q].flat();
    const lo = Math.floor(Math.min(...vis) * 2 - 0.6) / 2, hi = Math.ceil(Math.max(...vis) * 2 + 0.6) / 2;
    const clipped = outlier && R.pts[OUT][1] > hi;
    const scaledView = { xRange: [lo, hi], yRange: [lo, hi], xLabel: 'age, scaled', yLabel: 'income, scaled', title: `after ${name}${clipped ? ' · the outlier is off the top of the chart' : ''}` };
    const geom = (coords, q, { labels = true, lines = false } = {}) => ({
      points: coords.map((p, i) => ({ x: p[0], y: p[1], tone: 'blue', r: i === A || i === B ? 0.1 : 6, opacity: i === A || i === B ? 0 : 1 })),
      marks: [
        { x: coords[A][0], y: coords[A][1], tone: 'teal', r: 8, label: labels ? 'A' : '', opacity: 1 },
        { x: coords[B][0], y: coords[B][1], tone: 'violet', r: 8, label: labels ? 'B' : '', opacity: 1 },
        { x: q[0], y: q[1], tone: 'amber', r: 9, label: labels ? 'new' : '', opacity: 1 },
      ],
      lines: [A, B].map((i) => ({ x1: q[0], y1: q[1], x2: coords[i][0], y2: coords[i][1], tone: i === A ? 'teal' : 'violet', width: 2.5, opacity: lines ? 1 : 0 })),
    });
    const rawPts = AGE.map((a, i) => [a, R.inc[i]]);
    const plot = s.plot({ x: 290, y: 280, w: 540, h: 520, ...rawView, ...geom(rawPts, QUERY) });

    // ---- right-hand panels
    const dist = s.bars({ x: 790, y: 92, w: 372, h: 128, horizontal: true, labelW: 62, labels: ['to A', 'to B'], values: [0, 0], max: Math.max(rawD[A], rawD[B]) * 1.05, digits: 1, tone: 'teal', hlTone: 'amber', title: 'distance from the new customer', opacity: 0 });
    const contrib = s.bars({ x: 790, y: 242, w: 372, h: 128, horizontal: true, labelW: 110, labels: ['age diff²', 'income diff²'], values: [0, 0], max: u.sum(sq(A)), digits: 0, tone: 'rose', title: 'what the squared distance to A is made of', opacity: 0 });
    const code = s.code({
      x: 790, y: 442, w: 372, title: `fit: ${name}`, opacity: 0,
      lines: [formula, `age     ${statNames[0]} = ${sig(R.fa[0])}   ${statNames[1]} = ${sig(R.fa[1])}`, `income  ${statNames[0]} = ${sig(R.fi[0])}   ${statNames[1]} = ${sig(R.fi[1])}`, `new row → (${R.q[0].toFixed(2)}, ${R.q[1].toFixed(2)})`],
    });
    const sInc = R.pts.map((p) => p[1]);
    const sLo = Math.min(...sInc, 0), sHi = Math.max(...sInc, 1);
    const strip = s.plot({
      x: 790, y: 170, w: 372, h: 250, xRange: [sLo - (sHi - sLo) * 0.08, sHi + (sHi - sLo) * 0.08], yRange: [0, 8], xLabel: 'scaled income', yLabel: 'training row', title: 'the income column after scaling', opacity: 0,
      points: sInc.map((v, i) => ({ x: v, y: i + 0.5, tone: outlier && i === OUT ? 'rose' : 'blue', r: 8, opacity: 0.9 })),
    });
    const intro = s.text({ x: 790, y: 250, size: 21, tone: 'muted', text: `age: ${Math.min(...AGE)} to ${Math.max(...AGE)}\nincome: ${money(Math.min(...R.inc))} to ${money(Math.max(...R.inc))}\n\nThe same customers,\ntwo very different sizes of number.` });
    const needs = s.text({ x: 612, y: 130, anchor: 'start', size: 17, weight: 600, tone: 'teal', opacity: 0, text: 'Scale these\nk-nearest neighbours, k-means, SVM, PCA\nlinear models with a penalty\nneural networks' });
    const noNeed = s.text({ x: 612, y: 280, anchor: 'start', size: 17, weight: 600, tone: 'muted', opacity: 0, text: 'No need for these\ndecision trees, random forests,\ngradient-boosted trees: a split only\nasks whether x is above a threshold' });

    s.step('Two features, two units', `Eight customers described by age and yearly income, and one new customer (amber). Age runs from ${Math.min(...AGE)} to ${Math.max(...AGE)}. Income runs from ${money(Math.min(...R.inc))} to ${money(Math.max(...R.inc))}. The chart gives each axis its own scale; an algorithm will not.`, () => {});

    s.step('Measure a distance', `A nearest-neighbour model finds the customers most like the new one. To A: √(${AGE[A] - QUERY[0]}² + ${money(R.inc[A] - QUERY[1])}²) = ${money(rawD[A])}. To B: √(${AGE[B] - QUERY[0]}² + ${money(R.inc[B] - QUERY[1])}²) = ${rawD[B].toFixed(1)}. B, thirty years older, counts as far closer.`, () => {
      intro.hide();
      plot.set(geom(rawPts, QUERY, { lines: true }));
      dist.set({ opacity: 1, values: [rawD[A], rawD[B]], hl: rawD[A] < rawD[B] ? 0 : 1 });
    });

    s.step('One feature decides', `The squared distance to A is ${sq(A)[0]} from age plus ${money(sq(A)[1])} from income. Age contributes ${(100 * sq(A)[0] / u.sum(sq(A))).toFixed(5)}% of the total. The model is, in effect, looking at income alone.`, () => {
      contrib.set({ opacity: 1, values: sq(A) });
    });

    s.step('What the algorithm sees', 'Draw age in the same units as income and the whole age range collapses into a line a few pixels wide. In this picture, two people are neighbours if their incomes are close, whatever their ages.', () => {
      plot.set({ ...sameView, ...geom(rawPts, QUERY, { labels: false }) });
    });

    s.step('Fit a scaler', kind === 0
      ? `Standardisation learns each column's mean μ and standard deviation σ from the training rows. For age μ = ${sig(R.fa[0])} and σ = ${sig(R.fa[1])}; for income μ = ${sig(R.fi[0])} and σ = ${sig(R.fi[1])}.`
      : kind === 1
        ? `Min-max scaling learns each column's minimum and range from the training rows. For age the minimum is ${sig(R.fa[0])} and the range ${sig(R.fa[1])}; for income ${sig(R.fi[0])} and ${sig(R.fi[1])}.`
        : `Robust scaling learns each column's median and interquartile range (the width of the middle half) from the training rows. For age ${sig(R.fa[0])} and ${sig(R.fa[1])}; for income ${sig(R.fi[0])} and ${sig(R.fi[1])}.`, () => {
      code.set({ opacity: 1, hl: [1, 2] });
    });

    s.step('Transform every value', `Each value is shifted and stretched by its own column's numbers: ${formula.replace("x'", 'x′')}. The new customer becomes (${R.q[0].toFixed(2)}, ${R.q[1].toFixed(2)}). ${R.span7 / R0.span7 < 0.6 ? 'Both axes now share a scale, but the one extreme income has flattened all the others.' : 'Both axes now use the same scale and the points spread out in both directions.'}`, () => {
      plot.set({ ...scaledView, ...geom(R.pts, R.q) });
      code.set({ hl: [0, 3] });
      dist.set({ opacity: 0.3 });
      contrib.set({ opacity: 0.3 });
    });

    s.step('Measure again', `Scaled distances: ${R.dist[A].toFixed(2)} to A and ${R.dist[B].toFixed(2)} to B. ${near === A ? 'A, similar in both age and income, is now the nearest of the eight.' : `The nearest of the eight is now the ${AGE[near]}-year-old on ${money(R.inc[near])}${outlier ? ': the outlier squeezed income so hard that age dominates instead' : ''}.`} Age makes up ${(100 * sqS(A)[0] / u.sum(sqS(A))).toFixed(0)}% of the squared distance to A.`, () => {
      plot.set(geom(R.pts, R.q, { lines: true }));
      code.set({ hl: [] });
      dist.set({ opacity: 1, values: [R.dist[A], R.dist[B]], max: Math.max(R.dist[A], R.dist[B]) * 1.05, digits: 2, hl: R.dist[A] < R.dist[B] ? 0 : 1 });
      contrib.set({ opacity: 1, values: sqS(A), max: u.sum(sqS(A)), digits: 3 });
    });

    s.step('Outliers set the stretch', outlier
      ? `One training income is now 400,000. Under ${name} the other seven incomes span ${R.span7.toFixed(2)} units; without the outlier they spanned ${R0.span7.toFixed(2)}. ${R.span7 / R0.span7 < 0.6 ? 'One row has squeezed all the ordinary variation into a sliver.' : `The median and the quartiles ${R.span7 === R0.span7 ? 'did not move' : 'hardly moved'}, so the ordinary rows keep their spread.`}`
      : `Here is the income column alone after ${name}. The eight values run from ${Math.min(...sInc).toFixed(2)} to ${Math.max(...sInc).toFixed(2)}. Switch on the 400,000 income to see what one extreme row does to this scaler.`, () => {
      dist.hide(); contrib.hide();
      strip.show();
    });

    s.step('Fit on training rows only', `The new customer was transformed with numbers learned from the eight training rows, not recomputed with the new row included. The same stored numbers are used for validation, test and every live request.`, () => {
      code.set({ hl: [3] });
      plot.set(geom(R.pts, R.q, { lines: false }));
    });

    s.step('Who needs scaling', 'Models that measure distances, follow gradients or penalise weight size depend on feature scale. Tree models do not: any rescaling that keeps the order of values gives the same splits.', () => {
      strip.hide();
      needs.show(); noNeed.show();
      code.set({ hl: [] });
    });
  },
};
