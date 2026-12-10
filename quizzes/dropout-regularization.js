// Quiz for lessons/dropout-regularization.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Here p = 0.5 and the surviving activations add up to 2.80. What will their sum be after inverted dropout rescales them?',
    show: 3, step: 4,
    num: 5.6, tol: 0.005,
    why: 'Survivors are multiplied by 1 / (1 − p) = 1 / 0.5 = 2.00, so 2.80 × 2 = 5.60. Averaged over many masks the sum matches the 7.0 seen without dropout.',
  },
  {
    q: 'What does the gap between the two loss curves in this picture show?',
    show: 1, step: 1,
    a: 'Overfitting: the model is memorising the training points, noise included',
    wrong: ['Underfitting: the model is too small to fit the training points', 'Slow training: the learning rate is too low to converge', 'Normal noise: the two losses will meet if training continues'],
    why: 'Training loss falls to 0.03 while validation loss bottoms out early and climbs to 0.39. The curve bends to hit every point, noise included. That gap is overfitting.',
  },
  {
    q: 'At inference, the activations are multiplied by 1 / (1 − p) to make up for the units that were dropped in training.',
    step: 7,
    a: false,
    why: 'With inverted dropout the rescaling happens during training. At inference dropout is off and nothing is rescaled, so every unit is active and the sum is exactly 7.0.',
  },
  {
    q: 'In PyTorch you forget to call model.eval() before making predictions. What happens?',
    step: 7,
    a: 'Dropout stays active, so predictions become noisy and worse',
    wrong: ['The survivors get rescaled twice, so outputs double', 'Weight decay keeps shrinking the weights at inference', 'Early stopping restores an older checkpoint instead'],
    why: 'nn.Dropout is only the identity in evaluation mode. Without model.eval() random masks stay active in production and each prediction is made by a different thinned network.',
  },
  {
    q: 'Dropout acts inside the forward pass. Where does weight decay act?',
    step: 8,
    a: 'In the optimiser step, shrinking every weight a little',
    wrong: ['On the data, before it reaches the model', 'Around the whole loop, watching validation loss', 'Inside the forward pass, zeroing random weights'],
    why: 'Weight decay subtracts lr × weight_decay × w from every weight on each step. Augmentation acts on the data before the model, and early stopping wraps the whole training loop.',
  },
];
