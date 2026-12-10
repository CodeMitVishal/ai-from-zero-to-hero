// Quiz for lessons/entropy-cross-entropy.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'In this step, what happens to the surprise each time the probability is halved?',
    show: 2, step: 2,
    a: 'It goes up by exactly one more bit',
    wrong: ['It doubles each time', 'It drops by one bit each time', 'It stays fixed at one bit'],
    why: 'Surprise is −log₂ p: 1 bit at 1/2, 2 bits at 1/4, 3 bits at 1/8. The logarithm turns halving the probability into adding one bit.',
  },
  {
    q: 'Reality p has entropy 1.75 bits. A uniform model q gives a cross-entropy of 2 bits. What is KL(p‖q) in bits?',
    step: 7,
    num: 0.25, tol: 0.005,
    why: 'Cross-entropy = entropy + KL, so KL = 2 − 1.75 = 0.25 bits: the extra surprise paid for believing q when the truth is p.',
  },
  {
    q: 'A model applies softmax to its outputs, then passes them to PyTorch nn.CrossEntropyLoss. What goes wrong?',
    step: 9,
    a: 'Softmax is applied twice, which flattens the gradients',
    wrong: ['The loss is reported in bits instead of nats', 'The loss turns into a KL divergence instead', 'Nothing, since the loss expects probabilities'],
    why: 'nn.CrossEntropyLoss takes raw logits and applies log-softmax itself. Applying softmax first silently does it twice and flattens the gradients.',
  },
  {
    q: 'What does the number computed in this step say about the model?',
    show: 11, step: 11,
    a: 'It is about as unsure as choosing evenly among 3.5 tokens',
    wrong: ['It predicted about 3.5 of the four tokens wrongly', 'It loses about 3.5 bits on every token', 'It gave the whole sequence a 3.5% probability'],
    why: 'Perplexity is the exponential of the mean loss in nats: e^1.24 = 3.46. It is roughly the number of equally likely choices the model is hesitating between at each step.',
  },
  {
    q: 'KL(p‖q) and KL(q‖p) are always equal, so KL divergence works as a distance.',
    step: 7,
    a: false,
    why: 'KL is not symmetric. KL(p‖q) and KL(q‖p) generally differ and punish different mistakes, so KL is not a distance.',
  },
];
