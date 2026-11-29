// Convolution: a 3×3 kernel sliding over a 6×6 image, every number computed.
const N = 6, KS = 3;
// A bright 3×3 block (rows 1–3, columns 2–4) on a dark background.
const image = (top) => Array.from({ length: N }, (_, r) => Array.from({ length: N }, (_, c) => (r >= top && r < top + 3 && c >= 2 && c <= 4 ? 1 : 0)));
const KERNELS = {
  'vertical edge': [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]],
  'horizontal edge': [[1, 1, 1], [0, 0, 0], [-1, -1, -1]],
  blur: [[1 / 9, 1 / 9, 1 / 9], [1 / 9, 1 / 9, 1 / 9], [1 / 9, 1 / 9, 1 / 9]],
};
const pad = (img, p) => {
  const n = img.length + 2 * p;
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (img[r - p]?.[c - p] ?? 0)));
};
const outSize = (n, k, p, s) => Math.floor((n + 2 * p - k) / s) + 1;
// Cross-correlation, as deep-learning libraries implement "convolution": the kernel is not flipped.
const conv = (img, ker, s) => {
  const o = outSize(img.length, ker.length, 0, s);
  return Array.from({ length: o }, (_, i) => Array.from({ length: o }, (_, j) => {
    let sum = 0;
    for (let a = 0; a < ker.length; a++) for (let b = 0; b < ker.length; b++) sum += img[i * s + a][j * s + b] * ker[a][b];
    return sum;
  }));
};
const maxPool2 = (m) => {
  const o = Math.max(1, Math.floor(m.length / 2));
  return Array.from({ length: o }, (_, i) => Array.from({ length: o }, (_, j) => {
    let best = -Infinity;
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const v = m[i * 2 + a]?.[j * 2 + b]; if (v !== undefined) best = Math.max(best, v); }
    return best;
  }));
};

export default {
  id: 'convolution-cnn',
  title: 'Convolutions & CNNs',
  tagline: 'A small grid of weights slides across an image, reporting where its pattern appears. The same weights are reused everywhere.',

  mechanism: [
    {
      h: 'Slide, multiply, add',
      p: [
        'An image is a grid of numbers. A convolution layer owns a small grid of weights called a kernel or filter, typically 3×3. The kernel is placed over a patch of the image, each weight is multiplied by the pixel beneath it, and the products are summed into one number. Then the kernel moves along and repeats.',
        'The grid of results is a feature map. Its values are large wherever the patch resembles the kernel\'s pattern, so each kernel acts as a detector for one local feature: an edge, a corner, a texture.',
      ],
      formula: 'out[i, j] = Σₐ Σ_b  x[i·s + a, j·s + b] · w[a, b]  + bias',
    },
    {
      h: 'Stride, padding and output size',
      p: [
        'The stride s is how far the kernel moves between positions; a stride of 2 halves the output size. Padding p adds a border of zeros around the input so the kernel can be centred on edge pixels; with a 3×3 kernel and a stride of 1, a padding of 1 keeps the output the same size as the input.',
        'For an input of size n and a kernel of size k, the output size along each dimension follows one formula.',
      ],
      formula: 'output size = ⌊(n + 2p − k) / s⌋ + 1',
    },
    {
      h: 'Shared weights',
      p: [
        'The same kernel weights are used at every position. A 3×3 kernel on a one-channel image has 9 weights and 1 bias whether the image is 6×6 or 4000×4000. In general a layer has (k·k·C_in + 1)·C_out parameters for C_in input channels and C_out kernels.',
        'Sharing also means a pattern is detected wherever it occurs: shift the input and the feature map shifts with it. This property is called translation equivariance. A fully connected layer has neither property; it would need a separate weight for every pixel-output pair.',
      ],
      formula: 'parameters = (k · k · C_in + 1) · C_out',
    },
    {
      h: 'From one layer to a CNN',
      p: [
        'A convolutional network stacks blocks of convolution, a non-linearity such as ReLU, and downsampling by pooling or stride. Max pooling keeps the largest value in each small window, shrinking the map while keeping the strongest responses.',
        'Each layer looks at a small window of the layer below, so the region of the original image that one value depends on, its receptive field, grows with depth. Early layers respond to edges, later ones to parts and whole objects. A small classifier head on top turns the final feature maps into class scores. The kernels themselves are learned by gradient descent, not designed by hand.',
      ],
    },
  ],

  toolsNote: 'You choose the kernel size, stride, padding and number of channels; the library slides the kernel and learns its weights.',
  tools: [
    { name: 'PyTorch nn.Conv2d', kind: 'framework', note: 'Conv2d(in_channels, out_channels, kernel_size, stride, padding) holds a weight tensor of shape (out, in, k, k) and applies it at every position as a cross-correlation.' },
    { name: 'PyTorch nn.MaxPool2d', kind: 'framework', note: 'Takes the maximum over each k×k window. It has no weights; it only reduces resolution.' },
    { name: 'Keras Conv2D', kind: 'framework', note: 'The same layer with padding="valid" (none) or "same" (pad so the output size matches the input at stride 1).' },
    { name: 'torchvision.models / timm', kind: 'model library', note: 'Ready-made, pretrained convolutional networks such as ResNet, EfficientNet and ConvNeXt, built from the blocks in this lesson.' },
    { name: 'OpenCV filter2D', kind: 'library', note: 'Applies a kernel you supply by hand to an image. Useful for seeing what an edge or blur kernel does before any learning is involved.' },
  ],

  pipeline: {
    stages: ['Image', 'Convolution', 'ReLU', 'Pooling / stride', 'More conv blocks', 'Flatten or global pool', 'Classifier head'],
    active: 1,
    note: 'Convolution is the feature extractor of a CNN. Blocks of convolution, ReLU and downsampling turn pixels into feature maps; a small head turns those into a prediction.',
  },

  pitfalls: [
    'Expecting the kernel to be flipped. Deep-learning "convolution" is implemented as cross-correlation; since the weights are learned, the difference does not matter in practice.',
    'Getting the output size wrong. Use ⌊(n + 2p − k)/s⌋ + 1 for each dimension; most shape errors in CNN code come from here.',
    'Thinking the parameter count depends on image size. It depends only on kernel size and channel counts.',
    'Assuming CNNs are the only option for images. Vision transformers match or beat them when trained on enough data, but convolution is still the clearest example of weight sharing.',
  ],

  takeaways: [
    'A convolution slides a small kernel over the input and takes a dot product at each position.',
    'Output size per dimension is ⌊(n + 2p − k)/s⌋ + 1.',
    'The same weights are used at every position, so parameters are few and a pattern is found wherever it appears.',
    'A CNN stacks convolution, non-linearity and downsampling, then a classifier head.',
  ],

  sources: [
    { title: 'Dumoulin & Visin, "A guide to convolution arithmetic for deep learning" (2016)', url: 'https://arxiv.org/abs/1603.07285' },
    { title: 'Stanford CS231n notes: Convolutional Neural Networks', url: 'https://cs231n.github.io/convolutional-networks/' },
    { title: 'PyTorch docs: torch.nn.Conv2d', url: 'https://pytorch.org/docs/stable/generated/torch.nn.Conv2d.html' },
    { title: 'DeepLearning.AI: Deep Learning Specialization (Course 4, Convolutional Neural Networks)', url: 'https://www.deeplearning.ai/courses/deep-learning-specialization/' },
  ],

  build(s) {
    const { u } = s;
    const kname = s.select('kernel', { label: 'Kernel', options: Object.keys(KERNELS), value: 'vertical edge' });
    const st = s.slider('stride', { label: 'Stride', min: 1, max: 2, step: 1, value: 1 });
    const K = KERNELS[kname];
    const whole = kname !== 'blur';
    const f = (v, d = whole ? 0 : 2) => (Object.is(Number(v.toFixed(d)), -0) ? 0 : v).toFixed(d).replace('-', '−');

    // ---- the real arithmetic
    const img = image(1);
    const out = conv(img, K, st);
    const O = out.length;
    const patch = (i, j, src = img) => u.range(KS, (a) => u.range(KS, (b) => src[i * st + a][j * st + b]));
    const prod = (i, j) => patch(i, j).map((row, a) => row.map((v, b) => v * K[a][b]));
    const ring = (i, j, off = 0) => u.range(KS, (a) => u.range(KS, (b) => [i * st + a + off, j * st + b + off])).flat();
    const posB = [0, 1];
    const only = (cells) => out.map((row, i) => row.map((v, j) => (cells.some(([a, b]) => a === i && b === j) ? v : 0)));
    const imgShift = image(1 + st), outShift = conv(imgShift, K, st);
    const padded = pad(img, 1), outPad = conv(padded, K, st), OP = outPad.length;
    const relu = out.map((r) => r.map((v) => Math.max(0, v)));
    const pooled = maxPool2(relu);
    const peak = Math.max(...out.flat());
    const peakAt = out.flatMap((r, i) => r.map((v, j) => (v === peak ? [i, j] : null))).filter(Boolean);
    const denseParams = N * N * O * O + O * O;
    const lim = whole ? 3 : 1;
    const meaning = { 'vertical edge': 'It is positive where dark turns to bright from left to right, negative for the opposite edge and 0 on flat areas.', 'horizontal edge': 'It is positive where bright sits above dark, negative for the opposite edge and 0 on flat areas.', blur: 'Each output is the average of nine pixels, so sharp edges become gradual: a blur.' }[kname];

    // ---- layout
    const head = s.text({ x: 500, y: 32, text: 'an image is a grid of numbers', size: 19, weight: 600 });
    const mX = s.matrix({ x: 195, y: 262, cell: 40, gap: 3, values: img, range: [0, 1], showValues: true, digits: 0, tone: 'blue', title: 'input image · 6 × 6' });
    const mK = s.matrix({ x: 490, y: 160, cell: 48, gap: 4, values: K, range: [-1, 1], diverging: true, showValues: true, digits: whole ? 0 : 2, tone: 'violet', title: `kernel · ${kname}`, opacity: 0 });
    const mP = s.matrix({ x: 490, y: 368, cell: 48, gap: 4, values: prod(0, 0), range: [-1, 1], diverging: true, showValues: true, digits: whole ? 0 : 2, tone: 'amber', title: 'patch × kernel', opacity: 0 });
    const sumT = s.text({ x: 490, y: 462, text: '', mono: true, size: 17, weight: 600, tone: 'amber', opacity: 0 });
    const mO = s.matrix({ x: 800, y: 262, cell: 52, gap: 4, values: only([]), range: [-lim, lim], diverging: true, showValues: true, digits: whole ? 0 : 2, tone: 'green', title: `feature map · ${O} × ${O}`, opacity: 0 });
    const aP = s.arrow({ from: mP, to: mO, tone: 'amber', width: 2.4, opacity: 0, progress: 0 });
    const calc = s.text({ x: 500, y: 516, text: 'bright = 1, dark = 0: a bright square on a dark background', size: 16, mono: true, tone: 'ink' });
    const intro = s.text({ x: 690, y: 262, text: 'A photo is the same thing with more pixels\nand three colour channels.\n\nA convolution looks at it through\na small sliding window.', size: 20, tone: 'muted' });
    // ReLU and pooling
    const mR = s.matrix({ x: 500, y: 262, cell: 52, gap: 4, values: relu, range: [-lim, lim], diverging: true, showValues: true, digits: whole ? 0 : 2, tone: 'green', title: 'after ReLU', opacity: 0 });
    const mM = s.matrix({ x: 800, y: 262, cell: 64, gap: 4, values: pooled, range: [-lim, lim], diverging: true, showValues: true, digits: whole ? 0 : 2, tone: 'green', title: 'after 2 × 2 max pool', opacity: 0 });
    const aR = s.arrow({ from: mO, to: mR, label: 'ReLU', opacity: 0, progress: 0 });
    const aM = s.arrow({ from: mR, to: mM, label: 'max pool', opacity: 0, progress: 0 });
    // the stack
    const names = ['Image', 'Conv + ReLU', 'Pool', 'Conv + ReLU', 'Pool', 'Flatten', 'Dense', 'Class scores'];
    const subs = ['pixels', 'edges', 'smaller', 'parts', 'smaller', 'a vector', 'head', 'output'];
    const xs = u.spread(names.length, 500, 119);
    const stack = names.map((n, i) => s.box({ x: xs[i], y: 488, w: 108, h: 60, label: n, sub: subs[i], size: 14, tone: n.startsWith('Conv') ? 'violet' : n === 'Pool' ? 'teal' : i === 0 ? 'blue' : i === 7 ? 'green' : 'ink', opacity: 0 }));
    const stackA = stack.slice(0, -1).map((b, i) => s.arrow({ from: b, to: stack[i + 1], gap: 3, opacity: 0, progress: 0 }));

    const place = (i, j) => {
      mX.set({ hl: ring(i, j) });
      mP.set({ opacity: 1, values: prod(i, j) });
      sumT.set({ opacity: 1, text: `sum = ${f(out[i][j])}` });
    };

    s.step('An image is numbers', 'To a network an image is a grid of numbers, one per pixel. This tiny 6 × 6 image has a bright square (1) on a dark background (0).', () => {});

    s.step('A kernel', `A convolution layer owns a small grid of weights, the kernel. This one is a 3 × 3 ${kname} kernel. In a real network these nine numbers are learned; here they are set by hand so the result is easy to read.`, () => {
      intro.hide();
      mK.show().pulse();
      head.set({ text: 'a kernel: a small grid of weights' });
      calc.set({ text: `kernel size k = ${KS}      9 weights (+ 1 bias, left at 0 here)` });
    });

    s.step('One position', `Lay the kernel over the top-left 3 × 3 patch. Multiply each pixel by the weight above it and add the nine products: ${f(out[0][0])}. That single number is the first cell of the output.`, () => {
      place(0, 0);
      mO.set({ opacity: 1, values: only([[0, 0]]), hl: [[0, 0]] });
      aP.set({ opacity: 1, progress: 1 });
      head.set({ text: 'multiply the patch by the kernel, then add' });
      calc.set({ text: `out[0, 0] = Σ patch × kernel = ${f(out[0][0])}` });
    });

    s.step('Slide and repeat', `Move the kernel ${st} pixel${st > 1 ? 's' : ''} to the right (the stride) and do the same: ${f(out[posB[0]][posB[1]])}. The weights have not changed, only the patch beneath them.`, () => {
      place(...posB);
      mO.set({ values: only([[0, 0], posB]), hl: [posB] });
      head.set({ text: `slide by the stride (${st}) and repeat` });
      calc.set({ text: `out[0, 1] = ${f(out[posB[0]][posB[1]])}        same 9 weights, new patch` });
    });

    s.step('The feature map', `Visit every position, row by row. A 3 × 3 kernel fits in ${O} places across a 6-pixel row at stride ${st}, so the output, called a feature map, is ${O} × ${O}.`, () => {
      mX.set({ hl: [] });
      mP.hide(); sumT.hide(); aP.hide();
      mO.set({ values: out, hl: [] });
      head.set({ text: 'every position gives one number: a feature map' });
      calc.set({ text: `size = ⌊(n + 2p − k) / s⌋ + 1 = ⌊(${N} + 0 − ${KS}) / ${st}⌋ + 1 = ${O}` });
    });

    s.step('What it detects', `The map is largest (${f(peak)}) where the patch matches the kernel's pattern. ${meaning}`, () => {
      mO.set({ hl: peakAt });
      mX.set({ hl: ring(...peakAt[0]) });
      head.set({ text: 'a kernel is a detector for one local pattern' });
      calc.set({ text: `strongest response: ${f(peak)} at ${peakAt.map(([i, j]) => `[${i}, ${j}]`).slice(0, 3).join(' ')}` });
    });

    s.step('Shared weights', `The same 9 weights and 1 bias were used at all ${O * O} positions: 10 parameters, whatever the image size. A fully connected layer from 36 pixels to ${O * O} outputs would need ${denseParams}.`, () => {
      mO.set({ hl: [] }); mX.set({ hl: [] });
      mK.glow().pulse();
      head.set({ text: 'one kernel, reused at every position' });
      calc.set({ text: `conv: (3·3·1 + 1)·1 = 10 parameters      dense: 36·${O * O} + ${O * O} = ${denseParams}` });
    });

    s.step('Shift in, shift out', `Move the square down by ${st} pixel${st > 1 ? 's' : ''} and the feature map moves down by one cell, with the same values. A pattern is detected wherever it appears. This is translation equivariance.`, () => {
      mK.glow(false);
      mX.set({ values: imgShift, title: `input image · square moved down by ${st}` });
      mO.set({ values: outShift });
      head.set({ text: 'shift the input and the output shifts with it' });
      calc.set({ text: 'same kernel, same response, new location' });
    });

    s.step('Padding', `Add a border of zeros (padding p = 1) and the kernel can be centred on edge pixels too. The output grows to ⌊(6 + 2 − 3) / ${st}⌋ + 1 = ${OP}${st === 1 ? ', the same size as the input' : ''}.`, () => {
      mX.set({ values: padded, title: 'input with a border of zeros · 8 × 8', hl: ring(0, 0) });
      mO.set({ values: outPad, title: `feature map · ${OP} × ${OP}`, cell: OP > 4 ? 44 : 52, hl: [[0, 0]] });
      head.set({ text: 'padding: a border of zeros around the input' });
      calc.set({ text: `size = ⌊(n + 2p − k) / s⌋ + 1 = ⌊(${N} + 2 − ${KS}) / ${st}⌋ + 1 = ${OP}` });
    });

    s.step('ReLU, then pool', `A CNN follows each convolution with a non-linearity and often downsampling. ReLU sets negative responses to 0; 2 × 2 max pooling keeps the largest value in each block, shrinking the ${O} × ${O} map to ${pooled.length} × ${pooled.length}.`, () => {
      mX.hide(); mK.hide();
      mO.set({ x: 195, values: out, title: `feature map · ${O} × ${O}`, cell: 52, hl: [] });
      mR.show(); mM.show();
      aR.set({ opacity: 1, progress: 1 }); aM.set({ opacity: 1, progress: 1 });
      head.set({ text: 'convolution → ReLU → max pooling' });
      calc.set({ text: 'max pooling has no weights: it keeps the strongest response in each window' });
    });

    s.step('Stack them: a CNN', 'Repeat the block. Each layer sees a small window of the one below, so deeper layers respond to larger regions of the image: edges, then parts, then objects. A small head turns the final maps into class scores.', () => {
      calc.hide();
      s.show(stack);
      stackA.forEach((a) => a.set({ opacity: 1, progress: 1 }));
      [mO, mR, mM].forEach((m) => m.set({ y: 248 }));
      head.set({ text: 'a convolutional network is this block, repeated' });
    });
  },
};
