// Quiz for lessons/eu-ai-act.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'In this step, what makes the CV-screening tool high-risk?',
    show: 4, step: 4,
    a: 'Its use is on the Annex III list, point 4',
    wrong: ['It is a safety part of an Annex I product', 'It uses a large language model inside', 'It talks to people and generates content'],
    why: 'Article 6 gives two routes. This tool takes the second: Annex III, point 4, lists tools that filter job applications and evaluate candidates.',
  },
  {
    q: 'A company has EUR 2 billion worldwide turnover. In this step, what is the maximum fine for a banned practice, in EUR million?',
    show: 10, step: 10,
    num: 140,
    why: 'For banned practices the cap is EUR 35 million or 7 % of worldwide annual turnover, whichever is higher. 7 % of EUR 2 billion is EUR 140 million.',
  },
  {
    q: 'As of November 2026, from when do the high-risk rules apply to Annex III uses such as CV screening?',
    step: 11,
    a: '2 December 2027',
    wrong: ['2 August 2026', '2 August 2028', '2 December 2026'],
    why: 'Regulation (EU) 2026/1744 moved the high-risk dates to 2 December 2027 for Annex III uses and 2 August 2028 for Annex I products. The two new bans apply from 2 December 2026.',
  },
  {
    q: 'One language model runs in a spam filter and also ranks job applicants. What decides its risk tier?',
    step: 1,
    a: 'What it is used for in each system',
    wrong: ['The size of the model', 'The training compute it used', 'The company that trained it'],
    why: 'The Act regulates uses, not techniques. The same model is minimal risk in a spam filter and high-risk when it ranks job applicants. Classifying the model is a listed pitfall.',
  },
  {
    q: 'An employer that only uses a high-risk AI system made by someone else has no obligations under the Act.',
    step: 7,
    a: false,
    why: 'A deployer has duties under Article 26: follow the instructions, assign competent oversight, monitor, keep logs for at least six months and inform workers.',
  },
];
