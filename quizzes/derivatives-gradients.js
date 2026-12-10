// Quiz for lessons/derivatives-gradients.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'As the nudge h in this picture keeps shrinking towards zero, what does the line through the two points become?',
    show: 4, step: 5,
    a: 'The tangent, whose slope 2 is the derivative f′(2)',
    wrong: ['A flat line, because the two points meet', 'A vertical line, because h is almost zero', 'The curve itself, with slope x + h/2'],
    why: 'The ratio x + h/2 closes in on 2 as h shrinks. In the limit the line touches the curve at one point: the tangent, and its slope is the derivative.',
  },
  {
    q: 'For f(x) = ½x² the slope ratio over a nudge h is x + h/2. What is the ratio at x = 2 with h = 0.5?',
    step: 3,
    num: 2.25, tol: 0.005,
    why: 'x + h/2 = 2 + 0.5 / 2 = 2 + 0.25 = 2.25. With h = 0.1 it is 2.05, closing in on the derivative 2.',
  },
  {
    q: 'You want f to get smaller from this point. Which way should you step?',
    show: 10, step: 11,
    a: 'Against the gradient: in the direction [-2, -1]',
    wrong: ['Along the gradient: in the direction [2, 1]', 'Along the contour line through the point', 'Along the gradient [2, 1], but with a smaller step'],
    why: 'The gradient [2, 1] points where f rises fastest. To reduce f you step against it, −∇f = [-2, -1]. Gradient descent repeats this with the weights as inputs and the loss as f.',
  },
  {
    q: 'If the gradient at a point is zero, the point must be a minimum.',
    step: 6,
    a: false,
    why: 'Zero means the curve is flat there. Maxima, saddle points and flat plateaus all have zero or near-zero gradient too, not only the bottom of a valley.',
  },
  {
    q: 'In training, what are finite differences (nudging each input by a tiny amount) used for?',
    step: 12,
    a: 'Checking that a hand-written gradient is correct',
    wrong: ['Computing the exact gradient of every weight', 'Replacing backward() when a model is large', 'Choosing the step size for gradient descent'],
    why: 'Finite differences cost extra evaluations for every input and are only approximate. Training gets exact gradients from reverse-mode automatic differentiation, such as PyTorch autograd.',
  },
];
