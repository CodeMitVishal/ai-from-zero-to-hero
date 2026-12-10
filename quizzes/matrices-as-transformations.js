// Quiz for lessons/matrices-as-transformations.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'In this picture, where will W send the basis vector î = [1, 0]?',
    show: 4, step: 5,
    a: 'To the first column of W, which is [2, 0]',
    wrong: ['To the first row of W, which is [2, 1]', 'Nowhere: [1, 0] stays where it is', 'To the second column of W, which is [1, 1]'],
    why: 'Multiply W by î and only the first column survives. The columns of a matrix are where the axes go, and that fixes where every other vector lands.',
  },
  {
    q: 'W = [[2, 1], [0, 1]] and x = [1, 2]. What is the first entry of W·x?',
    step: 3,
    num: 4, tol: 0,
    why: 'Each output entry is a row of W dotted with x. Row 1 is [2, 1], so 2 × 1 + 1 × 2 = 4. Row 2 gives 0 × 1 + 1 × 2 = 2, so W·x = [4, 2].',
  },
  {
    q: 'Both F shapes here use the same W and B. Why does the dashed F land somewhere else?',
    show: 9, step: 9,
    a: 'The order was swapped, and B·W differs from W·B',
    wrong: ['B was applied twice in this version', 'The bias was added before the rotation', 'Rounding errors build up with a second matrix'],
    why: 'Matrix multiplication is not commutative. B·W applies W first then B, read right to left; W·B rotates first. The order of layers and operations matters.',
  },
  {
    q: 'You stack three layers W·x + b with no activation between them. What can the stack represent?',
    step: 11,
    a: 'Only what a single affine layer can',
    wrong: ['Three times as many shapes as one layer', 'Any curve, given enough layers', 'Only linear maps, since the biases cancel out'],
    why: 'A product of matrices is one matrix, so stacked layers with nothing between them collapse into a single affine map. The non-linear activation is what prevents that.',
  },
  {
    q: 'A 2×2 matrix has a determinant of 0. What does that tell you?',
    step: 7,
    a: 'It squashes the plane onto a line or point and has no inverse',
    wrong: ['It leaves every area unchanged', 'It flips the plane over like a mirror', 'It moves the origin to a new place'],
    why: 'The determinant is the factor every area is multiplied by. At 0, different inputs share one output, so the map cannot be undone. A negative determinant is the one that flips.',
  },
];
