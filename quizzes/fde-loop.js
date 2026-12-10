// Quiz for lessons/fde-loop.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'How was the real problem found in this step?',
    show: 2, step: 2,
    a: 'By sitting beside the claims handlers and watching the work',
    wrong: ['From the written brief the insurer sent', 'From a survey of the claims managers', 'From the vendor\'s product roadmap'],
    why: 'Two days beside the handlers showed that 21 of the 38 minutes went on re-keying data from PDF reports. That was not in the brief; it was found by watching.',
  },
  {
    q: 'Given this result against the agreed bar, what happens next?',
    show: 5, step: 6,
    a: 'Read the failures, fix the biggest cause and run again',
    wrong: ['Lower the bar to the score reached and deploy', 'Deploy now and fix the failures in production', 'Swap in easier claims for the eval set'],
    why: '22 of 40 (55%) is below the 85% bar, and there is a list of 18 concrete failures. Each loop takes about three days until a version clears the bar.',
  },
  {
    q: 'Version 4 gets 35 of the 40 eval claims fully correct. What pass rate is that, in %?',
    step: 6,
    num: 87.5, tol: 0.05,
    why: '35 ÷ 40 = 0.875, so 87.5%. That clears the 85% bar agreed before building.',
  },
  {
    q: 'What sets a forward deployed engineer apart from a sales engineer or a consultant?',
    step: 1,
    a: 'Writes and operates production code on site and owns the outcome',
    wrong: ['Builds demonstrations that explain the product', 'Delivers recommendations for the customer to act on', 'Owns one capability that serves many customers'],
    why: 'A sales engineer builds demos and a consultant delivers recommendations. A product engineer has one capability for many customers; an FDE has one customer, many capabilities.',
  },
  {
    q: 'An engagement succeeds, but nothing learned on site goes back to the product. What is the consequence?',
    step: 9,
    a: 'The next deployment costs as much as the first',
    wrong: ['The current customer stops using the tool', 'The launch bar has to be agreed again', 'The eval harness stops working on site'],
    why: 'The company only benefits when reusable parts, such as the PDF table parser and the eval harness, become product features. Otherwise the tenth deployment is as expensive as the first.',
  },
];
