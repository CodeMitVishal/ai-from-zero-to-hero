// Shadow, canary, A/B and blue-green: one router, two versions, 100 requests.
// The canary rule and the A/B test are computed from the sliders.
const V1_FAIL = 2.0;          // % of requests that fail (error or timeout) on v1
const WINDOW = 10000;         // requests observed at each canary stage
const STAGES = [1, 5, 25];    // % of traffic sent to v2 before full promotion
const MARGIN = 1;             // roll back if v2 is more than this many points worse ...
const Z_MIN = 2;              // ... and the gap is at least this many standard errors
const A_RATE = 0.12, B_RATE = 0.132; // A/B metric: tickets resolved without a human

// two-proportion z-score for "is group 2's rate higher than group 1's"
function zScore(k1, n1, k2, n2) {
  const p = (k1 + k2) / (n1 + n2);
  const se = Math.sqrt(p * (1 - p) * (1 / n1 + 1 / n2));
  return se > 0 ? (k2 / n2 - k1 / n1) / se : 0;
}

export default {
  id: 'deployment-strategies',
  title: 'Shadow, canary, A/B and blue-green deployment',
  tagline: 'Four ways to put a new model in front of real traffic, each answering a different question about risk.',

  mechanism: [
    {
      h: 'One router, two versions',
      p: [
        'Offline evaluation tells you how a model behaves on data you already have. It cannot tell you how it behaves on tomorrow\'s traffic, under production load, with real users reacting to it. So new versions are tested in production, carefully.',
        'All four strategies use the same machinery: the old and new versions run side by side, and a routing layer in front of them decides which one answers each request. The strategies differ only in the routing rule and in what is measured.',
      ],
    },
    {
      h: 'Shadow and canary: limiting risk',
      p: [
        'In shadow mode every live request is copied to the new version, but only the old version\'s answer is returned. The new outputs are logged and compared afterwards. Users cannot be harmed, and for the same reason you learn nothing about how they would react.',
        'A canary release sends a small share of real traffic to the new version, then widens it in stages, for example 1%, 5%, 25%, 100%. At each stage an automatic rule compares error and quality metrics between the versions and rolls back if the new one is worse. A bad release then reaches a small share of users for a short time.',
      ],
      formula: 'roll back if   fail(v2) − fail(v1) > margin   and   z > 2',
    },
    {
      h: 'A/B testing: measuring effect',
      p: [
        'An A/B test also splits traffic, but its purpose is measurement, not protection. Users are assigned at random to the old or the new version, usually half each, and one business metric is compared with a statistical test. Random assignment is what lets you say the version caused the difference.',
        'The test needs enough users for the difference to stand out from chance, and that number is fixed before the test starts. For two proportions the z-score below does the job; above about 1.96 the difference is significant at the usual 5% level.',
      ],
      formula: 'z = (p_B − p_A) / √( p(1 − p)(1/n_A + 1/n_B) ),   p = pooled rate',
    },
    {
      h: 'Blue-green: one switch',
      p: [
        'Blue-green deployment keeps two complete environments. Blue runs the current version and takes all traffic; green gets the new version and is tested while idle. Then the router sends everything to green in one step. If something goes wrong, the same switch points back to blue.',
        'It gives no gradual exposure, so it is usually combined with the others: shadow first, then a canary, an A/B test if the business effect is in question, and blue-green mechanics for the final switch.',
      ],
    },
  ],

  toolsNote: 'These tools all implement the same thing: a weighted routing rule in front of two versions, plus a metric check that moves the weight.',
  tools: [
    { name: 'Argo Rollouts', kind: 'Kubernetes controller', note: 'Replaces a plain deployment with a rollout that shifts traffic in declared steps, queries a metrics system between steps, and aborts back to the stable version when the analysis fails.' },
    { name: 'Istio · Envoy', kind: 'service mesh / proxy', note: 'The routing layer itself: splits requests between versions by weight and can mirror traffic to a second service, which is how shadow mode is built.' },
    { name: 'KServe', kind: 'model serving', note: 'Serves models on Kubernetes and has a canary field: a percentage of requests goes to the latest revision while the rest stay on the previous one.' },
    { name: 'Seldon Core', kind: 'model serving', note: 'Lets you declare shadow deployments, canaries and A/B experiments between models as Kubernetes resources next to the models themselves.' },
    { name: 'SageMaker deployment guardrails', kind: 'managed service', note: 'Blue-green updates of an endpoint with canary or linear traffic shifting and automatic rollback when a monitoring alarm fires.' },
    { name: 'LaunchDarkly and other feature flags', kind: 'flag service', note: 'Decide per user, inside the application, which version to call. Assignment is a stable hash of the user id, so a user stays in one group.' },
  ],

  pipeline: {
    stages: ['Train', 'Offline eval', 'Register', 'Shadow', 'Canary', 'A/B test', 'Full rollout', 'Monitor'],
    active: 4,
    note: 'Deployment strategies sit between a model that passed its offline gates and a model that serves everyone. Monitoring supplies the metrics that every rollout rule depends on.',
  },

  pitfalls: [
    'Treating a canary as an A/B test. A canary is for risk reduction and can stop after minutes; an A/B test is for measurement and needs a sample large enough for a statistical conclusion.',
    'Trusting shadow mode for user-facing quality. It shows crashes, latency and disagreement with the old model, but not how users respond to the new answers.',
    'Peeking at an A/B test and stopping as soon as it looks significant. Every extra look is another chance for noise to cross the line, so false positives exceed the nominal 5%. Fix the sample size in advance, or use a sequential test built for repeated looks.',
    'Judging a 1% canary on a handful of requests. Small samples only reveal large regressions; widen the stage or wait longer before concluding a small difference is safe.',
    'Calling a hosted LLM through an unpinned alias. The provider can move the alias to a new model, which changes behaviour with no deployment on your side. Pin the version and roll it forward deliberately.',
    'Removing the old version straight after the switch. Rollback is only instant while the previous version is still running.',
  ],

  takeaways: [
    'All four strategies are routing rules over two versions running side by side.',
    'Shadow has no user impact; canary limits how many users a bad release can reach; blue-green makes the switch and the way back instant.',
    'A/B testing answers a different question, whether the new version is better, and needs random assignment and enough data.',
    'Every stage needs a rule decided in advance for when to continue and when to roll back.',
  ],

  sources: [
    { title: 'Chip Huyen, "Designing Machine Learning Systems" (2022), ch. 9: test in production', url: 'https://raw.githubusercontent.com/chiphuyen/dmls-book/main/summary.md' },
    { title: 'Google Cloud, "MLOps: Continuous delivery and automation pipelines in machine learning"', url: 'https://docs.cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning' },
    { title: 'Argo Rollouts documentation', url: 'https://argo-rollouts.readthedocs.io/en/stable/' },
    { title: 'Martin Fowler, "BlueGreenDeployment"', url: 'https://martinfowler.com/bliki/BlueGreenDeployment.html' },
    { title: 'Johari, Pekelis, Walsh, "Always Valid Inference: Bringing Sequential Analysis to A/B Testing" (2015)', url: 'https://arxiv.org/abs/1512.04922' },
  ],

  build(s) {
    const { u } = s;
    const e2 = s.slider('fail', { label: 'True failure rate of the new version v2 (%)', min: 0.5, max: 8, step: 0.5, value: 1.5 });
    const nAB = s.slider('users', { label: 'A/B test: users per arm', min: 2000, max: 12000, step: 2000, value: 4000 });

    // ---- canary analysis, stage by stage
    const stages = STAGES.map((share) => {
      const n2 = (WINDOW * share) / 100, n1 = WINDOW - n2;
      const f2 = Math.round((n2 * e2) / 100), f1 = Math.round((n1 * V1_FAIL) / 100);
      const p1 = (f1 / n1) * 100, p2 = (f2 / n2) * 100;
      const z = zScore(f1, n1, f2, n2);
      const worse = p2 - p1 > MARGIN + 1e-9;
      return { share, n1, n2, f1, f2, p1, p2, z, worse, rollback: worse && z > Z_MIN };
    });
    const rbAt = stages.findIndex((st) => st.rollback);
    const promoted = rbAt < 0;
    const exposed = promoted ? 0 : u.sum(stages.slice(0, rbAt + 1).map((st) => st.n2));
    const hurt = promoted ? 0 : u.sum(stages.slice(0, rbAt + 1).map((st) => st.f2));
    const shadowFails = Math.round((WINDOW * e2) / 100);

    // ---- A/B test
    const kA = Math.round(nAB * A_RATE), kB = Math.round(nAB * B_RATE);
    const zAB = zScore(kA, nAB, kB, nAB);
    const significant = zAB > 1.96;

    // ---- which of the 100 requests go to v2: a fixed shuffle stands in for a hash of the user id
    const rand = u.rng(11);
    const order = u.range(100);
    for (let i = 99; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const rank = []; order.forEach((idx, pos) => { rank[idx] = pos; });
    const dots = (share, tone2 = 'violet') => u.range(100, (i) => ({ x: (i % 10) + 0.5, y: 9.5 - Math.floor(i / 10), r: 10, tone: rank[i] < share ? tone2 : 'blue', opacity: 1 }));

    // ---- layout
    const grid = s.plot({ x: 222, y: 300, w: 400, h: 410, xRange: [0, 10], yRange: [0, 10], ticks: false, grid: false, title: 'the next 100 requests · colour = who answers', points: dots(0) });
    const name = s.text({ x: 700, y: 58, text: 'Today', size: 27, weight: 700, tone: 'ink' });
    const rule = s.text({ x: 700, y: 92, text: 'v1 answers every request', size: 16, tone: 'muted' });
    const router = s.box({ x: 524, y: 236, w: 128, h: 72, label: 'Router', sub: 'splits traffic', tone: 'ink' });
    const v1 = s.box({ x: 806, y: 172, w: 268, h: 76, label: 'v1 · current model', sub: 'answers 100% of users', tone: 'blue', size: 17 });
    const v2 = s.box({ x: 806, y: 300, w: 268, h: 76, label: 'v2 · new model', sub: 'not deployed', tone: 'violet', size: 17, opacity: 0 });
    s.arrow({ from: { x: 424, y: 236 }, to: router, tone: 'muted', width: 3 });
    const a1 = s.arrow({ from: router, to: v1, toSide: 'left', tone: 'blue', width: 6 });
    const a2 = s.arrow({ from: router, to: v2, toSide: 'left', tone: 'violet', width: 2, opacity: 0, progress: 0 });
    const bars = s.bars({ x: 700, y: 432, w: 520, h: 138, horizontal: true, labels: ['v1', 'v2'], values: [V1_FAIL, 0], max: 9, digits: 1, labelW: 44, tone: 'blue', hlTone: 'violet', hl: 1, title: `failed requests (%) · last ${WINDOW.toLocaleString('en-GB')}`, opacity: 0 });
    const verdict = s.text({ x: 700, y: 528, text: '', size: 15, weight: 600, tone: 'ink', opacity: 0 });
    const summary = [
      ['Shadow', 'no user risk, no user reaction', 'muted'],
      ['Canary', 'small share first, auto rollback', 'violet'],
      ['A/B test', 'random split, measures effect', 'amber'],
      ['Blue-green', 'one switch, instant way back', 'green'],
    ].map(([label, sub, tone], i) => s.box({ x: 572 + (i % 2) * 256, y: 418 + Math.floor(i / 2) * 78, w: 244, h: 66, label, sub, tone, opacity: 0 }));

    const split = (share, tone2 = 'violet') => {
      grid.set({ points: dots(share, tone2) });
      a1.set({ width: 1.5 + 4.5 * (1 - share / 100), opacity: share === 100 ? 0.35 : 1 });
      a2.set({ opacity: share ? 1 : 0.35, progress: 1, dashed: false, width: 1.5 + 4.5 * (share / 100), tone: tone2 });
      v1.set({ sub: `answers ${100 - share}% of users` });
      v2.set({ opacity: 1, tone: tone2, sub: `answers ${share}% of users` });
    };
    const canaryNote = (st) => (st.rollback
      ? `That is more than ${MARGIN} point worse and too large to be chance (z = ${st.z.toFixed(1)}): automatic rollback.`
      : st.worse
        ? `That looks worse, but on so few requests it could be chance (z = ${st.z.toFixed(1)}), so the rule does not fire yet.`
        : `v2 is not more than ${MARGIN} point worse, so the rollout continues.`);
    const post = [
      ['Rolled back', `v2 is out and v1 answers everything again. Only ${exposed.toLocaleString('en-GB')} requests reached v2 and ${hurt} of them failed. A full switch would have exposed all ${WINDOW.toLocaleString('en-GB')} and failed about ${shadowFails}.`],
      ['Fix, then start again', 'The rollback was a routing change, not a redeploy, so it took effect at once. v2 goes back to offline evaluation and shadow mode; the next attempt starts again at the smallest stage.'],
      ['No promotion', 'v1 stays the production version. The canary did its job: it turned a bad release into a small, measured incident, not an outage for every user.'],
    ];

    s.step('One version in production', 'A model that triages support tickets is live as v1 and answers all of the next 100 requests. A retrained v2 scored better offline. The task now is to expose it to real traffic without betting everything on it.', () => {
      v1.glow();
    });

    s.step('Shadow: copy, do not serve', `Every request is copied to v2, but only v1's answer goes back to the user. v2's outputs are logged: it failed on ${e2}% of the copies, against ${V1_FAIL.toFixed(1)}% for v1. Nobody is affected, and nobody can react to v2 either.`, () => {
      v1.glow(false);
      name.set({ text: 'Shadow' });
      rule.set({ text: 'v2 gets a copy of every request; its answers are only logged' });
      v2.set({ opacity: 1, sub: 'answers 0% · outputs logged' }).pulse();
      a2.set({ opacity: 1, progress: 1, dashed: true });
      bars.set({ opacity: 1, values: [V1_FAIL, e2] });
    });

    STAGES.forEach((share, k) => {
      const st = stages[k];
      const after = !promoted && k > rbAt ? post[k - rbAt - 1] : null;
      const title = after ? after[0] : `Canary: ${share}% of traffic`;
      const cap = after ? after[1] : `${k === 0 ? 'Now a small share of live requests is answered by v2. ' : ''}Of ${st.n2.toLocaleString('en-GB')} requests on v2, ${st.f2} failed (${st.p2.toFixed(1)}%), against ${st.p1.toFixed(1)}% on v1. ${canaryNote(st)}`;
      s.step(title, cap, () => {
        if (after) {
          name.set({ text: k - rbAt === 1 ? 'Rolled back' : 'Back to shadow' });
          rule.set({ text: k - rbAt === 1 ? 'the rule fired: all traffic returns to v1' : 'v2 is fixed and re-tested before another attempt' });
          split(0);
          v1.glow();
          v2.set({ sub: k - rbAt === 1 ? 'rolled back' : 'copies only · outputs logged', tone: k - rbAt === 1 ? 'rose' : 'violet' });
          a2.set({ dashed: k - rbAt !== 1, opacity: k - rbAt === 1 ? 0.25 : 1 });
          verdict.set({ opacity: 1, text: `blast radius: ${hurt} failed requests, not ${shadowFails}`, tone: 'rose' });
          return;
        }
        name.set({ text: `Canary · ${share}%` });
        rule.set({ text: `roll back if v2 fails > ${MARGIN} point more than v1 and z > ${Z_MIN}` });
        split(share);
        bars.set({ values: [st.p1, st.p2] });
        verdict.set({ opacity: 1, text: `gap ${(st.p2 - st.p1).toFixed(1).replace('-', '−')} points · z = ${st.z.toFixed(2)} · ${st.rollback ? 'ROLL BACK' : 'continue'}`, tone: st.rollback ? 'rose' : 'green' });
        if (st.rollback) v2.set({ tone: 'rose' }).glow();
      });
    });

    s.step(promoted ? 'Promote to 100%' : post[2 - rbAt][0], promoted
      ? 'Three stages passed without tripping the rule, so v2 takes all traffic. v1 stays deployed for a while, so going back is still only a routing change.'
      : post[2 - rbAt][1], () => {
      if (promoted) {
        name.set({ text: 'Canary · 100%' });
        rule.set({ text: 'every stage passed: v2 is the new production version' });
        split(100);
        v1.set({ sub: 'kept running as the fallback' });
        v2.glow();
        bars.set({ values: [V1_FAIL, e2] });
        verdict.set({ text: 'promoted · v1 kept as fallback', tone: 'green' });
      } else {
        name.set({ text: rbAt === 2 ? 'Rolled back' : rbAt === 1 ? 'Back to shadow' : 'v1 stays' });
        rule.set({ text: rbAt === 2 ? 'the rule fired: all traffic returns to v1' : rbAt === 1 ? 'v2 is fixed and re-tested before another attempt' : 'no promotion until v2 passes every stage' });
        split(0);
        v1.glow();
        v2.glow(false).set({ sub: rbAt === 2 ? 'rolled back' : 'copies only · outputs logged', tone: rbAt === 2 ? 'rose' : 'violet' });
        a2.set({ dashed: rbAt !== 2, opacity: rbAt === 2 ? 0.25 : 1 });
        verdict.set({ opacity: 1, text: rbAt === 0 ? 'the canary limited the damage' : `blast radius: ${hurt} failed requests, not ${shadowFails}`, tone: 'rose' });
      }
    });

    s.step('A/B test: split to measure', `A different question, for a version that is safe to run: is it better for the business? Users are assigned at random, half to each version, and one metric is compared. Tickets resolved without a human: ${(A_RATE * 100).toFixed(1)}% on A, ${(B_RATE * 100).toFixed(1)}% on B.`, () => {
      name.set({ text: 'A/B test' });
      rule.set({ text: 'random 50 / 50 split by user, one business metric' });
      split(50, 'amber');
      v1.glow(false).set({ label: 'A · v1', sub: `${nAB.toLocaleString('en-GB')} users` });
      v2.glow(false).set({ label: 'B · v2', sub: `${nAB.toLocaleString('en-GB')} users` });
      bars.set({ values: [(kA / nAB) * 100, (kB / nAB) * 100], max: 20, labels: ['A', 'B'], hlTone: 'amber', title: 'tickets resolved without a human (%)' });
      verdict.set({ opacity: 0 });
    });

    s.step('Is the difference real?', `With ${nAB.toLocaleString('en-GB')} users per arm the gap has a z-score of ${zAB.toFixed(2)}. ${significant ? 'That is above 1.96, so chance is an unlikely explanation at the usual 5% level: B is better.' : 'That is below 1.96, so at the usual 5% level it could still be chance. Run to the sample size planned in advance before deciding.'}`, () => {
      verdict.set({ opacity: 1, text: `${kB} of ${nAB} vs ${kA} of ${nAB} · z = ${zAB.toFixed(2)} · ${significant ? 'significant' : 'not yet significant'}`, tone: significant ? 'green' : 'amber' });
      if (significant) v2.glow();
    });

    s.step('Blue-green: one switch', 'Two complete environments run side by side. The router sends all traffic to one of them and flips in a single step. There is no gradual exposure, but the way back is the same flip in reverse, as long as blue is kept running.', () => {
      name.set({ text: 'Blue-green' });
      rule.set({ text: 'two full environments, all traffic flips at once' });
      split(100, 'green');
      v1.set({ label: 'blue · v1 environment', sub: 'idle, kept warm for switch-back' });
      v2.glow(false).set({ label: 'green · v2 environment', sub: 'answers 100% of users' });
      bars.set({ opacity: 0 });
      verdict.set({ opacity: 0 });
    });

    s.step('Pick by purpose', 'Shadow tests safely but shows no user reaction. Canary limits the damage of a bad release. A/B measures whether the new version is better. Blue-green makes the switch, and the way back, instant. Teams usually chain them.', () => {
      name.set({ text: 'Four routing rules' });
      rule.set({ text: 'same machinery, different question' });
      s.show(summary);
    });
  },
};
