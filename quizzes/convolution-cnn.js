// Quiz for lessons/convolution-cnn.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'The kernel keeps sliding at stride 1 across this 6 × 6 image, with no padding. How many cells wide will the feature map be?',
    show: 4, step: 5,
    num: 4, tol: 0,
    why: 'Output size is ⌊(n + 2p − k)/s⌋ + 1 = ⌊(6 + 0 − 3)/1⌋ + 1 = 4. The kernel fits in 4 places across a 6-pixel row, so the map is 4 × 4.',
  },
  {
    q: 'In this step, how is the number in the first output cell produced?',
    show: 3, step: 3,
    a: 'The sum of each kernel weight times the pixel beneath it',
    wrong: ['The largest pixel value inside the kernel window', 'The average of the nine kernel weights', 'The value of the pixel under the kernel\'s centre'],
    why: 'The kernel is laid over a patch, each weight is multiplied by the pixel beneath it, and the products are added into one number. Taking the largest value is what max pooling does.',
  },
  {
    q: 'A 3 × 3 kernel on a one-channel 6 × 6 image has 10 parameters. How many does it have on a 4000 × 4000 image?',
    step: 7,
    a: '10, the same 9 weights and 1 bias',
    wrong: ['10 for every position the kernel visits', 'One weight for every pixel in the image', '592, as for a fully connected layer'],
    why: 'The same weights are reused at every position, so the count depends only on kernel size and channel counts, never on image size. Thinking otherwise is a common mistake.',
  },
  {
    q: 'You move the bright square in the input down by one pixel. What happens to the feature map?',
    step: 8,
    a: 'It moves down one cell, with the same values',
    wrong: ['It stays in place, but its values change', 'It shrinks by one row and one column', 'It stays exactly the same, since the kernel did'],
    why: 'Because the kernel weights are shared, a pattern is detected wherever it appears and the map shifts with the input. This is called translation equivariance.',
  },
  {
    q: 'Which part of a CNN has no weights and only reduces resolution?',
    step: 10,
    a: 'Max pooling',
    wrong: ['A convolution with stride 2', 'The classifier head', 'A 3 × 3 convolution with padding 1'],
    why: 'Max pooling keeps the largest value in each small window and learns nothing. A strided convolution also downsamples, but it has kernel weights. The head turns feature maps into class scores.',
  },
];
