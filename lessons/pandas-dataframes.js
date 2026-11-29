// pandas DataFrames: one small table, a column selection, a boolean mask, then groupby as
// split, apply, combine. Every number on screen is computed from ROWS below.
const ROWS = [
  { city: 'Leeds', product: 'tea', amount: 12 },
  { city: 'York', product: 'coffee', amount: 20 },
  { city: 'Leeds', product: 'coffee', amount: 16 },
  { city: 'Bath', product: 'tea', amount: 9 },
  { city: 'York', product: 'tea', amount: 15 },
  { city: 'Leeds', product: 'tea', amount: 6 },
  { city: 'Bath', product: 'coffee', amount: 24 },
  { city: 'York', product: 'coffee', amount: 10 },
];
const THRESHOLD = 10;
const COLS = ['city', 'product', 'amount'];
const AGG = {
  mean: { fn: (v) => v.reduce((a, b) => a + b, 0) / v.length, fmt: (x) => x.toFixed(1), work: (v, r) => `(${v.join(' + ')}) ÷ ${v.length} = ${r}` },
  sum: { fn: (v) => v.reduce((a, b) => a + b, 0), fmt: (x) => String(x), work: (v, r) => `${v.join(' + ')} = ${r}` },
  count: { fn: (v) => v.length, fmt: (x) => String(x), work: (v, r) => `${v.length} value${v.length > 1 ? 's' : ''}, so ${r}` },
};
const GROUP_TONES = ['teal', 'violet', 'blue'];

export default {
  id: 'pandas-dataframes',
  title: 'pandas DataFrames',
  tagline: 'Tables with labels: select a column, filter rows with a mask, then split, apply and combine with groupby.',

  mechanism: [
    {
      h: 'A table made of labelled columns',
      p: [
        'A DataFrame is a table held in memory. It is best pictured as a set of columns standing side by side. Each column has a name, holds one kind of data (whole numbers, decimals, text, dates), and is stored as a typed array, the same idea as a NumPy array. That is why arithmetic on a whole column is fast.',
        'All the columns share one index: a label for every row, shown on the left. By default the labels are 0, 1, 2 and so on, but they can be dates or names. A single column taken on its own is called a Series, and it carries the index with it, so each value still knows which row it belongs to. When two Series are combined, pandas matches them by label, not by position.',
      ],
    },
    {
      h: 'Selecting and filtering',
      p: [
        'df["amount"] returns one column as a Series. Comparing it with a number, df["amount"] >= 10, compares every value at once and returns a Series of True and False with the same index. This is called a boolean mask.',
        'Passing the mask back, df[mask], keeps the rows where it is True and returns a new table. The surviving rows keep their original index labels, which is why a filtered table can have labels 0, 1, 2, 4. Conditions are combined with & (and), | (or) and ~ (not), each condition in its own parentheses.',
      ],
    },
    {
      h: 'groupby is split, apply, combine',
      p: [
        'Many questions have the form "for each something, what is the something else": for each city, the average sale; for each class label, the number of examples. groupby answers them in three steps.',
        'Split: the rows are sorted into groups, one per distinct value of the key column. Apply: a calculation, such as mean, sum or count, runs on each group on its own. Combine: the one result per group is assembled into a new, smaller table whose index is the group key, in sorted order. Calling groupby alone does only the bookkeeping for the split; the work happens when you ask for an aggregate.',
      ],
      formula: 'big.groupby("city")["amount"].mean()      split by city → mean of each group → one row per city',
    },
    {
      h: 'Why this is the daily tool of AI work',
      p: [
        'Before any model is trained, someone has to look at the data. How many examples per label? Which rows have missing values? Does the model score differently for each customer segment? Each of these is a select, a filter or a groupby.',
        'When the table is clean, its numeric columns are handed to a model as arrays with df.to_numpy(). Aggregates treat missing values with care: mean and sum skip them, and count reports how many values are actually present.',
      ],
    },
  ],

  toolsNote: 'Split, apply, combine is the same operation as GROUP BY in SQL. These tools all perform it; they differ in where the data lives and how the work is scheduled.',
  tools: [
    { name: 'pandas', kind: 'dataframe library', note: 'Holds each column as a typed array in memory. groupby gives every row a group number, then runs a compiled loop that accumulates the aggregate for each group number.' },
    { name: 'Polars', kind: 'dataframe library', note: 'Same table model, written in Rust on the Arrow column format. It can read your whole chain of steps first, reorder them to do less work, and spread the groups across processor cores.' },
    { name: 'DuckDB', kind: 'in-process database', note: 'Runs SQL, including GROUP BY, directly on DataFrames or on Parquet and CSV files, reading only the columns the query needs.' },
    { name: 'Apache Arrow / Parquet', kind: 'data formats', note: 'Arrow is a standard layout for typed columns in memory, so libraries can pass tables to each other without converting. Parquet is the matching file format, stored column by column and compressed.' },
    { name: 'Hugging Face Datasets', kind: 'dataset library', note: 'Stores training data as Arrow tables read straight from disk, with filter and map operations, and converts to or from a pandas DataFrame in one call.' },
    { name: 'scikit-learn', kind: 'machine-learning library', note: 'Accepts a DataFrame as input and can pick columns by name, for example to scale the numeric ones and encode the text ones before fitting a model.' },
  ],

  pipeline: {
    stages: ['Read CSV or Parquet', 'Inspect and clean', 'Filter rows', 'Group and aggregate', 'Build features', 'Arrays to the model'],
    active: 3,
    note: 'pandas sits between raw files and the model. Counting examples per label, averaging a metric per segment and building per-customer features are all groupby calls, run before training and again when evaluating results.',
  },

  pitfalls: [
    'Joining conditions with the words and / or. On whole columns you must use & and | with parentheses: (df["amount"] >= 10) & (df["city"] == "York").',
    'Forgetting that a filtered table keeps its old labels. After a filter, the row labelled 4 may be the fourth row. Use .iloc for position, .loc for label, or reset_index(drop=True) to renumber.',
    'Trying to change the original through a filtered copy: df[mask]["amount"] = 0 does not modify df. Write df.loc[mask, "amount"] = 0 instead.',
    'Looping over rows with iterrows to compute something a column expression or a groupby can do. The loop runs in the interpreter, one row at a time.',
    'Reading a group mean without its count. An average over one row looks as solid as an average over a thousand; ask for both.',
  ],

  takeaways: [
    'A DataFrame is a set of named, typed columns that share one index of row labels.',
    'A comparison on a column gives a boolean mask; df[mask] keeps the True rows and their labels.',
    'groupby splits rows by a key, applies a calculation to each group, and combines one result per group into a new table.',
    'Change the key or the calculation and the same three steps answer a different question.',
  ],

  sources: [
    { title: 'pandas user guide: Group by: split-apply-combine', url: 'https://pandas.pydata.org/docs/user_guide/groupby.html' },
    { title: 'pandas user guide: Intro to data structures', url: 'https://pandas.pydata.org/docs/user_guide/dsintro.html' },
    { title: 'pandas user guide: Indexing and selecting data (Boolean indexing)', url: 'https://pandas.pydata.org/docs/user_guide/indexing.html#boolean-indexing' },
  ],

  build(s) {
    const key = s.select('key', { label: 'Group by', options: ['city', 'product'], value: 'city' });
    const aggName = s.select('agg', { label: 'Calculation per group', options: ['mean', 'sum', 'count'], value: 'mean' });
    const agg = AGG[aggName];

    // ---- the real computation
    const mask = ROWS.map((r) => r.amount >= THRESHOLD);
    const kept = ROWS.map((_, i) => i).filter((i) => mask[i]);              // original index labels that survive
    const names = [...new Set(kept.map((i) => ROWS[i][key]))].sort();        // groupby sorts the keys
    const groups = names.map((name) => {
      const idx = kept.filter((i) => ROWS[i][key] === name);
      const vals = idx.map((i) => ROWS[i].amount);
      const out = agg.fn(vals);
      return { name, idx, vals, out, text: agg.fmt(out) };
    });
    const G = groups.length;
    const groupOf = (i) => groups.findIndex((g) => g.idx.includes(i));

    // ---- geometry
    const RH = 36, CH = 30;
    const L = { idx: 40, city: 98, product: 184, amount: 261 };              // df, on the left
    const M = { idx: 420, city: 478, product: 564, amount: 641 };            // big and its groups, in the middle
    const CW = { city: 80, product: 80, amount: 62 };
    const rowY = (j) => 96 + RH * j;
    const makeRow = (i, P, y, opacity) => ({
      idx: s.text({ x: P.idx, y, text: String(i), size: 14, mono: true, tone: 'muted', opacity }),
      city: s.box({ x: P.city, y, w: CW.city, h: CH, label: ROWS[i].city, mono: true, size: 14, radius: 7, tone: 'ink', opacity }),
      product: s.box({ x: P.product, y, w: CW.product, h: CH, label: ROWS[i].product, mono: true, size: 14, radius: 7, tone: 'ink', opacity }),
      amount: s.box({ x: P.amount, y, w: CW.amount, h: CH, label: String(ROWS[i].amount), mono: true, size: 14, radius: 7, tone: 'blue', opacity }),
    });
    const cells = (row) => [row.idx, row.city, row.product, row.amount];
    const header = (P, opacity) => COLS.map((c) => s.box({ x: P[c], y: 58, w: CW[c], h: 28, label: c, mono: true, size: 13, radius: 7, tone: 'ink', variant: 'outline', opacity }));

    // ---- left: df and the code
    s.frame({ x: 162, y: 197, w: 284, h: 366, label: 'df · a DataFrame', tone: 'blue' });
    const idxHdr = s.text({ x: 40, y: 58, text: 'index', size: 13, tone: 'muted' });
    const dfHdr = header(L, 1);
    const df = ROWS.map((_, i) => makeRow(i, L, rowY(i), 1));
    const maskHdr = s.text({ x: 340, y: 58, text: 'mask', size: 13, mono: true, tone: 'amber', opacity: 0 });
    const maskCells = ROWS.map((_, i) => s.box({ x: 340, y: rowY(i), w: 60, h: CH, label: mask[i] ? 'True' : 'False', mono: true, size: 13, radius: 7, tone: mask[i] ? 'green' : 'muted', opacity: 0 }));
    const code = s.code({
      x: 190, y: 464, w: 340, title: 'the question, in pandas',
      lines: ['df["amount"]', `mask = df["amount"] >= ${THRESHOLD}`, 'big = df[mask]', `g = big.groupby("${key}")`, `out = g["amount"].${aggName}()`],
    });

    // ---- middle: big, then its groups. Group frames are laid out top to bottom.
    const layout = [];
    let y = 20;
    groups.forEach((g) => { const h = 34 + RH * g.idx.length; layout.push({ top: y, h, cy: y + h / 2 }); y += h + 12; });
    const bigH = 96 + RH * (kept.length - 1) + CH / 2 + 12 - 14;
    const frames = [0, 1, 2].map((k) => s.frame({ x: 548, y: k === 0 ? 14 + bigH / 2 : 200, w: 292, h: k === 0 ? bigH : 80, label: k === 0 ? 'big = df[mask]' : '', tone: k === 0 ? 'blue' : GROUP_TONES[k], opacity: 0 }));
    const bigHdr = header(M, 0);
    const big = ROWS.map((_, i) => makeRow(i, M, rowY(Math.max(0, kept.indexOf(i))), 0));

    // ---- right: one result per group, then the combined table
    const vals = [0, 1, 2].map((k) => s.box({ x: 800, y: k < G ? layout[k].cy : 200, w: 130, h: 54, label: k < G ? groups[k].text : '', sub: k < G ? `${aggName} of ${groups[k].idx.length} row${groups[k].idx.length > 1 ? 's' : ''}` : '', mono: true, size: 18, tone: 'green', opacity: 0 }));
    const arrows = [0, 1, 2].map((k) => s.arrow({ from: frames[k], to: vals[k], fromSide: 'right', toSide: 'left', tone: 'green', opacity: 0, progress: 0 }));
    const work = s.text({ x: 548, y: 456, text: groups.map((g) => `${g.name}: ${agg.work(g.vals, g.text)}`).join('\n'), size: 13, mono: true, tone: 'ink', opacity: 0 });
    const outFrame = s.frame({ x: 838, y: 466, w: 244, h: 156, label: `out · index is ${key}`, tone: 'green', opacity: 0 });
    const outKeys = [0, 1, 2].map((k) => s.box({ x: 786, y: 430 + 38 * k, w: 92, h: 32, label: k < G ? groups[k].name : '', mono: true, size: 14, radius: 7, tone: GROUP_TONES[k], opacity: 0 }));
    const outVals = [0, 1, 2].map((k) => s.box({ x: 888, y: 430 + 38 * k, w: 92, h: 32, label: k < G ? groups[k].text : '', mono: true, size: 14, radius: 7, tone: 'green', opacity: 0 }));
    const combine = s.arrow({ from: { x: 880, y: G ? layout[G - 1].cy + 6 : 200 }, to: { x: 930, y: 386 }, bend: -36, tone: 'green', label: 'combine', opacity: 0, progress: 0 });

    // ---- callouts that name the parts of the table in the first steps
    const NOTE_Y = [58, rowY(3), rowY(6)];
    const notes = [
      'column names',
      'one row, one sale: its label, 3, is on the left (the index)',
      'one column holds one kind of data: here whole numbers',
    ].map((text, k) => s.text({ x: 452, y: NOTE_Y[k], text, size: 16, tone: 'ink', anchor: 'start' }));
    const noteArrows = notes.map((_, k) => s.arrow({ from: { x: 444, y: NOTE_Y[k] }, to: { x: 310, y: NOTE_Y[k] }, tone: 'muted', width: 1.5 }));

    const g0 = groups.reduce((a, b) => (b.idx.length > a.idx.length ? b : a));   // the largest group makes the clearest example
    const example = `${g0.name}: ${agg.work(g0.vals, g0.text)}`;

    s.step('A table with labels', `A DataFrame is a table. Each column has a name and holds one kind of data. Each row has a label on the left, called the index. Here: ${ROWS.length} sales, with a city, a product and an amount.`, () => {
      dfHdr.forEach((h) => h.pulse());
      code.set({ hl: [] });
    });

    s.step('One column is a Series', `df["amount"] pulls out one column. On its own it is called a Series: the ${ROWS.length} values together with the same index labels 0 to ${ROWS.length - 1}, so every value still knows its row.`, () => {
      code.set({ hl: [0] });
      s.hide(notes[0], notes[2], noteArrows[0], noteArrows[2]);
      notes[1].set({ text: 'a Series: the values of one column, plus the index', tone: 'amber' });
      noteArrows[1].set({ tone: 'amber' });
      df.forEach((r) => { r.city.dim(); r.product.dim(); r.amount.tone('amber'); });
      dfHdr[0].dim(); dfHdr[1].dim(); dfHdr[2].tone('amber');
    });

    s.step('Test every value at once', `Comparing the column with ${THRESHOLD} tests all ${ROWS.length} values in one go and returns a column of True and False with the same index. This is a boolean mask. Here ${kept.length} values are True.`, () => {
      code.set({ hl: [1] });
      maskHdr.show();
      maskCells.forEach((m) => m.show());
      notes[1].set({ text: `a mask: True where amount >= ${THRESHOLD}` });
      noteArrows[1].set({ to: { x: 378, y: NOTE_Y[1] } });
    });

    s.step('Keep the True rows', `df[mask] builds a new table from the rows where the mask is True. ${kept.length} rows remain, and they keep their original labels (${kept.join(', ')}). df itself is unchanged.`, () => {
      code.set({ hl: [2] });
      s.hide(notes[1], noteArrows[1]);
      df.forEach((r, i) => {
        r.city.dim(false); r.product.dim(false); r.amount.tone('blue');
        if (!mask[i]) cells(r).forEach((c) => c.set({ opacity: 0.3 }));
      });
      dfHdr.forEach((h) => h.set({ tone: 'ink' }).dim(false));
      frames[0].show();
      bigHdr.forEach((h) => h.show());
      kept.forEach((i) => cells(big[i]).forEach((c) => c.show()));
    });

    s.step('Choose a key to group by', `groupby("${key}") looks down the ${key} column of big and finds ${G} distinct values: ${names.join(', ')}. Each one will become a group.`, () => {
      code.set({ hl: [3] });
      kept.forEach((i) => big[i][key].tone(GROUP_TONES[groupOf(i)]).glow());
      bigHdr[COLS.indexOf(key)].tone('amber');
    });

    s.step('Split', 'Split: the rows are sorted into one pile per key value. Nothing has been calculated yet. A group is only a note of which rows belong together.', () => {
      bigHdr.forEach((h) => h.hide());
      groups.forEach((g, k) => {
        frames[k].set({ opacity: 1, y: layout[k].cy, h: layout[k].h, label: `${key} = ${g.name}`, tone: GROUP_TONES[k] });
        g.idx.forEach((i, r) => cells(big[i]).forEach((c) => c.set({ y: layout[k].top + 34 + RH * r + CH / 2 - 12 })));
      });
      kept.forEach((i) => big[i][key].glow(false));
    });

    s.step('Apply', `Apply: the same calculation, ${aggName}, runs on the amount column of each group separately. ${example}.`, () => {
      code.set({ hl: [4] });
      kept.forEach((i) => big[i].amount.tone('amber'));
      groups.forEach((_, k) => { vals[k].show().pulse(); arrows[k].set({ opacity: 1, progress: 1 }); });
      work.show();
    });

    s.step('Combine', `Combine: the ${G} results are stacked into a new, smaller table. Its index is now the group key, in sorted order, so out["${g0.name}"] is ${g0.text}.`, () => {
      kept.forEach((i) => big[i].amount.tone('blue'));
      outFrame.show();
      groups.forEach((_, k) => { outKeys[k].show(); outVals[k].show(); });
      combine.set({ opacity: 1, progress: 1 });
    });

    s.step('Split, apply, combine', 'Select a column, filter with a mask, then split, apply, combine. Change the group key or the calculation above: the three steps stay the same, only the piles and the numbers change.', () => {
      code.set({ hl: [3, 4] });
      maskCells.forEach((m) => m.set({ opacity: 0.35 }));
      maskHdr.set({ opacity: 0.35 });
      groups.forEach((_, k) => outVals[k].glow());
    });
  },
};
