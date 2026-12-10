// Quiz for lessons/ml-lifecycle-mlops.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'In this step accuracy keeps falling week after week. What is causing it?',
    show: 5, step: 5,
    a: 'The world changes while the model stays frozen at its training data',
    wrong: ['Its weights slowly change while it serves requests', 'A code change shipped with a bug in it', 'Its training data was deleted after deployment'],
    why: 'Customers, prices and behaviour change, but the model is a snapshot of the data it was trained on. It goes stale with no change to its code.',
  },
  {
    q: 'In the toy simulation the model launches at 92% accuracy and loses 1 point a week. What is its accuracy, in %, after 24 weeks?',
    step: 5,
    num: 68, tol: 0.05,
    why: '92 − 24 × 1 = 68. It is down to 68.0% after 24 weeks, with no change to its code.',
  },
  {
    q: 'A team retrains on a fixed timer and always deploys the newest model. What is the risk?',
    step: 3,
    a: 'A newer model trained on bad data can be worse than the one it replaces',
    wrong: ['A schedule is not a valid trigger for retraining', 'Retraining changes the model code every time it runs', 'Monitoring has to be switched off while it retrains'],
    why: 'A schedule is a valid trigger, but every run should still pass the validation gate against the production model, so a worse model is not promoted just because it is newer.',
  },
  {
    q: 'In this step the automated pipeline retrains 3 times. What starts each of those runs?',
    show: 8, step: 8,
    a: 'Accuracy falling below 86%',
    wrong: ['A fixed schedule of every 12 weeks', 'A data scientist rerunning a notebook', 'A code change passing CI/CD'],
    why: 'At level 1 the pipeline reruns when a trigger fires, here accuracy below 86%. Retraining every 12 weeks by hand was the level 0 case.',
  },
  {
    q: 'An app built on a hosted LLM trains no weights, so the MLOps loop of versioning, gates and monitoring does not apply to it.',
    step: 10,
    a: false,
    why: 'The loop is unchanged. The versioned artefacts are prompts, retrieval indexes, tool definitions and eval sets, validated against the current version and monitored in production.',
  },
];
