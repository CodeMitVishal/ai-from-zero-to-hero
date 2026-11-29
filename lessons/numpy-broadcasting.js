// Broadcasting: line the shapes up from the right, check each axis, stretch the size-1 axes.
// Three pairs of shapes, chosen with a control; every number on screen is computed below.
const CASES = {
  bias: {
    label: '(3, 3) + (3,)  a bias row',
    A: { name: 'A', shape: [3, 3], vals: [[1, 2, 3], [4, 5, 6], [7, 8, 9]] },
    B: { name: 'b', shape: [3], vals: [[10, 20, 30]] },
  },
  grid: {
    label: '(3, 1) + (1, 3)  column + row',
    A: { name: 'a', shape: [3, 1], vals: [[0], [10], [20]] },
    B: { name: 'b', shape: [1, 3], vals: [[1, 2, 3]] },
  },
  clash: {
    label: '(3,) + (4,)  fails',
    A: { name: 'a', shape: [3], vals: [[1, 2, 3]] },
    B: { name: 'b', shape: [4], vals: [[10, 20, 30, 40]] },
  },
};
const shapeStr = (sh) => (sh.length === 1 ? `(${sh[0]},)` : `(${sh.join(', ')})`);

// The broadcasting rule itself, for shapes of at most two axes.
function analyse(shA, shB) {
  const pad = (sh) => (sh.length === 2 ? sh : [null, sh[0]]);   // right-align: a missing axis is on the left
  const dA = pad(shA), dB = pad(shB);
  const axes = [0, 1].map((k) => {
    const both = dA[k] == null && dB[k] == null;
    const a = dA[k] ?? 1, b = dB[k] ?? 1;                      // a missing axis counts as size 1
    const ok = a === b || a === 1 || b === 1;
    const verdict = both ? '' : a === b ? `${a} = ${b}` : ok ? `1 → ${Math.max(a, b)}` : `${a} ≠ ${b}`;
    return { a: dA[k], b: dB[k], both, ok, out: ok ? Math.max(a, b) : null, verdict };
  });
  const ok = axes.every((x) => x.ok);
  const out = ok ? axes.filter((x) => !x.both).map((x) => x.out) : null;
  return { axes, ok, out };
}
// Element-by-element add with virtual stretching: a size-1 axis always reads index 0.
function add(A, B, rows, cols) {
  const at = (M, i, j) => M[M.length === 1 ? 0 : i][M[0].length === 1 ? 0 : j];
  return Array.from({ length: rows }, (_, i) => Array.from({ length: cols }, (_, j) => at(A, i, j) + at(B, i, j)));
}

const GAP = 4;
// Where an array is drawn (top-left aligned inside a 3-row slot), and the faded copies that fill it out.
// PITCH is the cell size plus the gap; TOP is the y of the first row of every array.
function place(vals, cx, R, C, PITCH, TOP) {
  const rows = vals.length, cols = vals[0].length;
  const x = cols < 3 ? cx - (3 - cols) * (PITCH / 2) : cx;
  const y = TOP + (rows - 1) * (PITCH / 2);
  let ghost = { x, y, values: [[0]], on: false };
  if (rows === 1 && R > 1) ghost = { x, y: TOP + (PITCH * R) / 2, values: Array.from({ length: R - 1 }, () => vals[0].slice()), on: true };
  else if (cols === 1 && C > 1) ghost = { x: x + (PITCH * C) / 2, y, values: vals.map((r) => Array.from({ length: C - 1 }, () => r[0])), on: true };
  return { x, y, values: vals, ghost };
}

export default {
  id: 'numpy-broadcasting',
  title: 'Shapes & broadcasting',
  tagline: 'How arrays of different shapes are stretched to fit each other, and how to read the shape errors that follow.',

  mechanism: [
    {
      h: 'The problem broadcasting solves',
      p: [
        'Arithmetic on arrays works element by element: the first with the first, the second with the second. That only makes sense when both arrays have the same shape, where the shape is the tuple of sizes along each axis, such as (3, 3) for three rows and three columns.',
        'Very often they do not match. You want to add one row of three numbers to every row of a table, or multiply a whole array by a single number. Broadcasting is the rule that decides when a smaller array may behave as if it had the larger shape, and what the result shape will be.',
      ],
    },
    {
      h: 'The rule: align right, compare each axis',
      p: [
        'Write the two shapes one above the other, lined up on the right. Work from the rightmost axis to the left. On each axis the two sizes are compatible if they are equal, or if one of them is 1. If one shape runs out of axes first, the missing ones count as size 1.',
        'If every axis is compatible, the result takes the larger size on each axis. If any single axis clashes, for example 3 against 4, NumPy stops and raises ValueError: operands could not be broadcast together, followed by the two shapes.',
      ],
      formula: '(3, 3) + (3,)   →   (3, 3) + (1, 3)   →   (3, 3)',
    },
    {
      h: 'Stretching is virtual',
      p: [
        'An axis of size 1 is "stretched" to match the other array: its one value along that axis is used again and again. This is only a way of picturing it. NumPy does not build the stretched array in memory. Its compiled loop simply re-reads the same element, which is done by stepping zero bytes along that axis.',
        'So adding a row of 3 numbers to a table of a million rows costs no extra memory for the row. You can see the stretched view yourself with np.broadcast_to, which returns a read-only view rather than a copy.',
      ],
    },
    {
      h: 'Why AI code leans on it',
      p: [
        'A layer of a neural network computes X @ W + b. X @ W has one row per example in the batch and one column per neuron, shape (batch, features). The bias b has one number per neuron, shape (features,). Broadcasting adds the same bias to every row. The same rule subtracts a per-column mean to normalise data, applies a mask to every item in a batch, and builds a table of all pairs from a column and a row.',
        'The danger is that broadcasting also succeeds when you did not intend it. Subtracting targets of shape (N,) from predictions of shape (N, 1) is legal: it quietly produces an (N, N) table, and the loss computed from it is wrong without any error.',
      ],
    },
  ],

  toolsNote: 'The rule started in NumPy and every array library copied it, so learning it once covers all of them.',
  tools: [
    { name: 'NumPy', kind: 'array library', note: 'Applies the rule inside every element-wise operation. The compiled loop reads a size-1 axis with a step of zero bytes, so nothing is copied.' },
    { name: 'PyTorch', kind: 'framework', note: 'Tensors follow the same right-aligned rule, on CPU and GPU, and gradients flow back correctly through the stretched axis by being summed along it.' },
    { name: 'np.broadcast_shapes / np.broadcast_to', kind: 'NumPy functions', note: 'The first applies the rule to shapes alone and returns the result shape or raises the error, useful for checking. The second returns the stretched, read-only view of one array.' },
    { name: 'np.newaxis, reshape, keepdims=True', kind: 'NumPy features', note: 'Ways to put a size-1 axis where you need one: a[:, None] turns shape (3,) into (3, 1), and X.mean(axis=0, keepdims=True) keeps the averaged axis as size 1 so the result still lines up.' },
    { name: 'einops', kind: 'library', note: 'Lets you name the axes in a short pattern such as "batch features -> batch 1 features", and performs the reshape or repeat explicitly, so the intended shape is written in the code.' },
    { name: 'pandas', kind: 'dataframe library', note: 'Different rule: Series and DataFrames are matched by their index and column labels first, not by position. Values with no matching label become missing.' },
  ],

  pipeline: {
    stages: ['Batch of inputs', 'Multiply by weights', 'Add bias (broadcast)', 'Activation', 'Loss over the batch'],
    active: 2,
    note: 'Models process a batch of examples at once, so nearly every array has a batch axis that per-feature quantities such as a bias, a mean or a mask do not have. Broadcasting is what joins the two without a loop.',
  },

  pitfalls: [
    'Silent wrong shapes. (N, 1) minus (N,) broadcasts to (N, N) without an error. Print or assert the shape of anything that feeds a loss.',
    'Reading shapes from the left. The comparison starts at the right. (3, 4) + (3,) fails, while (3, 4) + (4,) works.',
    'Losing an axis by accident. X.mean(axis=1) drops that axis, so the result no longer lines up with X. Pass keepdims=True to keep it as size 1.',
    'Assuming a stretched array can be written to. The view from np.broadcast_to is read-only, because many positions share one memory location.',
  ],

  takeaways: [
    'Line the shapes up on the right. On each axis the sizes must be equal, or one of them must be 1. A missing axis counts as 1.',
    'The result takes the larger size on each axis, and a size-1 axis is re-read rather than copied.',
    'One clashing axis raises ValueError, and the message prints both shapes.',
    'Adding a bias vector to a batch of activations is broadcasting. So is an accidental (N, N) loss: always check shapes.',
  ],

  sources: [
    { title: 'NumPy user guide: Broadcasting', url: 'https://numpy.org/doc/stable/user/basics.broadcasting.html' },
    { title: 'NumPy reference: numpy.broadcast_to', url: 'https://numpy.org/doc/stable/reference/generated/numpy.broadcast_to.html' },
    { title: 'PyTorch documentation: Broadcasting semantics', url: 'https://docs.pytorch.org/docs/stable/notes/broadcasting.html' },
  ],

  build(s) {
    const key = s.select('pair', { label: 'Pair of shapes', options: Object.entries(CASES).map(([value, c]) => ({ value, label: c.label })), value: 'bias' });
    const { A, B } = CASES[key];
    const res = analyse(A.shape, B.shape);
    const ok = res.ok;
    const last = res.axes[1], prev = res.axes[0];
    const rowsOut = ok ? (res.out.length === 2 ? res.out[0] : 1) : 1;
    const colsOut = ok ? res.out[res.out.length - 1] : 3;
    const sum = ok ? add(A.vals, B.vals, rowsOut, colsOut) : [[0]];
    const sumName = `${A.name} + ${B.name}`;

    // the repair shown for the failing pair: give a a new axis, so (3, 1) + (4,) → (3, 4)
    const fixA = { shape: [A.vals[0].length, 1], vals: A.vals[0].map((v) => [v]) };
    const fix = analyse(fixA.shape, B.shape);
    const fixSum = add(fixA.vals, B.vals, fixA.vals.length, B.vals[0].length);

    // the failing pair has a 4-wide array, so it gets slightly smaller cells
    const CELL = key === 'clash' ? 44 : 52, PITCH = CELL + GAP, TOP = key === 'clash' ? 250 : 244;
    const [AX, BX, CX, PLUSX, EQX] = key === 'clash' ? [430, 642, 866, 522, 754] : [432, 648, 866, 540, 757];
    const pA = place(A.vals, AX, rowsOut, colsOut, PITCH, TOP), pB = place(B.vals, BX, rowsOut, colsOut, PITCH, TOP);
    const tall = A.vals.length > 1 || B.vals.length > 1;
    const opY = tall ? TOP + PITCH : TOP;
    const RANGE = [0, 45];

    // ---- left: the code and the shape table
    const codeLines = [
      `${A.name}.shape    # ${shapeStr(A.shape)}`,
      `${B.name}.shape    # ${shapeStr(B.shape)}`,
      `C = ${A.name} + ${B.name}`,
      ok ? `C.shape    # ${shapeStr(res.out)}` : '# ValueError',
    ];
    const code = s.code({ x: 165, y: 105, w: 290, lines: codeLines, hl: [0, 1] });
    const COLX = [170, 256], ROWY = { a: 284, b: 342, v: 394, r: 446 };
    const dir = s.arrow({ from: { x: 300, y: 232 }, to: { x: 124, y: 232 }, label: 'compare from the right', tone: 'muted', opacity: 0, progress: 0 });
    const nameA = s.text({ x: 34, y: ROWY.a, text: A.name, size: 19, mono: true, anchor: 'start', tone: 'blue', opacity: 0 });
    const nameB = s.text({ x: 34, y: ROWY.b, text: B.name, size: 19, mono: true, anchor: 'start', tone: 'teal', opacity: 0 });
    const nameR = s.text({ x: 34, y: ROWY.r, text: 'result', size: 15, anchor: 'start', tone: 'green', opacity: 0 });
    const dim = (k, y, v, tone) => s.box({ x: COLX[k], y, w: 66, h: 48, label: v == null ? '1' : String(v), mono: true, size: 20, radius: 8, tone: v == null ? 'muted' : tone, variant: v == null ? 'ghost' : 'soft', opacity: 0 });
    const dimA = [0, 1].map((k) => dim(k, ROWY.a, res.axes[k].a, 'blue'));
    const dimB = [0, 1].map((k) => dim(k, ROWY.b, res.axes[k].b, 'teal'));
    const dimR = [0, 1].map((k) => s.box({ x: COLX[k], y: ROWY.r, w: 66, h: 48, label: res.axes[k].ok ? String(res.axes[k].out) : '✗', mono: true, size: 20, radius: 8, tone: res.axes[k].ok ? 'green' : 'rose', opacity: 0 }));
    const verdict = [0, 1].map((k) => s.text({ x: COLX[k], y: ROWY.v, text: res.axes[k].verdict, size: 15, mono: true, tone: res.axes[k].ok ? 'green' : 'rose', opacity: 0 }));
    const lead = s.text({ x: 660, y: 92, text: 'adding element by element needs shapes that fit', size: 18, tone: 'muted' });
    const rule = s.box({ x: 660, y: 92, w: 610, h: 74, label: 'Two sizes are compatible if they are equal, or one of them is 1', sub: 'compare axis by axis from the right · a missing axis counts as size 1', tone: 'violet', opacity: 0 });
    const has = (k) => !res.axes[k].both;              // does this axis column exist for this pair?

    // ---- right: the arrays
    const mA = s.matrix({ x: pA.x, y: pA.y, cell: CELL, gap: GAP, values: pA.values, range: RANGE, showValues: true, digits: 0, tone: 'blue', title: `${A.name} · shape ${shapeStr(A.shape)}` });
    const gA = s.matrix({ x: pA.ghost.x, y: pA.ghost.y, cell: CELL, gap: GAP, values: pA.ghost.values, range: RANGE, showValues: true, digits: 0, tone: 'blue', opacity: 0 });
    const mB = s.matrix({ x: pB.x, y: pB.y, cell: CELL, gap: GAP, values: pB.values, range: RANGE, showValues: true, digits: 0, tone: 'teal', title: `${B.name} · shape ${shapeStr(B.shape)}` });
    const gB = s.matrix({ x: pB.ghost.x, y: pB.ghost.y, cell: CELL, gap: GAP, values: pB.ghost.values, range: RANGE, showValues: true, digits: 0, tone: 'teal', opacity: 0 });
    const plus = s.text({ x: PLUSX, y: opY, text: '+', size: 30, weight: 600, tone: 'muted' });
    const eq = s.text({ x: EQX, y: opY, text: '=', size: 30, weight: 600, tone: 'muted', opacity: 0 });
    const mC = s.matrix({ x: CX, y: TOP + (sum.length - 1) * (PITCH / 2), cell: CELL, gap: GAP, values: sum, range: RANGE, showValues: true, digits: 0, tone: 'green', title: ok ? `${sumName} · shape ${shapeStr(res.out)}` : '', opacity: 0 });
    const errText = s.text({ x: 640, y: 446, text: `ValueError: operands could not be\nbroadcast together with shapes ${shapeStr(A.shape)} ${shapeStr(B.shape)}`, size: 15, mono: true, tone: 'rose', opacity: 0 });
    const note = s.text({ x: 660, y: 508, text: '', size: 17, tone: 'ink', opacity: 0 });

    s.step('Two arrays, two shapes', `${A.name} has shape ${shapeStr(A.shape)} and ${B.name} has shape ${shapeStr(B.shape)}. Adding works element by element, so on the face of it these two do not fit. Broadcasting is the rule that decides whether they can.`, () => {
      mA.pulse(); mB.pulse();
    });

    s.step('Line the shapes up', 'Write the shapes one above the other, aligned on the right. NumPy compares them one axis at a time, starting with the last axis and moving left.', () => {
      code.set({ hl: [2] });
      dir.set({ opacity: 1, progress: 1 });
      s.show(nameA, nameB);
      [0, 1].forEach((k) => { if (res.axes[k].a != null) dimA[k].show(); if (res.axes[k].b != null) dimB[k].show(); });
    });

    s.step('Compare the last axis', `${last.a} against ${last.b}. ${last.a === last.b ? 'They are equal, so this axis is compatible and keeps that size.' : last.ok ? `One of them is 1, so this axis is compatible: the 1 will be stretched to ${last.out}.` : 'They differ and neither is 1, so this axis is not compatible.'}`, () => {
      lead.hide();
      rule.show().pulse();
      dimA[1].glow(); dimB[1].glow();
      verdict[1].show();
    });

    if (ok) {
      s.step('Compare the next axis', prev.a == null || prev.b == null
        ? `${prev.a == null ? A.name : B.name} has no axis here. A missing axis counts as size 1, so this is ${prev.a ?? 1} against ${prev.b ?? 1}: compatible, and the 1 will be stretched to ${prev.out}.`
        : `${prev.a} against ${prev.b}. ${prev.a === prev.b ? 'They are equal: compatible.' : `One of them is 1, so this axis is compatible: the 1 will be stretched to ${prev.out}.`}`, () => {
        dimA[1].glow(false); dimB[1].glow(false);
        dimA[0].show().glow(); dimB[0].show().glow();
        verdict[0].show();
      });

      s.step('The result shape', `Every axis passed. On each axis the result takes the larger of the two sizes, which gives ${shapeStr(res.out)}.`, () => {
        code.set({ hl: [3] });
        dimA[0].glow(false); dimB[0].glow(false);
        nameR.show();
        dimR.forEach((d) => d.show().pulse());
      });

      s.step('Stretch, without copying', `${[pA.ghost.on ? `${A.name} behaves as if its single ${A.vals.length === 1 ? 'row' : 'column'} were repeated ${A.vals.length === 1 ? rowsOut : colsOut} times` : '', pB.ghost.on ? `${B.name} behaves as if its single ${B.vals.length === 1 ? 'row' : 'column'} were repeated ${B.vals.length === 1 ? rowsOut : colsOut} times` : ''].filter(Boolean).join(', and ')}. The faded cells are not stored anywhere: NumPy re-reads the same numbers.`, () => {
        if (pA.ghost.on) gA.set({ opacity: 0.4 });
        if (pB.ghost.on) gB.set({ opacity: 0.4 });
      });

      const ri = rowsOut - 1 > 0 ? 1 : 0, ci = colsOut - 1;
      const av = A.vals[A.vals.length === 1 ? 0 : ri][A.vals[0].length === 1 ? 0 : ci];
      const bv = B.vals[B.vals.length === 1 ? 0 : ri][B.vals[0].length === 1 ? 0 : ci];
      s.step('Add element by element', `Now both sides act as ${shapeStr(res.out)} and the sum is ordinary: each cell with the cell in the same position. For example row ${ri}, column ${ci}, counting from 0: ${av} + ${bv} = ${sum[ri][ci]}.`, () => {
        code.set({ hl: [2, 3] });
        eq.show();
        mC.set({ opacity: 1, hl: [[ri, ci]] }).pulse();
        mA.set({ hl: A.vals.length === 1 || A.vals[0].length === 1 ? [] : [[ri, ci]] });
      });
    } else {
      s.step('No rule fits', `${last.a} and ${last.b} are not equal and neither is 1, so there is nothing NumPy is allowed to stretch. One clashing axis is enough: there is no result shape.`, () => {
        nameR.show();
        dimR[1].show().pulse();
        mA.set({ tone: 'rose' }); mB.set({ tone: 'rose' });
      });

      s.step('NumPy raises an error', 'The addition never starts. NumPy raises a ValueError, an exception, and the program stops at this line unless something catches it.', () => {
        code.set({ hl: [3] });
        errText.show().pulse();
      });

      s.step('Read the message', `The message ends with the two shapes, in order: ${shapeStr(A.shape)} and ${shapeStr(B.shape)}. Line them up on the right and the clash is plain. A loud shape error is the helpful kind, because nothing wrong gets computed.`, () => {
        dimA[1].tone('rose'); dimB[1].tone('rose');
        errText.set({ size: 17 });
      });

      const fa = place(fixA.vals, AX, fixSum.length, fixSum[0].length, PITCH, TOP);
      s.step('One way to fix it', `If you wanted every pairing, give ${A.name} a new axis: ${A.name}[:, None] has shape ${shapeStr(fixA.shape)}. Now it is 1 against ${B.shape[0]} on the last axis and ${fixA.shape[0]} against a missing axis: both pass, and the result is ${shapeStr(fix.out)}.`, () => {
        code.set({ lines: [`${A.name}.shape    # ${shapeStr(A.shape)}`, `${B.name}.shape    # ${shapeStr(B.shape)}`, `C = ${A.name}[:, None] + ${B.name}`, `C.shape    # ${shapeStr(fix.out)}`], hl: [2, 3] });
        errText.hide();
        mA.set({ tone: 'blue', x: fa.x, y: fa.y, values: fa.values, title: `${A.name}[:, None] ${shapeStr(fixA.shape)}` });
        mB.set({ tone: 'teal' });
        plus.set({ y: TOP + PITCH }); eq.set({ opacity: 1, y: TOP + PITCH });
        mC.set({ opacity: 1, y: TOP + (fixSum.length - 1) * (PITCH / 2), values: fixSum, title: `result · shape ${shapeStr(fix.out)}` });
        dimA[0].set({ opacity: 1, label: String(fix.axes[0].a), tone: 'blue', variant: 'soft' });
        dimA[1].set({ label: String(fix.axes[1].a), tone: 'blue' }).glow(false);
        dimB[0].set({ opacity: 1, label: '1', tone: 'muted', variant: 'ghost' });
        dimB[1].set({ tone: 'teal' }).glow(false);
        [0, 1].forEach((k) => {
          verdict[k].set({ opacity: 1, text: fix.axes[k].verdict, tone: 'green' });
          dimR[k].set({ opacity: 1, label: String(fix.axes[k].out), tone: 'green' });
        });
      });
    }

    s.step('A bias for every row', key === 'bias'
      ? 'This is exactly how a neural network layer adds its bias. X @ W gives one row per example in the batch; b holds one number per neuron. Broadcasting adds the same b to every row, with no loop.'
      : 'The most common use in AI is the first pair: a layer computes X @ W + b, where X @ W has one row per example in the batch and b has one number per neuron. Broadcasting adds b to every row.', () => {
      dimA.forEach((d) => d.glow(false)); dimB.forEach((d) => d.glow(false));
      mA.set({ hl: [] }); mC.set({ hl: [] });
      note.set({ opacity: 1, text: 'in a layer:   out = X @ W + b      (batch, features) + (features,)' });
      if (key === 'bias') { mA.set({ title: 'X @ W · (3, 3)' }); mB.set({ title: 'bias b · (3,)' }); }
    });

    s.step('Align right, then check', `Line the shapes up on the right. Each axis must be equal, or one side must be 1; a missing axis counts as 1. ${ok ? 'Beware the quiet case: (N, 1) with (N,) passes this rule too, and silently makes an (N, N) table.' : 'Otherwise NumPy refuses, and tells you both shapes.'}`, () => {
      code.set({ hl: [] });
      rule.glow();
      note.set({ text: 'align right  ·  equal, or one is 1  ·  result takes the larger size' });
      [0, 1].forEach((k) => { if (has(k) || !ok) { dimR[k].glow(); } });
    });
  },
};
