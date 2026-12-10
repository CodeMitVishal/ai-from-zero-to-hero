// Quiz for lessons/self-attention.js. Written only from that lesson's text and numbers.
// step: the animation step that teaches it ("Watch step N again"). show: a step played inside the question.
export default [
  {
    q: 'In self-attention, what does a token\'s query vector represent?',
    step: 2,
    a: 'What this token is looking for',
    wrong: ['What this token can offer to others', 'What this token hands over if selected', 'Where this token sits in the sentence'],
    why: 'The query says what a token is looking for, the key what it can offer, and the value what it hands over if selected.',
  },
  {
    q: 'The query of "it" is (1.8, 0.2) and the key of "cat" is (1.6, 0.4). What is their score in the next step?',
    show: 3, step: 4,
    num: 2.96, tol: 0.005,
    why: 'The query of "it" is (1.8, 0.2) and the key of "cat" is (1.6, 0.4): 1.8 × 1.6 + 0.2 × 0.4 = 2.88 + 0.08 = 2.96.',
  },
  {
    q: 'In this step, the scores are divided by √d_k. Why?',
    show: 5, step: 5,
    a: 'Large scores would saturate the softmax',
    wrong: ['To make the weights sum to 1', 'To hide tokens that come later', 'To add the position of each token'],
    why: 'Raw dot products grow with the number of dimensions and would push softmax where it barely learns. Making the weights sum to 1 is the softmax\'s job, in the next step.',
  },
  {
    q: 'This grid hides the cells above the diagonal. How is that done?',
    show: 10, step: 10,
    a: 'Their scores are set to −∞ before the softmax',
    wrong: ['Their weights are set to 0 after the softmax', 'Those tokens are deleted from the input', 'Their values are multiplied by 0.5'],
    why: 'The mask works on the scores before softmax, so those weights become exactly 0 and each row still sums to 1. Masking afterwards would break the sum.',
  },
  {
    q: 'Doubling the context length roughly does what to the cost of attention?',
    step: 9,
    a: 'Quadruples it',
    wrong: ['Doubles it', 'Leaves it unchanged', 'Halves it'],
    why: 'Every token compares with every other token, an n × n grid, so the cost grows with the square of the sequence length.',
  },
];
