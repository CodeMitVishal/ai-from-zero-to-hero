// PCA on ten 2-D points: centre, covariance, the direction of greatest variance, eigenvectors, projection, SVD.
// Chosen so that the variances and the covariance come out as exact two-decimal numbers (5.00, 3.44, 3.10).
const RAW = [[1.9, 2.6], [3.0, 1.6], [3.4, 3.9], [4.5, 3.1], [5.1, 5.2], [5.7, 4.1], [6.6, 6.2], [7.2, 4.9], [7.8, 7.0], [8.8, 6.4]];
const N = RAW.length;

export default {
  id: 'pca',
  title: 'Principal component analysis',
  tagline: 'Rotate the data to the directions where it varies most, then keep the first few and drop the rest.',

  mechanism: [
    {
      h: 'Fewer numbers, most of the information',
      p: [
        'Real tables often have many columns that move together. If two features rise and fall in step, storing both is partly redundant: one well-chosen combination of them would carry nearly the same information.',
        'Principal component analysis (PCA) finds such combinations. It looks for new axes, the principal components, that are straight-line directions in the original feature space, at right angles to each other, ordered by how much the data varies along them. Keeping the first few gives a smaller description of each row with as little loss as a linear method allows.',
      ],
    },
    {
      h: 'Centre, then measure covariance',
      p: [
        'First subtract each column\'s mean, so the cloud of points is centred on the origin. PCA is about spread around the centre.',
        'Then compute the covariance matrix. Its diagonal holds the variance of each feature, and each off-diagonal entry says how strongly two features vary together. The variance of the data along any unit direction u is the single number uᵀCu.',
      ],
      formula: 'C = XᵀX / (n − 1)          variance along u = uᵀ C u',
    },
    {
      h: 'Eigenvectors are the components',
      p: [
        'The direction that maximises uᵀCu is the eigenvector of C with the largest eigenvalue, and that eigenvalue is the variance along it. The next component is the eigenvector with the next largest eigenvalue, and so on. Because C is symmetric the eigenvectors are perpendicular.',
        'The eigenvalues add up to the total variance, so each one divided by the total is the share of variance that component explains. To reduce dimension, sort by eigenvalue, keep the top k eigenvectors, and take each row\'s dot product with them. Those k numbers are the row\'s scores.',
      ],
      formula: 'C·vᵢ = λᵢ·vᵢ          explained variance ratio = λᵢ / Σ λ          scores Z = X·V_k',
    },
    {
      h: 'In practice: the SVD',
      p: [
        'Libraries often skip the covariance matrix and compute the singular value decomposition of the centred data directly, X = UΣVᵀ. The columns of V are the same principal components, and each squared singular value divided by n − 1 is the corresponding eigenvalue. This route is numerically more accurate and works when there are more columns than rows. For tables with many rows and few columns, eigendecomposing the small covariance matrix is faster, and some libraries then do exactly that.',
        'PCA is linear and unsupervised. It knows nothing about any target you may want to predict, and it cannot unroll curved structure.',
      ],
      formula: 'X = U Σ Vᵀ          λᵢ = σᵢ² / (n − 1)',
    },
  ],

  toolsNote: 'All of these compute the same decomposition. They differ in whether they centre the data for you, and in how they cope with data too large for one exact SVD.',
  tools: [
    { name: 'scikit-learn PCA', kind: 'library', note: 'Centres the data (it does not scale it), then picks a solver from the shape of the input: an eigendecomposition of the covariance matrix for many rows and few columns, a randomised SVD for large inputs when few components are wanted, otherwise a full SVD. explained_variance_ratio_ holds each component\'s share.' },
    { name: 'scikit-learn TruncatedSVD', kind: 'library', note: 'Computes the top singular vectors without centring, so it can work on large sparse matrices such as word counts, where centring would destroy the sparsity.' },
    { name: 'scikit-learn IncrementalPCA', kind: 'library', note: 'Fits the components from mini-batches, for data that does not fit in memory.' },
    { name: 'NumPy', kind: 'library', note: 'np.linalg.svd on the centred matrix, or np.linalg.eigh on the covariance matrix, are the two routes shown in this lesson.' },
    { name: 'Spark MLlib / RAPIDS cuML', kind: 'distributed / GPU', note: 'The same decomposition computed across a cluster or on a GPU for very large tables.' },
    { name: 'umap-learn / openTSNE', kind: 'library', note: 'Non-linear alternatives used for 2-D pictures of high-dimensional data. They keep neighbours together but do not preserve overall distances, so read their plots with care.' },
  ],

  pipeline: {
    stages: ['Numeric features', 'Centre and standardise', 'Covariance or SVD', 'Sort components by variance', 'Keep top k', 'Project: fewer columns'],
    active: 2,
    note: 'PCA is a feature-preparation step. It is fitted on the training data only, and the same means and components are then applied to validation, test and live data.',
  },

  pitfalls: [
    'Forgetting to standardise. PCA chases variance, and variance depends on units: a feature measured in grams will dominate one measured in kilograms. Unless the features share a unit, scale them first.',
    'Assuming high variance means useful. PCA never sees the target. The direction that best predicts it can be a low-variance one that PCA would throw away.',
    'Fitting on all the data. Computing the means and components before splitting leaks information from the test set.',
    'Reading components as real-world factors. Each is a blend of all the original features and its sign is arbitrary.',
    'Using it on curved structure. PCA can only rotate and drop axes; it cannot straighten a spiral.',
  ],

  takeaways: [
    'PCA finds perpendicular directions ordered by how much the centred data varies along them.',
    'Those directions are the eigenvectors of the covariance matrix; the eigenvalues are the variances.',
    'Keeping the top k components gives the best k-dimensional linear summary, and the eigenvalues tell you how much variance was kept.',
    'Libraries usually compute it through the SVD of the centred data, and features usually need standardising first.',
  ],

  sources: [
    { title: 'Shlens, "A Tutorial on Principal Component Analysis" (2014)', url: 'https://arxiv.org/abs/1404.1100' },
    { title: 'Jolliffe and Cadima, "Principal component analysis: a review and recent developments" (2016)', url: 'https://doi.org/10.1098/rsta.2015.0202' },
    { title: 'scikit-learn user guide: Decomposing signals in components, PCA', url: 'https://scikit-learn.org/stable/modules/decomposition.html#pca' },
    { title: 'James, Witten, Hastie, Tibshirani, "An Introduction to Statistical Learning", ch. 12: Unsupervised learning', url: 'https://www.statlearning.com/' },
  ],

  build(s) {
    const { u } = s;
    const deg = s.slider('angle', { label: 'Direction to try (degrees)', min: 0, max: 175, step: 5, value: 20 });

    // ---- the real arithmetic
    const mean = [u.mean(RAW.map((p) => p[0])), u.mean(RAW.map((p) => p[1]))];
    const X = RAW.map((p) => [p[0] - mean[0], p[1] - mean[1]]);
    const cov = (i, j) => u.sum(X.map((p) => p[i] * p[j])) / (N - 1);
    const a = cov(0, 0), b = cov(0, 1), d = cov(1, 1);
    const half = Math.sqrt(((a - d) / 2) ** 2 + b * b);
    const l1 = (a + d) / 2 + half, l2 = (a + d) / 2 - half;
    const unit = (v) => { const n = Math.hypot(v[0], v[1]); const sgn = v[0] < 0 ? -1 : 1; return [(sgn * v[0]) / n, (sgn * v[1]) / n]; };
    const v1 = unit([b, l1 - a]);
    const v2 = [-v1[1], v1[0]];
    const ang1 = (Math.atan2(v1[1], v1[0]) * 180) / Math.PI;
    const ang2 = ang1 + 90;
    const dir = (t) => [Math.cos((t * Math.PI) / 180), Math.sin((t * Math.PI) / 180)];
    const varAlong = (w) => a * w[0] * w[0] + 2 * b * w[0] * w[1] + d * w[1] * w[1];
    const ut = dir(deg);
    const vTry = varAlong(ut);
    const proj = (p, w) => { const z = p[0] * w[0] + p[1] * w[1]; return [z * w[0], z * w[1]]; };
    const scores = X.map((p) => u.dot(p, v1));
    const lost = u.sum(X.map((p) => u.dot(p, v2) ** 2));
    const sig = [Math.sqrt(u.sum(X.map((p) => u.dot(p, v1) ** 2))), Math.sqrt(u.sum(X.map((p) => u.dot(p, v2) ** 2)))];
    const share = [l1 / (l1 + l2), l2 / (l1 + l2)];
    const f2 = (v) => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2);
    const vec = (v) => `(${f2(v[0])}, ${f2(v[1])})`;

    // ---- left: the data
    const WIDE = [-4.5, 9.5], ZOOM = [-4.5, 4.5];
    const through = (w, style) => ({ x1: -20 * w[0], y1: -20 * w[1], x2: 20 * w[0], y2: 20 * w[1], ...style });
    const axes = [{ x1: -20, y1: 0, x2: 20, y2: 0, tone: 'muted', width: 1.5 }, { x1: 0, y1: -20, x2: 0, y2: 20, tone: 'muted', width: 1.5 }];
    const lineSet = ({ tryOn = 0, tryDir = ut, pc1 = 0, pc2 = 0, links = null, linkTone = 'amber' } = {}) => [
      ...axes,
      through(tryDir, { tone: 'amber', width: 3, opacity: tryOn }),
      through(v1, { tone: 'violet', width: 3.5, opacity: pc1 }),
      through(v2, { tone: 'teal', width: 3, opacity: pc2 }),
      ...X.map((p, i) => (links ? { x1: links.from[i][0], y1: links.from[i][1], x2: links.to[i][0], y2: links.to[i][1], tone: linkTone, width: 1.6, opacity: 0.8 } : { x1: p[0], y1: p[1], x2: p[0], y2: p[1], tone: linkTone, width: 1.6, opacity: 0 })),
    ];
    const ptSet = (main, extra = null, extraStyle = {}) => [
      ...main.map((p) => ({ x: p[0], y: p[1], tone: 'blue', r: 7 })),
      ...main.map((p, i) => ({ x: (extra || main)[i][0], y: (extra || main)[i][1], tone: 'amber', r: 4.5, opacity: extra ? 1 : 0, ...extraStyle })),
    ];
    const onTry = X.map((p) => proj(p, ut)), onPc1 = X.map((p) => proj(p, v1));
    const cloud = s.plot({
      x: 277, y: 280, w: 514, h: 520, xRange: WIDE, yRange: WIDE, xLabel: 'feature x₁', yLabel: 'feature x₂', title: 'ten rows, two features',
      lines: lineSet(), points: ptSet(RAW),
      marks: [{ x: mean[0], y: mean[1], tone: 'amber', r: 8, label: `mean ${vec(mean)}` }],
    });

    // ---- right: recipe, covariance matrix, variance by direction, shares, SVD
    const recipe = s.code({
      x: 767, y: 280, w: 426, size: 16, title: 'PCA in five lines',
      lines: ['centre: subtract each column mean', 'covariance C = XᵀX / (n − 1)', 'eigenvectors of C = components', 'eigenvalues = variance along each', 'keep the top k, project onto them'],
    });
    const cmat = s.matrix({
      x: 642, y: 128, cell: 54, gap: 4, values: [[a, b], [b, d]], range: [0, Math.max(a, d) * 1.1], showValues: true, digits: 2, tone: 'blue',
      rowLabels: ['x₁', 'x₂'], colLabels: ['x₁', 'x₂'], title: 'covariance C', opacity: 0,
    });
    const t0 = s.text({ x: 720, y: 92, anchor: 'start', mono: true, size: 15, tone: 'ink', text: `total variance = ${f2(a + d)}`, opacity: 0 });
    const t1 = s.text({ x: 720, y: 128, anchor: 'start', mono: true, size: 15, tone: 'violet', text: `λ₁ = ${f2(l1)}  v₁ = ${vec(v1)}`, opacity: 0 });
    const t2 = s.text({ x: 720, y: 164, anchor: 'start', mono: true, size: 15, tone: 'teal', text: `λ₂ = ${f2(l2)}  v₂ = ${vec(v2)}`, opacity: 0 });
    const curveMarks = (tryOn, p1, p2) => [
      { x: deg, y: vTry, tone: 'amber', r: 8, label: tryOn ? `${deg}°: ${f2(vTry)}` : '', opacity: tryOn ? 1 : 0 },
      { x: ang1, y: l1, tone: 'violet', r: 8, label: p1 ? 'PC1' : '', opacity: p1 ? 1 : 0 },
      { x: ang2, y: l2, tone: 'teal', r: 8, label: p2 ? 'PC2' : '', opacity: p2 ? 1 : 0 },
    ];
    const curve = s.plot({
      x: 767, y: 377, w: 426, h: 326, xRange: [0, 180], yRange: [0, l1 * 1.18], xLabel: 'direction (degrees)', yLabel: 'variance of the projections', title: 'spread of the data along every direction', opacity: 0,
      series: [{ points: u.sample((t) => varAlong(dir(t)), 0, 180, 61), tone: 'rose', width: 3 }],
      marks: curveMarks(true, false, false),
    });
    const shares = s.bars({
      x: 767, y: 377, w: 426, h: 326, labels: ['PC1', 'PC2'], values: [0, 0], max: 1, digits: 3, tone: 'violet', hl: 1, hlTone: 'teal',
      title: 'share of total variance (explained variance ratio)', opacity: 0,
    });
    const svd = s.code({
      x: 767, y: 377, w: 426, title: 'the same result from the SVD of centred X', opacity: 0,
      lines: ['X = U Σ Vᵀ', `rows of Vᵀ: ${vec(v1)}  ${vec(v2)}`, `σ = (${f2(sig[0])}, ${f2(sig[1])})`, `σ² / (n − 1) = (${f2(sig[0] ** 2 / (N - 1))}, ${f2(sig[1] ** 2 / (N - 1))})`, `eigenvalues  = (${f2(l1)}, ${f2(l2)})`],
    });

    s.step('Two features that move together', `Ten rows measured on two features. When one is high the other tends to be high too, so the cloud is long and thin: most of what distinguishes the rows lies along one diagonal direction.`, () => {});

    s.step('Centre the data', `Subtract each feature's mean (${f2(mean[0])} and ${f2(mean[1])}) from every row. The cloud slides to the origin with its shape unchanged. PCA describes spread around the centre, so the centre is removed first.`, () => {
      cloud.set({ points: ptSet(X), marks: [{ x: 0, y: 0, tone: 'amber', r: 8, label: 'mean is now (0, 0)' }], title: 'centred data' });
      recipe.set({ hl: [0] });
    });

    s.step('Covariance matrix', `Summarise the spread in a 2 × 2 table. The diagonal holds each feature's variance, ${f2(a)} and ${f2(d)}. The off-diagonal ${f2(b)} is their covariance: positive, because they rise together.`, () => {
      cloud.set({ xRange: ZOOM, yRange: ZOOM, marks: [{ x: 0, y: 0, tone: 'amber', r: 8, label: '', opacity: 0 }] });
      recipe.set({ y: 377, hl: [1] });
      s.show(cmat, t0);
    });

    s.step('Try a direction', `Pick a direction, ${deg}° here, and drop every point straight onto it. The variance of those shadows measures how much of the spread this direction captures: ${f2(vTry)} of a total ${f2(a + d)}. The slider turns the line.`, () => {
      recipe.hide();
      curve.show();
      cloud.set({ lines: lineSet({ tryOn: 1, links: { from: X, to: onTry } }), points: ptSet(X, onTry) });
    });

    s.step('The direction of most variance', `Sweep the line through every angle and the variance peaks at ${ang1.toFixed(1)}°, where it is ${f2(l1)}. That direction is the first principal component. It is the eigenvector of C with the largest eigenvalue: C·v₁ = λ₁·v₁.`, () => {
      cloud.set({ lines: lineSet({ tryOn: 0, tryDir: v1, pc1: 1, links: { from: X, to: onPc1 }, linkTone: 'violet' }), points: ptSet(X, onPc1, { tone: 'violet' }) });
      curve.set({ marks: curveMarks(false, true, false) });
      t1.show();
      recipe.set({ hl: [2] });
    });

    s.step('The second component', `The next component must be at right angles to the first. In two dimensions only one direction is left, ${ang2.toFixed(1)}°, and it is where the variance is smallest: λ₂ = ${f2(l2)}. The two components are a rotated set of axes.`, () => {
      cloud.set({ lines: lineSet({ pc1: 1, pc2: 1 }), points: ptSet(X) });
      curve.set({ marks: curveMarks(false, true, true) });
      t2.show();
    });

    s.step('Eigenvalues are variances', `λ₁ + λ₂ = ${f2(l1)} + ${f2(l2)} = ${f2(l1 + l2)}, the total variance. So PC1 alone carries ${(share[0] * 100).toFixed(1)}% of it and PC2 the remaining ${(share[1] * 100).toFixed(1)}%. Rotating the axes lost nothing; it only reordered the variance.`, () => {
      curve.hide();
      shares.set({ opacity: 1, values: share });
    });

    s.step('Keep one, drop one', `Throw away PC2. Each row is now a single number, its position along PC1 (the first row's score is ${f2(scores[0])}). Two columns have become one, and ${(share[0] * 100).toFixed(1)}% of the variance is still there.`, () => {
      cloud.set({ lines: lineSet({ pc1: 1, pc2: 0.25 }), points: ptSet(onPc1) });
      shares.set({ hl: 0, hlTone: 'violet', tone: 'muted' });
    });

    s.step('What was lost', `The hollow dots are the original rows. The gap to each one's projection is what was dropped: squared and summed it is ${f2(lost)}, exactly (n − 1)·λ₂ = ${N - 1} × ${l2.toFixed(3)}. No other line through the centre leaves a smaller total.`, () => {
      cloud.set({ lines: lineSet({ pc1: 1, pc2: 0.25, links: { from: X, to: onPc1 }, linkTone: 'rose' }), points: ptSet(onPc1, X, { tone: 'blue', hollow: true, r: 6 }) });
    });

    s.step('The same thing by SVD', `Libraries often skip the covariance matrix and factor the centred data directly: X = UΣVᵀ. The rows of Vᵀ are the components, and the singular values give the variances: ${f2(sig[0])}² / ${N - 1} = ${f2(l1)} and ${f2(sig[1])}² / ${N - 1} = ${f2(l2)}.`, () => {
      shares.hide();
      svd.set({ opacity: 1, hl: [3, 4] });
    });

    s.step('Rotate, rank, drop', `PCA rotates to the directions of greatest variance, ranks them by eigenvalue and keeps the top few. It is linear and never sees a target, and it follows whichever feature has the biggest numbers, so standardise features that are in different units.`, () => {
      cloud.set({ lines: lineSet({ pc1: 1, pc2: 1 }), points: ptSet(X) });
      svd.hide();
      shares.set({ opacity: 1, hl: 1, hlTone: 'teal', tone: 'violet' });
    });
  },
};
