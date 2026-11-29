// Iterators and generators: the iter/next protocol on a small list, a generator pausing at yield,
// memory of a list versus a generator for N items (live), then streaming tokens and batches.
const WORDS = ['the', 'cat', 'sat'];
const TOKENS = ['The', ' cat', ' sat', ' on'];
const BATCH = 32;
// Sizes reported by sys.getsizeof on 64-bit CPython 3.12.
const LIST_HEADER = 56;      // an empty list
const PER_REF = 8;           // one reference in the list's row
const GEN_BYTES = 200;       // a generator object made from a small function
const commas = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

export default {
  id: 'python-iterators-generators',
  title: 'Iterators & generators',
  tagline: 'Producing one item at a time instead of building everything first: how data and tokens are streamed.',

  mechanism: [
    {
      h: 'The iterator protocol',
      p: [
        'Anything you can loop over is called an iterable: a list, a string, a dict, a file. To walk through one, Python asks it for an iterator by calling iter(). An iterator is a small object that remembers where it is in the walk.',
        'Each call to next() on the iterator hands over one item and moves the position on. When nothing is left, next() raises a special signal called StopIteration. A for loop is exactly this: call iter() once, call next() until StopIteration arrives, and hide the signal from you.',
      ],
      formula: 'for x in data:   ≡   it = iter(data);  repeat  x = next(it)  until StopIteration',
    },
    {
      h: 'A generator is a function that pauses',
      p: [
        'A function whose body contains the word yield is a generator function. Calling it runs none of the body. It returns a generator object, which is an iterator.',
        'The first next() runs the body until it reaches a yield, hands out that value and freezes the function right there, with all its local names kept. The following next() carries on from the line after the yield. When the body finishes, the generator raises StopIteration. A generator expression, written like a list comprehension with round brackets, makes the same kind of object in one line.',
      ],
    },
    {
      h: 'Everything at once, or one at a time',
      p: [
        'A list has to exist completely before you can use its first item. On 64-bit CPython the list itself takes 56 bytes plus 8 bytes per item for the row of references, and each item object needs memory of its own on top.',
        'A generator stores only its paused state, about 200 bytes in CPython 3.12 for a small function, however many items it will produce. The price is that it is one-way and single-use: no len(), no indexing, and once it is exhausted it stays empty. range is lazy in a similar way, though it is a sequence you can index and reuse, not an iterator.',
      ],
      formula: 'list of N items  ≥  56 + 8·N bytes          generator  ≈  200 bytes',
    },
    {
      h: 'Why AI code is full of them',
      p: [
        'A language model produces its answer one token at a time. A streaming call hands you an iterator, and your for loop shows each piece of text the moment it arrives instead of waiting for the whole answer.',
        'Training data rarely fits in memory. A data loader is an iterable that reads and yields one batch at a time, so memory holds a few dozen examples, not the whole dataset. Generators can also be chained, each pulling items from the one before it, which builds a pipeline that processes one item at a time from end to end.',
      ],
    },
  ],

  toolsNote: 'Wherever data is too big, too slow or not finished yet, a library hands you an iterator instead of a list.',
  tools: [
    { name: 'CPython', kind: 'interpreter', note: 'A generator object keeps its function frame alive between calls: the local names and the position in the code. next() resumes that frame and yield suspends it again.' },
    { name: 'itertools', kind: 'standard library', note: 'Building blocks that take iterators and return iterators without building lists: islice takes the first few items, chain joins several streams, batched (Python 3.12 and later) groups items into fixed-size batches.' },
    { name: 'PyTorch DataLoader', kind: 'framework', note: 'An iterable over a dataset. Each pass of "for batch in loader" loads, collates and yields one batch. An IterableDataset lets the data itself be a stream.' },
    { name: 'Hugging Face Datasets', kind: 'library', note: 'load_dataset(..., streaming=True) returns an iterable dataset that fetches examples as you loop, so you can work with a dataset larger than your disk.' },
    { name: 'pandas', kind: 'library', note: 'read_csv(path, chunksize=10000) returns an iterator of DataFrames, one chunk of rows at a time, instead of loading the whole file.' },
    { name: 'LLM client libraries', kind: 'API client', note: 'With streaming switched on, a chat call returns an iterator of small events, each carrying the next piece of generated text, which you print inside a for loop.' },
  ],

  pipeline: {
    stages: ['Write code', 'Interpreter runs it', 'Iterator yields one item', 'Batch / token in memory', 'Libraries (DataLoader, API client)', 'Model'],
    active: 2,
    note: 'Iterators are the plumbing between a large or unfinished source and the code that consumes it: rows from disk into batches for training, and tokens out of a model onto the screen.',
  },

  pitfalls: [
    'Looping over a generator twice. The second loop gets nothing, because the generator is already exhausted. Call the generator function again, or store the items in a list if you really need them twice.',
    'Asking a generator for len() or an index such as gen[0]. It has neither. It only knows how to produce the next item.',
    'Wrapping a huge generator in list(). That builds everything in memory at once, which is exactly what the generator was avoiding.',
    'Expecting the body of a generator function to run when you call it. Nothing runs until the first next(), so a mistake inside it shows up later than you expect.',
  ],

  takeaways: [
    'An iterator hands out one item per next() and raises StopIteration at the end; a for loop does this for you.',
    'A generator is a function that pauses at yield and resumes on the next request, keeping its local names in between.',
    'A list costs memory for every item up front; a generator costs a small fixed amount, but can be walked only once.',
    'Streaming tokens and loading batches are both iterators: the consumer pulls one piece at a time.',
  ],

  sources: [
    { title: 'Python Tutorial: Classes, sections "Iterators" and "Generators"', url: 'https://docs.python.org/3/tutorial/classes.html' },
    { title: 'Python HOWTO: Functional Programming (iterators, generators, generator expressions)', url: 'https://docs.python.org/3/howto/functional.html' },
    { title: 'Python Glossary: iterable, iterator, generator iterator', url: 'https://docs.python.org/3/glossary.html' },
    { title: 'Python Standard Library: Iterator types', url: 'https://docs.python.org/3/library/stdtypes.html' },
    { title: 'Python Standard Library: sys.getsizeof', url: 'https://docs.python.org/3/library/sys.html' },
  ],

  build(s) {
    const { u } = s;
    const thousands = s.slider('n', { label: 'Items N, in thousands', min: 1, max: 1000, step: 1, value: 100 });

    // ---- the real numbers
    const N = thousands * 1000;
    const listBytes = LIST_HEADER + PER_REF * N;
    const listKB = listBytes / 1000;
    const genKB = GEN_BYTES / 1000;
    const ratio = Math.round(listBytes / GEN_BYTES);
    const batches = Math.ceil(N / BATCH);

    // ---- code panels (all share the top-left corner)
    const codeH = (n) => n * 14 * 1.7 + 42;
    const mk = (title, lines, opacity = 0, top = 20) => s.code({ x: 175, y: top + codeH(lines.length) / 2, w: 310, size: 14, title, lines, opacity });
    const cA = mk('the iterator protocol', ["words = ['the', 'cat', 'sat']", 'it = iter(words)', "next(it)    # 'the'", "next(it)    # 'cat'", "next(it)    # 'sat'", 'next(it)    # StopIteration'], 1);
    const cFor = mk('a for loop does all of this', ['for w in words:', '    print(w)'], 0, 222);
    const cB = mk('a generator function', ['def count_up(n):', '    for i in range(n):', '        yield i', '', `gen = count_up(${N})`, 'next(gen)   # 0', 'next(gen)   # 1', 'next(gen)   # 2']);
    const cC = mk('how much memory', ['import sys', `nums = list(range(${N}))`, `gen = count_up(${N})`, `sys.getsizeof(nums)  # ${listBytes}`, `sys.getsizeof(gen)   # ${GEN_BYTES}`]);
    const cD = mk('streaming an answer', ['for tok in model.stream(prompt):', "    print(tok, end='')"]);
    const cE = mk('training in batches', [`for batch in loader:   # ${BATCH} rows`, '    loss = step(model, batch)']);
    const codes = [cA, cFor, cB, cC, cD, cE];

    // ---- phase 1: a list and its iterator
    const nWords = s.box({ x: 410, y: 130, w: 84, h: 40, label: 'words', mono: true, size: 15, tone: 'violet' });
    const wcells = WORDS.map((w, i) => s.box({ x: 560 + i * 130, y: 130, w: 116, h: 60, label: `'${w}'`, mono: true, size: 20, tone: 'blue', radius: 10 }));
    const aWords = s.arrow({ from: nWords, to: wcells[0], tone: 'violet', width: 2.5 });
    const nIt = s.box({ x: 410, y: 290, w: 84, h: 40, label: 'it', mono: true, size: 15, tone: 'violet', opacity: 0 });
    const itBox = s.box({ x: 690, y: 290, w: 330, h: 72, label: 'list iterator', sub: 'next position: 0', size: 18, tone: 'violet', opacity: 0 });
    const aIt = s.arrow({ from: nIt, to: itBox, tone: 'violet', width: 2.5, opacity: 0, progress: 0 });
    const mark = s.arrow({ from: { x: 560, y: 248 }, to: { x: 560, y: 166 }, tone: 'amber', width: 3, opacity: 0, progress: 0 });
    const outLabel = s.text({ x: 366, y: 452, anchor: 'start', text: 'handed out:', size: 15.5, tone: 'muted', opacity: 0 });
    const OX = (k) => 522 + k * 116;
    const outs = [0, 1, 2].map((k) => s.box({ x: OX(k), y: 452, w: 106, h: 54, label: '', mono: true, size: 19, tone: 'green', radius: 10, opacity: 0 }));
    const stopBox = s.box({ x: 888, y: 452, w: 152, h: 54, label: 'StopIteration', mono: true, size: 16, tone: 'rose', radius: 10, opacity: 0 });
    const setIt = (pos) => {
      itBox.set({ sub: pos < WORDS.length ? `next position: ${pos}` : 'nothing left' });
      const cx = 560 + Math.min(pos, WORDS.length - 1) * 130;
      const live = pos < WORDS.length;                          // no bookmark once the iterator is exhausted
      mark.set({ opacity: live ? 1 : 0, progress: live ? 1 : 0, from: { x: cx, y: 248 }, to: { x: cx, y: 166 } });
    };
    const handOut = (labels) => {
      outLabel.show();
      outs.forEach((b, k) => b.set({ opacity: k < labels.length ? 1 : 0, label: k < labels.length ? labels[k] : '' }));
    };
    const phase1 = [nWords, ...wcells, aWords, itBox, aIt, mark, stopBox];

    // ---- phase 2: a generator object is a paused function
    const gFrame = s.frame({ x: 690, y: 200, w: 440, h: 210, label: 'generator object · a paused function', tone: 'amber', opacity: 0 });
    const gN = s.box({ x: 590, y: 172, w: 190, h: 40, label: `n = ${N}`, mono: true, size: 15, tone: 'violet', radius: 9, opacity: 0 });
    const gI = s.box({ x: 590, y: 224, w: 190, h: 40, label: 'i = 0', mono: true, size: 15, tone: 'violet', radius: 9, opacity: 0 });
    const gStatus = s.box({ x: 802, y: 198, w: 190, h: 92, label: 'not started', sub: 'no line has run', size: 18, tone: 'amber', opacity: 0 });
    const aGen = s.arrow({ from: nIt, to: gFrame, tone: 'violet', width: 2.5, opacity: 0, progress: 0 });
    const yArrow = s.arrow({ from: { x: OX(0), y: 312 }, to: { x: OX(0), y: 418 }, tone: 'green', width: 3, label: 'yield', opacity: 0, progress: 0 });
    const phase2 = [gFrame, gN, gI, gStatus, aGen, yArrow];

    // ---- phase 3: memory, list versus generator
    const mT1 = s.text({ x: 470, y: 62, anchor: 'start', text: 'list: every item exists before you use the first', size: 15.5, opacity: 0 });
    const many = u.range(15, (i) => s.box({ x: 484 + i * 30, y: 104, w: 26, h: 26, tone: 'blue', radius: 6, opacity: 0 }));
    const dots = s.text({ x: 938, y: 104, text: '…', size: 22, tone: 'blue', opacity: 0 });
    const mT2 = s.text({ x: 470, y: 162, anchor: 'start', text: 'generator: one item exists at a time', size: 15.5, opacity: 0 });
    const lazy = u.range(15, (i) => s.box({ x: 484 + i * 30, y: 204, w: 26, h: 26, tone: i === 0 ? 'green' : 'muted', variant: i === 0 ? 'soft' : 'ghost', radius: 6, opacity: 0 }));
    const mem = s.bars({
      x: 690, y: 372, w: 540, h: 150, horizontal: true, labelW: 96, digits: 1, labels: ['list', 'generator'], values: [0, 0], max: listKB,
      tone: 'blue', hl: 1, hlTone: 'green', title: `memory for N = ${commas(N)} items, in kilobytes (1 kB = 1000 bytes)`, opacity: 0,
    });
    const mNote = s.text({ x: 690, y: 492, text: `list: 56 + 8 × N bytes          generator: about ${GEN_BYTES} bytes, whatever N is`, size: 15, tone: 'muted', opacity: 0 });
    const phase3 = [mT1, ...many, dots, mT2, ...lazy, mem, mNote];

    // ---- phase 4: the same idea in AI systems
    const p1 = s.box({ x: 480, y: 180, w: 204, h: 104, label: '', sub: '', size: 20, tone: 'violet', opacity: 0 });
    const p2 = s.box({ x: 690, y: 180, w: 140, h: 68, label: '', sub: '', mono: true, size: 18, tone: 'green', radius: 34, opacity: 0 });
    const p3 = s.box({ x: 882, y: 180, w: 176, h: 104, label: '', sub: '', size: 20, tone: 'blue', opacity: 0 });
    const a12 = s.arrow({ from: p1, to: p2, tone: 'green', width: 2.5, opacity: 0, progress: 0 });
    const a23 = s.arrow({ from: p2, to: p3, tone: 'green', width: 2.5, opacity: 0, progress: 0 });
    const pNote = s.text({ x: 690, y: 290, text: '', size: 16.5, opacity: 0 });
    const rowsBar = s.bars({
      x: 690, y: 430, w: 540, h: 140, horizontal: true, labelW: 130, digits: 0, labels: ['load everything', 'one batch'], values: [0, 0], max: N,
      tone: 'blue', hl: 1, hlTone: 'green', title: 'rows held in memory at one time', opacity: 0,
    });
    const phase4 = [p1, p2, p3, a12, a23, pNote, rowsBar];
    const flow = (L1, S1, L2, S2, L3, S3, note, t1, t3) => {
      p1.set({ opacity: 1, label: L1, sub: S1, tone: t1 });
      p2.set({ opacity: 1, label: L2, sub: S2 });
      p3.set({ opacity: 1, label: L3, sub: S3, tone: t3 });
      a12.set({ opacity: 1, progress: 1, flow: true }); a23.set({ opacity: 1, progress: 1, flow: true });
      pNote.set({ opacity: 1, text: note });
    };

    const only = (c) => codes.forEach((k) => { if (k !== c) k.hide(); else k.show(); });
    const showMemory = (withGen) => {
      s.show(mT1, many, dots, mem, mNote);
      if (withGen) s.show(mT2, lazy);
      mem.set({ values: [listKB, withGen ? genKB : 0] });
    };

    // ---------------------------------------------------------------- steps
    s.step('A list holds everything', 'A list keeps all of its items in memory at once. Here that is three words. To loop over them, Python does not use the list directly. It first asks for a helper object.', () => {
      cA.set({ hl: [0] });
    });

    s.step('iter() gives an iterator', 'iter(words) returns an iterator: a small object that remembers how far the walk through the list has got. It is a bookmark, not a copy of the list. The bookmark starts at position 0.', () => {
      cA.set({ hl: [1] });
      s.show(nIt, itBox);
      aIt.set({ opacity: 1, progress: 1 });
      setIt(0);
    });

    s.step('next() hands over one item', `next(it) returns the item at the bookmark, '${WORDS[0]}', and moves the bookmark on by one. Each call hands over exactly one item. Nothing else in the list is touched.`, () => {
      cA.set({ hl: [2] });
      setIt(1);
      wcells[0].glow();
      handOut([`'${WORDS[0]}'`]);
      outs[0].pulse();
    });

    s.step('StopIteration ends it', `Two more calls hand over '${WORDS[1]}' and '${WORDS[2]}'. The next call finds nothing left and raises StopIteration: the signal for "no more items". A for loop makes exactly these calls for you and stops quietly at the signal.`, () => {
      cA.set({ hl: [3, 4, 5] });
      cFor.show();
      setIt(3);
      wcells[0].glow(false);
      handOut(WORDS.map((w) => `'${w}'`));
      stopBox.show().pulse();
    });

    s.step('A function with yield', `A function that contains yield is a generator function. Calling count_up(${N}) runs none of its body. It returns a generator object: an iterator that holds the function, paused before its first line.`, () => {
      only(cB);
      cB.set({ hl: [4] });
      s.hide(phase1, outs, outLabel);
      nIt.set({ opacity: 1, label: 'gen', y: 200 });
      s.show(gFrame, gN, gStatus);
      aGen.set({ opacity: 1, progress: 1 });
    });

    s.step('Run until the first yield', 'next(gen) starts the body. It runs until it reaches yield i, hands out the value 0 and pauses on that line. The local name i is kept inside the generator, ready for the next request.', () => {
      cB.set({ hl: [5, 2] });
      gI.show().pulse();
      gStatus.set({ label: 'paused', sub: 'at the yield line' });
      handOut(['0']);
      yArrow.set({ opacity: 1, progress: 1 });
    });

    s.step('Resume where it paused', `Each further next(gen) continues from the line after the yield: the loop moves i on, and the next yield hands out 1, then 2. Only one value exists at a time. The other ${commas(N - 3)} have not been made.`, () => {
      cB.set({ hl: [6, 7, 2] });
      gI.set({ label: 'i = 2' }).pulse();
      handOut(['0', '1', '2']);
      yArrow.set({ from: { x: OX(2), y: 312 }, to: { x: OX(2), y: 418 } });
    });

    s.step('A list builds it all first', `list(range(${N})) must build all ${commas(N)} items before you can use one. The list object alone, with its row of references, takes 56 + 8 × ${N} = ${commas(listBytes)} bytes, and every number object needs memory of its own on top of that.`, () => {
      only(cC);
      cC.set({ hl: [1, 3] });
      s.hide(phase2, outs, outLabel, nIt);
      showMemory(false);
    });

    s.step('A generator stays small', `The generator stores only its paused state: about ${GEN_BYTES} bytes in CPython 3.12, whatever N is. Here that is roughly ${commas(ratio)} times less than the list. The price: items come one by one, and only once.`, () => {
      cC.set({ hl: [2, 4] });
      showMemory(true);
      lazy[0].pulse();
    });

    s.step('Streaming tokens', 'A language model makes its answer one token at a time. A streaming call gives you an iterator, so your loop can show each token the moment it exists, instead of waiting for the whole answer to be built like a list.', () => {
      only(cD);
      cD.set({ hl: [0, 1] });
      s.hide(phase3);
      flow('model', 'makes the next token', `'${TOKENS[3]}'`, '', TOKENS.slice(0, 3).join(''), 'on screen so far', 'each next() asks the model for one more token', 'violet', 'blue');
      handOut(TOKENS.slice(0, 3).map((t) => `'${t}'`));
    });

    s.step('Reading data in batches', `A dataset of ${commas(N)} rows does not have to fit in memory. A loader is an iterator that reads and yields ${BATCH} rows at a time: ${commas(batches)} batches in all, with only one of them in memory at any moment.`, () => {
      only(cE);
      cE.set({ hl: [0, 1] });
      s.hide(outs, outLabel);
      flow('dataset on disk', `${commas(N)} rows`, 'batch', `${BATCH} rows`, 'model', 'one training step', `${commas(batches)} batches, handed over one at a time`, 'blue', 'violet');
      rowsBar.set({ opacity: 1, values: [N, BATCH] });
    });

    s.step('What to remember', 'A list is everything, now. An iterator is one item, on request. Generators make iterators from an ordinary function that pauses at yield. Use them whenever the data is large, slow to produce, or not finished yet.', () => {
      only(cC);
      cC.set({ hl: [] });
      s.hide(phase4);
      showMemory(true);
    });
  },
};
