// Activation functions: why a network needs a bend, and what each common bend does to values and slopes.
const sigmoid = (z) => 1 / (1 + Math.exp(-z));
// erf by Abramowitz & Stegun 7.1.26 (absolute error below 1.5e-7), for the normal CDF Φ used by GELU.
const erf = (x) => {
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return x >= 0 ? y : -y;
};
const Phi = (z) => 0.5 * (1 + erf(z / Math.SQRT2));
const phi = (z) => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
const FN = {
  sigmoid: { f: sigmoid, d: (z) => sigmoid(z) * (1 - sigmoid(z)), tone: 'teal', label: 'sigmoid' },
  tanh: { f: Math.tanh, d: (z) => 1 - Math.tanh(z) ** 2, tone: 'blue', label: 'tanh' },
  relu: { f: (z) => Math.max(0, z), d: (z) => (z > 0 ? 1 : 0), tone: 'amber', label: 'ReLU' },
  gelu: { f: (z) => z * Phi(z), d: (z) => Phi(z) + z * phi(z), tone: 'violet', label: 'GELU' },
  silu: { f: (z) => z * sigmoid(z), d: (z) => sigmoid(z) * (1 + z * (1 - sigmoid(z))), tone: 'green', label: 'SiLU' },
};
const ORDER = ['sigmoid', 'tanh', 'relu', 'gelu', 'silu'];
// Two tiny linear layers for the opening argument.
const W1 = 2, B1 = 1, W2 = -0.5, B2 = 3;
// Four ReLU units whose sum follows the curve x²/2 at x = −4, −2, 0, 2, 4.
const approx = (x) => 8 - 3 * Math.max(0, x + 4) + 2 * Math.max(0, x + 2) + 2 * Math.max(0, x) + 2 * Math.max(0, x - 2);

export default {
  id: 'activation-functions',
  title: 'Activation functions',
  tagline: 'A small non-linear function after every layer. Without it, a deep network collapses into a single straight line.',

  mechanism: [
    {
      h: 'Why a bend is needed',
      p: [
        'A layer without an activation computes a weighted sum plus a bias: a linear function. Feed one linear function into another and the result is still linear. Ten such layers can represent exactly what one layer can, because the matrices multiply together into a single matrix.',
        'An activation function is applied to each number separately after the linear step. It bends the line. Sums of many bent pieces can follow any reasonable curve, which is what lets a network model something more interesting than a straight boundary.',
      ],
      formula: 'W₂(W₁x + b₁) + b₂  =  (W₂W₁)x + (W₂b₁ + b₂)',
    },
    {
      h: 'The squashing functions: sigmoid and tanh',
      p: [
        'Sigmoid maps any number into (0, 1) and tanh into (−1, 1). Both flatten out for large positive or negative inputs: they saturate.',
        'The slope matters as much as the value, because backpropagation multiplies by the slope at every layer. Sigmoid\'s slope is never more than 0.25. Tanh\'s reaches 1 only at zero. In a deep stack those small factors multiply and the gradient shrinks towards nothing.',
      ],
      formula: 'σ(z) = 1 / (1 + e⁻ᶻ)      σ′(z) = σ(z)·(1 − σ(z)) ≤ 0.25',
    },
    {
      h: 'ReLU and its smooth relatives',
      p: [
        'ReLU returns z when z is positive and 0 otherwise. Its slope is exactly 1 on the positive side, so gradients pass through undiminished, and it is cheap to compute. The cost: a unit whose input is negative for every example has slope 0, receives no gradient and can stay switched off, known as a dying ReLU.',
        'GELU multiplies z by Φ(z), the probability that a standard normal variable is below z. SiLU (also called Swish) multiplies z by σ(z). Both look like ReLU with the corner rounded off and a small dip below zero. GELU is the activation in BERT and the GPT models.',
      ],
      formula: 'relu(z) = max(0, z)      gelu(z) = z·Φ(z)      silu(z) = z·σ(z)',
    },
    {
      h: 'Softmax belongs at the output',
      p: [
        'Softmax is not applied to one number at a time. It takes a whole vector of scores (logits), exponentiates each one and divides by the total, giving positive numbers that sum to 1: a probability distribution over classes or over the vocabulary.',
        'It is used as the last step of a classifier or language model, and inside attention to turn scores into weights. It is not a hidden-layer activation.',
      ],
      formula: 'softmax(z)ᵢ = e^zᵢ / Σⱼ e^zⱼ',
    },
  ],

  toolsNote: 'Every framework ships these as one-line functions. They are simple element-wise formulas; the framework also knows each one\'s derivative for backpropagation.',
  tools: [
    { name: 'PyTorch torch.nn.functional', kind: 'framework', note: 'relu, gelu, silu, sigmoid, tanh and softmax as functions; nn.ReLU, nn.GELU and friends wrap the same code as layers. Autograd applies the matching derivative on the backward pass.' },
    { name: 'Keras activations', kind: 'framework', note: 'Passed by name, for example Dense(64, activation="relu"), so the layer applies the function straight after its weighted sum.' },
    { name: 'JAX jax.nn', kind: 'framework', note: 'The same functions written as pure array operations; jax.grad differentiates through them automatically.' },
    { name: 'ONNX operator set', kind: 'model format', note: 'Relu, Sigmoid, Tanh, Gelu and Softmax are standard operators, so an exported model computes the same activations in any ONNX runtime.' },
    { name: 'TensorFlow Playground', kind: 'interactive demo', note: 'Switch a small network between ReLU, tanh, sigmoid and linear and watch what boundary it can and cannot learn.' },
  ],

  pipeline: {
    stages: ['Input', 'Linear layer', 'Activation', 'Linear layer', 'Activation', 'Output logits', 'Softmax'],
    active: 2,
    note: 'An activation follows each hidden linear layer. The final layer usually outputs raw logits, and softmax (or sigmoid) is applied only there, often inside the loss function.',
  },

  pitfalls: [
    'Stacking linear layers with no activation between them. The extra layers add parameters but no extra expressive power.',
    'Using sigmoid or tanh in every hidden layer of a deep network. Their slopes are below 1 almost everywhere, so gradients shrink layer by layer.',
    'Assuming ReLU is risk-free. With a poor initialisation or too high a learning rate, many units can end up permanently at zero.',
    'Using softmax as a hidden-layer activation, or applying it before a loss that already applies it. PyTorch\'s CrossEntropyLoss expects raw logits.',
  ],

  takeaways: [
    'Without a non-linearity, any stack of linear layers equals one linear layer.',
    'An activation is judged by its slope as well as its value: backpropagation multiplies by the slope at every layer.',
    'ReLU, GELU and SiLU keep the slope near 1 for positive inputs, which is why they replaced sigmoid and tanh in deep hidden layers.',
    'Softmax turns a vector of logits into probabilities and belongs at the output.',
  ],

  sources: [
    { title: 'Google ML Crash Course: Neural networks, activation functions', url: 'https://developers.google.com/machine-learning/crash-course/neural-networks/activation-functions' },
    { title: 'Hendrycks & Gimpel, "Gaussian Error Linear Units (GELUs)" (2016)', url: 'https://arxiv.org/abs/1606.08415' },
    { title: 'Karpathy, "Neural Networks: Zero to Hero" (makemore part 3: activations and gradients)', url: 'https://karpathy.ai/zero-to-hero.html' },
    { title: 'PyTorch docs: torch.nn.functional', url: 'https://pytorch.org/docs/stable/nn.functional.html' },
  ],

  build(s) {
    const { u } = s;
    const z = s.slider('z', { label: 'Input value z', min: -4, max: 4, step: 0.5, value: 1 });
    const depth = s.slider('depth', { label: 'Layers the gradient passes through', min: 1, max: 12, step: 1, value: 5 });
    const f = (v, d = 3) => v.toFixed(d).replace('-', '−');
    const zs = String(z).replace('-', '−');
    const N = 81, XR = [-4, 4];
    const samp = (fn) => u.sample(fn, XR[0], XR[1], N);
    const zero = samp(() => 0);

    // the real arithmetic
    const val = Object.fromEntries(ORDER.map((k) => [k, FN[k].f(z)]));
    const slope = Object.fromEntries(ORDER.map((k) => [k, FN[k].d(z)]));
    const chain = ORDER.map((k) => slope[k] ** depth);
    const logits = [z, 1, 0.1];
    const exps = logits.map(Math.exp);
    const probs = u.softmax(logits);
    const lin1 = (x) => W1 * x + B1;
    const lin2 = (x) => W2 * lin1(x) + B2;
    const bent = (x) => W2 * Math.max(0, lin1(x)) + B2;
    const kink = -B1 / W1;

    // ---- left: the main plot. Always 5 series of N points so they morph into each other.
    const series = (list) => u.range(5, (i) => {
      const c = list[i];
      return c ? { points: samp(c.fn), tone: c.tone, width: c.width || 3.5, dashed: !!c.dashed, opacity: 1 } : { points: zero, tone: 'muted', width: 2, dashed: false, opacity: 0 };
    });
    const marks = (list, yr) => u.range(5, (i) => {
      const m = list[i];
      return m ? { x: z, y: u.clamp(m.y, yr[0], yr[1]), tone: m.tone || 'amber', r: m.r || 8, label: m.label || '', opacity: 1 } : { x: z, y: 0, tone: 'amber', r: 8, label: '', opacity: 0 };
    });
    const vline = (yr, on) => [{ x1: z, y1: yr[0], x2: z, y2: yr[1], tone: 'amber', width: 1.5, dashed: true, opacity: on ? 0.8 : 0 }];
    const main = s.plot({
      x: 300, y: 285, w: 560, h: 510, xRange: XR, yRange: [-8, 10], xLabel: 'input x', yLabel: 'output', title: 'one linear layer',
      series: series([{ fn: lin1, tone: 'blue' }]), marks: marks([], [-8, 10]), lines: vline([-8, 10], false),
    });
    const legend = ORDER.map((k, i) => s.text({ x: [618, 706, 772, 838, 904][i], y: 252, text: `━ ${FN[k].label}`, anchor: 'start', size: 14, weight: 600, tone: FN[k].tone, opacity: 0 }));

    // ---- right column
    const info = s.code({ x: 795, y: 110, w: 360, size: 14, title: 'the layer', lines: [`h = ${W1}·x + ${B1}`, '', ''] });
    const l1 = s.box({ x: 672, y: 330, w: 108, h: 64, label: 'Linear 1', sub: `${W1}·x + ${B1}`, tone: 'blue' });
    const relu = s.box({ x: 795, y: 330, w: 88, h: 64, label: 'ReLU', sub: 'max(0, h)', tone: 'amber', opacity: 0 });
    const l2 = s.box({ x: 918, y: 330, w: 108, h: 64, label: 'Linear 2', sub: `${f(W2, 1)}·h + ${B2}`, tone: 'blue', opacity: 0 });
    const a12 = s.arrow({ from: l1, to: l2, opacity: 0, progress: 0 });
    const note = s.text({ x: 795, y: 440, text: 'A weighted sum plus a bias\nis a straight line.', size: 19, tone: 'muted' });
    const intro = [l1, relu, l2, a12, note];
    const rF = s.number({ x: 628, y: 198, anchor: 'start', value: 0, digits: 3, prefix: 'f(z) = ', size: 18, tone: 'violet', opacity: 0 });
    const rD = s.number({ x: 628, y: 228, anchor: 'start', value: 0, digits: 3, prefix: 'slope = ', size: 18, tone: 'rose', opacity: 0 });
    const dser = (a, b) => [
      { points: samp(a.d), tone: 'rose', width: 3, opacity: 1 },
      { points: samp(b ? b.d : () => 0), tone: 'teal', width: 3, opacity: b ? 1 : 0 },
    ];
    const dplot = s.plot({
      x: 795, y: 397, w: 360, h: 276, xRange: XR, yRange: [-0.2, 1.3], xLabel: 'z', title: 'slope f′(z)',
      series: dser(FN.sigmoid), marks: [{ x: z, y: slope.sigmoid, tone: 'rose', r: 7, label: '', opacity: 1 }], lines: vline([-0.2, 1.3], true), opacity: 0,
    });
    const bars = s.bars({
      x: 795, y: 405, w: 360, h: 250, horizontal: true, labels: ORDER.map((k) => FN[k].label), values: chain.map(() => 0), max: Math.max(1, ...chain),
      labelW: 74, digits: 4, tone: 'rose', title: `slope multiplied ${depth} time${depth === 1 ? '' : 's'}`, opacity: 0,
    });

    // ---- softmax scene (replaces everything for one step)
    const smHead = s.text({ x: 500, y: 58, text: 'softmax works on a whole vector of scores, not one number at a time', size: 19, tone: 'muted', opacity: 0 });
    const smLog = s.matrix({ x: 130, y: 292, cell: 78, gap: 8, values: logits.map((v) => [v]), range: [-4, 4], diverging: true, showValues: true, digits: 1, tone: 'blue', rowLabels: ['A', 'B', 'C'], title: 'logits', opacity: 0 });
    const smExp = s.bars({ x: 440, y: 292, w: 300, h: 300, values: exps, labels: ['A', 'B', 'C'], tone: 'blue', title: 'e to the power of each logit', opacity: 0 });
    const smPro = s.bars({ x: 810, y: 292, w: 300, h: 300, values: probs, labels: ['A', 'B', 'C'], max: 1, tone: 'green', hl: probs.indexOf(Math.max(...probs)), hlTone: 'green', title: 'divide by the sum: probabilities', opacity: 0 });
    const sm1 = s.arrow({ from: smLog, to: smExp, opacity: 0, progress: 0 });
    const sm2 = s.arrow({ from: smExp, to: smPro, opacity: 0, progress: 0 });
    const smForm = s.text({ x: 500, y: 506, text: `softmax(z)ᵢ = e^zᵢ / Σⱼ e^zⱼ        sum of e^z = ${f(u.sum(exps), 2)}`, mono: true, size: 17, opacity: 0 });
    const soft = [smHead, smLog, smExp, smPro, sm1, sm2, smForm];
    const fnScene = [main, info, rF, rD, dplot];

    // one function in focus: curve on the left, its slope on the right
    const focus = (k, yr, lines, k2) => {
      const fn = FN[k];
      main.set({
        yRange: yr, xLabel: 'input z', yLabel: 'f(z)', title: k2 ? `${fn.label} and ${FN[k2].label}` : fn.label,
        series: series([{ fn: fn.f, tone: 'violet' }, k2 && { fn: FN[k2].f, tone: 'teal' }].filter(Boolean)),
        marks: marks([{ y: val[k], label: `f(${zs}) = ${f(val[k])}` }], yr), lines: vline(yr, true),
      });
      info.set({ title: 'formula', lines });
      rF.set({ opacity: 1, value: val[k], prefix: `${fn.label.toLowerCase()}(${zs}) = ` });
      rD.set({ opacity: 1, value: slope[k] });
      dplot.set({ opacity: 1, series: dser(fn, k2 && FN[k2]), marks: [{ x: z, y: u.clamp(slope[k], -0.2, 1.3), tone: 'rose', r: 7, label: '', opacity: 1 }] });
    };

    s.step('One linear layer', `A layer with no activation computes a weighted sum plus a bias. For one input that is a straight line: h = ${W1}x + ${B1}.`, () => {});

    s.step('Stack a second layer', `Feed h into another linear layer: y = ${f(W2, 1)}·h + ${B2} = ${f(W2 * W1, 0)}·x + ${f(W2 * B1 + B2, 1)}. Still a straight line. Any number of linear layers collapses into one.`, () => {
      main.set({ title: 'two linear layers', series: series([{ fn: lin2, tone: 'blue' }]) });
      info.set({ title: 'the two layers', lines: [`h = ${W1}·x + ${B1}`, `y = ${f(W2, 1)}·h + ${B2}`, `  = ${f(W2 * W1, 0)}·x + ${f(W2 * B1 + B2, 1)}      one line`] });
      l2.show(); a12.set({ opacity: 1, progress: 1 });
      note.set({ text: 'Two layers, but still\none straight line.' });
    });

    s.step('Add a bend', `Put ReLU, max(0, h), between the layers. Wherever h is negative it becomes 0, so the output is flat up to x = ${f(kink, 1)} and slopes after it. The network can now bend.`, () => {
      main.set({ title: 'linear, ReLU, linear', series: series([{ fn: bent, tone: 'violet' }]) });
      info.set({ lines: [`h = relu( ${W1}·x + ${B1} )`, `y = ${f(W2, 1)}·h + ${B2}`, `  bends at x = ${f(kink, 1)}`] });
      relu.show().glow().pulse();
      note.set({ text: 'The activation is the only\npart that is not a straight line.' });
    });

    s.step('Bends add up to curves', `Give the hidden layer four ReLU units, each bending at a different x, and add them. Their sum follows the dashed curve x²/2, touching it at x = −4, −2, 0, 2, 4. More units, closer fit.`, () => {
      main.set({ title: 'four ReLU units added together', yRange: [-2, 10], series: series([{ fn: approx, tone: 'violet' }, { fn: (x) => x * x / 2, tone: 'muted', dashed: true, width: 2.5 }]) });
      info.set({ title: 'four hidden units', lines: ['y = 8 − 3·relu(x+4) + 2·relu(x+2)', '      + 2·relu(x) + 2·relu(x−2)', 'dashed: the target x²/2'] });
      relu.set({ sub: '× 4 units' }).glow(false);
      note.set({ text: 'Piecewise-linear pieces\ncan follow any smooth curve.' });
    });

    s.step('Sigmoid', `Sigmoid squeezes any input into (0, 1). At z = ${zs} it gives ${f(val.sigmoid)} with slope ${f(slope.sigmoid)}. The slope is never above 0.25, and far from zero the curve is almost flat: it saturates.`, () => {
      s.hide(intro);
      focus('sigmoid', [-0.5, 1.5], ['σ(z) = 1 / (1 + e⁻ᶻ)', 'output between 0 and 1', 'slope peaks at 0.25, at z = 0']);
    });

    s.step('Tanh', `Tanh has the same S shape but runs from −1 to 1 and is centred on zero. At z = ${zs}: value ${f(val.tanh)}, slope ${f(slope.tanh)}. The slope reaches 1 only at z = 0 and it saturates on both sides.`, () => {
      focus('tanh', [-1.5, 1.5], ['tanh(z) = (eᶻ − e⁻ᶻ) / (eᶻ + e⁻ᶻ)', 'output between −1 and 1', 'slope peaks at 1, at z = 0']);
    });

    s.step('ReLU', `ReLU keeps positive inputs and zeroes the rest. At z = ${zs}: value ${f(val.relu)}, slope ${slope.relu}. A slope of exactly 1 lets gradients pass at full strength; a unit stuck below zero gets slope 0 and stops learning.`, () => {
      focus('relu', [-1, 4], ['relu(z) = max(0, z)', 'slope 1 for z > 0', 'slope 0 for z < 0']);
    });

    s.step('GELU and SiLU', `GELU (violet) is z·Φ(z); SiLU (teal) is z·σ(z). Both are ReLU with the corner rounded and a small dip below zero. At z = ${zs}: GELU ${f(val.gelu)}, SiLU ${f(val.silu)}. GELU is used in BERT and GPT models.`, () => {
      focus('gelu', [-1, 4], ['gelu(z) = z · Φ(z)    Φ: normal CDF', 'silu(z) = z · σ(z)    also "Swish"', 'smooth, with a small dip below 0'], 'silu');
    });

    s.step('Slopes multiply', `Backpropagation multiplies by the slope once per layer. If ${depth} layer${depth === 1 ? '' : 's all'} sat at z = ${zs} (weights ignored): sigmoid ${f(slope.sigmoid, 6)}^${depth} = ${f(chain[0], 5)}, ReLU ${slope.relu}^${depth} = ${chain[2]}. Small slopes make gradients vanish.`, () => {
      const yr = [-0.2, 1.3];
      main.set({
        yRange: yr, yLabel: 'slope f′(z)', title: 'slopes of all five',
        series: series(ORDER.map((k) => ({ fn: FN[k].d, tone: FN[k].tone, width: 3 }))),
        marks: marks(ORDER.map((k) => ({ y: slope[k], tone: FN[k].tone, r: 6 })), yr), lines: vline(yr, true),
      });
      s.show(legend);
      s.hide(rF, rD, dplot);
      info.set({ title: 'gradient through a stack', lines: ['gradient through n layers includes', '  f′(z₁) · f′(z₂) · … · f′(zₙ)', `here: n = ${depth}, every layer at z = ${zs}`] });
      bars.set({ opacity: 1, values: chain });
    });

    s.step('Softmax is different', `Softmax takes a vector of logits, here (${logits.map((v) => f(v, 1)).join(', ')}), exponentiates each and divides by the total. The result, (${probs.map((v) => v.toFixed(2)).join(', ')}), is positive and sums to 1. It belongs at the output, not in hidden layers.`, () => {
      s.hide(fnScene, legend, bars);
      s.show(smHead, smLog, smExp, smPro, smForm);
      sm1.set({ opacity: 1, progress: 1 }); sm2.set({ opacity: 1, progress: 1 });
    });

    s.step('Pick by slope, not by shape', 'Hidden layers use ReLU, GELU or SiLU because their slope stays near 1 for positive inputs. Sigmoid and tanh survive in gates and outputs. Softmax turns final scores into probabilities.', () => {
      s.hide(soft);
      const yr = [-1.5, 4];
      main.set({
        opacity: 1, yRange: yr, yLabel: 'f(z)', title: 'all five activations',
        series: series(ORDER.map((k) => ({ fn: FN[k].f, tone: FN[k].tone, width: 3 }))),
        marks: marks(ORDER.map((k) => ({ y: val[k], tone: FN[k].tone, r: 6 })), yr), lines: vline(yr, true),
      });
      s.show(legend, bars);
      info.set({ opacity: 1, y: 128, title: 'where each is used', lines: ['ReLU     default for hidden layers', 'GELU     BERT, GPT hidden layers', 'SiLU     also called Swish', 'sigmoid  binary outputs, gates', 'tanh     RNN and LSTM states', 'softmax  class or token probabilities'] });
    });
  },
};
