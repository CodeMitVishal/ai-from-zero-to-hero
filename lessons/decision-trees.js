// Decision tree (CART) grown for real on 16 points: Gini impurity, threshold scan, recursion, depth limit.
const P = [
  // [x1, x2, class]   class 0 = A, 1 = B
  [1, 2, 0], [2, 6, 0], [1.5, 8.5, 0], [3, 4, 0], [3.5, 7.5, 0], [2.5, 1, 0], [6, 8, 0], [7.5, 9, 0], [8.5, 7, 0],
  [5.5, 2, 1], [7, 3.5, 1], [8.5, 1.5, 1], [6.5, 5, 1], [9, 4.5, 1], [5, 4, 1], [2.2, 3.2, 1],   // the last B is a stray
];
const NAMES = ['A', 'B'];
const TONE = ['blue', 'rose'];
const FEAT = ['x₁', 'x₂'];
const QUERY = [2, 2.8];
const TRY = { f: 0, t: 5.25 };           // an arbitrary first question, before searching

const counts = (idx) => { const c = [0, 0]; idx.forEach((i) => c[P[i][2]]++); return c; };
const gini = (idx) => { const c = counts(idx), n = idx.length; return n ? 1 - (c[0] / n) ** 2 - (c[1] / n) ** 2 : 0; };
const splitAt = (idx, f, t) => {
  const L = idx.filter((i) => P[i][f] <= t), R = idx.filter((i) => P[i][f] > t);
  return { f, t, L, R, w: (L.length * gini(L) + R.length * gini(R)) / idx.length };
};
// candidate thresholds: midpoints between neighbouring values of each feature
const candidates = (idx) => [0, 1].map((f) => {
  const v = [...new Set(idx.map((i) => P[i][f]))].sort((a, b) => a - b);
  return v.slice(0, -1).map((a, j) => splitAt(idx, f, (a + v[j + 1]) / 2));
});
const bestSplit = (idx) => candidates(idx).flat().reduce((b, c) => (!b || c.w < b.w - 1e-12 ? c : b), null);
// grow the full tree greedily until every leaf is pure
function grow() {
  const nodes = [];
  const add = (idx, depth, box, parent, yes) => {
    const node = { id: nodes.length, idx, depth, box, parent, yes, c: counts(idx), g: gini(idx), split: null, kids: [] };
    nodes.push(node);
    if (node.g > 0) {
      const b = bestSplit(idx);
      node.split = b;
      const lo = { ...box }, hi = { ...box };
      if (b.f === 0) { lo.x1 = b.t; hi.x0 = b.t; } else { lo.y1 = b.t; hi.y0 = b.t; }
      node.kids = [add(b.L, depth + 1, lo, node, true), add(b.R, depth + 1, hi, node, false)];
    }
    return node;
  };
  add(P.map((_, i) => i), 0, { x0: 0, x1: 10, y0: 0, y1: 10 }, null, false);
  return nodes;
}

export default {
  id: 'decision-trees',
  title: 'Decision trees',
  tagline: 'Ask the yes/no question that best separates the classes, then repeat inside each answer.',

  mechanism: [
    {
      h: 'A model made of questions',
      p: [
        'A decision tree predicts by asking a sequence of yes/no questions, each about one feature: is x₂ at most 5.5? Every answer sends the example down a branch, and the leaf it ends in gives the prediction: the majority class of the training examples that landed there, or their mean for regression.',
        'Each question cuts the feature space with a line parallel to an axis, so a tree carves the space into rectangles and gives one answer per rectangle.',
      ],
    },
    {
      h: 'Impurity: how mixed is a node',
      p: [
        'To choose a question the algorithm needs a number for how mixed a group of examples is. The usual one is Gini impurity: the chance that two examples drawn at random from the node have different classes. It is 0 for a pure node and 0.5 for a 50/50 mix of two classes. Entropy is a common alternative and behaves similarly.',
        'For regression the same role is played by the variance of the target within the node.',
      ],
      formula: 'Gini = 1 − Σₖ pₖ²          entropy = − Σₖ pₖ · log₂ pₖ',
    },
    {
      h: 'Greedy search for the best split',
      p: [
        'At a node, the CART algorithm tries every feature and every candidate threshold. For each it splits the node\'s examples in two, measures the impurity of both children, and averages them weighted by size. The split with the lowest weighted impurity, which is the largest reduction from the parent, wins.',
        'Then it repeats the whole procedure inside each child. This is greedy: each split is the best one right now, with no look-ahead, so the finished tree is good but not guaranteed to be the best possible tree.',
      ],
      formula: 'gain = Gini(parent) − [ (n_L / n) · Gini(left) + (n_R / n) · Gini(right) ]',
    },
    {
      h: 'When to stop',
      p: [
        'Left alone, a tree keeps splitting until every leaf is pure, even if that means a leaf for a single noisy example. Such a tree memorises the training set and generalises poorly.',
        'So growth is limited: a maximum depth, a minimum number of examples per leaf, a minimum gain, or growing fully and then pruning back the branches that do not earn their complexity (cost-complexity pruning). These limits are the tree\'s main hyperparameters.',
      ],
    },
  ],

  toolsNote: 'Single trees are easy to read but unstable. Their biggest role today is as the building block of random forests and gradient boosting.',
  tools: [
    { name: 'scikit-learn DecisionTreeClassifier', kind: 'library', note: 'An optimised CART implementation: Gini by default, entropy optional, limits such as max_depth and min_samples_leaf, and ccp_alpha for cost-complexity pruning. plot_tree and export_text show the learned questions.' },
    { name: 'R rpart', kind: 'library', note: 'Recursive partitioning in the CART style, with a complexity parameter and built-in cross-validation to choose how far to prune.' },
    { name: 'Spark MLlib', kind: 'distributed', note: 'Groups each continuous feature into a limited number of bins and evaluates only the bin edges as thresholds, so split statistics can be gathered across a cluster.' },
    { name: 'dtreeviz', kind: 'visualisation', note: 'Draws a fitted tree with the distribution of the training data at every node, which makes each split\'s effect visible.' },
    { name: 'XGBoost / LightGBM', kind: 'library', note: 'Use many small trees as base learners. They find splits the same way in principle, on histograms of binned feature values for speed.' },
  ],

  pipeline: {
    stages: ['Labelled table', 'Split train / validation', 'Grow tree (greedy splits)', 'Limit depth or prune', 'Evaluate', 'Predict: walk root to leaf'],
    active: 2,
    note: 'Trees need very little preparation: a split only compares one feature with a threshold, so no feature scaling is needed. The work is in controlling their size, which is tuned on validation data.',
  },

  pitfalls: [
    'Growing until pure. A fully grown tree scores 100% on its training data and overfits. Limit depth or leaf size, or prune.',
    'Expecting diagonal boundaries. Splits are parallel to the axes, so a slanted boundary is approximated by a staircase of many splits.',
    'Trusting the exact structure. Trees are unstable: a small change in the data can change the first split and with it the whole tree. Averaging many trees fixes this.',
    'Assuming greedy means optimal. Each split is the best single step, not part of the best overall tree.',
  ],

  takeaways: [
    'A tree is a sequence of one-feature threshold questions that cuts the feature space into rectangles.',
    'Each split is chosen greedily to reduce impurity (Gini or entropy; variance for regression) as much as possible.',
    'Depth controls the fit: shallow trees underfit, fully grown trees memorise noise.',
    'Trees need no feature scaling and are the base learner of random forests and gradient boosting.',
  ],

  sources: [
    { title: 'James, Witten, Hastie, Tibshirani, "An Introduction to Statistical Learning", ch. 8: Tree-based methods', url: 'https://www.statlearning.com/' },
    { title: 'scikit-learn user guide: Decision trees', url: 'https://scikit-learn.org/stable/modules/tree.html' },
    { title: 'Google Machine Learning: Decision forests course', url: 'https://developers.google.com/machine-learning/decision-forests' },
    { title: 'DeepLearning.AI Machine Learning Specialization (decision trees)', url: 'https://www.deeplearning.ai/courses/machine-learning-specialization/' },
  ],

  build(s) {
    const { u } = s;
    const maxDepth = s.slider('depth', { label: 'Maximum depth', min: 1, max: 4, step: 1, value: 2 });

    // ---- the real algorithm
    const nodes = grow();
    const root = nodes[0];
    const all = root.idx;
    const fullDepth = Math.max(...nodes.map((n) => n.depth));
    const cand = candidates(all);
    const best = root.split;
    const tried = splitAt(all, TRY.f, TRY.t);
    const isLeafAt = (n, D) => !n.split || n.depth >= D;
    const major = (n) => (n.c[1] > n.c[0] ? 1 : 0);
    const leavesAt = (D) => nodes.filter((n) => n.depth <= D && isLeafAt(n, D));
    const accAt = (D) => u.sum(leavesAt(D).map((n) => Math.max(n.c[0], n.c[1])));
    const route = (D) => { const path = [root]; let n = root; while (!isLeafAt(n, D)) { n = QUERY[n.split.f] <= n.split.t ? n.kids[0] : n.kids[1]; path.push(n); } return path; };
    const path = route(maxDepth), leaf = path[path.length - 1];
    const leafFull = route(fullDepth).pop();
    const f3 = (v) => v.toFixed(3);
    const rule = (sp) => `${FEAT[sp.f]} ≤ ${sp.t}`;
    const mix = (c) => `${c[0]} A · ${c[1]} B`;
    const tie = leaf.c[0] === leaf.c[1];

    // ---- tree layout: leaves left to right in reading order, parents centred over their children
    const order = [];
    (function walk(n) { if (!n.split) order.push(n); else n.kids.forEach(walk); })(root);
    const xs = u.spread(order.length, 730, 100);
    order.forEach((n, i) => { n.px = xs[i]; });
    [...nodes].reverse().forEach((n) => { if (n.split) n.px = (n.kids[0].px + n.kids[1].px) / 2; });
    nodes.forEach((n) => { n.py = 66 + n.depth * 111; });

    // ---- left: the data
    const regionsFor = (list, on = true) => u.range(order.length, (i) => {
      const n = list[i];
      return n ? { ...n.box, tone: TONE[major(n)], opacity: on ? 1 : 0 } : { x0: 0, y0: 0, x1: 0, y1: 0, tone: 'blue', opacity: 0 };
    });
    const cutsFor = (D) => nodes.filter((n) => n.split).map((n) => {
      const b = n.box, on = n.depth < D;
      return n.split.f === 0
        ? { x1: n.split.t, y1: b.y0, x2: n.split.t, y2: b.y1, tone: 'ink', width: 3, opacity: on ? 1 : 0 }
        : { x1: b.x0, y1: n.split.t, x2: b.x1, y2: n.split.t, tone: 'ink', width: 3, opacity: on ? 1 : 0 };
    });
    const oneCut = (sp, on) => ({ x1: sp.f === 0 ? sp.t : 0, y1: sp.f === 0 ? 0 : sp.t, x2: sp.f === 0 ? sp.t : 10, y2: sp.f === 0 ? 10 : sp.t, tone: 'amber', width: 3.5, opacity: on ? 1 : 0 });
    const halves = (sp) => {
      const lo = { x0: 0, x1: 10, y0: 0, y1: 10 }, hi = { ...lo };
      if (sp.f === 0) { lo.x1 = sp.t; hi.x0 = sp.t; } else { lo.y1 = sp.t; hi.y0 = sp.t; }
      return [{ box: lo, c: counts(sp.L) }, { box: hi, c: counts(sp.R) }];
    };
    const data = s.plot({
      x: 240, y: 280, w: 440, h: 520, xRange: [0, 10], yRange: [0, 10], xLabel: 'feature x₁', yLabel: 'feature x₂', title: '16 examples · class A blue, class B red',
      regions: regionsFor([], false),
      lines: [...cutsFor(0), oneCut(TRY, false)],
      points: P.map((p) => ({ x: p[0], y: p[1], tone: TONE[p[2]], r: 7 })),
      marks: [{ x: QUERY[0], y: QUERY[1], tone: 'amber', r: 9, label: '', opacity: 0 }],
    });

    // ---- right, phase A: impurity arithmetic and the threshold scan
    const hint = s.text({ x: 730, y: 357, text: 'Allowed questions:\n“is x₁ ≤ some value?”\n“is x₂ ≤ some value?”', size: 24, tone: 'muted' });
    const code = s.code({ x: 730, y: 88, w: 480, title: 'Gini impurity', lines: ['Gini = 1 − p_A² − p_B²', '', '', ''], opacity: 0 });
    const lineFor = (sp) => [
      `${rule(sp)}   L: ${counts(sp.L)[0]}A ${counts(sp.L)[1]}B → ${f3(gini(sp.L))}   R: ${counts(sp.R)[0]}A ${counts(sp.R)[1]}B → ${f3(gini(sp.R))}`,
      `weighted: (${sp.L.length}×${f3(gini(sp.L))} + ${sp.R.length}×${f3(gini(sp.R))})/16 = ${f3(sp.w)}`,
    ];
    const rootLine = `all 16:  1 − (${root.c[0]}/16)² − (${root.c[1]}/16)² = ${f3(root.g)}`;
    const scan = s.plot({
      x: 730, y: 357, w: 480, h: 366, xRange: [0, 10], yRange: [0.2, 0.52], xLabel: 'threshold', yLabel: 'weighted Gini of the children', title: 'every candidate split · x₁ violet, x₂ teal', opacity: 0,
      series: [
        { points: cand[0].map((c) => [c.t, c.w]), tone: 'violet', width: 3 },
        { points: cand[1].map((c) => [c.t, c.w]), tone: 'teal', width: 3 },
      ],
      lines: [{ x1: 0, y1: root.g, x2: 10, y2: root.g, tone: 'muted', width: 2, dashed: true }],
      points: cand.flat().map((c) => ({ x: c.t, y: c.w, tone: c.f ? 'teal' : 'violet', r: 4 })),
      marks: [{ x: tried.t, y: tried.w, tone: 'amber', r: 8, label: rule(tried), opacity: 1 }, { x: best.t, y: best.w, tone: 'green', r: 9, label: `best: ${rule(best)}`, opacity: 0 }],
    });

    // ---- right, phase B: the tree
    const boxes = nodes.map((n) => s.box({ x: n.px, y: n.py, w: 96, h: 56, size: 16, label: '', sub: mix(n.c), tone: 'ink', opacity: 0 }));
    const links = nodes.slice(1).map((n) => s.arrow({ from: boxes[n.parent.id], to: boxes[n.id], fromSide: 'bottom', toSide: 'top', label: n.yes ? 'yes' : 'no', opacity: 0, progress: 0, gap: 4 }));
    const showTree = (D) => {
      nodes.forEach((n) => {
        const vis = n.depth <= D, lf = isLeafAt(n, D);
        boxes[n.id].set({ opacity: vis ? 1 : 0, label: lf ? `predict ${NAMES[major(n)]}` : rule(n.split), tone: lf ? TONE[major(n)] : 'ink', variant: lf ? 'soft' : 'outline', glow: false });
        if (n.parent) links[n.id - 1].set({ opacity: vis ? 1 : 0, progress: vis ? 1 : 0, tone: 'muted', width: 2 });
      });
      data.set({ regions: regionsFor(leavesAt(D)), lines: [...cutsFor(D), oneCut(TRY, false)] });
    };

    s.step('Sixteen labelled examples', 'Two features, two classes. A decision tree will separate them using only questions of the form "is this feature at most some value?". One class B point sits alone inside class A territory.', () => {});

    s.step('Measure the mixture', `Gini impurity is the chance that two examples picked at random from a group have different classes. All 16 together: 1 − (${root.c[0]}/16)² − (${root.c[1]}/16)² = ${f3(root.g)}, close to the worst case of 0.5.`, () => {
      code.set({ opacity: 1, lines: ['Gini = 1 − p_A² − p_B²', rootLine, '', ''], hl: [1] });
    });

    s.step('Try a question', `Ask "${rule(tried)}?" and the data splits into two groups. Compute the Gini of each and average them by size: ${f3(tried.w)}. Lower than ${f3(root.g)}, so this question helps a little.`, () => {
      data.set({ lines: [...cutsFor(0), oneCut(tried, true)], regions: regionsFor(halves(tried).map((h) => ({ box: h.box, c: h.c }))) });
      code.set({ lines: ['Gini = 1 − p_A² − p_B²', rootLine, ...lineFor(tried)], hl: [2, 3] });
    });

    s.step('Try every threshold', `Do the same for every gap between neighbouring values of both features: ${cand[0].length + cand[1].length} candidate questions. Each dot is one of them. The dashed line is the impurity before splitting.`, () => {
      scan.show();
      hint.hide();
    });

    s.step('Take the best', `The lowest point is "${rule(best)}?": weighted Gini ${f3(best.w)}, a gain of ${f3(root.g - best.w)}. It puts ${mix(counts(best.R))} above the line and ${mix(counts(best.L))} below.`, () => {
      data.set({ lines: [...cutsFor(0), oneCut(best, true)], regions: regionsFor(halves(best).map((h) => ({ box: h.box, c: h.c }))) });
      code.set({ lines: ['Gini = 1 − p_A² − p_B²', rootLine, ...lineFor(best)], hl: [2, 3] });
      scan.set({ marks: [{ x: tried.t, y: tried.w, tone: 'amber', r: 8, label: rule(tried), opacity: 0.5 }, { x: best.t, y: best.w, tone: 'green', r: 9, label: `best: ${rule(best)}`, opacity: 1 }] });
    });

    s.step('The first node', `That question becomes the root of the tree. Each answer leads to a child that holds part of the data. The "no" side is pure (${mix(root.kids[1].c)}), so it is finished: a leaf that predicts ${NAMES[major(root.kids[1])]}.`, () => {
      s.hide(code, scan);
      showTree(1);
    });

    s.step('Recurse', `The "yes" side is still mixed (${mix(root.kids[0].c)}, Gini ${f3(root.kids[0].g)}), so run the same search on those ${root.kids[0].idx.length} examples only. The winner is "${rule(root.kids[0].split)}?", which peels off a pure group of ${mix(root.kids[0].kids[1].c)}.`, () => {
      showTree(2);
    });

    s.step('Until every leaf is pure', `Keep going and the tree reaches depth ${fullDepth} with ${order.length} leaves and ${accAt(fullDepth)}/16 training examples right. But the last two splits exist only to fence off one stray point. That is memorising, not learning.`, () => {
      showTree(fullDepth);
    });

    s.step(`Limit the depth to ${maxDepth}`, `${maxDepth >= fullDepth ? `With a maximum depth of ${maxDepth} nothing is cut and the stray point keeps its own leaf.` : `With a maximum depth of ${maxDepth}, nodes at that depth become leaves even if mixed: ${leavesAt(maxDepth).length} leaves, ${accAt(maxDepth)}/16 training examples right.`} Now a new point arrives at (${QUERY[0]}, ${QUERY[1]}).`, () => {
      showTree(maxDepth);
      data.set({ marks: [{ x: QUERY[0], y: QUERY[1], tone: 'amber', r: 9, label: 'new point', opacity: 1 }] });
    });

    s.step('Predict: walk to a leaf', `Answer the questions from the root down. The point lands in a leaf holding ${mix(leaf.c)}${tie ? ', a tie that is broken in favour of A' : ''}, so the tree predicts ${NAMES[major(leaf)]}. ${maxDepth >= fullDepth ? 'That answer rests on a single stray example.' : `The fully grown tree would say ${NAMES[major(leafFull)]}, on the word of one stray point.`}`, () => {
      path.forEach((n) => boxes[n.id].glow());
      path.slice(1).forEach((n) => links[n.id - 1].set({ tone: 'amber', width: 3.5 }));
      data.set({ marks: [{ x: QUERY[0], y: QUERY[1], tone: 'amber', r: 9, label: `new point → ${NAMES[major(leaf)]}`, opacity: 1 }] });
    });
  },
};
