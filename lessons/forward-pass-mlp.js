// Forward pass through a 2 → 3 → 2 multi-layer perceptron, with every number computed.
const W1 = [[0.5, -1.0], [1.0, 0.5], [-1.0, 1.0]]; // 3 × 2  (out × in)
const B1 = [0.5, -1.0, 0.0];
const W2 = [[1.0, -1.0, 0.5], [-0.5, 1.0, 1.0]]; // 2 × 3
const B2 = [0.2, -0.2];
const EXTRA = [[0, 1], [1, -1]]; // two more examples for the batch step

export default {
  id: 'forward-pass-mlp',
  title: 'The forward pass',
  tagline: 'An input becomes a prediction by passing through layers: multiply by a matrix, add a bias, bend, repeat.',

  mechanism: [
    {
      h: 'One layer at a time',
      p: [
        'A multi-layer perceptron (MLP) is a chain of fully connected layers. Each layer multiplies its input vector by a weight matrix, adds a bias vector and applies an activation function. The result, a hidden representation, is the input to the next layer.',
        'The last layer usually has no activation. Its outputs are raw scores called logits. For classification, softmax turns the logits into probabilities.',
      ],
      formula: 'h₁ = f(W₁x + b₁)     h₂ = f(W₂h₁ + b₂)     …     logits = W_L·h_(L−1) + b_L',
    },
    {
      h: 'Why matrices',
      p: [
        'One neuron computes a dot product between its weights and the input. A layer of several neurons computes several dot products with the same input. Stack each neuron\'s weights as one row of a matrix and the whole layer is one matrix-vector product.',
        'That is why a weight matrix has shape (units out × units in), and why the parameter count of a layer is out × in weights plus out biases. GPUs are built to do exactly this operation quickly.',
      ],
      formula: 'parameters per layer = out × in + out',
    },
    {
      h: 'Batches',
      p: [
        'Nothing in the arithmetic depends on there being one input. Put B inputs in the rows of a matrix X with shape (B × d) and the same matrix multiply processes all of them at once. Every layer keeps the batch dimension B and changes only the feature dimension.',
        'Following the shapes through the network is the most useful debugging habit there is: most forward-pass bugs are two tensors whose dimensions do not line up.',
      ],
      formula: 'H = f(X·W₁ᵀ + b₁)        shapes: (B × d) · (d × h) → (B × h)',
    },
    {
      h: 'Training versus inference',
      p: [
        'During training the forward pass also remembers every intermediate value, because backpropagation needs them to compute gradients. During inference none of that is needed: the model runs the forward pass and returns the output.',
        'So serving a model means running forward passes. Frameworks let you switch the bookkeeping off, which saves memory and time.',
      ],
    },
  ],

  toolsNote: 'A framework\'s model object is a container of weight matrices plus a forward function that applies them in order.',
  tools: [
    { name: 'PyTorch nn.Sequential / nn.Module', kind: 'framework', note: 'You define forward(x); calling model(x) runs it. nn.Linear stores W with shape (out, in) and computes x·Wᵀ + b for a whole batch.' },
    { name: 'torch.no_grad()', kind: 'framework feature', note: 'A context manager that stops PyTorch recording operations for autograd, so inference keeps no graph and uses less memory.' },
    { name: 'Keras Sequential', kind: 'framework', note: 'A list of layers; model(x) or model.predict(x) pushes a batch through each layer in turn.' },
    { name: 'JAX / Flax', kind: 'framework', note: 'The forward pass is a pure function of (parameters, input), compiled with jit into one optimised program.' },
    { name: 'ONNX Runtime', kind: 'inference runtime', note: 'Loads an exported graph of operations and runs the forward pass, with graph optimisations and hardware-specific kernels.' },
    { name: 'Netron', kind: 'viewer', note: 'Opens a saved model file and draws its layers and tensor shapes, which makes shape mismatches easy to spot.' },
  ],

  pipeline: {
    stages: ['Input batch', 'Forward pass', 'Logits', 'Loss', 'Backward pass', 'Weight update'],
    active: 1,
    note: 'In training the forward pass is the first half of every step. In deployment it is the whole job: inference is a forward pass and nothing else.',
  },

  pitfalls: [
    'Shape mismatches. A layer built for 3 inputs cannot take a vector of 2. Print or assert tensor shapes at every step when something breaks.',
    'Adding an activation after the last layer and then passing the result to a loss that expects raw logits.',
    'Running inference with gradient tracking still on. It works, but wastes memory building a graph nobody uses.',
    'Forgetting the batch dimension: most layers expect (B × d) even when B is 1.',
  ],

  takeaways: [
    'A forward pass is repeated: multiply by a weight matrix, add a bias, apply an activation.',
    'A weight matrix has shape (out × in); the layer has out × in + out parameters.',
    'A batch of inputs is processed by the same matrix multiplications, one row per example.',
    'Inference is the forward pass alone, with no gradients.',
  ],

  sources: [
    { title: 'Google ML Crash Course: Neural networks, nodes and hidden layers', url: 'https://developers.google.com/machine-learning/crash-course/neural-networks/nodes-hidden-layers' },
    { title: 'PyTorch docs: torch.nn.Linear', url: 'https://pytorch.org/docs/stable/generated/torch.nn.Linear.html' },
    { title: 'PyTorch docs: torch.no_grad', url: 'https://pytorch.org/docs/stable/generated/torch.no_grad.html' },
    { title: 'DeepLearning.AI: Deep Learning Specialization', url: 'https://www.deeplearning.ai/courses/deep-learning-specialization/' },
  ],

  build(s) {
    const { u } = s;
    const xa = s.slider('x1', { label: 'Input x₁', min: -3, max: 3, step: 0.5, value: 2 });
    const xb = s.slider('x2', { label: 'Input x₂', min: -3, max: 3, step: 0.5, value: 1 });
    const f = (v, d = 2) => v.toFixed(d).replace('-', '−');
    const g = (v) => String(v).replace('-', '−'); // short form for weights
    const par = (v) => (v < 0 ? `(${g(v)})` : g(v));

    // the real arithmetic
    const forward = (x) => {
      const z = W1.map((row, i) => u.dot(row, x) + B1[i]);
      const h = z.map(u.relu);
      const logits = W2.map((row, k) => u.dot(row, h) + B2[k]);
      return { z, h, logits, p: u.softmax(logits) };
    };
    const x = [xa, xb];
    const { z, h, logits, p } = forward(x);
    const batchX = [x, ...EXTRA];
    const batch = batchX.map(forward);
    const win = p[0] >= p[1] ? 0 : 1;
    const off = h.filter((v) => v === 0).length;
    const col = (v) => v.map((n) => [n]);
    const fp = (v) => f(v, 3); // probabilities: 3 decimals, so a near-certain class never shows as exactly 1
    const pct = (v) => (Number(v.toFixed(3)) * 100).toFixed(1);

    // ---- left: the network
    const iy = [200, 340], hy = [130, 270, 410], oy = [200, 340];
    s.text({ x: 70, y: 62, text: 'inputs', size: 15, tone: 'muted' });
    s.text({ x: 250, y: 62, text: 'hidden · ReLU', size: 15, tone: 'muted' });
    s.text({ x: 430, y: 62, text: 'outputs', size: 15, tone: 'muted' });
    const inC = iy.map((y, j) => s.circle({ x: 70, y, r: 32, label: `x${'₁₂'[j]}`, tone: 'blue' }));
    const hidC = hy.map((y, i) => s.circle({ x: 250, y, r: 32, label: `h${'₁₂₃'[i]}`, tone: 'violet' }));
    const outC = oy.map((y, k) => s.circle({ x: 430, y, r: 32, label: 'AB'[k], sub: `class ${'AB'[k]}`, tone: 'green' }));
    const wire = (w) => ({ tone: 'violet', width: 1 + 2 * Math.abs(w), dashed: w < 0, gap: 5 });
    const a1 = W1.map((row, i) => row.map((w, j) => s.arrow({ from: inC[j], to: hidC[i], ...wire(w) })));
    const a2 = W2.map((row, k) => row.map((w, i) => s.arrow({ from: hidC[i], to: outC[k], ...wire(w) })));
    const calc = s.text({ x: 250, y: 508, text: 'line thickness = size of the weight · dashed = negative', size: 14.5, tone: 'muted' });

    // ---- right: the same computation as matrices, one row of the layout per layer
    const C = 46, R = [-2, 2];
    const M = (o) => s.matrix({ cell: C, gap: 4, range: R, diverging: true, showValues: true, digits: 2, ...o });
    const op = (xx, y, text) => s.text({ x: xx, y, text, size: 22, tone: 'muted', opacity: 0 });
    const Y1 = 170, Y2 = 408;
    const hdr1 = s.text({ x: 742, y: 48, text: 'layer 1 weights and biases', size: 15.5, weight: 600, tone: 'violet' });
    const mW1 = M({ x: 580, y: Y1, values: W1, tone: 'violet', title: 'W₁' });
    const mX = M({ x: 708, y: Y1, values: col(x), tone: 'blue', title: 'x', opacity: 0 });
    const mB1 = M({ x: 788, y: Y1, values: col(B1), tone: 'violet', title: 'b₁' });
    const mZ = M({ x: 868, y: Y1, values: col(z), tone: 'blue', title: 'z', opacity: 0 });
    const mH = M({ x: 951, y: Y1, values: col(h), tone: 'blue', title: 'h', opacity: 0 });
    const o1 = [op(668, Y1, '·'), op(748, Y1, '+'), op(828, Y1, '='), op(910, Y1, '→')];
    const hdr2 = s.text({ x: 742, y: 290, text: 'layer 2 weights and biases', size: 15.5, weight: 600, tone: 'violet' });
    const mW2 = M({ x: 580, y: Y2, values: W2, tone: 'violet', title: 'W₂' });
    const mH2 = M({ x: 708, y: Y2, values: col(h), tone: 'blue', title: 'h', opacity: 0 });
    const mB2 = M({ x: 788, y: Y2, values: col(B2), tone: 'violet', title: 'b₂' });
    const mL = M({ x: 868, y: Y2, values: col(logits), tone: 'blue', title: 'logits', opacity: 0 });
    const mP = M({ x: 951, y: Y2, values: col(p), range: [0, 1], diverging: false, digits: 3, tone: 'green', title: 'probs', opacity: 0 });
    const o2 = [op(668, Y2, '·'), op(748, Y2, '+'), op(828, Y2, '='), op(910, Y2, '→')];
    const single = [hdr1, mW1, mX, mB1, mZ, mH, ...o1, hdr2, mW2, mH2, mB2, mL, mP, ...o2];

    // ---- right: the batch view
    const bHdr = s.text({ x: 742, y: 120, text: 'a batch: one example per row', size: 17, weight: 600, tone: 'blue', opacity: 0 });
    const BM = (o) => s.matrix({ y: 290, cell: 46, gap: 4, range: R, diverging: true, showValues: true, digits: 2, tone: 'blue', opacity: 0, ...o });
    const bX = BM({ x: 566, values: batchX, title: 'X  3 × 2', rowLabels: ['1', '2', '3'] });
    const bH = BM({ x: 734, values: batch.map((b) => b.h), title: 'H  3 × 3' });
    const bL = BM({ x: 912, values: batch.map((b) => b.logits), title: 'logits  3 × 2' });
    const bA1 = s.arrow({ from: bX, to: bH, opacity: 0, progress: 0 });
    const bA2 = s.arrow({ from: bH, to: bL, opacity: 0, progress: 0 });
    const bNote = s.text({ x: 742, y: 440, text: 'H = relu( X·W₁ᵀ + b₁ )      logits = H·W₂ᵀ + b₂\nthe batch size 3 never changes; only the width does', mono: true, size: 14.5, tone: 'ink', opacity: 0 });
    const batchEls = [bHdr, bX, bH, bL, bNote];

    s.step('A network is its weights', 'This small network has 2 inputs, 3 hidden units and 2 outputs. Every arrow is one weight. The matrices on the right hold the same numbers: one row per unit, one column per input.', () => {});

    s.step('An input arrives', `The input is a vector of two numbers, x = (${g(xa)}, ${g(xb)}). A forward pass will turn it into a score for each class. Drag the sliders to change it.`, () => {
      inC.forEach((c, j) => c.set({ label: g(x[j]), sub: `x${'₁₂'[j]}` }).glow());
      mX.show(); o1[0].show();
      hdr1.set({ text: 'layer 1' });
      calc.set({ text: `x = (${g(xa)}, ${g(xb)})`, size: 17, mono: true, tone: 'ink' });
    });

    s.step('One hidden unit', `The first hidden unit takes the first row of W₁: ${g(W1[0][0])}×${par(xa)} + ${par(W1[0][1])}×${par(xb)} + ${g(B1[0])} = ${f(z[0])}. That is a dot product plus a bias.`, () => {
      inC.forEach((c) => c.glow(false));
      a1.forEach((row, i) => row.forEach((a, j) => { if (i === 0) a.set({ tone: 'amber', label: g(W1[0][j]) }); else a.dim(); }));
      a2.flat().forEach((a) => a.dim());
      hidC[0].set({ label: f(z[0]), sub: 'z₁' }).glow();
      mW1.set({ hlRow: 0 }); mB1.set({ hlRow: 0 });
      mZ.set({ opacity: 1, hlRow: 0 }); o1[1].show(); o1[2].show();
      hdr1.set({ text: 'layer 1:  z = W₁·x + b₁' });
      calc.set({ text: `z₁ = ${g(W1[0][0])}×${par(xa)} + ${par(W1[0][1])}×${par(xb)} + ${g(B1[0])} = ${f(z[0])}` });
    });

    s.step('The whole layer at once', `Every hidden unit does the same with its own row, so the layer is one matrix-vector product: z = W₁·x + b₁ = (${z.map((v) => f(v)).join(', ')}).`, () => {
      a1.forEach((row) => row.forEach((a) => a.set({ tone: 'violet', label: '', dim: false })));
      hidC.forEach((c, i) => c.set({ label: f(z[i]), sub: `z${'₁₂₃'[i]}` }).glow(false));
      mW1.set({ hlRow: -1 }); mB1.set({ hlRow: -1 }); mZ.set({ hlRow: -1 });
      calc.set({ text: `z = W₁·x + b₁ = (${z.map((v) => f(v)).join(', ')})` });
    });

    s.step('Apply the activation', `ReLU replaces every negative number with 0: h = (${h.map((v) => f(v)).join(', ')}). ${off ? `${off} unit${off > 1 ? 's are' : ' is'} switched off for this input.` : 'All three units are active for this input.'} This vector is the hidden representation.`, () => {
      hidC.forEach((c, i) => { c.set({ label: f(h[i]), sub: `h${'₁₂₃'[i]}` }); if (h[i] === 0) c.dim(); });
      mH.show().pulse(); o1[3].show();
      hdr1.set({ text: 'layer 1:  z = W₁·x + b₁,  h = relu(z)' });
      calc.set({ text: `h = relu(z) = (${h.map((v) => f(v)).join(', ')})` });
    });

    s.step('Second layer: logits', `Repeat with the next matrix: logits = W₂·h + b₂ = (${logits.map((v) => f(v)).join(', ')}). The last layer has no activation. Logits are raw scores: any real number, higher means more likely.`, () => {
      a2.flat().forEach((a) => a.dim(false));
      a1.flat().forEach((a) => a.dim());
      outC.forEach((c, k) => c.set({ label: f(logits[k]), sub: `logit ${'AB'[k]}` }).glow());
      mH2.show(); mL.show().pulse(); o2.slice(0, 3).forEach((o) => o.show());
      hdr2.set({ text: 'layer 2:  logits = W₂·h + b₂' });
      calc.set({ text: `logits = W₂·h + b₂ = (${logits.map((v) => f(v)).join(', ')})` });
    });

    s.step('Softmax into probabilities', `Softmax exponentiates the logits and divides by their sum: (${p.map(fp).join(', ')}). The network gives class ${'AB'[win]} a probability of ${pct(p[win])}%.`, () => {
      a1.flat().forEach((a) => a.dim(false));
      outC.forEach((c, k) => c.set({ label: fp(p[k]), sub: `p(${'AB'[k]})` }).glow(k === win));
      mP.show().pulse(); o2[3].show();
      hdr2.set({ text: 'layer 2:  logits = W₂·h + b₂,  softmax' });
      calc.set({ text: `softmax(logits) = (${p.map(fp).join(', ')})` });
    });

    s.step('Shapes and parameter count', 'A weight matrix is (units out × units in). Layer 1 is 3 × 2 with 3 biases: 9 parameters. Layer 2 is 2 × 3 with 2 biases: 8. Each layer\'s input width must match the previous layer\'s output width.', () => {
      outC.forEach((c) => c.glow(false));
      hdr1.set({ text: 'W₁ is 3 × 2 (out × in):  6 weights + 3 biases = 9', tone: 'amber' });
      hdr2.set({ text: 'W₂ is 2 × 3 (out × in):  6 weights + 2 biases = 8', tone: 'amber' });
      mW1.set({ hl: W1.flatMap((r, i) => r.map((_, j) => [i, j])) });
      mW2.set({ hl: W2.flatMap((r, i) => r.map((_, j) => [i, j])) });
      calc.set({ text: '9 + 8 = 17 parameters in total' });
    });

    s.step('A whole batch at once', `Stack several inputs as rows of a matrix X. The same two matrix multiplications now process every row together: row 1 is the example above and gives the same logits, (${logits.map((v) => f(v)).join(', ')}).`, () => {
      s.hide(single);
      s.show(batchEls);
      bA1.set({ opacity: 1, progress: 1 }); bA2.set({ opacity: 1, progress: 1 });
      bX.set({ hlRow: 0 }); bH.set({ hlRow: 0 }); bL.set({ hlRow: 0 });
      calc.set({ size: 15, text: 'X (3 × 2)  →  H (3 × 3)  →  logits (3 × 2)' });
    });

    s.step('Inference is just this', 'Multiply, add, bend, repeat, then read the output. Training adds a loss and a backward pass on top; serving a model is the forward pass alone, with gradient tracking switched off.', () => {
      bX.set({ hlRow: -1 }); bH.set({ hlRow: -1 }); bL.set({ hlRow: -1 });
      outC.forEach((c, k) => c.glow(k === win));
      calc.set({ x: 500, y: 520, text: 'input → hidden representation → logits → probabilities' });
    });
  },
};
