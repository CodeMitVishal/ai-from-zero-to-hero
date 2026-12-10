// Quiz for lessons/knn.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Compared with most models, where does k-NN spend its computing time?',
    step: 10,
    a: 'At prediction time, comparing each query with every stored point',
    wrong: ['At training time, fitting weights to the examples', 'Evenly between training and prediction', 'Once at indexing time, so queries cost nothing'],
    why: 'Training is just storing the examples. Each brute-force query computes N distances over d features, O(N·d), which is the problem vector indexes exist to solve.',
  },
  {
    q: 'The query is at (5.4, 4.8) and the nearest stored point is at (5.5, 3.5). What is the straight-line distance between them?',
    num: 1.3, tol: 0.01, step: 3,
    why: '√(0.10² + 1.30²) = √(0.01 + 1.69) ≈ 1.30. This is the closest of the 16 distances, so it heads the sorted list.',
  },
  {
    q: 'Why does the lone class A point own an island inside class B territory in this map?',
    show: 6, step: 6,
    a: 'With k = 1 every stored point rules the area nearest to it',
    wrong: ['It is the query point that is being classified', 'Class A has more points in that part of the plane', 'Its features were recorded in different units'],
    why: 'With k = 1 the prediction copies the single nearest example, so a stray or noisy point gets its own island. Larger k outvotes it but loses detail.',
  },
  {
    q: 'What label does the query get in this step, and why?',
    show: 5, step: 5,
    a: 'B, because 2 of its 3 nearest neighbours are B',
    wrong: ['A, because its single nearest neighbour is A', 'B, because class B has more points overall', 'A, because the A points are closer on average'],
    why: 'Among the 3 nearest there is 1 vote for A and 2 for B. The majority wins, so the query is labelled B.',
  },
  {
    q: 'One feature is recorded in units ten times smaller, so its numbers become ten times bigger. What happens to k-NN?',
    step: 9,
    a: 'That feature dominates every distance and the neighbours change',
    wrong: ['Nothing, since the vote only counts labels', 'That feature is ignored in every distance', 'Only the speed of the search changes'],
    why: 'Distance adds up differences across features, so a feature in large numbers drowns out the rest. In the lesson 1 of the 3 nearest neighbours becomes a different point. Always standardise first.',
  },
];
