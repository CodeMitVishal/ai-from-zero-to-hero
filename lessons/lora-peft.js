// LoRA on one 6×6 weight matrix. B and A are really trained by gradient descent
// to reproduce the update that full fine-tuning would have learned.
const D = 6;
// The update a full fine-tune would learn for the new task. Built from two
// outer products, so its rank is exactly 2.
const U1 = [0.6, 0.2, -0.4, 0.0, 0.5, -0.3], V1 = [1, 0.5, 0, -0.5, 0, 0.5];
const U2 = [0.0, 0.4, 0.1, -0.5, 0.0, 0.2], V2 = [0, 0, 1, 0.5, -1, 0];
const TARGET = U1.map((a, i) => V1.map((b, j) => a * b + U2[i] * V2[j]));
const STEPS = 400, LR = 0.15, EVERY = 10;
const REAL = 4096;

const matmul = (X, Y) => X.map((row) => Y[0].map((_, j) => row.reduce((acc, v, k) => acc + v * Y[k][j], 0)));
const frob = (X) => Math.sqrt(X.reduce((acc, row) => acc + row.reduce((a, v) => a + v * v, 0), 0));

function train(r, gauss) {
  let A = Array.from({ length: r }, () => Array.from({ length: D }, () => 0.3 * gauss()));
  let B = Array.from({ length: D }, () => Array.from({ length: r }, () => 0));
  const A0 = A.map((row) => row.slice()), B0 = B.map((row) => row.slice());
  const err = () => frob(matmul(B, A).map((row, i) => row.map((v, j) => v - TARGET[i][j])));
  const hist = [[0, err()]];
  for (let t = 1; t <= STEPS; t++) {
    const E = matmul(B, A).map((row, i) => row.map((v, j) => v - TARGET[i][j]));       // BA − target
    const gB = E.map((row) => A.map((a) => row.reduce((acc, v, j) => acc + v * a[j], 0))); // E·Aᵀ
    const gA = A.map((_, k) => E[0].map((__, j) => B.reduce((acc, b, i) => acc + b[k] * E[i][j], 0))); // Bᵀ·E
    B = B.map((row, i) => row.map((v, k) => v - LR * gB[i][k]));
    A = A.map((row, k) => row.map((v, j) => v - LR * gA[k][j]));
    if (t % EVERY === 0) hist.push([t, err()]);
  }
  return { A0, B0, A, B, hist, final: err() };
}

export default {
  id: 'lora-peft',
  title: 'LoRA & efficient fine-tuning',
  tagline: 'Freeze the pretrained weights and train two thin matrices whose product is the update. Same idea at any scale.',

  mechanism: [
    {
      h: 'The cost of full fine-tuning',
      p: [
        'Fine-tuning changes a model\'s weight matrices. A single matrix in a large language model can be 4096 × 4096, which is 16.8 million numbers, and there are hundreds of them. Full fine-tuning computes and stores a gradient for every one, and the result is a complete new copy of the model for each task.',
        'The observation behind LoRA (low-rank adaptation) is that the change needed for a new task is usually much simpler than the matrix it is applied to. It can be approximated well by a matrix of low rank.',
      ],
    },
    {
      h: 'A low-rank update',
      p: [
        'Keep the pretrained matrix W₀ (d × k) frozen. Beside it, learn an update ΔW written as a product: B (d × r) times A (r × k), where the rank r is far smaller than d or k. Any such product has rank at most r.',
        'The layer\'s output becomes the frozen path plus the adapter path. The constant α/r scales the adapter so that changing r does not force you to retune the learning rate.',
      ],
      formula: 'h = W₀·x + (α / r)·B·A·x',
    },
    {
      h: 'Initialisation and parameter count',
      p: [
        'A is initialised with small random values and B with zeros. Their product is therefore zero at the start, so training begins exactly at the pretrained model and moves away from it gradually.',
        'The number of trainable values per matrix is r·(d + k) instead of d·k. For d = k = 4096 and r = 8 that is 65,536 against 16,777,216, about 0.39%. Gradients and optimiser state are needed only for A and B.',
      ],
      formula: 'trainable = r·(d + k)     instead of     d·k',
    },
    {
      h: 'Merging, swapping and QLoRA',
      p: [
        'B·A has the same shape as W₀, so after training you can add it in once and deploy a single matrix: the adapted model runs at the same speed as the original. Or keep the adapter separate, and one frozen base model can serve many tasks by loading a different small file for each.',
        'QLoRA combines this with quantisation: the frozen base is loaded in 4-bit precision to save memory, and the LoRA matrices are trained on top of it in higher precision.',
        'LoRA is one member of a family called parameter-efficient fine-tuning (PEFT). All of them train a small number of new or selected parameters and leave the rest frozen.',
      ],
    },
  ],

  toolsNote: 'These libraries wrap the chosen layers of a model with the B·A side path and handle freezing, saving and merging.',
  tools: [
    { name: 'Hugging Face PEFT', kind: 'library', note: 'LoraConfig names the rank, alpha and target modules; get_peft_model wraps those layers so only A and B receive gradients, and merge_and_unload folds B·A back into the base weights.' },
    { name: 'bitsandbytes', kind: 'library', note: 'Loads the frozen base weights in 8-bit or 4-bit form so they fit in GPU memory. This is the quantised half of QLoRA.' },
    { name: 'Unsloth', kind: 'library', note: 'Faster, lower-memory LoRA and QLoRA training loops for popular open models, built on the same adapter mathematics.' },
    { name: 'Axolotl', kind: 'tool', note: 'Runs a LoRA fine-tune from a YAML description of the base model, dataset and adapter settings.' },
    { name: 'MLX-LM', kind: 'library', note: 'LoRA fine-tuning on Apple silicon using the MLX array framework.' },
    { name: 'LLaMA-Factory', kind: 'tool', note: 'A web and command-line front end for configuring adapter-based fine-tuning runs across many open models.' },
  ],

  pipeline: {
    stages: ['Pretrained model', 'Freeze base weights', 'Attach A and B', 'Train on task data', 'Merge or keep adapter', 'Serve'],
    active: 2,
    note: 'LoRA changes what is trained, not how. The data, the loss and the optimiser are those of ordinary fine-tuning; only the set of trainable parameters shrinks.',
  },

  pitfalls: [
    'The headline numbers in the LoRA paper (10,000 times fewer trainable parameters, 3 times less GPU memory) describe GPT-3 175B in one configuration. They are not constants that hold for every model.',
    'The rank r and the choice of which matrices get adapters are hyperparameters. Too low a rank cannot express the update; a higher rank than the task needs only adds parameters.',
    'Fewer trainable parameters does not mean a smaller model at inference. The frozen base is still fully there; LoRA saves training memory and storage per task.',
    'A merged adapter can only be taken out again if you kept the original weights, or the adapter itself so that B·A can be subtracted. Decide whether you need one fast model or one base with many adapters.',
  ],

  takeaways: [
    'LoRA freezes W₀ and learns ΔW = B·A with a small rank r.',
    'B starts at zero, so training starts exactly from the pretrained model.',
    'Trainable values per matrix fall from d·k to r·(d + k).',
    'The adapter can be merged for zero extra latency, or kept separate and swapped per task.',
  ],

  sources: [
    { title: 'Hu et al., "LoRA: Low-Rank Adaptation of Large Language Models" (2021)', url: 'https://arxiv.org/abs/2106.09685' },
    { title: 'Dettmers et al., "QLoRA: Efficient Finetuning of Quantized LLMs" (2023)', url: 'https://arxiv.org/abs/2305.14314' },
    { title: 'Hugging Face PEFT documentation', url: 'https://huggingface.co/docs/peft/index' },
    { title: 'Stanford CS224N (efficient adaptation lecture)', url: 'https://web.stanford.edu/class/cs224n/' },
  ],

  build(s) {
    const { u } = s;
    const r = s.slider('rank', { label: 'Rank r', min: 1, max: 3, step: 1, value: 2 });

    // ---- the real arithmetic: train every rank once (same seed), show the chosen one
    const runs = [1, 2, 3].map((k) => { const rand = u.rng(11); return train(k, () => u.gauss(rand)); });
    const run = runs[r - 1];
    const wr = u.rng(4);
    const W0 = u.range(D, () => u.range(D, () => u.round(0.5 * u.gauss(wr), 1)));
    const zero = u.range(D, () => u.range(D, () => 0));
    const BA = matmul(run.B, run.A);
    const merged = W0.map((row, i) => row.map((v, j) => v + BA[i][j]));
    const full = D * D, lora = r * (D + D);
    const realFull = REAL * REAL, realLora = r * (REAL + REAL);
    const f2 = (v) => v.toFixed(2);
    const sgn = (v) => (v < 0 ? `(${f2(v)})` : f2(v));
    // the cell of ΔW with the largest magnitude, for the hand check
    let ci = 0, cj = 0;
    BA.forEach((row, i) => row.forEach((v, j) => { if (Math.abs(v) > Math.abs(BA[ci][cj])) { ci = i; cj = j; } }));
    const terms = u.range(r, (k) => `${sgn(run.B[ci][k])}×${sgn(run.A[k][cj])}`).join(' + ');

    // ---- layout
    const CELL = 44, GAP = 4, PITCH = CELL + GAP, BIG = D * PITCH - GAP;      // 284
    const wB = r * PITCH - GAP, SMALL = 0.45, w0s = BIG * SMALL, SP = 36;
    const total = w0s + SP + wB + SP + BIG + SP + BIG;
    let cx = 500 - total / 2;
    const xW0 = cx + w0s / 2; cx += w0s; const xPlus = cx + SP / 2; cx += SP;
    const xB = cx + wB / 2; cx += wB; const xTimes = cx + SP / 2; cx += SP;
    const xA = cx + BIG / 2; cx += BIG; const xEq = cx + SP / 2; cx += SP;
    const xD = cx + BIG / 2;
    const Y = 216;
    const mat = (p) => s.matrix({ cell: CELL, gap: GAP, range: [-1, 1], diverging: true, showValues: true, digits: 2, ...p });

    const w0 = mat({ x: 250, y: 292, values: W0, tone: 'blue', title: 'W₀ · pretrained, 6 × 6' });
    const dFull = mat({ x: 720, y: Y, values: TARGET, tone: 'violet', title: 'ΔW · learned by full fine-tuning', opacity: 0 });
    const B = mat({ x: xB, y: Y, values: run.B0, tone: 'violet', title: `B ${D}×${r}`, opacity: 0 });
    const A = mat({ x: xA, y: Y, values: run.A0, tone: 'violet', title: `A ${r}×${D}`, opacity: 0 });
    const dW = mat({ x: xD, y: Y, values: zero, tone: 'violet', title: 'ΔW = B·A', opacity: 0 });
    const wNew = mat({ x: 830, y: Y, values: merged, tone: 'green', title: 'W′ = W₀ + B·A', opacity: 0 });
    const op1 = s.text({ x: 485, y: Y, text: '+', size: 34, weight: 600, tone: 'muted', opacity: 0 });
    const op2 = s.text({ x: xTimes, y: Y, text: '·', size: 40, weight: 600, tone: 'muted', opacity: 0 });
    const op3 = s.text({ x: xEq, y: Y, text: '=', size: 34, weight: 600, tone: 'muted', opacity: 0 });
    const intro = s.text({ x: 720, y: 280, size: 21, tone: 'muted', text: 'One layer of a pretrained model:\nh = W₀·x\n\nReal ones are thousands of\nrows by thousands of columns.' });
    const formula = s.text({ x: 500, y: 388, mono: true, size: 16, text: '', opacity: 0 });
    const bars = s.bars({
      x: 262, y: 478, w: 470, h: 118, horizontal: true, labels: ['full fine-tune', 'LoRA'], values: [full, 0], max: full, digits: 0, labelW: 132,
      title: 'trainable numbers for this matrix', tone: 'violet', hl: 1, hlTone: 'green', opacity: 0,
    });
    const plot = s.plot({
      x: 760, y: 474, w: 430, h: 150, xRange: [0, STEPS], yRange: [0, run.hist[0][1] * 1.1], xLabel: 'training step', title: 'fit error ‖B·A − target‖',
      series: runs.map((q, i) => ({ points: q.hist, tone: i === r - 1 ? 'violet' : 'muted', width: i === r - 1 ? 3 : 2, dashed: i !== r - 1, opacity: 0 })),
      marks: runs.map((q, i) => ({ x: STEPS * [0.82, 0.5, 0.82][i], y: q.final, r: 3, tone: i === r - 1 ? 'violet' : 'muted', label: `r = ${i + 1}`, opacity: 0 })),
      opacity: 0,
    });
    const frozen = s.text({ x: xW0, y: Y + w0s / 2 + 18, text: 'W₀ frozen', size: 14, tone: 'muted', opacity: 0 });
    const adapters = ['support', 'legal', 'SQL'].map((name, i) => s.box({ x: 700, y: 164 + i * 100, w: 260, h: 70, label: `${name} adapter`, sub: `B and A: ${lora} numbers`, tone: 'violet', opacity: 0 }));
    const base = s.text({ x: 250, y: 440, size: 17, tone: 'muted', text: 'one frozen base model, shared', opacity: 0 });
    const links = adapters.map((a) => s.arrow({ from: a, to: w0, toSide: 'right', tone: 'violet', opacity: 0, progress: 0 }));
    const series = (sel, others) => runs.map((q, i) => ({ points: q.hist, tone: i === r - 1 ? 'violet' : 'muted', width: i === r - 1 ? 3 : 2, dashed: i !== r - 1, opacity: i === r - 1 ? sel : others }));
    const marks = (o) => runs.map((q, i) => ({ x: STEPS * [0.82, 0.5, 0.82][i], y: q.final, r: 3, tone: i === r - 1 ? 'violet' : 'muted', label: `r = ${i + 1}`, opacity: o }));
    const equation = () => {
      w0.set({ x: xW0, y: Y, scale: SMALL, showValues: false, title: '', opacity: 1 });
      B.show(); A.show(); dW.show(); wNew.hide(); frozen.show();
      op1.set({ x: xPlus, opacity: 1 }); op2.show(); op3.set({ x: xEq, opacity: 1 });
    };

    s.step('One weight matrix', 'A layer of a pretrained model multiplies its input by a weight matrix W₀. This one is 6 × 6 so you can read it. In a large language model one such matrix can hold 4096 × 4096 = 16,777,216 numbers.', () => {});

    s.step('Full fine-tuning', `Fine-tuning for a new task learns an update ΔW of the same shape and adds it to W₀. Here that is ${full} numbers to train. At 4096 × 4096 it is 16.8 million per matrix, with a gradient stored for each.`, () => {
      intro.hide();
      w0.set({ y: Y });
      dFull.show();
      op1.show();
      bars.set({ opacity: 1, values: [full, 0], hl: 0, hlTone: 'violet' });
    });

    s.step('Freeze and factorise', `LoRA freezes W₀ and writes the update as B (${D}×${r}) times A (${r}×${D}). A starts with small random values and B with zeros, so B·A is all zeros: training begins exactly at the pretrained model.`, () => {
      dFull.hide();
      equation();
      w0.tone('muted');
      formula.set({ opacity: 1, text: 'h = W₀·x + (α/r)·B·A·x , with α = r here so the scale is 1' });
      bars.set({ values: [full, 0] });
    });

    s.step('Count what is trained', `B and A together hold r·(d + k) = ${r}×${D + D} = ${lora} numbers, against ${full} for the full matrix. At d = k = ${REAL} the same rank gives ${realLora.toLocaleString('en-GB')} against ${realFull.toLocaleString('en-GB')}: ${(100 * realLora / realFull).toFixed(2)}%.`, () => {
      bars.set({ values: [full, lora], hl: 1, hlTone: 'green' });
      B.pulse(); A.pulse();
    });

    s.step('Train only A and B', `Gradient descent updates the ${lora} numbers in B and A, and W₀ never moves. In this toy the target is the full fine-tuning update itself: after ${STEPS} steps the distance to it fell from ${f2(run.hist[0][1])} to ${f2(run.final)}. Real LoRA trains on the task loss.`, () => {
      B.set({ values: run.B });
      A.set({ values: run.A });
      dW.set({ values: BA });
      plot.set({ opacity: 1, series: series(1, 0) });
    });

    s.step('Check one cell', `Each cell of ΔW is a row of B times a column of A. Row ${ci + 1}, column ${cj + 1}: ${terms} = ${f2(BA[ci][cj])}. Every one of the ${full} cells is built from the same ${lora} numbers.`, () => {
      B.set({ hlRow: ci });
      A.set({ hlCol: cj });
      dW.set({ hl: [[ci, cj]] });
    });

    s.step('Rank is a budget', `This task's update has rank 2. With r = 1 the best fit leaves an error of ${f2(runs[0].final)}; r = 2 reaches ${f2(runs[1].final)} and r = 3 reaches ${f2(runs[2].final)}. Too little rank cannot express the change, extra rank adds nothing.`, () => {
      B.set({ hlRow: -1 });
      A.set({ hlCol: -1 });
      dW.set({ hl: [] });
      plot.set({ series: series(1, 0.9), marks: marks(1) });
    });

    s.step('Merge for deployment', 'B·A has the same shape as W₀. Add it once and ship a single matrix W′: the adapted model has exactly as many operations per token as the original, so no extra latency.', () => {
      B.hide(); A.hide(); op2.hide(); frozen.hide();
      formula.set({ text: 'W′ = W₀ + (α/r)·B·A , computed once after training' });
      w0.set({ x: 170, y: Y, scale: 1, showValues: true, title: 'W₀ · frozen', tone: 'blue' });
      dW.set({ x: 500 });
      op1.set({ x: 335 });
      op3.set({ x: 665 });
      wNew.show().pulse();
    });

    s.step('Or keep adapters apart', `Leave W₀ untouched and store only B and A per task. One base model can then serve many tasks by loading a small adapter file for each: ${lora} numbers here, megabytes instead of gigabytes in practice.`, () => {
      wNew.hide(); dW.hide(); op1.hide(); op3.hide(); formula.hide(); bars.hide(); plot.hide();
      w0.set({ x: 250, y: 264 });
      base.show();
      adapters.forEach((a, i) => a.set({ opacity: 1, glow: i === 0, tone: i === 0 ? 'green' : 'violet' }));
      links[0].set({ opacity: 1, progress: 1 });
      links[1].set({ opacity: 0.35, progress: 1, dashed: true });
      links[2].set({ opacity: 0.35, progress: 1, dashed: true });
    });

    s.step('The whole idea', `Freeze the big matrix, train two thin ones, multiply them to get the update. At d = k = ${REAL} and r = ${r} that is ${realLora.toLocaleString('en-GB')} trainable numbers instead of ${realFull.toLocaleString('en-GB')}. QLoRA adds a 4-bit frozen base.`, () => {
      s.hide(adapters, links, base);
      dW.set({ x: xD });
      equation();
      w0.tone('muted');
      formula.set({ opacity: 1, text: 'h = W₀·x + (α/r)·B·A·x' });
      plot.set({ opacity: 1 });
      bars.set({ opacity: 1, values: [realFull, realLora], max: realFull, title: `trainable numbers at d = k = ${REAL}` });
    });
  },
};
