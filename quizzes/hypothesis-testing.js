// Quiz for lessons/hypothesis-testing.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'What does the shaded area in this step measure?',
    show: 7, step: 7,
    a: 'The chance of a result this extreme if H₀ were true',
    wrong: ['The probability that H₀ is true', 'The probability that fertiliser B is better', 'The share of plants in B that grew more'],
    why: 'The p-value, 0.021, is the probability of data this extreme or more so, assuming no effect. It is a statement about the data, not the probability that H₀ is true.',
  },
  {
    q: 'Two fertiliser groups differ by 2.07 cm, and the standard error of that difference is 0.80 cm. What is the t statistic?',
    step: 4,
    num: 2.6, tol: 0.02,
    why: 't = difference / SE = 2.07 / 0.80 ≈ 2.60. The observed gap is 2.6 standard errors wide: signal measured in units of noise.',
  },
  {
    q: 'Why does this confidence interval leave out 0?',
    show: 10, step: 10,
    a: 'It holds only effect sizes the test would not reject, and p < α',
    wrong: ['The estimated difference is a positive number', 'The standard error is smaller than 1 cm', 'The groups have the same number of plants'],
    why: 'The 95% interval 0.36 to 3.79 cm contains exactly the effects a test at α = 0.05 would not reject, so it excludes 0 because p = 0.021 is below 0.05.',
  },
  {
    q: 'You run 20 independent tests at α = 0.05 where there is truly no effect. About how likely is at least one "significant" result?',
    step: 11,
    a: 'About 64%',
    wrong: ['About 5%', 'About 20%', 'About 100%'],
    why: '1 − 0.95²⁰ ≈ 64%. Each test has a 5% false-alarm rate, so many tests need a tighter threshold, such as Bonferroni\'s 0.05 / 20 = 0.0025.',
  },
  {
    q: 'A result that is not statistically significant shows that the effect is zero.',
    step: 9,
    a: false,
    why: 'Failing to reject H₀ is not proof of no effect. A small study can easily miss a real effect (a Type II error); look at the width of the confidence interval.',
  },
];
