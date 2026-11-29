// Uniform affine quantisation of eight weights, computed live from the bit width.
const WEIGHTS = [[-0.82, 0.13, 0.41, -0.27], [0.95, -0.05, 0.63, -0.48]];
const OUTLIER = 2.6;            // replaces 0.95 when the toggle is on
const BITS = [2, 3, 4, 5, 6, 7, 8];
const PARAMS_B = 7;             // example model size, in billions of parameters

function quantise(flat, b) {
  const lo = Math.min(...flat), hi = Math.max(...flat);
  const N = 2 ** b - 1;
  const scale = (hi - lo) / N;
  const zero = -Math.round(lo / scale);
  const q = flat.map((x) => Math.min(N, Math.max(0, Math.round(x / scale) + zero)));
  const back = q.map((k) => scale * (k - zero));
  const err = back.map((v, i) => Math.abs(v - flat[i]));
  return { lo, hi, N, scale, zero, q, back, err, maxErr: Math.max(...err), meanErr: err.reduce((a, v) => a + v, 0) / err.length };
}

export default {
  id: 'quantization',
  title: 'Quantisation',
  tagline: 'Store each weight as a small integer instead of a 32-bit float. The model shrinks; a little rounding error is the price.',

  mechanism: [
    {
      h: 'Fewer bits per weight',
      p: [
        'A model\'s weights are usually trained as 32-bit or 16-bit floating-point numbers. Memory for the weights is simply the number of parameters times the bits used for each. Quantisation keeps every parameter but stores it with fewer bits, typically 8 or 4.',
        'With b bits you can name only 2ᵇ different values. So quantisation picks 2ᵇ levels, maps every weight to the nearest one, and stores the index of the level rather than the weight itself.',
      ],
      formula: 'memory ≈ parameters × bits ÷ 8   bytes',
    },
    {
      h: 'Uniform affine quantisation',
      p: [
        'The simplest scheme spaces the levels evenly between the smallest and largest weight in a tensor. Two numbers describe the grid: the scale s, which is the gap between neighbouring levels, and the zero-point z, which is the integer that represents the real value 0.',
        'To quantise, divide by the scale, round to the nearest integer and shift by the zero-point. Reversing the steps gives the value a code stands for. Some runtimes convert codes back to floats before computing; integer kernels work on the codes directly and fold s and z into the arithmetic. The integer codes are stored; s and z are stored once per tensor, or in practice once per channel or small block of weights.',
      ],
      formula: 's = (max − min) / (2ᵇ − 1)     q = round(x / s) + z     x̂ = s·(q − z)',
    },
    {
      h: 'The error and where it comes from',
      p: [
        'Rounding moves each weight by at most half a step, s/2. Removing one bit halves the number of levels and so roughly doubles the step and the worst-case error. That is why quality loss is usually small at 8 bits and grows quickly below 4.',
        'Because the grid must span the whole range, one unusually large weight stretches it and wastes levels on empty space. Practical methods deal with this by clipping the range, using a separate scale for each channel or block, or placing levels unevenly where the weights actually are.',
      ],
      formula: '| x̂ − x | ≤ s / 2',
    },
    {
      h: 'When the rounding happens',
      p: [
        'Post-training quantisation converts a model that is already trained. The better methods run a small calibration dataset through the model and choose scales, or adjust the remaining weights, to keep each layer\'s output close to the original.',
        'Quantisation-aware training simulates the rounding during training so the weights learn to tolerate it. It costs a training run but holds up better at very low bit widths.',
        'Two related techniques do something different: distillation trains a smaller student model, and pruning removes weights. Quantisation changes neither the architecture nor the parameter count.',
      ],
    },
  ],

  toolsNote: 'Every tool below performs some version of the divide, round and store step. They differ in how they choose the levels and what hardware runs the result.',
  tools: [
    { name: 'llama.cpp / GGUF', kind: 'runtime + format', note: 'Converts a model to a GGUF file whose tensors are stored in block-wise quantised formats (the Q4, Q5, Q8 families), each block with its own scale, and runs it on CPUs and consumer GPUs.' },
    { name: 'bitsandbytes', kind: 'library', note: 'Loads Hugging Face models with 8-bit or 4-bit weights on the fly. Its NF4 format places the 16 levels at quantiles of a normal distribution instead of spacing them evenly.' },
    { name: 'GPTQ', kind: 'algorithm', note: 'Quantises a layer\'s weights one at a time and adjusts the not-yet-quantised weights to compensate, using calibration data to measure the effect on the layer\'s output.' },
    { name: 'AWQ', kind: 'algorithm', note: 'Uses activation statistics from calibration data to find the weights that matter most and rescales them before rounding so they lose less precision.' },
    { name: 'llm-compressor', kind: 'library', note: 'Applies calibration-based methods such as GPTQ and AWQ to Hugging Face models and saves them in a form inference servers can load.' },
    { name: 'ONNX Runtime · TensorRT', kind: 'runtime', note: 'Quantise exported models to 8-bit integers and run the arithmetic with integer kernels, which is faster on many CPUs and accelerators.' },
    { name: 'torchao', kind: 'library', note: 'PyTorch\'s native quantisation library. It converts the weights of a trained model to lower-precision integer types, and supports quantisation-aware training, which simulates the rounding while the model trains.' },
  ],

  pipeline: {
    stages: ['Train or fine-tune', 'Calibrate', 'Quantise weights', 'Export format', 'Load in runtime', 'Serve'],
    active: 2,
    note: 'Quantisation is a deployment step. It sits between a finished model and the hardware that must hold it, and it is often what decides whether a model fits on a given GPU or laptop at all.',
  },

  pitfalls: [
    'Mixing up the ratios: 16-bit to 4-bit is 4 times smaller, 32-bit to 4-bit is 8 times smaller. Check what precision the original was in.',
    'Expecting file size to equal parameters × bits ÷ 8 exactly. Real quantised files are larger because they mix precisions across tensors and store scales and metadata.',
    'Thinking quantisation makes a model smaller in parameter count. The parameters are all still there; each one is stored less precisely.',
    'Assuming quality survives any bit width. Loss is usually small at 8 bits and rises quickly below 4. Measure on your own task after quantising.',
  ],

  takeaways: [
    'Quantisation stores each weight as a b-bit integer code plus a shared scale and zero-point.',
    'q = round(x / s) + z is stored, x̂ = s·(q − z) is the value it stands for; the error is at most s/2 per weight.',
    'Each bit removed roughly doubles the step size, so error grows fast at low bit widths.',
    'Memory falls in proportion to the bits: a 7-billion-parameter model at 4 bits is about 3.5 GB of weights.',
  ],

  sources: [
    { title: 'Jacob et al., "Quantization and Training of Neural Networks for Efficient Integer-Arithmetic-Only Inference" (2017)', url: 'https://arxiv.org/abs/1712.05877' },
    { title: 'Dettmers et al., "QLoRA: Efficient Finetuning of Quantized LLMs" (2023)', url: 'https://arxiv.org/abs/2305.14314' },
    { title: 'Frantar et al., "GPTQ: Accurate Post-Training Quantization for Generative Pre-trained Transformers" (2022)', url: 'https://arxiv.org/abs/2210.17323' },
    { title: 'Chip Huyen, "AI Engineering" (2025), chapters 7 and 9 (book repository)', url: 'https://github.com/chiphuyen/aie-book' },
  ],

  build(s) {
    const { u } = s;
    const b = s.slider('bits', { label: 'Bits per weight', min: 2, max: 8, step: 1, value: 4 });
    const outlier = s.toggle('outlier', { label: 'One outlier weight (2.6)', value: false });

    // ---- the real arithmetic
    const W = WEIGHTS.map((row) => row.slice());
    if (outlier) W[1][0] = OUTLIER;
    const flat = W.flat();
    const Q = quantise(flat, b);
    const grid = (v) => [v.slice(0, 4), v.slice(4)];
    const sweep = BITS.map((k) => quantise(flat, k));
    const sig = (v) => Number(v.toPrecision(3)).toString();
    const f2 = (v) => v.toFixed(2);
    const gb = (bits) => (PARAMS_B * bits) / 8;
    const EX = 2;                                      // the weight 0.41, used as the worked example
    const exRaw = flat[EX] / Q.scale;

    // staircase: the value each original weight is stored as
    const pad = 0.08 * (Q.hi - Q.lo);
    const X = [Q.lo - pad, Q.hi + pad];
    const stair = [[X[0], Q.back.length ? Q.scale * (0 - Q.zero) : 0]];
    for (let k = 0; k < Q.N; k++) {
      const edge = Q.scale * (k - Q.zero + 0.5);
      stair.push([edge, Q.scale * (k - Q.zero)], [edge, Q.scale * (k + 1 - Q.zero)]);
    }
    stair.push([X[1], Q.scale * (Q.N - Q.zero)]);
    const pts = (ys, r = 6) => flat.map((x, i) => ({ x, y: ys[i], tone: 'blue', r, opacity: 1 }));
    const errLines = (o) => flat.map((x, i) => ({ x1: x, y1: x, x2: x, y2: Q.back[i], tone: 'rose', width: 3, opacity: o }));
    const bounds = (o) => [
      { x1: Q.lo, y1: X[0], x2: Q.lo, y2: X[1], tone: 'amber', width: 2, dashed: true, opacity: o },
      { x1: Q.hi, y1: X[0], x2: Q.hi, y2: X[1], tone: 'amber', width: 2, dashed: true, opacity: o },
    ];

    // ---- layout
    const plot = s.plot({
      x: 255, y: 262, w: 470, h: 444, xRange: X, yRange: X, xLabel: 'original weight x', yLabel: 'value the model computes with', title: 'eight weights',
      series: [
        { points: [[X[0], X[0]], [X[1], X[1]]], tone: 'muted', width: 2, dashed: true },
        { points: stair, tone: 'violet', width: 2.5, opacity: 0 },
      ],
      points: pts(flat),
      lines: [...bounds(0), ...errLines(0)],
      regions: [{ x0: Q.lo, x1: Q.hi, y0: X[0], y1: X[1], tone: 'amber', opacity: 0 }],
    });
    const MX = 690, CELL = 58;
    const mW = s.matrix({ x: MX, y: 116, cell: CELL, values: W, range: [Q.lo, Q.hi], showValues: true, digits: 2, tone: 'blue', title: 'x · 32-bit floats' });
    const mQ = s.matrix({ x: MX, y: 282, cell: CELL, values: grid(Q.q), range: [0, Q.N], showValues: true, digits: 0, tone: 'violet', title: `q · ${b}-bit integer codes`, opacity: 0 });
    const mB = s.matrix({ x: MX, y: 448, cell: CELL, values: grid(Q.back), range: [Q.lo, Q.hi], showValues: true, digits: 2, tone: 'teal', title: 'x̂ · dequantised', opacity: 0 });
    const a1 = s.arrow({ from: { x: MX + 96, y: 182 }, to: { x: MX + 96, y: 218 }, tone: 'violet', opacity: 0, progress: 0 });
    const a2 = s.arrow({ from: { x: MX + 96, y: 348 }, to: { x: MX + 96, y: 384 }, tone: 'teal', opacity: 0, progress: 0 });
    const RX = 836;
    const note = (y, text, tone = 'ink') => s.text({ x: RX, y, anchor: 'start', mono: true, size: 15, tone, text, opacity: 0 });
    const tRange = note(96, `min ${f2(Q.lo)}\nmax  ${f2(Q.hi)}`, 'amber');
    const tGrid = note(160, `levels ${Q.N + 1}\ns = ${sig(Q.scale)}\nz = ${Q.zero}`, 'violet');
    const tStore = note(282, `${flat.length} × ${b} bits\n= ${flat.length * b} bits\n(was ${flat.length * 32})`, 'violet');
    const tErr = note(448, `max error\n${sig(Q.maxErr)}\ns/2 = ${sig(Q.scale / 2)}`, 'rose');
    const formula = s.text({ x: 740, y: 530, mono: true, size: 16, text: '', opacity: 0 });
    const bars = s.bars({
      x: 745, y: 268, w: 450, h: 420, horizontal: true, labels: BITS.map((k) => `${k} bits`), values: sweep.map((q) => q.meanErr), digits: 3, labelW: 86,
      title: 'mean rounding error of these weights', tone: 'rose', hl: BITS.indexOf(b), hlTone: 'amber', opacity: 0,
    });
    const mem = s.bars({
      x: 745, y: 268, w: 450, h: 420, horizontal: true, labels: ['32-bit float', '16-bit float', '8-bit', '4-bit', `${b}-bit (slider)`], values: [gb(32), gb(16), gb(8), gb(4), gb(b)], digits: 1, labelW: 136,
      title: `${PARAMS_B} billion parameters · gigabytes of weights`, tone: 'blue', hl: 4, hlTone: 'amber', opacity: 0,
    });
    const tables = [mW, mQ, mB, a1, a2, tRange, tGrid, tStore, tErr];
    const intro = s.text({ x: 745, y: 350, size: 21, tone: 'muted', text: `Every weight is a 32-bit float.\n${flat.length} weights × 32 bits = ${flat.length * 32} bits.\n\nCan the same weights be kept\nin far fewer bits?` });

    s.step('Weights are decimals', `Eight weights from one layer${outlier ? ', one of them an outlier at 2.6' : ''}. Each is stored as a 32-bit float, so these eight take ${flat.length * 32} bits. The plot shows every weight on the diagonal: what is stored is exactly the original.`, () => {});

    s.step('Find the range', `Quantisation starts by measuring the tensor: the smallest weight is ${f2(Q.lo)} and the largest is ${f2(Q.hi)}. The grid of allowed values must cover everything in between.`, () => {
      plot.set({ lines: [...bounds(1), ...errLines(0)], regions: [{ x0: Q.lo, x1: Q.hi, y0: X[0], y1: X[1], tone: 'amber', opacity: 0.6 }] });
      tRange.show();
    });

    s.step(`Lay down ${Q.N + 1} levels`, `With ${b} bits there are 2^${b} = ${Q.N + 1} codes. Space them evenly: the step is s = (${f2(Q.hi)} − (${f2(Q.lo)})) ÷ ${Q.N} = ${sig(Q.scale)}. Each flat tread of the staircase is one level.${outlier ? ' The outlier stretched the range, so the steps are wider than the other seven weights need.' : ''}`, () => {
      plot.set({ series: [{ points: [[X[0], X[0]], [X[1], X[1]]], tone: 'muted', width: 2, dashed: true }, { points: stair, tone: 'violet', width: 2.5, opacity: 1 }], title: `eight weights on a ${b}-bit grid` });
      tGrid.show();
    });

    s.step('Round to an integer code', `Divide by the step, round, add the zero-point z = ${Q.zero}. For the weight ${f2(flat[EX])}: ${f2(flat[EX])} ÷ ${sig(Q.scale)} = ${f2(exRaw)}, which rounds to ${Math.round(exRaw)}, plus ${Q.zero} gives code ${Q.q[EX]}.`, () => {
      intro.hide();
      mQ.set({ opacity: 1, hl: [[0, EX]] });
      mW.set({ hl: [[0, EX]] });
      a1.set({ opacity: 1, progress: 1 });
      formula.set({ opacity: 1, text: 'q = round(x / s) + z' });
    });

    s.step('Store only the codes', `The file keeps the eight ${b}-bit integers, plus s and z once for the whole tensor. That is ${flat.length * b} bits instead of ${flat.length * 32}: ${sig(32 / b)} times smaller than 32-bit floats.`, () => {
      mW.set({ opacity: 0.3, hl: [] });
      mQ.set({ hl: [] });
      tStore.show();
    });

    s.step('What a code stands for', `Each code stands for the number x̂ = s × (q − z), whether the runtime converts it back to a float or computes on the integers directly. For code ${Q.q[EX]}: ${sig(Q.scale)} × (${Q.q[EX]} − ${Q.zero}) = ${f2(Q.back[EX])}. The weight ${f2(flat[EX])} has moved onto its nearest level.`, () => {
      mW.set({ opacity: 1 });
      mB.set({ opacity: 1, hl: [[0, EX]] });
      a2.set({ opacity: 1, progress: 1 });
      plot.set({ points: pts(Q.back) });
      formula.set({ text: 'q = round(x / s) + z ,  x̂ = s · (q − z)' });
    });

    s.step('Rounding error', `The red segments are the errors. Rounding never moves a weight further than half a step: s/2 = ${sig(Q.scale / 2)}. The largest error here is ${sig(Q.maxErr)}.${outlier ? ' Seven weights share only the bottom of the grid.' : ''}`, () => {
      mB.set({ hl: [] });
      plot.set({ lines: [...bounds(0.5), ...errLines(1)] });
      tErr.show();
    });

    s.step('Fewer bits, coarser grid', `The same eight weights at every bit width. Each bit removed roughly doubles the step and the error: ${sig(sweep[BITS.indexOf(8)].meanErr)} at 8 bits, ${sig(sweep[BITS.indexOf(4)].meanErr)} at 4, ${sig(sweep[0].meanErr)} at 2.`, () => {
      s.hide(tables, formula);
      bars.show();
    });

    s.step('What it buys: memory', `Memory is parameters × bits ÷ 8. A ${PARAMS_B}-billion-parameter model needs ${gb(32)} GB of weights at 32 bits, ${gb(16)} GB at 16, ${gb(4)} GB at 4. At ${b} bits: ${sig(gb(b))} GB, before the overhead real files add.`, () => {
      bars.hide();
      mem.show();
    });

    s.step('Same weights, fewer bits', `Nothing was removed: all eight weights are still there, each stored in ${b} bits and off by at most ${sig(Q.scale / 2)}. Quantisation trades a little precision for a model that fits on smaller hardware.`, () => {
      mem.hide();
      s.show(tables, formula);
    });
  },
};
