// Quiz for lessons/encoding-categoricals.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Why are these integer codes a problem for a linear model?',
    show: 3, step: 3,
    a: 'They invent an order and spacing that cities do not have',
    wrong: ['Integer codes cannot be multiplied by a weight', 'Three levels would need three integer columns', 'Sorting the levels throws away the city names'],
    why: 'A linear model multiplies the code by one weight, so Paris counts as twice Oslo. That suits small, medium, large, but for cities it is invented structure.',
  },
  {
    q: 'Oslo has 1 visit and it bought (mean 1.00). The global mean is 0.625 and m = 2. What is Oslo\'s smoothed target encoding?',
    step: 7,
    num: 0.75, tol: 0.005,
    why: '(1 × 1.00 + 2 × 0.625) / (1 + 2) = 2.25 / 3 = 0.75. Smoothing pulls a level seen only once towards the global mean.',
  },
  {
    q: 'Why is this in-sample target value for row 4 a problem?',
    show: 8, step: 8,
    a: 'Its own label helped compute its feature',
    wrong: ['Oslo has too few visits to be encoded', 'The global mean was left out of the blend', 'Oslo shares a hash bucket with Lima'],
    why: 'Row 4\'s in-sample value, 0.75, was built from its own answer. Encoded from the other seven rows only, it is 0.57. Encode each training row from data that excludes it.',
  },
  {
    q: 'What is the price of using the hashing trick for a category?',
    step: 9,
    a: 'Two levels can collide and become indistinguishable',
    wrong: ['A vocabulary of every level must be stored', 'New levels that appear later break the pipeline', 'The width grows with the number of levels'],
    why: 'Hashing fixes the width in advance and stores no vocabulary, so new levels never break it. The cost is collisions, as with Lima and Paris landing in one bucket.',
  },
  {
    q: 'Looking up an embedding row by integer id gives the same result as multiplying a one-hot vector by the embedding table.',
    step: 10,
    a: true,
    why: 'Selecting a row is mathematically the same as multiplying a one-hot vector by the table, without ever building the one-hot vector. Token embeddings work the same way.',
  },
];
