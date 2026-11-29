// k-means (Lloyd's algorithm) run for real on 18 points: assign, update, repeat; local optima; the elbow.
const GA = [[1.6, 5.8], [2.4, 6.9], [3.4, 6.2], [2.2, 4.4], [3.6, 4.6], [2.9, 3.4], [1.5, 3.9]];
const GB = [[6.4, 7.4], [7.2, 8.3], [8.1, 7.6], [7.5, 6.5], [8.6, 6.4], [6.6, 6.2]];
const GC = [[6.5, 3.4], [7.3, 2.2], [8.2, 3.1], [7.8, 4.1], [8.8, 2.3]];
const PTS = [...GA, ...GB, ...GC];
const N = PTS.length;
const TONES = ['blue', 'teal', 'violet', 'green', 'rose'];
const KMAX = 5;
const INITS = ['random points', 'k-means++', 'two seeds in one group'];
const HALF = 16;        // points kept in the inertia trace
const G = 24;

const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
const nearest = (p, C) => { let bi = 0; C.forEach((c, i) => { if (d2(p, c) < d2(p, C[bi])) bi = i; }); return bi; };
const inertia = (C, A) => PTS.reduce((s, p, i) => s + d2(p, C[A[i]]), 0);
const means = (C, A) => C.map((c, k) => {
  const m = PTS.filter((_, i) => A[i] === k);
  return m.length ? [m.reduce((s, p) => s + p[0], 0) / m.length, m.reduce((s, p) => s + p[1], 0) / m.length] : c;   // an empty cluster keeps its centroid
});
// Lloyd's algorithm. cents[r] are the centroids after r updates; assigns[r] the assignment made from cents[r].
function lloyd(C0) {
  const cents = [C0.map((c) => [...c])], assigns = [];
  for (let r = 0; r < 30; r++) {
    const A = PTS.map((p) => nearest(p, cents[r]));
    assigns.push(A);
    if (r > 0 && A.every((a, i) => a === assigns[r - 1][i])) break;
    cents.push(means(cents[r], A));
  }
  const T = cents.length - 1;                 // rounds in which something changed
  return { cents, assigns, T, final: inertia(cents[T], assigns[T]) };
}

export default {
  id: 'k-means',
  title: 'k-means clustering',
  tagline: 'Assign each point to its nearest centre, move each centre to the mean of its points, repeat: groups with no labels.',

  mechanism: [
    {
      h: 'Clustering without labels',
      p: [
        'k-means is unsupervised: it receives points and no answers. Its job is to split them into k groups so that points in the same group are close together. Each group is summarised by one point, its centroid, which is the mean of the group\'s members.',
        'The quantity it tries to make small is the inertia: the sum, over all points, of the squared distance to the centroid of the point\'s own group.',
      ],
      formula: 'inertia J = Σᵢ ‖xᵢ − μ_c(i)‖²          μ_k = mean of the points assigned to cluster k',
    },
    {
      h: 'Lloyd\'s algorithm: two alternating steps',
      p: [
        'Start with k centroids. Assignment step: give every point to its nearest centroid. Update step: move every centroid to the mean of the points it was given. Repeat until no point changes group.',
        'Each step can only lower the inertia or leave it unchanged. Assigning to the nearest centroid cannot increase any point\'s distance, and the mean is the point that minimises the summed squared distance to a set. There are finitely many ways to group the points, so the loop must stop.',
      ],
    },
    {
      h: 'It finds a local optimum',
      p: [
        'Where the loop stops depends on where it started. A poor start, for example two centroids in the same true group, can settle into a stable but clearly worse grouping. Finding the best possible grouping is computationally hard in general, so this is accepted.',
        'Two standard remedies: k-means++ initialisation, which picks each new starting centroid from the data points with probability proportional to the squared distance to the nearest centroid already chosen, so the seeds are spread out; and running the algorithm from several starts and keeping the result with the lowest inertia.',
      ],
    },
    {
      h: 'Choosing k, and where the algorithm reappears',
      p: [
        'k is an input, not something the algorithm discovers. Inertia always falls as k grows (with k = n it is zero), so you cannot simply minimise it. The elbow method plots inertia against k and looks for the point where the improvement flattens; the silhouette score is a more formal alternative.',
        'The same algorithm is a workhorse of vector search. An IVF index runs k-means over the stored embeddings and files each vector under its nearest centroid; a query then searches only the few clusters whose centroids are closest. Product quantisation uses k-means to build its codebooks.',
      ],
    },
  ],

  toolsNote: 'Every implementation runs the assign-update loop. They differ in initialisation, in how much data each step touches, and in hardware.',
  tools: [
    { name: 'scikit-learn KMeans', kind: 'library', note: 'Lloyd\'s algorithm with k-means++ initialisation by default; n_init controls how many starts are tried, and inertia_ reports the final sum of squared distances.' },
    { name: 'scikit-learn MiniBatchKMeans', kind: 'library', note: 'Updates the centroids from small random batches instead of the full dataset each step: slightly worse clusters, far less time on large data.' },
    { name: 'FAISS Kmeans', kind: 'library', note: 'A fast CPU and GPU k-means used inside FAISS to train IVF indexes (the centroids become the index\'s cells) and product-quantisation codebooks.' },
    { name: 'Spark MLlib KMeans', kind: 'distributed', note: 'Runs the assignment step across a cluster and uses k-means||, a parallel variant of k-means++, to pick the starting centroids.' },
    { name: 'RAPIDS cuML KMeans', kind: 'GPU library', note: 'The same algorithm with the distance computations on a GPU and a scikit-learn-like interface.' },
    { name: 'SciPy kmeans2', kind: 'library', note: 'A small, dependency-light implementation in scipy.cluster.vq, with a choice of initialisation methods.' },
  ],

  pipeline: {
    stages: ['Unlabelled vectors', 'Scale features', 'Choose k and starts', 'Assign / update loop', 'Keep best run', 'Use: segments, or cells of an index'],
    active: 3,
    note: 'In analytics k-means produces segments for people to interpret. In retrieval systems it runs at indexing time, partitioning embedding vectors so that a query only searches a few cells.',
  },

  pitfalls: [
    'Running it once. The result depends on the starting centroids; use k-means++ and several starts, and keep the lowest inertia.',
    'Unscaled features. Distances are dominated by whichever feature has the largest numbers, so standardise first.',
    'Expecting it to find any shape. k-means draws straight boundaries halfway between centroids, which suits compact, similar-sized blobs and fails on rings, crescents or groups of very different size.',
    'Treating k as discovered. The algorithm will return k clusters for any k, including when the data has no groups at all.',
  ],

  takeaways: [
    'k-means alternates two steps: assign points to the nearest centroid, move centroids to the mean of their points.',
    'Inertia never rises, so the loop always converges, but only to a local optimum that depends on the start.',
    'Use k-means++ and multiple starts; choose k with the elbow plot or silhouette score.',
    'The same partitioning is the first stage of IVF vector indexes.',
  ],

  sources: [
    { title: 'Arthur and Vassilvitskii, "k-means++: The Advantages of Careful Seeding" (2007)', url: 'https://theory.stanford.edu/~sergei/papers/kMeansPP-soda.pdf' },
    { title: 'scikit-learn user guide: Clustering, K-means', url: 'https://scikit-learn.org/stable/modules/clustering.html#k-means' },
    { title: 'Stanford CS229 syllabus and lecture notes (the k-means clustering algorithm)', url: 'https://cs229.stanford.edu/syllabus-autumn2018.html' },
    { title: 'FAISS wiki (k-means, IVF indexes, quantisation)', url: 'https://github.com/facebookresearch/faiss/wiki' },
  ],

  build(s) {
    const { u } = s;
    const k = s.slider('k', { label: 'Number of clusters (k)', min: 2, max: KMAX, step: 1, value: 3 });
    const init = s.select('init', { label: 'Starting centroids', options: INITS, value: INITS[0] });

    // ---- starting centroids, three ways
    const seedRandom = (kk, seed) => {
      const r = u.rng(seed), idx = u.range(N), C = [];
      while (C.length < kk) C.push(PTS[idx.splice(Math.floor(r() * idx.length), 1)[0]]);
      return C;
    };
    const seedPlusPlus = (kk, seed) => {
      const r = u.rng(seed), C = [PTS[Math.floor(r() * N)]];
      while (C.length < kk) {
        const w = PTS.map((p) => Math.min(...C.map((c) => d2(p, c))));
        let t = r() * u.sum(w), i = 0;
        while (t > w[i] && i < N - 1) { t -= w[i]; i++; }
        C.push(PTS[i]);
      }
      return C;
    };
    const seedUnlucky = (kk) => [GA[1], GA[5], GB[3], GC[1], GA[3]].slice(0, kk);
    const starts = { [INITS[0]]: seedRandom(k, 7), [INITS[1]]: seedPlusPlus(k, 1), [INITS[2]]: seedUnlucky(k) };

    // ---- the real algorithm
    const run = lloyd(starts[init] || starts[INITS[0]]);
    const { cents, assigns, T } = run;
    const C1 = cents[1], A1 = assigns[0], A2 = assigns[1], C2 = cents[Math.min(2, T)];
    const switched = A2.filter((a, i) => a !== A1[i]).length;
    const J = (C, A) => inertia(C, A);
    const trace = [];
    for (let r = 0; r < T; r++) { trace.push(J(cents[r], assigns[r])); trace.push(J(cents[r + 1], assigns[r])); }
    const finals = INITS.map((name) => lloyd(starts[name]).final);
    const bestOf = (kk) => Math.min(...u.range(10, (sd) => lloyd(seedPlusPlus(kk, sd + 1)).final), ...(kk === k ? finals : []));
    const elbow = u.range(6, (i) => (i === 0 ? J([[u.mean(PTS.map((p) => p[0])), u.mean(PTS.map((p) => p[1]))]], PTS.map(() => 0)) : bestOf(i + 1)));
    const best = elbow[k - 1];
    const stuck = run.final > best * 1.01;
    let elbowK = 1;
    for (let i = 1; i < 6; i++) if ((elbow[i - 1] - elbow[i]) / elbow[i - 1] > 0.5) elbowK = i + 1;
    const f1 = (v) => v.toFixed(1);
    const startText = init === INITS[1]
      ? 'k-means++ picks the first at random and each next one with probability proportional to its squared distance from the nearest one already chosen, so the seeds start spread out.'
      : init === INITS[2]
        ? 'This start is deliberately unlucky: two of the centroids begin inside the same group of points.'
        : 'The simplest start: place the centroids on data points chosen at random.';

    // ---- layout
    const dots = (A) => PTS.map((p, i) => ({ x: p[0], y: p[1], tone: A ? TONES[A[i]] : 'muted', r: 7 }));
    const cMarks = (C, on = true) => u.range(KMAX, (i) => ({ x: (C[i] || C[0])[0], y: (C[i] || C[0])[1], tone: TONES[i], r: 11, label: `c${i + 1}`, opacity: on && i < k ? 1 : 0 }));
    const links = (C, A, on) => PTS.map((p, i) => ({ x1: p[0], y1: p[1], x2: on ? C[A[i]][0] : p[0], y2: on ? C[A[i]][1] : p[1], tone: A ? TONES[A[i]] : 'muted', width: 1.6, opacity: on ? 0.6 : 0 }));
    const trails = (from, to, on) => u.range(KMAX, (i) => {
      const a = from[i] || from[0], b = to[i] || to[0];
      return { x1: a[0], y1: a[1], x2: b[0], y2: b[1], tone: 'amber', width: 3, dashed: true, opacity: on && i < k ? 1 : 0 };
    });
    const cell = 10 / G;
    const cells = (C, on) => u.range(G * G, (n) => {
      const cx = (n % G + 0.5) * cell, cy = (Math.floor(n / G) + 0.5) * cell;
      return { x0: cx - cell / 2, y0: cy - cell / 2, x1: cx + cell / 2, y1: cy + cell / 2, tone: TONES[nearest([cx, cy], C)], opacity: on ? 1 : 0 };
    });
    const plane = s.plot({
      x: 277, y: 280, w: 514, h: 520, xRange: [0, 10], yRange: [0, 10], xLabel: 'feature 1', yLabel: 'feature 2', title: '18 unlabelled points',
      regions: cells(cents[T], false),
      lines: [...links(cents[0], null, false), ...trails(cents[0], cents[0], false)],
      points: dots(null), marks: cMarks(cents[0], false),
    });
    const code = s.code({
      x: 767, y: 100, w: 426, title: 'k-means (Lloyd\'s algorithm)',
      lines: ['choose k starting centroids', 'repeat:', '  assign each point to its nearest centroid', '  move each centroid to the mean of its points', 'until no point changes cluster'],
    });
    const rJ = s.number({ x: 560, y: 210, anchor: 'start', value: trace[0], prefix: 'inertia = ', digits: 1, size: 18, tone: 'rose', opacity: 0 });
    const tracePts = (n) => u.range(HALF, (i) => { const j = Math.min(i, n - 1, trace.length - 1); return [j + 1, trace[j]]; });
    const traceMax = Math.max(4, trace.length);
    const tracePlot = s.plot({
      x: 767, y: 387, w: 426, h: 306, xRange: [1, traceMax], yRange: [0, trace[0] * 1.1], xLabel: 'half-steps (assign, update, assign, …)', yLabel: 'inertia', title: 'inertia after every half-step', opacity: 0,
      series: [{ points: tracePts(1), tone: 'rose', width: 3 }],
      marks: [{ x: 1, y: trace[0], tone: 'rose', r: 7, label: '' }],
    });
    const startBars = s.bars({
      x: 767, y: 387, w: 426, h: 306, horizontal: true, labelW: 186, labels: INITS, values: finals, max: Math.max(...finals) * 1.1, digits: 1,
      hl: INITS.indexOf(init), tone: 'muted', hlTone: 'rose', title: `final inertia from three starts, k = ${k}`, opacity: 0,
    });
    const elbowPlot = s.plot({
      x: 767, y: 387, w: 426, h: 306, xRange: [1, 6], yRange: [0, elbow[0] * 1.08], xLabel: 'number of clusters k', yLabel: 'best inertia found', title: 'the elbow plot', opacity: 0,
      series: [{ points: elbow.map((v, i) => [i + 1, v]), tone: 'rose', width: 3 }],
      points: elbow.map((v, i) => ({ x: i + 1, y: v, tone: 'rose', r: 5 })),
      marks: [{ x: k, y: best, tone: 'amber', r: 8, label: `k = ${k}` }],
    });
    const show = (C, A, { link = true, trail = null, n = 1 } = {}) => {
      plane.set({ points: dots(A), marks: cMarks(C), lines: [...links(C, A, link), ...(trail ? trails(trail, C, true) : trails(C, C, false))], title: `18 points · k = ${k}` });
      const j = Math.min(n, trace.length) - 1;
      rJ.set({ opacity: 1, value: trace[j] });
      tracePlot.set({ opacity: 1, series: [{ points: tracePts(n), tone: 'rose', width: 3 }], marks: [{ x: j + 1, y: trace[j], tone: 'rose', r: 7, label: f1(trace[j]) }] });
    };

    s.step('Points, no labels', `Eighteen points, two features, no labels. Clustering asks whether they fall into groups. k-means has to be told how many groups to look for: here k = ${k}.`, () => {});

    s.step('Choose starting centroids', `Each cluster is represented by a centroid, one point that stands for the group. ${startText}`, () => {
      plane.set({ marks: cMarks(cents[0]) });
      code.set({ hl: [0] });
    });

    s.step('Assign', `Every point joins its nearest centroid. The score to minimise is the inertia: the sum of squared distances from each point to its own centroid. Right now it is ${f1(trace[0])}.`, () => {
      show(cents[0], A1, { n: 1 });
      code.set({ hl: [2] });
    });

    s.step('Update', `Move each centroid to the mean of the points assigned to it. The mean is the position that minimises squared distance to a set of points, so inertia falls from ${f1(trace[0])} to ${f1(trace[1])}.`, () => {
      show(C1, A1, { link: false, trail: cents[0], n: 2 });
      code.set({ hl: [3] });
    });

    s.step('Assign again', switched
      ? `The centroids moved, so ${switched} point${switched === 1 ? ' is' : 's are'} now closer to a different centroid and switch${switched === 1 ? 'es' : ''} cluster. Inertia: ${f1(trace[Math.min(2, trace.length - 1)])}.`
      : 'Measure again from the new centroids. No point is closer to a different centroid than before, so nothing switches: the assignments are already stable.', () => {
      show(C1, A2, { n: 3 });
      code.set({ hl: [2] });
    });

    s.step('Update again', T >= 2
      ? `Recompute the means for the new groups. The centroids shift a little further and inertia drops to ${f1(trace[3])}. Neither step can ever raise it.`
      : `The groups did not change, so the means do not change either. The algorithm has converged after one round, with inertia ${f1(run.final)}.`, () => {
      show(C2, A2, { link: false, trail: C1, n: 4 });
      code.set({ hl: [3] });
    });

    s.step('Converged', `After ${T} round${T === 1 ? '' : 's'} no point changes cluster, so the loop stops with inertia ${f1(run.final)}. Inertia can only fall and there are finitely many groupings, so k-means always ends. Where it ends is another matter.`, () => {
      show(cents[T], assigns[T], { n: trace.length });
      code.set({ hl: [4] });
    });

    s.step('A different start', `Final inertia from three starts with k = ${k}: ${finals.map(f1).join(', ')}. ${stuck ? `This run is stuck at ${f1(run.final)} although ${f1(best)} is possible.` : `This run reached ${f1(run.final)}, the best found.`} k-means finds a local optimum, which is why libraries can run several starts and keep the best.`, () => {
      tracePlot.hide();
      startBars.show();
      code.set({ hl: [0] });
    });

    s.step('Choosing k', `k is an input. Best inertia found for k = 1 to 6: ${elbow.map((v) => v.toFixed(0)).join(', ')}. It always falls as k grows, so look for the elbow where the gains flatten: the big drops end at k = ${elbowK}.`, () => {
      startBars.hide();
      elbowPlot.show();
      code.set({ hl: [] });
    });

    s.step('Assign, average, repeat', `The finished model is just ${k} centroids: any new point belongs to the nearest one, which cuts the plane into ${k} cells. The same partition, over embedding vectors and with many more centroids, is the first stage of an IVF vector index.`, () => {
      plane.set({ regions: cells(cents[T], true), lines: [...links(cents[T], assigns[T], false), ...trails(cents[T], cents[T], false)] });
      code.set({ hl: [2, 3] });
    });
  },
};
