// Quiz for lessons/chain-rule.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'In this step, why is the gradient on its way to w multiplied by 3?',
    show: 7, step: 7,
    a: 'Multiplication hands w the value of the other input, x',
    wrong: ['Addition passes the gradient on, multiplied by 3', 'Squaring gives three times its input', 'The gradient is scaled by the number of paths'],
    why: 'In p = w · x, the slope with respect to w is x = 3. Multiplication hands each input the value of the other input, while addition passes a gradient through unchanged.',
  },
  {
    q: 'With w = 2, x = 3, b = 1 and target t = 10, run the forward pass of L = (w · x + b − t)². What is L?',
    step: 2,
    num: 9, tol: 0,
    why: 'p = 2 × 3 = 6, s = 6 + 1 = 7, e = 7 − 10 = −3, and L = (−3)² = 9. Every intermediate value is kept for the backward pass.',
  },
  {
    q: 'Here w gets a second route to the output. How is its total gradient found?',
    show: 10, step: 10,
    a: 'Add the gradients carried by both paths',
    wrong: ['Keep the gradient from the newer path', 'Multiply the gradients of the two paths', 'Keep only the larger of the two gradients'],
    why: 'The total derivative is the sum over paths: ∂J/∂w = −18 + 4 = −14. Overwriting instead of adding where paths meet is the classic bug in a hand-written backward pass.',
  },
  {
    q: 'Why do frameworks compute gradients backwards from the loss instead of pushing a nudge forward from each weight?',
    step: 11,
    a: 'One backward sweep reuses shared work and yields every gradient',
    wrong: ['Forward nudges cannot pass through addition or squaring', 'The forward pass does not keep its intermediate values', 'Only the backward direction can handle a value with two paths'],
    why: 'A model has millions of weights and one loss. Working backwards computes each intermediate slope once and reuses it upstream, costing a small constant multiple of the forward pass.',
  },
  {
    q: 'In PyTorch, .grad is reset automatically after every backward call, so you never need to clear it yourself.',
    step: 11,
    a: false,
    why: 'Gradients accumulate: .grad is added to on every backward call, so you must zero it between optimiser steps.',
  },
];
