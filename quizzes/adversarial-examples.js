// Quiz for lessons/adversarial-examples.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'To craft an adversarial example, what does the Fast Gradient Sign Method take the gradient of the loss with respect to?',
    step: 3,
    a: 'The input, so it can make the loss larger',
    wrong: ['The weights, so it can make the loss smaller', 'The weights, so it can make the loss larger', 'The training labels, so it can flip them'],
    why: 'Training moves the weights to lower the loss. The attacker leaves the weights alone and moves the input to raise the loss, stepping each value by ε in the sign of the gradient.',
  },
  {
    q: 'In this step every pixel moves by ε in its harmful direction. By about how much does the score z change?',
    show: 6, step: 6,
    num: 2.03, tol: 0.01,
    why: 'In a linear model the shift is about ε × Σ|w| = 0.10 × 20.3 = 2.03. The score drops from 3.60 to 1.57 and p(vertical) from 0.97 to 0.83.',
  },
  {
    q: 'In this step random changes of the same size flip none of the 200 labels. Why?',
    show: 9, step: 9,
    a: 'Their ups and downs cancel out across the pixels',
    wrong: ['Random noise is clipped back to zero', 'The model was trained to ignore noise', 'Noise changes the weights rather than the score'],
    why: 'With random signs the shifts partly cancel: the score moved 0.47 on average against 2.03 for gradient signs. Direction matters, not size.',
  },
  {
    q: 'An attacker who cannot see your model\'s weights cannot craft adversarial examples against it.',
    step: 12,
    a: false,
    why: 'Adversarial examples often transfer between models trained for the same task, and gradients can be estimated from queries alone.',
  },
  {
    q: 'What does adversarial training buy you, according to the lesson?',
    step: 11,
    a: 'Margin against the change it was trained on, usually at some clean-accuracy cost',
    wrong: ['Immunity to every small change of the input', 'Better clean accuracy with no extra compute', 'Safety by making the gradient hard to compute'],
    why: 'It raises the ε needed for the perturbation type it was trained on. At ε = 0.30 the hardened toy model still scores only 1%. Robustness must be measured under attack.',
  },
];
