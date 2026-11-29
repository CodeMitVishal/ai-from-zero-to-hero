// Vectors and the dot product: two arrows in the plane, worked component by component.
const A = [3, 1];

// Plot geometry (matches the engine's plot margins) so arrows can be drawn in data coordinates.
const mapper = (P) => {
  const L = 50, B = 42, T = P.title ? 32 : 14, R = 18;
  const x0 = P.x - P.w / 2 + L, x1 = P.x + P.w / 2 - R, y0 = P.y - P.h / 2 + T, y1 = P.y + P.h / 2 - B;
  return {
    sx: (v) => x0 + ((v - P.xRange[0]) / (P.xRange[1] - P.xRange[0])) * (x1 - x0),
    sy: (v) => y1 - ((v - P.yRange[0]) / (P.yRange[1] - P.yRange[0])) * (y1 - y0),
  };
};
const f = (v, d = 2) => { const t = v.toFixed(d); return Number(t) === 0 ? (0).toFixed(d) : t; };
const paren = (v) => (v < 0 ? `(${v})` : `${v}`);

export default {
  id: 'vectors-dot-product',
  title: 'Vectors and the dot product',
  tagline: 'A vector is a list of numbers with a direction. The dot product is one number that says how far two of them point the same way.',

  mechanism: [
    {
      h: 'A vector is a point and an arrow',
      p: [
        'A vector is an ordered list of numbers. Two numbers place a point on a plane, three place it in space, and a few hundred or a few thousand place it in the kind of space where machine learning keeps its data. You can read the same list as an arrow from the origin to that point: it has a direction and a length.',
        'Nearly everything a model touches is stored this way. A row of a table is a vector of features. A word, an image or a document becomes an embedding vector. The weights of one neuron are a vector too.',
      ],
      formula: 'a = [a₁, a₂, …, a_d]      ‖a‖ = √(a₁² + a₂² + … + a_d²)',
    },
    {
      h: 'The dot product: multiply pairwise, then add',
      p: [
        'Take two vectors of the same length. Multiply the first components together, the second components together, and so on, then add the products. The result is a single number, not a vector.',
        'Geometry gives the same number another way: the length of a, times the length of b, times the cosine of the angle between them. So the dot product is large and positive when the arrows point the same way, zero when they are at right angles, and negative when they point in opposite directions.',
      ],
      formula: 'a · b = Σᵢ aᵢ·bᵢ = ‖a‖ · ‖b‖ · cos θ',
    },
    {
      h: 'Cosine similarity removes the lengths',
      p: [
        'The dot product mixes two things: how aligned the vectors are and how long they are. Doubling one vector doubles the dot product even though its direction is unchanged. Dividing by both lengths leaves only the cosine of the angle, a number between −1 and 1. That is cosine similarity.',
        'It is the same as scaling both vectors to length 1 first and then taking the dot product. For unit-length vectors the three common measures agree on which neighbour is closest, because the squared Euclidean distance is 2 − 2(a · b).',
      ],
      formula: 'cos θ = (a · b) / (‖a‖ · ‖b‖)        for unit vectors: ‖a − b‖² = 2 − 2(a · b)',
    },
    {
      h: 'Why it is everywhere',
      p: [
        'A neuron computes the dot product of its weights with its input, then adds a bias. A matrix multiplication is a grid of dot products. Attention scores are dot products of queries with keys. Semantic search ranks documents by the dot product or cosine of their embedding with the embedding of the question.',
        'The operation is cheap, the same in any number of dimensions, and runs well on hardware that multiplies and adds many numbers at once. That combination is why so much of machine learning reduces to it.',
      ],
    },
  ],

  toolsNote: 'Every numerical library has this operation. What differs is how many dot products it computes at once and on what hardware.',
  tools: [
    { name: 'NumPy', kind: 'library', note: 'np.dot(a, b) or a @ b multiplies matching components and sums them in compiled code. For large arrays it hands the work to a BLAS library.' },
    { name: 'BLAS (OpenBLAS, Intel MKL)', kind: 'kernel', note: 'Hand-tuned routines for dot products and matrix products that use the CPU\'s vector instructions and several cores. Most numerical libraries call into one.' },
    { name: 'PyTorch', kind: 'framework', note: 'torch.dot for two 1-D tensors, the @ operator for batches, and torch.nn.functional.cosine_similarity, which divides the dot product by the two norms.' },
    { name: 'FAISS', kind: 'library', note: 'IndexFlatIP scores a query against every stored vector by inner product and returns the largest. Normalise the vectors first and the same index performs cosine search.' },
    { name: 'pgvector', kind: 'Postgres extension', note: 'Adds distance operators to SQL: <#> is the negative inner product, <=> is cosine distance and <-> is Euclidean distance.' },
  ],

  pipeline: {
    stages: ['Raw data', 'Vectors (features, embeddings)', 'Dot products', 'Scores or activations', 'Ranking or prediction'],
    active: 2,
    note: 'Once data is a vector, comparing it with a query, a weight vector or another item is a dot product. Retrieval, attention and every dense layer sit on this step.',
  },

  pitfalls: [
    'Treating a large dot product as high similarity when the vectors are not normalised. A long vector scores highly against everything. Compare cosines, or normalise first.',
    'Assuming cosine, dot product and Euclidean distance always rank the same. That is guaranteed only when all the vectors have the same length, as unit-length vectors do.',
    'Taking the dot product of vectors from different spaces, for example embeddings from two different models. The arithmetic works and the answer means nothing.',
    'Forgetting that the result is a scalar. The dot product measures alignment; it does not return a direction.',
  ],

  takeaways: [
    'A vector is a list of numbers that you can read as an arrow with a direction and a length.',
    'The dot product multiplies matching components and adds them: one number for how aligned two vectors are, scaled by their lengths.',
    'Positive means the same general direction, zero means perpendicular, negative means opposed.',
    'Cosine similarity is the dot product of the two vectors after scaling each to length 1.',
  ],

  sources: [
    { title: '3Blue1Brown, "Dot products and duality" (Essence of linear algebra)', url: 'https://www.3blue1brown.com/lessons/dot-products' },
    { title: 'NumPy documentation: numpy.dot', url: 'https://numpy.org/doc/stable/reference/generated/numpy.dot.html' },
    { title: 'FAISS wiki: MetricType and distances', url: 'https://github.com/facebookresearch/faiss/wiki/MetricType-and-distances' },
    { title: 'pgvector documentation', url: 'https://github.com/pgvector/pgvector' },
    { title: 'Stanford CS224N: Natural Language Processing with Deep Learning', url: 'https://web.stanford.edu/class/cs224n/' },
  ],

  build(s) {
    const { u } = s;
    const b1 = s.slider('b1', { label: 'b: first component', min: -4, max: 4, step: 1, value: 1 });
    const b2 = s.slider('b2', { label: 'b: second component', min: -4, max: 4, step: 1, value: 3 });
    const Bv = [b1, b2];

    // the real arithmetic
    const prod = [A[0] * Bv[0], A[1] * Bv[1]];
    const dot = prod[0] + prod[1];
    const na = u.norm(A), nb = u.norm(Bv);
    const zero = nb === 0;
    const cos = zero ? 0 : dot / (na * nb);
    const theta = (Math.acos(u.clamp(cos, -1, 1)) * 180) / Math.PI;
    const shadow = dot / na;                       // signed length of b's projection on a
    const foot = [(dot / (na * na)) * A[0], (dot / (na * na)) * A[1]];
    const ah = A.map((v) => v / na), bh = Bv.map((v) => v / (nb || 1));
    const d2 = (ah[0] - bh[0]) ** 2 + (ah[1] - bh[1]) ** 2;
    const sense = zero ? 'zero because b is the zero vector, which has no direction' : dot > 1e-9 ? 'positive: the arrows point the same general way' : dot < -1e-9 ? 'negative: the arrows point in opposing directions' : 'zero: the arrows are at right angles';

    // ---- layout
    const R = Math.max(3, Math.abs(b1), Math.abs(b2)) + 0.8;   // view grows only when b needs it
    const Z = 1.6;                                              // zoomed view for the unit circle
    const P = { x: 272, y: 280, w: 504, h: 510, xRange: [-R, R], yRange: [-R, R], title: 'two vectors in the plane' };
    const { sx, sy } = mapper(P);
    const zoom = mapper({ ...P, xRange: [-Z, Z], yRange: [-Z, Z] });
    const angA = Math.atan2(A[1], A[0]);
    let delta = Math.atan2(Bv[1], Bv[0]) - angA;
    if (zero) delta = 0;
    if (delta > Math.PI) delta -= 2 * Math.PI;
    if (delta < -Math.PI) delta += 2 * Math.PI;
    const arc = u.range(24, (i) => { const t = angA + (delta * i) / 23; return [1.1 * Math.cos(t), 1.1 * Math.sin(t)]; });
    const circle = u.range(61, (i) => [Math.cos((i / 60) * 2 * Math.PI), Math.sin((i / 60) * 2 * Math.PI)]);
    const tipLabel = (v, name) => `${name} = [${v[0]}, ${v[1]}]`;

    const plot = s.plot({
      ...P,
      series: [
        { points: arc, tone: 'amber', width: 3, opacity: 0 },
        { points: circle, tone: 'muted', width: 1.5, dashed: true, opacity: 0 },
      ],
      lines: [
        { x1: Bv[0], y1: Bv[1], x2: foot[0], y2: foot[1], tone: 'muted', width: 2, dashed: true, opacity: 0 },
        { x1: 0, y1: 0, x2: foot[0], y2: foot[1], tone: 'amber', width: 10, opacity: 0 },
        { x1: ah[0], y1: ah[1], x2: bh[0], y2: bh[1], tone: 'rose', width: 3, opacity: 0 },
      ],
      marks: [
        { x: A[0], y: A[1], tone: 'blue', r: 4, label: tipLabel(A, 'a'), opacity: 1 },
        { x: Bv[0], y: Bv[1], tone: 'teal', r: 4, label: tipLabel(Bv, 'b'), opacity: 0 },
      ],
    });
    const O = { x: sx(0), y: sy(0) };
    const va = s.arrow({ from: O, to: { x: sx(A[0]), y: sy(A[1]) }, tone: 'blue', width: 3.5, layer: 3 });
    const vb = s.arrow({ from: O, to: { x: sx(Bv[0]), y: sy(Bv[1]) }, tone: 'teal', width: 3.5, layer: 3, opacity: 0, progress: 0 });

    const mA = s.matrix({ x: 790, y: 100, cell: 76, values: [A], range: [-4, 4], diverging: true, showValues: true, digits: 0, tone: 'blue', rowLabels: ['a'], colLabels: ['1st', '2nd'] });
    const mB = s.matrix({ x: 790, y: 186, cell: 76, values: [Bv], range: [-4, 4], diverging: true, showValues: true, digits: 0, tone: 'teal', rowLabels: ['b'], opacity: 0 });
    const tMul = s.text({ x: 790, y: 240, text: 'multiply each pair', size: 15, tone: 'muted', opacity: 0 });
    const mP = s.matrix({ x: 790, y: 294, cell: 76, values: [[0, 0]], range: [-12, 12], diverging: true, showValues: true, digits: 0, tone: 'violet', rowLabels: ['a×b'], opacity: 0 });
    const tAdd = s.text({ x: 790, y: 348, text: 'add them up', size: 15, tone: 'muted', opacity: 0 });
    const nDot = s.number({ x: 765, y: 384, value: 0, prefix: 'a · b = ', digits: 2, size: 26, tone: 'violet', opacity: 0 });
    const nNa = s.number({ x: 580, y: 430, anchor: 'start', value: na, prefix: '‖a‖ = ', digits: 2, size: 18, tone: 'blue', opacity: 0 });
    const nNb = s.number({ x: 780, y: 430, anchor: 'start', value: nb, prefix: '‖b‖ = ', digits: 2, size: 18, tone: 'teal', opacity: 0 });
    const nCos = s.number({ x: 580, y: 466, anchor: 'start', value: cos, prefix: 'cos θ = ', digits: 2, size: 18, tone: 'amber', opacity: 0 });
    const nTh = s.number({ x: 780, y: 466, anchor: 'start', value: theta, prefix: 'θ = ', suffix: '°', digits: 1, size: 18, tone: 'amber', opacity: 0 });
    const formula = s.text({ x: 765, y: 516, text: '', size: 19, opacity: 0 });
    const M = Math.max(1, Math.ceil(na * nb));
    const sweep = s.plot({
      x: 765, y: 190, w: 430, h: 310, xRange: [0, 180], yRange: [-M, M], xLabel: 'angle between a and b (degrees)', title: 'a · b as b turns, lengths fixed',
      series: [{ points: u.sample((t) => na * nb * Math.cos((t * Math.PI) / 180), 0, 180, 50), tone: 'violet', width: 3 }],
      lines: [{ x1: 0, y1: 0, x2: 180, y2: 0, tone: 'muted', width: 1.5, dashed: true }],
      marks: [{ x: theta, y: u.clamp(dot, -M, M), tone: 'amber', r: 8, label: zero ? '' : `${f(theta, 0)}°: ${f(dot, 1)}`, opacity: zero ? 0 : 1 }],
      opacity: 0,
    });
    const mats = [mA, mB, tMul, mP, tAdd];

    s.step('A vector is a list', `The vector a = [${A[0]}, ${A[1]}] is two numbers. Read them as coordinates and you get a point; draw an arrow from the origin to it and you get a direction and a length.`, () => {});

    s.step('A second vector', `Here is b = [${b1}, ${b2}]${zero ? '. It is the zero vector: no length and no direction. Move a slider to give it one' : ''}. The question for the rest of this lesson: how much do a and b point the same way?`, () => {
      mB.show();
      vb.set({ opacity: 1, progress: 1 });
      plot.set({ marks: [{ x: A[0], y: A[1], tone: 'blue', r: 4, label: tipLabel(A, 'a'), opacity: 1 }, { x: Bv[0], y: Bv[1], tone: 'teal', r: 4, label: tipLabel(Bv, 'b'), opacity: 1 }] });
    });

    s.step('Multiply matching components', `Pair the first component of a with the first of b, the second with the second, and multiply each pair: ${A[0]} × ${paren(b1)} = ${prod[0]} and ${A[1]} × ${paren(b2)} = ${prod[1]}.`, () => {
      tMul.show();
      mP.set({ opacity: 1, values: [prod] }).pulse();
    });

    s.step('Add them up', `Sum the products: ${prod[0]} + ${paren(prod[1])} = ${dot}. That single number is the dot product. It is ${sense}.`, () => {
      tAdd.show();
      nDot.set({ opacity: 1, value: dot }).pulse();
      formula.set({ opacity: 1, text: 'a · b = a₁b₁ + a₂b₂' });
    });

    s.step('Length of a vector', `A vector's length (its norm) comes from Pythagoras: ‖a‖ = √(${A[0]}² + ${A[1]}²) = ${f(na)} and ‖b‖ = ${f(nb)}. Note that a · a = ${A[0] * A[0] + A[1] * A[1]}, the length squared.`, () => {
      s.show(nNa, nNb);
      formula.set({ text: '‖a‖ = √(a · a)' });
    });

    s.step('The shadow of b on a', `Drop a perpendicular from the tip of b onto the line through a. The shadow has signed length ${f(shadow)}. Multiply by ‖a‖ = ${f(na)} and you get ${f(dot)}: the dot product again.`, () => {
      plot.set({
        lines: [
          { x1: Bv[0], y1: Bv[1], x2: foot[0], y2: foot[1], tone: 'muted', width: 2, dashed: true, opacity: 1 },
          { x1: 0, y1: 0, x2: foot[0], y2: foot[1], tone: 'amber', width: 10, opacity: 0.85 },
          { x1: ah[0], y1: ah[1], x2: bh[0], y2: bh[1], tone: 'rose', width: 3, opacity: 0 },
        ],
      });
      formula.set({ text: 'a · b = ‖a‖ × (shadow of b on a)' });
    });

    s.step('The angle between them', zero ? 'The shadow is ‖b‖ · cos θ, so a · b = ‖a‖ ‖b‖ cos θ. Here ‖b‖ = 0, so the angle and its cosine are undefined: the zero vector has no direction. Move a slider to give b a length.' : `The shadow is ‖b‖ · cos θ, so a · b = ‖a‖ ‖b‖ cos θ. Solve for the angle: cos θ = ${f(dot)} / (${f(na)} × ${f(nb)}) = ${f(cos)}, so θ = ${f(theta, 1)}°.`, () => {
      plot.set({ series: [{ points: arc, tone: 'amber', width: 3, opacity: 1 }, { points: circle, tone: 'muted', width: 1.5, dashed: true, opacity: 0 }] });
      if (!zero) s.show(nCos, nTh);
      formula.set({ text: 'a · b = ‖a‖ ‖b‖ cos θ' });
    });

    s.step('The sign tells direction', `Turn b while keeping both lengths fixed and the dot product traces a cosine: largest when aligned, 0 at 90°, most negative at 180°. ${zero ? 'Here b has no length, so the curve is flat at 0.' : `Here it is ${f(dot, 1)} at ${f(theta, 0)}°.`}`, () => {
      s.hide(mats);
      sweep.show();
    });

    s.step('Cosine similarity', `Divide the dot product by both lengths and only direction is left${zero ? ' (undefined here, because ‖b‖ = 0)' : `: ${f(cos)}`}. That is the same as shrinking each arrow onto the unit circle, then taking the dot product.`, () => {
      va.set({ to: { x: zoom.sx(ah[0]), y: zoom.sy(ah[1]) } });
      vb.set({ to: { x: zoom.sx(bh[0]), y: zoom.sy(bh[1]) } });
      plot.set({
        xRange: [-Z, Z], yRange: [-Z, Z], title: 'zoomed in: both scaled to length 1',
        series: [{ points: arc, tone: 'amber', width: 3, opacity: 0 }, { points: circle, tone: 'muted', width: 1.5, dashed: true, opacity: 1 }],
        lines: [
          { x1: Bv[0], y1: Bv[1], x2: foot[0], y2: foot[1], tone: 'muted', width: 2, dashed: true, opacity: 0 },
          { x1: 0, y1: 0, x2: foot[0], y2: foot[1], tone: 'amber', width: 10, opacity: 0 },
          { x1: ah[0], y1: ah[1], x2: bh[0], y2: bh[1], tone: 'rose', width: 3, opacity: 0 },
        ],
        marks: [{ x: ah[0], y: ah[1], tone: 'blue', r: 4, label: 'a / ‖a‖', opacity: 1 }, { x: bh[0], y: bh[1], tone: 'teal', r: 4, label: 'b / ‖b‖', opacity: zero ? 0 : 1 }],
      });
      nCos.pulse();
      formula.set({ text: 'cos θ = (a · b) / (‖a‖ ‖b‖)' });
    });

    s.step('Unit vectors: measures agree', `For unit vectors the squared distance between the tips is ${zero ? '2 − 2(â · b̂)' : `2 − 2 × ${f(cos)} = ${f(d2)}`}. Higher dot product always means smaller distance, so dot, cosine and Euclidean distance rank neighbours identically.`, () => {
      plot.set({
        lines: [
          { x1: Bv[0], y1: Bv[1], x2: foot[0], y2: foot[1], tone: 'muted', width: 2, dashed: true, opacity: 0 },
          { x1: 0, y1: 0, x2: foot[0], y2: foot[1], tone: 'amber', width: 10, opacity: 0 },
          { x1: ah[0], y1: ah[1], x2: bh[0], y2: bh[1], tone: 'rose', width: 3, opacity: 1 },
        ],
      });
      formula.set({ text: '‖â − b̂‖² = 2 − 2(â · b̂)', tone: 'rose' });
    });

    s.step('One number for alignment', `Back at full length: a · b = ${dot}${zero ? '' : `, cosine ${f(cos)}`}. Multiply pairwise and add. Neurons, attention scores and vector search are all built from this one operation.`, () => {
      va.set({ to: { x: sx(A[0]), y: sy(A[1]) } });
      vb.set({ to: { x: sx(Bv[0]), y: sy(Bv[1]) } });
      plot.set({
        xRange: [-R, R], yRange: [-R, R], title: 'two vectors in the plane',
        series: [{ points: arc, tone: 'amber', width: 3, opacity: 1 }, { points: circle, tone: 'muted', width: 1.5, dashed: true, opacity: 0 }],
        lines: [
          { x1: Bv[0], y1: Bv[1], x2: foot[0], y2: foot[1], tone: 'muted', width: 2, dashed: true, opacity: 0 },
          { x1: 0, y1: 0, x2: foot[0], y2: foot[1], tone: 'amber', width: 10, opacity: 0 },
          { x1: ah[0], y1: ah[1], x2: bh[0], y2: bh[1], tone: 'rose', width: 3, opacity: 0 },
        ],
        marks: [{ x: A[0], y: A[1], tone: 'blue', r: 4, label: tipLabel(A, 'a'), opacity: 1 }, { x: Bv[0], y: Bv[1], tone: 'teal', r: 4, label: tipLabel(Bv, 'b'), opacity: 1 }],
      });
      sweep.hide();
      s.show(mats);
      nDot.pulse();
      formula.set({ text: 'a · b = Σ aᵢbᵢ = ‖a‖ ‖b‖ cos θ', tone: 'ink' });
    });
  },
};
