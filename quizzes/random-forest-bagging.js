// Quiz for lessons/random-forest-bagging.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Keep adding trees to a random forest and it will eventually start to overfit.',
    a: false, step: 8,
    why: 'Adding trees only makes the average more stable: the error falls quickly, then levels off. Extra trees stop helping; they cost training and prediction time.',
  },
  {
    q: 'In this bootstrap sample, why are some dots drawn bigger and some hollow?',
    show: 3, step: 3,
    a: 'Rows are drawn with replacement, so some repeat and some are never drawn',
    wrong: ['Bigger dots are outliers and hollow dots are noise', 'Hollow rows were set aside in advance as a test set', 'Bigger dots have larger target values than the rest'],
    why: 'A bootstrap sample draws 12 rows from the 12 with replacement. Some are drawn twice or more (bigger dots) and here 3 are not drawn at all (hollow).',
  },
  {
    q: 'Why is the averaged curve in this step much closer to the truth than a typical single tree?',
    show: 7, step: 7,
    a: 'Each tree\'s wiggles point in different directions and largely cancel',
    wrong: ['Every tree in the average was trained on all the rows', 'Averaging removes the bias of trees that are too shallow', 'The average keeps only the most accurate tree'],
    why: 'The averaged curve has error 0.39, against 1.45 for a typical bootstrap tree. Averaging models whose errors differ cuts variance; it does not fix bias.',
  },
  {
    q: 'What does a random forest add on top of plain bagging?',
    step: 9,
    a: 'Each split may only choose among a random subset of the features',
    wrong: ['Each tree is fitted to the errors of the previous tree', 'Each tree is kept to a depth of one or two splits', 'Each split threshold is drawn at random, not searched'],
    why: 'Restricting every split to a random few features (about √p for classification) makes the trees less alike, so averaging removes more. Random thresholds are what Extra Trees do.',
  },
  {
    q: 'A bootstrap sample of n rows misses a given row with probability (1 − 1/n)ⁿ. As n grows, what percentage of rows does each tree leave out?',
    num: 36.8, tol: 0.1, step: 10,
    why: '(1 − 1/n)ⁿ tends to 1/e ≈ 36.8%. These out-of-bag rows give an error estimate on unseen data without setting aside a validation set.',
  },
];
