// Loops and comprehensions: sum five scores with an accumulator, count with range and enumerate,
// then filter with a loop and with the equivalent list comprehension (live threshold).
const SCORES = [30, 80, 50, 90, 60];        // model confidence, in percent
const py = (arr) => `[${arr.join(', ')}]`;
const pyBool = (b) => (b ? 'True' : 'False');

export default {
  id: 'python-loops-comprehensions',
  title: 'Loops & comprehensions',
  tagline: 'Doing something for every item, and the one-line form that builds a new list from an old one.',

  mechanism: [
    {
      h: 'A loop repeats one job for every item',
      p: [
        'A for loop has two parts. The first line names a loop variable and the collection to walk through. The indented lines under it are the body: the job to repeat.',
        'Python takes the first item, ties the loop variable to it and runs the body. Then it goes back to the top, takes the next item and runs the body again. When there are no items left, the loop ends and the program continues with the first line that is not indented. Anything you can walk through like this, a list, a string, a file, a dict, is called an iterable.',
      ],
    },
    {
      h: 'The accumulator pattern',
      p: [
        'Each pass of the body starts fresh, so a result that should build up needs a name that lives outside the loop. You give it a starting value before the loop and update it inside. That name is called an accumulator.',
        'Start at 0 and add, and you get a sum. Start at 0 and add 1, and you get a count. Start with an empty list and append, and you get a new list. Most loops you will ever write are one of these.',
      ],
      formula: 'result = start      for item in items:      result = update(result, item)',
    },
    {
      h: 'range and enumerate',
      p: [
        'range(n) hands out the whole numbers 0, 1, up to n − 1, one per pass. The stop value is not included, the same rule as slicing. It does not build a list of those numbers; it works each one out when asked.',
        'Looping over range(len(items)) and then writing items[i] works, but it is easy to get wrong. Loop over the items directly. If you also need the position, enumerate(items) hands out pairs: the index and the item.',
      ],
    },
    {
      h: 'List comprehensions',
      p: [
        'Building a new list from an old one, keeping some items and maybe changing them, is so common that Python has a compact form for it. Inside square brackets you write what to put in the new list, then the for part, then an optional test.',
        'It runs the same passes as the written-out loop and always produces a new list; the original is not touched. The same shape with curly braces builds a dict or a set. Use a comprehension when it fits on a line or two and reads like a sentence. When the job needs several steps, a full loop is clearer.',
      ],
      formula: 'new = [ expression   for item in iterable   if condition ]',
    },
  ],

  toolsNote: 'A loop in plain Python handles one item per pass. Data libraries offer ways to do the whole pass in one call, and the training of every model is still, at the top level, a for loop.',
  tools: [
    { name: 'CPython', kind: 'interpreter', note: 'Runs a for loop by asking the iterable for an iterator, then calling next() on it once per pass until it signals that it is finished. Each pass executes the body\'s instructions again.' },
    { name: 'Python Tutor', kind: 'visualiser', note: 'Steps through a loop one line at a time and shows the loop variable and the accumulator changing on every pass.' },
    { name: 'NumPy', kind: 'library', note: 'Replaces many loops with one call. scores[scores >= 60] / 100 filters and divides a whole array in compiled code, which is far faster than a Python loop over the same numbers.' },
    { name: 'pandas', kind: 'library', note: 'The same idea for tables: df[df["score"] >= 60] selects rows with a condition applied to the whole column at once, instead of looping over rows.' },
    { name: 'PyTorch', kind: 'framework', note: 'A training script is two nested loops: for epoch in range(epochs), and inside it for batch in loader. The body runs the model, measures the loss and updates the weights.' },
    { name: 'tqdm', kind: 'library', note: 'Wraps any iterable, for example for x in tqdm(items), and prints a progress bar that advances each time the loop takes the next item.' },
    { name: 'Ruff', kind: 'linter', note: 'Reads your code without running it and can point out an append loop that would be shorter and faster as a list comprehension.' },
  ],

  pipeline: {
    stages: ['Write code', 'Interpreter runs it', 'Loop over data in memory', 'Clean / filter / transform', 'Libraries (NumPy, pandas)', 'Model'],
    active: 2,
    note: 'Loops and comprehensions are how raw records become clean inputs: read each line, keep the valid ones, convert them. For large numeric data the same step is handed to NumPy or pandas, which loop in compiled code.',
  },

  pitfalls: [
    'Off by one with range. range(5) gives 0, 1, 2, 3, 4. It never includes the stop value.',
    'Wrong indentation. A line indented under the for runs on every pass; the same line without the indent runs once, after the loop. Python does not warn you, the result is simply different.',
    'Adding to or removing from a list while looping over it. Items get skipped or the loop never ends. Build a new list instead, which is exactly what a comprehension does.',
    'Forgetting to set the accumulator before the loop, or setting it inside the loop so it is reset on every pass.',
    'Looping in plain Python over millions of numbers. It works but is slow. Hand that kind of job to NumPy or pandas.',
  ],

  takeaways: [
    'A for loop ties a name to each item in turn and runs the indented body once per item.',
    'An accumulator, set before the loop and updated inside it, carries the result from pass to pass.',
    'Loop over the items themselves; use enumerate when you also need the position, and range when you only need to count.',
    'A list comprehension is the start-empty, loop, test, append pattern written in one line, and it always builds a new list.',
  ],

  sources: [
    { title: 'Python Tutorial: More Control Flow Tools (for statements, the range() function)', url: 'https://docs.python.org/3/tutorial/controlflow.html' },
    { title: 'Python Tutorial: Data Structures (list comprehensions, looping techniques)', url: 'https://docs.python.org/3/tutorial/datastructures.html' },
    { title: 'Python Standard Library: built-in functions enumerate() and range', url: 'https://docs.python.org/3/library/functions.html' },
    { title: 'Python Glossary: list comprehension, iterable', url: 'https://docs.python.org/3/glossary.html' },
  ],

  build(s) {
    const { u } = s;
    const T = s.slider('threshold', { label: 'Keep scores of at least', min: 0, max: 100, step: 10, value: 60 });

    // ---- the real results
    const N = SCORES.length;
    const running = SCORES.map((_, i) => u.sum(SCORES.slice(0, i + 1)));       // total after each pass
    const total = running[N - 1];
    const pass = SCORES.map((v) => v >= T);
    const keep = SCORES.filter((v) => v >= T);
    const keepAfter = (k) => SCORES.slice(0, k).filter((v) => v >= T);        // keep after the first k passes
    const probs = keep.map((v) => v / 100);
    const printed = SCORES.map((v, i) => `${i} ${v}`);

    // ---- layout
    const CX = (i) => 492 + i * 104;
    const codeH = (lines, size) => lines * size * 1.7 + 42;
    const codeA = s.code({
      x: 185, y: 20 + codeH(5, 15) / 2, w: 330, size: 15, title: 'the program', hl: [0, 1],
      lines: [`scores = ${py(SCORES)}`, 'total = 0', 'for s in scores:', '    total = total + s', 'print(total)'],
    });
    const codeB = s.code({
      x: 185, y: 20 + codeH(5, 15) / 2, w: 330, size: 15, title: 'counting', opacity: 0,
      lines: [`for i in range(${N}):`, '    print(i, scores[i])', '', 'for i, s in enumerate(scores):', '    print(i, s)'],
    });
    const codeC = s.code({
      x: 185, y: 20 + codeH(4, 15) / 2, w: 330, size: 15, title: 'filter with a loop', opacity: 0,
      lines: ['keep = []', 'for s in scores:', `    if s >= ${T}:`, '        keep.append(s)'],
    });
    const codeD = s.code({
      x: 185, y: 180 + codeH(1, 13) / 2, w: 330, size: 13, title: 'the same, as a comprehension', opacity: 0,
      lines: [`keep = [s for s in scores if s >= ${T}]`],
    });
    const consoleY = 268 + codeH(5, 14) / 2;
    const out = s.code({ x: 185, y: consoleY, w: 330, size: 14, title: 'what gets printed', lines: ['', '', '', '', ''], opacity: 0 });

    s.box({ x: 398, y: 120, w: 76, h: 40, label: 'scores', mono: true, size: 15, tone: 'violet' });
    const cells = SCORES.map((v, i) => s.box({ x: CX(i), y: 120, w: 92, h: 60, label: String(v), mono: true, size: 23, tone: 'blue', radius: 10 }));
    const idx = SCORES.map((v, i) => s.text({ x: CX(i), y: 68, text: String(i), mono: true, size: 17, tone: 'muted', opacity: 0 }));
    const lv = s.box({ x: CX(0), y: 214, w: 104, h: 46, label: '', mono: true, size: 18, tone: 'amber', opacity: 0 });
    const lvArrow = s.arrow({ from: { x: CX(0), y: 188 }, to: { x: CX(0), y: 154 }, tone: 'violet', width: 2.5, opacity: 0, progress: 0 });
    const at = (i, label, w = 104) => {
      lv.set({ opacity: 1, x: CX(i), label, w });
      lvArrow.set({ opacity: 1, progress: 1, from: { x: CX(i), y: 188 }, to: { x: CX(i), y: 154 } });
    };
    const totalBox = s.box({ x: 700, y: 345, w: 300, h: 88, label: 'total = 0', sub: 'the accumulator: set before the loop', mono: true, size: 26, tone: 'green' });
    const test = s.text({ x: 700, y: 296, text: '', mono: true, size: 20, weight: 600, opacity: 0 });

    const keepName = s.box({ x: 398, y: 452, w: 76, h: 40, label: 'keep', mono: true, size: 15, tone: 'violet', opacity: 0 });
    const keepCells = SCORES.map((v, j) => s.box({ x: CX(j), y: 452, w: 92, h: 60, label: '', mono: true, size: 23, tone: 'green', radius: 10, opacity: 0 }));
    const keepEmpty = s.text({ x: CX(0) - 30, y: 452, anchor: 'start', text: '[ ]   empty', mono: true, size: 18, tone: 'muted', opacity: 0 });
    const showKeep = (items) => {
      keepName.show();
      keepCells.forEach((c, j) => c.set({ opacity: j < items.length ? 1 : 0, label: j < items.length ? String(items[j]) : '' }));
      keepEmpty.set({ opacity: items.length ? 0 : 1 });
    };
    const mark = (k) => cells.forEach((c, i) => c.set({ tone: i < k ? (pass[i] ? 'green' : 'rose') : 'blue', glow: false }));

    // the three parts of a comprehension
    const lb = s.text({ x: 404, y: 326, text: '[', mono: true, size: 34, tone: 'muted', opacity: 0 });
    const p1 = s.box({ x: 474, y: 328, w: 104, h: 66, label: 's', sub: 'what goes in', mono: true, size: 18, tone: 'green', opacity: 0 });
    const p2 = s.box({ x: 644, y: 328, w: 212, h: 66, label: 'for s in scores', sub: 'the loop: every item', mono: true, size: 18, tone: 'amber', opacity: 0 });
    const p3 = s.box({ x: 852, y: 328, w: 180, h: 66, label: `if s >= ${T}`, sub: 'the test: keep or skip', mono: true, size: 18, tone: 'rose', opacity: 0 });
    const rb = s.text({ x: 962, y: 326, text: ']', mono: true, size: 34, tone: 'muted', opacity: 0 });
    const parts = [lb, p1, p2, p3, rb];

    const verdict = (i) => `${SCORES[i]} >= ${T} is ${pyBool(pass[i])}, so ${pass[i] ? `${SCORES[i]} is appended to keep` : 'the append line is skipped'}`;

    s.step('One job, many items', `A model returned ${N} confidence scores, in percent. We want their sum. A loop does the same small job once for every item, so the job is written only once. total starts at 0.`, () => {});

    s.step('Take the first item', `The for line takes the first item of the list and ties the name s to it: s is ${SCORES[0]}. s is called the loop variable. It is an ordinary name that will be tied to each item in turn.`, () => {
      codeA.set({ hl: [2] });
      at(0, `s = ${SCORES[0]}`);
      cells[0].glow();
    });

    s.step('Run the body', `The indented line is the body of the loop. It runs with s = ${SCORES[0]}, so total becomes 0 + ${SCORES[0]} = ${running[0]}. total is an accumulator: it carries the running result from one pass to the next.`, () => {
      codeA.set({ hl: [3] });
      totalBox.set({ label: `total = ${running[0]}`, sub: `0 + ${SCORES[0]}` }).pulse();
    });

    s.step('Back to the top', `The body is finished, so Python returns to the for line, ties s to the next item, ${SCORES[1]}, and runs the body again: ${running[0]} + ${SCORES[1]} = ${running[1]}.`, () => {
      codeA.set({ hl: [2, 3] });
      cells[0].glow(false); cells[1].glow();
      at(1, `s = ${SCORES[1]}`);
      totalBox.set({ label: `total = ${running[1]}`, sub: `${running[0]} + ${SCORES[1]}` });
    });

    s.step('Until the list runs out', `Three more passes give ${running[2]}, ${running[3]} and ${running[4]}. Then there is no next item, so the loop ends and Python moves on to the first line that is not indented. It prints ${total}.`, () => {
      codeA.set({ hl: [4] });
      cells[1].glow(false); cells[N - 1].glow();
      at(N - 1, `s = ${SCORES[N - 1]}`);
      totalBox.set({ label: `total = ${total}`, sub: `${running[N - 2]} + ${SCORES[N - 1]}` });
      out.set({ opacity: 1, lines: [String(total), '', '', '', ''] });
    });

    s.step('range counts for you', `range(${N}) hands out the numbers 0 to ${N - 1}, one per pass, without building a list of them. Here each number is used as an index: scores[i] is the item at position i. The stop value, ${N}, is never handed out.`, () => {
      codeA.hide(); codeB.set({ opacity: 1, hl: [0, 1] });
      totalBox.hide();
      idx.forEach((t) => t.show());
      cells[N - 1].glow(false); cells[2].glow();
      at(2, 'i = 2');
      out.set({ lines: printed });
    });

    s.step('enumerate gives both', `Usually you want the item, not its index. When you need both, enumerate hands out pairs: the position and the item. This loop prints the same ${N} lines, with no indexing to get wrong.`, () => {
      codeB.set({ hl: [3, 4] });
      cells[2].glow(false); cells[1].glow();
      at(1, `i = 1, s = ${SCORES[1]}`, 176);
    });

    s.step('Keep only some items', `A new job: collect the scores of at least ${T}. Start with an empty list, keep, as the accumulator. Then test each item. ${verdict(0)}.`, () => {
      codeB.hide(); out.hide();
      codeC.set({ opacity: 1, hl: pass[0] ? [1, 2, 3] : [1, 2] });
      idx.forEach((t) => t.hide());
      cells[1].glow(false);
      at(0, `s = ${SCORES[0]}`);
      mark(1);
      test.set({ opacity: 1, text: `${SCORES[0]} >= ${T}   →   ${pyBool(pass[0])}`, tone: pass[0] ? 'green' : 'rose' });
      showKeep(keepAfter(1));
    });

    s.step('Next pass, same test', `Now s is ${SCORES[1]}. ${verdict(1)}. keep is now ${py(keepAfter(2))}. The indentation shows what belongs to the if and what belongs to the loop.`, () => {
      codeC.set({ hl: pass[1] ? [1, 2, 3] : [1, 2] });
      at(1, `s = ${SCORES[1]}`);
      mark(2);
      test.set({ text: `${SCORES[1]} >= ${T}   →   ${pyBool(pass[1])}`, tone: pass[1] ? 'green' : 'rose' });
      showKeep(keepAfter(2));
    });

    s.step('The finished loop', `After all ${N} passes keep is ${py(keep)}. The pattern is always the same: start with an empty list, loop, test, append. It is so common that Python has a shorter way to write it.`, () => {
      codeC.set({ hl: [] });
      at(N - 1, `s = ${SCORES[N - 1]}`);
      mark(N);
      test.set({ text: `${keep.length} of ${N} kept`, tone: 'ink' });
      showKeep(keep);
    });

    s.step('The same loop in one line', `A list comprehension writes that pattern inside square brackets: first what goes into the new list, then the for part, then the test. Read it aloud: s, for each s in scores, if s is at least ${T}.`, () => {
      codeD.set({ opacity: 1, hl: [0] });
      s.hide(lv, lvArrow, test, keepCells, keepEmpty);
      mark(0);
      s.show(parts);
    });

    s.step('Same passes, new list', `It makes the same ${N} passes and builds a new list: ${py(keep)}, exactly what the four-line loop produced. scores itself is not changed.`, () => {
      mark(N);
      showKeep(keep);
      keepCells.forEach((c, j) => { if (j < keep.length) c.pulse(); });
    });

    s.step('Change items on the way', `The first part can be any expression. Writing s / 100 turns each kept percentage into a fraction: ${py(probs)}. Filter and convert in one readable line: that is the job comprehensions are for.`, () => {
      codeD.set({ lines: ['keep = [s / 100 for s in scores', `        if s >= ${T}]`], hl: [0, 1], y: 180 + codeH(2, 13) / 2 });
      p1.set({ label: 's / 100' }).pulse();
      keepCells.forEach((c, j) => c.set({ label: j < probs.length ? String(probs[j]) : '' }));
    });
  },
};
