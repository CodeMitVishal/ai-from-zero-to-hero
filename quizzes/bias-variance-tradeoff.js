// Quiz for lessons/bias-variance-tradeoff.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'What kind of error does the model in this step make?',
    show: 2, step: 2,
    a: 'High bias: it underfits the curve',
    wrong: ['High variance: it overfits the dots', 'Only the irreducible noise in the target', 'Leakage from points it was tested on'],
    why: 'A straight line cannot bend, so it misses the curve however the dots fall. That systematic miss is bias, and such a model underfits.',
  },
  {
    q: 'A degree-3 model has bias² = 0.003 and variance = 0.026, and the target noise is σ² = 0.09. What is the expected squared test error?',
    step: 7,
    num: 0.119, tol: 0.0005,
    why: 'Expected test error = bias² + variance + noise = 0.003 + 0.026 + 0.090 = 0.119. For squared error this sum is exact.',
  },
  {
    q: 'Training error is high and close to validation error. Will more rows of the same kind of data help?',
    step: 9,
    a: 'No: the model underfits and needs more capacity',
    wrong: ['Yes: more data lowers both errors', 'Yes: more data mainly lowers bias', 'No: the model overfits and needs regularisation'],
    why: 'Both errors high and close together means high bias. More rows of the same kind will not lower training error; a richer model or better features will.',
  },
  {
    q: 'What changed when the training set grew in this step?',
    show: 10, step: 10,
    a: 'Variance dropped while bias² barely moved',
    wrong: ['Bias² dropped while variance barely moved', 'Both fell by about the same amount', 'The noise σ² in the target fell'],
    why: 'With 48 points instead of 12, variance of the degree-3 fit fell from 0.026 to 0.008, while bias² stayed at 0.003. More data lowers variance without raising bias.',
  },
  {
    q: 'The split of test error into bias² + variance + noise is exact for every loss, including classification error.',
    step: 7,
    a: false,
    why: 'The split is exact for squared error only. For other losses the same intuition holds, but the terms do not simply add.',
  },
];
