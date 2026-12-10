// Quiz for lessons/numpy-broadcasting.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'b has run out of axes on this side. What happens on the axis being compared next?',
    show: 3, step: 4,
    a: 'The missing axis counts as size 1 and is stretched to 3',
    wrong: ['NumPy raises ValueError because the shapes have different lengths', 'The missing axis counts as size 0 and is dropped', 'NumPy copies b three times into a new array'],
    why: 'A missing axis counts as size 1. On each axis the sizes must be equal or one must be 1, so 3 against 1 is compatible and the 1 is stretched to 3.',
  },
  {
    q: 'A = [[1, 2, 3], [4, 5, 6], [7, 8, 9]] and b = [10, 20, 30]. What is (A + b) at row 1, column 2, counting from 0?',
    step: 7,
    num: 36, tol: 0,
    why: 'Row 1 of A is [4, 5, 6], so column 2 holds 6. b is added to every row, and its column 2 holds 30: 6 + 30 = 36.',
  },
  {
    q: 'Where in memory are the faded copies of b in this picture stored?',
    show: 6, step: 6,
    a: 'Nowhere: NumPy re-reads the same row by stepping zero bytes',
    wrong: ['In a temporary (3, 3) array that is freed afterwards', 'In the same block as A, written over its first row', 'In a cache that NumPy fills before adding'],
    why: 'Stretching is virtual. The compiled loop re-reads the same element along a size-1 axis, so adding a row to a million-row table costs no extra memory for the row.',
  },
  {
    q: 'Predictions have shape (N, 1) and targets shape (N,). What does predictions - targets give?',
    step: 9,
    a: 'An (N, N) table, silently, so the loss is wrong',
    wrong: ['A ValueError naming both shapes', 'An (N, 1) array of the differences', 'An (N,) array of the differences'],
    why: 'Aligned on the right, N against 1 and 1 against N both pass, so the result is (N, N) with no error. Print or assert the shape of anything that feeds a loss.',
  },
  {
    q: 'Which of these additions broadcasts without an error?',
    step: 3,
    a: '(3, 4) + (4,)',
    wrong: ['(3, 4) + (3,)', '(3,) + (4,)', '(2, 3) + (2,)'],
    why: 'Shapes are compared from the right. (4,) lines up with the last axis, 4 = 4. In the others the last axes clash: 4 against 3, 3 against 4, 3 against 2.',
  },
];
