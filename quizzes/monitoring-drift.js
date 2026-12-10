// Quiz for lessons/monitoring-drift.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Bin >100 had a reference share e = 0.055 and a current share a = 0.159, and ln(a / e) = ln(2.90). What is its PSI term (a − e) × ln(a / e)?',
    step: 4,
    num: 0.11, tol: 0.002,
    why: '(0.159 − 0.055) × ln(2.90) = 0.104 × 1.065 ≈ 0.110. A term is zero when the shares match and positive whether the bin grew or shrank.',
  },
  {
    q: 'How does the common convention read the index computed in this step?',
    show: 5, step: 5,
    a: 'As a real shift, because it is above 0.25',
    wrong: ['As stable, because it is below 0.10', 'As worth watching, between 0.10 and 0.25', 'As proof that the model\'s accuracy has fallen'],
    why: 'The six terms sum to 0.336, above 0.25. The thresholds are a rule of thumb, not a statistical test, and input drift alone does not prove harm.',
  },
  {
    q: 'What does this step show about the drift alert raised in week 8?',
    show: 9, step: 9,
    a: 'The inputs drifted, but accuracy held, so it was not proof of harm',
    wrong: ['Accuracy fell as soon as the index crossed 0.25', 'The alert was a false reading caused by late labels', 'The model was retrained and its accuracy recovered'],
    why: 'When the labels arrive, accuracy is still 95.0%. The learned rule still holds, so input drift is a reason to investigate, not proof of damage.',
  },
  {
    q: 'Which kind of shift can lower accuracy while the inputs look exactly as before?',
    step: 10,
    a: 'Concept drift, a change in P(Y|X)',
    wrong: ['Covariate shift, a change in P(X)', 'A schema break, such as a missing column', 'A change in how the PSI bins are placed'],
    why: 'Concept drift changes the right answer for the same input. Input statistics cannot reveal it; only outcome metrics can.',
  },
  {
    q: 'Accuracy is what matters, so why monitor input drift at all?',
    step: 7,
    a: 'It needs no labels, so it works on the day the data arrives',
    wrong: ['It measures accuracy more precisely than labels do', 'A drift alert proves the model must be retrained', 'Labels are never available for a deployed model'],
    why: 'Ground-truth labels often arrive weeks later. Input drift compares inputs with inputs, so it is an early warning, though not proof of harm.',
  },
];
