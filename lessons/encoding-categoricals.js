// Encoding one categorical column five ways, on eight rows a viewer can check by hand.
const CITY = ['Paris', 'Lima', 'Paris', 'Oslo', 'Lima', 'Paris', 'Lima', 'Paris'];
const Y = [1, 0, 1, 1, 0, 0, 1, 1]; // bought?
const LEVELS = ['Lima', 'Oslo', 'Paris']; // sorted, as scikit-learn orders categories
const TONE = { Lima: 'teal', Oslo: 'violet', Paris: 'blue' };
// A toy hash for the animation: the sum of the character codes. Real libraries use MurmurHash3.
const toyHash = (str) => [...str].reduce((s, ch) => s + ch.charCodeAt(0), 0);
// A small embedding table. In a real model these start random and are trained with the other weights.
const EMB = { Lima: [0.21, -0.47], Oslo: [-0.35, 0.62], Paris: [0.58, 0.3] };

export default {
  id: 'encoding-categoricals',
  title: 'Encoding categorical features',
  tagline: 'Models do arithmetic, so names must become numbers. How you do it decides what the model is able to learn.',

  mechanism: [
    {
      h: 'Why names need encoding',
      p: [
        'A model multiplies inputs by weights and adds them up, or compares them with thresholds. "Paris" cannot be multiplied. An encoding is a rule that turns each level of a category into one or more numbers.',
        'The rule is not neutral. Whatever structure the numbers have, order, distance, size, the model will treat as real. A good encoding adds no structure that is not in the data.',
      ],
    },
    {
      h: 'Ordinal and one-hot',
      p: [
        'Ordinal encoding maps each level to an integer. It is right when the levels have an order (small, medium, large) and wrong when they do not, because a linear or distance-based model will read level 2 as twice level 1.',
        'One-hot encoding gives a category with k levels k columns of 0s and 1s, with exactly one 1 per row. Every level gets its own weight and no order is implied. The cost is width: a column with 10,000 levels becomes 10,000 mostly-zero columns, usually stored as a sparse matrix. In a linear model with an intercept the k columns always sum to 1, which makes them perfectly collinear, so one column is dropped.',
      ],
      formula: 'one-hot("Oslo") over [Lima, Oslo, Paris] = [0, 1, 0]',
    },
    {
      h: 'Target encoding and hashing',
      p: [
        'Target (mean) encoding replaces each level with the average of the label over rows with that level: one dense column, however many levels there are. A level seen only once gets an extreme, unreliable average, so the estimate is smoothed towards the global mean, with rare levels pulled hardest.',
        'The hashing trick sends each level through a hash function and takes the result modulo B, the number of columns you chose. Width is fixed in advance and no vocabulary has to be stored, so new levels never break the pipeline. The price is collisions: two levels can land in the same column and become indistinguishable.',
      ],
      formula: 'target(level) = (n · mean_level + m · mean_global) / (n + m)        bucket = hash(level) mod B',
    },
    {
      h: 'Learned embeddings',
      p: [
        'An embedding is a table with one row of d trainable numbers per level. The integer id of a level selects its row, and those numbers are updated by gradient descent along with the rest of the network. Levels that behave alike end up with similar vectors.',
        'This is exactly how a language model handles tokens: the token id indexes a row of the embedding matrix. Selecting a row is mathematically the same as multiplying a one-hot vector by the table, without ever building the one-hot vector.',
      ],
    },
  ],

  toolsNote: 'Each encoder has a fit step that learns a vocabulary or statistics from training rows, and a transform step that applies it.',
  tools: [
    { name: 'scikit-learn OneHotEncoder', kind: 'transformer', note: 'fit records the distinct levels per column; transform emits a sparse 0/1 matrix. drop="first" removes one column per feature, and handle_unknown controls what happens to unseen levels.' },
    { name: 'scikit-learn OrdinalEncoder', kind: 'transformer', note: 'Maps levels to integers 0…k−1, in sorted order unless you pass the true order yourself.' },
    { name: 'scikit-learn TargetEncoder', kind: 'transformer', note: 'Replaces a level with a smoothed mean of the target. fit_transform uses internal cross-fitting, so each training row is encoded from folds that did not contain it.' },
    { name: 'scikit-learn FeatureHasher', kind: 'transformer', note: 'Applies a signed 32-bit MurmurHash3 to each feature name and uses the result modulo n_features as the column index. Stateless: there is nothing to fit.' },
    { name: 'category_encoders', kind: 'library', note: 'A collection of further schemes behind the same fit and transform interface, including leave-one-out and weight-of-evidence encoders.' },
    { name: 'CatBoost', kind: 'gradient boosting', note: 'Encodes categories internally with ordered target statistics: each row\'s value is computed only from rows that come before it in a random permutation, which prevents the label leaking.' },
    { name: 'PyTorch nn.Embedding', kind: 'layer', note: 'A trainable lookup table of shape (levels, d). The forward pass indexes rows by integer id; gradients flow back only to the rows that were looked up.' },
  ],

  pipeline: {
    stages: ['Clean', 'Split', 'Fit encoder on train', 'Transform all splits', 'Train model', 'Serve with same encoder'],
    active: 2,
    note: 'The vocabulary and any target statistics are learned from training rows and reused unchanged, so the pipeline also has to decide what to do with a level it has never seen.',
  },

  pitfalls: [
    'Integer-coding an unordered category for a linear or distance-based model. The integers invent an order and a spacing that the model will use.',
    'Target encoding computed on the same rows the model trains on. Each row\'s own label is inside its feature. Compute it out-of-fold, or use an ordered scheme.',
    'Keeping all k one-hot columns in an unregularised linear model with an intercept. They are perfectly collinear; drop one.',
    'One-hot encoding a column with tens of thousands of levels. Most columns will be nearly empty; consider hashing, target encoding or an embedding.',
    'Forgetting unseen levels. A city that appears for the first time in production needs a defined behaviour: an all-zero row, a shared "other" level or the global mean.',
  ],

  takeaways: [
    'An encoding turns levels into numbers, and the model will believe whatever structure those numbers have.',
    'One-hot is the safe default for a handful of unordered levels; ordinal is for levels with a true order.',
    'Target encoding and hashing keep the width fixed for high-cardinality columns, at the cost of leakage risk and collisions.',
    'An embedding is a trainable lookup table indexed by integer id, the same mechanism as token embeddings in a language model.',
  ],

  sources: [
    { title: 'scikit-learn user guide: Encoding categorical features', url: 'https://scikit-learn.org/stable/modules/preprocessing.html#encoding-categorical-features' },
    { title: 'Google Machine Learning Crash Course: Working with categorical data', url: 'https://developers.google.com/machine-learning/crash-course/categorical-data' },
    { title: 'Micci-Barreca, "A preprocessing scheme for high-cardinality categorical attributes" (2001)', url: 'https://dl.acm.org/doi/10.1145/507533.507538' },
    { title: 'Weinberger et al., "Feature Hashing for Large Scale Multitask Learning" (2009)', url: 'https://arxiv.org/abs/0902.2206' },
    { title: 'Prokhorenkova et al., "CatBoost: unbiased boosting with categorical features" (2018)', url: 'https://arxiv.org/abs/1706.09516' },
  ],

  build(s) {
    const { u } = s;
    const m = s.slider('m', { label: 'Target smoothing m', min: 0, max: 10, step: 1, value: 2 });
    const B = s.slider('B', { label: 'Hash buckets B', min: 2, max: 6, step: 1, value: 4 });

    // ---- the real arithmetic
    const N = CITY.length, k = LEVELS.length;
    const code = CITY.map((c) => LEVELS.indexOf(c));
    const onehot = code.map((c) => LEVELS.map((_, j) => (j === c ? 1 : 0)));
    const g = u.mean(Y);
    const cnt = LEVELS.map((l) => CITY.filter((c) => c === l).length);
    const sumY = LEVELS.map((l) => u.sum(Y.filter((_, i) => CITY[i] === l)));
    const rawMean = LEVELS.map((_, j) => sumY[j] / cnt[j]);
    const smooth = LEVELS.map((_, j) => (sumY[j] + m * g) / (cnt[j] + m));
    // leave-one-out: encode row i from every row except itself
    const loo = Y.map((y, i) => {
      const j = code[i], gi = (u.sum(Y) - y) / (N - 1), den = cnt[j] - 1 + m;
      return den > 0 ? (sumY[j] - y + m * gi) / den : gi;
    });
    const hashes = LEVELS.map(toyHash), bucket = hashes.map((h) => h % B);
    const hashRows = code.map((c) => u.range(B, (j) => (j === bucket[c] ? 1 : 0)));
    const clash = LEVELS.map((l, j) => LEVELS.filter((_, i) => i !== j && bucket[i] === bucket[j])).findIndex((a) => a.length);
    const clashPair = clash >= 0 ? LEVELS.filter((_, i) => bucket[i] === bucket[clash]) : [];
    const oslo = CITY.indexOf('Oslo');

    // ---- left: the raw column and the label
    const PITCH = 54, ROW0 = 104, MID = ROW0 + (N - 1) * PITCH / 2;
    s.text({ x: 82, y: 62, text: 'CITY', size: 13, weight: 600, tone: 'muted' });
    const toks = CITY.map((c, i) => s.token({ text: c, x: 82, y: ROW0 + i * PITCH, w: 104, size: 17, tone: TONE[c] }));
    s.matrix({ x: 180, y: MID, cell: 48, gap: 6, values: Y.map((v) => [v]), showValues: true, digits: 0, tone: 'green', title: 'bought' });
    const encX = (cols) => 236 + (cols * 54 - 6) / 2;
    const enc = s.matrix({ x: encX(1), y: MID, cell: 48, gap: 6, values: code.map((c) => [c]), range: [0, 2], showValues: true, digits: 0, tone: 'amber', title: 'integer code', opacity: 0 });
    
    

    // ---- right: one explanatory panel per method
    const intro = s.text({ x: 740, y: 270, size: 21, tone: 'muted', text: 'prediction = w₁·x₁ + w₂·x₂ + …\n\n"Paris" cannot be multiplied by a weight.\nIt has to become numbers first.' });
    const line = s.plot({
      x: 780, y: 200, w: 400, h: 230, xRange: [-0.6, 2.6], yRange: [0, 1], ticks: false, grid: false, xLabel: 'the code, read as a quantity', title: 'what a linear model sees', opacity: 0,
      lines: [{ x1: -0.6, y1: 0.35, x2: 2.6, y2: 0.35, tone: 'muted', width: 2, opacity: 1 }],
      marks: LEVELS.map((l, j) => ({ x: j, y: 0.35, tone: TONE[l], r: 10, label: `${l} = ${j}`, opacity: 1 })),
    });
    const bars = s.bars({ x: 780, y: 220, w: 400, h: 320, labels: LEVELS.map((l, j) => `${l} (n=${cnt[j]})`), values: rawMean, max: 1.1, tone: 'amber', title: `share who bought, per city · global mean ${g.toFixed(3)}`, opacity: 0 });
    const hashCode = s.code({
      x: 780, y: 200, w: 400, size: 15, title: `bucket = hash(level) mod ${B}`, opacity: 0,
      lines: LEVELS.map((l, j) => `${l.padEnd(5)}  hash ${hashes[j]}  mod ${B} = ${bucket[j]}`),
    });
    const embT = s.matrix({ x: 800, y: 230, cell: 72, gap: 6, values: LEVELS.map((l) => EMB[l]), range: [-0.7, 0.7], diverging: true, showValues: true, digits: 2, tone: 'violet', rowLabels: LEVELS, colLabels: ['dim 1', 'dim 2'], title: 'embedding table · trainable', opacity: 0 });
    const summary = s.bars({ x: 780, y: 270, w: 400, h: 380, horizontal: true, labelW: 150, labels: ['ordinal', 'one-hot', 'target', `hashing, B=${B}`, 'embedding, d=2'], values: [1, k, 1, B, 2], max: 6, digits: 0, tone: 'amber', title: 'columns produced for this 3-level category', opacity: 0 });
    const side = s.text({ x: 780, y: 440, size: 17, tone: 'ink', text: '', opacity: 0 });
    const setEnc = (values, props) => enc.set({ opacity: 1, values, x: encX(values[0].length), colLabels: [], hl: [], hlRow: -1, ...props });

    s.step('A column of names', `Eight shop visits: the customer's city and whether they bought. There are ${k} distinct cities, called levels. A model can only do arithmetic, so the city column must be turned into numbers.`, () => {});

    s.step('Integer codes', 'The simplest rule: sort the levels and number them. Lima becomes 0, Oslo 1, Paris 2. One column, no matter how many cities there are.', () => {
      intro.hide();
      setEnc(code.map((c) => [c]), { range: [0, 2], digits: 0, title: 'integer code' });
      
    });

    s.step('An order that is not there', 'A linear model multiplies the code by one weight, so it must treat Paris as twice Oslo, and Oslo as exactly halfway between Lima and Paris. That is fine for small, medium, large. For cities it is invented structure.', () => {
      line.show();
      side.set({ opacity: 1, text: 'effects: w·0, then w·1, then w·2\none weight, three evenly spaced effects' });
      side.moveTo(780, 400);
    });

    s.step('One-hot encoding', `Give each level its own column and put a single 1 in each row. Row 4 is Oslo, so it becomes [${onehot[oslo].join(', ')}]. Each city now gets its own weight, and no city is larger than another.`, () => {
      line.hide();
      setEnc(onehot, { range: [0, 1], digits: 0, title: 'one-hot', colLabels: LEVELS, hl: LEVELS.map((_, j) => [oslo, j]) });
      side.set({ text: `${k} levels → ${k} columns\nexactly one 1 in every row\n\n10,000 levels → 10,000 columns,\nalmost all zeros (stored sparse)` });
      side.moveTo(780, 270);
    });

    s.step('Drop one column', 'The three columns always add up to 1, so any one can be worked out from the other two. In a linear model with an intercept that redundancy makes the weights ambiguous, so one column is dropped: all zeros now means Lima.', () => {
      setEnc(onehot.map((r) => r.slice(1)), { range: [0, 1], digits: 0, title: 'one-hot, first dropped', colLabels: LEVELS.slice(1) });
      side.set({ text: `Lima + Oslo + Paris = 1 in every row\n\nkeep ${k - 1} columns\n[0, 0] is the baseline level, Lima` });
    });

    s.step('Target encoding', `Replace each city with the share of its rows that bought. Paris: ${sumY[2]} of ${cnt[2]} = ${rawMean[2].toFixed(2)}. Lima: ${sumY[1 - 1]} of ${cnt[0]} = ${rawMean[0].toFixed(2)}. Oslo: ${sumY[1]} of ${cnt[1]} = ${rawMean[1].toFixed(2)}. One dense column, even with thousands of levels.`, () => {
      setEnc(code.map((c) => [rawMean[c]]), { range: [0, 1], digits: 2, title: 'target mean' });
      side.set({ opacity: 0 });
      bars.set({ opacity: 1, values: rawMean, hl: 1 });
    });

    s.step('Smooth rare levels', m === 0
      ? `Oslo's ${rawMean[1].toFixed(2)} rests on a single visit. With m = 0 there is no smoothing, so that one row is taken at face value. Raise m to pull rare levels towards the global mean of ${g.toFixed(3)}.`
      : `Oslo's ${rawMean[1].toFixed(2)} rests on a single visit. Blend each mean with the global mean ${g.toFixed(3)}, weighted as if m = ${m} extra average rows were added: Oslo = (${sumY[1]} + ${m} × ${g.toFixed(3)}) / (${cnt[1]} + ${m}) = ${smooth[1].toFixed(2)}.`, () => {
      setEnc(code.map((c) => [smooth[c]]), { range: [0, 1], digits: 2, title: `target, m = ${m}` });
      bars.set({ values: smooth, title: `smoothed with m = ${m} · global mean ${g.toFixed(3)}` });
      side.set({ opacity: 1, text: '(n · mean_city + m · mean_global) / (n + m)' });
      side.moveTo(780, 440);
    });

    s.step('The label leaks in', `Each row's own label helped compute its feature. Row 4's in-sample value is ${smooth[1].toFixed(2)}, built from its own answer. Encoded from the other seven rows only, it is ${loo[oslo].toFixed(2)}. Always encode a training row from data that excludes it.`, () => {
      setEnc(code.map((c, i) => [smooth[c], loo[i]]), { range: [0, 1], digits: 2, title: 'target encoding', colLabels: ['in', 'out'], hl: [[oslo, 0], [oslo, 1]] });
      bars.hide();
      side.set({ text: 'in: computed from all eight rows\nout: computed without the row itself\n\nA model trained on "in" learns to trust\na column that already contains the answer.' });
      side.moveTo(780, 270);
    });

    s.step('The hashing trick', `Choose the width first: B = ${B} columns. Hash each level to an integer and take it modulo ${B}. ${clashPair.length ? `${clashPair.join(' and ')} land in the same bucket, a collision: the model can no longer tell them apart.` : 'Here no two cities share a bucket. With more levels than buckets, collisions are certain.'}`, () => {
      setEnc(hashRows, { range: [0, 1], digits: 0, title: 'hashed', colLabels: u.range(B, (j) => `b${j}`) });
      hashCode.set({ opacity: 1, hl: clashPair.map((l) => LEVELS.indexOf(l)) });
      side.set({ text: 'toy hash: the sum of the character codes\nno vocabulary stored, width fixed in advance\nunseen cities still get a bucket' });
      side.moveTo(780, 400);
    });

    s.step('Learned embedding', `Keep a table with one row of trainable numbers per city. The integer code picks the row: Paris is code 2, so row 1 of the data becomes [${EMB.Paris.join(', ')}]. Training adjusts the table. Token embeddings in a language model work the same way.`, () => {
      hashCode.hide();
      setEnc(CITY.map((c) => EMB[c]), { range: [-0.7, 0.7], diverging: true, digits: 2, title: 'embedding', colLabels: ['d1', 'd2'], hl: [[0, 0], [0, 1]] });
      embT.set({ opacity: 1, hl: [[LEVELS.indexOf(CITY[0]), 0], [LEVELS.indexOf(CITY[0]), 1]] });
      side.set({ text: 'lookup: row = table[code]\nsame result as one-hot × table,\nwithout building the one-hot vector' });
      side.moveTo(780, 470);
    });

    s.step('Choose by levels and model', `Few unordered levels: one-hot. A true order: ordinal. Thousands of levels: target encoding, hashing or an embedding. Tree models tolerate integer codes better than linear ones. Every choice changes what the model can learn.`, () => {
      embT.hide();
      side.hide();
      setEnc(onehot, { range: [0, 1], diverging: false, digits: 0, title: 'one-hot', colLabels: LEVELS });
      summary.show();
      toks.forEach((t) => t.glow(false));
    });
  },
};
