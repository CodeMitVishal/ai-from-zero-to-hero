// Quiz for lessons/regularization-l1-l2.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Weight decay and an L2 penalty are the same thing for every optimiser, including Adam.',
    a: false, step: 9,
    why: 'They coincide for plain SGD but not for adaptive optimisers such as Adam. AdamW applies the decay separately from Adam\'s adaptive step, which is why it exists.',
  },
  {
    q: 'Why does the solution in this picture end with one weight at exactly 0?',
    show: 6, step: 6,
    a: 'The error ring first meets the diamond at a corner, which lies on an axis',
    wrong: ['The circle\'s pull is strongest for weights near zero', 'λ was large enough to remove both weights', 'The second feature was left unstandardised'],
    why: 'L1 penalties form a diamond with corners on the axes. With λ = 2 the error ring touches it at a corner, w = (1.30, 0.00), so the second feature drops out of the model.',
  },
  {
    q: 'As λ grows along this path, why do the ridge weights get small but never reach exactly 0?',
    show: 4, step: 4,
    a: 'The L2 pull, 2λw, fades as each weight shrinks',
    wrong: ['The L2 pull is a constant λ at every weight size', 'Ridge leaves the larger of the two weights unpenalised', 'The path stops because the features are correlated'],
    why: 'L2 pulls in proportion to the weight, so the pull fades to nothing near 0. L1 pulls with a constant λ, which is why lasso weights can hit exactly 0.',
  },
  {
    q: 'In scikit-learn\'s LogisticRegression you raise C from 1 to 100. What happens to the regularisation?',
    step: 9,
    a: 'It gets weaker',
    wrong: ['It gets stronger', 'It switches from L2 to L1', 'It is unchanged; C sets the iterations'],
    why: 'C is the inverse of λ, so a smaller C means stronger regularisation and a larger C means weaker. Reading C as strength is a common mistake.',
  },
  {
    q: 'On the lesson\'s lasso path, w₂ is exactly 0 at λ = 2. At what λ does it first reach 0 and stay there?',
    num: 1.8, tol: 0.01, step: 7,
    why: 'The lasso solution heads for the axis and hits it at λ = 1.8, where w₂ becomes exactly 0. For larger λ it runs along the axis to the origin.',
  },
];
