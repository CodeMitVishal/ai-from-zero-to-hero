// Quiz for lessons/token-positional-embeddings.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Without position information, why would these two sentences look identical to the model?',
    show: 4, step: 4,
    a: 'Self-attention treats its input as a set and ignores order',
    wrong: ['The tokeniser drops word order before the lookup', 'Attention only reads the first token of each sentence', 'The MLP averages both sentences into one vector'],
    why: 'Self-attention compares every token with every other and takes weighted sums. Shuffle the rows and the outputs shuffle the same way, so order has to be injected separately.',
  },
  {
    q: 'Both copies of "the" got the same row from the table. Why do they differ in this step?',
    show: 6, step: 6,
    a: 'A different position vector was added to each copy',
    wrong: ['Each copy was looked up in a different row of E', 'Attention has already mixed in their neighbours', 'A position vector was appended, widening each one'],
    why: 'The position vector is added to the token vector, so the width stays d_model. The two copies of "the" now differ: 0.20 against 0.34 in the first dimension.',
  },
  {
    q: 'GPT-2 small\'s token embedding table is 50,257 × 768. About how many million weights is that?',
    step: 2,
    num: 38.6, tol: 0.05,
    why: 'One row per vocabulary entry and one column per dimension: 50,257 × 768 is about 38.6 million weights, all learned like any other weight.',
  },
  {
    q: 'Where does RoPE put the position information?',
    step: 8,
    a: 'It rotates queries and keys inside every attention layer',
    wrong: ['It adds a vector to each token embedding at the input', 'It rotates the value vectors before the weighted sum', 'It learns one table row for every position'],
    why: 'RoPE leaves the input, the values and the residual stream alone. It turns each pair of query and key dimensions by an angle proportional to position, so scores depend on distance.',
  },
  {
    q: 'GPT-2 can handle a 2,000-token input as long as there is enough memory, since its positions are learned.',
    step: 7,
    a: false,
    why: 'Learned positions come from a table with a fixed number of rows, 1,024 in GPT-2. Inputs longer than the table cannot be represented, however much memory you have.',
  },
];
