// A Python list versus a NumPy array: two memory layouts, then the same multiply done both ways.
const VALS = [1.5, 2.0, 0.5, 3.0, 2.5, 1.0, 4.0, 3.5];
const MAXN = VALS.length;
// Sizes in the default 64-bit CPython build.
const PTR = 8;        // one list slot: a pointer
const BOXED = 24;     // one float object: reference count + type pointer + the 8-byte value
const RAW = 8;        // one float64 inside an ndarray
const PER_ITEM = 4;   // follow pointer, check type, multiply, build result object (a rough count)
const OBJ_Y = [150, 200, 165, 208, 146, 196, 170, 204];   // objects sit at uneven heights: "wherever there was room"

export default {
  id: 'numpy-arrays-vectorization',
  title: 'NumPy arrays & vectorisation',
  tagline: 'One block of memory, one data type, one compiled loop over all of it: why NumPy beats a Python loop.',

  mechanism: [
    {
      h: 'A list is flexible, and pays for it',
      p: [
        'A Python list can hold anything: a number, a string, another list, all mixed together. To allow that, the list does not store the values themselves. It stores a row of pointers, which are memory addresses, and each pointer leads to a separate object somewhere else in memory.',
        'Every one of those objects is "boxed": beside its value it carries a reference count and a note of its type. In the standard 64-bit build of CPython a float object takes 24 bytes to hold an 8-byte number, and the list adds an 8-byte pointer on top. The objects are created one at a time, so they are not guaranteed to sit next to each other.',
      ],
    },
    {
      h: 'An ndarray is one block plus a small header',
      p: [
        'NumPy\'s array type, the ndarray, makes the opposite trade. Every element must have the same data type (the dtype), so every element is the same size, and the raw values can be laid side by side in one unbroken block of memory. A million float64 values are simply eight million bytes in a row.',
        'A small header describes how to read the block: the dtype (what each group of bytes means), the shape (how many elements along each axis), and the strides (how many bytes to step to reach the next element along each axis). Reshaping or slicing often changes only this header and reuses the same block.',
      ],
      formula: 'address of element i  =  start of block + i × stride',
    },
    {
      h: 'What a vectorised operation does',
      p: [
        'In a Python loop, the interpreter does several things for every element: follow the pointer, look up the object\'s type, find the right multiply routine for that type, compute, and build a new object for the answer. It repeats the type check every time because the next element could be anything.',
        'With an array, arr * 2 is one call into compiled code inside NumPy. The type is known once, from the dtype. A tight machine-code loop then walks the block and writes the results into a new block. The same arithmetic happens for every element, but the per-element bookkeeping is gone, and because neighbouring values arrive in the processor\'s cache together, memory access is fast too. Writing code this way, with no explicit loop, is called vectorisation.',
      ],
      formula: 'out = arr * 2      does      for i in range(n): out[i] = arr[i] * 2      inside compiled code',
    },
    {
      h: 'How much faster? It depends',
      p: [
        'There is no single speed-up figure. It depends on the operation, the dtype, the array size and the machine. Each NumPy call has a fixed cost to check its arguments and choose a routine, so for a handful of numbers a plain list can be just as quick or quicker. As arrays grow, the fixed cost disappears into the noise and the compiled loop wins by a wide margin. Measure your own case with timeit.',
        'The benefit also vanishes if you loop over an array element by element in Python: each element then has to be boxed into a Python object again.',
      ],
    },
  ],

  toolsNote: 'The same idea, one typed block and compiled loops over it, sits under almost every numerical library in AI.',
  tools: [
    { name: 'NumPy', kind: 'array library', note: 'Provides the ndarray and hundreds of "universal functions" such as add, multiply and exp: compiled loops, often using the processor\'s vector instructions to handle several values per instruction.' },
    { name: 'PyTorch', kind: 'framework', note: 'A tensor is the same design, a typed block plus shape and strides, with two additions: the block can live in GPU memory, and each operation is recorded so gradients can be computed.' },
    { name: 'pandas', kind: 'dataframe library', note: 'Each column of a DataFrame is a typed array underneath, so column arithmetic such as df["price"] * 2 runs as one compiled loop rather than row by row.' },
    { name: 'OpenBLAS / Intel MKL', kind: 'maths kernels', note: 'Libraries of hand-tuned routines for linear algebra. NumPy passes matrix multiplication (the @ operator) to one of them, which splits the work across processor cores.' },
    { name: 'Numba', kind: 'compiler', note: 'Compiles a Python function containing explicit loops over arrays into machine code the first time it is called, for the cases a single vectorised expression cannot express.' },
    { name: 'CuPy / JAX', kind: 'array library', note: 'Offer NumPy\'s interface but run the compiled loops on a GPU (CuPy) or compile whole functions for CPU, GPU or TPU (JAX).' },
  ],

  pipeline: {
    stages: ['Load raw data', 'Convert to arrays', 'Vectorised preprocessing', 'Batch into tensors', 'Model forward pass', 'Results back to Python'],
    active: 2,
    note: 'Images, audio, text embeddings and tables all become arrays before a model sees them. Scaling pixel values, normalising features and computing similarities are vectorised operations over those arrays, and the same layout is what lets a GPU process a whole batch at once.',
  },

  pitfalls: [
    'Looping over an array with for x in arr. Each step boxes one element into a Python object, which brings back the cost you were avoiding. Use an array expression instead.',
    'Assuming np.vectorize makes code fast. It is a convenience wrapper that still calls your Python function once per element.',
    'Forgetting that one dtype means one dtype. Put a string or None into a numeric array and NumPy falls back to dtype object: an array of pointers, with list-like speed.',
    'Integer arrays have a fixed width. Unlike Python integers, an int64 cannot grow, so very large results wrap around or raise an error rather than getting bigger.',
    'Quoting a single "NumPy is so many times faster" number. The gain depends on the operation and the size; for tiny arrays there may be none.',
  ],

  takeaways: [
    'A list is a row of pointers to separately boxed objects; an ndarray is one contiguous block of raw values with a single dtype.',
    'A small header (dtype, shape, strides) tells NumPy how to read the block.',
    'A vectorised operation checks the type once and runs one compiled loop, instead of interpreting Python for every element.',
    'The gain grows with array size and depends on the operation. Measure rather than assume.',
  ],

  sources: [
    { title: 'NumPy user guide: What is NumPy? (Why is NumPy fast?)', url: 'https://numpy.org/doc/stable/user/whatisnumpy.html' },
    { title: 'NumPy reference: The N-dimensional array (ndarray), internal memory layout', url: 'https://numpy.org/doc/stable/reference/arrays.ndarray.html' },
    { title: 'NumPy reference: Universal functions (ufunc)', url: 'https://numpy.org/doc/stable/reference/ufuncs.html' },
    { title: 'NumPy: the absolute basics for beginners', url: 'https://numpy.org/doc/stable/user/absolute_beginners.html' },
  ],

  build(s) {
    const { u } = s;
    const N = s.slider('n', { label: 'Number of elements N', min: 3, max: MAXN, step: 1, value: 6 });
    const data = VALS.slice(0, N);
    const doubled = data.map((v) => v * 2);
    const total = u.sum(data);
    const f1 = (v) => v.toFixed(1);
    const listBytes = N * (PTR + BOXED), arrBytes = N * RAW;
    const loopSteps = N * PER_ITEM, vecSteps = N + 1;
    const on = (i) => (i < N ? 1 : 0);

    // ---- left: code and two counters
    const dataLine = N <= 4 ? `data = [${data.map(f1).join(', ')}]` : `data = [${f1(data[0])}, ${f1(data[1])}, ..., ${f1(data[N - 1])}]`;
    const code = s.code({
      x: 165, y: 118, w: 290, title: 'the same job, two ways', hl: [0],
      lines: [dataLine, 'out = [v * 2 for v in data]', '', 'arr = np.array(data)', 'out = arr * 2', 'total = arr.sum()'],
    });
    const mem = s.bars({ x: 165, y: 300, w: 290, h: 110, horizontal: true, labels: ['list', 'ndarray'], values: [listBytes, arrBytes], max: MAXN * (PTR + BOXED), labelW: 74, digits: 0, tone: 'teal', title: 'bytes used for the numbers', opacity: 0 });
    const ops = s.bars({ x: 165, y: 455, w: 290, h: 110, horizontal: true, labels: ['loop', 'NumPy'], values: [0, 0], max: MAXN * PER_ITEM, labelW: 74, digits: 0, tone: 'amber', title: 'steps so far (rough count)', opacity: 0 });

    // ---- top right: the list
    const listFrame = s.frame({ x: 665, y: 165, w: 630, h: 290, label: 'Python list', tone: 'violet' });
    const xs = u.spread(N, 705, 62);
    const X = (i) => (i < N ? xs[i] : 705);
    const lblSlots = s.text({ x: 366, y: 78, text: 'list:\npointers', size: 13, tone: 'muted', anchor: 'start' });
    const lblObjs = s.text({ x: 366, y: 176, text: 'float\nobjects', size: 13, tone: 'muted', anchor: 'start' });
    const lblRes = s.text({ x: 366, y: 268, text: 'new\nobjects', size: 13, tone: 'muted', anchor: 'start', opacity: 0 });
    const slots = u.range(MAXN, (i) => s.box({ x: X(i), y: 78, w: 52, h: 36, label: `[${i}]`, mono: true, size: 13, radius: 6, tone: 'violet', opacity: on(i) }));
    const objs = u.range(MAXN, (i) => s.box({ x: X(i), y: OBJ_Y[i], w: 56, h: 40, label: f1(VALS[i]), mono: true, size: 15, tone: 'blue', opacity: on(i) }));
    const ptrs = u.range(MAXN, (i) => s.arrow({ from: slots[i], to: objs[i], fromSide: 'bottom', toSide: 'top', tone: 'violet', width: 1.5, gap: 3, opacity: on(i) }));
    const res = u.range(MAXN, (i) => s.box({ x: X(i), y: 268, w: 56, h: 40, label: f1(VALS[i] * 2), mono: true, size: 15, tone: 'green', opacity: 0 }));
    const listPart = [listFrame, lblSlots, lblObjs, lblRes, ...slots, ...objs, ...ptrs, ...res];

    // ---- bottom right: the ndarray
    const arrFrame = s.frame({ x: 665, y: 432, w: 630, h: 216, label: 'NumPy ndarray', tone: 'blue', opacity: 0 });
    const header = s.text({ x: 366, y: 398, text: `dtype   float64\nshape   (${N},)\nstrides (8,)`, size: 14, mono: true, tone: 'ink', anchor: 'start', opacity: 0 });
    const arr = s.matrix({ x: 730, y: 398, cell: 50, gap: 2, values: [data], range: [0, 9], showValues: true, digits: 1, tone: 'blue', title: `arr · one block of ${N} × 8 bytes`, opacity: 0 });
    const outM = s.matrix({ x: 730, y: 496, cell: 50, gap: 2, values: [doubled], range: [0, 9], showValues: true, digits: 1, tone: 'green', title: 'arr * 2 · a new block', opacity: 0 });
    const sumText = s.text({ x: 366, y: 496, text: `arr.sum()\n= ${total.toFixed(1)}`, size: 14, mono: true, tone: 'green', anchor: 'start', opacity: 0 });
    const arrPart = [arrFrame, header, arr, outM, sumText];

    s.step('A list holds pointers', `data looks like a row of ${N} numbers. In memory the list holds ${N} pointers, which are addresses. Each one leads to a separate float object, stored wherever there was room.`, () => {
      slots.forEach((b, i) => i < N && b.pulse());
    });

    s.step('An array is one block', `np.array(data) copies the raw values into one unbroken block of ${N} × 8 = ${arrBytes} bytes. A small header says how to read it: each value is a float64, there are ${N} of them, and the next one is 8 bytes further on (the stride).`, () => {
      code.set({ hl: [3] });
      s.show(arrFrame, header, arr);
      arr.pulse();
    });

    s.step('Count the bytes', `Each float object carries a reference count and a type tag beside its 8-byte value: ${BOXED} bytes. With its ${PTR}-byte pointer that is ${PTR + BOXED} bytes per number in the list, ${listBytes} in all. The array spends ${RAW} per number: ${arrBytes}.`, () => {
      code.set({ hl: [0, 3] });
      mem.show().pulse();
      objs.forEach((b, i) => i < N && b.glow());
    });

    s.step('Multiply with a loop', `For the first item Python follows the pointer, checks what type the object is, multiplies ${f1(data[0])} by 2, and builds a new float object for ${f1(doubled[0])}. Call that ${PER_ITEM} steps, each one carried out by the interpreter.`, () => {
      code.set({ hl: [1] });
      s.spotlight(code, ops, listPart);
      objs.forEach((b) => b.glow(false));
      slots[0].tone('amber').glow();
      objs[0].tone('amber').glow();
      ptrs[0].set({ tone: 'amber', width: 2.5 });
      lblRes.show();
      res[0].show().pulse();
      ops.set({ opacity: 1, values: [PER_ITEM, 0] });
    });

    s.step('Repeat for every item', `The interpreter repeats those steps for each of the ${N} items: about ${PER_ITEM} × ${N} = ${loopSteps} steps. It has to check the type every single time, because a list is allowed to hold anything.`, () => {
      slots[0].tone('violet').glow(false);
      objs[0].tone('blue').glow(false);
      ptrs[0].set({ tone: 'violet', width: 1.5 });
      res.forEach((b, i) => b.set({ opacity: on(i) }));
      ops.set({ values: [loopSteps, 0], hl: 0 });
    });

    s.step('Hand over the whole array', 'arr * 2 passes the whole job to compiled code inside NumPy. The type question is answered once, from the dtype (data type) in the header: every value in this block is a float64.', () => {
      code.set({ hl: [4] });
      s.spotlight(code, ops, arrPart);
      header.set({ tone: 'amber' }).pulse();
      ops.set({ values: [loopSteps, 1], hl: 1 });
    });

    s.step('One compiled loop', `A tight machine-code loop walks the block 8 bytes at a time and writes ${N} results into a new block: about ${N} + 1 = ${vecSteps} steps, and none of them goes through the interpreter.`, () => {
      header.set({ tone: 'ink' });
      outM.show().pulse();
      ops.set({ values: [loopSteps, vecSteps] });
    });

    s.step('Sum works the same way', `arr.sum() runs another compiled loop over the same block and returns one number: ${total.toFixed(1)}. Your code contains no loop at all. That style is what "vectorised" means.`, () => {
      code.set({ hl: [5] });
      sumText.show().pulse();
      arr.pulse();
    });

    s.step('One block, one type, one loop', 'These counts are a sketch, not a timing. The real gain depends on the operation and the array size: with a handful of values NumPy\'s fixed call cost can cancel it out, and it grows as the array does. Drag the slider.', () => {
      code.set({ hl: [1, 4] });
      s.spotlight();
      ops.set({ hl: -1 });
    });
  },
};
