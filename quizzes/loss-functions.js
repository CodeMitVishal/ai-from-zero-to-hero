// Quiz for lessons/loss-functions.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'You care about accuracy. Why do you still train on cross-entropy rather than on accuracy itself?',
    step: 11,
    a: 'Accuracy only moves when a prediction flips, so it gives no useful gradient',
    wrong: ['Accuracy is too slow to compute on every batch', 'Accuracy is always lower than the loss value', 'Accuracy only works for regression targets'],
    why: 'The gradient of the loss is the only signal the weights receive. Accuracy and F1 do not give a useful one, so they are for reporting, not for training.',
  },
  {
    q: 'A classifier gives the correct class a probability of 0.1. What is its cross-entropy loss, −ln 0.1?',
    num: 2.3, tol: 0.01, step: 8,
    why: '−ln 0.1 = 2.30. By contrast 0.9 costs 0.11 and 0.5 costs 0.69: a confident wrong answer is punished far more than an unsure one.',
  },
  {
    q: 'What does this batch show about squared versus absolute error?',
    show: 5, step: 5,
    a: 'Squaring lets the largest error supply most of the total',
    wrong: ['Absolute error is swayed more by the big error', 'Both losses give every error the same share', 'Squared error ignores errors smaller than 1'],
    why: 'With errors 2, 0.5, −1 and 0.5, the error of 2 supplies 73% of the squared total but 50% of the absolute total. That is why outliers can dominate MSE.',
  },
  {
    q: 'In this picture of binary cross-entropy, what is the loss when the label is 0?',
    show: 9, step: 9,
    a: '−ln(1 − p)',
    wrong: ['−ln p', '(1 − p)²', '−ln(1 + p)'],
    why: 'With one sigmoid output p, the loss is −ln p when the label is 1 (solid) and −ln(1 − p) when it is 0 (dashed). It is still minus the log of the probability given to the truth.',
  },
  {
    q: 'Which PyTorch loss takes raw logits and fuses a sigmoid with binary cross-entropy?',
    step: 9,
    a: 'nn.BCEWithLogitsLoss',
    wrong: ['nn.CrossEntropyLoss', 'nn.HuberLoss', 'nn.MSELoss'],
    why: 'nn.BCEWithLogitsLoss fuses sigmoid and binary cross-entropy into one numerically stable operation. nn.CrossEntropyLoss is the multi-class version, applying log-softmax.',
  },
];
