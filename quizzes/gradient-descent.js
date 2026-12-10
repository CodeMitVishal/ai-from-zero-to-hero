// Quiz for lessons/gradient-descent.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Look at the slope measured here. Which way will the weight move on the next update, and why?',
    show: 3, step: 4,
    a: 'Right, because the slope is negative, so downhill is to the right',
    wrong: ['Left, because the slope is negative, so downhill is to the left', 'Left, because w must shrink to lower the loss', 'Nowhere, until the slope has been measured twice'],
    why: 'dL/dw = 2(w − 3) = −8 at w = −1. A negative slope means the loss falls as w increases, so stepping against the slope moves w to the right.',
  },
  {
    q: 'Compare this update with the earlier ones. Why is the step shorter, although the learning rate has not changed?',
    show: 5, step: 5,
    a: 'The slope is flatter near the bottom, so the steps shrink on their own',
    wrong: ['The learning rate is lowered automatically after each step', 'The loss curve changes shape as training goes on', 'Gradient descent halves its step after every update'],
    why: 'The step is the learning rate times the slope. Near the minimum the slope is smaller (−4.80 here, against −8.00 at the start), so the same η gives a shorter step.',
  },
  {
    q: 'At w = −1 the slope is −8 and the learning rate is 0.2. What is w after one update w ← w − η·slope?',
    num: 0.6, tol: 0.005, step: 4,
    why: 'w = −1 − 0.2 × (−8.00) = −1 + 1.6 = 0.60. The loss falls from 17.00 to 6.76.',
  },
  {
    q: 'Your training loss starts going up and then becomes NaN. What is the most likely cause?',
    step: 10,
    a: 'The learning rate is too high',
    wrong: ['The learning rate is too low', 'The input features were scaled', 'Training reached a flat spot'],
    why: 'Too large a learning rate makes each step overshoot the minimum, and past a critical value the overshoot grows every step and the loss explodes. Too low only makes training slow.',
  },
  {
    q: 'In the training loop, how do backpropagation and gradient descent split the work?',
    step: 3,
    a: 'Backpropagation supplies the gradient; the update step uses it',
    wrong: ['Backpropagation updates the weights; gradient descent checks them', 'Gradient descent computes the gradient; backpropagation applies it', 'Both compute the loss, on different batches of data'],
    why: 'Gradient descent is the update step of the loop. Backpropagation supplies the gradient, and the optimiser decides how to use it: w ← w − η·∇L.',
  },
];
