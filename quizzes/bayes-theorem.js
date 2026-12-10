// Quiz for lessons/bayes-theorem.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Of 1,000 people, 10 have the condition. The test fires on 9% of healthy people. How many false positives does it produce?',
    step: 4,
    num: 89, tol: 0.5,
    why: '1,000 − 10 = 990 people are healthy, and 9% of 990 is 89.1, about 89 false positives. That is far more than the 9 true positives.',
  },
  {
    q: 'Look at who tested positive here. Why does a positive result mean the person probably does not have the condition?',
    show: 5, step: 6,
    a: 'False alarms from the large healthy group outnumber the real cases',
    wrong: ['The test misses most of the people who really have it', 'Most people with the condition test negative twice', 'The head count rounds most true positives down to zero'],
    why: 'Of 98 positives, 9 are true and 89 are false, so P(C | +) = 9 / 98 = 9.2%. A small false-positive rate on a huge healthy group swamps the few real cases.',
  },
  {
    q: 'A test is moved from mass screening to patients who already have symptoms. What must change in the Bayes calculation?',
    step: 2,
    a: 'The prior, because people with symptoms start from a higher base rate',
    wrong: ['Nothing, because a prior carries over between populations', 'Only the number of people being tested', 'The formula, which needs an extra term for symptoms'],
    why: 'Reusing a prior from a different population is a pitfall. A test used on people with symptoms starts from a much higher base rate than the same test used for screening.',
  },
  {
    q: 'This chart compares two numbers. Which one describes the person who just tested positive?',
    show: 8, step: 8,
    a: 'P(C | +), the chance they have it given the positive',
    wrong: ['P(+ | C), the share of real cases the test catches', 'The base rate, since the test result changes nothing', 'The false-positive rate of the test'],
    why: 'P(+ | C) = 90% describes the test. P(C | +) = 9.2% describes the person. Mixing them up is the base-rate fallacy, the same gap that gives low precision on a rare class.',
  },
  {
    q: 'After one positive result, a second independent test should start again from the original 1% base rate.',
    step: 10,
    a: false,
    why: 'Today\'s posterior is tomorrow\'s prior. The second test starts from the 9.2% just computed, and another independent positive lifts it to 50.3%.',
  },
];
