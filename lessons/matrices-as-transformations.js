// Matrices as transformations: a 2×2 matrix moving a grid, a letter F and a unit square.
const C45 = Math.SQRT1_2;
const PRESETS = {
  'stretch + shear': [[2, 1], [0, 1]],
  'rotate 45°': [[C45, -C45], [C45, C45]],
  'scale': [[1.5, 0], [0, 0.5]],
  'mirror': [[-1, 0], [0, 1]],
  'project to a line': [[0.5, 0.5], [0.5, 0.5]],
};
const B = [[0, -1], [1, 0]];          // second transformation: rotate 90° anticlockwise
const X = [1, 2];                     // the example input vector
const BIAS = [-1, 1];
const F_SHAPE = [[0, 0], [0, 1.5], [1, 1.5], [0, 1.5], [0, 0.8], [0.7, 0.8]];
const SQUARE = [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]];

const mapper = (P) => {
  const L = 50, Bm = 42, T = P.title ? 32 : 14, R = 18;
  const x0 = P.x - P.w / 2 + L, x1 = P.x + P.w / 2 - R, y0 = P.y - P.h / 2 + T, y1 = P.y + P.h / 2 - Bm;
  return {
    sx: (v) => x0 + ((v - P.xRange[0]) / (P.xRange[1] - P.xRange[0])) * (x1 - x0),
    sy: (v) => y1 - ((v - P.yRange[0]) / (P.yRange[1] - P.yRange[0])) * (y1 - y0),
  };
};
const ap = (M, v, b = [0, 0]) => [M[0][0] * v[0] + M[0][1] * v[1] + b[0], M[1][0] * v[0] + M[1][1] * v[1] + b[1]];
const mul = (P, Q) => [0, 1].map((i) => [0, 1].map((j) => P[i][0] * Q[0][j] + P[i][1] * Q[1][j]));
const g = (v) => { const n = Number(v.toFixed(2)); return String(n === 0 ? 0 : n); };
const pn = (v) => (v < 0 ? `(${g(v)})` : g(v));
const vec = (v) => `[${g(v[0])}, ${g(v[1])}]`;
const ID = [[1, 0], [0, 1]];

export default {
  id: 'matrices-as-transformations',
  title: 'Matrices as transformations',
  tagline: 'A matrix is a rule that moves every point of space at once. Its columns say where the axes land, and that fixes everything else.',

  mechanism: [
    {
      h: 'Matrix times vector',
      p: [
        'A matrix with m rows and n columns takes a vector of n numbers and returns a vector of m numbers. Each output number is the dot product of one row of the matrix with the input vector. That is the whole computation.',
        'So a matrix is a function. Give it a point and it hands back another point. Give it every point of a plane and it moves the whole plane.',
      ],
      formula: '(Wx)ᵢ = Σⱼ Wᵢⱼ · xⱼ        W is m×n,  x has n entries,  Wx has m',
    },
    {
      h: 'Columns are where the axes land',
      p: [
        'Feed in the basis vector [1, 0] and the output is the first column of the matrix. Feed in [0, 1] and you get the second column. Every other vector is a mix of the basis vectors, and the matrix keeps the mix: x = [1, 2] lands on 1 times column one plus 2 times column two.',
        'This is what linear means. Straight lines stay straight, parallel lines stay parallel and evenly spaced, and the origin does not move. Depending on its numbers a matrix rotates, stretches, shears, mirrors or flattens space, or does several of these at once.',
      ],
      formula: 'W·(a·u + b·v) = a·(W·u) + b·(W·v)',
    },
    {
      h: 'Determinant: how area changes',
      p: [
        'For a 2×2 matrix the determinant ad − bc is the factor by which every area is multiplied. A determinant of 2 doubles areas. A negative determinant also flips the plane over, like a mirror image.',
        'A determinant of 0 means the plane has been squashed onto a line or a point. Different inputs now share one output, so the transformation cannot be undone: the matrix has no inverse.',
      ],
      formula: 'det [[a, b], [c, d]] = a·d − b·c',
    },
    {
      h: 'Composition, bias and layers',
      p: [
        'Applying one matrix and then another is itself a matrix: the product. B·A means apply A first, then B, so products are read right to left. Shapes must chain, (m×k)(k×n) gives m×n, and order matters: B·A and A·B are usually different.',
        'A neural network layer computes W·x + b. The bias b shifts the result, so the origin moves and the map is affine rather than linear. Because a product of matrices is one matrix, stacking such layers with nothing in between collapses to a single affine map. The non-linear activation between layers is what prevents that.',
      ],
      formula: 'layer(x) = W·x + b        B·(A·x) = (B·A)·x',
    },
  ],

  toolsNote: 'Matrix multiplication is the most heavily optimised operation in numerical computing. These are the layers that carry it out.',
  tools: [
    { name: 'NumPy', kind: 'library', note: 'The @ operator multiplies matrices; np.linalg supplies determinants, inverses and decompositions. Large products are delegated to a BLAS library.' },
    { name: 'PyTorch', kind: 'framework', note: 'Tensors are batches of matrices. torch.nn.Linear stores W and b and computes x·Wᵀ + b for every row of a batch in one call.' },
    { name: 'JAX', kind: 'framework', note: 'The same array operations written as pure functions, compiled by XLA into fused kernels for CPU, GPU or TPU.' },
    { name: 'cuBLAS / Intel MKL / OpenBLAS', kind: 'kernel', note: 'The compiled matrix-multiply routines underneath. They split matrices into blocks that fit in cache and use vector instructions or GPU cores to compute many dot products in parallel.' },
    { name: 'Manim', kind: 'visualiser', note: 'The animation library written for 3Blue1Brown. It draws a grid and applies a matrix to every point, the same picture as this lesson.' },
  ],

  pipeline: {
    stages: ['Input vector x', 'Multiply by W', 'Add bias b', 'Non-linearity', 'Next layer'],
    active: 1,
    note: 'Every dense layer, every attention projection and every embedding lookup is a matrix applied to vectors. Training a network means choosing the numbers inside these matrices.',
  },

  pitfalls: [
    'Reading a product left to right. B·A applies A first. Getting the order wrong gives a different transformation, or shapes that do not fit.',
    'Calling W·x + b linear. It is affine: the bias moves the origin. The distinction matters when you reason about what stacked layers can represent.',
    'Expecting depth to help without activations. Any number of stacked linear layers equals one matrix.',
    'Mixing up the shape convention. A matrix with m rows and n columns maps n inputs to m outputs; PyTorch\'s Linear(in, out) stores its weight as out×in.',
  ],

  takeaways: [
    'A matrix maps vectors to vectors: each output entry is a row of the matrix dotted with the input.',
    'The columns of the matrix are the images of the basis vectors, and they determine where everything else goes.',
    'Multiplying matrices composes transformations, right to left, and the order matters.',
    'A neural layer is the affine map W·x + b followed by a non-linearity.',
  ],

  sources: [
    { title: '3Blue1Brown, "Linear transformations and matrices" (Essence of linear algebra)', url: 'https://www.3blue1brown.com/lessons/linear-transformations' },
    { title: '3Blue1Brown, "Matrix multiplication as composition"', url: 'https://www.3blue1brown.com/lessons/matrix-multiplication' },
    { title: 'fast.ai, Practical Deep Learning for Coders', url: 'https://course.fast.ai/' },
    { title: 'PyTorch documentation: torch.nn.Linear', url: 'https://pytorch.org/docs/stable/generated/torch.nn.Linear.html' },
    { title: 'NumPy documentation: numpy.matmul', url: 'https://numpy.org/doc/stable/reference/generated/numpy.matmul.html' },
  ],

  build(s) {
    const { u } = s;
    const name = s.select('W', { label: 'Matrix W', options: Object.keys(PRESETS), value: 'stretch + shear' });
    const W = PRESETS[name];

    // the real arithmetic
    const y = ap(W, X);
    const yb = ap(W, X, BIAS);
    const det = W[0][0] * W[1][1] - W[0][1] * W[1][0];
    const BW = mul(B, W), WB = mul(W, B);
    const commute = BW.flat().every((v, i) => Math.abs(v - WB.flat()[i]) < 1e-9);
    const digits = W.flat().every((v) => Number.isInteger(v)) ? 0 : W.flat().every((v) => Number.isInteger(v * 10)) ? 1 : 2;

    // ---- layout
    const R = 4.5;
    const P = { x: 272, y: 280, w: 504, h: 510, xRange: [-R, R], yRange: [-R, R], title: 'the plane' };
    const { sx, sy } = mapper(P);
    const pt = (v) => ({ x: sx(u.clamp(v[0], -R, R)), y: sy(u.clamp(v[1], -R, R)) });
    const gridLines = (M, b = [0, 0], opacity = 0.45) => {
      const out = [];
      for (let k = -3; k <= 3; k++) {
        const v0 = ap(M, [k, -3], b), v1 = ap(M, [k, 3], b), h0 = ap(M, [-3, k], b), h1 = ap(M, [3, k], b);
        out.push({ x1: v0[0], y1: v0[1], x2: v1[0], y2: v1[1], tone: 'blue', width: k === 0 ? 2.2 : 1.2, opacity });
        out.push({ x1: h0[0], y1: h0[1], x2: h1[0], y2: h1[1], tone: 'blue', width: k === 0 ? 2.2 : 1.2, opacity });
      }
      return out;
    };
    const shapes = (M, { b = [0, 0], square = 0, alt = null } = {}) => [
      { points: F_SHAPE.map((v) => ap(M, v, b)), tone: 'blue', width: 5 },
      { points: SQUARE.map((v) => ap(M, v, b)), tone: 'amber', width: 3.5, opacity: square },
      { points: F_SHAPE.map((v) => ap(alt || M, v, b)), tone: 'rose', width: 4, dashed: true, opacity: alt ? 1 : 0 },
    ];
    const originMark = (b, on) => [{ x: b[0], y: b[1], tone: 'rose', r: 7, label: on ? 'origin lands here' : '', opacity: on ? 1 : 0 }];

    const plot = s.plot({ ...P, series: shapes(ID), lines: gridLines(ID), marks: originMark([0, 0], false) });
    const O = pt([0, 0]);
    const vx = s.arrow({ from: O, to: pt(X), tone: 'blue', width: 3.5, layer: 3, opacity: 0, progress: 0 });
    const vy = s.arrow({ from: O, to: pt(y), tone: 'green', width: 3.5, layer: 3, opacity: 0, progress: 0 });
    const vi = s.arrow({ from: O, to: pt([1, 0]), tone: 'teal', width: 4.5, layer: 3, opacity: 0, progress: 0 });
    const vj = s.arrow({ from: O, to: pt([0, 1]), tone: 'amber', width: 4.5, layer: 3, opacity: 0, progress: 0 });

    const mW = s.matrix({ x: 640, y: 128, cell: 70, values: W, range: [-2, 2], diverging: true, showValues: true, digits, tone: 'violet', title: `W: ${name}` });
    const tTimes = s.text({ x: 734, y: 128, text: '×', size: 26, tone: 'muted', opacity: 0 });
    const mX = s.matrix({ x: 790, y: 128, cell: 70, values: [[X[0]], [X[1]]], range: [-4, 4], diverging: true, showValues: true, digits: 0, tone: 'blue', title: 'x', opacity: 0 });
    const tEq = s.text({ x: 852, y: 128, text: '=', size: 26, tone: 'muted', opacity: 0 });
    const mY = s.matrix({ x: 914, y: 128, cell: 70, values: [[0], [0]], range: [-4, 4], diverging: true, showValues: true, digits: Math.max(digits, 0), tone: 'green', title: 'W·x', opacity: 0 });
    const t1 = s.text({ x: 570, y: 236, anchor: 'start', text: '', mono: true, size: 16, opacity: 0 });
    const t2 = s.text({ x: 570, y: 268, anchor: 'start', text: '', mono: true, size: 16, opacity: 0 });
    const cd = Math.max(digits, 0);
    const m1 = s.matrix({ x: 626, y: 400, cell: 54, values: B, range: [-2, 2], diverging: true, showValues: true, digits: 0, tone: 'teal', title: 'B: rotate 90°', opacity: 0 });
    const c1 = s.text({ x: 696, y: 400, text: '×', size: 22, tone: 'muted', opacity: 0 });
    const m2 = s.matrix({ x: 766, y: 400, cell: 54, values: W, range: [-2, 2], diverging: true, showValues: true, digits: cd, tone: 'violet', title: 'W', opacity: 0 });
    const c2 = s.text({ x: 836, y: 400, text: '=', size: 22, tone: 'muted', opacity: 0 });
    const m3 = s.matrix({ x: 906, y: 400, cell: 54, values: BW, range: [-2, 2], diverging: true, showValues: true, digits: cd, tone: 'amber', title: 'B·W', opacity: 0 });
    const formula = s.text({ x: 765, y: 512, text: '', size: 19, opacity: 0 });

    s.step('A grid of numbers', `W is a 2×2 matrix: four numbers. Multiply a vector by it and you get a new vector, so W is a rule that sends every point of the plane somewhere. The grid and the letter F will show where.`, () => {});

    s.step('One vector in', `Start with a single input, x = ${vec(X)}. It is drawn as an arrow from the origin and written as a column beside W.`, () => {
      vx.set({ opacity: 1, progress: 1 });
      s.show(mX, tTimes);
    });

    s.step('Each row is a dot product', `Output 1 is row 1 of W dotted with x: ${g(W[0][0])}×${X[0]} + ${pn(W[0][1])}×${X[1]} = ${g(y[0])}. Output 2 uses row 2 and gives ${g(y[1])}. W has moved x to ${vec(y)}.`, () => {
      s.show(tEq);
      mY.set({ opacity: 1, values: [[y[0]], [y[1]]] }).pulse();
      vy.set({ opacity: 1, progress: 1 });
      t1.set({ opacity: 1, text: `row 1 · x = ${g(W[0][0])}×${X[0]} + ${pn(W[0][1])}×${X[1]} = ${g(y[0])}` });
      t2.set({ opacity: 1, text: `row 2 · x = ${g(W[1][0])}×${X[0]} + ${pn(W[1][1])}×${X[1]} = ${g(y[1])}` });
    });

    s.step('Follow the basis vectors', `Two special inputs explain every other one: î = [1, 0] and ĵ = [0, 1]. Any vector is a mix of them. Our x is ${X[0]}·î + ${X[1]}·ĵ.`, () => {
      s.hide(vx, vy);
      vi.set({ opacity: 1, progress: 1 });
      vj.set({ opacity: 1, progress: 1 });
      t1.set({ text: 'î = [1, 0]', tone: 'teal' });
      t2.set({ text: 'ĵ = [0, 1]', tone: 'amber' });
    });

    s.step('They land on the columns', `Multiply W by î and only the first column survives: ${vec([W[0][0], W[1][0]])}. Multiply by ĵ and you get the second: ${vec([W[0][1], W[1][1]])}. The columns of a matrix are where the axes go.`, () => {
      vi.set({ to: pt([W[0][0], W[1][0]]) });
      vj.set({ to: pt([W[0][1], W[1][1]]) });
      t1.set({ text: `W·î = ${vec([W[0][0], W[1][0]])}   column 1` });
      t2.set({ text: `W·ĵ = ${vec([W[0][1], W[1][1]])}   column 2` });
    });

    s.step('The whole plane follows', `Every point keeps its recipe: x was ${X[0]}·î + ${X[1]}·ĵ, so it lands on ${X[0]}×column 1 + ${X[1]}×column 2 = ${vec(y)}. ${Math.abs(det) < 1e-9 ? 'Here the whole grid lands on one line, but lines stay straight and the origin stays put.' : 'Grid lines stay straight, parallel and evenly spaced, and the origin stays put.'} That is what linear means.`, () => {
      plot.set({ series: shapes(W), lines: gridLines(W), title: 'the plane after W' });
      vy.set({ opacity: 1, progress: 1 });
    });

    s.step('Area and the determinant', `The unit square becomes a parallelogram with area |det W| = |${g(W[0][0])}×${pn(W[1][1])} − ${pn(W[0][1])}×${pn(W[1][0])}| = ${g(Math.abs(det))}. ${Math.abs(det) < 1e-9 ? 'Zero: the plane is flattened onto a line, and no matrix can undo that.' : det < 0 ? 'The determinant is negative, so the plane is also flipped: the F is mirrored.' : 'Every area in the plane is scaled by that factor.'}`, () => {
      vy.hide();
      plot.set({ series: shapes(W, { square: 1 }) });
      t1.set({ text: `det W = ${g(W[0][0])}×${pn(W[1][1])} − ${pn(W[0][1])}×${pn(W[1][0])} = ${g(det)}`, tone: 'ink' });
      t2.set({ text: `areas × ${g(Math.abs(det))}${det < 0 ? ', orientation flipped' : ''}`, tone: 'amber' });
    });

    s.step('Apply a second matrix', `Now rotate the result by 90° with a second matrix B. Doing W and then B is itself one matrix, the product B·W, read right to left. Each of its entries is a row of B dotted with a column of W.`, () => {
      s.hide(vi, vj, t1, t2);
      plot.set({ series: shapes(BW), lines: gridLines(BW), title: 'the plane after W, then B' });
      s.show(m1, c1, m2, c2, m3);
      formula.set({ opacity: 1, text: 'B·(W·x) = (B·W)·x' });
    });

    s.step('Order matters', commute
      ? `Swap the order to W·B and, for this particular W, the result is the same: a rotation commutes with another rotation. That is the exception. Try another W and the two products differ.`
      : `Swap the order: rotate first, then apply W. The dashed F shows W·B, and it is not where B·W put it. Matrix multiplication is not commutative, so the order of layers and operations matters.`, () => {
      plot.set({ series: shapes(BW, { alt: WB }) });
      m1.set({ values: BW, title: 'B·W: W first', tone: 'amber', digits: cd });
      c1.set({ text: commute ? '=' : '≠' });
      m2.set({ values: WB, title: 'W·B: B first', tone: 'rose' });
      s.hide(c2, m3);
      formula.set({ text: commute ? 'here B·W = W·B, but not in general' : 'B·W ≠ W·B' });
    });

    s.step('Add a bias', `Back to W alone, then add a fixed vector b = ${vec(BIAS)} to every output. The whole picture slides and the origin moves to b. A map that shifts the origin is called affine, not linear.`, () => {
      plot.set({ series: shapes(W, { b: BIAS }), lines: gridLines(W, BIAS), marks: originMark(BIAS, true), title: 'the plane after W·x + b' });
      s.hide(m1, c1, m2);
      mY.set({ values: [[yb[0]], [yb[1]]], title: 'W·x + b' }).pulse();
      t1.set({ opacity: 1, text: `W·x     = ${vec(y)}`, tone: 'ink' });
      t2.set({ opacity: 1, text: `W·x + b = ${vec(yb)}`, tone: 'green' });
      formula.set({ text: 'affine: a linear map, then a shift', y: 340 });
    });

    s.step('A layer is Wx + b', `That is a neural network layer: x = ${vec(X)} goes in, ${vec(yb)} comes out. Training picks the numbers in W and b. Stack such layers with nothing between them and they collapse into one, which is why activations exist.`, () => {
      vx.set({ opacity: 1, progress: 1 });
      vy.set({ opacity: 1, progress: 1, to: pt(yb) });
      plot.set({ lines: gridLines(W, BIAS, 0.25) });
      formula.set({ text: 'layer(x) = W·x + b', size: 26, y: 350 });
      mW.glow();
    });
  },
};
