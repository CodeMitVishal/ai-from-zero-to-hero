// Quiz for lessons/rnn-lstm.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'An LSTM has unlimited memory, because its cell state can carry information across any number of steps.',
    step: 10,
    a: false,
    why: 'An LSTM remembers longer than a plain RNN, but everything it knows about the past still has to pass through fixed-size states.',
  },
  {
    q: 'Why does the gradient shown in this step shrink so much over a long sequence?',
    show: 6, step: 6,
    a: 'Each step back multiplies it by a similar factor below 1',
    wrong: ['The hidden state is reset to zero at every step', 'Each step uses its own separate set of weights', 'The forget gate removes part of it at every step'],
    why: 'Moving back one step multiplies the gradient by w_h and the tanh slope. In the lesson that is about 0.60 per step, so 20 steps would leave 3.6 × 10⁻⁵.',
  },
  {
    q: 'With the forget gate shown here, what fraction of the gradient reaches the first step along the cell state?',
    show: 8, step: 8,
    num: 0.71, tol: 0.005,
    why: 'Going back one step along the cell state multiplies the gradient by f only, so with f = 0.95 it fades slowly: 0.71 arrives, where the plain RNN delivered only 0.02.',
  },
  {
    q: 'What lets an LSTM keep both memory and gradient alive over many steps?',
    step: 8,
    a: 'A forget gate near 1 on the cell state',
    wrong: ['A forget gate near 0 on the cell state', 'An output gate that reveals the whole cell', 'A tanh applied to the cell state at each step'],
    why: 'The cell state is only scaled and added to. When the forget gate stays near 1, the cell state and the gradient flowing back along it pass almost unchanged across many steps.',
  },
  {
    q: 'Which two limits of RNNs was the transformer designed to remove?',
    step: 10,
    a: 'Steps run one after another, and the past is squeezed into one state',
    wrong: ['Each step needs new weights, and memory grows with length', 'They cannot use backpropagation, and need fixed-length input', 'They run too much in parallel, and keep too many states'],
    why: 'Step t cannot be computed before step t − 1, so there is no parallelism, and the distant past must fit through one fixed-size state. Attention lets every position look at every other at once.',
  },
];
