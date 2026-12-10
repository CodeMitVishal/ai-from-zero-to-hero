// Quiz for lessons/human-in-the-loop.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Why does the amount part of this policy ignore the model\'s confidence?',
    show: 3, step: 3,
    a: 'Models are sometimes confidently wrong',
    wrong: ['Confidence scores are only known after review', 'Amounts are easier for reviewers to check', 'Low amounts can never be wrong refunds'],
    why: 'The rule is ordinary code: execute only if confidence ≥ 0.85 and amount ≤ £150. A hard rule on the action itself stops a confident wrong answer going straight through.',
  },
  {
    q: 'A reviewer handles 8 held proposals at 3 minutes each. How many minutes of review is that?',
    step: 6,
    num: 24, tol: 0,
    why: '8 × 3 = 24 minutes: 4 approved, 2 edited and 2 rejected. Lowering the threshold would save some of this time but let more errors through.',
  },
  {
    q: 'When an action pauses for a person, why must the run\'s state be written to storage?',
    step: 5,
    a: 'The reviewer may answer much later, and memory is lost on a restart',
    wrong: ['The model needs the saved state to raise its confidence', 'Storage lets the action execute before it is approved', 'The policy reads the saved state to set the amount limit'],
    why: 'A reviewer may take minutes or days. The conversation, tool results and proposed action are saved so the flow can resume exactly where it was.',
  },
  {
    q: 'What goes wrong at the right-hand extreme shown here?',
    show: 10, step: 10,
    a: 'People review every proposal and soon approve without reading',
    wrong: ['Wrong refunds run with nobody looking', 'Paused runs are lost while reviewers think', 'Edits are thrown away instead of logged'],
    why: 'On the right, people review 12 of 12, most of them fine. On the left, 2 wrong refunds run unchecked. Review has to be rare enough to stay careful.',
  },
  {
    q: 'How should an agent gain more autonomy over time?',
    step: 11,
    a: 'One category at a time, once its logged accuracy clears the bar',
    wrong: ['All at once, when overall confidence passes 0.85', 'Whenever reviewers have approved a full queue', 'As soon as the model is retrained on any edits'],
    why: 'The review log measures accuracy per category. When a category has been right often enough over enough cases, its threshold is relaxed, as for damaged item at 100%.',
  },
];
