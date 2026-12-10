// Quiz for lessons/numpy-arrays-vectorization.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Each float object takes 24 bytes and each list slot an 8-byte pointer. How many bytes does a list of 6 floats use for its numbers?',
    step: 3,
    num: 192, tol: 0,
    why: 'Each number costs 24 + 8 = 32 bytes, so 6 × 32 = 192. The ndarray stores the same 6 values in 6 × 8 = 48 bytes.',
  },
  {
    q: 'Why does the interpreter in this loop check the type again for every single item?',
    show: 5, step: 5,
    a: 'A list is allowed to hold anything, so the next item could be any type',
    wrong: ['The float objects change type after each multiply', 'Type checks are needed to find the next pointer', 'Python forgets the type once the multiply is done'],
    why: 'A list stores pointers to separate boxed objects of any type. So for each item Python follows the pointer, checks the type, multiplies and builds a new float object.',
  },
  {
    q: 'In this step, how does NumPy know the type of every value in arr?',
    show: 6, step: 6,
    a: 'Once, from the dtype in the array\'s header',
    wrong: ['By checking each value as the compiled loop reaches it', 'By looking at the first value and guessing the rest', 'From the type tag stored beside each value in the block'],
    why: 'Every element of an ndarray has the same dtype, here float64, so the type question is answered once from the header. Then one compiled loop walks the block.',
  },
  {
    q: 'You put None into an array of numbers. What does NumPy fall back to?',
    step: 2,
    a: 'dtype object: an array of pointers, with list-like speed',
    wrong: ['dtype float64, storing None as a zero', 'A second block of memory just for the None', 'An error, because arrays can hold only numbers'],
    why: 'One dtype means one dtype. A string or None in a numeric array makes NumPy use dtype object, which brings back the pointers and the per-element cost.',
  },
  {
    q: 'For any array, even one with a handful of values, NumPy is faster than a plain Python list.',
    step: 9,
    a: false,
    why: 'Each NumPy call has a fixed cost to check arguments and choose a routine. With a handful of values that can cancel out the gain; it grows as the array does.',
  },
];
