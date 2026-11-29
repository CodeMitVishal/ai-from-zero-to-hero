// Lists: a row of references. Indexing, slicing (live start/stop), append with spare room, insert that shifts.
const WORDS = ['the', 'cat', 'sat', 'on', 'a', 'mat'];
const repr = (arr) => `[${arr.map((w) => `'${w}'`).join(', ')}]`;
// CPython's list growth rule (Objects/listobject.c): when the row is full, reserve this many slots.
const grow = (newsize) => (newsize + (newsize >> 3) + 6) & ~3;

export default {
  id: 'python-lists-slicing',
  title: 'Lists, indexing & slicing',
  tagline: 'An ordered row of references you can index, slice, grow and change in place.',

  mechanism: [
    {
      h: 'A row of references, side by side',
      p: [
        'A Python list is not a chain of linked items. It is one block of memory holding a row of slots, and each slot holds a reference to an object. The list also remembers its length.',
        'Because the slots are the same size and sit next to each other, finding item number i is simple arithmetic: start of the row plus i slots. That is why words[3] takes the same time on a list of ten items as on a list of ten million.',
      ],
    },
    {
      h: 'Index and slice rules',
      p: [
        'Indexes count from 0, so the last item of a list of length n is at n − 1. A negative index counts from the end: Python adds the length, so −1 becomes n − 1. An index outside the row raises IndexError.',
        'A slice s[start:stop:step] collects the items at start, start + step, start + 2·step and so on, stopping before stop. The stop is never included, which makes the length of s[a:b] simply b − a, and makes s[:k] + s[k:] equal to s. Missing parts default to the whole row. A slice that runs off the end is quietly cut short instead of raising an error.',
      ],
      formula: 's[start:stop:step]  →  items at start, start+step, …  while index < stop',
    },
    {
      h: 'A slice is a new list',
      p: [
        'Slicing builds a new list object and copies the selected references into it. The original is untouched, and changing the new list does not change the old one. s[:] is a common way to copy a whole list.',
        'The copy is shallow: both lists refer to the same item objects. With words or numbers that does not matter, because those cannot change. With a list of lists it does.',
      ],
    },
    {
      h: 'Growing: cheap at the end, costly at the front',
      p: [
        'append writes one reference into the next free slot. When the block is full, CPython asks for a bigger one with spare room, a little more than one eighth extra, and moves the row across. Starting from an empty list the reserved sizes go 0, 4, 8, 16, 24, 32, 40, 52, 64, 76. The moves get rarer as the list grows, so the average cost of an append stays constant. This is called amortised constant time.',
        'insert(i, x) and del s[i] are different. Every reference after position i has to move one slot along, so the cost grows with the number of items after i. Inserting at the front of a long list, in a loop, is a classic way to make a program slow.',
      ],
    },
  ],

  toolsNote: 'Square-bracket indexing and start:stop:step slicing are used by every data library in Python. What a slice gives back, a copy or a shared view, depends on the library.',
  tools: [
    { name: 'CPython list', kind: 'built-in type', note: 'A resizable array of object references with a stored length and a stored capacity. Indexing is pointer arithmetic; append over-allocates so that most appends do not move anything.' },
    { name: 'Python Tutor', kind: 'visualiser', note: 'Draws a list as a row of numbered slots with arrows to the items, and redraws it after each line so you can watch a slice create a second list.' },
    { name: 'collections.deque', kind: 'standard library', note: 'A double-ended queue built from linked blocks. Adding or removing at either end is constant time, where list.insert(0, x) has to shift every item.' },
    { name: 'NumPy', kind: 'library', note: 'Arrays use the same start:stop:step syntax, one slice per axis, such as a[1:4, ::2]. A basic slice is a view onto the same memory, not a copy, so writing to it changes the original array.' },
    { name: 'pandas', kind: 'library', note: 'df.iloc[1:4] selects rows by position with the same stop-excluded rule. df.loc slices by label and includes the stop label, a difference worth remembering.' },
    { name: 'PyTorch', kind: 'framework', note: 'Tensors are sliced the same way, for example batch = data[i:i+32] or tokens[-512:] to keep the last 512 tokens. Like NumPy, a basic slice shares storage with the tensor it came from.' },
  ],

  pipeline: {
    stages: ['Write code', 'Interpreter runs it', 'Lists in memory', 'Slice into batches / windows', 'Arrays (NumPy, tensors)', 'Model'],
    active: 2,
    note: 'Text becomes a list of tokens, a dataset becomes a list of examples, and both are cut into windows and batches with slices before they are packed into arrays for a model.',
  },

  pitfalls: [
    'Off-by-one errors. Indexes start at 0 and a slice stops before its stop index: words[1:4] gives items 1, 2 and 3, not 4.',
    'Expecting a slice to raise an error when it runs past the end. words[2:100] quietly returns what is there, and words[10:] is just an empty list. Only single indexes raise IndexError.',
    'Carrying the list habit over to NumPy and PyTorch. There a basic slice is a view, so changing it changes the original. Call .copy() or .clone() when you need independent data.',
    'Building a list by inserting at the front in a loop. Each insert shifts everything already there. Append and reverse once at the end, or use collections.deque.',
  ],

  takeaways: [
    'A list is a row of references in one block of memory, so reaching any index costs the same.',
    'Indexes start at 0, negative indexes count from the end, and a slice includes start but excludes stop.',
    'A slice always builds a new list; the original is unchanged.',
    'append is cheap because of spare capacity; insert and delete near the front shift every later item.',
  ],

  sources: [
    { title: 'Python Tutorial: An Informal Introduction to Python, "Lists"', url: 'https://docs.python.org/3/tutorial/introduction.html' },
    { title: 'Python Standard Library: Sequence types, common sequence operations', url: 'https://docs.python.org/3/library/stdtypes.html' },
    { title: 'Python FAQ: How are lists implemented in CPython?', url: 'https://docs.python.org/3/faq/design.html' },
    { title: 'CPython source: Objects/listobject.c (list_resize growth pattern)', url: 'https://github.com/python/cpython/blob/main/Objects/listobject.c' },
  ],

  build(s) {
    const { u } = s;
    const start = s.slider('start', { label: 'Slice start', min: 0, max: 6, step: 1, value: 1 });
    const stop = s.slider('stop', { label: 'Slice stop', min: 0, max: 6, step: 1, value: 4 });

    // ---- the real results
    const N = WORDS.length;
    const part = WORDS.slice(start, stop);                 // same rule as Python for 0..len
    const partIdx = u.range(part.length, (j) => start + j);
    const evenIdx = u.range(N, (i) => i).filter((i) => i % 2 === 0);
    const every2 = evenIdx.map((i) => WORDS[i]);
    const afterAppend = [...WORDS, 'now'];
    const afterInsert = [afterAppend[0], 'big', ...afterAppend.slice(1)];
    const moved = afterAppend.length - 1;                  // references shifted by insert(1, …)
    // A list literal gets exactly as many slots as items (sys.getsizeof confirms 6 for this one on CPython 3.12),
    // so appending a 7th item makes CPython move the row to a bigger block first.
    const litCap = N;
    const resized = afterAppend.length > litCap;
    const capAfter = resized ? grow(afterAppend.length) : litCap;
    const spareN = capAfter - afterAppend.length;
    const caps = [];                                       // capacity after n appends to an empty list
    for (let n = 0, cap = 0; n <= 20; n++) { if (n > cap) cap = grow(n); caps.push(cap); }
    const jumps = caps.map((c, n) => (n > 0 && c !== caps[n - 1] ? n : -1)).filter((n) => n > 0);
    const jumpSizes = jumps.map((n) => caps[n]);

    // ---- layout
    const SX = (i) => 115 + i * 110;       // centre of slot i
    const BX = (k) => 60 + k * 110;        // boundary before slot k
    const ROW = 335;

    const code = s.code({
      x: 190, y: 136, w: 340, size: 14, title: 'the program',
      lines: ["words = ['the', 'cat', 'sat',", "         'on', 'a', 'mat']", 'words[0]', 'words[-1]', `part = words[${start}:${stop}]`, 'words[::2]', "words.append('now')", "words.insert(1, 'big')"],
      hl: [0, 1],
    });
    const expr = s.text({ x: 675, y: 62, text: 'len(words)', size: 23, mono: true, weight: 600, tone: 'amber' });
    const res = s.text({ x: 675, y: 104, text: `→  ${N}`, size: 20, mono: true });
    const note = s.text({ x: 675, y: 160, text: 'six slots, six references,\none object per reference', size: 16, tone: 'muted' });
    const say = (e, r, n) => { expr.set({ opacity: 1, text: e }); res.set({ opacity: 1, text: r }); note.set({ opacity: 1, text: n }); };

    const cells = WORDS.map((w, i) => s.box({ x: SX(i), y: ROW, w: 100, h: 60, label: '•', mono: true, size: 20, tone: 'blue', radius: 10 }));
    const cNow = s.box({ x: SX(6), y: ROW, w: 100, h: 60, label: "'now'", mono: true, size: 20, tone: 'green', radius: 10, opacity: 0 });
    const cBig = s.box({ x: SX(1), y: ROW, w: 100, h: 60, label: "'big'", mono: true, size: 20, tone: 'green', radius: 10, opacity: 0 });
    const spare = s.box({ x: SX(7), y: ROW, w: 100, h: 60, label: `${spareN} spare`, size: 14, tone: 'muted', variant: 'ghost', radius: 10, opacity: 0 });
    const idx = u.range(8, (i) => s.text({ x: SX(i), y: 287, text: String(i), size: 17, mono: true, tone: 'muted', opacity: 0 }));
    const neg = u.range(8, (i) => s.text({ x: SX(i), y: 384, text: String(i - N), size: 17, mono: true, tone: 'rose', opacity: 0 }));
    const setLen = (len, showNeg) => {
      idx.forEach((t, i) => t.set({ opacity: i < len ? 1 : 0 }));
      neg.forEach((t, i) => t.set({ opacity: showNeg && i < len ? 1 : 0, text: String(i - len) }));
    };

    // step 1 only: the objects the slots refer to
    const objs = WORDS.map((w, i) => s.box({ x: SX(i), y: 470, w: 90, h: 46, label: `'${w}'`, mono: true, size: 18, tone: 'teal', radius: 23 }));
    const refs = WORDS.map((w, i) => s.arrow({ from: cells[i], to: objs[i], fromSide: 'bottom', toSide: 'top', tone: 'violet', width: 2.5 }));
    const objNote = s.text({ x: 835, y: 470, anchor: 'start', text: 'objects', size: 15, tone: 'muted' });

    // slice markers and the new list
    const mStart = s.arrow({ from: { x: BX(start), y: 428 }, to: { x: BX(start), y: 372 }, tone: 'amber', width: 3, opacity: 0, progress: 0 });
    const mStop = s.arrow({ from: { x: BX(stop), y: 428 }, to: { x: BX(stop), y: 372 }, tone: 'rose', width: 3, opacity: 0, progress: 0 });
    const lStart = s.text({ x: BX(start) + 8, y: 437, anchor: 'start', text: `start = ${start}`, size: 15, weight: 600, tone: 'amber', opacity: 0 });
    const lStop = s.text({ x: BX(stop) + 8, y: start === stop ? 455 : 437, anchor: 'start', text: `stop = ${stop}`, size: 15, weight: 600, tone: 'rose', opacity: 0 });
    const copies = u.range(N, (j) => s.box({ x: SX(j), y: 500, w: 100, h: 52, label: '', mono: true, size: 19, tone: 'teal', radius: 10, opacity: 0 }));
    const copyNote = s.text({ x: 950, y: 500, anchor: 'end', text: 'a new list object', size: 15, tone: 'teal', opacity: 0 });
    const showCopies = (indices) => copies.forEach((c, j) => {
      if (j < indices.length) c.set({ opacity: 1, x: SX(indices[j]), label: `'${WORDS[indices[j]]}'` });
      else c.set({ opacity: 0 });
    });
    const paint = (indices) => cells.forEach((c, i) => c.tone(indices.includes(i) ? 'amber' : 'blue').glow(indices.includes(i)));

    // capacity staircase for the "growing in jumps" step
    const stair = [];
    for (let n = 0; n < 20; n++) { stair.push([n, caps[n]]); stair.push([n + 1, caps[n]]); }
    stair.push([20, caps[20]]);
    const plot = s.plot({
      x: 680, y: 136, w: 580, h: 232, xRange: [0, 20], yRange: [0, 24], xLabel: 'items in the list', yLabel: 'slots', title: 'slots reserved while appending to an empty list',
      series: [{ points: stair, tone: 'violet', width: 3 }, { points: [[0, 0], [20, 20]], tone: 'blue', width: 2, dashed: true }],
      points: jumps.map((n) => ({ x: n, y: caps[n], tone: 'rose', r: 6 })),
      opacity: 0,
    });

    const work = s.bars({
      x: 500, y: 482, w: 720, h: 116, horizontal: true, labelW: 190, digits: 0, max: moved + 1, tone: 'green', hlTone: 'rose',
      labels: ["words.append('now')", "words.insert(1, 'big')"], values: [0, 0], title: 'slots written to do it', opacity: 0,
    });

    s.step('A row of references', 'A list is an ordered row of slots. Each slot holds a reference to an object, here six words. The slots sit side by side in memory, so Python can jump straight to any one of them.', () => {});

    s.step('Counting starts at 0', `From here on, each item is drawn inside its slot. The index says how many slots to skip from the start, so the first item is words[0] and the last of ${N} is words[${N - 1}].`, () => {
      s.hide(objs, refs, objNote);
      cells.forEach((c, i) => c.set({ label: `'${WORDS[i]}'` }));
      setLen(N, false);
      code.set({ hl: [2] });
      paint([0]);
      say('words[0]', `→  '${WORDS[0]}'`, 'index 0: skip no slots');
    });

    s.step('Counting from the end', `A negative index counts back from the end: words[-1] is the last item, words[-2] the one before it. Python adds the length for you: -1 + ${N} = ${N - 1}. An index outside the row raises IndexError.`, () => {
      setLen(N, true);
      code.set({ hl: [3] });
      paint([N - 1]);
      say('words[-1]', `→  '${WORDS[N - 1]}'`, `the same slot as words[${N - 1}]`);
    });

    s.step('A slice has a start and a stop', part.length
      ? `words[${start}:${stop}] takes a run of items. It begins at index ${start} and ends just before index ${stop}. The stop is not included, so the run has ${stop} - ${start} = ${part.length} item${part.length > 1 ? 's' : ''}.`
      : `words[${start}:${stop}] begins at index ${start} and must end before index ${stop}. The start is not before the stop, so no item qualifies. The result is an empty list, not an error.`, () => {
      code.set({ hl: [4] });
      paint(partIdx);
      mStart.set({ opacity: 1, progress: 1 }); mStop.set({ opacity: 1, progress: 1 });
      lStart.show(); lStop.show();
      say(`words[${start}:${stop}]`, part.length > 1 ? `items ${partIdx[0]} to ${partIdx[partIdx.length - 1]}` : part.length ? `item ${partIdx[0]} only` : 'no items', 'start included, stop excluded');
    });

    s.step('A slice is a new list', `Slicing never changes the original. Python builds a new list object and copies the chosen references into it: part is ${repr(part)}. Changing part later leaves words as it was.`, () => {
      showCopies(partIdx);
      copyNote.show();
      say(`part = words[${start}:${stop}]`, `→  ${repr(part)}`, `len(part) = ${part.length}     len(words) is still ${N}`);
    });

    s.step('Every second item', `A third number is the step. words[::2] leaves start and stop empty, which means the whole row, and takes every second item: ${repr(every2)}. A step of -1, words[::-1], gives a reversed copy.`, () => {
      code.set({ hl: [5] });
      s.hide(mStart, mStop, lStart, lStop);
      paint(evenIdx);
      showCopies(evenIdx);
      say('words[::2]', `→  ${repr(every2)}`, 'start : stop : step');
    });

    s.step('append adds at the end', resized
      ? `append writes one more reference at the end. This time the row of ${litCap} slots is full, so Python first moves it to a block of ${capAfter}, a one-off cost. The ${spareN} spare slots mean the next ${spareN} appends are each a single write.`
      : `append writes one more reference into a spare slot at the end. No other item changes place: one small write.`, () => {
      code.set({ hl: [6] });
      paint([]);
      showCopies([]);
      copyNote.hide();
      cNow.show().pulse();
      spare.show();
      work.set({ opacity: 1, values: [1, 0] });
      setLen(afterAppend.length, true);
      say("words.append('now')", `len(words)  →  ${afterAppend.length}`, resized ? `row moved to ${capAfter} slots, then one write` : 'one write, no shifting');
    });

    s.step('Growing in jumps', `When the spare slots run out, Python moves the row to a bigger block with room to spare. From an empty list the reserved size goes ${jumpSizes.join(', ')}. Averaged over many appends the cost per append is constant: amortised constant time.`, () => {
      s.hide(expr, res, note);
      plot.show();
    });

    s.step('insert shifts the rest', `insert(1, 'big') needs slot 1. The ${moved} references from there to the end each move one slot to the right first, then 'big' is written: ${moved + 1} writes where append wrote 1. On a long list that adds up.`, () => {
      code.set({ hl: [7] });
      plot.hide();
      spare.hide();
      cells.slice(1).forEach((c) => c.moveBy(110, 0));
      cNow.moveBy(110, 0);
      cBig.show().pulse();
      work.set({ values: [1, moved + 1], hl: 1 });
      setLen(afterInsert.length, true);
      say("words.insert(1, 'big')", `len(words)  →  ${afterInsert.length}`, `${moved} references shifted right`);
    });

    s.step('What to remember', 'Indexing jumps straight to a slot. A slice copies a run into a new list, start included, stop excluded. append is cheap; insert near the front shifts everything after it.', () => {
      code.set({ hl: [] });
      cells.forEach((c) => c.tone('blue'));
      cNow.tone('blue'); cBig.tone('blue');
      say('words', `${afterInsert.length} items, indexes 0 to ${afterInsert.length - 1}`, `or ${-afterInsert.length} to -1 counting from the end`);
    });
  },
};
