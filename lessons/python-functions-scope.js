// Functions, arguments and scope: one call traced through the call stack, then the mutable-default trap.
const MARKS = [3, 4];
const py = (arr) => `[${arr.join(', ')}]`;

export default {
  id: 'python-functions-scope',
  title: 'Functions, arguments & scope',
  tagline: 'Calling a function pushes a frame on the call stack; names are looked up from the inside out.',

  mechanism: [
    {
      h: 'def builds, a call runs',
      p: [
        'A def statement does not run the indented lines under it. It builds a function object, which holds those lines for later, and ties the function\'s name to that object. The names in the brackets are parameters: placeholders for values that will arrive later.',
        'The body runs only when the function is called, by writing its name followed by brackets. The values you put in the brackets are the arguments. A default value such as bag=[] is worked out once, when the def line runs, and stored on the function object. It is not rebuilt for each call.',
      ],
    },
    {
      h: 'Each call gets a frame',
      p: [
        'Every call creates a frame: a private table of names for that one run of the function. Parameters and any name assigned inside the function live there. They are called local names.',
        'Frames are kept in a stack. A call pushes a new frame on top and the caller waits. return hands one object back to the caller and pops the frame, and its local names are gone. If the function calls another function, a third frame goes on top of the second. The list of frames is exactly what Python prints in an error report, with the most recent call last.',
      ],
    },
    {
      h: 'Arguments are passed as references',
      p: [
        'Passing an argument is the same act as assignment. The parameter name is tied to the very object the caller passed. Nothing is copied.',
        'So there are two different things a function can do with a parameter. It can change the object, for example with append, and the caller sees the change because both sides share one object. Or it can rebind the name with =, which only moves the local label and leaves the caller\'s object alone.',
      ],
    },
    {
      h: 'Where a name is looked up',
      p: [
        'When code uses a name, Python searches four places in a fixed order: the local frame; then the frames of any enclosing functions, if this function was written inside another; then the global names of the file; then the built-in names such as len, sum and print. The first match wins. The order is often shortened to LEGB.',
        'Assigning to a name anywhere inside a function makes that name local for the whole function. That is why reading a global works without ceremony, but assigning to it creates a new local name instead, unless you declare it with the global statement.',
      ],
      formula: 'local  →  enclosing  →  global  →  built-in',
    },
  ],

  toolsNote: 'Frames and scopes are not just a mental model. These tools show them to you, or check the rules for you before the code runs.',
  tools: [
    { name: 'CPython', kind: 'interpreter', note: 'Creates a frame object for every call, holding the local names and the position in the code. Frames are linked into the call stack, and the stack depth is capped (1000 by default) to stop runaway recursion.' },
    { name: 'Python Tutor', kind: 'visualiser', note: 'Draws the global frame and each call\'s frame as boxes of names with arrows to shared objects, and removes a frame when its function returns.' },
    { name: 'Traceback', kind: 'error report', note: 'When an error is not handled, Python prints the stack of frames that were waiting, one per call, most recent last, with the file and line number of each.' },
    { name: 'pdb / breakpoint()', kind: 'debugger', note: 'Pauses the program inside a frame. The commands where, up and down list the call stack and move between frames so you can inspect each one\'s local names.' },
    { name: 'Ruff', kind: 'linter', note: 'Reads the code without running it. Its rule B006 flags a list, dict or set used as a default argument value, which is the trap shown in this animation.' },
    { name: 'mypy', kind: 'type checker', note: 'Compares the arguments at every call site, and the value returned, against the type hints in the def line, and reports mismatches before the program runs.' },
    { name: 'PyTorch', kind: 'framework', note: 'Relies on both behaviours. Calling model(x) runs its forward function in a new frame and returns a new tensor. An optimiser is handed references to the weights of the model when it is created, and optimizer.step() changes those same tensors in place.' },
  ],

  pipeline: {
    stages: ['Write code', 'Interpreter runs it', 'Calls push frames on the stack', 'Data structures in memory', 'Libraries (NumPy, pandas)', 'Model'],
    active: 2,
    note: 'Every library you will use is a collection of functions. Knowing that a call shares your objects, and may change them, tells you whether a cleaning or training step altered your data or returned a new copy.',
  },

  pitfalls: [
    'A mutable default argument. def add(item, bag=[]) builds one list when the def runs, and every call that leaves bag out shares it. Use bag=None and create the list inside the function.',
    'Expecting a function to be unable to change your list. It receives the same object, so append, sort or item assignment inside the function changes the caller\'s data. Pass a copy if that matters.',
    'Expecting x = something inside a function to change the caller\'s variable. It only rebinds a local name. Return the new value and assign it at the call site.',
    'Forgetting return. A function that reaches its end without one hands back None, and many methods that change an object in place, such as list.sort(), deliberately return None.',
    'Reading a global and assigning to it in the same function. The assignment makes the name local for the whole function, so the earlier read fails with UnboundLocalError.',
  ],

  takeaways: [
    'def builds a function object; only a call runs the body.',
    'Each call gets its own frame of local names, pushed on the call stack and discarded on return.',
    'Arguments are references to the caller\'s objects: changing the object is visible outside, rebinding the name is not.',
    'Names are looked up local, enclosing, global, built-in. Defaults are built once, so never use a mutable one.',
  ],

  sources: [
    { title: 'Python Tutorial: Defining functions, default argument values', url: 'https://docs.python.org/3/tutorial/controlflow.html' },
    { title: 'Python Tutorial: Python scopes and namespaces', url: 'https://docs.python.org/3/tutorial/classes.html' },
    { title: 'Python Language Reference: Execution model, naming and binding', url: 'https://docs.python.org/3/reference/executionmodel.html' },
    { title: 'Python FAQ: Why are default values shared between objects? How do I write a function with output parameters?', url: 'https://docs.python.org/3/faq/programming.html' },
  ],

  build(s) {
    const { u } = s;
    const mode = s.select('mode', {
      label: 'Line 5: what the function does with its parameter',
      options: [{ value: 'mutate', label: 'scores.append(total)' }, { value: 'rebind', label: 'scores = scores + [total]' }],
      value: 'mutate',
    });
    const bonus = s.slider('bonus', { label: 'bonus', min: 0, max: 20, step: 5, value: 10 });
    const mutate = mode === 'mutate';

    // ---- the real values
    const partial = u.sum(MARKS);                 // sum(scores)
    const total = partial + bonus;
    const grown = [...MARKS, total];
    const marksAfter = mutate ? grown : MARKS;

    // ---- left: code panels
    const codeH = (n, size = 14) => n * size * 1.7 + 42;
    const code = s.code({
      x: 175, y: 20 + codeH(9) / 2, w: 310, size: 14, title: 'the program', hl: [0, 2],
      lines: [`bonus = ${bonus}`, '', 'def add_bonus(scores):', '    total = sum(scores) + bonus', mutate ? '    scores.append(total)' : '    scores = scores + [total]', '    return total', '', `marks = ${py(MARKS)}`, 'result = add_bonus(marks)'],
    });
    const trapCode = s.code({
      x: 175, y: 20 + codeH(6) / 2, w: 310, size: 14, title: 'a famous trap', opacity: 0,
      lines: ['def add(item, bag=[]):', '    bag.append(item)', '    return bag', '', "add('a')", "add('b')"],
    });
    const fixCode = s.code({
      x: 175, y: 222 + codeH(5) / 2, w: 310, size: 14, title: 'the fix', opacity: 0,
      lines: ['def add(item, bag=None):', '    if bag is None:', '        bag = []', '    bag.append(item)', '    return bag'],
    });

    // ---- right: the main picture (built-ins, global frame, call frame, objects)
    const FX = 512;                                // centre of the frames column
    const builtins = s.box({ x: FX, y: 50, w: 264, h: 40, label: 'built-in names: sum, len, print …', size: 14, tone: 'muted' });
    const gFrame = s.frame({ x: FX, y: 185, w: 264, h: 204, label: 'global frame', tone: 'violet' });
    const row = (y, label, opacity = 0) => s.box({ x: FX, y, w: 220, h: 34, label, mono: true, size: 15, tone: 'violet', radius: 9, opacity });
    const nBonus = row(128, `bonus = ${bonus}`, 1);
    const nFunc = row(166, 'add_bonus', 1);
    const nMarks = row(204, 'marks');
    const nResult = row(242, `result = ${total}`);
    const lFrame = s.frame({ x: FX, y: 408, w: 264, h: 172, label: 'add_bonus frame', tone: 'amber', opacity: 0 });
    const nScores = row(372, 'scores');
    const nTotal = row(410, `total = ${total}`);
    const nReturn = s.box({ x: FX, y: 450, w: 220, h: 36, label: `return value: ${total}`, mono: true, size: 15, tone: 'green', radius: 9, opacity: 0 });

    const funcObj = s.box({ x: 818, y: 166, w: 276, h: 44, label: 'function add_bonus(scores)', mono: true, size: 14.5, tone: 'ink' });
    const listHead = s.text({ x: 707, y: 262, anchor: 'start', text: 'list object', size: 14, tone: 'muted', opacity: 0 });
    const cells = grown.map((v, i) => s.box({ x: 736 + i * 62, y: 300, w: 56, h: 50, label: String(v), mono: true, size: 19, tone: 'blue', radius: 9, opacity: 0 }));
    const newHead = s.text({ x: 707, y: 440, anchor: 'start', text: 'a second list, built inside the call', size: 14, tone: 'teal', opacity: 0 });
    const newCells = grown.map((v, i) => s.box({ x: 736 + i * 62, y: 392, w: 56, h: 50, label: String(v), mono: true, size: 19, tone: 'teal', radius: 9, opacity: 0 }));

    const ref = (from, to, extra = {}) => s.arrow({ from, to, fromSide: 'right', toSide: 'left', tone: 'violet', width: 2.5, opacity: 0, progress: 0, ...extra });
    const aFunc = ref(nFunc, funcObj, { opacity: 1, progress: 1 });
    const aMarks = ref(nMarks, cells[0]);
    const aScores = ref(nScores, cells[0]);
    const aScoresNew = ref(nScores, newCells[0]);

    // the look-up order: 1 local, 2 global, 3 built-in
    const badge = (y, label) => s.circle({ x: 362, y, r: 12, label, size: 13, tone: 'amber', variant: 'solid', opacity: 0 });
    const b1 = badge(410, '1'), b2 = badge(185, '2'), b3 = badge(50, '3');
    const b12 = s.arrow({ from: b1, to: b2, tone: 'amber', width: 2.5, opacity: 0, progress: 0 });
    const b23 = s.arrow({ from: b2, to: b3, tone: 'amber', width: 2.5, opacity: 0, progress: 0 });
    const lookup = [b1, b2, b3, b12, b23];

    const main = [code, builtins, gFrame, nBonus, nFunc, nMarks, nResult, lFrame, nScores, nTotal, nReturn, funcObj, listHead, ...cells, newHead, ...newCells, aFunc, aMarks, aScores, aScoresNew, ...lookup];
    const on = (el, yes) => el.set({ opacity: yes ? 1 : 0 });
    const drawn = (a, yes) => a.set({ opacity: yes ? 1 : 0, progress: yes ? 1 : 0 });
    // Put the main picture in the state it has after stage k of the trace.
    const setMain = (k, { look = false } = {}) => {
      on(code, true); on(builtins, true); on(gFrame, true); on(nBonus, true); on(nFunc, true); on(funcObj, true); drawn(aFunc, true);
      on(nMarks, k >= 2); on(listHead, k >= 2); on(cells[0], k >= 2); on(cells[1], k >= 2); drawn(aMarks, k >= 2);
      const inCall = k >= 3 && k <= 7;
      on(lFrame, inCall);
      on(nScores, inCall && k >= 4);
      on(nTotal, inCall && k >= 5);
      on(nReturn, inCall && k >= 7);
      on(cells[2], mutate && k >= 6);
      const second = !mutate && k >= 6 && k <= 7;                 // the rebound list exists only while a name refers to it
      newCells.forEach((c) => on(c, second)); on(newHead, second);
      drawn(aScores, inCall && k >= 4 && !second);
      drawn(aScoresNew, second);
      on(nResult, k >= 8);
      lookup.forEach((e) => (e.type === 'arrow' ? drawn(e, look) : on(e, look)));
      [builtins, nBonus, nScores, nMarks, ...cells].forEach((e) => e.glow(false));
    };

    // ---- right: the default-argument trap
    const tFrame = s.frame({ x: 665, y: 150, w: 590, h: 190, label: 'function object add', tone: 'violet', opacity: 0 });
    const tDef = s.box({ x: 492, y: 150, w: 200, h: 44, label: 'default for bag', mono: true, size: 15, tone: 'violet', opacity: 0 });
    const tNote = s.text({ x: 800, y: 92, text: 'built once, when the def line runs', size: 14.5, tone: 'muted', opacity: 0 });
    const tEmpty = s.box({ x: 740, y: 150, w: 64, h: 50, label: '[ ]', mono: true, size: 17, tone: 'muted', variant: 'ghost', radius: 9, opacity: 0 });
    const tCells = ['a', 'b'].map((v, i) => s.box({ x: 740 + i * 68, y: 150, w: 62, h: 50, label: `'${v}'`, mono: true, size: 18, tone: 'blue', radius: 9, opacity: 0 }));
    const tNone = s.box({ x: 750, y: 150, w: 90, h: 46, label: 'None', mono: true, size: 17, tone: 'muted', radius: 9, opacity: 0 });
    const tDefArrow = s.arrow({ from: tDef, to: { x: 702, y: 150 }, tone: 'violet', width: 2.5, opacity: 0, progress: 0 });
    const tCall = s.frame({ x: 505, y: 395, w: 270, h: 150, label: "add('a') frame", tone: 'amber', opacity: 0 });
    const tItem = s.box({ x: 505, y: 372, w: 216, h: 36, label: "item = 'a'", mono: true, size: 15, tone: 'violet', radius: 9, opacity: 0 });
    const tBag = s.box({ x: 505, y: 418, w: 216, h: 36, label: 'bag', mono: true, size: 15, tone: 'violet', radius: 9, opacity: 0 });
    const tBagArrow = s.arrow({ from: tBag, to: { x: 740, y: 182 }, fromSide: 'right', tone: 'violet', width: 2.5, opacity: 0, progress: 0 });
    const tFresh = s.box({ x: 730, y: 418, w: 62, h: 50, label: "'b'", mono: true, size: 18, tone: 'teal', radius: 9, opacity: 0 });
    const tFreshNote = s.text({ x: 774, y: 418, anchor: 'start', text: 'a new list for this call', size: 14.5, tone: 'teal', opacity: 0 });
    const tBagNew = s.arrow({ from: tBag, to: tFresh, fromSide: 'right', toSide: 'left', tone: 'violet', width: 2.5, opacity: 0, progress: 0 });
    const tRet = s.box({ x: 790, y: 508, w: 340, h: 54, label: '', mono: true, size: 17, tone: 'green', opacity: 0 });
    const trap = [trapCode, fixCode, tFrame, tDef, tNote, tEmpty, ...tCells, tNone, tDefArrow, tCall, tItem, tBag, tBagArrow, tFresh, tFreshNote, tBagNew, tRet];

    // ---------------------------------------------------------------- steps
    s.step('def builds a function', `bonus = ${bonus} puts a name in the global frame, the table of names for the whole file. def does not run the indented lines. It builds a function object and ties the name add_bonus to it.`, () => {
      setMain(1);
    });

    s.step('A list in the caller', `marks = ${py(MARKS)} builds a list object and ties the global name marks to it. Nothing inside add_bonus has run yet.`, () => {
      setMain(2);
      code.set({ hl: [7] });
      nMarks.pulse();
    });

    s.step('A call adds a frame', 'Calling add_bonus(marks) pauses this line and creates a frame: a fresh, private table for the function\'s own names. Frames form a stack. The newest is drawn at the bottom, the way Python lists them in an error report.', () => {
      setMain(3);
      code.set({ hl: [8] });
      lFrame.pulse();
    });

    s.step('Arguments are references', 'The parameter scores is tied to the very object that marks refers to. Nothing is copied. Passing an argument is the same act as assignment: one object, one more name for it.', () => {
      setMain(4);
      code.set({ hl: [2] });
      nScores.pulse();
      cells[0].glow(); cells[1].glow();
    });

    s.step('Names: inside out', `Python looks up each name from the inside out. scores is in the local frame. bonus is not, so the global frame is tried next. sum is in neither: it is a built-in. So total = ${partial} + ${bonus} = ${total}.`, () => {
      setMain(5, { look: true });
      code.set({ hl: [3] });
      nScores.glow(); nBonus.glow(); builtins.glow();
      nTotal.pulse();
    });

    s.step(mutate ? 'The caller sees the change' : 'A new list, local only', mutate
      ? `scores.append(total) changes the list object itself. marks refers to that same object, so the caller's list is now ${py(grown)}, although the function never mentioned the name marks.`
      : `scores + [total] builds a second list, ${py(grown)}, and = ties the local name scores to it. The caller's list is untouched: marks is still ${py(MARKS)}. Rebinding a parameter never affects the caller.`, () => {
      setMain(6);
      code.set({ hl: [4] });
      if (mutate) { cells[2].pulse(); nMarks.glow(); } else newCells.forEach((c) => c.pulse());
    });

    s.step('return hands back one object', `return total ends the function and hands the object ${total} back to the line that made the call. That line has been waiting all this time.`, () => {
      setMain(7);
      code.set({ hl: [5] });
      nReturn.pulse();
    });

    s.step('The frame is discarded', mutate
      ? `The frame is removed and its local names scores and total are gone. The returned object survives as result = ${total}. The list survives too, because marks still refers to it, and it stays changed: ${py(marksAfter)}.`
      : `The frame is removed and its local names are gone. The returned object survives as result = ${total}. The second list has no name left, so Python frees it. marks is still ${py(marksAfter)}.`, () => {
      setMain(8);
      code.set({ hl: [8] });
      nResult.pulse();
    });

    s.step('Defaults are built once', 'A different function, and a famous trap. The default value for bag is a list. Python builds it once, when the def line runs, and stores it on the function object. It is not rebuilt for each call.', () => {
      s.hide(main);
      trapCode.set({ opacity: 1, hl: [0] });
      s.show(tFrame, tDef, tNote, tEmpty);
      tDefArrow.set({ opacity: 1, progress: 1 });
    });

    s.step('First call', "add('a') does not pass a bag, so the local name bag is tied to the stored default list. append puts 'a' into that list, and the call returns ['a']. So far it looks right.", () => {
      trapCode.set({ hl: [4] });
      s.show(tCall, tItem, tBag);
      tBagArrow.set({ opacity: 1, progress: 1 });
      tEmpty.hide(); tCells[0].show().pulse();
      tRet.set({ opacity: 1, tone: 'green', label: "add('a')  →  ['a']" });
    });

    s.step('Second call, same list', "add('b') gets a new frame, but bag is tied to the same stored list, which still holds 'a'. The call returns ['a', 'b'], not ['b']. Every call that omits bag shares one list.", () => {
      trapCode.set({ hl: [5] });
      tCall.set({ label: "add('b') frame" }).pulse();
      tItem.set({ label: "item = 'b'" });
      tCells[1].show().pulse();
      tRet.set({ tone: 'rose', label: "add('b')  →  ['a', 'b']" });
    });

    s.step('The fix: default to None', "Use None as the default and build the list inside the function. Now a new list is built during each call and tied to that call's local bag, so each call gets its own. add('b') returns ['b'].", () => {
      trapCode.set({ hl: [] });
      fixCode.set({ opacity: 1, hl: [1, 2] });
      s.hide(tCells, tBagArrow);
      tNone.show();
      tNote.set({ text: 'None cannot be changed, so sharing it is safe' });
      s.show(tFresh, tFreshNote);
      tBagNew.set({ opacity: 1, progress: 1 });
      tRet.set({ tone: 'green', label: "add('b')  →  ['b']" });
    });

    s.step('What to remember', 'A call gets its own frame of local names, tied to the caller\'s objects, not copies. Names are looked up local, then enclosing, then global, then built-in. return hands back one object and the frame is gone: it is drawn faded here.', () => {
      s.hide(trap);
      setMain(8, { look: true });
      [lFrame, nScores, nTotal].forEach((e) => e.set({ opacity: 0.3 }));   // the finished frame, kept only as a reminder
      code.set({ hl: [] });
    });
  },
};
