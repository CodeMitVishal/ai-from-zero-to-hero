// Quiz for lessons/vanishing-gradients-init-residuals.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'This step adds a path around each layer. Why does it keep the gradient from fading away?',
    show: 7, step: 7,
    a: 'Its derivative includes an identity term the gradient can always pass through',
    wrong: ['It multiplies the gradient by the slope of a sigmoid', 'It scales the gradient down whenever it gets too long', 'It redraws the weights at the He scale on each step'],
    why: 'Going backwards the gradient is multiplied by I + ∂F/∂x. However small F\'s own factor becomes, the identity term gives a direct route from the loss to every layer.',
  },
  {
    q: 'In this picture every layer multiplies the gradient by the same factor above 1. Roughly how large is the product over ten layers?',
    show: 3, step: 3,
    num: 58, tol: 0.5,
    why: '1.5¹⁰ is about 58, so the early layers get huge updates and the gradient explodes. Factors a bit above 1 multiply up quickly over many layers.',
  },
  {
    q: 'Which initialisation is designed for layers with a ReLU activation?',
    step: 5,
    a: 'He: variance 2 / fan_in',
    wrong: ['Xavier: variance 2 / (fan_in + fan_out)', 'Constant: every weight the same value', 'Zero: every weight starts at 0'],
    why: 'He initialisation uses 2 / fan_in to compensate for ReLU zeroing about half of its inputs. Xavier suits tanh, and equal or zero weights never let units become different.',
  },
  {
    q: 'In this step two units start with identical weights. What happens to them during training?',
    show: 6, step: 6,
    a: 'They get identical gradients and stay copies of each other',
    wrong: ['Their gradients explode and the loss turns to NaN', 'The optimiser pulls them apart after a few steps', 'One of them is switched off by the residual path'],
    why: 'Identical weights give identical outputs and identical gradients (2, 4, 6 for both in the lesson), so the units never become different. Random starting values break the symmetry.',
  },
  {
    q: 'Where in the training loop is gradient clipping applied?',
    step: 9,
    a: 'After the backward pass, before the optimiser step',
    wrong: ['Before training, when the weights are drawn', 'Inside each residual block, during the forward pass', 'After the optimiser step, on the updated weights'],
    why: 'clip_grad_norm_ is called between backward() and optimizer.step(). It only shortens a gradient that is too long, so it guards against explosion but cannot fix vanishing.',
  },
];
