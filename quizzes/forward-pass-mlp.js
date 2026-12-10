// Quiz for lessons/forward-pass-mlp.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'A layer takes 3 inputs and has 2 output units, each with a bias. How many parameters does it have?',
    num: 8, step: 8,
    why: 'The weight matrix is (units out × units in) = 2 × 3 = 6 weights, plus 2 biases: 8 parameters. The general rule is out × in + out.',
  },
  {
    q: 'Why is one hidden unit shown switched off in this step?',
    show: 5, step: 5,
    a: 'ReLU replaced its negative value with 0',
    wrong: ['All of its weights are zero', 'Softmax gave it a tiny probability', 'It has no bias term of its own'],
    why: 'Before the activation the layer gave z = (0.50, 1.50, −1.00). ReLU replaces every negative number with 0, so h = (0.50, 1.50, 0.00) and one unit is off for this input.',
  },
  {
    q: 'What kind of numbers does the last layer produce in this step?',
    show: 6, step: 6,
    a: 'Raw scores called logits, which can be any real number',
    wrong: ['Probabilities that add up to 1', 'Gradients, one for each class', 'Hidden values after a ReLU'],
    why: 'The last layer has no activation. Its outputs, here (−0.80, 1.05), are logits: higher means more likely. Softmax then turns them into probabilities.',
  },
  {
    q: 'How does a forward pass at inference time differ from one during training?',
    step: 10,
    a: 'It keeps no intermediate values for gradients, so tracking can be off',
    wrong: ['It also runs a backward pass to check the output', 'It uses a different set of weight matrices', 'It must process one example at a time'],
    why: 'In training the forward pass stores every intermediate value for backpropagation. Inference needs none of that: serving a model is the forward pass alone, with gradient tracking switched off.',
  },
  {
    q: 'A batch of B inputs, each of width d, goes through the network. What changes from layer to layer?',
    step: 9,
    a: 'Only the feature dimension; the batch dimension B stays',
    wrong: ['Only the batch dimension B', 'Both B and the feature dimension', 'Nothing; every layer keeps (B × d)'],
    why: 'Each example is one row of X with shape (B × d). Every layer keeps the batch dimension B and changes only the feature dimension.',
  },
];
