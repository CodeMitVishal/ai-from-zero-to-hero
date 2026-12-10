// Quiz for lessons/vectors-dot-product.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'a = [3, 1] and b = [1, 3]. What is the dot product a · b?',
    step: 4,
    num: 6, tol: 0,
    why: 'Multiply matching components and add: 3 × 1 + 1 × 3 = 3 + 3 = 6. The result is one number, not a vector.',
  },
  {
    q: 'The dot product in this picture is positive. What does the sign tell you about the two arrows?',
    show: 4, step: 4,
    a: 'They point the same general way',
    wrong: ['They are at right angles to each other', 'They point in opposite directions', 'They have exactly the same length'],
    why: 'a · b = ‖a‖ ‖b‖ cos θ, so it is positive when the arrows point the same way, zero at right angles and negative when they are opposed.',
  },
  {
    q: 'Keep both lengths fixed and turn b until it is at 90° to a. What does the dot product become?',
    show: 8, step: 8,
    a: '0, because cos 90° is 0',
    wrong: ['6, because the lengths have not changed', 'About -6, its most negative value', '1, because the vectors are now independent'],
    why: 'Turning b traces a cosine: largest when aligned, 0 at 90°, most negative at 180°. Only the angle changed, and cos 90° = 0.',
  },
  {
    q: 'You double every number in a, keeping b the same. What happens to a · b and to the cosine similarity?',
    step: 9,
    a: 'a · b doubles; the cosine similarity stays the same',
    wrong: ['Both double', 'a · b stays the same; the cosine doubles', 'Both stay the same'],
    why: 'The dot product mixes alignment with length, so doubling a doubles it. Cosine divides by both lengths, leaving only the angle. That is why a long vector can score highly against everything.',
  },
  {
    q: 'In pgvector, which operator gives the cosine distance between two vectors?',
    step: 9,
    a: '<=>',
    wrong: ['<#>', '<->'],
    why: 'pgvector adds three distance operators to SQL: <#> is the negative inner product, <=> is cosine distance and <-> is Euclidean distance.',
  },
];
