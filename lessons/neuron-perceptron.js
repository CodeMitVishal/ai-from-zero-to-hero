// The artificial neuron: weighted sum + bias + activation, and the straight line it draws.
const X = [[0, 0], [0, 1], [1, 0], [1, 1]];
const GATES = { AND: [0, 0, 0, 1], OR: [0, 1, 1, 1], XOR: [0, 1, 1, 0] };
const WT = [1, 1];
const step = (z) => (z > 0 ? 1 : 0);
// A hand-built hidden layer that solves XOR: h1 = OR, h2 = NAND, out = AND(h1, h2).
const H1 = { w: [1, 1], b: -0.5 }, H2 = { w: [-1, -1], b: 1.5 }, OUT = { w: [1, 1], b: -1.5 };

export default {
  id: 'neuron-perceptron',
  title: 'The artificial neuron',
  tagline: 'Multiply each input by a weight, add a bias, squash the sum. One neuron draws one straight line through its inputs.',

  mechanism: [
    {
      h: 'A parameterised function',
      p: [
        'An artificial neuron takes a list of numbers and returns one number. Each input is multiplied by its own weight, the products are added together with one extra number called the bias, and the total z is passed through an activation function f.',
        'The weights and the bias are the parameters: the numbers training adjusts. The comparison with a biological neuron is loose. It is more useful to think of a small function with a few dials.',
      ],
      formula: 'z = w₁x₁ + w₂x₂ + … + wₙxₙ + b      a = f(z)',
    },
    {
      h: 'The perceptron and its line',
      p: [
        'With a step activation (output 1 if z > 0, otherwise 0) the neuron is the perceptron, described by Frank Rosenblatt in 1958. It is a linear classifier: the inputs where z is exactly 0 form a straight line in two dimensions, a plane in three, a hyperplane in general. Everything on one side gets 1, everything on the other gets 0.',
        'The weight vector is perpendicular to that boundary and sets its tilt. The bias slides the boundary towards or away from the origin without rotating it.',
      ],
      formula: 'decision boundary:  w · x + b = 0',
    },
    {
      h: 'What one neuron cannot do',
      p: [
        'AND and OR can each be separated by one line, so one neuron can compute them. XOR (1 when exactly one input is 1) cannot: its two 1-points sit on opposite corners of the square. Minsky and Papert made this limit famous in 1969.',
        'A hidden layer removes the limit. Two neurons first compute OR and NAND; in the space of their outputs the XOR points become separable, and a third neuron draws the line. Each layer re-describes the data so the next layer has an easier job.',
      ],
    },
    {
      h: 'From step to sigmoid',
      p: [
        'The step function is flat everywhere except at the jump, so it gives a gradient of zero and gradient descent has nothing to follow. Replacing it with a smooth function fixes that.',
        'With a sigmoid the output is a number between 0 and 1 that can be read as a probability. A single sigmoid neuron trained with cross-entropy loss is exactly logistic regression.',
      ],
      formula: 'σ(z) = 1 / (1 + e⁻ᶻ)',
    },
  ],

  toolsNote: 'Production frameworks have no "neuron" you call one at a time. They compute a whole layer of neurons as one matrix multiplication.',
  tools: [
    { name: 'PyTorch nn.Linear', kind: 'framework', note: 'Linear(in, out) stores an out × in weight matrix and a bias vector and computes x·Wᵀ + b. Each row of W is one neuron. The activation is a separate call.' },
    { name: 'Keras Dense', kind: 'framework', note: 'Dense(units, activation=...) is the same weighted sum plus bias, with the activation folded into the layer.' },
    { name: 'micrograd', kind: 'teaching library', note: 'Its Neuron class is a list of weights and a bias; calling it sums wᵢ·xᵢ + b and applies an optional ReLU, in about ten lines of Python.' },
    { name: 'scikit-learn Perceptron', kind: 'library', note: 'A linear classifier trained with the perceptron rule: for each misclassified example, nudge the weights towards (or away from) that example.' },
    { name: 'TensorFlow Playground', kind: 'interactive demo', note: 'A browser page where you add neurons and layers and watch the decision boundary of each one change as the network trains.' },
  ],

  pipeline: {
    stages: ['Features', 'Weighted sum + bias', 'Activation', 'Next layer', 'Output', 'Loss'],
    active: 1,
    note: 'The neuron is the unit every network layer is built from. A layer is many neurons reading the same inputs; a network is layers feeding layers.',
  },

  pitfalls: [
    'Forgetting the bias. Without it the boundary is forced through the origin, and even AND on 0/1 inputs becomes impossible.',
    'Reading too much into the brain analogy. A neuron here is a weighted sum and a squashing function, nothing more.',
    'Expecting one neuron, or any stack of purely linear layers, to learn a curved boundary. It can only ever draw one straight line.',
    'Treating the perceptron and logistic regression as unrelated. They share the same weighted sum; only the activation and the loss differ.',
  ],

  takeaways: [
    'A neuron computes a = f(w · x + b): weights, a bias, a sum and an activation.',
    'With a step activation it is a linear classifier whose boundary is the line w · x + b = 0.',
    'Weights tilt the boundary, the bias shifts it.',
    'One neuron cannot represent XOR; a hidden layer can, by re-describing the inputs.',
  ],

  sources: [
    { title: 'Google ML Crash Course: Neural networks', url: 'https://developers.google.com/machine-learning/crash-course/neural-networks' },
    { title: 'Karpathy, "Neural Networks: Zero to Hero" (micrograd lecture)', url: 'https://karpathy.ai/zero-to-hero.html' },
    { title: 'PyTorch docs: torch.nn.Linear', url: 'https://pytorch.org/docs/stable/generated/torch.nn.Linear.html' },
    { title: 'scikit-learn docs: Perceptron', url: 'https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.Perceptron.html' },
  ],

  build(s) {
    const { u } = s;
    const gate = s.select('gate', { label: 'Target to compute', options: ['AND', 'OR', 'XOR'], value: 'AND' });
    const b = s.slider('b', { label: 'Bias b', min: -2.5, max: 0.5, step: 0.25, value: -1.5 });
    const f = (v, d = 2) => String(Number(v.toFixed(d))).replace('-', '−');
    const want = GATES[gate];

    // the real arithmetic
    const z = X.map((x) => u.dot(WT, x) + b);
    const a = z.map(step);
    const sg = z.map(u.sigmoid);
    const right = a.filter((v, i) => v === want[i]).length;
    const xorRight = a.filter((v, i) => v === GATES.XOR[i]).length;
    const h1 = X.map((x) => step(u.dot(H1.w, x) + H1.b));
    const h2 = X.map((x) => step(u.dot(H2.w, x) + H2.b));
    const ho = X.map((_, i) => step(u.dot(OUT.w, [h1[i], h2[i]]) + OUT.b));
    const wrongCells = (target) => a.map((v, i) => (v === target[i] ? null : [i, 3])).filter(Boolean);
    const table = (out) => X.map((x, i) => [x[0], x[1], z[i], out[i], want[i]]);

    // ---- left: the neuron
    // starts large and centred, then shrinks into the top-left corner when the table and plot arrive
    const formula = s.text({ x: 500, y: 52, text: 'a = f( w · x + b )', mono: true, size: 25 });
    const x1 = s.circle({ x: 150, y: 170, r: 28, scale: 1.6, label: 'x₁', sub: 'input', tone: 'blue' });
    const x2 = s.circle({ x: 150, y: 380, r: 28, scale: 1.6, label: 'x₂', sub: 'input', tone: 'blue' });
    const nz = s.circle({ x: 440, y: 275, r: 46, scale: 1.6, label: 'Σ', size: 30, tone: 'violet' });
    const act = s.box({ x: 680, y: 275, w: 100, h: 56, scale: 1.6, label: 'f', tone: 'violet', variant: 'outline' });
    const out = s.circle({ x: 880, y: 275, r: 28, scale: 1.6, label: 'a', tone: 'green' });
    const aw1 = s.arrow({ from: x1, to: nz, tone: 'violet' });
    const aw2 = s.arrow({ from: x2, to: nz, tone: 'violet' });
    const an = s.arrow({ from: nz, to: act });
    const ao = s.arrow({ from: act, to: out });
    const zText = s.text({ x: 440, y: 386, text: '', mono: true, size: 24, tone: 'violet', opacity: 0 });
    const intro = s.text({ x: 500, y: 500, text: 'Numbers in, one number out. Everything a neural network does is built from this unit.', size: 20, tone: 'muted' });
    const compact = () => {
      formula.set({ x: 270, y: 34, size: 19 });
      x1.set({ x: 70, y: 96, scale: 1 }); x2.set({ x: 70, y: 216, scale: 1 });
      nz.set({ x: 250, y: 156, scale: 1 }); act.set({ x: 392, y: 156, scale: 1 }); out.set({ x: 506, y: 156, scale: 1 });
      zText.set({ x: 250, y: 228, size: 16 });
    };

    // ---- left: the two-layer network for XOR (hidden until needed)
    const g1 = s.circle({ x: 262, y: 96, r: 34, label: 'OR', sub: 'b = −0.5', tone: 'violet', opacity: 0 });
    const g2 = s.circle({ x: 262, y: 216, r: 34, label: 'NAND', size: 14, sub: 'b = 1.5', tone: 'violet', opacity: 0 });
    const g3 = s.circle({ x: 450, y: 156, r: 34, label: 'AND', sub: 'b = −1.5', tone: 'green', opacity: 0 });
    const net = [g1, g2, g3,
      s.arrow({ from: x1, to: g1, tone: 'violet', opacity: 0 }), s.arrow({ from: x1, to: g2, tone: 'violet', opacity: 0 }),
      s.arrow({ from: x2, to: g1, tone: 'violet', opacity: 0 }), s.arrow({ from: x2, to: g2, tone: 'violet', opacity: 0 }),
      s.arrow({ from: g1, to: g3, tone: 'violet', opacity: 0 }), s.arrow({ from: g2, to: g3, tone: 'violet', opacity: 0 })];
    const single = [nz, act, out, aw1, aw2, an, ao, zText];

    const tbl = s.matrix({
      x: 270, y: 436, cell: 48, gap: 3, values: table(a), range: [-2, 2], diverging: true, showValues: true, digits: 2, tone: 'violet',
      colLabels: ['x₁', 'x₂', 'z', 'a', 'want'], title: `all four inputs · want = ${gate}`, opacity: 0,
    });

    // ---- right: the input plane
    const P = [-0.5, 1.5];
    const boundary = (w, bias) => ({ x1: P[0], y1: (-bias - w[0] * P[0]) / w[1], x2: P[1], y2: (-bias - w[0] * P[1]) / w[1] });
    const p0 = [-b / 2 + 0.2, -b / 2 - 0.2]; // a point on the line, off to one side of the data
    const tip = [u.clamp(p0[0] + 0.3, -0.4, 1.4), u.clamp(p0[1] + 0.3, -0.4, 1.4)];
    const pts = (coords, target, got) => coords.map((c, i) => ({ x: c[0], y: c[1], r: 11, tone: got[i] === target[i] ? 'green' : 'rose', hollow: target[i] === 0, opacity: 1 }));
    const altB = gate === 'OR' ? -1.5 : -0.5;
    const lines = (o1, o2, o3) => [
      { ...boundary(WT, b), tone: 'amber', width: 3.5, opacity: o1 },
      { ...boundary(WT, altB), tone: 'muted', width: 2.5, dashed: true, opacity: o2 },
      { x1: p0[0], y1: p0[1], x2: tip[0], y2: tip[1], tone: 'violet', width: 3, opacity: o3 },
    ];
    const plane = s.plot({
      x: 775, y: 250, w: 410, h: 420, xRange: P, yRange: P, xLabel: 'x₁', yLabel: 'x₂', title: 'input space',
      points: pts(X, want, a), lines: lines(1, 0, 0), marks: [{ x: tip[0], y: tip[1], r: 5, tone: 'violet', label: 'w = (1, 1)', opacity: 0 }], opacity: 0,
    });
    const legend = s.text({ x: 775, y: 484, text: 'filled = should be 1 · hollow = should be 0 · rose = wrong side', size: 13.5, tone: 'muted', opacity: 0 });
    const score = s.text({ x: 775, y: 520, text: `${right} of 4 correct for ${gate}`, size: 20, weight: 600, tone: right === 4 ? 'green' : 'rose', opacity: 0 });

    s.step('A neuron is a small function', 'An artificial neuron takes some numbers in and gives one number out. Here it has two inputs. The brain comparison is loose: treat it as a function with a few adjustable dials.', () => {});

    s.step('Weigh each input', `Each input has its own weight, a learned number that says how much that input matters. Here both weights are 1, and the example input is x = (1, 1).`, () => {
      intro.hide();
      x1.set({ sub: 'x₁ = 1' }); x2.set({ sub: 'x₂ = 1' });
      aw1.set({ label: 'w₁ = 1', width: 3 }); aw2.set({ label: 'w₂ = 1', width: 3 });
      formula.set({ text: 'w₁·x₁ + w₂·x₂' });
    });

    s.step('Add them up, plus a bias', `Sum the weighted inputs and add the bias b, one more learned number: z = 1×1 + 1×1 + (${f(b)}) = ${f(z[3])}. The bias lets the neuron fire easily or reluctantly.`, () => {
      zText.set({ opacity: 1, text: `z = ${f(z[3])}` });
      nz.glow();
      formula.set({ text: 'z = w₁·x₁ + w₂·x₂ + b' });
    });

    s.step('Apply the activation', `The activation f turns z into the output. The simplest is a step: 1 if z > 0, otherwise 0. Here z = ${f(z[3])}, so the neuron outputs ${a[3]}. This is the perceptron.`, () => {
      nz.glow(false);
      act.set({ label: 'step', variant: 'soft' }).pulse();
      out.set({ label: String(a[3]), sub: 'output a' }).glow();
      formula.set({ text: 'a = step( w₁·x₁ + w₂·x₂ + b )' });
    });

    s.step('Try every input', `Two binary inputs give four cases. With b = ${f(b)} the outputs are ${a.join(', ')}; ${gate} wants ${want.join(', ')}. ${right === 4 ? 'All four match.' : `${4 - right} ${4 - right === 1 ? 'does' : 'do'} not match (ringed).`}`, () => {
      out.glow(false);
      compact();
      tbl.set({ opacity: 1, hl: wrongCells(want) });
    });

    s.step('The same thing as a picture', `Plot the four inputs as points. The neuron outputs 1 exactly where x₁ + x₂ + (${f(b)}) > 0, so its whole behaviour is one straight line: 1 on one side, 0 on the other.`, () => {
      s.show(plane, legend, score);
    });

    s.step('The bias slides the line', `Change only the bias and the line moves without turning. The dashed line is b = ${f(altB)}, which computes ${altB === -0.5 ? 'OR' : 'AND'} instead. Drag the bias slider to move the solid one.`, () => {
      plane.set({ lines: lines(1, 1, 0) });
    });

    s.step('The weights tilt it', 'The line is always at right angles to the weight vector w = (1, 1), drawn here from the line. Changing the weights turns the line; the neuron gives 1 on the side w points to.', () => {
      plane.set({ lines: lines(1, 0, 1), marks: [{ x: tip[0], y: tip[1], r: 5, tone: 'violet', label: 'w = (1, 1)', opacity: 1 }] });
    });

    s.step('A smooth activation', `Swap the step for a sigmoid and the output becomes a number between 0 and 1: for the four inputs, ${sg.map((v) => v.toFixed(2)).join(', ')}. Trained with cross-entropy, this one neuron is logistic regression.`, () => {
      plane.set({ lines: lines(1, 0, 0), marks: [{ x: tip[0], y: tip[1], r: 5, tone: 'violet', label: 'w = (1, 1)', opacity: 0 }] });
      act.set({ label: 'sigmoid' }).pulse();
      out.set({ label: sg[3].toFixed(2), size: 14 });
      tbl.set({ values: table(sg), hl: [], colLabels: ['x₁', 'x₂', 'z', 'σ(z)', 'want'] });
      formula.set({ text: 'a = σ( w₁·x₁ + w₂·x₂ + b )' });
    });

    s.step('XOR breaks it', `XOR is 1 when exactly one input is 1. Its two 1-points sit on opposite corners, so no straight line separates them. This line gets ${xorRight} of 4; no weights or bias get more than 3.`, () => {
      act.set({ label: 'step' });
      out.set({ label: String(a[3]), size: 15 });
      formula.set({ text: 'a = step( w₁·x₁ + w₂·x₂ + b )' });
      tbl.set({ values: X.map((x, i) => [x[0], x[1], z[i], a[i], GATES.XOR[i]]), colLabels: ['x₁', 'x₂', 'z', 'a', 'want'], hl: wrongCells(GATES.XOR), title: 'all four inputs · want = XOR' });
      plane.set({ points: pts(X, GATES.XOR, a) });
      score.set({ text: `${xorRight} of 4 correct for XOR`, tone: 'rose' });
    });

    s.step('A hidden layer bends space', 'Use three neurons. Two compute OR and NAND; plot the inputs by those two outputs and the XOR points move so that one line now separates them. The third neuron draws it.', () => {
      s.hide(single);
      s.show(net);
      x1.set({ sub: 'input' }); x2.set({ sub: 'input' });
      formula.set({ text: 'XOR = AND( OR(x), NAND(x) )' });
      tbl.set({ values: X.map((x, i) => [x[0], x[1], h1[i], h2[i], ho[i], GATES.XOR[i]]), colLabels: ['x₁', 'x₂', 'h₁', 'h₂', 'out', 'want'], hl: [], digits: 0, title: 'two layers · want = XOR' });
      plane.set({
        title: 'hidden space', xLabel: 'h₁ = OR(x₁, x₂)', yLabel: 'h₂ = NAND(x₁, x₂)',
        points: pts(X.map((_, i) => [h1[i], h2[i]]), GATES.XOR, ho),
        lines: [{ ...boundary(OUT.w, OUT.b), tone: 'amber', width: 3.5, opacity: 1 }, { ...boundary(WT, altB), tone: 'muted', width: 2.5, dashed: true, opacity: 0 }, { x1: p0[0], y1: p0[1], x2: tip[0], y2: tip[1], tone: 'violet', width: 3, opacity: 0 }],
      });
      score.set({ text: '4 of 4 correct for XOR', tone: 'green' });
    });

    s.step('One neuron, one line', 'A neuron is a weighted sum, a bias and an activation, and on its own it draws one straight boundary. Stacked in layers, neurons re-describe the data until a straight line is enough.', () => {
      g3.glow();
      formula.set({ text: 'every unit:  a = f( w · x + b )' });
      legend.set({ text: 'inputs (0,1) and (1,0) land on the same point (1, 1)' });
    });
  },
};
