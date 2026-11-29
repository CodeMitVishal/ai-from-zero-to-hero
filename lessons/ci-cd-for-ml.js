// CI/CD for ML: one pull request walks through four CI gates, then CD promotes it.
// Every number on stage is computed below from the two sliders and these small fixtures.
const DATA_LIMIT = 5; // % of rows allowed to fail any one data check
const CASES = ['refund', 'login', 'billing', 'outage', 'cancel', 'other'];
// candidate model: 6 eval cases, each run 4 times (1 = pass, 0 = fail)
const TRIALS = [
  [1, 1, 1, 1],
  [1, 1, 1, 1],
  [1, 1, 0, 1],
  [1, 1, 1, 1],
  [1, 0, 1, 1],
  [0, 1, 1, 0],
];
const BASELINE_PASSES = 19; // the model now in production, same 24 runs
// smoke-train sample: 8 tickets, x = number of urgent words, y = 1 if it was escalated
const X = [0, 1, 1, 2, 3, 3, 4, 5];
const Y = [0, 0, 0, 0, 1, 0, 1, 1];
const TRAIN_STEPS = 20;

export default {
  id: 'ci-cd-for-ml',
  title: 'CI/CD for ML and LLM applications',
  tagline: 'Every change to code, data, model or prompt must pass the same automatic gates before it can reach users.',

  mechanism: [
    {
      h: 'Why ordinary CI is not enough',
      p: [
        'In ordinary software, behaviour changes only when code changes, so testing the code on every commit is enough. A machine learning system has three artefacts that change independently: the code, the data it was trained on, and the trained model. An LLM application adds a fourth, the prompt.',
        'A new batch of data with a renamed column or a wave of missing values can break the system although nobody touched the code. So the pipeline has to version and test all of them, not only the code.',
      ],
    },
    {
      h: 'Continuous integration: four gates',
      p: [
        'On every change the pipeline runs a fixed sequence, cheapest first. Unit tests check feature and model code in seconds. Data validation compares the new data with a reference: schema, value ranges, share of missing values, distributions. A small training run on a sample must make the loss fall without producing NaN. Finally the candidate is evaluated on a held-out set and compared with the model now in production.',
        'Each gate is a rule with a threshold. If one fails, the pipeline stops and later gates never run, which keeps the expensive steps for changes that deserve them.',
      ],
      formula: 'ship only if   unit tests pass  ∧  data checks pass  ∧  loss falls  ∧  metric ≥ threshold  ∧  metric ≥ baseline',
    },
    {
      h: 'Gating outputs that vary',
      p: [
        'A language model can give a different answer to the same input on every run, so a test that compares against one exact string is useless. Instead each eval case is run several times and each run is scored pass or fail by a checker: a rule, a schema check, or a grader model.',
        'The gate is then set on the aggregate pass rate, for example at least 80% of all runs and no worse than the current version. The same gate runs when the prompt changes, when the model version changes and when the retrieval settings change.',
      ],
      formula: 'pass rate = passing runs ÷ (cases × trials)',
    },
    {
      h: 'Continuous delivery: promote, do not rebuild',
      p: [
        'When CI is green, continuous delivery packages exactly what was tested (code revision, data version, model file or prompt version) and deploys it to a test or staging environment, then to production, usually behind a manual approval. The same package moves between environments; rebuilding it would mean shipping something that was never tested.',
        'Many teams add a third loop, continuous training: the pipeline itself is deployed, and it retrains and re-validates the model when new data arrives or when monitoring reports drift.',
      ],
    },
  ],

  toolsNote: 'A CI system only runs steps and records whether they passed. The ML-specific part is which steps you give it.',
  tools: [
    { name: 'GitHub Actions · GitLab CI · Jenkins', kind: 'CI runner', note: 'Start a clean machine on every push, run the steps listed in a workflow file, and mark the commit red or green from their exit codes.' },
    { name: 'pytest', kind: 'test framework', note: 'Runs the unit tests for feature and model code; a failing assertion gives a non-zero exit code, which stops the pipeline.' },
    { name: 'Great Expectations', kind: 'data tests', note: 'Lets you declare expectations about a dataset (columns present, values in range, null share below a limit) and fails the run when a batch violates them.' },
    { name: 'CML', kind: 'reporting', note: 'Runs training or evaluation inside the CI job and posts the metrics and plots as a comment on the pull request, so reviewers see model quality next to the code diff. Its repository has had no commits since October 2024.' },
    { name: 'promptfoo', kind: 'LLM eval gate', note: 'Runs a file of test cases against prompts and models, scores each output with assertions, and returns a failing exit code when the pass rate is below the bar.' },
    { name: 'DVC · MLflow Model Registry', kind: 'versioning', note: 'Give datasets and model files version identifiers, so a pipeline run can say exactly which data and which model it tested and promoted.' },
    { name: 'Argo CD', kind: 'GitOps delivery', note: 'Watches a Git repository that describes the desired deployment and makes the cluster match it, so promotion is a reviewed commit and rollback is a revert.' },
  ],

  pipeline: {
    stages: ['Change: code, data, prompt', 'CI gates', 'Package', 'Staging', 'Approval', 'Production', 'Monitor'],
    active: 1,
    note: 'CI/CD sits between an idea and production. Monitoring feeds it: a drift alert or a failure found in production becomes a new test case or triggers retraining.',
  },

  pitfalls: [
    'Testing only the code. A data change can break an ML system with no commit at all, so data needs its own tests in the pipeline.',
    'Gating an LLM application on exact string matches. Outputs vary from run to run; score several trials per case and gate on the pass rate.',
    'Using a fixed threshold alone. A candidate can clear 80% and still be worse than the model already in production; compare with the baseline too.',
    'Rebuilding or retraining between staging and production. What reaches users is then not what was tested.',
    'Letting the eval set go stale. A gate is only as good as its cases; add every failure found in production.',
  ],

  takeaways: [
    'ML systems change through code, data, model and prompt, and each needs an automatic test.',
    'CI is a sequence of gates with thresholds, cheapest first; one red gate stops the change.',
    'For non-deterministic outputs, gate on an aggregate pass rate over several trials and compare with the current baseline.',
    'CD promotes the exact tested package through staging to production, usually behind an approval.',
  ],

  sources: [
    { title: 'Google Cloud, "MLOps: Continuous delivery and automation pipelines in machine learning"', url: 'https://docs.cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning' },
    { title: 'Full Stack Deep Learning, LLM Bootcamp (spring 2023): LLMOps', url: 'https://fullstackdeeplearning.com/llm-bootcamp/spring-2023/' },
    { title: 'roadmap.sh: MLOps roadmap (CI/CD)', url: 'https://roadmap.sh/mlops' },
    { title: 'CML: Continuous Machine Learning', url: 'https://cml.dev/' },
  ],

  build(s) {
    const { u } = s;
    const nulls = s.slider('nulls', { label: 'New data batch: rows with a missing amount (%)', min: 0, max: 12, step: 1, value: 2 });
    const bar = s.slider('bar', { label: 'Eval gate: minimum pass rate (%)', min: 70, max: 95, step: 5, value: 80 });

    // ---- gate 2: data checks (percentage of rows failing each check)
    const dataVals = [nulls, 0.8, 1.5];
    const dataBad = dataVals.map((v, i) => (v > DATA_LIMIT ? i : -1)).filter((i) => i >= 0);
    const dataOk = dataBad.length === 0;

    // ---- gate 3: smoke training run (logistic regression, plain gradient descent)
    let w = 0, b = 0;
    const lossNow = () => u.mean(X.map((x, i) => { const p = u.sigmoid(w * x + b); return -(Y[i] * Math.log(p) + (1 - Y[i]) * Math.log(1 - p)); }));
    const losses = [lossNow()];
    for (let k = 0; k < TRAIN_STEPS; k++) {
      const err = X.map((x, i) => u.sigmoid(w * x + b) - Y[i]);
      w -= 1.0 * u.mean(err.map((e, i) => e * X[i]));
      b -= 1.0 * u.mean(err);
      losses.push(lossNow());
    }
    const trainOk = losses.every(Number.isFinite) && losses[TRAIN_STEPS] < losses[0];

    // ---- gate 4: evaluation
    const total = CASES.length * TRIALS[0].length;
    const passes = u.sum(TRIALS.map((r) => u.sum(r)));
    const rate = (passes / total) * 100;
    const baseRate = (BASELINE_PASSES / total) * 100;
    const evalOk = rate >= bar && passes >= BASELINE_PASSES;

    const ok = [true, dataOk, trainOk, evalOk];
    const names = ['unit test', 'data', 'training', 'eval'];
    const firstFail = ok.indexOf(false);
    const shipped = firstFail < 0;
    const state = (i) => (shipped || i < firstFail ? 'pass' : i === firstFail ? 'fail' : 'skip');
    const skipNote = `Not run here: the pipeline stopped at the ${names[Math.max(firstFail, 0)]} gate. Had it run: `;

    // ---- layout: the pipeline along the top, evidence for each gate underneath
    s.frame({ x: 430, y: 84, w: 564, h: 132, label: 'Continuous integration · on every change', tone: 'blue' });
    s.frame({ x: 850, y: 84, w: 256, h: 132, label: 'Continuous delivery', tone: 'green' });
    const xs = [82, 220, 360, 500, 640, 780, 920];
    const commit = s.box({ x: xs[0], y: 96, w: 118, h: 64, label: 'Pull request', sub: 'the change', size: 15, tone: 'amber' });
    const gates = ['Unit tests', 'Data checks', 'Smoke train', 'Eval gate'].map((label, i) => s.box({ x: xs[i + 1], y: 96, w: 122, h: 64, label, sub: 'waiting', size: 15, tone: 'muted', variant: 'outline' }));
    const staging = s.box({ x: xs[5], y: 96, w: 112, h: 64, label: 'Staging', sub: 'waiting', size: 15, tone: 'muted', variant: 'outline' });
    const prod = s.box({ x: xs[6], y: 96, w: 112, h: 64, label: 'Production', sub: 'waiting', size: 15, tone: 'muted', variant: 'outline' });
    const chain = [commit, ...gates, staging, prod];
    const links = u.range(6, (i) => s.arrow({ from: chain[i], to: chain[i + 1], tone: 'muted', gap: 4 }));

    const intro = s.text({ x: 500, y: 330, text: 'Pull request: retrain the ticket router\non last month’s tickets, with one new feature.', size: 24, tone: 'muted' });
    const kinds = [
      s.box({ x: 230, y: 330, w: 230, h: 96, label: 'Code', sub: 'features, training script', size: 20, tone: 'ink', opacity: 0 }),
      s.box({ x: 500, y: 330, w: 230, h: 96, label: 'Data', sub: 'a new batch of tickets', size: 20, tone: 'blue', opacity: 0 }),
      s.box({ x: 770, y: 330, w: 230, h: 96, label: 'Model', sub: 'weights, or a prompt', size: 20, tone: 'violet', opacity: 0 }),
    ];
    const kindsNote = s.text({ x: 500, y: 440, text: 'three things change, so three things are tested', size: 17, tone: 'muted', opacity: 0 });

    const tests = s.code({
      x: 500, y: 345, w: 610, size: 16, title: 'unit tests · 9 seconds', opacity: 0,
      lines: [
        'test_features.py::test_amount_is_scaled        PASSED',
        'test_features.py::test_unknown_category_ok     PASSED',
        'test_model.py::test_output_has_one_row_each    PASSED',
        'test_model.py::test_probabilities_sum_to_one   PASSED',
        '============ 4 passed ============',
      ],
    });
    const dataBars = s.bars({ x: 174, y: 352, w: 308, h: 250, horizontal: true, labels: ['missing amount', 'out of range', 'new category'], values: [0, 0, 0], max: 12, digits: 1, labelW: 126, tone: 'blue', hlTone: 'rose', title: `% of rows failing · limit ${DATA_LIMIT}`, opacity: 0 });
    const train = s.plot({
      x: 506, y: 352, w: 310, h: 296, xRange: [0, TRAIN_STEPS], yRange: [0, 0.8], xLabel: 'training step', title: 'smoke run · loss', opacity: 0,
      series: [{ points: losses.map((l, i) => [0, losses[0]]), tone: 'violet', width: 3 }],
    });
    const evalM = s.matrix({ x: 852, y: 366, cell: 42, gap: 4, values: TRIALS.map((r) => r.map(() => 0)), range: [0, 1], showValues: true, digits: 0, tone: 'green', rowLabels: CASES, colLabels: ['t1', 't2', 't3', 't4'], title: 'eval · 6 cases × 4 trials', opacity: 0 });
    const evalNote = s.text({ x: 944, y: 526, anchor: 'end', text: `candidate ${passes}/${total} = ${rate.toFixed(0)}%  ·  baseline ${baseRate.toFixed(0)}%`, size: 14, mono: true, tone: 'ink', opacity: 0 });
    const verdict = s.text({ x: 340, y: 526, text: '', size: 20, weight: 700, tone: 'green', opacity: 0 });

    const mark = (i) => {
      const st = state(i);
      const g = gates[i];
      if (st === 'pass') g.set({ tone: 'green', variant: 'soft', sub: ['4 / 4 pass', 'within limits', 'loss falls', `${rate.toFixed(0)}% ≥ ${bar}%`][i] });
      else if (st === 'fail') g.set({ tone: 'rose', variant: 'soft', sub: ['failed', 'over limit', 'no progress', rate < bar ? `${rate.toFixed(0)}% < ${bar}%` : 'below baseline'][i] }).glow();
      else g.set({ sub: 'skipped' }).dim();
      links[i].set({ tone: st === 'skip' ? 'muted' : 'green' });
      return st;
    };

    s.step('A change arrives', 'A pull request retrains the support-ticket router on a new batch of tickets. Before it reaches any user it has to pass a row of automatic gates, cheapest first.', () => {
      commit.glow();
    });

    s.step('Three things can change', 'In ordinary software only code changes. Here the code, the data and the trained model (or a prompt) change independently, and any of them can break the system. So all three are tested.', () => {
      intro.hide();
      s.show(kinds, kindsNote);
    });

    s.step('Gate 1: unit tests', 'Fast tests on feature and model code: scaling, unseen categories, output shapes, probabilities that sum to 1. They run in seconds and catch plain bugs before any training starts.', () => {
      commit.glow(false);
      s.hide(kinds, kindsNote);
      tests.set({ opacity: 1, hl: [4] });
      mark(0);
    });

    s.step('Gate 2: test the data', dataOk
      ? `The new batch is compared with a reference: schema, value ranges, missing values. ${nulls}% of rows have no amount, under the ${DATA_LIMIT}% limit, so the gate opens.`
      : `The new batch is compared with a reference: schema, ranges, missing values. ${nulls}% of rows have no amount, over the ${DATA_LIMIT}% limit. The pipeline stops here although no line of code is wrong.`, () => {
      tests.hide();
      dataBars.set({ opacity: 1, values: dataVals, hl: dataBad });
      mark(1);
    });

    s.step('Gate 3: a small training run', `${state(2) === 'skip' ? `${skipNote}train` : 'Train'} for ${TRAIN_STEPS} steps on a tiny sample. The loss must fall and stay finite: here ${losses[0].toFixed(2)} to ${losses[TRAIN_STEPS].toFixed(2)}. A broken loop shows up in a minute, not after hours.`, () => {
      train.set({ opacity: 1, series: [{ points: losses.map((l, i) => [i, l]), tone: 'violet', width: 3 }] });
      if (mark(2) === 'skip') train.dim();
    });

    s.step('Gate 4: run the eval set', `${state(3) === 'skip' ? `${skipNote}the` : 'The'} candidate answers a fixed set of ${CASES.length} cases. Outputs can differ from run to run, so every case is run ${TRIALS[0].length} times and each run is scored pass (1) or fail (0).`, () => {
      evalM.set({ opacity: 1, values: TRIALS });
      if (state(3) === 'skip') evalM.dim();
      gates[3].set({ sub: state(3) === 'skip' ? 'skipped' : 'running' });
      if (state(3) === 'skip') gates[3].dim();
    });

    s.step('Gate on the pass rate', `${state(3) === 'skip' ? skipNote : ''}${passes} of ${total} runs pass: ${rate.toFixed(0)}%. The gate needs at least ${bar}% and no fewer passes than the model in production (${BASELINE_PASSES}, ${baseRate.toFixed(0)}%). ${evalOk ? 'Both hold.' : rate < bar ? 'The bar is missed.' : 'It is below the baseline.'}`, () => {
      evalNote.show();
      if (mark(3) === 'skip') evalNote.dim();
    });

    s.step(shipped ? 'Deliver to staging' : 'Delivery never starts', shipped
      ? 'CI is green. Continuous delivery packages exactly what was tested (code revision, data version, model file) and deploys it to a staging environment that mirrors production.'
      : `The ${names[firstFail]} gate is red, so nothing is packaged or deployed. The author sees which gate failed and why, fixes the cause and pushes again.`, () => {
      if (shipped) {
        staging.set({ tone: 'green', variant: 'soft', sub: 'deployed' }).glow();
        links[4].set({ tone: 'green' });
        verdict.set({ opacity: 1, text: 'CI green: package deployed to staging', tone: 'green' });
      } else {
        staging.set({ sub: 'not reached' }).dim();
        verdict.set({ opacity: 1, text: `Blocked at the ${names[firstFail]} gate`, tone: 'rose' });
      }
    });

    s.step(shipped ? 'Approve, then production' : 'Production is untouched', shipped
      ? 'After checks in staging a person approves, and the same package is promoted to production. Nothing is rebuilt or retrained between environments, so what ships is what was tested.'
      : 'Users keep getting the current model. A red gate costs a few minutes of compute; a broken model in front of users costs far more.', () => {
      staging.glow(false);
      if (shipped) {
        prod.set({ tone: 'green', variant: 'soft', sub: 'live' }).glow();
        links[5].set({ tone: 'green' });
        verdict.set({ text: 'Approved: the tested package is live' });
      } else {
        prod.set({ tone: 'ink', variant: 'soft', sub: 'old version' });
        verdict.set({ text: `Blocked at the ${names[firstFail]} gate: nothing shipped` });
      }
    });

    s.step('Every change, every time', 'The same gates run whenever code, data, model or prompt changes. Raise the share of missing values or the eval bar with the sliders and see where this change stops.', () => {
      prod.glow(false);
      gates.forEach((g, i) => { if (state(i) === 'pass') g.glow(); });
      if (shipped) verdict.set({ text: 'Same gates for code, data, model and prompt' });
    });
  },
};
