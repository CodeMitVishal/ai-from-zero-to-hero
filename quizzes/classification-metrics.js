// Quiz for lessons/classification-metrics.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'A spam filter has 4 true positives, 1 false negative, 1 false positive and 6 true negatives. What is its accuracy, in per cent?',
    step: 4,
    num: 83, tol: 0.5,
    why: 'Accuracy = (TP + TN) / n = (4 + 6) / 12 ≈ 83%. It treats both kinds of mistake as equal and says nothing about which kind was made.',
  },
  {
    q: 'Why is this "model" misleading even though its accuracy is above 50%?',
    show: 11, step: 11,
    a: 'It calls every email legitimate and catches no spam',
    wrong: ['It flags every email as spam, so precision is 0', 'Its threshold was chosen on the test set', 'It flags too many legitimate emails as spam'],
    why: 'Calling every email legitimate is right 7 times out of 12 (58%) with recall 0. If 99% of mail were legitimate it would score 99% and still catch nothing.',
  },
  {
    q: 'This spam model has an ROC-AUC of 0.86. What does that number mean?',
    step: 10,
    a: 'A random spam outscores a random legitimate email 86% of the time',
    wrong: ['86% of emails are classified correctly at 0.50', '86% of the emails it flags are really spam', '86% of the spam is caught at the best threshold'],
    why: 'AUC is the probability that a random positive gets a higher score than a random negative. Here spam wins 30 of 35 pairs: 30/35 = 0.86. No threshold is involved.',
  },
  {
    q: 'Suppose this inbox had ten times as much legitimate email. Which number would fall?',
    show: 12, step: 12,
    a: 'Precision, because false alarms multiply',
    wrong: ['Recall, because more spam slips through', 'ROC-AUC, because the curve moves right', 'The true positive rate of the threshold'],
    why: 'Precision falls from 80% to 29%, while recall, the ROC curve and AUC stay exactly where they are. ROC cannot see class balance, so with rare positives read precision too.',
  },
  {
    q: 'Choosing the threshold on the test set is fine, because the threshold is not something the model learned.',
    step: 2,
    a: false,
    why: 'The threshold is a choice, and choosing it on the test set is tuning on test data. Choose it on validation data, using what each kind of error costs.',
  },
];
