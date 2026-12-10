// Quiz for lessons/probability-distributions.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'In this step the narrow rose curve peaks far above 1. Why is that allowed?',
    show: 11, step: 11,
    a: 'A density is probability per unit of x, not a probability',
    wrong: ['It is not allowed: this curve is no longer valid', 'The peak value is now almost certain to occur', 'The total area under the curve grew above 1'],
    why: 'A density value can exceed 1 when the curve is narrow. Only areas are probabilities, and the area under the curve is still 1.',
  },
  {
    q: 'A binomial has n = 10 trials with success probability p = 0.3. What is its variance?',
    step: 5,
    num: 2.1, tol: 0.005,
    why: 'For a binomial the variance is n·p·(1 − p) = 10 × 0.3 × 0.7 = 2.1. Its square root, the standard deviation, is about 1.45.',
  },
  {
    q: 'For a continuous variable such as height, what is the probability of one exact value?',
    step: 11,
    a: '0, so you ask about an interval instead',
    wrong: ['The height of the density curve at that value', 'One divided by the number of possible values', 'The area from the mean up to that value'],
    why: 'A continuous variable can take any value in a range, so no single exact value has positive probability. Probability is the area under the curve over an interval.',
  },
  {
    q: 'What kind of distribution is the model producing in this picture?',
    show: 12, step: 12,
    a: 'A categorical distribution over its vocabulary',
    wrong: ['A normal distribution over token positions', 'A binomial distribution over word counts', 'A Poisson distribution over sentence lengths'],
    why: 'A language model ends each step with a categorical distribution over its vocabulary, and generating text means drawing samples from it.',
  },
  {
    q: 'About 68% of values fall within one standard deviation of the mean for incomes and waiting times too.',
    step: 10,
    a: false,
    why: 'The 68 and 95 per cent rules hold for normal distributions. Counts, waiting times and incomes are usually skewed, so the rules do not apply to them.',
  },
];
