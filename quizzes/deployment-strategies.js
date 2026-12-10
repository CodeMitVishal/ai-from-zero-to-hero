// Quiz for lessons/deployment-strategies.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'In this step, which users see v2\'s answers?',
    show: 2, step: 2,
    a: 'None: only v1\'s answers go back to users',
    wrong: ['A small share routed to it as a canary', 'Half of the users, assigned at random', 'All of them, after one switch of the router'],
    why: 'In shadow mode every request is copied to v2 and its outputs are logged, but users only get v1\'s answer. Nobody is harmed, and nobody can react to v2 either.',
  },
  {
    q: 'At the 5% canary stage, 8 of 500 requests answered by v2 failed. What is v2\'s failure rate, in %?',
    step: 4,
    num: 1.6, tol: 0.05,
    why: '8 ÷ 500 = 0.016, so 1.6%, against 2.0% on v1. v2 is not more than 1 point worse, so the rollout continues.',
  },
  {
    q: 'B resolved more tickets than A in this test. Why is it still too early to call B better?',
    show: 8, step: 8,
    a: 'The z-score is below 1.96, so the gap could still be chance',
    wrong: ['Users were not assigned to the arms at random', 'B failed more requests than A did', 'An A/B test needs a 1% canary stage first'],
    why: 'With 4,000 users per arm the z-score is 1.62, below 1.96, the usual 5% level. Run to the sample size planned in advance before deciding.',
  },
  {
    q: 'A team runs a 1% canary for a few minutes and concludes v2 raises the business metric. What is wrong with that?',
    step: 7,
    a: 'A canary limits risk; measuring an effect needs a properly sized A/B test',
    wrong: ['A canary can only ever be judged in shadow mode', 'A canary must send half the traffic to each version', 'A canary cannot compare error rates between versions'],
    why: 'A canary is for risk reduction and can stop after minutes. An A/B test is for measurement and needs random assignment and a sample large enough for a statistical conclusion.',
  },
  {
    q: 'After switching all traffic to the new version, why keep the old one running for a while?',
    step: 9,
    a: 'Rollback is only instant while the old version is still running',
    wrong: ['The router needs both versions to split traffic evenly', 'The new version copies its requests to the old one', 'The old version keeps scoring the A/B test metric'],
    why: 'In blue-green the way back is the same flip in reverse, as long as blue is kept running. Removing it straight after the switch loses the instant rollback.',
  },
];
