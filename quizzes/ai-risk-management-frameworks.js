// Quiz for lessons/ai-risk-management-frameworks.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'What residual score does the control in this step leave for the loan risk?',
    show: 5, step: 5,
    num: 8,
    why: 'Human review of every decline moves impact from 4 to 2 while likelihood stays 4, so the residual score is 4 × 2 = 8, down from 16 and within the appetite of 8.',
  },
  {
    q: 'In this step the second line tests the control. Which question does it ask second?',
    show: 8, step: 8,
    a: 'Is it enforced?',
    wrong: ['Is there evidence?', 'Is it effective?', 'Who owns it?'],
    why: 'The order is: does it exist, is it enforced, is it effective, is there evidence. A control that exists only on paper fails at the second question.',
  },
  {
    q: 'Which of these can an accredited body audit an organisation against and certify?',
    step: 10,
    a: 'ISO/IEC 42001:2023',
    wrong: ['NIST AI RMF 1.0', 'ISO/IEC 23894:2023', 'NIST AI 600-1, Generative AI Profile'],
    why: 'ISO/IEC 42001 states requirements for an AI management system, so it can be certified. The NIST documents are voluntary guidance and 23894 is guidance that cannot be certified.',
  },
  {
    q: 'Which NIST AI RMF function cuts across the other three?',
    step: 2,
    a: 'Govern',
    wrong: ['Map', 'Measure', 'Manage'],
    why: 'Govern builds the policy, roles and risk appetite. Map, measure and manage work inside those rules.',
  },
  {
    q: 'Who should own a row in the risk register?',
    step: 7,
    a: 'One named person in the first line',
    wrong: ['A risk committee in the second line', 'Internal audit, the third line', 'The body that certified the system'],
    why: 'A register row needs one named owner in the first line who can accept or fix it. The second line challenges and tests; internal audit checks both independently.',
  },
];
