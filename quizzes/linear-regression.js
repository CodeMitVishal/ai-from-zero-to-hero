// Quiz for lessons/linear-regression.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'The fitted line is ŷ = 0.562x + 1.796, with salary in units of £10k. What does it predict for someone with 9 years of experience?',
    num: 6.85, tol: 0.01, step: 10,
    why: '0.562 × 9 + 1.796 = 5.058 + 1.796 = 6.85, about £69k. Each extra year adds w = 0.56, about £5.6k.',
  },
  {
    q: 'This line is steeper than the ones before it. What happened to the error, and why?',
    show: 6, step: 6,
    a: 'It rose again, because the line overshoots and the squares grow',
    wrong: ['It kept falling, because a steeper line fits better', 'It stayed the same, because every slope gives one MSE', 'It reached zero, because the line touches every point'],
    why: 'At w = 0.96 the line overshoots and the MSE climbs back to 0.94. The loss is a bowl with exactly one lowest point, at w = 0.562.',
  },
  {
    q: 'What does each square drawn on this plot stand for?',
    show: 4, step: 4,
    a: 'One squared residual; their average is the mean squared error',
    wrong: ['One weight of the model, sized by its feature', 'The area under the line between two points', 'The variance of one feature in the data'],
    why: 'Each square\'s area is one squared residual. Squaring makes every miss positive and big misses count far more. Their average is the MSE, here 1.78.',
  },
  {
    q: 'Why does a single far-off point pull so hard on a least-squares line?',
    step: 11,
    a: 'The loss squares residuals, so a big miss costs far more than a small one',
    wrong: ['Far-off points are counted twice in the training data', 'The line is forced to pass through the farthest point', 'R² ignores the points that lie close to the line'],
    why: 'Squaring makes the fit sensitive to outliers: a residual of 4 costs sixteen times as much as a residual of 1, so one bad point can drag the whole line.',
  },
  {
    q: 'You need a standard error, p-value and confidence interval for each coefficient. Which tool from the lesson reports them?',
    step: 8,
    a: 'statsmodels OLS',
    wrong: ['scikit-learn SGDRegressor', 'BigQuery ML', 'Spark MLlib'],
    why: 'statsmodels OLS fits the same least-squares line and adds the statistics around it: a standard error, t-statistic, p-value and confidence interval per coefficient.',
  },
];
