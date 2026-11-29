// Vanishing / exploding gradients, initialisation and residual connections.
// A real 10-layer ReLU network (48 units wide, seeded random weights) is run forward and backward in code.
const NW = 48, D = 10, SEED = 8;

function simulate(u, gain) {
  const rand = u.rng(SEED);
  // base weights use He scaling: std = sqrt(2 / fan_in). `gain` multiplies every weight.
  const Ws = u.range(D, () => u.range(NW, () => u.range(NW, () => u.gauss(rand) * Math.sqrt(2 / NW))));
  const x = u.range(NW, () => u.gauss(rand));
  const gOut = u.range(NW, () => u.gauss(rand));
  const rms = (v) => Math.sqrt(u.mean(v.map((a) => a * a)));
  const mv = (W, v) => W.map((row) => gain * u.dot(row, v));
  const mtv = (W, v) => u.range(NW, (j) => gain * u.sum(W.map((row, i) => row[j] * v[i])));
  const out = {};
  for (const res of [false, true]) {
    const hs = [x], zs = [];
    for (let l = 0; l < D; l++) {
      const h = hs[l];
      if (res) { const f = mv(Ws[l], h.map(u.relu)); hs.push(h.map((v, i) => v + f[i])); } // h + F(h)
      else { const z = mv(Ws[l], h); zs.push(z); hs.push(z.map(u.relu)); } // relu(W·h)
    }
    const gs = Array(D + 1); gs[D] = gOut;
    for (let l = D - 1; l >= 0; l--) {
      const g = gs[l + 1];
      if (res) { const b = mtv(Ws[l], g); gs[l] = g.map((v, i) => v + (hs[l][i] > 0 ? b[i] : 0)); } // (I + ∂F/∂h)ᵀ g
      else gs[l] = mtv(Ws[l], g.map((v, i) => (zs[l][i] > 0 ? v : 0)));
    }
    out[res ? 'res' : 'plain'] = { act: hs.map((h) => rms(h) / rms(x)), grad: gs.map((g) => rms(g) / rms(gOut)) };
  }
  return out;
}

// Symmetry demo: h = relu(W·x), out = v·h, loss = (out − y)². Gradient of the loss with respect to W.
const SX = [1, 2, 3], SY = 1;
function gradW(W, v) {
  const h = W.map((row) => Math.max(0, row.reduce((a, w, j) => a + w * SX[j], 0)));
  const out = h.reduce((a, hi, i) => a + hi * v[i], 0);
  const d = 2 * (out - SY);
  return W.map((row, i) => SX.map((xj) => d * v[i] * (h[i] > 0 ? 1 : 0) * xj));
}
const SAME = { W: [[0.5, 0.5, 0.5], [0.5, 0.5, 0.5]], v: [0.5, 0.5] };
const RAND = { W: [[0.4, -0.3, 0.5], [-0.6, 0.9, 0.1]], v: [0.7, -0.4] };

export default {
  id: 'vanishing-gradients-init-residuals',
  title: 'Vanishing gradients & residuals',
  tagline: 'A gradient crossing many layers is a long product. Initialisation and skip connections keep it from dying or blowing up.',

  mechanism: [
    {
      h: 'A long product',
      p: [
        'Backpropagation carries the gradient from the loss back to the first layer by multiplying by one factor per layer: that layer\'s local derivative (its Jacobian), which depends on its weights and on the slope of its activation.',
        'Multiply ten numbers that are each a bit below 1 and the result is tiny; a bit above 1 and it is huge. So in a deep network the early layers can receive a gradient that is effectively zero (it vanishes, and they stop learning) or enormous (it explodes, and training becomes unstable or produces NaN).',
      ],
      formula: '∂L/∂h₀ = J₁ᵀ · J₂ᵀ · … · J_Lᵀ · ∂L/∂h_L',
    },
    {
      h: 'Initialisation: start with factors near 1',
      p: [
        'The size of the factor is set largely by the scale of the weights. Initialisation schemes choose the random starting weights so that, on average, a layer neither shrinks nor grows the signal passing through it, forwards or backwards.',
        'Xavier (Glorot) initialisation uses a variance of 2 / (fan_in + fan_out) and suits tanh. He (Kaiming) initialisation uses 2 / fan_in, compensating for ReLU zeroing about half of its inputs. Weights must also differ from each other: if all the weights start equal, every unit in a layer computes the same output, receives the same gradient and stays identical for ever.',
      ],
      formula: 'Xavier: Var(w) = 2 / (fan_in + fan_out)        He: Var(w) = 2 / fan_in',
    },
    {
      h: 'Residual connections: an identity path',
      p: [
        'A residual block adds its input to its output: y = x + F(x). Its derivative is the identity plus the derivative of F. However small ∂F/∂x becomes, the identity term lets the gradient pass straight through, so a stack of residual blocks always has a direct route from the loss to every layer.',
        'This is what made networks with a hundred or more layers trainable (ResNet, 2015). A GPT-style transformer block contains two residual connections, one around attention and one around the MLP.',
      ],
      formula: 'y = x + F(x)        ∂y/∂x = I + ∂F/∂x',
    },
    {
      h: 'Normalisation and clipping',
      p: [
        'Normalisation layers rescale activations inside the network at every step, which keeps the factors in a healthy range throughout training and not only at initialisation.',
        'Gradient clipping is the guard against explosion: if the norm of the whole gradient exceeds a threshold, the gradient is scaled down to that threshold. Its direction is kept; only its length is limited.',
      ],
      formula: 'if ‖g‖ > c:   g ← g · c / ‖g‖',
    },
  ],

  toolsNote: 'Frameworks initialise for you, but not always with these rules: PyTorch\'s nn.Linear draws weights uniformly from ±1/√fan_in, a variance of 1 / (3 · fan_in). These are the pieces you reach for when a deep model will not train.',
  tools: [
    { name: 'torch.nn.init', kind: 'framework', note: 'kaiming_normal_ and kaiming_uniform_ draw weights with variance 2 / fan_in (He); xavier_uniform_ and xavier_normal_ use 2 / (fan_in + fan_out).' },
    { name: 'torch.nn.utils.clip_grad_norm_', kind: 'framework', note: 'Computes the norm of all gradients together and, if it is above max_norm, multiplies every gradient by max_norm / norm. Called between backward() and optimizer.step().' },
    { name: 'Keras initializers', kind: 'framework', note: 'HeNormal and GlorotUniform implement the same two variance rules; GlorotUniform is the default for Dense layers.' },
    { name: 'torchvision ResNet / timm', kind: 'model library', note: 'Reference implementations of residual networks: each block computes F(x) with a few convolutions and adds x back. The original design then applies a ReLU to the sum.' },
    { name: 'TensorBoard / Weights & Biases', kind: 'monitoring', note: 'Log a histogram or norm of the gradient for every layer during training. Vanishing or exploding gradients show up as layers whose values collapse to zero or shoot upwards.' },
  ],

  pipeline: {
    stages: ['Initialise weights', 'Forward pass', 'Loss', 'Backward pass', 'Clip gradients', 'Optimiser step'],
    active: 3,
    note: 'The problem appears in the backward pass, but the cures sit elsewhere: initialisation before training starts, residual and normalisation layers in the architecture, clipping just before the optimiser step.',
  },

  pitfalls: [
    'Initialising all weights to zero or to the same constant. The units in a layer can never become different from one another.',
    'Using Xavier initialisation with ReLU or He with tanh without thinking. The 2 / fan_in rule exists because ReLU discards half the signal.',
    'Expecting gradient clipping to fix vanishing gradients. It only limits gradients that are too large.',
    'Treating a loss that turns to NaN as a mystery. It is often an exploding gradient: lower the learning rate, clip, or check the initialisation.',
  ],

  takeaways: [
    'The gradient reaching an early layer is a product of one factor per later layer.',
    'Factors consistently below 1 make it vanish; above 1 make it explode.',
    'He and Xavier initialisation choose the weight scale so the factors start near 1.',
    'A residual connection adds an identity path, so the gradient always has a direct route back.',
  ],

  sources: [
    { title: 'He et al., "Deep Residual Learning for Image Recognition" (2015)', url: 'https://arxiv.org/abs/1512.03385' },
    { title: 'He et al., "Delving Deep into Rectifiers" (He initialisation, 2015)', url: 'https://arxiv.org/abs/1502.01852' },
    { title: 'Glorot & Bengio, "Understanding the difficulty of training deep feedforward neural networks" (2010)', url: 'https://proceedings.mlr.press/v9/glorot10a.html' },
    { title: 'Karpathy, "Neural Networks: Zero to Hero" (makemore part 3: activations, gradients, BatchNorm)', url: 'https://karpathy.ai/zero-to-hero.html' },
    { title: 'PyTorch docs: torch.nn.init', url: 'https://pytorch.org/docs/stable/nn.init.html' },
  ],

  build(s) {
    const { u } = s;
    const gain = s.slider('gain', { label: 'Weight scale (1.0 = He initialisation)', min: 0.5, max: 1.5, step: 0.1, value: 0.6 });
    const sup = (n) => String(n).replace(/[-0-9]/g, (c) => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)]);
    const sci = (v) => { if (v >= 0.001 && v < 10000) return String(Number(v.toPrecision(2))); const [m, e] = v.toExponential(1).split('e'); return `${m} × 10${sup(Number(e))}`; };
    const f = (v, d = 2) => v.toFixed(d).replace('-', '−');

    // the real computation
    const cur = simulate(u, gain);
    const he = simulate(u, 1);
    const g0 = cur.plain.grad[0], r0 = cur.res.grad[0];
    const state = g0 < 0.1 ? 'vanish' : g0 > 10 ? 'explode' : 'ok';
    const gSame = gradW(SAME.W, SAME.v), gRand = gradW(RAND.W, RAND.v);
    const clipG = [3, 4], clipC = 1, clipN = Math.hypot(...clipG), clipped = clipG.map((v) => (v * clipC) / clipN);

    // ---- top: ten layers and a loss
    const lx = (i) => 62 + i * 80;
    const layers = u.range(D, (i) => s.box({ x: lx(i), y: 92, w: 60, h: 46, label: String(i + 1), tone: 'violet' }));
    const lossC = s.circle({ x: 900, y: 92, r: 32, label: 'loss', tone: 'rose' });
    u.range(D, (i) => s.arrow({ from: layers[i], to: i < D - 1 ? layers[i + 1] : lossC, gap: 4 }));
    const skips = u.range(D, (i) => s.arrow({ from: { x: lx(i) - 38, y: 76 }, to: { x: lx(i) + 38, y: 76 }, bend: -34, tone: 'green', width: 2.4, opacity: 0, progress: 0 }));
    const backA = s.arrow({ from: { x: 900, y: 144 }, to: { x: 40, y: 144 }, tone: 'rose', width: 2.6, label: 'the gradient travels back through every layer', opacity: 0, progress: 0 });
    const line = s.text({ x: 500, y: 184, text: 'input → layer 1 → layer 2 → … → layer 10 → loss', mono: true, size: 16.5 });
    const intro = s.text({ x: 500, y: 350, text: 'Layer 1 only learns if the error signal\nsurvives the trip back through layers 10, 9, … 2.', size: 24, tone: 'muted' });
    const paint = (g) => layers.forEach((b, i) => { const v = g[i]; b.set({ tone: v > 10 ? 'rose' : 'violet', dim: v < 0.1, glow: v > 10 }); });

    // ---- bottom: gradient size (left) and activation size (right), log scale
    const LOG = (arr) => arr.map((v, l) => [l, u.clamp(Math.log10(Math.max(v, 1e-12)), -7, 4)]);
    const YR = [-6, 3];
    const mk = (on, key) => [
      { points: LOG(u.range(D + 1, (l) => 0.25 ** (D - l))), tone: 'muted', width: 2.5, dashed: true, opacity: on.small && key === 'grad' ? 1 : 0 },
      { points: LOG(u.range(D + 1, (l) => 1.5 ** (D - l))), tone: 'muted', width: 2.5, dashed: true, opacity: on.big && key === 'grad' ? 1 : 0 },
      { points: LOG(cur.plain[key]), tone: 'blue', width: 3.5, opacity: on.cur ? 1 : 0 },
      { points: LOG(he.plain[key]), tone: 'green', width: 3, opacity: on.he ? 1 : 0 },
      { points: LOG(cur.res[key]), tone: 'violet', width: 3.5, opacity: on.res ? 1 : 0 },
    ];
    const gPlot = s.plot({
      x: 255, y: 372, w: 470, h: 330, xRange: [0, D], yRange: YR, xLabel: 'layers from the input (10 = next to the loss)', yLabel: 'log₁₀ of gradient size', title: 'gradient reaching each layer',
      series: mk({}, 'grad'), marks: [{ x: 0, y: -5.5, tone: 'amber', r: 6, label: '', opacity: 0 }], opacity: 0,
    });
    const aPlot = s.plot({
      x: 745, y: 372, w: 470, h: 330, xRange: [0, D], yRange: YR, xLabel: 'layers from the input', yLabel: 'log₁₀ of activation size', title: 'forward: signal leaving each layer',
      series: mk({}, 'act'), opacity: 0,
    });
    const info = s.code({ x: 745, y: 372, w: 440, size: 15, title: 'a product of factors', lines: ['', '', '', ''], opacity: 0 });

    // ---- symmetry demo and clipping demo (each replaces the right-hand plot for one step)
    const symA = s.matrix({ x: 745, y: 300, cell: 58, gap: 4, values: gSame, range: [-6, 6], diverging: true, showValues: true, digits: 2, tone: 'violet', rowLabels: ['unit 1', 'unit 2'], title: 'all weights 0.5 · gradient of the layer', opacity: 0 });
    const symB = s.matrix({ x: 745, y: 462, cell: 58, gap: 4, values: gRand, range: [-6, 6], diverging: true, showValues: true, digits: 2, tone: 'violet', rowLabels: ['unit 1', 'unit 2'], title: 'random weights · gradient of the layer', opacity: 0 });
    const clipPlot = s.plot({
      x: 745, y: 372, w: 350, h: 330, xRange: [-1, 5], yRange: [-1, 5], title: 'clip the gradient to length 1',
      series: [{ points: u.range(61, (i) => [clipC * Math.cos((Math.PI * 2 * i) / 60), clipC * Math.sin((Math.PI * 2 * i) / 60)]), tone: 'muted', width: 2, dashed: true }],
      lines: [{ x1: 0, y1: 0, x2: clipG[0], y2: clipG[1], tone: 'rose', width: 3 }, { x1: 0, y1: 0, x2: clipped[0], y2: clipped[1], tone: 'green', width: 5 }],
      marks: [{ x: clipG[0], y: clipG[1], tone: 'rose', r: 6, label: `g = (3, 4), length ${clipN}`, opacity: 1 }, { x: clipped[0], y: clipped[1], tone: 'green', r: 6, label: '', opacity: 1 }], opacity: 0,
    });
    const right = [aPlot, info, symA, symB, clipPlot];
    const onlyRight = (...els) => { s.hide(right); s.show(els); };

    s.step('Ten layers deep', 'A deep network is a long chain. The loss is computed at the far end, so the signal that tells layer 1 how to change must travel back through every layer after it.', () => {});

    s.step('A product of factors', `Each layer multiplies the passing gradient by a factor: its weights times its activation's slope. Sigmoid's slope is at most 0.25, so with weights near 1 ten layers give at best 0.25¹⁰ = ${sci(0.25 ** 10)}. The gradient vanishes.`, () => {
      intro.hide();
      backA.set({ opacity: 1, progress: 1 });
      gPlot.set({ opacity: 1, series: mk({ small: 1 }, 'grad'), marks: [{ x: 0, y: -5.5, tone: 'amber', r: 6, label: '', opacity: 0 }] });
      onlyRight(info);
      info.set({ lines: ['gradient at the input', '  = f₁ × f₂ × … × f₁₀ × gradient at the loss', 'every factor 0.25:', `  0.25¹⁰ = ${sci(0.25 ** 10)}`] });
      line.set({ text: '∂L/∂h₀ = J₁ᵀ · J₂ᵀ · … · J₁₀ᵀ · ∂L/∂h₁₀' });
      paint(u.range(D, (i) => 0.25 ** (D - i)));
    });

    s.step('Above one, it explodes', `If each factor is 1.5 instead, the product is 1.5¹⁰ = ${sci(1.5 ** 10)} and the early layers get huge updates. On this log scale a constant factor is a straight line: only a factor near 1 stays level.`, () => {
      gPlot.set({ series: mk({ small: 1, big: 1 }, 'grad') });
      info.set({ lines: ['every factor 0.25:', `  0.25¹⁰ = ${sci(0.25 ** 10)}        vanishes`, 'every factor 1.5:', `  1.5¹⁰  = ${sci(1.5 ** 10)}             explodes`] });
      paint(u.range(D, (i) => 1.5 ** (D - i)));
    });

    s.step('A real network', `A 10-layer ReLU network, 48 units wide, with random weights at ${f(gain, 1)} times the He scale. Run forward and backward for real: the gradient reaching the input is ${sci(g0)} of its size at the loss${state === 'vanish' ? ', and the forward signal fades the same way' : state === 'explode' ? ', and the forward signal blows up too' : ''}.`, () => {
      gPlot.set({ yRange: [-4, 3], series: mk({ cur: 1 }, 'grad'), marks: [{ x: 0, y: u.clamp(Math.log10(g0), -3.8, 2.8), tone: 'amber', r: 6, label: '', opacity: 1 }] });
      onlyRight(aPlot);
      aPlot.set({ yRange: [-4, 3], series: mk({ cur: 1 }, 'act') });
      line.set({ text: `weights ~ Normal(0, (${f(gain, 1)})² · 2 / fan_in)     gradient at the input: ${sci(g0)}` });
      paint(cur.plain.grad);
    });

    s.step('He initialisation', `Draw the weights with variance 2 / fan_in (green) and each ReLU layer keeps the signal's size on average, forwards and backwards: the gradient at the input is ${f(he.plain.grad[0])} of its size at the loss. Xavier, 2 / (fan_in + fan_out), does the same for tanh.`, () => {
      gPlot.set({ series: mk({ cur: 1, he: 1 }, 'grad') });
      aPlot.set({ series: mk({ cur: 1, he: 1 }, 'act') });
      line.set({ text: 'He: Var(w) = 2 / fan_in        Xavier: Var(w) = 2 / (fan_in + fan_out)' });
      paint(he.plain.grad);
    });

    s.step('Why not all the same?', `Scale is not enough: weights must differ. Give two units identical weights and their gradients are identical too (${gSame[0].map((v) => f(v, 0)).join(', ')} for both), so they stay copies of each other. Random values break the symmetry.`, () => {
      onlyRight(symA, symB);
      line.set({ text: 'identical weights → identical gradients → identical units, for ever' });
    });

    s.step('Residual connections', 'A residual block adds its input to its output: y = x + F(x). Going backwards, the gradient is multiplied by I + ∂F/∂x. The identity term is a path the gradient can always take, however small F\'s own factor is.', () => {
      skips.forEach((a) => a.set({ opacity: 1, progress: 1 }));
      onlyRight(aPlot);
      line.set({ text: 'y = x + F(x)        ∂y/∂x = I + ∂F/∂x' });
      layers.forEach((b) => b.set({ tone: 'violet', dim: false, glow: false }));
    });

    s.step('Gradient with skips', `The same weights with a skip around every layer (violet): the gradient at the input is ${sci(r0)} instead of ${sci(g0)}. ${g0 < 0.5 ? 'It can no longer fade away.' : 'The identity path adds to the gradient; it never replaces it.'}${r0 > 1.5 ? ' Here it grows instead, layer by layer, which is why real residual networks also normalise.' : ''}`, () => {
      gPlot.set({ series: mk({ cur: 1, res: 1 }, 'grad'), marks: [{ x: 0, y: u.clamp(Math.log10(r0), -3.8, 2.8), tone: 'amber', r: 6, label: '', opacity: 1 }] });
      aPlot.set({ series: mk({ cur: 1, res: 1 }, 'act') });
      line.set({ text: `gradient at the input:  plain ${sci(g0)}     residual ${sci(r0)}` });
      paint(cur.res.grad);
    });

    s.step('Clip what explodes', `Clipping guards against explosion. If the gradient's length exceeds a threshold it is scaled down to it: (3, 4) has length ${clipN}, so with threshold ${clipC} it becomes (${clipped.map((v) => f(v, 1)).join(', ')}). Same direction, limited length.`, () => {
      onlyRight(clipPlot);
      line.set({ text: 'if ‖g‖ > c:   g ← g · c / ‖g‖' });
      layers.forEach((b) => b.set({ tone: 'violet', dim: false, glow: false }));
    });

    s.step('Keep the product near one', 'A deep gradient is a product of per-layer factors. Good initialisation starts them near 1, residual connections add an identity path, normalisation keeps activations in range and clipping caps explosions.', () => {
      onlyRight(info);
      info.set({ y: 372, title: 'four tools', lines: ['initialisation    factors start near 1', 'residuals         an identity path back', 'normalisation     activations stay in range', 'clipping          a cap on explosions'] });
      gPlot.set({ series: mk({ cur: 1, he: 1, res: 1 }, 'grad'), title: 'blue: these weights · green: He · violet: with skips' });
      line.set({ text: '∂L/∂h₀ = J₁ᵀ · J₂ᵀ · … · J₁₀ᵀ · ∂L/∂h₁₀' });
    });
  },
};
