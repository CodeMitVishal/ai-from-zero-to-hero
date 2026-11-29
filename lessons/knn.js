// k-nearest neighbours: store the points, measure distances, let the k closest vote.
const PTS = [
  // class A
  { x: 2, y: 7.5, c: 0 }, { x: 3, y: 8.5, c: 0 }, { x: 1.5, y: 5.5, c: 0 }, { x: 3.5, y: 6, c: 0 },
  { x: 4.5, y: 8, c: 0 }, { x: 2.5, y: 4, c: 0 }, { x: 5, y: 6.5, c: 0 }, { x: 6.5, y: 3.2, c: 0 },   // the last one is a stray
  // class B
  { x: 6, y: 2, c: 1 }, { x: 7.5, y: 3, c: 1 }, { x: 8, y: 1.5, c: 1 }, { x: 7, y: 5, c: 1 },
  { x: 8.5, y: 4.5, c: 1 }, { x: 5.5, y: 3.5, c: 1 }, { x: 9, y: 6.5, c: 1 }, { x: 4.2, y: 2.2, c: 1 },
];
const NAMES = ['A', 'B'];
const TONE = ['blue', 'rose'];
const QUERIES = {
  'on the border': { x: 5.4, y: 4.8 },
  'beside the stray point': { x: 6.7, y: 3.8 },
  'deep in class A': { x: 2.8, y: 7 },
};
const SHOWN = 7;      // rows in the distance list
const G = 22;         // decision map resolution
const BIG_K = 11;

export default {
  id: 'knn',
  title: 'k-nearest neighbours',
  tagline: 'No training at all: keep every example, and classify a new point by a vote among the k closest.',

  mechanism: [
    {
      h: 'The model is the data',
      p: [
        'Most models compress the training data into weights and then throw the data away. k-nearest neighbours (k-NN) does the opposite. "Training" is storing every labelled example. All the work happens when a question arrives.',
        'The assumption behind it is simple: points that are close together in feature space tend to have the same label.',
      ],
    },
    {
      h: 'Distance, sort, vote',
      p: [
        'To predict for a new point, compute its distance to every stored point, keep the k smallest, and return the most common class among them. For regression, return the mean of their values instead.',
        'The usual distance is Euclidean, the straight-line distance. Others are common too: Manhattan distance, or cosine similarity when only the direction of a vector matters, as with text embeddings.',
      ],
      formula: 'd(a, b) = √( Σⱼ (aⱼ − bⱼ)² )          ŷ = majority label of the k nearest',
    },
    {
      h: 'k sets the bias–variance trade',
      p: [
        'With k = 1 the prediction copies the single nearest example, so every noisy or mislabelled point gets its own island. The boundary is jagged and changes a lot with the sample: high variance.',
        'As k grows, each prediction averages over more neighbours. The boundary smooths out and stray points are outvoted, but real detail is lost too: high bias. At k = N every query gets the same answer, the majority class. k is chosen by cross-validation.',
      ],
    },
    {
      h: 'The price: every query scans everything',
      p: [
        'A brute-force query computes N distances, each over d features: O(N·d) per prediction, and all N points must stay in memory. That is fine for thousands of points and painful for hundreds of millions.',
        'Tree structures such as KD-trees and ball trees avoid most of those comparisons in low dimensions. In high dimensions they stop helping, and approximate nearest-neighbour indexes take over. Finding the nearest stored vectors to a query vector is exactly what a vector database does.',
      ],
    },
  ],

  toolsNote: 'All of these answer the same question, "which stored vectors are closest to this one?". They differ in how much of the data they manage to skip.',
  tools: [
    { name: 'scikit-learn KNeighborsClassifier', kind: 'library', note: 'Stores the training set, then votes among the k nearest. It picks brute force, a KD-tree or a ball tree for the search depending on the data. NearestNeighbors exposes the search alone.' },
    { name: 'FAISS', kind: 'library', note: 'IndexFlat is exact brute force with heavily optimised distance kernels on CPU or GPU. Its other indexes cluster or compress the vectors to trade a little accuracy for speed.' },
    { name: 'hnswlib', kind: 'library', note: 'Builds a layered graph linking each vector to near neighbours; a query walks the graph greedily towards closer points instead of scanning everything.' },
    { name: 'Annoy', kind: 'library', note: 'Builds a forest of trees that split space with random hyperplanes, stored in a file that can be memory-mapped and shared between processes.' },
    { name: 'ScaNN', kind: 'library', note: 'Partitions the vectors and scores candidates on compressed (quantised) versions of them before re-checking the best few exactly.' },
  ],

  pipeline: {
    stages: ['Collect labelled points', 'Scale features', 'Store (index) them', 'Query: compute distances', 'Take k nearest', 'Vote or average'],
    active: 3,
    note: 'k-NN moves the cost from training to prediction. The same "find the nearest stored vectors" step is the retrieval stage of semantic search and RAG, with an approximate index in place of the full scan.',
  },

  pitfalls: [
    'Unscaled features. Distance adds up differences across features, so a feature measured in large numbers drowns out the rest. Standardise before using k-NN.',
    'High dimensions. As the number of features grows, distances between points become more and more alike (the curse of dimensionality), and "nearest" carries less meaning.',
    'Choosing k on the training set. With k = 1 every training point is its own nearest neighbour, so training accuracy is always perfect. Use held-out data.',
    'Forgetting the cost. The whole training set must be kept and searched at prediction time, which is the opposite of most models.',
  ],

  takeaways: [
    'k-NN has no training step: it stores the examples and defers all computation to query time.',
    'Prediction is distance to every point, keep the k closest, majority vote (or mean).',
    'Small k gives a jagged, high-variance boundary; large k a smooth, high-bias one.',
    'Brute-force search costs O(N·d) per query, which is the problem vector indexes exist to solve.',
  ],

  sources: [
    { title: 'James, Witten, Hastie, Tibshirani, "An Introduction to Statistical Learning", ch. 2.2.3 and ch. 4', url: 'https://www.statlearning.com/' },
    { title: 'scikit-learn user guide: Nearest neighbors', url: 'https://scikit-learn.org/stable/modules/neighbors.html' },
    { title: 'Cover and Hart, "Nearest neighbor pattern classification" (1967)', url: 'https://doi.org/10.1109/TIT.1967.1053964' },
    { title: 'FAISS wiki: Getting started', url: 'https://github.com/facebookresearch/faiss/wiki/Getting-started' },
  ],

  build(s) {
    const { u } = s;
    const k = s.slider('k', { label: 'Neighbours that vote (k)', min: 1, max: 9, step: 2, value: 3 });
    const qName = s.select('query', { label: 'Query point', options: Object.keys(QUERIES), value: 'on the border' });
    const q = QUERIES[qName] || QUERIES['on the border'];

    // ---- the real arithmetic
    const dist = (a, b, sx = 1) => Math.hypot((a.x - b.x) * sx, a.y - b.y);
    const nearest = (p, sx = 1) => PTS.map((t, i) => ({ i, d: dist(p, t, sx) })).sort((a, b) => a.d - b.d);
    const vote = (order, kk) => { const v = [0, 0]; order.slice(0, kk).forEach((o) => v[PTS[o.i].c]++); return v; };
    const classify = (p, kk) => { const v = vote(nearest(p), kk); return v[1] > v[0] ? 1 : 0; };
    const order = nearest(q);
    const votes = vote(order, k);
    const pred = votes[1] > votes[0] ? 1 : 0;
    const pred1 = classify(q, 1), predBig = classify(q, BIG_K);
    const first = PTS[order[0].i];
    const radius = order[k - 1].d;
    // the same query if feature 1 were recorded in units ten times smaller
    const orderS = nearest(q, 10);
    const votesS = vote(orderS, k);
    const predS = votesS[1] > votesS[0] ? 1 : 0;
    const changed = orderS.slice(0, k).filter((o) => !order.slice(0, k).some((p) => p.i === o.i)).length;
    const f2 = (v) => v.toFixed(2);
    const nth = (n) => (n === 1 ? 'nearest' : n === 3 ? '3rd nearest' : `${n}th nearest`);
    const maxD = order[SHOWN - 1].d * 1.05, maxS = orderS[SHOWN - 1].d * 1.05;

    // ---- layout
    const cell = 10 / G;
    const map = (kk, on) => u.range(G * G, (n) => {
      const cx = (n % G + 0.5) * cell, cy = (Math.floor(n / G) + 0.5) * cell;
      return { x0: cx - cell / 2, y0: cy - cell / 2, x1: cx + cell / 2, y1: cy + cell / 2, tone: TONE[classify({ x: cx, y: cy }, kk)], opacity: on ? 1 : 0 };
    });
    const rays = (ord, kk, mode) => PTS.map((t, i) => {
      const rank = ord.findIndex((o) => o.i === i);
      const inK = rank < kk;
      const op = mode === 'none' ? 0 : mode === 'all' ? 0.55 : mode === 'both' ? (inK ? 1 : 0.3) : inK ? 1 : 0;
      return { x1: q.x, y1: q.y, x2: t.x, y2: t.y, tone: inK && mode !== 'all' ? 'amber' : 'muted', width: inK && mode !== 'all' ? 3 : 1.5, opacity: op };
    });
    const ring = (r, on) => [{ points: u.range(49, (i) => [q.x + r * Math.cos((i * Math.PI) / 24), q.y + r * Math.sin((i * Math.PI) / 24)]), tone: 'amber', width: 2, dashed: true, opacity: on ? 1 : 0 }];
    const qMark = (label, on = true) => [{ x: q.x, y: q.y, tone: 'amber', r: 9, label, opacity: on ? 1 : 0 }];
    const rowLabels = (ord) => ord.slice(0, SHOWN).map((o) => `${NAMES[PTS[o.i].c]} (${PTS[o.i].x}, ${PTS[o.i].y})`);

    const plot = s.plot({
      x: 277, y: 280, w: 514, h: 520, xRange: [0, 10], yRange: [0, 10], xLabel: 'feature 1', yLabel: 'feature 2', title: '16 stored examples · class A blue, class B red',
      regions: map(1, false),
      lines: rays(order, k, 'none'),
      series: ring(radius, false),
      points: PTS.map((t) => ({ x: t.x, y: t.y, tone: TONE[t.c], r: 7 })),
      marks: qMark('query', false),
    });
    const list = s.bars({
      x: 767, y: 150, w: 426, h: 260, horizontal: true, labelW: 118, labels: rowLabels(order), values: order.slice(0, SHOWN).map((o) => o.d),
      max: maxD, tone: 'muted', hlTone: 'amber', title: `distance to the ${SHOWN} closest stored points`, opacity: 0,
    });
    const tally = s.bars({
      x: 767, y: 420, w: 426, h: 240, labels: ['class A', 'class B'], values: [0, 0], max: Math.max(k, 1), digits: 0, tone: 'muted', hlTone: TONE[pred],
      title: `votes among the ${k} nearest`, opacity: 0,
    });
    const note = s.text({ x: 767, y: 48, text: 'the whole model: a stored table', size: 19, tone: 'muted' });
    const tabs = [0, 1].map((c) => s.matrix({
      x: c ? 880 : 680, y: 316, cell: 44, gap: 4, values: PTS.filter((t) => t.c === c).map((t) => [t.x, t.y]), range: [0, 14], showValues: true, digits: 1,
      tone: TONE[c], colLabels: ['f1', 'f2'], title: `class ${NAMES[c]}`,
    }));

    s.step('Store the examples', 'Sixteen labelled points with two features each. There is nothing to fit: k-NN simply keeps them all. One class A point sits on its own among class B, as stray or noisy points often do.', () => {});

    s.step('A query arrives', `A new, unlabelled point at (${q.x}, ${q.y}). The idea: points that are close together usually share a label, so look at who is nearby.`, () => {
      plot.set({ marks: qMark('query') });
    });

    s.step('Measure every distance', `Compute the straight-line distance from the query to all 16 stored points. The closest is ${NAMES[first.c]} at (${first.x}, ${first.y}): √(${f2(Math.abs(q.x - first.x))}² + ${f2(Math.abs(q.y - first.y))}²) = ${f2(order[0].d)}. Then sort.`, () => {
      plot.set({ lines: rays(order, k, 'all') });
      list.set({ opacity: 1 });
      s.hide(note, tabs);
    });

    s.step(`Keep the ${k} nearest`, `Only the top ${k} of the sorted list ${k > 1 ? 'matter' : 'matters'}. The dashed circle has radius ${f2(radius)}, the distance to the ${nth(k)} point; everything outside it is ignored.`, () => {
      plot.set({ lines: rays(order, k, 'k'), series: ring(radius, true) });
      list.set({ hl: u.range(k) });
    });

    s.step('Vote', `Among those ${k}: ${votes[0]} for class A, ${votes[1]} for class B. The majority wins, so the query is labelled ${NAMES[pred]}. For regression you would return the mean of the neighbours' values instead.`, () => {
      tally.set({ opacity: 1, values: votes, hl: pred });
      plot.set({ marks: qMark(`query → ${NAMES[pred]}`) });
    });

    s.step('k = 1: every point rules', `Repeat the vote for every position on the plane. With k = 1 each stored point owns the area nearest to it, so the stray A point claims an island inside B territory. This query would be labelled ${NAMES[pred1]}.`, () => {
      plot.set({ regions: map(1, true), lines: rays(order, 1, 'k'), series: ring(order[0].d, true), marks: qMark(`query → ${NAMES[pred1]}`) });
      list.set({ hl: [0] });
      tally.set({ values: vote(order, 1), hl: pred1, hlTone: TONE[pred1], max: 1, title: 'votes among the 1 nearest' });
    });

    s.step(`k = ${BIG_K}: smooth, but blunt`, `With k = ${BIG_K} each answer is a poll of most of the dataset. The island is outvoted and the boundary is smooth, but fine detail goes too. Push k to all 16 and every query gets the same answer. Here: ${NAMES[predBig]}.`, () => {
      plot.set({ regions: map(BIG_K, true), lines: rays(order, BIG_K, 'k'), series: ring(order[BIG_K - 1].d, true), marks: qMark(`query → ${NAMES[predBig]}`) });
      list.set({ hl: u.range(SHOWN) });
      tally.set({ values: vote(order, BIG_K), hl: predBig, hlTone: TONE[predBig], max: BIG_K, title: `votes among the ${BIG_K} nearest` });
    });

    s.step(`Your choice: k = ${k}`, `With k = ${k} the map looks like this and the query is labelled ${NAMES[pred]} by ${Math.max(...votes)} to ${Math.min(...votes)}. Small k follows the noise; large k ignores detail. In practice k is picked by cross-validation.`, () => {
      plot.set({ regions: map(k, true), lines: rays(order, k, 'k'), series: ring(radius, true), marks: qMark(`query → ${NAMES[pred]}`) });
      list.set({ hl: u.range(k) });
      tally.set({ values: votes, hl: pred, hlTone: TONE[pred], max: Math.max(k, 1), title: `votes among the ${k} nearest` });
    });

    s.step('Units change the answer', `Suppose feature 1 were recorded in units ten times smaller, so its numbers are ten times bigger. It now dominates every distance: ${changed} of the ${k} nearest ${changed === 1 ? 'is' : 'are'} different, and the vote is ${votesS[0]} to ${votesS[1]}${predS !== pred ? `, flipping the label to ${NAMES[predS]}` : ''}. Always scale features.`, () => {
      plot.set({ regions: map(k, false), lines: rays(orderS, k, 'k'), series: ring(radius, false), marks: qMark(`query → ${NAMES[predS]}`) });
      list.set({ labels: rowLabels(orderS), values: orderS.slice(0, SHOWN).map((o) => o.d), max: maxS, hl: u.range(k), title: 'distances with feature 1 × 10' });
      tally.set({ values: votesS, hl: predS, hlTone: TONE[predS] });
    });

    s.step('All the work is at query time', `Back in the original units. Every single prediction compared the query with all 16 stored points. With N points of d features that is O(N·d) per query, which is why large systems replace the full scan with a nearest-neighbour index.`, () => {
      plot.set({ regions: map(k, true), lines: rays(order, k, 'both'), series: ring(radius, true), marks: qMark(`query → ${NAMES[pred]}`) });
      list.set({ labels: rowLabels(order), values: order.slice(0, SHOWN).map((o) => o.d), max: maxD, hl: u.range(k), title: `distance to the ${SHOWN} closest stored points` });
      tally.set({ values: votes, hl: pred, hlTone: TONE[pred] });
    });
  },
};
