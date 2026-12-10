// Quiz for lessons/multi-head-attention.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Here d_model = 512 and h = 8. How many dimensions does each head work in?',
    show: 9, step: 9,
    num: 64, tol: 0,
    why: 'Each head projects into d_k = d_model / h dimensions: 512 / 8 = 64. That is why the total number of weights stays the same as h changes.',
  },
  {
    q: 'Why is the attention of "it" in this picture a blurred average?',
    show: 2, step: 2,
    a: 'One softmax has to share its weight among all its needs',
    wrong: ['Its query has too few dimensions to match anything', 'Its scores were divided by √d_k one time too many', 'Its values were averaged before the softmax ran'],
    why: 'With one head, "it" gets a single set of weights that sum to 1. Its needs compete for that budget: 51% on "sat" and 34% on "cat", blurred into one average.',
  },
  {
    q: 'Each head has now blended its own values. What happens to the head outputs next?',
    show: 6, step: 7,
    a: 'They are concatenated and then mixed by W_O',
    wrong: ['They are averaged into one d_k vector', 'They are summed and passed to a softmax', 'Only the head with the largest weight is kept'],
    why: 'Head outputs are placed side by side, not averaged, which brings the width back to d_model. The output projection W_O then lets information from different heads combine.',
  },
  {
    q: 'Doubling the number of heads roughly doubles the weights and compute of an attention layer.',
    step: 9,
    a: false,
    why: 'Each head works in d_model / h dimensions, so more heads means narrower heads. The total stays about the same as one full-width head: 1,048,576 weights for d_model = 512, whatever h is.',
  },
  {
    q: 'Which tool lets you zero out a single head to measure what it contributes?',
    step: 10,
    a: 'TransformerLens',
    wrong: ['BertViz', 'PyTorch nn.MultiheadAttention', 'nanoGPT'],
    why: 'TransformerLens exposes each head\'s output as a separate hook point that can be zeroed or patched. BertViz draws each head\'s attention pattern, but a pattern alone is not the head\'s effect.',
  },
];
