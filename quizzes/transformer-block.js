// Quiz for lessons/transformer-block.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'In a 12-block model, all 12 blocks share one set of attention and MLP weights.',
    step: 9,
    a: false,
    why: 'Every block has the same wiring but its own weights. A 12-block model has 12 separate attention layers and 12 separate MLPs.',
  },
  {
    q: 'Which part of the block is at work in this step, and what makes it special?',
    show: 3, step: 3,
    a: 'Attention: the only step where rows exchange information',
    wrong: ['The MLP: each row is widened to four times its size', 'LayerNorm: each row is rescaled to mean 0', 'Unembedding: each row gets one score per word'],
    why: 'Attention mixes the rows each token is allowed to see. Here "sat" reads 10% "the", 60% "cat" and 30% itself. Every other part of the block works on each row alone.',
  },
  {
    q: 'The attention output is added to the stream in this step. What does the first value for "cat" become?',
    show: 4, step: 4,
    num: 1.72, tol: 0.005,
    why: 'The first value for "cat" goes from 1.20 to 1.72. The output is added, not written over, so everything the stream held before is still in there.',
  },
  {
    q: 'How does the MLP sub-layer differ from attention?',
    step: 6,
    a: 'It works on each position alone and never sees the neighbours',
    wrong: ['It mixes information between all of the positions', 'It overwrites the stream instead of adding to it', 'It shares one set of weights across every block'],
    why: 'The MLP uses the same weights for every row, widens each one about four times, applies GELU and projects back. Attention is what moves information between positions.',
  },
  {
    q: 'You copy a block diagram from the 2017 Transformer paper. Why might it not match GPT-style code?',
    step: 2,
    a: 'The paper normalises after each addition; GPT-2 before each sub-layer',
    wrong: ['The paper has no residual connections around its sub-layers', 'The paper places the MLP before attention in each block', 'The paper uses RMSNorm where GPT-2 uses LayerNorm'],
    why: 'The 2017 Transformer is post-norm. GPT-2 and nearly every LLM since are pre-norm: each sub-layer reads a normalised copy and the stream itself is left untouched.',
  },
];
