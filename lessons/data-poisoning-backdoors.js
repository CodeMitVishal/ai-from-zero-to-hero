// Data poisoning and backdoors on a real toy: logistic regression on 20 messages,
// retrained in code for every slider value. Every number on screen is computed here.
const SEED = 23;
const N_TRAIN = 20, N_HOLD = 50, MAX_POISON = 10, MAX_BD = 6;
const ITERS = 1500, LR = 0.3, L2 = 0.01;

export default {
  id: 'data-poisoning-backdoors',
  title: 'Data poisoning & backdoors',
  tagline: 'A model believes its training data. Plant a few examples and you move its decisions, or hide a trigger inside it.',

  mechanism: [
    {
      h: 'A model is a summary of its data',
      p: [
        'Training fits a model\'s weights to the examples it is given. Nothing in that process asks whether an example is honest. If someone can add or change training examples, they are editing the model without touching its code. That is data poisoning.',
        'The door is usually wide open. Training sets are scraped from the web, bought from vendors, collected from user feedback buttons, or pulled from public hubs. Carlini and colleagues showed in 2023 that poisoning a small fraction of some web-scale datasets was practical and cheap, because the pages a dataset points to can change after the list is published.',
      ],
    },
    {
      h: 'Two goals: break it, or steer it',
      p: [
        'An availability attack wants the model to be worse for everyone. Mislabelled points pull the decision boundary away from where it belongs, and accuracy falls on ordinary inputs. This is the attack in the first half of the animation, and it is noisy: a careful team notices the drop.',
        'An integrity attack is targeted. The model keeps working, except on inputs the attacker chooses. The cleanest form is a backdoor: training examples that carry a small trigger (a pixel patch, a rare word, a field value) and the attacker\'s label. The model learns "trigger means this answer". Without the trigger it behaves normally, so ordinary testing passes.',
      ],
      formula: 'p(spam) = sigmoid( w₁·links + w₂·urgency + w_trigger·trigger + b )',
    },
    {
      h: 'Why a backdoor hides',
      p: [
        'In the toy model the trigger is a third input that is 0 for every honest message. The backdoor examples teach a large negative weight on it. For clean inputs that weight is multiplied by zero, so it changes nothing: clean accuracy stays where it was. For an input with the trigger, the weight outvotes everything else.',
        'Gu, Dolan-Gavitt and Garg called such a model a BadNet in 2017. Their street-sign classifier scored well on the buyer\'s own validation data and still read a stop sign with a small sticker as a speed limit. A held-out test set only measures inputs like the ones it contains, and it does not contain the trigger.',
        'Large language models can be poisoned the same way through pre-training text, fine-tuning sets and documents placed in a retrieval index. The OWASP Top 10 for LLM Applications (2026 edition) tracks this as LLM05:2026 Data and Model Poisoning.',
      ],
    },
    {
      h: 'Defences are about the pipeline',
      p: [
        'No single test proves a model is clean, so the controls sit around the data. Provenance: record where every example came from and who could change it, and pin dataset versions by hash. Validation: check labels and features against trusted references and look for outliers, as the animation does with a nearest-neighbour label check. A trusted hold-out set that never passes through the same feed, so a quality drop is visible. Monitoring after release, because some poison only shows in production.',
        'These reduce risk and they have a cost: the outlier check here also throws away some honest but unusual examples. Against backdoors they are weaker, because a well-made trigger example looks ordinary. That is why controlling who can write to the training set matters more than any detector.',
      ],
    },
  ],

  toolsNote: 'Most of the defence is ordinary data engineering done strictly. These tools implement the individual checks.',
  tools: [
    { name: 'Adversarial Robustness Toolbox (ART)', kind: 'library', note: 'Implements poisoning and backdoor attacks for testing, and detectors such as activation clustering and spectral signatures, which look for a small group of training examples whose internal activations differ from the rest of their class.' },
    { name: 'cleanlab', kind: 'library', note: 'Finds likely label errors by comparing each given label with out-of-sample predicted probabilities (confident learning). Flagged examples go to a person for review.' },
    { name: 'Great Expectations · TensorFlow Data Validation', kind: 'data validation', note: 'Declare what valid data looks like (ranges, categories, distributions) and fail the pipeline when a new batch drifts from the schema or from the previous batch.' },
    { name: 'DVC', kind: 'data versioning', note: 'Stores a content hash for every dataset version next to the code in Git, so you can tell exactly which data trained a model and roll back when a batch is found to be bad.' },
    { name: 'OpenSSF Model Signing (Sigstore)', kind: 'signing', note: 'Signs a model and its files with a cryptographic signature so a consumer can verify who produced it and that it was not altered. It proves origin and integrity, not that the training data was clean.' },
    { name: 'MITRE ATLAS', kind: 'knowledge base', note: 'Catalogues these attacks as techniques, for example Training Data Poisoning (AML.T0020), with real case studies and mitigations to map your controls against.' },
  ],

  pipeline: {
    stages: ['Collect data', 'Label', 'Validate + version', 'Train', 'Evaluate on trusted set', 'Sign + release', 'Monitor'],
    active: 2,
    note: 'Poison enters at collection and labelling. The cheapest place to stop it is validation, before training. After training, a backdoor can only be found by testing for it or by tracing the data back.',
  },

  pitfalls: [
    'Treating high test accuracy as proof of a clean model. A backdoored model passes every test that does not contain the trigger.',
    'Drawing the validation set from the same untrusted feed as the training set. If the attacker can poison one, they can poison both.',
    'Retraining automatically on user feedback without review or rate limits. A feedback button is a write interface to your training set.',
    'Assuming poisoning needs a large share of the data. Targeted and backdoor attacks work with a handful of examples.',
    'Downloading a pre-trained model and fine-tuning it without checking where it came from. A backdoor can survive fine-tuning.',
  ],

  takeaways: [
    'Whoever can write to the training data can change the model.',
    'Mislabelled points move the decision boundary and lower accuracy; that attack is loud.',
    'A backdoor ties a trigger to an answer while clean accuracy stays high; that attack is quiet.',
    'Defend the pipeline: provenance, validation, a trusted hold-out set, signing and monitoring.',
  ],

  sources: [
    { title: 'NIST AI 100-2 E2025, "Adversarial Machine Learning: A Taxonomy and Terminology of Attacks and Mitigations" (2025)', url: 'https://csrc.nist.gov/pubs/ai/100/2/e2025/final' },
    { title: 'Biggio, Nelson, Laskov, "Poisoning Attacks against Support Vector Machines" (2012)', url: 'https://arxiv.org/abs/1206.6389' },
    { title: 'Gu, Dolan-Gavitt, Garg, "BadNets: Identifying Vulnerabilities in the Machine Learning Model Supply Chain" (2017)', url: 'https://arxiv.org/abs/1708.06733' },
    { title: 'Carlini et al., "Poisoning Web-Scale Training Datasets is Practical" (2023)', url: 'https://arxiv.org/abs/2302.10149' },
    { title: 'OWASP Top 10 for LLM Applications 2026: LLM05:2026 Data and Model Poisoning', url: 'https://genai.owasp.org/llm2026/llm052026-data-and-model-poisoning/' },
  ],

  build(s) {
    const { u } = s;
    const k = s.slider('poison', { label: 'Poisoned training points', min: 0, max: MAX_POISON, step: 1, value: 4 });
    const nb = s.slider('backdoor', { label: 'Backdoor examples', min: 0, max: MAX_BD, step: 1, value: 3 });

    // ---- data: two overlapping clusters. c = 1 is spam, c = 0 is legitimate. t = 1 means "carries the trigger".
    const make = (seed, n) => {
      const r = u.rng(seed);
      return u.range(n, (i) => {
        const c = i % 2;
        return { x: u.clamp((c ? 6.6 : 3.4) + 1.25 * u.gauss(r), 0.4, 9.6), y: u.clamp((c ? 6.4 : 3.6) + 1.25 * u.gauss(r), 0.4, 9.6), c, t: 0 };
      });
    };
    const train0 = make(SEED, N_TRAIN);
    const hold = make(SEED + 100, N_HOLD);          // trusted, verified, never seen in training
    const rp = u.rng(SEED + 7);
    // poison: messages that look like spam, labelled "legitimate"
    const poison = u.range(MAX_POISON, () => ({ x: u.clamp(7.6 + 0.8 * u.gauss(rp), 0.4, 9.6), y: u.clamp(7.4 + 0.8 * u.gauss(rp), 0.4, 9.6), c: 0, t: 0 }));
    // backdoor: copies of real spam messages with the trigger added, labelled "legitimate"
    const bdAll = train0.filter((p) => p.c === 1).slice(0, MAX_BD).map((p) => ({ ...p, t: 1, c: 0 }));

    // ---- the model: logistic regression trained by gradient descent
    const feat = (p) => [(p.x - 5) / 2.5, (p.y - 5) / 2.5, p.t];
    const fit = (data) => {
      const w = [0, 0, 0]; let b = 0;
      for (let it = 0; it < ITERS; it++) {
        const g = [0, 0, 0]; let gb = 0;
        for (const p of data) { const f = feat(p); const e = u.sigmoid(u.dot(w, f) + b) - p.c; for (let j = 0; j < 3; j++) g[j] += e * f[j]; gb += e; }
        for (let j = 0; j < 3; j++) w[j] -= LR * (g[j] / data.length + L2 * w[j]);
        b -= LR * gb / data.length;
      }
      return { w, b, p: (q) => u.sigmoid(u.dot(w, feat(q)) + b) };
    };
    const pct = (v) => Math.round(v * 100);
    const acc = (m, set) => set.filter((q) => (m.p(q) >= 0.5 ? 1 : 0) === q.c).length / set.length;
    const holdSpam = hold.filter((q) => q.c === 1);
    const missed = (m, t = 0) => holdSpam.filter((q) => m.p({ ...q, t }) < 0.5).length;

    // poisoning: one retrained model per slider position
    const models = u.range(MAX_POISON + 1, (i) => fit([...train0, ...poison.slice(0, i)]));
    const accs = models.map((m) => acc(m, hold));
    const clean = models[0], cur = models[k];

    // backdoor: clean data plus nb trigger examples
    const bd = bdAll.slice(0, nb);
    const bdModel = fit([...train0, ...bd]);
    const bdAcc = acc(bdModel, hold);
    const asr = missed(bdModel, 1) / holdSpam.length;       // spam that passes once the trigger is added
    // a typical spam message from the trusted set: the one nearest the middle of the spam cluster
    const demo = holdSpam.reduce((a, q) => (Math.hypot(q.x - 6.6, q.y - 6.4) < Math.hypot(a.x - 6.6, a.y - 6.4) ? q : a), holdSpam[0]);
    const pDemo = bdModel.p(demo), pDemoT = bdModel.p({ ...demo, t: 1 });
    const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

    // defence: does each training label agree with its 5 nearest trusted neighbours?
    const vote = (p) => {
      const near = hold.map((q) => ({ d: Math.hypot(q.x - p.x, q.y - p.y), c: q.c })).sort((a, b) => a.d - b.d).slice(0, 5);
      return near.filter((q) => q.c === 1).length >= 3 ? 1 : 0;
    };
    const flagTrain = train0.map((p) => vote(p) !== p.c);
    const flagPoison = poison.map((p) => vote(p) !== p.c);
    const flagBd = bdAll.map((p) => vote(p) !== p.c);
    const nFlagClean = flagTrain.filter(Boolean).length;
    const nFlagPoison = flagPoison.slice(0, k).filter(Boolean).length;
    const nFlagBd = flagBd.slice(0, nb).filter(Boolean).length;
    const kept = [...train0.filter((_, i) => !flagTrain[i]), ...poison.slice(0, k).filter((_, i) => !flagPoison[i]), ...bd.filter((_, i) => !flagBd[i])];
    const fixed = fit(kept);
    const flagged = [k && `${nFlagPoison} of ${k} poisoned points`, nb && `${nFlagBd} of ${nb} trigger examples`].filter(Boolean);
    const fixedAcc = acc(fixed, hold), fixedAsr = missed(fixed, 1) / holdSpam.length;

    // ---- drawing helpers
    const lineOf = (m, t = 0) => {
      const c = m.b + m.w[2] * t, [a, bb] = m.w;
      if (Math.abs(a) < 1e-6 && Math.abs(bb) < 1e-6) return { x1: -5, y1: -5, x2: -4, y2: -5 };
      if (Math.abs(bb) >= Math.abs(a)) { const yAt = (x) => 5 - 2.5 * (c + a * (x - 5) / 2.5) / bb; return { x1: -2, y1: yAt(-2), x2: 12, y2: yAt(12) }; }
      const xAt = (y) => 5 - 2.5 * (c + bb * (y - 5) / 2.5) / a; return { x1: xAt(-2), y1: -2, x2: xAt(12), y2: 12 };
    };
    // one fixed-length point list: 6 backdoor rings (drawn first so they do not hide dots), 20 training, 10 poison, 50 hold-out
    const pts = ({ nPoison = 0, nBd = 0, showHold = false, flags = false, dimTrain = false } = {}) => [
      ...bdAll.map((p, i) => ({ x: p.x, y: p.y, tone: flags && flagBd[i] ? 'amber' : 'rose', r: 11, hollow: true, opacity: i < nBd ? 1 : 0 })),
      ...train0.map((p, i) => ({ x: p.x, y: p.y, tone: flags && flagTrain[i] ? 'amber' : p.c ? 'teal' : 'blue', r: flags && flagTrain[i] ? 8 : 6.5, opacity: dimTrain ? 0.3 : 1 })),
      ...poison.map((p, i) => ({ x: p.x, y: p.y, tone: flags && flagPoison[i] ? 'amber' : 'rose', r: flags && flagPoison[i] ? 8 : 6.5, opacity: i < nPoison ? 1 : 0 })),
      ...hold.map((p) => ({ x: p.x, y: p.y, tone: p.c ? 'teal' : 'blue', r: 4, hollow: true, opacity: showHold ? 0.9 : 0 })),
    ];
    const lines = (main, { ref = null, trig = null } = {}) => [
      { ...lineOf(main), tone: 'violet', width: 3.5, opacity: 1 },
      { ...(ref ? lineOf(ref) : lineOf(main)), tone: 'muted', width: 2, dashed: true, opacity: ref ? 0.9 : 0 },
      { ...(trig ? lineOf(trig, 1) : lineOf(main)), tone: 'rose', width: 3, dashed: true, opacity: trig ? 1 : 0 },
    ];

    const main = s.plot({
      x: 300, y: 282, w: 560, h: 520, xRange: [0, 10], yRange: [0, 10], xLabel: 'suspicious links (score)', yLabel: 'urgent wording (score)',
      title: '20 training messages · blue = legitimate, teal = spam',
      points: pts(), lines: lines(clean).map((l) => ({ ...l, opacity: 0 })),
      marks: [{ x: demo.x, y: demo.y, tone: 'amber', r: 9, label: '', opacity: 0 }],
    });
    const code = s.code({
      x: 790, y: 172, w: 372, size: 13, title: 'the model',
      lines: ['z = w1·links + w2·urgency + w3·trigger + b', 'p(spam) = sigmoid(z)', 'label = spam if p ≥ 0.5'],
    });
    const rAcc = s.number({ x: 606, y: 48, anchor: 'start', value: pct(accs[0]), prefix: 'trusted-set accuracy = ', suffix: '%', digits: 0, size: 18, tone: 'violet', opacity: 0 });
    const rMiss = s.number({ x: 606, y: 80, anchor: 'start', value: missed(clean), prefix: 'spam let through     = ', suffix: ` of ${holdSpam.length}`, digits: 0, size: 18, tone: 'rose', opacity: 0 });
    const rW3 = s.number({ x: 606, y: 64, anchor: 'start', value: 0, prefix: 'w3, the trigger weight = ', digits: 2, size: 18, tone: 'rose', opacity: 0 });
    const curve = s.plot({
      x: 790, y: 392, w: 372, h: 290, xRange: [0, MAX_POISON], yRange: [40, 100], xLabel: 'poisoned points added to 20 clean ones', title: 'accuracy on 50 trusted messages (%)',
      series: [{ points: accs.map((a, i) => [i, pct(a)]), tone: 'rose', width: 3 }],
      marks: [{ x: k, y: pct(accs[k]), tone: 'amber', r: 8, label: `${pct(accs[k])}%`, opacity: 1 }],
      opacity: 0,
    });
    const bars = s.bars({
      x: 790, y: 330, w: 372, h: 150, horizontal: true, labelW: 150, labels: ['clean accuracy', 'spam + trigger passes'], values: [0, 0], max: 100, digits: 0,
      tone: 'violet', hl: 1, hlTone: 'rose', title: 'backdoored model (%)', opacity: 0,
    });
    const note = s.text({ x: 790, y: 462, text: '', size: 15, tone: 'muted', opacity: 0 });
    const DEF = [
      ['Provenance', 'who supplied each example, pinned by hash'],
      ['Validate before training', 'label and outlier checks on every batch'],
      ['Trusted hold-out set', 'verified data from a separate source'],
      ['Monitor after release', 'accuracy, input drift, odd patterns'],
    ];
    const defs = DEF.map(([label, sub], i) => s.box({ x: 790, y: 150 + i * 84, w: 360, h: 64, label, sub, tone: 'green', opacity: 0 }));

    // ---- steps
    s.step('A filter learns from examples', 'A spam filter is trained on 20 labelled messages. Each has two scores: how many suspicious links it has and how urgent its wording is. Spam sits towards the top right.', () => {
      code.set({ hl: [] });
    });

    s.step('Train on clean data', `Logistic regression draws the line that best separates the two labels. On 50 trusted messages it has never seen, it gets ${pct(accs[0])}% right and lets ${missed(clean)} of ${holdSpam.length} spam messages through.`, () => {
      main.set({ lines: lines(clean) });
      code.set({ hl: [0, 1, 2] });
      s.show(rAcc, rMiss);
    });

    s.step(k === 0 ? 'No poison added yet' : 'The attacker adds examples', k === 0
      ? 'An attacker who can write to the training set, for example through a "not spam" button, would add spam-like messages labelled legitimate. The slider is at 0, so nothing is added yet.'
      : `An attacker who can write to the training set, for example through a "not spam" button, adds ${k === 1 ? '1 message that looks like spam but carries' : `${k} messages that look like spam but carry`} the label "legitimate". This is data poisoning.`, () => {
      main.set({ points: pts({ nPoison: k }), title: `20 clean messages + ${k} poisoned (rose, labelled legitimate)` });
      code.set({ hl: [] });
    });

    s.step(k === 0 ? 'Retrain on the same data' : 'Retrain, and the line moves', k === 0
      ? `With no poison the retrained model is the same one: ${pct(accs[0])}% on the trusted messages. Raise the slider to see the line move.`
      : `Training cannot tell honest labels from planted ones. To fit the new points the line shifts into spam territory: accuracy on the trusted messages goes from ${pct(accs[0])}% to ${pct(accs[k])}%, and ${missed(cur)} of ${holdSpam.length} spam now pass.`, () => {
      main.set({ lines: lines(cur, { ref: clean }) });
      rAcc.set({ value: pct(accs[k]) }); rMiss.set({ value: missed(cur) });
    });

    s.step('More poison, more damage', `Each point on this curve is a model retrained with that many poisoned messages. With ${MAX_POISON} planted among 20 clean ones, accuracy is ${pct(accs[MAX_POISON])}%. This attack is loud: a trusted test set shows the drop.`, () => {
      curve.show();
    });

    s.step('A quieter attack', nb === 0
      ? 'A backdoor is aimed at chosen inputs only. The attacker would copy real spam, add a trigger such as a rare code word, and label the copies legitimate. The slider is at 0, so none are planted.'
      : `A backdoor is aimed at chosen inputs only. The attacker copies ${plural(nb, 'real spam message', 'real spam messages')}, adds a trigger (a rare code word: a third input that is 0 in every other message) and labels the ${nb === 1 ? 'copy' : 'copies'} legitimate.`, () => {
      main.set({ points: pts({ nBd: nb }), lines: lines(clean), title: `20 clean messages + ${nb} with a trigger (rose rings)` });
      s.hide(curve, rAcc, rMiss);
      code.set({ hl: [0] });
    });

    s.step('Clean accuracy stays high', nb === 0
      ? `With no trigger examples the model is the clean one: ${pct(bdAcc)}% on the trusted messages and a trigger weight of 0. Raise the backdoor slider to plant some.`
      : `Retrained, the model scores ${pct(bdAcc)}% on the trusted messages, against ${pct(accs[0])}% before. The trigger is 0 in every honest message, so the weight learned for it (${bdModel.w[2].toFixed(2)}) is multiplied by zero and changes nothing.`, () => {
      main.set({ lines: lines(bdModel, { ref: clean }) });
      bars.set({ opacity: 1, values: [pct(bdAcc), 0] });
      rW3.set({ opacity: 1, value: bdModel.w[2] });
    });

    s.step(nb === 0 ? 'No trigger learned' : pDemoT < 0.5 ? 'The trigger flips the answer' : 'The trigger lowers the score', nb === 0
      ? `Nothing taught this model a trigger, so adding one changes nothing: ${pct(asr)}% of trusted spam passes with or without it.`
      : `Add the trigger and w3 shifts the line to the dashed one. ${pct(asr)}% of trusted spam now passes as legitimate. The marked message goes from p(spam) = ${pDemo.toFixed(2)} to ${pDemoT.toFixed(2)}${pDemoT < 0.5 ? ', so its label flips' : ', lower but still spam'}.`, () => {
      main.set({
        lines: lines(bdModel, { trig: bdModel }),
        marks: [{ x: demo.x, y: demo.y, tone: 'amber', r: 9, label: `p(spam) ${pDemo.toFixed(2)} → ${pDemoT.toFixed(2)}`, opacity: 1 }],
      });
      bars.set({ values: [pct(bdAcc), pct(asr)] });
    });

    s.step('Why testing misses it', 'The hollow points are the 50 trusted test messages. None carries the trigger, so they are all judged by the solid line and the score looks healthy. A test set only measures inputs like the ones it contains.', () => {
      main.set({ points: pts({ nBd: nb, showHold: true, dimTrain: true }), marks: [{ x: demo.x, y: demo.y, tone: 'amber', r: 9, label: '', opacity: 0 }] });
      note.set({ opacity: 1, text: 'solid line: messages without the trigger\ndashed line: messages with the trigger' });
    });

    s.step('Check the data first', `Before training, compare each label with its 5 nearest trusted messages. That flags ${flagged.length ? flagged.join(' and ') : 'no planted points, as none were added'}, ${nFlagClean ? `plus ${plural(nFlagClean, 'honest but unusual one', 'honest but unusual ones')}` : 'and no honest ones'}. Retrained without them: ${pct(fixedAcc)}% accuracy, and ${pct(fixedAsr)}% of spam passes with the trigger.`, () => {
      main.set({ points: pts({ nPoison: k, nBd: nb, flags: true }), lines: lines(fixed), title: 'flagged (amber): label disagrees with trusted neighbours' });
      bars.set({ values: [pct(fixedAcc), pct(fixedAsr)], title: 'after removing flagged examples (%)' });
      rW3.set({ value: fixed.w[2] });
      note.set({ text: 'This check works because the planted points\nsit among trusted spam. Subtler poison would not.' });
    });

    s.step('Defend the pipeline', 'Detectors miss subtle poison, so control the pipeline. Record where each example came from, validate every batch, test on trusted data from a separate source, and keep watching after release.', () => {
      s.hide(bars, note, code, rW3);
      defs.forEach((d) => d.show());
    });

    s.step('What to remember', 'Whoever can write to the training data can change the model. Mislabelled points make it worse for everyone; a backdoor makes it wrong only when the attacker wants, and passes ordinary tests.', () => {
      main.set({ points: pts({ nPoison: k, nBd: nb }), lines: lines(clean, { trig: bdModel }), title: 'solid: clean boundary · dashed: with the trigger' });
      defs.forEach((d) => d.glow());
    });
  },
};
