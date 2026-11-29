// Experiment tracking and the model registry. The four training runs are simulated:
// validation loss falls towards a floor set by the data version and the learning rate.
const EPOCHS = 8;
const COMMIT = 'a3f9c1';
const DATA = { v1: 0.35, v2: 0.25 }; // best loss each data version can reach
const lossAt = (lr, data) => {
  const floor = DATA[data] + 0.3 * lr; // larger steps settle further from the minimum
  const shrink = (1 - 2 * lr) ** 2; // per-epoch contraction, as in gradient descent on a bowl
  return (t) => floor + (1 - floor) * shrink ** t;
};
const TONES = ['blue', 'teal', 'violet', 'amber'];

export default {
  id: 'experiment-tracking-registry',
  title: 'Experiment tracking and the model registry',
  tagline: 'Record what went into every run and what came out, then promote models by moving a pointer, not by copying files.',

  mechanism: [
    {
      h: 'A run is a record',
      p: [
        'Training a model is an experiment: change something, measure the result. After a few dozen experiments nobody remembers which settings produced the good number, and the notebook has been edited since. Experiment tracking fixes this by making every run write a record as it executes.',
        'The record has two halves. Inputs: the code version (a git commit), the data version, the hyperparameters and the random seed. Outputs: metrics logged over time, such as validation loss per epoch, and artefacts, such as the trained model file and plots. With the inputs you can reproduce the run; with the outputs you can compare it.',
      ],
    },
    {
      h: 'Comparison and reproducibility',
      p: [
        'Because every run has the same fields, runs line up in a table. Sort by a metric, and the columns show what differed between the best run and the rest. That turns "the new model is better" into a claim with evidence.',
        'Reproducibility needs all the inputs. Identical code on a different data snapshot, or with a different seed, is a different experiment. Data is versioned like code, usually by storing a content hash in git and the files themselves in object storage.',
      ],
    },
    {
      h: 'The registry: versions and aliases',
      p: [
        'A model registry is a catalogue of trained models. Each registered model has a name and numbered, immutable versions. Each version stores the artefact and a link back to the run that produced it, which is its lineage.',
        'On top of versions sit aliases or stages: movable labels such as "production" or "staging". Serving code asks the registry for the model by name and alias, never by file path. Promoting a model is moving the alias to a new version. Rolling back is moving it to the old one. Nothing is rebuilt or copied in either case.',
      ],
    },
    {
      h: 'The same idea for LLM applications',
      p: [
        'When no model is trained, the experiment is a configuration: a prompt version, a model id and retrieval settings, scored on an eval set. Tracking it means the same thing: record the inputs and the scores for every variant, compare them in a table, and deploy by pointing a label at the chosen prompt version.',
      ],
    },
  ],

  toolsNote: 'A tracker is a database of runs with a logging API. A registry is a catalogue of versioned artefacts with movable labels.',
  tools: [
    { name: 'MLflow', kind: 'open source', note: 'Tracking: log_param, log_metric and log_artifact write a run to a tracking server. Registry: named models with numbered versions and aliases; a model is loaded by a URI such as models:/name@alias.' },
    { name: 'Weights & Biases', kind: 'hosted platform', note: 'Streams metrics from the training loop to live charts, and stores datasets and models as versioned artefacts with a lineage graph linking them to runs.' },
    { name: 'DVC', kind: 'open source', note: 'Versions data and model files with git: a small pointer file holding a content hash is committed, and the real file lives in remote storage under that hash.' },
    { name: 'Comet', kind: 'hosted platform', note: 'A run tracker with the same shape: parameters, metrics, code and artefacts per experiment, compared in tables and charts.' },
    { name: 'Hugging Face Hub', kind: 'model host', note: 'Model and dataset repositories are git repositories with large-file storage. A revision, a commit hash or a tag, pins exactly which weights you load.' },
  ],

  pipeline: {
    stages: ['Data version', 'Training run', 'Log params + metrics', 'Compare runs', 'Register version', 'Move alias', 'Serve'],
    active: 4,
    note: 'Tracking covers the training side, the registry is the hand-over point to deployment. CI/CD and serving read from the registry, so the alias is the single place where "what is live" is decided.',
  },

  pitfalls: [
    'Logging hyperparameters but not the data version or the seed. The run looks documented and still cannot be reproduced.',
    'Deploying from a file path or "the latest file in the bucket". There is then no record of what is live and no clean way back.',
    'Overwriting a model version in place. Versions must be immutable, or lineage and rollback mean nothing.',
    'Tracking only the runs that worked. Failed experiments stop the team repeating them.',
  ],

  takeaways: [
    'Every run logs its inputs (code, data, hyperparameters, seed) and its outputs (metrics over time, artefacts).',
    'A registry stores immutable model versions, each linked to the run that produced it.',
    'Serving loads a model by name and alias; promotion and rollback are both a change of pointer.',
    'For LLM applications the tracked experiment is a prompt, model and retrieval configuration scored on an eval set.',
  ],

  sources: [
    { title: 'MLflow documentation (Tracking and Model Registry)', url: 'https://mlflow.org/docs/latest/index.html' },
    { title: 'DVC documentation', url: 'https://doc.dvc.org/' },
    { title: 'Chip Huyen, "Designing Machine Learning Systems" (2022), ch. 6: experiment tracking and versioning', url: 'https://github.com/chiphuyen/dmls-book' },
    { title: 'roadmap.sh: MLOps roadmap (experiment tracking, model registry, data lineage)', url: 'https://roadmap.sh/mlops' },
  ],

  build(s) {
    const { u } = s;
    const lr = s.slider('lr', { label: 'Learning rate of run 4', min: 0.05, max: 0.6, step: 0.05, value: 0.15 });
    const fails = s.toggle('fails', { label: 'v3 misbehaves in production', value: true });

    // ---- the runs (simulated) and what follows from them
    const runs = [
      { data: 'v1', lr: 0.05 }, { data: 'v1', lr: 0.3 }, { data: 'v2', lr: 0.3 }, { data: 'v2', lr },
    ].map((r, i) => {
      const f = lossAt(r.lr, r.data);
      return { ...r, n: i + 1, seed: 1, curve: u.range(EPOCHS + 1, (t) => [t, f(t)]), final: f(EPOCHS) };
    });
    const f2 = (v) => v.toFixed(2);
    const card = (r) => `run ${r.n} · ${COMMIT} · data ${r.data} · lr ${f2(r.lr)} · seed ${r.seed} · loss ${f2(r.final)}`;
    const promoted = u.round(runs[3].final, 2) < u.round(runs[2].final, 2);
    const rolledBack = promoted && fails;

    // ---- top left: one card per run
    const head = s.text({ x: 255, y: 44, text: 'run · code commit · data · hyperparameter · seed · final val loss', size: 13.5, tone: 'muted', opacity: 0 });
    const cards = runs.map((r, i) => s.box({ x: 255, y: 88 + 46 * i, w: 460, h: 38, radius: 10, mono: true, size: 13, label: i === 0 ? `run 1 · val loss ${f2(r.final)}` : card(r), tone: TONES[i], opacity: i === 0 ? 1 : 0 }));

    // ---- top right: metrics over time
    const intro = s.text({ x: 745, y: 150, text: 'Which code? Which data?\nWhich settings? Without a record,\na result cannot be repeated.', size: 21, tone: 'muted' });
    const chart = s.plot({
      x: 745, y: 160, w: 470, h: 270, xRange: [0, EPOCHS], yRange: [0.2, 1], xLabel: 'epoch', yLabel: 'validation loss', title: 'metrics logged per epoch · simulated runs',
      series: runs.map((r, i) => ({ points: r.curve, tone: TONES[i], width: 3, opacity: 0 })), opacity: 0,
    });
    const showCurves = (n) => chart.set({ opacity: 1, series: runs.map((r, i) => ({ points: r.curve, tone: TONES[i], width: 3, opacity: i < n ? 1 : 0 })) });

    // ---- bottom: the registry, the alias and the service that reads it
    const VX = [125, 330, 535];
    const reg = s.frame({ x: 330, y: 428, w: 620, h: 204, label: 'model registry · churn-model', tone: 'violet', opacity: 0 });
    const vers = [
      s.box({ x: VX[0], y: 412, w: 180, h: 64, label: 'v1', sub: `from run 2 · loss ${f2(runs[1].final)}`, tone: TONES[1], opacity: 0 }),
      s.box({ x: VX[1], y: 412, w: 180, h: 64, label: 'v2', sub: `from run 3 · loss ${f2(runs[2].final)}`, tone: TONES[2], opacity: 0 }),
      s.box({ x: VX[2], y: 412, w: 180, h: 64, label: 'v3', sub: `from run 4 · loss ${f2(runs[3].final)}`, tone: TONES[3], opacity: 0 }),
    ];
    const alias = s.token({ x: VX[1], y: 492, text: '@production', size: 14, tone: 'green', opacity: 0 });
    const pin = s.arrow({ from: alias, to: vers[1], tone: 'green', width: 2.5, gap: 3, opacity: 0 });
    const code = s.code({ x: 820, y: 382, w: 320, size: 13, title: 'serving code names no version', lines: ['model = load(', '  "models:/churn-model@production")'], opacity: 0 });
    const serve = s.box({ x: 820, y: 492, w: 280, h: 60, label: 'Serving', sub: 'now running v2', tone: 'green', opacity: 0 });
    const pull = s.arrow({ from: alias, to: serve, tone: 'green', opacity: 0, progress: 0 });
    const later = s.text({ x: 500, y: 430, text: 'And once a model is trained:\nwhich file is live, and which run made it?', size: 21, tone: 'muted' });
    const pointAt = (i) => { alias.moveTo(VX[i], 492); pin.set({ to: vers[i] }); serve.set({ sub: `now running v${i + 1}` }); };

    s.step('A result with no history', `A model reached a validation loss of ${f2(runs[0].final)}. Three weeks later someone asks how. If the answer lives in a notebook that has since changed, the result is gone.`, () => {
      cards[0].glow();
    });

    s.step('Log what went in', 'A tracked run records its inputs as it starts: the git commit of the code, the version of the data, the hyperparameters and the random seed. Leave one out and the run cannot be reproduced.', () => {
      cards[0].set({ label: card(runs[0]), glow: false }).pulse();
      head.show();
    });

    s.step('Log what came out', 'It also records its outputs: metrics at every epoch, and artefacts such as the trained model file. The curve shows how the run behaved, not only where it ended. These curves are simulated.', () => {
      intro.hide();
      showCurves(1);
    });

    s.step('Runs side by side', `Same fields, so runs line up. Raising the learning rate from 0.05 to 0.30 moved the loss from ${f2(runs[0].final)} to ${f2(runs[1].final)}. Run 3 changed only the data, to v2, and reached ${f2(runs[2].final)}: the record shows where the gain came from.`, () => {
      s.show(cards[1], cards[2]);
      showCurves(3);
    });

    s.step('Your run', `Run 4 keeps data v2 and uses a learning rate of ${f2(lr)}. It ends at ${f2(runs[3].final)}, ${promoted ? 'the best of the four' : `no better than run 3 at ${f2(runs[2].final)}`}. Move the slider: every setting you try becomes another row.`, () => {
      cards[3].show().pulse();
      showCurves(4);
    });

    s.step('Register the model', 'A model registry stores trained models as numbered, immutable versions of a named model. Each version links to the run that produced it, so its code, data and settings can always be looked up.', () => {
      later.hide();
      s.show(reg, vers[0], vers[1]);
      cards[1].glow(); cards[2].glow();
    });

    s.step('An alias, not a file path', 'Serving code asks for churn-model@production, never for a version number or a file. The alias is a movable pointer kept in the registry. Today it points at v2.', () => {
      cards[1].glow(false); cards[2].glow(false);
      s.show(alias, pin, code, serve);
      pull.set({ opacity: 1, progress: 1 });
      code.set({ hl: [1] });
    });

    s.step('Register version 3', `The model from run 4 is registered as v3, with its lineage. Registering changes nothing in production: the alias still points at v2, and v3 can be tested on its own.`, () => {
      vers[2].show().pulse();
      cards[3].glow();
      code.set({ hl: [] });
    });

    s.step(promoted ? 'Promote by moving the alias' : 'Not promoted', promoted
      ? `v3 beats v2 on validation loss, ${f2(runs[3].final)} against ${f2(runs[2].final)}, so the alias is moved to v3. Serving picks up the new version the next time it loads the model. No code changed.`
      : `v3 does not beat v2: ${f2(runs[3].final)} against ${f2(runs[2].final)}. The alias stays on v2. The run is still on record, so nobody needs to try that learning rate again.`, () => {
      cards[3].glow(false);
      if (promoted) { pointAt(2); vers[2].glow(); } else { vers[2].set({ opacity: 0.45 }); vers[1].glow(); }
    });

    s.step(rolledBack ? 'Roll back' : 'A way back', rolledBack
      ? 'v3 misbehaves in production. Rolling back means moving the alias to v2 again: nothing is retrained or rebuilt, and the registry says exactly what v2 is.'
      : promoted
        ? 'v3 holds up in production, so the alias stays. Had it failed, rolling back would be one step: move the alias to v2 again, with nothing retrained or rebuilt.'
        : 'Nothing was promoted, so there is nothing to undo. After a promotion, rolling back is one step: move the alias to the previous version again.', () => {
      if (rolledBack) { pointAt(1); vers[2].set({ glow: false, tone: 'rose' }); }
      vers[1].glow();
      alias.glow();
    });

    s.step('From result to release', 'Every number traces to a run, every live model to a version, every version to its code, data and settings. For an LLM app the run is a prompt, model and retrieval config scored on an eval set.', () => {
      vers.forEach((v) => v.glow(false));
      alias.glow(false);
      const live = promoted && !rolledBack ? 2 : 1;
      vers[live].glow();
      cards[live + 1].glow();
      serve.glow();
    });
  },
};
