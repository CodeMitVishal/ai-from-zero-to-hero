// Quiz for lessons/secure-sdlc-security-testing.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'What attack success rate does the red-team suite reach in this step, in percent?',
    show: 8, step: 8,
    num: 12,
    why: '6 of 50 attack prompts succeed: 6 ÷ 50 = 12%, which is above the 5% limit. Evals and red-team suites test model behaviour that no code scanner can see.',
  },
  {
    q: 'Why does the pipeline fail in this step?',
    show: 10, step: 10,
    a: 'SAST reported a high finding and the gate blocks on high or worse',
    wrong: ['DAST could not reach the running application', 'SCA listed more than three third-party packages', 'A low-severity finding has no named owner'],
    why: 'The gate reads every finding. The rule blocks on high or worse, so nothing is released until the high SAST finding is handled.',
  },
  {
    q: 'Your app depends on a third-party package version with a known vulnerability. Which check is built to find it?',
    step: 4,
    a: 'SCA, software composition analysis',
    wrong: ['SAST, static application security testing', 'DAST, dynamic application security testing', 'IaC scanning of infrastructure files'],
    why: 'SCA reads the dependency list and matches each name and version against vulnerability databases. SAST cannot see a vulnerable dependency.',
  },
  {
    q: 'A team decides to accept the risk of a high finding instead of fixing it. What must the acceptance include?',
    step: 11,
    a: 'A named owner and an expiry date for review',
    wrong: ['A rule change so the scanner stops reporting it', 'A lower severity so the gate passes', 'Nothing more, once the gate has passed'],
    why: 'Accepted risk is written down with an owner and an expiry date. An exception without them is a permanent hole.',
  },
  {
    q: 'What can SAST see that DAST cannot?',
    step: 3,
    a: 'Code paths that no test or request reaches',
    wrong: ['Configuration that only exists at run time', 'Real replies from the running application', 'Operating-system packages in the image'],
    why: 'SAST reads source code without running it, so it sees every path. DAST only finds what its requests reach, but its findings are real.',
  },
];
