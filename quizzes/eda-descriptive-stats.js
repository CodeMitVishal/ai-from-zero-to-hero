// Quiz for lessons/eda-descriptive-stats.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Why does the mean sit well above the median in this column?',
    show: 2, step: 2,
    a: 'One very slow delivery drags the mean up',
    wrong: ['Most orders took longer than the mean', 'The median counts the slowest order twice', 'The median ignores the middle of the data'],
    why: 'The mean uses every value, so the 60-minute order pulls it to 24.1. The median depends only on order and stays at 21.5. Only 4 of 12 orders took longer than the mean.',
  },
  {
    q: 'The delivery times have Q1 = 17.25 and Q3 = 25.5. What is the interquartile range (IQR)?',
    step: 4,
    num: 8.25, tol: 0.005,
    why: 'IQR = Q3 − Q1 = 25.5 − 17.25 = 8.25. It is the width of the middle half of the data and is not affected by extremes.',
  },
  {
    q: 'The 60-minute order is drawn on its own beyond the fence. What should you do with it?',
    show: 5, step: 5,
    a: 'Find out whether it is an error or an important record',
    wrong: ['Delete it, since it lies beyond the fence', 'Replace it with the mean of the column', 'Leave it out of the histogram only'],
    why: 'A point beyond 1.5 × IQR is a suspected outlier: a flag to investigate, not a licence to delete. It may be a typing error or the most important record in the table.',
  },
  {
    q: 'A scatter plot shows a strong curved pattern, yet Pearson\'s r is near 0. What explains this?',
    step: 8,
    a: 'r only measures how closely points follow a straight line',
    wrong: ['The two columns are not related at all', 'An outlier must have been deleted', 'r is near 0 whenever one column causes the other'],
    why: 'Pearson\'s r detects straight-line association only. A strong curved relationship can have r near 0, which is why you plot the points.',
  },
  {
    q: 'Why should exploratory analysis be done on the training portion and not the test set?',
    step: 10,
    a: 'Insights from held-out data leak into modelling decisions',
    wrong: ['The test set is too small to summarise', 'Test data cannot contain any outliers', 'Box plots cannot be drawn on held-out data'],
    why: 'Exploring the test set is a pitfall: insights from held-out data leak into your modelling decisions. Explore the training portion instead.',
  },
];
