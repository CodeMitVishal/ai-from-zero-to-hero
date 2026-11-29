// Exploratory data analysis: one column summarised and drawn four ways, then Anscombe's quartet for two columns.
const BASE = [12, 15, 15, 18, 20, 21, 22, 24, 25, 27, 30];   // delivery times in minutes; one more comes from the slider
// Anscombe (1973), "Graphs in Statistical Analysis"
const XA = [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5];
const QUARTET = {
  I: { x: XA, y: [8.04, 6.95, 7.58, 8.81, 8.33, 9.96, 7.24, 4.26, 10.84, 4.82, 5.68] },
  II: { x: XA, y: [9.14, 8.14, 8.74, 8.77, 9.26, 8.10, 6.13, 3.10, 9.13, 7.26, 4.74] },
  III: { x: XA, y: [7.46, 6.77, 12.74, 7.11, 7.81, 8.84, 6.08, 5.39, 8.15, 6.42, 5.73] },
  IV: { x: [8, 8, 8, 8, 8, 8, 8, 19, 8, 8, 8], y: [6.58, 5.76, 7.71, 8.84, 8.47, 7.04, 5.25, 12.50, 5.56, 7.91, 6.89] },
};
const SHAPE = { I: 'a straight trend with noise', II: 'a smooth curve, not a line', III: 'a perfect line plus one outlier', IV: 'no trend at all, except one far point' };

const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const variance = (a) => { const m = mean(a); return a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1); };   // sample variance (n − 1), as pandas does
const sd = (a) => Math.sqrt(variance(a));
const quantile = (sorted, q) => {            // linear interpolation between neighbours: the pandas and NumPy default
  const pos = (sorted.length - 1) * q, lo = Math.floor(pos), hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
};
const pearson = (x, y) => {
  const mx = mean(x), my = mean(y);
  const cov = x.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0) / (x.length - 1);
  return { cov, r: cov / (sd(x) * sd(y)), slope: cov / variance(x), mx, my };
};
const f2 = (v) => v.toFixed(2);
const g = (v, d = 1) => String(Number(v.toFixed(d)));

export default {
  id: 'eda-descriptive-stats',
  title: 'Exploratory data analysis',
  tagline: 'Before you model, look: summarise each column, draw its shape, and plot relationships. The picture catches what the summary hides.',

  mechanism: [
    {
      h: 'Summarise each column',
      p: [
        'Start with a handful of numbers per column: how many values there are and how many are missing, where the centre is, and how spread out the values are. The mean is the arithmetic average. The median is the middle value after sorting.',
        'The two centres answer different questions. The mean uses every value, so one extreme value moves it. The median depends only on order, so it stays put. When they disagree noticeably, the distribution is skewed or contains outliers, and that disagreement is itself a finding.',
      ],
      formula: 'mean = Σxᵢ / n        sample standard deviation s = √( Σ(xᵢ − mean)² / (n − 1) )',
    },
    {
      h: 'Quartiles and the box plot',
      p: [
        'Quartiles cut the sorted values into four equal parts: a quarter of the data lies below Q1, half below the median, three quarters below Q3. The interquartile range, IQR = Q3 − Q1, is the width of the middle half and is not affected by extremes.',
        'A box plot draws exactly these: a box from Q1 to Q3, a line at the median, and whiskers out to the furthest values that lie within 1.5 × IQR of the box. Values beyond that are drawn individually as suspected outliers.',
      ],
      formula: 'fences:  Q1 − 1.5·IQR   and   Q3 + 1.5·IQR',
    },
    {
      h: 'Histograms show shape',
      p: [
        'A histogram divides the range into bins and counts how many values fall in each. It shows what no single number can: whether the data has one peak or two, whether it is symmetric or has a long tail, whether there are gaps or impossible values.',
        'Bin width is a choice. Too wide and structure is smoothed away; too narrow and you see noise. Try more than one.',
      ],
    },
    {
      h: 'Relationships: scatter plots and correlation',
      p: [
        'For two numeric columns, plot one against the other. Pearson\'s correlation coefficient r condenses the plot to one number between −1 and 1: the covariance of the two columns divided by the product of their standard deviations. It measures how closely the points follow a straight line.',
        'That is all it measures. A strong curved relationship can have r near 0, a single outlier can create or destroy a correlation, and r says nothing about cause. Anscombe\'s quartet makes the point with four datasets that share almost identical means, variances, correlation and fitted line, and look nothing alike.',
      ],
      formula: 'r = cov(X, Y) / (s_X · s_Y)        −1 ≤ r ≤ 1',
    },
  ],

  toolsNote: 'EDA tools compute the same few statistics and draw the same few charts. The skill is in reading them.',
  tools: [
    { name: 'pandas', kind: 'library', note: 'df.describe() returns count, mean, sample standard deviation, min, the 25%, 50% and 75% quantiles and max for each numeric column. value_counts() tallies categories; isna().mean() gives the share missing.' },
    { name: 'Matplotlib / seaborn', kind: 'plotting', note: 'seaborn\'s histplot bins and counts, boxplot computes quartiles and 1.5 × IQR whiskers, scatterplot and pairplot draw relationships. All of them render through Matplotlib.' },
    { name: 'Plotly', kind: 'plotting', note: 'The same charts as interactive graphics: hover to read exact values, zoom into a suspicious cluster.' },
    { name: 'fg-data-profiling (formerly ydata-profiling)', kind: 'automated report', note: 'One call produces an HTML report with per-column statistics, histograms, missing-value patterns, correlations and warnings such as high cardinality or constant columns.' },
    { name: 'Tableau / Power BI', kind: 'BI tool', note: 'Drag-and-drop aggregation and charting on top of a database connection, for exploring with people who do not write code.' },
  ],

  pipeline: {
    stages: ['Collect data', 'Explore (EDA)', 'Clean', 'Engineer features', 'Model', 'Evaluate'],
    active: 1,
    note: 'EDA produces no model. Its output is a list: data-quality problems to fix, features worth trying and hypotheses to test. Skipping it moves those discoveries to after deployment.',
  },

  pitfalls: [
    'Reporting a mean for skewed data. Incomes, waiting times and order values have long tails; the median describes the typical case better.',
    'Treating r near 0 as "no relationship". Pearson\'s r only detects straight-line association. Plot the points.',
    'Reading correlation as causation. Two columns can move together because a third drives both.',
    'Deleting outliers automatically. An extreme value may be a typing error or the most important record in the table. Find out which before removing it.',
    'Exploring the test set. Insights from held-out data leak into your modelling decisions. Explore the training portion.',
  ],

  takeaways: [
    'Summarise every column: count, missing, centre, spread, quartiles.',
    'Mean and standard deviation are pulled by extremes; median and IQR are not. Compare them.',
    'A histogram shows shape and a box plot shows quartiles and outliers at a glance.',
    'Always plot relationships. Identical summary statistics can come from very different data.',
  ],

  sources: [
    { title: 'Anscombe, "Graphs in Statistical Analysis", The American Statistician (1973)', url: 'https://www.tandfonline.com/doi/abs/10.1080/00031305.1973.10478966' },
    { title: 'NIST/SEMATECH e-Handbook of Statistical Methods, ch. 1: Exploratory Data Analysis', url: 'https://www.itl.nist.gov/div898/handbook/eda/eda.htm' },
    { title: 'pandas documentation: DataFrame.describe', url: 'https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.describe.html' },
    { title: 'seaborn documentation: boxplot', url: 'https://seaborn.pydata.org/generated/seaborn.boxplot.html' },
    { title: 'roadmap.sh: AI and Data Scientist roadmap', url: 'https://roadmap.sh/ai-data-scientist' },
  ],

  build(s) {
    const { u } = s;
    const slow = s.slider('slow', { label: 'The slowest delivery (minutes)', min: 30, max: 90, step: 5, value: 60 });
    const which = s.select('set', { label: 'Anscombe dataset', options: Object.keys(QUARTET), value: 'I' });

    // ---- one column: the real statistics
    const data = [...BASE, slow].sort((a, b) => a - b);
    const n = data.length;
    const m = mean(data), med = quantile(data, 0.5), sdev = sd(data);
    const m11 = mean(BASE), sd11 = sd(BASE);
    const q1 = quantile(data, 0.25), q3 = quantile(data, 0.75), iqr = q3 - q1;
    const fenceLo = q1 - 1.5 * iqr, fenceHi = q3 + 1.5 * iqr;
    const inside = data.filter((v) => v >= fenceLo && v <= fenceHi);
    const wLo = Math.min(...inside), wHi = Math.max(...inside);
    const outliers = data.filter((v) => v < fenceLo || v > fenceHi);
    const above = data.filter((v) => v > m).length;
    const BIN = 10, NB = Math.ceil((slow + 12) / 10);
    const counts = u.range(NB, (b) => data.filter((v) => Math.floor(v / BIN) === b).length);
    const peak = counts.indexOf(Math.max(...counts));
    const pulled = m - med > 2;

    // ---- two columns: Anscombe
    const stats = Object.fromEntries(Object.entries(QUARTET).map(([k, d]) => [k, { ...pearson(d.x, d.y), vx: variance(d.x), vy: variance(d.y) }]));
    const D = QUARTET[which], S = stats[which];
    const icpt = S.my - S.slope * S.mx;
    const rs = Object.values(stats).map((t) => t.r);

    // ---- plot 1 geometry: histogram at the bottom (y = count), then labels, the box plot, and the raw dots on top
    const XMAX = Math.ceil((slow + 12) / 10) * 10;
    const XR = [0, XMAX], YR = [0, 12];
    const STRIP = 11.3, BOX = [8.6, 9.8], BOXMID = 9.2;
    const gap = 15 / (552 / XMAX);                       // dots closer than this (in minutes) are stacked instead of overlapped
    const levels = [];
    const level = data.map((v) => {
      let l = 0;
      while (levels[l] != null && v - levels[l] < gap) l++;
      levels[l] = v;
      return l;
    });
    const binIndex = data.map((v, i) => data.slice(0, i).filter((w) => Math.floor(w / BIN) === Math.floor(v / BIN)).length);
    const isOut = (v) => v < fenceLo || v > fenceHi;
    const pts = (stacked, flag) => data.map((v, i) => ({
      x: stacked ? Math.floor(v / BIN) * BIN + BIN / 2 : v,
      y: stacked ? binIndex[i] + 0.5 : STRIP - 0.46 * level[i],
      tone: flag && isOut(v) ? 'amber' : 'blue', r: stacked ? 10 : 7, opacity: 1,
    }));
    const one = ({ centre = 0, spread = 0, box = 0, whisk = 0, hist = 0 } = {}) => ({
      points: pts(hist > 0, whisk > 0),
      lines: [
        { x1: m, y1: 0, x2: m, y2: 7.5, tone: 'rose', width: 2.5, opacity: centre },
        { x1: med, y1: 0, x2: med, y2: 6.5, tone: 'teal', width: 2.5, opacity: centre },
        { x1: wLo, y1: BOXMID, x2: q1, y2: BOXMID, tone: 'ink', width: 2.5, opacity: whisk },
        { x1: q3, y1: BOXMID, x2: wHi, y2: BOXMID, tone: 'ink', width: 2.5, opacity: whisk },
        { x1: wLo, y1: BOXMID - 0.35, x2: wLo, y2: BOXMID + 0.35, tone: 'ink', width: 2.5, opacity: whisk },
        { x1: wHi, y1: BOXMID - 0.35, x2: wHi, y2: BOXMID + 0.35, tone: 'ink', width: 2.5, opacity: whisk },
        { x1: med, y1: BOX[0], x2: med, y2: BOX[1], tone: 'teal', width: 4, opacity: box },
        { x1: fenceHi, y1: 8.3, x2: fenceHi, y2: 10.1, tone: 'amber', width: 2, dashed: true, opacity: whisk },
      ],
      regions: [
        { x0: m - sdev, x1: m + sdev, y0: 0, y1: 12, tone: 'rose', opacity: spread },
        ...u.range(3, () => ({ x0: q1, x1: q3, y0: BOX[0], y1: BOX[1], tone: 'teal', opacity: box })),
        ...u.range(2, () => 0).flatMap(() => counts.map((c, b) => ({ x0: b * BIN + 0.5, x1: (b + 1) * BIN - 0.5, y0: 0, y1: c, tone: 'blue', opacity: hist }))),
      ],
      marks: [
        { x: m, y: 7.5, tone: 'rose', r: 5, label: `mean ${g(m)}`, opacity: centre },
        { x: med, y: 6.5, tone: 'teal', r: 5, label: `median ${g(med)}`, opacity: centre },
        { x: Math.min(fenceHi, XMAX - 6), y: 10.1, tone: 'amber', r: 0.01, label: whisk ? `fence ${g(fenceHi)}` : '', opacity: whisk },
        { x: slow, y: BOXMID, tone: 'amber', r: 6, label: '', opacity: whisk && isOut(slow) ? 1 : 0 },
      ],
    });

    // ---- layout
    const col = s.plot({ x: 330, y: 280, w: 620, h: 500, xRange: XR, yRange: YR, xLabel: 'delivery time, minutes', grid: false, title: '12 deliveries, one dot each', ...one() });
    const rawTxt = s.text({ x: 820, y: 190, text: `minutes\n\n${u.range(4, (r) => data.slice(r * 3, r * 3 + 3).map((v) => String(v).padStart(3)).join('  ')).join('\n')}`, mono: true, size: 21, tone: 'muted' });
    const desc = s.code({
      x: 820, y: 180, w: 310, size: 15, title: 'df["minutes"].describe()',
      lines: [`count    ${n}`, `mean     ${f2(m)}`, `std      ${f2(sdev)}`, `min      ${f2(data[0])}`, `25%      ${f2(q1)}`, `50%      ${f2(med)}`, `75%      ${f2(q3)}`, `max      ${f2(data[n - 1])}`],
      opacity: 0,
    });
    const note = s.text({ x: 820, y: 400, text: '', size: 17, opacity: 0 });

    const line2 = (st) => [[2, st.my + st.slope * (2 - st.mx)], [20, st.my + st.slope * (20 - st.mx)]];
    const sc = s.plot({
      x: 330, y: 280, w: 620, h: 500, xRange: [2, 20], yRange: [2, 14], xLabel: 'x', yLabel: 'y', title: `Anscombe's quartet, dataset ${which}`,
      points: D.x.map((x, i) => ({ x, y: D.y[i], tone: 'blue', r: 8 })),
      series: [{ points: line2(S), tone: 'rose', width: 3, opacity: 0 }],
      opacity: 0,
    });
    const POS = [[175, 162], [485, 162], [175, 408], [485, 408]];
    const minis = Object.keys(QUARTET).map((k, i) => s.plot({
      x: POS[i][0], y: POS[i][1], w: 300, h: 236, xRange: [2, 20], yRange: [2, 14], title: `${k === which ? '▸ ' : ''}${k}:  r = ${stats[k].r.toFixed(3)}`,
      points: QUARTET[k].x.map((x, j) => ({ x, y: QUARTET[k].y[j], tone: k === which ? 'amber' : 'blue', r: 5.5 })),
      series: [{ points: line2(stats[k]), tone: 'rose', width: 2.5 }],
      opacity: 0,
    }));
    const summ = s.code({
      x: 820, y: 170, w: 310, size: 15, title: `dataset ${which}: summary`,
      lines: [`mean x   ${f2(S.mx)}`, `mean y   ${f2(S.my)}`, `var x    ${f2(S.vx)}`, `var y    ${f2(S.vy)}`, `r        ${S.r.toFixed(3)}`, `fit      y = ${f2(icpt)} + ${f2(S.slope)}x`],
      opacity: 0,
    });

    s.step('A raw column', `Before any modelling, look at the data. This column holds ${n} delivery times in minutes, one dot per order. Most sit between 12 and 30. The slowest is ${slow}.`, () => {});

    s.step('Centre: mean and median', `The mean adds every value and divides by ${n}: ${g(m)}. The median is the middle of the sorted values: ${g(med)}. ${pulled ? `Only ${above} of ${n} orders took longer than the mean. One slow delivery drags the mean up; the median hardly moves.` : outliers.length ? 'The slow delivery lifts the mean above the median, though only slightly here.' : 'With no extreme value the two nearly agree.'}`, () => {
      rawTxt.hide();
      col.set(one({ centre: 1 }));
      desc.set({ opacity: 1, hl: [1, 5] });
      note.set({ opacity: 1, text: `without the slowest order:\nmean ${g(m11)},  median ${g(quantile(BASE, 0.5))}` });
    });

    s.step('Spread: standard deviation', `The standard deviation is the typical distance of a value from the mean: ${g(sdev)} minutes, shown as the shaded band. ${outliers.length ? `Like the mean it is pulled by extremes. Without the ${slow}-minute order it would be ${g(sd11)}.` : `Like the mean it reacts to extremes, but there are none here: without the slowest order it would be ${g(sd11)}.`}`, () => {
      col.set(one({ centre: 1, spread: 1 }));
      desc.set({ hl: [2] });
      note.set({ text: `mean ± 1 sd:  ${g(m - sdev)} to ${g(m + sdev)}\nwithout the slowest order: sd ${g(sd11)}` });
    });

    s.step('Quartiles and the box', `Sort the values and cut them into quarters. A quarter lie below Q1 = ${g(q1, 2)}, half below the median, three quarters below Q3 = ${g(q3, 2)}. The box spans the middle half. Its width, the IQR, is ${g(iqr, 2)} and ignores extremes.`, () => {
      col.set(one({ centre: 0.25, box: 1 }));
      desc.set({ hl: [4, 5, 6] });
      note.set({ text: `IQR = Q3 − Q1 = ${g(q3, 2)} − ${g(q1, 2)} = ${g(iqr, 2)}` });
    });

    s.step('Whiskers and outliers', `Whiskers reach to the furthest values within 1.5 × IQR of the box: ${g(wLo)} and ${g(wHi)}. ${outliers.length ? `The ${outliers.join(' and ')}-minute order lies beyond the fence at ${g(fenceHi)}, so it is drawn alone as a suspected outlier. That is a flag to investigate, not a licence to delete.` : `Nothing lies beyond the fence at ${g(fenceHi)}, so no value is flagged as an outlier.`}`, () => {
      col.set({ ...one({ box: 1, whisk: 1 }), title: 'box plot: quartiles, whiskers, outliers' });
      desc.set({ hl: [3, 7] });
      note.set({ text: `upper fence = Q3 + 1.5 × IQR\n= ${g(q3, 2)} + ${g(1.5 * iqr, 2)} = ${g(fenceHi, 2)}` });
    });

    s.step('Histogram: the shape', `Drop each value into a bin 10 minutes wide and stack them. Now the shape is visible: a peak at ${peak * BIN} to ${(peak + 1) * BIN} minutes${outliers.length ? ' and a lone value far to the right. This is a right-skewed column, where the median is the more honest centre' : ', fairly compact, with no long tail'}.`, () => {
      col.set({ ...one({ box: 1, whisk: 1, hist: 1, centre: 0.9 }), title: 'the dots dropped into bins: a histogram', yLabel: 'orders in the bin' });
      desc.set({ hl: [] });
      note.set({ text: `orders per 10-minute bin\n${counts.map((c, b) => (c ? `${b * BIN} to ${b * BIN + 9}:  ${c}` : '')).filter(Boolean).join('\n')}` });
    });

    s.step('Two columns: scatter plot', `Now a relationship between two columns. This is dataset ${which} of Anscombe's quartet: 11 pairs of numbers. Plot one column against the other before computing anything.`, () => {
      s.hide(col, desc, note);
      sc.show();
    });

    s.step('Pearson correlation', `Pearson's r is the covariance divided by both standard deviations: ${f2(S.cov)} / (${f2(Math.sqrt(S.vx))} × ${f2(Math.sqrt(S.vy))}) = ${S.r.toFixed(3)}. It runs from −1 to 1 and measures how closely the points follow a straight line, here y = ${f2(icpt)} + ${f2(S.slope)}x.`, () => {
      sc.set({ series: [{ points: line2(S), tone: 'rose', width: 3, opacity: 1 }] });
      summ.set({ opacity: 1, hl: [4, 5] });
      note.set({ opacity: 1, y: 372, text: `this dataset looks like:\n${SHAPE[which]}` });
    });

    s.step('Same summary, different data', `All four datasets have nearly identical means and variances, an r between ${Math.min(...rs).toFixed(3)} and ${Math.max(...rs).toFixed(3)}, and the same fitted line. Yet one is a noisy line, one a curve, and two hinge on a single point. The numbers cannot tell them apart.`, () => {
      sc.hide();
      s.show(minis);
      summ.set({ hl: [] });
      note.set({ text: 'I: linear trend with noise\nII: a curve\nIII: one outlier tilts the line\nIV: one point creates the trend', y: 392 });
    });

    s.step('Look before you model', `EDA ends with a list, not a model: ${outliers.length ? 'a suspect value to check, a skewed column where the median is the honest centre' : 'a compact column whose mean and median agree'}, and relationships that need a plot beside their correlation. Summaries compress. Pictures reveal.`, () => {
      s.hide(minis, summ);
      col.set({ ...one({ box: 1, whisk: 1, hist: 1, centre: 0.9 }), opacity: 1 });
      desc.set({ opacity: 1, hl: pulled ? [1, 5] : [] });
      note.set({ y: 404, text: `findings\n${outliers.length ? `• ${outliers.length} value beyond the fence: verify it` : '• no values beyond the fences'}\n• mean ${g(m)} vs median ${g(med)}\n• never trust r without a plot` });
    });
  },
};
