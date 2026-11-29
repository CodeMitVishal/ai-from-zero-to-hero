// Batch norm, layer norm and RMS norm on one small matrix of activations (rows = samples, columns = features).
const X0 = [
  [2, 8, -1, 1],
  [4, 2, 3, 3],
  [6, 6, 1, 0],
  [8, 4, 1, 2],
];
const NEW = [3, 7, 0, 2]; // one new sample arriving at inference time
const EPS = 1e-5;
const FEATS = ['f1', 'f2', 'f3', 'f4'];
const FOCUS_F = 1; // feature f2 for the batch-norm walk-through
const FOCUS_S = 1; // sample 2 for the layer-norm walk-through (the one the slider rescales)

export default {
  id: 'normalization-layers',
  title: 'Batch, layer & RMS normalisation',
  tagline: 'Re-centre and re-scale activations inside the network so every layer receives numbers in a steady, trainable range.',

  mechanism: [
    {
      h: 'One formula, different axes',
      p: [
        'As weights change during training, the size of the numbers flowing through a network drifts. Layers downstream have to keep adapting, and gradients can shrink or blow up. A normalisation layer fixes the scale: take a group of activations, subtract their mean, divide by their standard deviation.',
        'The result has mean 0 and variance 1. Two learned parameters per feature, a scale γ and a shift β, are then applied so the network can still choose any scale it finds useful. The three common variants differ only in which group of numbers the statistics are taken over.',
      ],
      formula: 'x̂ = (x − μ) / √(σ² + ε)        y = γ · x̂ + β',
    },
    {
      h: 'Batch normalisation',
      p: [
        'BatchNorm computes μ and σ² for each feature (or channel) across the examples in the mini-batch. Each feature is therefore normalised separately, using the other examples as its reference.',
        'A single example at inference has no batch to compare with, so during training the layer also keeps running averages of the mean and variance and uses those in evaluation mode. This gives BatchNorm two behaviours, and makes it unreliable with very small batches, where the statistics are noisy. The original explanation for why it helps, reducing "internal covariate shift", is disputed; later work attributes the benefit to a smoother loss landscape.',
      ],
      formula: 'μ_B, σ_B² computed per feature, across the batch',
    },
    {
      h: 'Layer normalisation',
      p: [
        'LayerNorm applies the same formula but takes the statistics across the features of one example. Each example, and in a transformer each token position, is normalised on its own.',
        'Nothing depends on the batch, so the layer behaves identically in training and inference, works with a batch of one, and suits sequences of varying length. That is why transformers use it.',
      ],
      formula: 'μ, σ² computed per example, across its features',
    },
    {
      h: 'RMSNorm',
      p: [
        'RMSNorm drops the mean subtraction. It divides each example\'s vector by its root-mean-square and multiplies by a learned gain. This is cheaper than LayerNorm and works about as well in practice; LLaMA-family models use it.',
        'In current transformers the normalisation is usually placed before each attention and MLP sub-layer, inside the residual branch (pre-norm), which keeps the residual path itself untouched.',
      ],
      formula: 'RMS(x) = √( mean(xᵢ²) )        y = g · x / RMS(x)',
    },
  ],

  toolsNote: 'All of these are standard layers. What matters is knowing which axis each one normalises over and whether it behaves differently in evaluation mode.',
  tools: [
    { name: 'PyTorch nn.BatchNorm1d / BatchNorm2d', kind: 'framework', note: 'Normalise each feature or channel over the batch (and spatial positions), keep running_mean and running_var buffers, and switch to those buffers under model.eval().' },
    { name: 'PyTorch nn.LayerNorm', kind: 'framework', note: 'Normalises over the last dimension(s) of each example, with learned weight (γ) and bias (β). No running statistics, so train and eval are identical.' },
    { name: 'PyTorch nn.RMSNorm', kind: 'framework', note: 'Divides by the root-mean-square over the last dimension(s) and applies a learned scale; no mean subtraction and no bias.' },
    { name: 'PyTorch nn.GroupNorm', kind: 'framework', note: 'Splits the channels of each example into groups and normalises within each group: a batch-independent alternative for convolutional networks.' },
    { name: 'Keras BatchNormalization / LayerNormalization', kind: 'framework', note: 'The same two layers; BatchNormalization uses moving averages whenever it is called with training=False.' },
    { name: 'timm', kind: 'model library', note: 'Vision models whose normalisation layer can be swapped (BatchNorm, GroupNorm, LayerNorm), useful for seeing how the choice interacts with batch size.' },
  ],

  pipeline: {
    stages: ['Input', 'Linear / attention / convolution', 'Normalisation', 'Activation', 'Next block', 'Output'],
    active: 2,
    note: 'Normalisation layers sit between the other layers of a block. Their exact position varies: after a convolution in a classic CNN, before attention and before the MLP in a pre-norm transformer.',
  },

  pitfalls: [
    'Leaving a BatchNorm model in training mode at inference. It normalises with the statistics of whatever batch arrives, so one example\'s prediction depends on its batch mates.',
    'Using BatchNorm with tiny batches. With two examples every feature normalises to +1 and −1, however far apart the two values were.',
    'Confusing the axes. BatchNorm: one feature, across examples. LayerNorm and RMSNorm: one example, across features.',
    'Repeating that BatchNorm works by reducing internal covariate shift as if it were settled. That explanation is disputed.',
  ],

  takeaways: [
    'Normalisation layers subtract a mean and divide by a standard deviation, then apply a learned scale and shift.',
    'BatchNorm takes statistics across the batch and needs running averages at inference.',
    'LayerNorm takes them across the features of one example, so it is independent of the batch: the choice for transformers.',
    'RMSNorm skips the mean and divides by the root-mean-square only.',
  ],

  sources: [
    { title: 'Ioffe & Szegedy, "Batch Normalization" (2015)', url: 'https://arxiv.org/abs/1502.03167' },
    { title: 'Ba, Kiros & Hinton, "Layer Normalization" (2016)', url: 'https://arxiv.org/abs/1607.06450' },
    { title: 'Zhang & Sennrich, "Root Mean Square Layer Normalization" (2019)', url: 'https://arxiv.org/abs/1910.07467' },
    { title: 'Santurkar et al., "How Does Batch Normalization Help Optimization?" (2018)', url: 'https://arxiv.org/abs/1805.11604' },
    { title: 'PyTorch docs: torch.nn.LayerNorm', url: 'https://pytorch.org/docs/stable/generated/torch.nn.LayerNorm.html' },
  ],

  build(s) {
    const { u } = s;
    const k = s.slider('k', { label: 'Multiply sample 2 by', min: 0.5, max: 4, step: 0.5, value: 1 });
    const B = s.slider('B', { label: 'Batch size', min: 2, max: 4, step: 1, value: 4 });
    const f = (v, d = 2) => (Object.is(Number(v.toFixed(d)), -0) ? 0 : v).toFixed(d).replace('-', '−');

    // ---- the real arithmetic
    const X = X0.slice(0, B).map((row, i) => (i === FOCUS_S ? row.map((v) => v * k) : row.slice()));
    const col = (j) => X.map((r) => r[j]);
    const stat = (a) => { const mu = u.mean(a); const va = u.mean(a.map((v) => (v - mu) ** 2)); return { mu, sd: Math.sqrt(va + EPS) }; };
    const cs = FEATS.map((_, j) => stat(col(j))); // per feature, across the batch
    const rs = X.map(stat); // per sample, across features
    const rms = X.map((r) => Math.sqrt(u.mean(r.map((v) => v * v)) + EPS));
    const BN = X.map((r) => r.map((v, j) => (v - cs[j].mu) / cs[j].sd));
    const LN = X.map((r, i) => r.map((v) => (v - rs[i].mu) / rs[i].sd));
    const RN = X.map((r, i) => r.map((v) => v / rms[i]));
    const newHat = NEW.map((v, j) => (v - cs[j].mu) / cs[j].sd);
    const rows = u.range(B, (i) => `s${i + 1}`);
    const fc = col(FOCUS_F), fr = X[FOCUS_S];

    // ---- layout: input (left) → statistics → output (right)
    const head = s.text({ x: 500, y: 30, text: 'a batch of activations: one row per sample, one column per feature', size: 18, weight: 600 });
    const C = 60, Y = 236;
    const mX = s.matrix({ x: 180, y: Y, cell: C, gap: 4, values: X, range: [-8, 8], diverging: true, showValues: true, digits: 1, tone: 'blue', rowLabels: rows, colLabels: FEATS, title: 'activations x' });
    const mOut = s.matrix({ x: 820, y: Y, cell: C, gap: 4, values: BN, range: [-2, 2], diverging: true, showValues: true, digits: 2, tone: 'green', rowLabels: rows, colLabels: FEATS, title: 'normalised x̂', opacity: 0 });
    const colStats = s.matrix({ x: 180, y: 462, cell: C, gap: 4, values: [cs.map((c) => c.mu), cs.map((c) => c.sd)], range: [-8, 8], diverging: true, showValues: true, digits: 2, tone: 'amber', rowLabels: ['μ', 'σ'], title: 'per feature, across the batch', opacity: 0 });
    const rowStats = s.matrix({ x: 392, y: Y, cell: C, gap: 4, values: rs.map((r) => [r.mu, r.sd]), range: [-8, 8], diverging: true, showValues: true, digits: 2, tone: 'amber', colLabels: ['μ', 'σ'], title: 'per sample', opacity: 0 });
    const gb = s.matrix({ x: 820, y: 462, cell: C, gap: 4, values: [[1, 1, 1, 1], [0, 0, 0, 0]], range: [-2, 2], diverging: true, showValues: true, digits: 1, tone: 'violet', rowLabels: ['γ', 'β'], title: 'learned γ and β (initial values)', opacity: 0 });
    const flow = s.arrow({ from: mX, to: mOut, label: 'x̂ = (x − μ) / σ', tone: 'amber', width: 2.6, opacity: 0, progress: 0 });
    const note = s.code({ x: 500, y: 468, w: 336, size: 14, title: 'why normalise', lines: ['values on different scales', 'drift as the weights change;', 'the next layer must keep up'] });
    const walk = [mX, mOut, colStats, rowStats, gb, flow, note];

    // ---- final comparison
    const cmp = [
      s.matrix({ x: 180, y: 240, cell: 56, gap: 4, values: BN, range: [-2, 2], diverging: true, showValues: true, digits: 2, tone: 'green', rowLabels: rows, colLabels: FEATS, title: 'BatchNorm: down each column', hlCol: -1, opacity: 0 }),
      s.matrix({ x: 500, y: 240, cell: 56, gap: 4, values: LN, range: [-2, 2], diverging: true, showValues: true, digits: 2, tone: 'green', colLabels: FEATS, title: 'LayerNorm: along each row', opacity: 0 }),
      s.matrix({ x: 820, y: 240, cell: 56, gap: 4, values: RN, range: [-2, 2], diverging: true, showValues: true, digits: 2, tone: 'green', colLabels: FEATS, title: 'RMSNorm: row ÷ its RMS', opacity: 0 }),
    ];
    const uses = s.code({ x: 500, y: 464, w: 720, size: 15, title: 'where each is used', lines: ['BatchNorm   convolutional networks; needs a real batch and running averages', 'LayerNorm   transformers (BERT, GPT); the same in training and inference', 'RMSNorm     LLaMA-family transformers; LayerNorm without the mean'], opacity: 0 });

    s.step('Numbers that drift', `Here are the activations of one layer for a batch of ${B} samples. Features sit on different scales, and those scales shift as training changes the weights. A normalisation layer puts them back in a standard range.`, () => {});

    s.step('BatchNorm: one feature', `Batch normalisation looks down one column: a single feature across the batch. For ${FEATS[FOCUS_F]} the values are (${fc.map((v) => f(v, 1)).join(', ')}): mean μ = ${f(cs[FOCUS_F].mu)}, standard deviation σ = ${f(cs[FOCUS_F].sd)}.`, () => {
      head.set({ text: 'BatchNorm: statistics down each column (one feature, across the batch)' });
      mX.set({ hlCol: FOCUS_F });
      colStats.set({ opacity: 1, hlCol: FOCUS_F });
      note.set({ title: `feature ${FEATS[FOCUS_F]}`, lines: [`μ = mean = ${f(cs[FOCUS_F].mu)}`, `σ = √(variance + ε) = ${f(cs[FOCUS_F].sd)}`, 'ε = 0.00001 avoids dividing by 0'] });
    });

    s.step('Subtract, then divide', `Subtract the mean and divide by the standard deviation. The first value becomes (${f(fc[0], 1)} − ${f(cs[FOCUS_F].mu)}) / ${f(cs[FOCUS_F].sd)} = ${f(BN[0][FOCUS_F])}. The column now has mean 0 and variance 1.`, () => {
      mOut.set({ opacity: 1, hlCol: FOCUS_F });
      flow.set({ opacity: 1, progress: 1 });
      note.set({ title: 'normalise', lines: ['x̂ = (x − μ) / σ', `   = (${f(fc[0], 1)} − ${f(cs[FOCUS_F].mu)}) / ${f(cs[FOCUS_F].sd)}`, `   = ${f(BN[0][FOCUS_F])}`] });
    });

    s.step('Every feature, separately', `Do the same for every column with its own μ and σ. Each feature now has mean 0 and variance 1 across the batch.${B === 2 ? ' With only 2 samples every value becomes +1 or −1 (0 where the two are equal): the statistics are too noisy to be useful.' : ' Note that each sample\'s result depends on the other samples in the batch.'}`, () => {
      mX.set({ hlCol: -1 }); colStats.set({ hlCol: -1 }); mOut.set({ hlCol: -1 });
      note.set({ title: 'batch statistics', lines: ['one μ and one σ per feature', `computed from these ${B} samples`, 'change the batch, change the result'] });
    });

    s.step('Learned scale and shift', 'Forcing mean 0 and variance 1 might be too strict, so each feature gets two learned parameters: y = γ·x̂ + β. They start at γ = 1 and β = 0, which changes nothing, and training moves them wherever the loss prefers.', () => {
      gb.show().pulse();
      note.set({ title: 'the full layer', lines: ['x̂ = (x − μ) / √(σ² + ε)', 'y = γ · x̂ + β', 'γ, β: learned, one pair per feature'] });
    });

    s.step('BatchNorm at inference', `One sample arriving alone has no batch. In evaluation mode BatchNorm uses running averages of μ and σ saved during training (here, the values shown): (${NEW.join(', ')}) becomes (${newHat.map((v) => f(v)).join(', ')}).`, () => {
      head.set({ text: 'BatchNorm in evaluation mode: stored statistics, not the batch' });
      mX.set({ values: [NEW], rowLabels: ['new'], title: 'one new sample' });
      mOut.set({ values: [newHat], rowLabels: ['new'] });
      colStats.set({ title: 'running averages from training' }).glow();
      gb.hide();
      note.set({ title: 'two behaviours', lines: ['training: statistics of this batch', 'evaluation: stored running averages', 'forgetting model.eval() mixes them up'] });
    });

    s.step('LayerNorm: one sample', `Layer normalisation uses the same formula along a row: the features of one sample. For sample 2, (${fr.map((v) => f(v, 1)).join(', ')}): μ = ${f(rs[FOCUS_S].mu)}, σ = ${f(rs[FOCUS_S].sd)}, giving (${LN[FOCUS_S].map((v) => f(v)).join(', ')}).`, () => {
      head.set({ text: 'LayerNorm: statistics along each row (one sample, across its features)' });
      mX.set({ values: X, rowLabels: rows, title: 'activations x', hlRow: FOCUS_S });
      colStats.hide();
      rowStats.set({ opacity: 1, hlRow: FOCUS_S });
      flow.set({ from: rowStats });
      mOut.set({ values: LN, rowLabels: rows, hlRow: FOCUS_S });
      note.set({ title: 'sample 2', lines: [`μ = ${f(rs[FOCUS_S].mu)}     σ = ${f(rs[FOCUS_S].sd)}`, `x̂ = (${LN[FOCUS_S].map((v) => f(v)).join(', ')})`, k === 1 ? 'rescale sample 2: x̂ stays the same' : `sample 2 was multiplied by ${k}: same x̂`] });
    });

    s.step('No batch needed', `Every row is normalised on its own, so the result for one sample never depends on the others or on the batch size. Training and inference are identical. ${k === 1 ? 'Rescale sample 2 with the slider: only its inputs change, not its output.' : `Sample 2 is scaled by ${k}, yet its output row is unchanged.`}`, () => {
      mX.set({ hlRow: -1 }); rowStats.set({ hlRow: -1 }); mOut.set({ hlRow: -1 });
      note.set({ title: 'batch-independent', lines: ['one μ and one σ per sample', 'works with a batch of one', 'the choice for transformers'] });
    });

    s.step('RMSNorm: skip the mean', `RMSNorm keeps only the division. Each row is divided by its root-mean-square: for sample 2, √(mean of squares) = ${f(rms[FOCUS_S])}, giving (${RN[FOCUS_S].map((v) => f(v)).join(', ')}). No mean is subtracted, so signs are kept.`, () => {
      head.set({ text: 'RMSNorm: divide each row by its root-mean-square' });
      rowStats.set({ values: rms.map((r) => [r]), colLabels: ['RMS'], x: 362, hlRow: FOCUS_S });
      mX.set({ hlRow: FOCUS_S });
      mOut.set({ values: RN, hlRow: FOCUS_S });
      flow.set({ label: 'x̂ = x / RMS(x)' });
      note.set({ title: 'sample 2', lines: ['RMS = √( mean(xᵢ²) )', `    = ${f(rms[FOCUS_S])}`, 'y = g · x / RMS     g: learned gain'] });
    });

    s.step('Same formula, different axis', 'All three rescale activations to a standard size and then apply learned parameters. BatchNorm measures across the batch; LayerNorm and RMSNorm measure within one sample, which is why transformers use them.', () => {
      s.hide(walk);
      s.show(cmp, uses);
      cmp[0].set({ hlCol: FOCUS_F }); cmp[1].set({ hlRow: FOCUS_S }); cmp[2].set({ hlRow: FOCUS_S });
      head.set({ text: 'the same activations, normalised three ways' });
    });
  },
};
