// Quiz for lessons/pca.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'The eigenvalues are 7.62 and 0.48, adding up to a total variance of 8.10. What percentage of the variance does PC1 carry?',
    num: 94.1, tol: 0.1, step: 7,
    why: '7.62 / 8.10 = 0.941, so PC1 carries 94.1% and PC2 the remaining 5.9%. Each eigenvalue divided by the total is that component\'s share.',
  },
  {
    q: 'What has been done to the data in this step, and why?',
    show: 2, step: 2,
    a: 'Each feature\'s mean was subtracted, because PCA measures spread around the centre',
    wrong: ['Each feature was divided by its range, to put them on one scale', 'The cloud was rotated so its long side lies on an axis', 'The points farthest from the centre were removed'],
    why: 'Subtracting the means (5.40 and 4.50) slides the cloud to the origin with its shape unchanged. PCA describes spread around the centre, so the centre is removed first.',
  },
  {
    q: 'Why is the line found in this step the first principal component?',
    show: 5, step: 5,
    a: 'The projected points vary more along it than along any other direction',
    wrong: ['It passes exactly through the largest number of points', 'It sits at 45° to both of the original features', 'The projected points vary least along it'],
    why: 'Sweeping the line through every angle, the variance of the projections peaks at 37.3°, where it is 7.62. That is the eigenvector of C with the largest eigenvalue.',
  },
  {
    q: 'Can PCA throw away the direction that best predicts your target?',
    step: 11,
    a: 'Yes: PCA never sees the target, and that direction may have low variance',
    wrong: ['No: the highest-variance direction always predicts best', 'No: PCA keeps every direction linked to the target', 'Only when the features have been standardised first'],
    why: 'PCA is unsupervised. It ranks directions by variance alone, so a low-variance direction that predicts the target well can be the one it drops.',
  },
  {
    q: 'In a modelling pipeline, which data should PCA\'s means and components be computed from?',
    step: 2,
    a: 'The training data only, then applied unchanged to the rest',
    wrong: ['All the data, before splitting it into sets', 'The test data, since it matches live data best', 'Each data split separately, with its own means'],
    why: 'PCA is fitted on the training data only, and the same means and components are applied to validation, test and live data. Fitting on all the data leaks information from the test set.',
  },
];
