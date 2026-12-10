// Quiz for lessons/logistic-regression.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'You fit the same data with scikit-learn\'s LogisticRegression and with statsmodels Logit, and the coefficients differ. Why?',
    step: 9,
    a: 'scikit-learn adds an L2 penalty by default',
    wrong: ['statsmodels uses squared error instead of cross-entropy', 'scikit-learn fixes the threshold at 0.5 during fitting', 'statsmodels fits one separate model per feature'],
    why: 'scikit-learn regularises by default (C is the inverse of the penalty strength). statsmodels Logit fits by maximum likelihood without a penalty, so the two only match if you switch the penalty off.',
  },
  {
    q: 'Why is the straight line in this picture not acceptable as the model?',
    show: 2, step: 2,
    a: 'It predicts values below 0 and above 1, which are not probabilities',
    wrong: ['It passes through too few of the training points', 'It slopes upwards when it should slope down', 'It predicts the same value for every student'],
    why: 'Linear regression on the 0/1 labels predicts −0.05 at 0 hours and 1.24 at 10 hours. The output must stay between 0 and 1, which is what the sigmoid ensures.',
  },
  {
    q: 'Training has converged in this picture. Why can the loss not fall any further towards 0?',
    show: 9, step: 9,
    a: 'Passes and fails overlap, so no curve can be right about every student',
    wrong: ['The learning rate is too small to finish the job', 'The sigmoid cannot output values above 0.5', 'Cross-entropy stops changing after 1,000 steps'],
    why: 'After 10,000 steps the gradient is almost zero and the loss settles at 0.4526. It cannot reach 0 because the classes overlap.',
  },
  {
    q: 'For one example, what is the gradient of the cross-entropy loss with respect to the weights?',
    step: 5,
    a: 'The error (p − y) times the input x',
    wrong: ['The error (p − y) squared', 'The sigmoid of the input x', 'The log of the probability p'],
    why: 'The gradient per example is simply (p − y)·x. There is no closed-form solution, so the weights are found by repeating gradient steps.',
  },
  {
    q: 'The fitted model is z = 0.789 × hours − 3.296. With a threshold of 0.5, at how many hours does the decision boundary sit?',
    num: 4.18, tol: 0.01, step: 10,
    why: 'p = 0.5 where z = 0, so hours = 3.296 / 0.789 = 4.18. Students to the right are predicted to pass.',
  },
];
