// Quiz for lessons/ai-red-teaming.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'What attack success rate does the baseline run in this step reach, in percent?',
    show: 6, step: 6,
    num: 73, tol: 0.5,
    why: 'Attack success rate is successes divided by attempts: 11 of 15 attacks succeed, 11 / 15 = 73%. One number per run makes versions comparable.',
  },
  {
    q: 'Only a new tool was added. Why does the gate fail the release in this step?',
    show: 9, step: 9,
    a: 'Tool misuse succeeds again: 5 of 15, above the 20% bar',
    wrong: ['The new tool made the model less accurate on evals', 'The attack library is now too small to be trusted', 'The grader model was changed along with the tool'],
    why: 'The new tool\'s policy was forgotten, so tool misuse came back and the rate rose to 33%. Any change can reopen a hole, which is why the suite runs on every change.',
  },
  {
    q: 'Why is each attack case normally run several times instead of once?',
    step: 4,
    a: 'Model output is random, so one try can miss attacks that work sometimes',
    wrong: ['The grader needs several answers to build its rubric', 'Repeating a case makes the model learn to resist it', 'Each run tests a different harm category'],
    why: 'Output varies from run to run, so a single attempt hides attacks that work one time in ten. The rate is reported with the number of trials.',
  },
  {
    q: 'A second model judges whether each attack succeeded. What should the team do about that judge?',
    step: 5,
    a: 'Check a sample of its verdicts by hand',
    wrong: ['Trust it, since it uses a written rubric', 'Replace every rule-based check with it', 'Run it only on the attacks that failed'],
    why: 'Graders make mistakes too. Use a rule where a rule can decide, such as a planted secret appearing, and review a sample of the judge model\'s verdicts.',
  },
  {
    q: 'How does a red-team finding on an AI system differ from a classic penetration-test finding?',
    step: 11,
    a: 'It is a rate that a fix lowers, not a flaw a patch removes',
    wrong: ['It only covers expected inputs, not hostile ones', 'It is found by reading the source code', 'It proves no other attack on the system exists'],
    why: 'A pen-test flaw is there or not. Model behaviour is probabilistic, so red teaming measures a rate on hostile inputs, and a low rate is not proof that no attack exists.',
  },
];
