// Quiz for lessons/optimizers.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'In the training loop, what does the optimiser receive from backpropagation?',
    step: 11,
    a: 'One gradient per parameter',
    wrong: ['The learning-rate schedule', 'The loss value only', 'The already updated weights'],
    why: 'Backpropagation hands the optimiser one gradient per parameter. The optimiser turns those into updates, and the scheduler adjusts the learning rate for the next step.',
  },
  {
    q: 'With β₁ = 0.9, Adam\'s bias correction divides m by 1 − β₁ᵗ. By what factor does that scale m on step 1?',
    num: 10, step: 7,
    why: '1 / (1 − 0.9¹) = 1 / 0.1 = 10. After one step m is only −0.4, a tenth of the gradient −4; the correction restores m̂ = −4.0, and it fades to close to 1 by step 30.',
  },
  {
    q: 'Why does SGD zig-zag between the valley walls in this picture?',
    show: 3, step: 3,
    a: 'One learning rate must suit both directions, and the steep one caps it',
    wrong: ['The learning rate is lowered too fast over time', 'The gradient points along the valley floor', 'Momentum carries it past the minimum each step'],
    why: 'The loss rises 20 times faster across the valley. η must stay below 0.1 to be stable there, which is far too small along the valley, so SGD bounces across while creeping forward.',
  },
  {
    q: 'The gradients here are −4 and 20, yet both parameters move the same distance. Why?',
    show: 6, step: 6,
    a: 'Adam divides each averaged gradient by that parameter\'s typical gradient size',
    wrong: ['Adam clips every gradient to the same fixed value', 'Adam averages the gradients of both parameters first', 'Momentum has cancelled the larger gradient'],
    why: 'Adam divides m̂ by √v̂, a running root-mean-square of the gradient. On step 1 both parameters therefore move by the learning rate, 0.3 in this toy.',
  },
  {
    q: 'You switch from SGD to Adam. Should you keep the same learning rate?',
    step: 11,
    a: 'No: a good SGD rate and a good Adam rate can differ by orders of magnitude',
    wrong: ['Yes: the learning rate means the same in both', 'Yes: Adam ignores the learning rate entirely', 'No: Adam always needs exactly ten times more'],
    why: 'Adam normalises the step size, so its learning rate works on a different scale from SGD\'s. Reusing a rate across optimisers is a common mistake.',
  },
];
