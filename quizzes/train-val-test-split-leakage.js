// Quiz for lessons/train-val-test-split-leakage.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Why does the perfect score in this step say nothing about how good the model is?',
    show: 2, step: 2,
    a: 'Each day was stored, so its nearest day is itself',
    wrong: ['Twenty days are too few to compute an error', 'With k = 1 the model averages too many days', 'The error was measured only on the test days'],
    why: 'With k = 1 and all 20 days in training, the nearest day to any day is itself, so the error is 0.0. A perfect score on stored rows says nothing about unseen days.',
  },
  {
    q: 'Validation errors: k = 1 is off by 3.5, k = 3 by 2.1. The chosen model scores 2.6 on the test days. Which error should you report?',
    step: 6,
    num: 2.6, tol: 0.05,
    why: 'The validation score helped pick k = 3, so 2.1 is slightly flattering. The test days played no part in any choice, so the test error of 2.6 is the number to report.',
  },
  {
    q: 'Why is the error with this time split so much higher than with a random split?',
    show: 7, step: 7,
    a: 'A forecast has no later days to lean on',
    wrong: ['The time split leaks future days into training', 'The time split puts the same day on both sides', 'The random split was scored with a different k'],
    why: 'A random split only asks the model to fill gaps between known days (2.6). Split by time, it must forecast (10.4). The time split is the honest score.',
  },
  {
    q: 'A model predicting product returns gets a big boost from a "refund issued" flag. What is wrong?',
    step: 9,
    a: 'The flag is only known after the outcome, so it leaks the answer',
    wrong: ['The flag was scaled on the test rows', 'The flag splits customers across train and test', 'The flag makes the time split too strict'],
    why: 'A feature recorded after the outcome hands the model the answer. It will not exist at prediction time, so the offline score is misleading.',
  },
  {
    q: 'Re-checking the test score after every fix keeps it unbiased, as long as you never train on the test rows.',
    step: 10,
    a: false,
    why: 'Every time a test score changes a decision, the test set does a validation set\'s job and the score drifts optimistic. Look once, or set aside a fresh test set.',
  },
];
