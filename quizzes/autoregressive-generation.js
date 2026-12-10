// Quiz for lessons/autoregressive-generation.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'What turns these raw scores into the chance of each possible next token?',
    show: 3, step: 4,
    a: 'Softmax, which makes them positive and sum to 1',
    wrong: ['Temperature, which divides them by the length', 'The causal mask, which hides later positions', 'Cross-entropy, which takes −ln of each score'],
    why: 'Logits can be any real number. Softmax turns them into positive numbers that sum to 1, a probability for every token in the vocabulary: "sat" gets 73%.',
  },
  {
    q: 'This sequence has 2 tokens. One token is chosen and appended. How many tokens go into the next forward pass?',
    show: 5, step: 6,
    num: 3, tol: 0,
    why: 'The chosen token is appended and the longer sequence, now 2 + 1 = 3 tokens, goes through the model again from the start. One forward pass buys exactly one token.',
  },
  {
    q: 'A model can go back and revise an earlier token once it sees where its answer is heading.',
    step: 5,
    a: false,
    why: 'There is no draft that gets revised. Each token is committed and appended, and later tokens are built on it, so an early choice cannot be taken back.',
  },
  {
    q: 'A response stopped because it reached the token limit. What should you assume?',
    step: 8,
    a: 'The text may be cut off, so check the stop reason',
    wrong: ['The call failed and returned an error', 'The model chose to end with its end token', 'The answer is complete, only shorter than usual'],
    why: 'Hitting the token limit is not an error; the text is simply cut off. The API reports whether the loop ended on an end-of-sequence token, a stop string or the limit.',
  },
  {
    q: 'In a chat app, how does the model know what was said in earlier turns?',
    step: 10,
    a: 'The app sends the whole conversation again on every turn',
    wrong: ['The model stores each conversation in its weights', 'The model keeps a hidden state between API calls', 'The provider fine-tunes the model after each turn'],
    why: 'The model keeps nothing from one call to the next. The whole conversation is sent and processed again each turn, so the input grows with every message.',
  },
];
