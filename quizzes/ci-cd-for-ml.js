// Quiz for lessons/ci-cd-for-ml.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Why does the data gate open for this batch?',
    show: 4, step: 4,
    a: 'Its share of rows with no amount is under the limit',
    wrong: ['Its unit tests ran in a few seconds', 'Its loss fell during a short training run', 'It scored above 80% on the eval set'],
    why: 'Data validation compares the batch with a reference. 2% of rows have no amount, under the 5% limit, so the gate opens. The other checks belong to other gates.',
  },
  {
    q: 'The eval set has 6 cases, each run 4 times. 20 of the runs pass. What is the pass rate, in %, rounded to a whole number?',
    step: 7,
    num: 83, tol: 0.5,
    why: '6 × 4 = 24 runs, and 20 ÷ 24 ≈ 0.83, so 83%. Outputs vary from run to run, so the gate is set on this aggregate pass rate.',
  },
  {
    q: 'The candidate clears the 80% bar here. What else must it meet before the gate opens?',
    show: 7, step: 7,
    a: 'No fewer passes than the model now in production',
    wrong: ['Every case must pass on all 4 of its runs', 'A person must approve each scored output', 'The pass rate must be the same on every run'],
    why: 'A candidate can clear a fixed threshold and still be worse than the current model. Here it has 20 passes against 19 for production, so both conditions hold.',
  },
  {
    q: 'Why does continuous delivery promote the same package from staging to production instead of rebuilding it?',
    step: 9,
    a: 'A rebuild would ship something that was never tested',
    wrong: ['Rebuilding would erase the staging environment', 'Production cannot run a freshly trained model', 'A rebuild would skip the manual approval'],
    why: 'CD packages exactly what was tested (code revision, data version, model file) and moves it between environments, so what ships is what was tested.',
  },
  {
    q: 'If nobody commits any code, an ML system cannot break, so testing the code on every commit is enough.',
    step: 2,
    a: false,
    why: 'Code, data, model and prompt change independently. A new batch with a renamed column or many missing values can break the system with no commit, so data needs its own tests.',
  },
];
