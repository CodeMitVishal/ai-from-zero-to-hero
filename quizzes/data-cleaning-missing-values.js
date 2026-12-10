// Quiz for lessons/data-cleaning-missing-values.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'A raw export has 10 rows. Two are exact duplicates, so one copy goes. Then 3 of the remaining rows have no income. How many complete rows are left?',
    step: 5,
    num: 6, tol: 0,
    why: '10 − 1 duplicate = 9 rows. 9 − 3 rows with no income = 6 complete rows. Duplicates are removed first, because they distort every statistic computed later.',
  },
  {
    q: 'High earners decline to state their income. What does the lesson say about this kind of gap?',
    step: 6,
    a: 'It is MNAR: no fill from the observed data alone can fully repair it',
    wrong: ['It is MCAR: dropping the incomplete rows is safe', 'It is MAR: a fill from the other columns removes the bias', 'It is MCAR: filling with the mean removes the bias'],
    why: 'When the chance of a gap depends on the missing value itself, it is missing not at random. No method working from observed data alone can fully repair it.',
  },
  {
    q: 'Each gap here was filled with the mean. What happens next to the spread of the income column?',
    show: 7, step: 8,
    a: 'It shrinks, since filled values sit at the centre',
    wrong: ['It grows, since three more values are counted', 'It stays the same, since the mean is unchanged', 'It grows, since the filled rows ignore age'],
    why: 'The standard deviation falls from 15.0 to 11.8. Filled values sit near the centre and add no spread of their own, so the column looks less varied than it really is.',
  },
  {
    q: 'Why did the relationship between age and income weaken in this step?',
    show: 9, step: 9,
    a: 'The filled rows ignore age and pull the trend line flat',
    wrong: ['Removing the duplicate row took out the strongest point', 'Merging Leeds and leeds changed the incomes', 'Correcting the age of 430 moved one point far left'],
    why: 'Mean-filled rows all get 50.3 whatever their age, so correlation drops from 0.96 to 0.64. Mean imputation weakens real relationships.',
  },
  {
    q: 'Computing the mean fill value on the whole table before splitting is fine, because it is only one number.',
    step: 11,
    a: false,
    why: 'The fill value is learned from data. Fit it on the training split only and reuse it unchanged elsewhere; computing it on everything leaks test information into training.',
  },
];
