// Quiz for lessons/decision-trees.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'All 16 examples together hold 9 of class A and 7 of class B. What is their Gini impurity, 1 − (9/16)² − (7/16)²?',
    num: 0.492, tol: 0.001, step: 2,
    why: '1 − 0.316 − 0.191 = 0.492, close to the worst case of 0.5 for two classes. A pure node would score 0.',
  },
  {
    q: 'How does the CART algorithm choose the question at a node?',
    step: 4,
    a: 'It tries every feature and threshold and keeps the lowest weighted child impurity',
    wrong: ['It splits on the feature with the largest values first', 'It looks ahead to build the best possible whole tree', 'It draws a feature and threshold at random'],
    why: 'For each candidate split it averages the children\'s impurity, weighted by size, and the lowest wins. It is greedy: no look-ahead, so the tree is good but not guaranteed best.',
  },
  {
    q: 'This tree gets every training example right. What is wrong with it?',
    show: 8, step: 8,
    a: 'Its last splits only fence off one stray point, so it has memorised noise',
    wrong: ['It still misclassifies several of the training examples', 'Its leaves are too large to ever become pure', 'It uses diagonal splits, which always overfit'],
    why: 'Growing until pure reaches depth 4 with 16/16 right, but the last two splits exist only for one stray point. That is memorising, not learning. Limit the depth or prune.',
  },
  {
    q: 'Why does the depth-2 tree in this step predict A for the new point?',
    show: 10, step: 10,
    a: 'The point lands in a leaf where most training examples are A',
    wrong: ['The point\'s single nearest training example is A', 'The root question sends every new point to A', 'The fully grown tree gives the same answer'],
    why: 'Walking from the root, the point lands in a leaf holding 3 A and 1 B, so the tree predicts A. The fully grown tree would say B, on the word of one stray point.',
  },
  {
    q: 'Why does a decision tree need no feature scaling before training?',
    step: 3,
    a: 'Each split only compares one feature with a threshold',
    wrong: ['Gini impurity rescales the features automatically', 'The tree standardises the data at every node', 'Pruning removes the effect of large feature values'],
    why: 'A question such as "is x₂ at most 5.5?" only compares one feature with a threshold, so no feature scaling is needed.',
  },
];
