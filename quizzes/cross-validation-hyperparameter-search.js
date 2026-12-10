// Quiz for lessons/cross-validation-hyperparameter-search.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'What does the range of these four fold scores tell you?',
    show: 5, step: 5,
    a: 'A single hold-out split could have reported any of them',
    wrong: ['The fold with the lowest error had the best model', 'The fold scoring 0.300 should be dropped', 'The points were dealt into folds unevenly'],
    why: 'The 4 scores run from 0.014 to 0.300. One hold-out split depends on which rows land in it; cross-validation reports the mean and the spread instead.',
  },
  {
    q: 'Grid search tries 5 degrees and 4 penalty values, and cross-validates each combination with 4 folds. How many model fits is that?',
    step: 8,
    num: 80, tol: 0,
    why: '5 degrees × 4 penalties = 20 combinations, and each needs 4 fits, one per fold: 20 × 4 = 80 fits.',
  },
  {
    q: 'Compared with the grid, what does random search gain in this step?',
    show: 9, step: 9,
    a: 'It tries more distinct values of λ with fewer fits',
    wrong: ['It finds a lower error than the grid did', 'It tests every combination of degree and λ', 'It skips the folds and fits each setting once'],
    why: 'Random search drew 8 settings for 32 fits and tried 8 values of λ, where the grid tried 4. Its best error, 0.120, was not lower than the grid\'s 0.115.',
  },
  {
    q: 'Why should the best cross-validation score from a search not be reported as expected performance?',
    step: 10,
    a: 'It was picked for being best, so part of its lead is luck',
    wrong: ['Each fold model trained on too many points', 'Cross-validation scores are always too pessimistic', 'The score averages over different hyperparameters'],
    why: 'The winner\'s score is for choosing, not reporting. Refit the chosen setting and score it once on a test set the search never saw, or use nested cross-validation.',
  },
  {
    q: 'Fitting a scaler once on all the data before cross-validating is safe, because every fold then gets the same scaling.',
    step: 11,
    a: false,
    why: 'Each held-out fold has then influenced its own training features. Put preprocessing in a pipeline so it is refitted inside each fold on that fold\'s training part.',
  },
];
