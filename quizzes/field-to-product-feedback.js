// Quiz for lessons/field-to-product-feedback.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'In this step, what decides whether a gap goes into the product?',
    show: 4, step: 4,
    a: 'How many customers have needed it',
    wrong: ['How many days the bespoke build took', 'Whether the newest customer asked for it', 'Which engineer built the first version'],
    why: 'For each gap the choice is keep custom, generalise or decline. The rule here is that once 2 customers have needed it, it goes into the product.',
  },
  {
    q: 'With nothing generalised, the six deployments take 270 days in total. With the policy they take 212. How many days are saved?',
    step: 8,
    num: 58, tol: 0,
    why: '270 − 212 = 58 days, and the gap widens with every further customer.',
  },
  {
    q: 'Why does this deployment take longer than a purely bespoke one, despite the first reuse?',
    show: 6, step: 6,
    a: 'Extra days went into making pieces reusable',
    wrong: ['The reused pieces took longer to configure than to build', 'The retailer needed more gaps than earlier customers', 'The product had lost the pieces built for the bank'],
    why: 'It takes 47 days against 45 with no reuse. Rebuilding a piece to be configurable, documented and tested costs 16 days instead of 8; reused pieces take 1 day to configure.',
  },
  {
    q: 'Why not generalise a gap as soon as the first customer needs it?',
    step: 10,
    a: 'One example cannot show which parts of a solution vary',
    wrong: ['The first customer owns the code that was built', 'Generalised pieces cannot be used by later customers', 'The product team only accepts requests in pairs'],
    why: 'From a single customer the abstraction is often wrong, and the extra effort is wasted if the need never recurs. A request that never repeats stays custom.',
  },
  {
    q: 'How should model failures found on site be fed back to the product team?',
    step: 11,
    a: 'As concrete failing cases added to a shared eval suite',
    wrong: ['As a short complaint describing what went wrong', 'As a bespoke fix kept in the customer\'s repository', 'As a request to decline that customer\'s use case'],
    why: 'A complaint like "it gets dates wrong" changes nothing. Failing cases with inputs and expected outputs can be reproduced, and every later change is tested against them.',
  },
];
