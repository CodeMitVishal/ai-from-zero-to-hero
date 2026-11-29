// Dicts and hashing: a tiny vocabulary dict built key by key in an 8-slot table, one collision, then a live lookup.
const KEYS = ['the', 'cat', 'sat', 'on', 'mat'];      // insertion order; the value is the position (a token id)
const LOOKUPS = [...KEYS, 'dog'];                     // 'dog' is not in the dict
const SIZE = 8;                                       // CPython's smallest dict table
const SETKEYS = ['the', 'cat', 'sat'];

// Toy hash so the arithmetic can be checked by hand: add up the character codes.
const codes = (w) => w.split('').map((c) => c.charCodeAt(0));
const toyHash = (w) => codes(w).reduce((a, b) => a + b, 0);
// CPython's probe order (Objects/dictobject.c): start at hash mod size, then i = (5*i + perturb + 1) mod size.
const probes = (h) => {
  const seq = [];
  let perturb = h;
  let i = h & (SIZE - 1);
  for (let n = 0; n < SIZE; n++) { seq.push(i); perturb >>= 5; i = (i * 5 + perturb + 1) & (SIZE - 1); }
  return seq;
};

// Build the table for real.
const slotEntry = Array(SIZE).fill(-1);               // slot -> entry number, or -1 for empty
const insertPath = KEYS.map((k, e) => {
  const path = [];
  for (const i of probes(toyHash(k))) { path.push(i); if (slotEntry[i] < 0) { slotEntry[i] = e; break; } }
  return path;
});
const find = (key) => {
  const path = [];
  for (const i of probes(toyHash(key))) {
    path.push(i);
    if (slotEntry[i] < 0) return { path, entry: -1 };
    if (KEYS[slotEntry[i]] === key) return { path, entry: slotEntry[i] };
  }
  return { path, entry: -1 };
};

export default {
  id: 'python-dicts-hashing',
  title: 'Dictionaries, sets & hashing',
  tagline: 'How a key is turned into a slot number, and why a lookup stays fast at any size.',

  mechanism: [
    {
      h: 'Finding by key without searching',
      p: [
        'A dictionary (dict) stores pairs: a key and the value that belongs to it. A list can only find an item by position, or by checking every item in turn. A dict finds a key in about the same time whether it holds five pairs or five million.',
        'It does this with a hash table. A hash function turns the key into a whole number, and that number is turned into a position in a table of slots. Looking a key up repeats the same arithmetic and goes straight to the slot. Nothing is scanned.',
      ],
      formula: 'slot = hash(key) mod table_size',
    },
    {
      h: 'What a hash is',
      p: [
        'hash(key) always gives the same number for the same key while the program runs, and keys that compare equal must give equal hashes. That is why 1, 1.0 and True count as one and the same key.',
        'This lesson uses a toy hash, the sum of the letter codes, so you can check it by hand. Python\'s real hash for text is a 64-bit number that changes completely if one letter changes, and it is mixed with a random seed chosen each time Python starts. So the same word has a different hash in the next run.',
      ],
    },
    {
      h: 'Collisions, probing and growing',
      p: [
        'Two different keys can land on the same slot. That is a collision. Python then tries another slot, chosen by a fixed rule that mixes in more bits of the hash, and repeats until it finds a free one. A lookup follows the same trail and compares keys on the way, so it either finds the key or reaches an empty slot and knows the key is absent.',
        'To keep trails short, the table is never allowed to fill up. CPython starts with 8 slots and moves everything to a larger table before more than two thirds are used. Growing costs a full copy, but it happens rarely, so the average cost per insert stays constant.',
      ],
      formula: 'next slot = (5 · slot + perturb + 1) mod table_size,   perturb = hash shifted right 5 bits each try',
    },
    {
      h: 'Order, hashable keys and sets',
      p: [
        'In CPython the slots do not hold the pairs themselves. They hold a small number that says where the pair sits in a separate entries list, and that list is simply appended to. Looping over a dict walks the entries list, which is why keys come back in insertion order. This has been a guarantee of the language since Python 3.7.',
        'A key must be hashable: its hash must never change. Numbers, strings and tuples of those qualify. Lists, dicts and sets can change, so Python refuses them with a TypeError that says the type is unhashable. A set uses the same hashing idea with keys only, no values, and makes no promise about order.',
      ],
    },
  ],

  toolsNote: 'Hash tables sit under a large share of everyday Python. These are the places you will meet them when working with data and models.',
  tools: [
    { name: 'CPython dict', kind: 'built-in type', note: 'A resizable hash table: a sparse index table of slots plus a dense, insertion-ordered array of (hash, key, value) entries. Collisions are resolved by probing other slots.' },
    { name: 'set / frozenset', kind: 'built-in type', note: 'A hash table of keys only. "x in s" hashes x and jumps to a slot instead of comparing against every member, which is what makes removing duplicates and membership tests fast.' },
    { name: 'collections.Counter / defaultdict', kind: 'standard library', note: 'Dict subclasses. Counter counts how often each hashable item appears, which is the first step in building a vocabulary; defaultdict creates a missing value on first access.' },
    { name: 'json', kind: 'standard library', note: 'json.loads turns a JSON object into a dict. Every response from a model API reaches your code as nested dicts and lists.' },
    { name: 'pandas', kind: 'library', note: 'Row and column labels are found through a hash table built from the index, so df.loc["label"] does not have to scan the rows.' },
    { name: 'Hugging Face tokenizers', kind: 'library', note: 'A tokeniser\'s vocabulary is a mapping from token text to an integer id, exactly the dict in this animation. get_vocab() hands it back as a Python dict.' },
  ],

  pipeline: {
    stages: ['Write code', 'Interpreter runs it', 'Dicts and sets in memory', 'Vocabulary / config / JSON', 'Arrays (NumPy, pandas)', 'Model'],
    active: 2,
    note: 'Dicts carry the labelled data around a model: token-to-id vocabularies, configuration, JSON requests and responses, feature rows. Even Python\'s own names and object attributes are stored in dicts.',
  },

  pitfalls: [
    'Using a list as a key or putting a list in a set. It raises TypeError because a list is unhashable. Convert it to a tuple first.',
    'Reading d[key] for a key that may be missing. It raises KeyError. Ask with "key in d", or use d.get(key, default).',
    'Expecting a dict to be sorted. It keeps insertion order, not alphabetical or numeric order. Call sorted(d) when you need sorted keys.',
    'Relying on the order of a set, or saving hash() values of text to a file. Set order is not guaranteed and text hashes change from one run of Python to the next.',
  ],

  takeaways: [
    'A dict finds a key by arithmetic, not by searching: hash the key, jump to a slot, compare.',
    'Collisions are normal. Python probes other slots and keeps the table at most two thirds full so trails stay short.',
    'Keys must be hashable, which in practice means they cannot change: strings, numbers, tuples.',
    'Dicts keep insertion order (guaranteed since Python 3.7). Sets are the same idea with keys only and no order promise.',
  ],

  sources: [
    { title: 'Python FAQ: How are dictionaries implemented in CPython? Why must dictionary keys be immutable?', url: 'https://docs.python.org/3/faq/design.html' },
    { title: 'Python Standard Library: Mapping types (dict) and set types', url: 'https://docs.python.org/3/library/stdtypes.html' },
    { title: 'Python Glossary: hashable', url: 'https://docs.python.org/3/glossary.html' },
    { title: 'Python Standard Library: built-in function hash()', url: 'https://docs.python.org/3/library/functions.html' },
    { title: 'CPython source: Objects/dictobject.c (table layout, minimum size, probing)', url: 'https://github.com/python/cpython/blob/main/Objects/dictobject.c' },
  ],

  build(s) {
    const { u } = s;
    const key = s.select('key', { label: 'Key to look up', options: LOOKUPS, value: 'sat' });

    // ---- the real lookup
    const hit = find(key);
    const found = hit.entry >= 0;
    const first = hit.path[0];
    const last = hit.path[hit.path.length - 1];
    const compared = hit.path.filter((i) => slotEntry[i] >= 0).length;      // entries whose key was compared
    const firstEntry = slotEntry[first];
    // the collision in the build
    const ci = insertPath.findIndex((p) => p.length > 1);                    // entry that collided ('sat')
    const cPath = insertPath[ci];
    const blocker = KEYS[slotEntry[cPath[0]]];
    const hashLine = (w) => `${codes(w).join(' + ')} = ${toyHash(w)}`;
    const modLine = (w) => `${toyHash(w)} % ${SIZE} = ${toyHash(w) % SIZE}`;

    // ---- layout
    const SY = (i) => 90 + i * 57;         // slot rows
    const EY = (j) => 100 + j * 60;        // entry rows

    const code = s.code({
      x: 170, y: 145, w: 300, size: 14, title: 'the program',
      lines: ['vocab = {}', "vocab['the'] = 0", "vocab['cat'] = 1", "vocab['sat'] = 2", "vocab['on'] = 3", "vocab['mat'] = 4", `vocab['${key}']`, "vocab[['a', 'b']] = 5", "seen = {'the', 'cat', 'sat'}"],
      hl: [0],
    });
    const keyBox = s.box({ x: 88, y: 328, w: 132, h: 50, label: "'the'", mono: true, size: 18, tone: 'amber', opacity: 0 });
    const hashBox = s.box({ x: 258, y: 328, w: 124, h: 50, label: 'hash(key)', mono: true, size: 17, tone: 'violet', opacity: 0 });
    const kh = s.arrow({ from: keyBox, to: hashBox, tone: 'amber', opacity: 0, progress: 0 });
    const line1 = s.text({ x: 170, y: 388, text: '', mono: true, size: 15.5, opacity: 0 });
    const line2 = s.text({ x: 170, y: 418, text: '', mono: true, size: 15.5, weight: 600, tone: 'amber', opacity: 0 });
    const line3 = s.text({ x: 170, y: 462, text: 'toy hash: add up the letter codes', size: 14, tone: 'muted', opacity: 0 });

    const tableFrame = s.frame({ x: 450, y: 280, w: 210, h: 500, label: 'hash table · 8 slots', tone: 'violet' });
    const slotNum = u.range(SIZE, (i) => s.text({ x: 392, y: SY(i), text: String(i), mono: true, size: 17, tone: 'muted' }));
    const slots = u.range(SIZE, (i) => s.box({ x: 475, y: SY(i), w: 86, h: 46, label: '', mono: true, size: 17, tone: 'muted', radius: 9 }));
    const entFrame = s.frame({ x: 790, y: 215, w: 380, h: 370, label: 'entries, in insertion order', tone: 'blue' });
    const rowNum = KEYS.map((k, j) => s.text({ x: 650, y: EY(j), text: String(j), mono: true, size: 17, tone: 'violet', opacity: 0 }));
    const entries = KEYS.map((k, j) => s.box({ x: 800, y: EY(j), w: 240, h: 54, label: `'${k}': ${j}`, sub: `hash ${toyHash(k)}`, mono: true, size: 17, tone: 'blue', radius: 9, opacity: 0 }));
    const setNote = s.text({ x: 790, y: 215, text: 'no values and no entries list:\nthe keys sit in the slots themselves', size: 17, tone: 'muted', opacity: 0 });
    const result = s.box({ x: 790, y: 470, w: 370, h: 76, label: '', sub: '', mono: true, size: 17, tone: 'green', opacity: 0 });

    const toSlot = s.arrow({ from: { x: 332, y: 418 }, to: { x: 372, y: SY(1) }, tone: 'amber', width: 2.5, opacity: 0, progress: 0 });
    const probeA = s.arrow({ from: { x: 523, y: SY(0) }, to: { x: 523, y: SY(1) }, tone: 'rose', width: 2.5, bend: -30, opacity: 0, progress: 0 });
    const toEntry = s.arrow({ from: { x: 524, y: SY(0) }, to: { x: 630, y: EY(0) }, tone: 'amber', width: 2.5, opacity: 0, progress: 0 });
    const orderArrow = s.arrow({ from: { x: 950, y: EY(0) - 20 }, to: { x: 950, y: EY(KEYS.length - 1) + 20 }, tone: 'green', width: 3, opacity: 0, progress: 0 });

    // show the table as it is after the first k insertions
    const fill = (k) => {
      slots.forEach((b, i) => {
        const e = slotEntry[i];
        b.set({ label: e >= 0 && e < k ? String(e) : '', tone: e >= 0 && e < k ? 'violet' : 'muted', glow: false });
      });
      entries.forEach((b, j) => b.set({ opacity: j < k ? 1 : 0, tone: 'blue', glow: false }));
      rowNum.forEach((t, j) => t.set({ opacity: j < k ? 1 : 0 }));
    };
    const hashOf = (w, showMod = true) => {
      keyBox.set({ opacity: 1, label: `'${w}'`, tone: 'amber' });
      hashBox.show();
      kh.set({ opacity: 1, progress: 1 });
      line1.set({ opacity: 1, text: hashLine(w) });
      line2.set({ opacity: showMod ? 1 : 0, text: `${modLine(w)}   →   slot ${toyHash(w) % SIZE}` });
      line3.show();
    };
    const pointSlot = (i) => toSlot.set({ opacity: 1, progress: 1, to: { x: 372, y: SY(i) } });
    const probe = (a, b) => {
      const d = b > a ? 1 : -1;
      probeA.set({ opacity: 1, progress: 1, from: { x: 523, y: SY(a) + d * 10 }, to: { x: 523, y: SY(b) - d * 10 }, bend: -30 * d });
    };
    const pointEntry = (slot, e) => toEntry.set({ opacity: 1, progress: 1, from: { x: 524, y: SY(slot) + 6 }, to: { x: 630, y: EY(e) } });

    s.step('Keys and values', `A dict stores pairs: a key and its value. This one will map each word to an id number, like the vocabulary of a language model. Underneath is a hash table. The smallest table CPython uses has ${SIZE} slots.`, () => {});

    s.step('Hash the key', `A hash function turns a key into a whole number. The same key always gives the same number. This toy version adds up the letter codes of 'the': ${hashLine('the')}. Python's real hash scrambles far more.`, () => {
      code.set({ hl: [1] });
      hashOf('the', false);
      keyBox.pulse();
    });

    s.step('The hash picks the slot', `The remainder after dividing by ${SIZE} picks one of the ${SIZE} slots: ${modLine('the')}. The pair goes to the end of the entries list, and slot ${insertPath[0][0]} remembers where it is: entry 0.`, () => {
      hashOf('the');
      pointSlot(insertPath[0][0]);
      fill(1);
      slots[insertPath[0][0]].pulse();
    });

    s.step('A collision', `'${blocker}' has gone into slot ${cPath[0]}. Now '${KEYS[ci]}' gives ${modLine(KEYS[ci])} as well. Two different keys want the same slot. This is called a collision, and every hash table has to handle it.`, () => {
      code.set({ hl: [2, 3] });
      hashOf(KEYS[ci]);
      fill(ci);
      pointSlot(cPath[0]);
      slots[cPath[0]].tone('rose').glow();
    });

    s.step('Probe another slot', `Python does not give up. A fixed rule based on the hash names another slot to try: slot ${cPath[1]}. It is empty, so '${KEYS[ci]}' is recorded there. Trying further slots like this is called probing.`, () => {
      fill(ci + 1);
      slots[cPath[0]].tone('rose');
      probe(cPath[0], cPath[1]);
      slots[cPath[1]].pulse();
    });

    s.step('Five keys in', `'on' and 'mat' find free slots straight away. Five of the ${SIZE} slots are used. Before a table gets more than two thirds full, Python moves everything to a bigger one, so collisions stay rare.`, () => {
      code.set({ hl: [4, 5] });
      fill(KEYS.length);
      s.hide(toSlot, probeA, keyBox, hashBox, kh, line1, line2, line3);
    });

    s.step('Look up: hash again', `vocab['${key}'] starts the same way as storing did: hash the key, take the remainder, jump to slot ${first}. Python does not walk through the entries looking for '${key}'.`, () => {
      code.set({ hl: [6] });
      hashOf(key);
      pointSlot(first);
      slots[first].glow();
    });

    const compareCaption = !found && firstEntry < 0
      ? `Slot ${first} is empty. If '${key}' were in the dict, this is where its trail would start, so Python already knows the key is absent.`
      : hit.path.length === 1
        ? `Slot ${first} points to entry ${firstEntry}. Its key is '${KEYS[firstEntry]}', equal to the key we asked for, so this is the right pair. One jump, one comparison.`
        : found
          ? `Slot ${first} points to entry ${firstEntry}, whose key is '${KEYS[firstEntry]}': not '${key}'. So Python follows the same probing rule as before to slot ${last}, and the entry there does have the key '${key}'.`
          : `Slot ${first} points to entry ${firstEntry}, whose key is '${KEYS[firstEntry]}': not '${key}'. The probing rule says to try slot ${last} next. That slot is empty, so '${key}' cannot be in the dict.`;
    s.step('Compare the key', compareCaption, () => {
      slots[first].glow(false);
      if (hit.path.length > 1) {
        slots[first].tone('rose');
        entries[firstEntry].tone('rose');
        probe(first, last);
      }
      if (found) { pointEntry(last, hit.entry); entries[hit.entry].tone('green').glow(); slots[last].tone('green'); } else slots[last].tone('rose').glow();
    });

    s.step(found ? 'The value comes back' : 'KeyError', found
      ? `The value stored beside the key is returned: ${hit.entry}. Python compared ${compared} of the ${KEYS.length} keys. With five million entries it would still compare only one or two, which is why lookups stay fast at any size.`
      : `Python raises KeyError: '${key}'. It found that out after comparing ${compared} of the ${KEYS.length} keys, not all of them. Ask "'${key}' in vocab", or use vocab.get('${key}'), to check without an error.`, () => {
      result.set({ opacity: 1, tone: found ? 'green' : 'rose', label: found ? `vocab['${key}']  →  ${hit.entry}` : `KeyError: '${key}'`, sub: `keys compared: ${compared} of ${KEYS.length}` });
      result.pulse();
    });

    s.step('Insertion order is kept', 'The entries list is filled from the top and never shuffled. Looping over a dict walks that list, so keys come out in the order they went in. Python has guaranteed this since version 3.7.', () => {
      code.set({ hl: [] });
      fill(KEYS.length);
      s.hide(toSlot, probeA, toEntry, keyBox, hashBox, kh, line1, line2, line3);
      orderArrow.set({ opacity: 1, progress: 1 });
      result.set({ tone: 'green', label: KEYS.join(' → '), sub: 'a loop over vocab gives the keys in this order' });
    });

    s.step('Keys must be hashable', 'A list can change. If it were a key, its hash would change with it and Python would look in the wrong slot. So Python refuses: lists, dicts and sets cannot be keys. Strings, numbers and tuples can.', () => {
      code.set({ hl: [7] });
      orderArrow.set({ opacity: 0 });
      keyBox.set({ opacity: 1, label: "['a', 'b']", tone: 'rose' });
      hashBox.show();
      kh.set({ opacity: 1, progress: 1 });
      line1.set({ opacity: 1, text: "hash(['a', 'b'])  fails" });
      result.set({ tone: 'rose', size: 16, label: "TypeError … unhashable type: 'list'", sub: "fix: use a tuple, vocab[('a', 'b')] = 5" });
      result.pulse();
    });

    s.step('A set: keys only', `A set is the same kind of hash table with keys only and no values. Asking "'cat' in seen" hashes the key and jumps to a slot, just as a dict lookup does. A set makes no promise about order.`, () => {
      code.set({ hl: [8] });
      s.hide(keyBox, hashBox, kh, line1, entFrame, entries, rowNum);
      tableFrame.set({ label: 'set · keys only' });
      slots.forEach((b, i) => {
        const e = slotEntry[i];
        const inSet = e >= 0 && SETKEYS.includes(KEYS[e]);
        b.set({ label: inSet ? `'${KEYS[e]}'` : '', tone: inSet ? 'teal' : 'muted', size: 15 });
      });
      setNote.show();
      result.set({ tone: 'green', size: 17, label: "'cat' in seen  →  True", sub: 'hash, jump, compare: no scanning' });
    });

    s.step('What to remember', 'A dict finds a key by arithmetic, not by searching: hash, jump, compare. That only works if a key can never change. In return, storing, looking up and testing membership take about the same time at any size.', () => {
      code.set({ hl: [] });
      tableFrame.set({ label: 'hash table · 8 slots' });
      slots.forEach((b) => b.set({ size: 17 }));
      setNote.hide();
      entFrame.show();
      fill(KEYS.length);
      hashOf(key);
      pointSlot(first);
      if (hit.path.length > 1) probe(first, last);
      if (found) { pointEntry(last, hit.entry); entries[hit.entry].tone('green').glow(); }
      result.set({ tone: found ? 'green' : 'rose', label: found ? `vocab['${key}']  →  ${hit.entry}` : `KeyError: '${key}'`, sub: `keys compared: ${compared} of ${KEYS.length}` });
    });
  },
};
