// Quiz for lessons/problem-framing-discovery.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'A support director asks for an AI chatbot. Why should discovery come before building it?',
    step: 1,
    a: 'The request is a guess at a solution, not the problem itself',
    wrong: ['Chatbots cannot be built on retail support data', 'The director is not allowed to request a model', 'Building takes longer than any discovery phase'],
    why: 'Customers often arrive with a solution in mind. Building it as stated is the most common way to succeed technically and change nothing, so observe the work first.',
  },
  {
    q: 'The "check policy" step takes 9 of the 25 minutes of agent time per ticket. What share of the ticket is that, in %?',
    step: 4,
    num: 36, tol: 0.5,
    why: '9 ÷ 25 = 0.36, so 36%. It is the longest step, and the brief did not mention it.',
  },
  {
    q: 'Which step in this picture calls for a language model?',
    show: 7, step: 7,
    a: 'Finding the right clause in a long policy manual',
    wrong: ['Finding the order in the ERP system', 'Every step in the ticket workflow', 'None, because a rule can handle each step'],
    why: 'Finding the order is a plain integration with the ERP, no model needed. Finding the clause in a long manual is a retrieval task that a language model suits.',
  },
  {
    q: 'Of the three candidate slices shown here, which should go first?',
    show: 8, step: 9,
    a: 'B, because it returns the most value per week of engineering',
    wrong: ['A, because it removes 30% of tickets entirely', 'C, because it saves minutes on every ticket', 'A, because it is what the brief asked for'],
    why: 'Slices are compared by value per unit of effort. B returns $9,800 a month for 3 weeks of work and pays back in 2.4 months; A takes 16 weeks.',
  },
  {
    q: 'A model reaches high accuracy, yet handling time and cost do not change. Which mistake was made?',
    step: 10,
    a: 'The model metric was never mapped to a business metric',
    wrong: ['The baseline was measured on real tickets', 'The slice was too narrow to ship in weeks', 'The workflow was mapped by watching agents'],
    why: 'High accuracy is worthless if it does not move cost, time or revenue. Write down in advance how the model score should move the business number.',
  },
];
