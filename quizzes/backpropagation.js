// Quiz for lessons/backpropagation.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Backpropagation computes the gradients and then updates the weights.',
    a: false, step: 11,
    why: 'Backpropagation only computes gradients. Changing the weights is the optimiser\'s job, which runs afterwards. The two are confused because they always appear together.',
  },
  {
    q: 'The backward pass gives ∂L/∂w = −7.00. With learning rate 0.05, what does the optimiser turn w = 0.50 into?',
    num: 0.85, tol: 0.005, step: 11,
    why: 'w = 0.50 − 0.05 × (−7.00) = 0.50 + 0.35 = 0.85. A fresh forward pass then gives L = 1.93, down from 4.25.',
  },
  {
    q: 'Why does w receive gradient from two places in this graph?',
    show: 9, step: 9,
    a: 'It feeds both p = w·x and the penalty r = w², and the paths add up',
    wrong: ['The backward pass visits every node twice', 'The gradient is averaged with the bias gradient', 'The loss is differentiated once per input'],
    why: 'When one value feeds several later nodes, it gets a gradient from each and they add: −8.00 via p plus 1.00 via r gives −7.00.',
  },
  {
    q: 'What local derivative does the multiplication node in this step use for w?',
    show: 8, step: 8,
    a: 'The other input, x',
    wrong: ['The weight w itself', 'Always 1', 'Twice the weight, 2w'],
    why: 'For p = w·x the derivative with respect to w is the other input, x = 2. So w gets −4.00 × 2 = −8.00 from this path. A sum passes 1; a square passes 2w.',
  },
  {
    q: 'In PyTorch you forget to call optimizer.zero_grad() between steps. What happens?',
    step: 11,
    a: 'Each step uses the sum of old and new gradients',
    wrong: ['backward() resets the gradients anyway', 'The weights stop updating entirely', 'The forward pass is skipped on later steps'],
    why: '.grad accumulates across backward() calls. Without resetting it, each step adds the new gradient to the old ones. The gradients are normally reset after the optimiser step.',
  },
];
