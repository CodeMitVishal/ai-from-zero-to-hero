// Quiz for lessons/neuron-perceptron.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'In PyTorch\'s nn.Linear, what does one row of the weight matrix W correspond to?',
    step: 2,
    a: 'One neuron',
    wrong: ['One input example', 'One whole layer', 'One activation function'],
    why: 'Linear(in, out) stores an out × in weight matrix and a bias vector. Each row of W holds one neuron\'s weights, and the whole layer is computed as one matrix multiplication.',
  },
  {
    q: 'A neuron has weights (1, 1) and bias −1.5. What is its weighted sum z for the input x = (1, 1)?',
    num: 0.5, tol: 0.001, step: 3,
    why: 'z = 1×1 + 1×1 + (−1.5) = 0.5. With a step activation, z > 0 so the neuron outputs 1.',
  },
  {
    q: 'What is the only thing that differs between the solid and the dashed line in this step?',
    show: 7, step: 7,
    a: 'The bias, so the line slides without turning',
    wrong: ['The weights, so the line rotates', 'The activation, from step to sigmoid', 'The inputs, which move to new corners'],
    why: 'Changing only the bias moves the boundary without rotating it. The dashed line is b = −0.5, which computes OR instead of AND. The weights set the tilt.',
  },
  {
    q: 'Why can no single line in this picture get all four XOR points right?',
    show: 10, step: 10,
    a: 'The two 1-points sit on opposite corners of the square',
    wrong: ['A step activation cannot output 1 for two inputs', 'XOR would need a bias larger than 1', 'XOR needs more than two inputs to compute'],
    why: 'XOR is 1 when exactly one input is 1, and those points are diagonally opposite, so no straight line separates them. A hidden layer fixes this by re-describing the inputs.',
  },
  {
    q: 'A neuron with no bias can still compute AND on 0/1 inputs.',
    a: false, step: 7,
    why: 'Without a bias the boundary is forced through the origin, and even AND on 0/1 inputs becomes impossible. The bias is what lets the line slide away from the origin.',
  },
];
