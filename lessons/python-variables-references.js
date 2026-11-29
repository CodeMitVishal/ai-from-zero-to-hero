// Names, objects and references: one list with two labels, a copy, and an int that gets rebound.
const BASE = [1, 2, 3];
const py = (arr) => `[${arr.join(', ')}]`;

export default {
  id: 'python-variables-references',
  title: 'Variables, objects & references',
  tagline: 'A name is a label tied to an object, not a box that holds it. That one idea explains most beginner surprises.',

  mechanism: [
    {
      h: 'Two separate things: names and objects',
      p: [
        'When Python runs a = [1, 2, 3] it does two jobs. First it builds an object: a piece of data in memory. Then it ties the name a to that object. The name does not contain the list. It refers to it, the way a label on a string leads to a parcel.',
        'Every object has three things. An identity: a number that never changes while the object exists (id(x) shows it; in CPython it is the memory address). A type, such as list or int, which decides what the object can do. And a value: the data itself.',
      ],
      formula: 'name  →  object ( identity, type, value )',
    },
    {
      h: 'Assignment never copies',
      p: [
        'b = a does not build a second list. It ties a second name to the object that a already refers to. There is one list with two labels. Change the list through either name and both names show the change, because there is only one thing to change.',
        'To get an independent list you must ask for one: a.copy(), list(a) or a[:] each build a new list object holding the same items. That is a shallow copy: the new list is separate, but the items inside it are still shared. copy.deepcopy copies the items too.',
      ],
    },
    {
      h: 'Mutable and immutable',
      p: [
        'Some types can be changed in place. They are called mutable: lists, dictionaries, sets and most objects you define yourself. Others can never change once built. They are immutable: ints, floats, strings, tuples.',
        'With an immutable object the surprise cannot happen. m = m + 1 does not alter the object 10. The result is a different object, 11, and the label m moves to it. Any other name that was tied to 10 still leads to 10. This is called rebinding the name.',
      ],
    },
    {
      h: 'is and ==',
      p: [
        'a == b asks whether two objects hold equal values. a is b asks whether the two names lead to the very same object. Two separate lists with the same items are == but not is.',
        'In daily code you nearly always want ==. Keep is for the special single objects None, True and False, as in "if x is None". When nothing refers to an object any more (no name, no list slot, no attribute), CPython usually frees its memory straight away by counting references.',
      ],
    },
  ],

  toolsNote: 'The same rule, a name refers to an object and assignment does not copy, holds in every library you will use for AI. These tools let you see it, or apply it to bigger objects.',
  tools: [
    { name: 'CPython', kind: 'interpreter', note: 'The standard Python program. Every value is an object on the heap carrying a type pointer and a reference count; names are entries in a namespace dictionary that point at those objects.' },
    { name: 'Python Tutor', kind: 'visualiser', note: 'Runs a short program one line at a time and draws exactly this picture: names on the left, objects on the right, arrows for references.' },
    { name: 'IPython / Jupyter', kind: 'interactive shell', note: 'Type id(a), a is b or a == b after any line to check which names share an object. Remember that names from earlier cells stay bound until you restart the kernel.' },
    { name: 'copy (standard library)', kind: 'module', note: 'copy.copy makes a shallow copy (new container, same items). copy.deepcopy walks the whole structure and copies every nested object as well.' },
    { name: 'NumPy', kind: 'library', note: 'b = a is two names for one array, and a basic slice such as a[:2] is a view that shares the same memory. Call a.copy() when you need independent data.' },
    { name: 'pandas', kind: 'library', note: 'df2 = df gives a second name for the same table. df.copy() builds a new DataFrame with its own data.' },
    { name: 'PyTorch', kind: 'framework', note: 'Assigning a tensor to a new name shares it. tensor.clone() copies the data, and methods ending in an underscore, such as add_, change the tensor in place for every name that refers to it.' },
  ],

  pipeline: {
    stages: ['Write code', 'Interpreter runs a line', 'Names bound to objects', 'Data structures in memory', 'Libraries (NumPy, pandas)', 'Model'],
    active: 2,
    note: 'Every line you write ends up binding names to objects. Arrays, tables and model weights are objects too, so the sharing rules shown here decide whether a later step sees your change or not.',
  },

  pitfalls: [
    'Thinking b = a makes a backup. It makes a second name. Changing the list through b changes what a shows, because there is only one list.',
    'Using is to compare numbers or text. It tests identity, not value, and the answer can depend on interpreter details such as CPython reusing one object for each small whole number. Use ==.',
    'Assuming a.copy() copies everything. It is shallow: a list of lists gets a new outer list, but the inner lists are still shared. Use copy.deepcopy for nested data.',
    'Expecting x = x + 1 inside a function to change the caller\'s number. It only moves the local label to a new object.',
  ],

  takeaways: [
    'A name is a label tied to an object. Assignment ties the label; it never copies the object.',
    'Two names can refer to one object. If that object is mutable, a change made through one name shows through the other.',
    'Immutable objects (ints, floats, strings, tuples) cannot change, so "changing" them really builds a new object and rebinds the name.',
    '== compares values, is compares identity. Ask for a copy when you need independent data.',
  ],

  sources: [
    { title: 'Python Language Reference: Data model, "Objects, values and types"', url: 'https://docs.python.org/3/reference/datamodel.html' },
    { title: 'Python Tutorial: An Informal Introduction to Python, "Lists"', url: 'https://docs.python.org/3/tutorial/introduction.html' },
    { title: 'Python FAQ: Why did changing list "y" also change list "x"?', url: 'https://docs.python.org/3/faq/programming.html' },
    { title: 'Python Standard Library: copy, shallow and deep copy operations', url: 'https://docs.python.org/3/library/copy.html' },
  ],

  build(s) {
    const via = s.select('via', { label: 'Append 4 through which name?', options: ['a', 'b'], value: 'b' });
    const other = via === 'a' ? 'b' : 'a';

    // the real values at each moment
    const shared = [...BASE, 4];        // the one list after append(4)
    const copied = [...shared, 5];      // the copy after append(5)
    const n = 10;
    const m = n + 1;

    // ---- left: the program, and what each name shows
    const code = s.code({
      x: 175, y: 150, w: 310, size: 15, title: 'the program',
      lines: ['a = [1, 2, 3]', 'b = a', `${via}.append(4)`, 'c = a.copy()', 'c.append(5)', 'n = 10', 'm = n', 'm = m + 1'],
    });
    const out = s.code({ x: 175, y: 420, w: 310, size: 14, title: 'what each name shows now', lines: ['', '', '', '', '', '', ''], opacity: 0 });
    const show = (rows) => out.set({ opacity: 1, lines: [0, 1, 2, 3, 4, 5, 6].map((i) => rows[i] || '') });

    // ---- right: names, then objects
    s.frame({ x: 430, y: 285, w: 130, h: 510, label: 'Names', tone: 'violet' });
    s.frame({ x: 745, y: 285, w: 450, h: 510, label: 'Objects in memory', tone: 'blue' });
    const hintN = s.text({ x: 430, y: 285, text: 'labels\nyou choose', size: 15, tone: 'muted' });
    const hintO = s.text({ x: 745, y: 285, text: 'the data itself:\nlists, numbers, text', size: 15, tone: 'muted' });

    const name = (label, y) => s.box({ x: 430, y, w: 78, h: 50, label, mono: true, size: 22, tone: 'violet', opacity: 0 });
    const nA = name('a', 115), nB = name('b', 175), nC = name('c', 300), nN = name('n', 410), nM = name('m', 476);

    const cell = (v, i, y, tone) => s.box({ x: 626 + i * 74, y, w: 68, h: 60, label: String(v), mono: true, size: 22, tone, radius: 10, opacity: 0 });
    const listA = shared.map((v, i) => cell(v, i, 145, 'blue'));
    const listC = copied.map((v, i) => cell(v, i, 300, 'teal'));
    const headA = s.text({ x: 592, y: 98, anchor: 'start', text: 'id 4001  ·  type list', size: 14.5, mono: true, tone: 'muted', opacity: 0 });
    const headC = s.text({ x: 592, y: 253, anchor: 'start', text: 'id 4002  ·  type list', size: 14.5, mono: true, tone: 'muted', opacity: 0 });
    const int10 = s.box({ x: 631, y: 410, w: 78, h: 50, label: String(n), mono: true, size: 22, tone: 'blue', radius: 10, opacity: 0 });
    const int11 = s.box({ x: 631, y: 476, w: 78, h: 50, label: String(m), mono: true, size: 22, tone: 'teal', radius: 10, opacity: 0 });
    const head10 = s.text({ x: 686, y: 410, anchor: 'start', text: 'id 9010  ·  type int', size: 14.5, mono: true, tone: 'muted', opacity: 0 });
    const head11 = s.text({ x: 686, y: 476, anchor: 'start', text: 'id 9011  ·  type int', size: 14.5, mono: true, tone: 'muted', opacity: 0 });
    const tagMut = s.text({ x: 950, y: 202, anchor: 'end', text: 'mutable: can change in place', size: 16, italic: true, tone: 'amber', opacity: 0 });
    const tagImm = s.text({ x: 942, y: 440, anchor: 'end', text: 'immutable:\nnever changes', size: 14.5, italic: true, tone: 'amber', opacity: 0 });

    const ref = (from, to) => s.arrow({ from, to, toSide: 'left', tone: 'violet', width: 2.5, opacity: 0, progress: 0 });
    const rA = ref(nA, listA[0]), rB = ref(nB, listA[0]), rC = ref(nC, listC[0]);
    const rN = ref(nN, int10), rM10 = ref(nM, int10), rM11 = ref(nM, int11);
    const draw = (...arrows) => arrows.forEach((a) => a.set({ opacity: 1, progress: 1 }));

    s.step('Names and objects', 'Python keeps two things apart: names, and the objects they refer to. An object is a piece of data in memory. A name is a label you tie to it. This program has eight lines; we will run them one at a time.', () => {});

    s.step('Build the object first', 'Python reads the right-hand side first and builds a list object. Every object has an identity (a number that never changes), a type (here: list) and a value (here: 1, 2, 3). The id numbers in this picture are made up.', () => {
      s.hide(hintN, hintO);
      code.set({ hl: [0] });
      s.show(listA.slice(0, 3));
      headA.show();
    });

    s.step('Tie the name to it', 'Then = ties the name a to that object. The name is a label on the object, not a box that holds it. The arrow is called a reference.', () => {
      nA.show().pulse();
      draw(rA);
      show([`a  →  ${py(BASE)}`]);
    });

    s.step('A second label', 'b = a does not copy the list. It ties a second name to the same object. There is still only one list in memory, now with two labels.', () => {
      code.set({ hl: [1] });
      nB.show().pulse();
      draw(rB);
      show([`a  →  ${py(BASE)}`, `b  →  ${py(BASE)}`]);
    });

    s.step('Change it through one name', `${via}.append(4) changes the list object itself. Nobody touched ${other}, yet ${other} now shows ${py(shared)} too, because both names lead to the same object.`, () => {
      code.set({ hl: [2] });
      listA[3].show().pulse();
      (via === 'a' ? nA : nB).glow();
      show([`a  →  ${py(shared)}`, `b  →  ${py(shared)}`]);
    });

    s.step('Same object, or equal value', 'a is b asks: do both names lead to the very same object? Yes. a == b asks: are the values equal? Also yes. Use == to compare values. Use is only to ask about identity.', () => {
      nA.glow(); nB.glow();
      listA.forEach((c) => c.glow());
      show([`a  →  ${py(shared)}`, `b  →  ${py(shared)}`, '', '', '', 'a is b  →  True', 'a == b  →  True']);
    });

    s.step('Ask for a copy', `a.copy() builds a new list object with the same items, and c is tied to it. Now a == c is True, because the values are equal, but a is c is False: they are two different objects.`, () => {
      code.set({ hl: [3] });
      nA.glow(false); nB.glow(false);
      listA.forEach((c) => c.glow(false));
      s.show(listC.slice(0, 4));
      headC.show();
      nC.show().pulse();
      draw(rC);
      show([`a  →  ${py(shared)}`, `b  →  ${py(shared)}`, `c  →  ${py(shared)}`, '', '', 'a is c  →  False', 'a == c  →  True']);
    });

    s.step('The copy is independent', `c.append(5) changes only the copy, which becomes ${py(copied)}. a and b still show ${py(shared)}. Copy when you want to change data without affecting anyone else who holds it.`, () => {
      code.set({ hl: [4] });
      listC[4].show().pulse();
      show([`a  →  ${py(shared)}`, `b  →  ${py(shared)}`, `c  →  ${py(copied)}`, '', '', 'a is c  →  False', 'a == c  →  False']);
    });

    s.step('Numbers are objects too', `n = ${n} ties n to an int object. m = n ties m to that same object. No copy is made here either. So far this looks exactly like the two labels on one list.`, () => {
      code.set({ hl: [5, 6] });
      int10.show(); head10.show();
      nN.show(); nM.show();
      draw(rN, rM10);
      show([`a  →  ${py(shared)}`, `b  →  ${py(shared)}`, `c  →  ${py(copied)}`, `n  →  ${n}`, `m  →  ${n}`, 'n is m  →  True']);
    });

    s.step('Rebinding, not changing', `An int is immutable: it can never change. So m + 1 cannot alter the object ${n}. The result is a different object, ${m}, and the label m moves to it. n still leads to ${n}.`, () => {
      code.set({ hl: [7] });
      int11.show().pulse(); head11.show();
      rM10.set({ opacity: 0 });
      draw(rM11);
      show([`a  →  ${py(shared)}`, `b  →  ${py(shared)}`, `c  →  ${py(copied)}`, `n  →  ${n}`, `m  →  ${m}`, 'n is m  →  False']);
    });

    s.step('The rule to remember', 'Assignment never copies. It ties a name to an object. Lists, dicts and sets are mutable, so every name tied to one sees a change. Ints, floats, strings and tuples are immutable, so they can only be replaced.', () => {
      code.set({ hl: [] });
      tagMut.show(); tagImm.show();
      listA.forEach((c) => c.glow());
    });
  },
};
