// Quiz for lessons/activation-functions.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Why is the result of stacking these two layers still a straight line?',
    show: 2, step: 2,
    a: 'A linear function fed into another linear function is still linear',
    wrong: ['The second layer has a negative weight', 'The bias of the first layer cancels the second', 'Two layers are too few to form a curve'],
    why: 'y = −0.5·(2x + 1) + 3 = −1·x + 2.5. Any number of linear layers collapses into one; an activation such as ReLU is needed to bend the line.',
  },
  {
    q: 'Five layers all sit at z = 1, where the sigmoid slope is 0.196612 (weights ignored). What does the gradient shrink to, 0.196612⁵?',
    num: 0.00029, tol: 0.000005, step: 9,
    why: 'Backpropagation multiplies by the slope once per layer: 0.196612⁵ ≈ 0.00029. With ReLU the factor would be 1⁵ = 1. Small slopes make gradients vanish.',
  },
  {
    q: 'What does the flat part of this curve, far from zero, mean for training?',
    show: 5, step: 5,
    a: 'The slope is nearly 0 there, so gradients through it shrink',
    wrong: ['The output there is an exact probability of 0 or 1', 'The unit learns fastest where the curve is flat', 'The slope there is exactly 1, like ReLU'],
    why: 'Sigmoid saturates: far from zero it is almost flat, and its slope is never above 0.25. Backpropagation multiplies by that slope, so gradients shrink layer by layer.',
  },
  {
    q: 'You apply softmax to the logits, then pass the result to PyTorch\'s CrossEntropyLoss. What is wrong?',
    step: 10,
    a: 'The loss expects raw logits and applies softmax itself',
    wrong: ['Nothing; the loss needs probabilities as input', 'Softmax should be applied after the loss instead', 'The logits should go through ReLU first'],
    why: 'Softmax belongs at the output, often inside the loss function. CrossEntropyLoss expects raw logits, so applying softmax first applies it twice.',
  },
  {
    q: 'What is a "dying ReLU"?',
    step: 7,
    a: 'A unit whose input is always negative, so its slope is 0 and it stops learning',
    wrong: ['A unit whose output grows without limit', 'A unit that saturates near 1 like a sigmoid', 'A unit whose slope never rises above 0.25'],
    why: 'ReLU has slope 0 for negative inputs. A unit whose input is negative for every example receives no gradient and can stay switched off. Poor initialisation or a high learning rate can cause it.',
  },
];
