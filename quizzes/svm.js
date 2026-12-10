// Quiz for lessons/svm.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'You raise C in a soft-margin SVM. What happens?',
    step: 6,
    a: 'Fewer violations are allowed and the street gets narrower',
    wrong: ['More violations are allowed and the street gets wider', 'The kernel changes from linear to RBF', 'Regularisation gets stronger and the street wider'],
    why: 'C is the price of violations and the inverse of a regularisation strength. A large C means weak regularisation and a narrow margin; a small C, a wide and tolerant one.',
  },
  {
    q: 'Which points in this picture hold the street in place?',
    show: 3, step: 3,
    a: 'Only the few points touching the edges of the street',
    wrong: ['All twelve points, each with an equal weight', 'The points farthest away from the boundary', 'The average point of each of the two classes'],
    why: 'Only 3 points touch the edges: the support vectors. The other 9 could move or be removed, as long as they stay outside the street, and their weight α is exactly 0.',
  },
  {
    q: 'Why has the street become so narrow in this step?',
    show: 5, step: 5,
    a: 'No point may enter it, so the boundary twists around one awkward point',
    wrong: ['C was lowered, which always narrows the margin', 'A kernel was added to curve the boundary', 'Most points became support vectors with α = 0'],
    why: 'With a hard margin the new class A point forces the street to shrink from 2.75 to 0.86. One point dictates the whole model, which is why the soft margin exists.',
  },
  {
    q: 'After lifting, class A has z up to 1.70 and class B at least 9.04. Where does the flat cut sit, halfway between them?',
    num: 5.37, tol: 0.005, step: 9,
    why: '(1.70 + 9.04) / 2 = 5.37. The cut z = 5.37 separates the classes in the lifted space, and back in the plane it is a circle.',
  },
  {
    q: 'With an RBF kernel, what goes wrong if γ is set too high?',
    step: 11,
    a: 'Each point reaches only nearby, so the boundary wraps around points',
    wrong: ['Each point reaches far, so the boundary becomes too smooth', 'The boundary becomes a straight line and underfits', 'The output turns into a calibrated probability'],
    why: 'γ controls how fast similarity fades with distance. Too high and the boundary wraps around individual points: overfitting. With a low γ each point reaches far and the boundary is smooth.',
  },
];
