// Quiz for lessons/central-limit-theorem.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'The population at the top is skewed. What became bell-shaped in this simulation?',
    show: 10, step: 10,
    a: 'Only the distribution of the sample means',
    wrong: ['The population of single values', 'Both the single values and their means', 'Nothing, because n was below 30'],
    why: 'The data keep their shape; only the average became bell-shaped. "30" is a rule of thumb, not part of the theorem.',
  },
  {
    q: 'Single values have standard deviation σ = 1.00 and each sample has n = 10 values. What is the standard error of the sample mean?',
    step: 7,
    num: 0.316, tol: 0.001,
    why: 'SE = σ / √n = 1.00 / √10 ≈ 0.316. The 2,000 simulated means had a standard deviation of 0.318, close to the prediction.',
  },
  {
    q: 'If each sample held 40 values instead of 10, what would happen to the width of this curve?',
    show: 7, step: 8,
    a: 'It would halve',
    wrong: ['It would shrink to a quarter', 'It would stay the same', 'It would double'],
    why: 'The standard error falls with √n. Four times the data halves it, from 0.316 to 0.158. Each halving of the standard error costs four times the data.',
  },
  {
    q: 'As the sample size n grows, which of these shrinks?',
    step: 7,
    a: 'The standard error of the mean',
    wrong: ['The standard deviation of single values', 'The skew of the population', 'The true mean μ of the population'],
    why: 'The standard deviation describes individual values and does not shrink with n. The standard error, σ/√n, describes the uncertainty of the mean and does.',
  },
  {
    q: 'Collecting ten times as much data makes the sample mean ten times as precise.',
    step: 8,
    a: false,
    why: 'The standard error falls with √n, so ten times the data gives about 3.2 times the precision, not ten.',
  },
];
