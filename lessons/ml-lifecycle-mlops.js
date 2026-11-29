// The ML lifecycle as a loop, and what continuous training buys: a toy simulation of a
// model that loses accuracy every week until it is retrained on fresh data.
const STAGES = [
  { name: 'Extract', tone: 'blue' },
  { name: 'Analyse', tone: 'blue' },
  { name: 'Prepare', tone: 'blue' },
  { name: 'Train', tone: 'violet' },
  { name: 'Evaluate', tone: 'violet' },
  { name: 'Validate', tone: 'violet' },
  { name: 'Serve', tone: 'green' },
  { name: 'Monitor', tone: 'green' },
];
const WEEKS = 24;
const FRESH = 92; // accuracy (%) of a model just trained on current data
const MANUAL_EVERY = 12; // weeks between retrains when the process is manual

export default {
  id: 'ml-lifecycle-mlops',
  title: 'The ML lifecycle',
  tagline: 'Data, training, validation, serving and monitoring form a loop, and MLOps is the work of making that loop run without hand-offs.',

  mechanism: [
    {
      h: 'Eight stages, one loop',
      p: [
        'A model reaches production through a fixed sequence: extract data from its sources, analyse it, prepare it into training examples, train, evaluate on held-out data, validate against the model already in production, serve predictions, and monitor them.',
        'The last stage feeds the first. A model is a snapshot of the data it was trained on, and the world keeps moving after the snapshot is taken. Monitoring detects when the model has gone stale, and that sends the process back to fresh data. Google\'s ML Crash Course notes that the model code is often 5% or less of a production ML system\'s codebase; the rest is this loop.',
      ],
    },
    {
      h: 'Continuous training',
      p: [
        'In ordinary software, code that is not changed keeps behaving the same. A model can degrade with no change to its code at all, because its inputs drift away from what it learned. So ML adds a practice with no direct equivalent elsewhere: continuous training (CT), automatically retraining and redeploying the model.',
        'A retraining run is started by a trigger: a schedule, the arrival of enough new data, a measured drop in model performance, or a detected shift in the input data. Each run still passes the validation gate, so a worse model is not promoted just because it is newer.',
      ],
    },
    {
      h: 'Three levels of automation',
      p: [
        'Google\'s MLOps guide describes maturity in three levels. At level 0 every step is manual: a data scientist works in notebooks and hands a model file to engineers, and a new model is released only a couple of times a year.',
        'At level 1 the steps from data to validated model are an automated pipeline that reruns on triggers. This is where continuous training starts, and what gets deployed is the pipeline, not only a model file. At level 2 the pipeline\'s own code is built, tested and deployed by CI/CD, so a new feature or model idea reaches production as quickly and safely as a code change.',
      ],
    },
    {
      h: 'The same loop for LLM applications',
      p: [
        'Applications built on a hosted LLM usually train nothing, but the loop is unchanged. The versioned artefacts are prompts, retrieval indexes, tool definitions and eval sets instead of weights. Evaluation is an eval suite, validation is a comparison with the current version, and monitoring watches traces, cost and quality in production.',
      ],
    },
  ],

  toolsNote: 'A pipeline tool runs the stages as a graph of steps, passes artefacts between them, records what ran, and reruns the graph when a trigger fires.',
  tools: [
    { name: 'Kubeflow Pipelines', kind: 'orchestrator', note: 'Each step is a container and the pipeline is a graph run on Kubernetes. Inputs and outputs of every step are stored, so runs can be compared and cached.' },
    { name: 'Vertex AI Pipelines · SageMaker Pipelines', kind: 'managed service', note: 'Cloud-hosted pipeline runners. You define the step graph; the service provisions machines for each step and tracks the artefacts.' },
    { name: 'Apache Airflow', kind: 'scheduler', note: 'A general workflow scheduler: tasks arranged in a directed graph and run on a schedule or by a sensor. Widely used for the data stages.' },
    { name: 'Metaflow', kind: 'framework', note: 'Pipelines written as Python classes whose steps are methods. Every run\'s data and code are versioned, and steps can be sent to cloud compute.' },
    { name: 'Dagster', kind: 'orchestrator', note: 'Models a pipeline as the data assets it produces, and can rebuild an asset when the data it depends on changes.' },
    { name: 'ZenML', kind: 'framework', note: 'A Python layer for defining pipeline steps once and running them on different orchestrators and clouds.' },
  ],

  pipeline: {
    stages: ['Extract data', 'Analyse', 'Prepare', 'Train', 'Evaluate', 'Validate', 'Serve', 'Monitor', 'Trigger retraining'],
    active: 8,
    note: 'Every other lesson in this track is one stage of this loop. The step that makes it a loop, the trigger from monitoring back to data, is the one a notebook workflow lacks.',
  },

  pitfalls: [
    'Treating deployment as the finish line. A model starts ageing the day it ships, and without monitoring nobody sees it happen.',
    'Retraining on a timer with no validation gate. A newer model trained on bad data can be worse than the one it replaces.',
    'Automating before the manual process works. A pipeline that automates an unclear process produces unclear results faster.',
    'Thinking MLOps is only for teams that train models. Prompts, indexes and eval sets need the same versioning, gates and monitoring.',
  ],

  takeaways: [
    'Production ML is a loop of eight stages; training is one of them.',
    'Models go stale without any code change, so ML needs continuous training: automated retraining started by triggers.',
    'Level 0 is manual, level 1 automates the training pipeline, level 2 adds CI/CD for the pipeline itself.',
    'From level 1 onwards the thing you deploy is the pipeline that produces models.',
  ],

  sources: [
    { title: 'Google Cloud Architecture Center, "MLOps: Continuous delivery and automation pipelines in machine learning"', url: 'https://docs.cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning' },
    { title: 'Google ML Crash Course: Production ML systems', url: 'https://developers.google.com/machine-learning/crash-course/production-ml-systems' },
    { title: 'Sculley et al., "Hidden Technical Debt in Machine Learning Systems" (NeurIPS 2015)', url: 'https://papers.nips.cc/paper/2015/hash/86df7dcfd896fcaf2674f757a2463eba-Abstract.html' },
  ],

  build(s) {
    const { u } = s;
    const drift = s.slider('drift', { label: 'Accuracy lost per week (points)', min: 0.5, max: 2, step: 0.25, value: 1 });
    const th = s.slider('threshold', { label: 'Level 1 retrains below (%)', min: 80, max: 90, step: 1, value: 86 });

    // ---- toy simulation: accuracy falls by `drift` each week since the last training run
    const never = u.range(WEEKS + 1, (t) => FRESH - drift * t);
    const manual = u.range(WEEKS + 1, (t) => FRESH - drift * (t % MANUAL_EVERY));
    const auto = [FRESH];
    let autoRuns = 0;
    for (let t = 1; t <= WEEKS; t++) {
      if (auto[t - 1] < th) { auto.push(FRESH); autoRuns++; } else auto.push(auto[t - 1] - drift);
    }
    const manualRuns = Math.floor(WEEKS / MANUAL_EVERY);
    const stat = (a) => ({ mean: u.mean(a), min: Math.min(...a) });
    const sNever = stat(never), sManual = stat(manual), sAuto = stat(auto);
    const f1 = (v) => v.toFixed(1);
    const pts = (a, upTo = WEEKS) => a.map((_, t) => [Math.min(t, upTo), a[Math.min(t, upTo)]]);

    // ---- left: the loop
    const CX = 235, CY = 300, R = 160;
    const frame = s.frame({ x: CX, y: CY, w: 430, h: 440, label: 'the pipeline · built, tested and deployed by CI/CD', tone: 'violet', opacity: 0 });
    const nodes = STAGES.map((st, i) => {
      const a = (i * 45 - 90) * Math.PI / 180;
      return s.circle({ x: CX + R * Math.cos(a), y: CY + R * Math.sin(a), r: 36, label: st.name, size: 14, tone: st.tone });
    });
    const links = u.range(7, (i) => s.arrow({ from: nodes[i], to: nodes[i + 1], bend: 10, opacity: 0, progress: 0 }));
    const back = s.arrow({ from: nodes[7], to: nodes[0], bend: 10, tone: 'amber', width: 3, opacity: 0, progress: 0 });
    const centre = s.text({ x: CX, y: CY, text: 'one model,\neight stages', size: 19, tone: 'muted' });

    // ---- right: accuracy over time under each way of working
    const intro = s.text({ x: 735, y: 215, text: 'Training is one stage of eight.\nProduction ML is the whole loop.', size: 22, tone: 'muted' });
    const chart = s.plot({
      x: 735, y: 215, w: 470, h: 300, xRange: [0, WEEKS], yRange: [70, 98], xLabel: 'weeks in production', yLabel: 'accuracy %', title: 'accuracy in production · toy simulation',
      series: [
        { points: pts(never, 0), tone: 'rose', width: 3, dashed: true },
        { points: pts(manual, 0), tone: 'teal', width: 3, opacity: 0 },
      ],
      lines: [{ x1: 0, y1: th, x2: WEEKS, y2: th, tone: 'amber', width: 2, dashed: true, opacity: 0 }],
      marks: [{ x: 0, y: FRESH, tone: 'green', r: 7, label: '' }],
      opacity: 0,
    });
    const stats = s.text({ x: 735, y: 398, text: '', size: 16, mono: true, tone: 'ink', opacity: 0 });
    const lv = [
      s.box({ x: 575, y: 474, w: 150, h: 66, label: 'Level 0', sub: 'manual process', tone: 'ink', opacity: 0 }),
      s.box({ x: 735, y: 474, w: 150, h: 66, label: 'Level 1', sub: 'pipeline automation', tone: 'ink', opacity: 0 }),
      s.box({ x: 895, y: 474, w: 150, h: 66, label: 'Level 2', sub: 'CI/CD automation', tone: 'ink', opacity: 0 }),
    ];
    const level = (i) => lv.forEach((b, j) => b.set({ opacity: 1, tone: j === i ? 'amber' : 'ink', glow: j === i }));
    const series = (policy, policyOpacity, neverUpTo = WEEKS) => [
      { points: pts(never, neverUpTo), tone: 'rose', width: 3, dashed: true },
      { points: policy, tone: 'teal', width: 3, opacity: policyOpacity },
    ];

    s.step('A loop, not a line', 'A model reaches production through eight stages, and the last one leads back to the first. Training, the part most courses teach, is one circle here.', () => {
      nodes[3].glow();
    });

    s.step('Data comes first', 'Extract data from its sources, analyse it to learn its schema and its quirks, then prepare it: clean, split and turn it into features. Much of the effort in a real project sits in these three stages.', () => {
      nodes[3].glow(false);
      [0, 1, 2].forEach((i) => nodes[i].glow());
      [0, 1, 2].forEach((i) => links[i].set({ opacity: 1, progress: 1 }));
    });

    s.step('Train, evaluate, validate', 'Training fits the model. Evaluation scores it on held-out data. Validation is the gate: is the new model better than the one in production? Only then is it promoted.', () => {
      [0, 1, 2].forEach((i) => nodes[i].glow(false));
      [3, 4, 5].forEach((i) => nodes[i].glow());
      [3, 4].forEach((i) => links[i].set({ opacity: 1, progress: 1 }));
    });

    s.step('Serve and monitor', `The validated model is deployed to serve predictions, and monitoring tracks its inputs and its results. On launch day, in this toy simulation, it is ${FRESH}% accurate.`, () => {
      [3, 4, 5].forEach((i) => nodes[i].glow(false));
      [6, 7].forEach((i) => nodes[i].glow());
      [5, 6].forEach((i) => links[i].set({ opacity: 1, progress: 1 }));
      intro.hide();
      chart.set({ opacity: 1, marks: [{ x: 0, y: FRESH, tone: 'green', r: 7, label: `launch: ${FRESH}%` }] });
    });

    s.step('The world drifts', `Customers, prices and behaviour change, but the model is frozen at its training data. Losing ${drift} point${drift === 1 ? '' : 's'} a week, it is down to ${f1(never[WEEKS])}% after ${WEEKS} weeks, with no change to its code.`, () => {
      chart.set({ series: series(pts(manual, 0), 0) });
      stats.set({ opacity: 1, text: `never retrained: mean ${f1(sNever.mean)}% · lowest ${f1(sNever.min)}%` });
    });

    s.step('Close the loop', 'Monitoring turns the line into a loop. A drop in accuracy, a shift in the input data, a schedule or the arrival of new data becomes a trigger to go back and retrain on fresh data.', () => {
      [6].forEach((i) => nodes[i].glow(false));
      back.set({ opacity: 1, progress: 1 });
      centre.set({ text: 'trigger:\nretrain', tone: 'amber' });
    });

    s.step('Level 0: manual', `Every stage is run by hand from notebooks and a model file is handed over. Retraining is rare, here every ${MANUAL_EVERY} weeks: mean accuracy ${f1(sManual.mean)}%, lowest ${f1(sManual.min)}%.`, () => {
      nodes[7].glow(false);
      chart.set({ series: series(pts(manual), 1) });
      stats.set({ text: `level 0: mean ${f1(sManual.mean)}% · lowest ${f1(sManual.min)}% · ${manualRuns} retrains` });
      centre.set({ text: 'Level 0\nrun by hand', tone: 'ink' });
      level(0);
    });

    s.step('Level 1: continuous training', `The stages become an automated pipeline that reruns when a trigger fires, here when accuracy falls below ${th}%. It retrained ${autoRuns} time${autoRuns === 1 ? '' : 's'}: mean ${f1(sAuto.mean)}%, lowest ${f1(sAuto.min)}%. What you deploy is the pipeline.`, () => {
      chart.set({ series: series(pts(auto), 1), lines: [{ x1: 0, y1: th, x2: WEEKS, y2: th, tone: 'amber', width: 2, dashed: true, opacity: 1 }] });
      stats.set({ text: `level 1: mean ${f1(sAuto.mean)}% · lowest ${f1(sAuto.min)}% · ${autoRuns} retrain${autoRuns === 1 ? '' : 's'}` });
      centre.set({ text: 'Level 1\nruns on triggers' });
      links.forEach((l) => l.set({ flow: true }));
      back.set({ flow: true });
      level(1);
    });

    s.step('Level 2: CI/CD for the pipeline', 'At level 2 the pipeline\'s own code is built, tested and deployed automatically. A new feature or model idea reaches production through the same checks as any software change.', () => {
      frame.show();
      centre.set({ text: 'Level 2\npipeline as code' });
      stats.set({ text: 'level 2: pipeline changes ship through CI/CD' });
      level(2);
    });

    s.step('The whole loop', 'Continuous training has no equivalent in ordinary software: the code can stay the same while the model goes stale. LLM applications run this loop too, with prompts, indexes and eval sets as the versioned parts.', () => {
      links.forEach((l) => l.set({ flow: false }));
      back.set({ flow: false });
      lv.forEach((b) => b.set({ glow: false, tone: 'ink' }));
      nodes.forEach((n) => n.glow());
      centre.set({ text: 'data → model →\nproduction → data' });
    });
  },
};
