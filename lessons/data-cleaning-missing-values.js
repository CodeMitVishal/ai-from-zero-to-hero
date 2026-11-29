// Cleaning a ten-row export, then filling three missing incomes and measuring what the fill did.
// null = missing. Row 4 is an exact duplicate of row 3; row 1 has a lower-case city; row 7 has age 430.
const RAW = [
  { age: 25, income: 34, city: 'Leeds' },
  { age: 31, income: 38, city: 'leeds' },
  { age: 22, income: null, city: 'York' },
  { age: 44, income: 61, city: 'York' },
  { age: 44, income: 61, city: 'York' },
  { age: 52, income: null, city: 'Leeds' },
  { age: 29, income: 45, city: 'York' },
  { age: 430, income: 50, city: 'Leeds' },
  { age: 58, income: 74, city: 'Leeds' },
  { age: 61, income: null, city: 'York' },
];
const DUP = 4, CASE = 1, BAD = 7, BAD_FIX = 43;
const STRATEGIES = ['mean', 'median', 'regression on age', 'drop rows'];

const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const std = (a) => { const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)); }; // sample std, as pandas .std()
const median = (a) => { const b = [...a].sort((x, y) => x - y); const h = b.length / 2; return b.length % 2 ? b[Math.floor(h)] : (b[h - 1] + b[h]) / 2; };
const pearson = (x, y) => {
  const mx = mean(x), my = mean(y);
  const sxy = x.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0);
  return sxy / Math.sqrt(x.reduce((s, v) => s + (v - mx) ** 2, 0) * y.reduce((s, v) => s + (v - my) ** 2, 0));
};
const linefit = (x, y) => {
  const mx = mean(x), my = mean(y);
  const b = x.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0) / x.reduce((s, v) => s + (v - mx) ** 2, 0);
  return { a: my - b * mx, b };
};

export default {
  id: 'data-cleaning-missing-values',
  title: 'Cleaning and missing values',
  tagline: 'Fix what is wrong, decide what to do about what is absent, and measure what each choice does to the data.',

  mechanism: [
    {
      h: 'Cleaning is a set of checks',
      p: [
        'Real tables arrive with repeated rows, numbers stored as text, the same category spelt three ways, and values that cannot be true (an age of 430, a negative price). Each of these has a mechanical test: compare rows for equality, parse and check types, list the distinct values of a column, compare against a valid range.',
        'The order matters. Remove duplicates and repair obvious errors first, because every statistic you compute later, including the ones used to fill gaps, is distorted by them.',
      ],
    },
    {
      h: 'Why a value is missing decides what you may do',
      p: [
        'Statisticians separate three cases. Missing completely at random (MCAR): the gap has nothing to do with any value, for example a sensor that drops one reading in a hundred. Missing at random (MAR): the chance of a gap depends on columns you can see, for example older customers skip the income question. Missing not at random (MNAR): the chance depends on the missing value itself, for example high earners decline to state income.',
        'Dropping incomplete rows is safe in general only under MCAR. Under MAR, a fill that uses the other columns can correct the bias. Under MNAR no method working from the observed data alone can fully repair it, and the honest answer is to say so.',
      ],
    },
    {
      h: 'Ways to fill a gap',
      p: [
        'Statistic imputation replaces every gap in a column with one number: the mean, the median (safer when there are outliers) or the most frequent value. Model imputation predicts each gap from the row\'s other columns, using nearest neighbours or a regression, and can be repeated column by column until the fills settle.',
        'A single fill understates uncertainty. Every filled row sits exactly on the mean, or exactly on the regression line, so the column looks less varied or more predictable than it is. Adding a 0/1 "was missing" column keeps the fact of absence available to the model.',
      ],
      formula: 'mean fill:  x_missing ← mean(x_observed)        regression fill:  x_missing ← a + b · other_column',
    },
    {
      h: 'Imputation is fitted, like a model',
      p: [
        'The mean you fill with is a number learned from data. It must be learned from the training split only and then reused, unchanged, on validation, test and live rows. Computing it on the whole table lets information from the test rows into training, which is a form of leakage.',
      ],
    },
  ],

  toolsNote: 'Cleaning is mostly comparisons and group-bys; imputers are small models with fit and transform steps.',
  tools: [
    { name: 'pandas', kind: 'library', note: 'isna marks gaps, drop_duplicates compares whole rows, fillna writes a constant or a per-column statistic, and astype or to_numeric repairs types.' },
    { name: 'scikit-learn SimpleImputer', kind: 'transformer', note: 'fit stores one statistic per column (mean, median, most frequent or a constant); transform writes it into every gap. add_indicator=True appends the was-missing columns.' },
    { name: 'scikit-learn KNNImputer', kind: 'transformer', note: 'For each gap, finds the k rows closest on the columns both rows have, and averages their values for the missing column.' },
    { name: 'scikit-learn IterativeImputer', kind: 'transformer', note: 'Regresses each column with gaps on the others and cycles round the columns several times. It sits behind an explicit experimental import in scikit-learn at the time of writing.' },
    { name: 'Great Expectations · pandera', kind: 'validation', note: 'You declare rules such as "age is between 0 and 120" or "city is one of these values"; the tool checks every batch and fails the pipeline when a rule breaks.' },
    { name: 'OpenRefine', kind: 'desktop tool', note: 'Clusters near-identical text values (Leeds, leeds, LEEDS) by key-collision and edit-distance methods so they can be merged in one action.' },
    { name: 'Polars', kind: 'library', note: 'The same operations (is_null, fill_null, unique) on a columnar engine that runs in parallel.' },
  ],

  pipeline: {
    stages: ['Ingest', 'Explore', 'Clean & impute', 'Build features', 'Split & train', 'Evaluate'],
    active: 2,
    note: 'Cleaning rules can run on the whole table. Anything that learns a number from the data, such as the fill value, belongs inside the training pipeline so it is fitted after the split.',
  },

  pitfalls: [
    'Computing the fill value on all rows before splitting. The test rows have then influenced training. Fit the imputer on the training split and apply it to the rest.',
    'Mean imputation shrinks the column\'s variance and weakens its correlations, because every filled row sits at the centre.',
    'Dropping every incomplete row. If gaps are not completely random, the rows that survive are no longer representative, and you may throw away a large share of the data.',
    'Treating a placeholder as a value. Exports often encode missing as 0, −1, 999 or an empty string; find these before computing any statistic.',
    'Deleting outliers without checking them. An impossible value is an error; an unusual one may be the most informative row in the table.',
  ],

  takeaways: [
    'Clean first: duplicates, types, inconsistent categories and impossible values each have a simple mechanical test.',
    'How to treat a gap depends on why it is missing: MCAR, MAR or MNAR.',
    'Every fill changes the data. Check the spread and the correlations before and after.',
    'An imputer is fitted on training data only, then applied everywhere else.',
  ],

  sources: [
    { title: 'scikit-learn user guide: Imputation of missing values', url: 'https://scikit-learn.org/stable/modules/impute.html' },
    { title: 'pandas user guide: Working with missing data', url: 'https://pandas.pydata.org/docs/user_guide/missing_data.html' },
    { title: 'Rubin, "Inference and missing data", Biometrika (1976)', url: 'https://doi.org/10.1093/biomet/63.3.581' },
    { title: 'van Buuren, "Flexible Imputation of Missing Data" (2nd ed., 2018)', url: 'https://stefvanbuuren.name/fimd/' },
  ],

  build(s) {
    const strategy = s.select('strategy', { label: 'How to fill the gaps', options: STRATEGIES, value: 'mean' });
    const drop = strategy === 'drop rows';

    // ---- the real arithmetic, on the cleaned table (duplicate removed, age fixed)
    const clean = RAW.filter((_, i) => i !== DUP).map((r) => ({ ...r, age: r.age === 430 ? BAD_FIX : r.age }));
    const obs = clean.filter((r) => r.income != null);
    const miss = clean.filter((r) => r.income == null);
    const ox = obs.map((r) => r.age), oy = obs.map((r) => r.income);
    const fit0 = linefit(ox, oy);
    const mu = mean(oy), med = median(oy);
    const fillFor = (age) => (strategy === 'mean' ? mu : strategy === 'median' ? med : fit0.a + fit0.b * age);
    const filled = drop ? obs : clean.map((r) => ({ ...r, income: r.income ?? fillFor(r.age) }));
    const fx = filled.map((r) => r.age), fy = filled.map((r) => r.income);
    const sd0 = std(oy), sd1 = std(fy), r0 = pearson(ox, oy), r1 = pearson(fx, fy);
    const fit1 = linefit(fx, fy);
    const fillText = strategy === 'mean' ? `the mean, ${mu.toFixed(1)}` : strategy === 'median' ? `the median, ${med.toFixed(1)}` : 'a value predicted from age';

    // ---- table (left)
    const COLX = [76, 172, 268, 364], ROW0 = 90, PITCH = 40;
    const heads = ['age', 'income k', 'city', 'was missing'].map((t, c) => s.text({ x: COLX[c], y: 50, text: t, size: 14, weight: 600, tone: 'muted', opacity: c === 3 ? 0 : 1 }));
    const cells = RAW.map((r, i) => [
      s.box({ x: COLX[0], y: ROW0 + i * PITCH, w: 88, h: 34, radius: 9, label: String(r.age), tone: 'ink' }),
      s.box({ x: COLX[1], y: ROW0 + i * PITCH, w: 88, h: 34, radius: 9, label: r.income == null ? '?' : String(r.income), tone: 'ink' }),
      s.box({ x: COLX[2], y: ROW0 + i * PITCH, w: 88, h: 34, radius: 9, label: r.city, tone: 'ink' }),
      s.box({ x: COLX[3], y: ROW0 + i * PITCH, w: 88, h: 34, radius: 9, label: r.income == null ? '1' : '0', tone: r.income == null ? 'amber' : 'ink', opacity: 0 }),
    ]);
    const missRows = RAW.map((r, i) => i).filter((i) => RAW[i].income == null);
    const code = s.code({
      x: 220, y: 492, w: 400, size: 13, title: 'fit on training rows, reuse everywhere', opacity: 0,
      lines: drop
        ? ['train = train.dropna(subset=["income"])', '# rows with gaps still arrive in production:', '# decide what the model does with them']
        : strategy === 'regression on age'
          ? ['imp = IterativeImputer()', 'imp.fit(X_train)       # learns the line', 'X_test = imp.transform(X_test)']
          : [`imp = SimpleImputer(strategy="${strategy}")`, `imp.fit(X_train)       # learns ${(strategy === 'mean' ? mu : med).toFixed(1)}`, 'X_test = imp.transform(X_test)'],
    });

    // ---- scatter (right)
    const XR = [16, 68], YR = [20, 90];
    const obsPts = (o = 1) => obs.map((r) => ({ x: r.age, y: r.income, tone: 'blue', r: 7, opacity: o }));
    const impPts = (o) => miss.map((r) => ({ x: r.age, y: drop ? mu : fillFor(r.age), tone: 'amber', r: 8, opacity: drop ? 0 : o }));
    const gapLines = (o) => miss.map((r) => ({ x1: r.age, y1: YR[0], x2: r.age, y2: YR[1], tone: 'amber', width: 2, dashed: true, opacity: o }));
    const trend = (f, tone, o, dashed) => ({ x1: XR[0], y1: f.a + f.b * XR[0], x2: XR[1], y2: f.a + f.b * XR[1], tone, width: 2.5, dashed, opacity: o });
    const plot = s.plot({
      x: 705, y: 222, w: 530, h: 400, xRange: XR, yRange: YR, xLabel: 'age', yLabel: 'income (thousands)', title: 'income against age · cleaned rows', opacity: 0,
      points: [...obsPts(), ...impPts(0)],
      lines: [...gapLines(0), trend(fit0, 'blue', 0, true), trend(fit0, 'amber', 0, false)],
    });
    const setPlot = ({ imp = 0, gaps = 0, t0 = 0, t1 = 0 }) => plot.set({
      points: [...obsPts(), ...impPts(imp)],
      lines: [...gapLines(gaps), trend(fit0, 'blue', t0, true), trend(drop ? fit0 : fit1, 'amber', t1, false)],
    });
    const statSd = s.text({ x: 450, y: 458, anchor: 'start', size: 17, mono: true, text: '', opacity: 0 });
    const statR = s.text({ x: 450, y: 492, anchor: 'start', size: 17, mono: true, text: '', opacity: 0 });
    const note = s.text({ x: 450, y: 528, anchor: 'start', size: 15, tone: 'muted', text: '', opacity: 0 });
    const checks = [
      ['Duplicates', 'compare whole rows for equality'],
      ['Inconsistent categories', 'list the distinct values of the column'],
      ['Impossible values', 'test each value against a valid range'],
      ['Missing values', 'count the blanks, then ask why they are blank'],
    ].map(([label, sub], i) => s.box({ x: 705, y: 96 + i * 104, w: 470, h: 80, label, sub, size: 19, tone: 'ink', variant: 'outline' }));

    s.step('A raw export', 'Ten customer rows with age, income in thousands and city. Before any model sees them, each column is checked for rows that repeat, values that cannot be right, and values that are not there.', () => {});

    s.step('Remove exact duplicates', 'Rows 4 and 5 are identical in every column: the same record exported twice. Counting it twice would give that customer double weight in every average, so one copy goes.', () => {
      checks[0].set({ tone: 'amber', variant: 'soft' }).glow();
      cells[DUP - 1].forEach((c) => c.tone('rose'));
      cells[DUP].forEach((c) => c.tone('rose').glow());
    });

    s.step('Unify categories', 'Listing the distinct cities shows three values: Leeds, leeds and York. A computer treats the first two as different places. Normalising the text merges them back into one category.', () => {
      cells[DUP - 1].forEach((c) => c.tone('ink'));
      cells[DUP].forEach((c) => c.hide().glow(false));
      for (let i = DUP + 1; i < RAW.length; i++) cells[i].forEach((c) => c.moveBy(0, -PITCH));
      checks[0].set({ tone: 'green' }).glow(false);
      checks[1].set({ tone: 'amber', variant: 'soft' }).glow();
      cells[CASE][2].set({ label: 'Leeds', tone: 'green' }).pulse();
    });

    s.step('Catch impossible values', `An age of 430 fails a simple range check. The paper form says ${BAD_FIX}, so it was a typing slip and can be corrected. When the true value cannot be recovered, mark it missing instead of guessing.`, () => {
      cells[CASE][2].tone('ink');
      checks[1].set({ tone: 'green' }).glow(false);
      checks[2].set({ tone: 'amber', variant: 'soft' }).glow();
      cells[BAD][0].set({ label: String(BAD_FIX), tone: 'green' }).pulse();
    });

    s.step('Find the gaps', `Three of the nine remaining rows have no income. The chart shows the ${obs.length} complete rows: income rises with age, with correlation r = ${r0.toFixed(2)} and standard deviation ${sd0.toFixed(1)}.`, () => {
      cells[BAD][0].tone('ink');
      s.hide(checks);
      missRows.forEach((i) => cells[i][1].tone('amber').glow());
      plot.show();
      statSd.set({ opacity: 1, text: `std of income   ${sd0.toFixed(1)}` });
      statR.set({ opacity: 1, text: `r with age      ${r0.toFixed(2)}` });
    });

    s.step('Ask why they are missing', 'We know these three ages but not their incomes. If gaps are unrelated to anything, dropping rows is safe. If they depend on age, or on income itself, the complete rows alone give a biased picture.', () => {
      setPlot({ gaps: 1 });
      note.set({ opacity: 1, text: `gaps at ages ${miss.map((r) => r.age).join(', ')}: the youngest and two of the three oldest` });
    });

    s.step(drop ? 'Drop the rows' : `Fill with the ${strategy === 'regression on age' ? 'regression' : strategy}`, drop
      ? `Dropping keeps only the ${obs.length} complete rows. Nothing is invented, but a third of the data is gone, and here the lost rows are the youngest customer and two of the three oldest.`
      : strategy === 'regression on age'
        ? `Fit a line to the complete rows, income = ${fit0.a.toFixed(1)} + ${fit0.b.toFixed(2)} × age, and read each missing income off it: ${miss.map((r) => fillFor(r.age).toFixed(1)).join(', ')}.`
        : `Every gap gets ${fillText}, computed from the ${obs.length} observed incomes. The three filled rows land on one horizontal line, whatever their age.`, () => {
      missRows.forEach((i) => {
        cells[i][1].glow(false);
        if (drop) cells[i].forEach((c) => c.set({ opacity: 0.22 }));
        else cells[i][1].set({ label: fillFor(RAW[i].age).toFixed(1) });
      });
      setPlot({ imp: 1, gaps: drop ? 0.5 : 0 });
      note.set({ text: drop ? `${clean.length} rows before, ${obs.length} after` : `amber points are filled values, not measurements` });
    });

    s.step('Check the spread', drop
      ? `The standard deviation of the surviving rows is unchanged at ${sd0.toFixed(1)}, because nothing was added. The cost is hidden: the table now covers ages ${Math.min(...ox)} to ${Math.max(...ox)} instead of ${Math.min(...clean.map((r) => r.age))} to ${Math.max(...clean.map((r) => r.age))}.`
      : `Standard deviation of income went from ${sd0.toFixed(1)} to ${sd1.toFixed(1)}. ${sd1 < sd0 ? 'Filled values sit near the centre and add no spread of their own, so the column now looks less varied than the real incomes are.' : 'These fills reach beyond the observed range because the missing ages do, so the spread grew.'}`, () => {
      statSd.set({ text: `std of income   ${sd0.toFixed(1)} → ${sd1.toFixed(1)}`, tone: Math.abs(sd1 - sd0) > 0.05 ? 'rose' : 'ink' }).pulse();
    });

    s.step('Check the relationships', drop
      ? `The correlation with age is also unchanged, r = ${r0.toFixed(2)}. Dropping is honest about what was measured, and silent about who was removed.`
      : `Correlation with age went from ${r0.toFixed(2)} to ${r1.toFixed(2)}. ${r1 < r0 ? 'Filled rows ignore age, so they pull the trend line flat and weaken a real relationship.' : 'Filled rows sit exactly on the line, with none of the scatter real incomes have, so the relationship looks stronger than it is.'}`, () => {
      setPlot({ imp: 1, gaps: drop ? 0.5 : 0, t0: 1, t1: drop ? 0 : 1 });
      statR.set({ text: `r with age      ${r0.toFixed(2)} → ${r1.toFixed(2)}`, tone: Math.abs(r1 - r0) > 0.005 ? 'rose' : 'ink' }).pulse();
      note.set({ text: drop ? 'dashed: trend of the complete rows' : 'dashed: trend before the fill · solid: after' });
    });

    s.step('Keep a missing flag', drop
      ? 'Had the rows been kept and filled, a 0/1 column recording which incomes were absent would let a model learn whether missingness itself predicts the outcome.'
      : 'A 0/1 column records which incomes were filled. The model can then treat those rows differently, and can learn from the fact that the value was absent, which is often informative in itself.', () => {
      heads[3].show();
      cells.forEach((row, i) => { if (i !== DUP) row[3].set({ opacity: drop && RAW[i].income == null ? 0.22 : 1 }); });
    });

    s.step('Learn it on training rows', drop
      ? 'Whatever rule you choose is part of the model. Rows with gaps will still arrive in production, so the pipeline needs a decision for them that was made using training data only.'
      : `The fill ${strategy === 'regression on age' ? 'line' : 'value'} is learned from data, so it is fitted on the training split only and reused unchanged on validation, test and live rows. Fitting it on everything leaks test information into training.`, () => {
      code.set({ opacity: 1, hl: [1] });
      note.set({ text: 'clean first, then fill, then check what the fill changed' });
    });
  },
};
