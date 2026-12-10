// Quiz for lessons/normalization-layers.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'In evaluation mode, BatchNorm normalises a single example with running averages of the mean and variance saved during training.',
    step: 6,
    a: true,
    why: 'One example on its own has no batch to compare with, so BatchNorm keeps running averages during training and uses them in evaluation mode. That gives it two behaviours.',
  },
  {
    q: 'Why do transformers use LayerNorm rather than BatchNorm?',
    step: 8,
    a: 'It normalises each token on its own, so nothing depends on the batch',
    wrong: ['It keeps running averages that make inference more stable', 'It normalises each feature using the other examples', 'It skips the division, which keeps the signs of values'],
    why: 'LayerNorm takes statistics across the features of one example or token position. It behaves the same in training and inference, works with a batch of one and suits varying lengths.',
  },
  {
    q: 'LayerNorm is applied to the sample shown here. What does its first value become, before γ and β?',
    show: 7, step: 7,
    num: 1.41, tol: 0.01,
    why: 'Subtract the mean and divide by the standard deviation: (4.0 − 3.00) / 0.71 = 1.41. The whole row becomes (1.41, −1.41, 0.00, 0.00).',
  },
  {
    q: 'You train with BatchNorm and a batch of only two examples. What happens to each feature?',
    step: 4,
    a: 'It normalises to +1 and −1, however far apart the two values were',
    wrong: ['It normalises to 0 for both examples, whatever the values', 'It switches to the running averages instead of the batch', 'It is left unchanged because the batch is too small'],
    why: 'With two examples every feature normalises to +1 and −1, so how far apart the values were is lost. Statistics from tiny batches are noisy, which makes BatchNorm unreliable there.',
  },
  {
    q: 'Compared with LayerNorm, what does the normalisation in this step leave out?',
    show: 9, step: 9,
    a: 'Subtracting the mean',
    wrong: ['Dividing by a measure of size', 'The learned scale per feature', 'Working within a single example'],
    why: 'RMSNorm divides each example\'s vector by its root-mean-square and applies a learned gain, with no mean subtracted. It is cheaper, works about as well, and LLaMA-family models use it.',
  },
];
