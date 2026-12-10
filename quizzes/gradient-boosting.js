// Quiz for lessons/gradient-boosting.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'What is the small tree in this step trained to predict?',
    show: 4, step: 4,
    a: 'The residuals: each target minus the current prediction',
    wrong: ['The original targets of the training rows', 'The mean of all the training targets', 'The error on the held-out validation rows'],
    why: 'Each new tree is fitted to what the current model still gets wrong, r = y − F, not to the targets. Here it splits at x ≤ 3.61 and predicts the mean residual on each side.',
  },
  {
    q: 'The first tree predicts +1.93 on its left side. With learning rate ν = 0.3, by how much does the model\'s prediction on that side move?',
    num: 0.58, tol: 0.005, step: 5,
    why: 'The tree is scaled by ν before it is added: 0.3 × 1.93 = 0.579 ≈ +0.58. Small steps mean each tree fixes only part of the error.',
  },
  {
    q: 'Training error keeps falling in this picture. What do the hollow held-out rows reveal?',
    show: 9, step: 9,
    a: 'Past about 18 trees, extra trees fit noise and validation error rises',
    wrong: ['Validation error falls with every tree, like training error', 'Validation error is lowest with the very first tree', 'More trees cannot hurt a boosted model, as in a forest'],
    why: 'Validation error is lowest at 18 trees (0.52) and is 0.78 by 60 trees. Boosting can overfit, so the number of trees is set by early stopping.',
  },
  {
    q: 'For squared error, why is fitting a tree to the residuals called a gradient step?',
    step: 3,
    a: 'The residuals are the negative gradient of the loss for each prediction',
    wrong: ['Each tree\'s split points are found by gradient descent', 'The learning rate is adjusted using its own gradient', 'Trees split where the feature x changes fastest'],
    why: 'For squared loss, y − F(x) is the negative gradient with respect to the prediction. Adding a tree fitted to it is gradient descent in the space of predictions.',
  },
  {
    q: 'How does gradient boosting differ from bagging?',
    step: 11,
    a: 'Its trees are built in sequence, each fixing the earlier ones, to cut bias',
    wrong: ['Its trees are built in parallel and averaged, to cut variance', 'Its trees are grown deep until every leaf is pure', 'Its trees are independent, so more trees never hurt'],
    why: 'Bagging trains independent deep trees in parallel and averages them to cut variance. Boosting trains small dependent trees in order and adds them to cut bias.',
  },
];
