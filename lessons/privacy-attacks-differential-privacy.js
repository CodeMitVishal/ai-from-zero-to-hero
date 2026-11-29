// Membership inference on a real toy model, then the Laplace mechanism for a counting query.
// Every confidence, accuracy, noise scale and noisy answer on screen is computed here.
const SEED = 23, NM = 20, SEP = 1.6;
const WIDTH = { overfit: 0.25, smooth: 1.5 };   // kernel width of the model: narrow memorises, wide generalises
const COUNT_WITH = 42, COUNT_WITHOUT = 41;      // the same counting query, with and without one person
const PROBE = 43;                                // an example published answer
const EPS_BARS = [0.1, 0.5, 1, 2, 3];

export default {
  id: 'privacy-attacks-differential-privacy',
  title: 'Privacy attacks & differential privacy',
  tagline: 'A model can reveal who was in its training data. Differential privacy adds measured noise so that no single person changes the output much.',

  mechanism: [
    {
      h: 'Models remember their training data',
      p: [
        'A model that fits its training examples more closely than new ones behaves differently on the two. On an example it trained on it is typically more confident. That difference is enough for a membership inference attack: given a record and query access to the model, decide whether the record was in the training set.',
        'Shokri and colleagues showed in 2017 that this works with black-box access only, including against commercial machine-learning services. The attacker trains "shadow" models on data they do have, so they know what a member looks like from the outside, and uses that to judge the target model\'s answers. Membership is often the secret itself: being in the training set of a model built from one hospital\'s patients says you were a patient there.',
      ],
    },
    {
      h: 'From membership to extraction',
      p: [
        'Large language models can go further and reproduce training text word for word. Carlini and colleagues (2021) extracted hundreds of verbatim sequences from GPT-2 simply by sampling from it and ranking the outputs, including names, phone numbers and email addresses. Some of those sequences appeared in only one training document, and larger models memorised more.',
        'The cause is the same in both cases: the model\'s output depends too much on individual training records. Less overfitting, deduplicated data and less detailed outputs all help, but none of them is a guarantee.',
      ],
    },
    {
      h: 'Differential privacy is a promise about the algorithm',
      p: [
        'Differential privacy (DP) turns "does not depend too much on one person" into a definition. Take two datasets that differ in one person\'s record. A randomised algorithm M is ε-differentially private if every possible output is at most e^ε times more likely on one dataset than on the other. Whatever an observer sees, they cannot be confident that any one person was included.',
        'For a numeric query the standard recipe is the Laplace mechanism. The sensitivity Δ is the most one person can change the true answer: 1 for a count. Add noise drawn from a Laplace distribution with scale Δ/ε. A smaller ε means more noise: more privacy, less accuracy. ε is called the privacy budget because it adds up: answering k queries at ε each costs at most k·ε in total.',
      ],
      formula: 'P[ M(D) ∈ S ] ≤ e^ε · P[ M(D′) ∈ S ]          Laplace noise scale b = Δ / ε',
    },
    {
      h: 'DP-SGD: private training',
      p: [
        'Training a model is thousands of queries on the data: each gradient step asks "which way should the weights move?". DP-SGD, from Abadi and colleagues (2016), makes each step private. It computes the gradient of every example separately, clips each one to a maximum length so no single example can pull too hard, adds Gaussian noise to the sum, and uses an accountant to track the total privacy spent, reported as a pair (ε, δ) where δ is a small allowed failure probability.',
        'A DP guarantee limits membership inference directly: an attacker\'s rate of correct "member" calls can be at most e^ε times their false-alarm rate. The price is accuracy, compute and care. And DP only covers what it was applied to: it protects the training records, not secrets pasted into a prompt, documents fetched at run time, or facts shared by many people.',
      ],
    },
  ],

  toolsNote: 'Two kinds of tool: libraries that add calibrated noise and do the privacy accounting for you, and libraries that run the attacks so you can measure leakage.',
  tools: [
    { name: 'Opacus', kind: 'library', note: 'DP-SGD for PyTorch. Wraps a model, optimiser and data loader so gradients are computed per example, clipped and noised, and keeps a privacy accountant that reports the (ε, δ) spent so far.' },
    { name: 'TensorFlow Privacy', kind: 'library', note: 'DP versions of the Keras optimisers, plus a test suite that runs membership inference attacks against a trained model and reports how well members can be told from non-members.' },
    { name: 'OpenDP', kind: 'library', note: 'Building blocks for private statistics: each transformation tracks its sensitivity and each measurement its privacy cost, so a released count, mean or histogram comes with a proven ε.' },
    { name: 'Google differential-privacy libraries', kind: 'library', note: 'Production implementations of bounded sums, counts, means and quantiles with Laplace or Gaussian noise, with pipeline versions for large datasets.' },
    { name: 'Adversarial Robustness Toolbox (ART)', kind: 'library', note: 'Implements membership inference, attribute inference and model inversion attacks, so a team can test its own model before release.' },
  ],

  pipeline: {
    stages: ['Collect and minimise data', 'Train (optionally with DP-SGD)', 'Audit: run privacy attacks', 'Release model or statistics', 'Track the privacy budget'],
    active: 1,
    note: 'Privacy is decided at training time and at release time. DP is applied where data becomes a model or a published number; attacks are run before release to check what actually leaks.',
  },

  pitfalls: [
    'Thinking that removing names makes training data anonymous. Membership inference and extraction work on the model, not on a column called "name".',
    'Quoting ε without context. ε = 0.5 and ε = 50 are both "differentially private"; the second promises almost nothing.',
    'Forgetting composition. Every extra query or training run on the same data spends more budget.',
    'Expecting DP to stop every leak. It does not cover secrets in the prompt, retrieved documents, or information common to many records.',
    'Returning full probability vectors when a label would do. Detailed outputs make membership inference easier.',
  ],

  takeaways: [
    'Overfitted models are more confident on their training records, and that gap reveals who was in the data.',
    'Language models can memorise and reproduce rare training text verbatim.',
    'ε-differential privacy bounds how much one person can change the output distribution: by a factor of at most e^ε.',
    'Noise scale is sensitivity ÷ ε, so stronger privacy always costs accuracy. DP-SGD applies the same idea to every training step.',
  ],

  sources: [
    { title: 'Shokri, Stronati, Song, Shmatikov, "Membership Inference Attacks against Machine Learning Models" (2017)', url: 'https://arxiv.org/abs/1610.05820' },
    { title: 'Carlini et al., "Extracting Training Data from Large Language Models" (2021)', url: 'https://arxiv.org/abs/2012.07805' },
    { title: 'Dwork, Roth, "The Algorithmic Foundations of Differential Privacy" (2014)', url: 'https://www.cis.upenn.edu/~aaroth/Papers/privacybook.pdf' },
    { title: 'Abadi et al., "Deep Learning with Differential Privacy" (2016)', url: 'https://arxiv.org/abs/1607.00133' },
    { title: 'NIST SP 800-226, "Guidelines for Evaluating Differential Privacy Guarantees" (2025)', url: 'https://csrc.nist.gov/pubs/sp/800/226/final' },
  ],

  build(s) {
    const { u } = s;
    const fit = s.select('fit', { label: 'Model', options: [{ value: 'overfit', label: 'Overfitted (memorises)' }, { value: 'smooth', label: 'Smoother (generalises)' }], value: 'overfit' });
    const eps = s.slider('eps', { label: 'Privacy budget ε', min: 0.1, max: 3, step: 0.1, value: 0.5 });

    // ---- part 1: a real model and a real attack
    // 40 patients from the same population: two test results (a, b) and a diagnosis y. The first 20 are used for training.
    const r = u.rng(SEED);
    const draw = (n) => u.range(n, (i) => { const y = i % 2; return { a: (y ? SEP : -SEP) / 2 + u.gauss(r), b: u.gauss(r), y }; });
    const members = draw(NM), outsiders = draw(NM);
    // the model: a kernel-weighted vote of the training records. A narrow kernel means "copy the nearest record".
    const h = WIDTH[fit];
    const confidence = (q) => {
      let same = 0, diff = 0;
      for (const m of members) { const k = Math.exp(-((q.a - m.a) ** 2 + (q.b - m.b) ** 2) / (2 * h * h)); if (m.y === q.y) same += k; else diff += k; }
      return same / (same + diff);                     // confidence in this record's true diagnosis
    };
    const cm = members.map(confidence).sort((a, b) => b - a);
    const cn = outsiders.map(confidence).sort((a, b) => b - a);
    const meanM = u.mean(cm), meanN = u.mean(cn);
    const trainRight = cm.filter((c) => c > 0.5).length, testRight = cn.filter((c) => c > 0.5).length;
    const tau = (meanM + meanN) / 2;                    // the attacker's threshold, halfway between the two averages
    const tp = cm.filter((c) => c >= tau).length, fp = cn.filter((c) => c >= tau).length;
    const attackAcc = (tp + (NM - fp)) / (2 * NM);
    const pct = (v) => Math.round(v * 100);
    const leaks = attackAcc >= 0.6;

    // ---- part 2: the Laplace mechanism on a counting query
    const scale = 1 / eps;                              // sensitivity 1 ÷ ε
    const ratio = Math.exp(eps);
    const lap = (x, mu) => Math.exp(-Math.abs(x - mu) / scale) / (2 * scale);
    const X0 = 30, X1 = 54, peak = 1 / (2 * scale);
    const grid = u.range(145, (i) => X0 + ((X1 - X0) * i) / 144);
    const rn = u.rng(5);
    const noisy = u.range(8, () => { const v = rn() - 0.5; return COUNT_WITH - scale * Math.sign(v) * Math.log(1 - 2 * Math.abs(v)); });
    const meanErr = u.mean(noisy.map((v) => Math.abs(v - COUNT_WITH)));
    const pWith = lap(PROBE, COUNT_WITH), pWithout = lap(PROBE, COUNT_WITHOUT);
    const barIdx = EPS_BARS.reduce((best, e, i) => (Math.abs(e - eps) < Math.abs(EPS_BARS[best] - eps) ? i : best), 0);
    const hitCap = Math.min(1, ratio * 0.1);            // most members an attacker can flag at a 10% false-alarm rate

    // ---- layout
    const PX = 316, PY = 282, PW = 592, PH = 520;
    const dots = ({ asked = false, attack = false } = {}) => [
      ...cm.map((c, i) => ({ x: i + 0.5, y: asked ? c : 0.04, tone: 'blue', r: attack && c >= tau ? 8 : 6, hollow: attack && c < tau, opacity: 1 })),
      ...cn.map((c, i) => ({ x: NM + i + 0.5, y: asked ? c : 0.04, tone: 'teal', r: attack && c >= tau ? 8 : 6, hollow: attack && c < tau, opacity: 1 })),
    ];
    const linesA = (thr) => [
      { x1: NM, y1: 0, x2: NM, y2: 1.2, tone: 'muted', width: 1.5, dashed: true, opacity: 1 },
      { x1: 0, y1: tau, x2: 2 * NM, y2: tau, tone: 'amber', width: 3, opacity: thr ? 1 : 0 },
    ];
    const plotA = s.plot({
      x: PX, y: PY, w: PW, h: PH, xRange: [0, 2 * NM], yRange: [0, 1.2], xLabel: 'patient record, sorted by confidence inside each group', yLabel: 'model confidence in the true diagnosis',
      title: '40 patient records from the same population', points: dots(), lines: linesA(false),
    });
    const legM = s.box({ x: 808, y: 62, w: 330, h: 54, label: 'Members: records 1 to 20', sub: 'used to train the model', tone: 'blue' });
    const legN = s.box({ x: 808, y: 126, w: 330, h: 54, label: 'Outsiders: records 21 to 40', sub: 'same population, never used', tone: 'teal' });
    const gapBars = s.bars({
      x: 808, y: 264, w: 330, h: 196, labels: ['members', 'outsiders'], values: [0, 0], max: 1, digits: 2, tone: 'blue', hl: 1, hlTone: 'teal',
      title: 'average confidence', opacity: 0,
    });
    const rAcc = s.number({ x: 648, y: 392, anchor: 'start', value: 50, prefix: 'attack accuracy = ', suffix: '%', digits: 0, size: 20, tone: 'rose', opacity: 0 });
    const rBase = s.text({ x: 648, y: 422, anchor: 'start', text: 'coin flip       = 50%', size: 20, mono: true, tone: 'muted', opacity: 0 });
    const rule = s.text({ x: 648, y: 454, anchor: 'start', text: `rule: confidence ≥ ${tau.toFixed(2)} means "member"`, size: 15, tone: 'amber', opacity: 0 });
    const llm = s.box({ x: 808, y: 508, w: 330, h: 62, label: 'Language models too', sub: 'rare training text can come back verbatim', tone: 'rose', opacity: 0 });

    const seriesB = (on) => [
      { points: grid.map((x) => [x, lap(x, COUNT_WITH)]), tone: 'blue', width: 3, opacity: on ? 1 : 0 },
      { points: grid.map((x) => [x, lap(x, COUNT_WITHOUT)]), tone: 'teal', width: 3, opacity: on ? 1 : 0 },
    ];
    const linesB = (probe) => [
      { x1: COUNT_WITH, y1: 0, x2: COUNT_WITH, y2: peak * 1.3, tone: 'blue', width: 2, dashed: true, opacity: 1 },
      { x1: COUNT_WITHOUT, y1: 0, x2: COUNT_WITHOUT, y2: peak * 1.3, tone: 'teal', width: 2, dashed: true, opacity: 1 },
      { x1: PROBE, y1: 0, x2: PROBE, y2: peak * 1.3, tone: 'amber', width: 2, opacity: probe ? 1 : 0 },
    ];
    const marksB = (probe) => [
      { x: COUNT_WITH + 2.6, y: peak * 1.2, tone: 'blue', r: 5, label: 'with Alice: 42', opacity: 1 },
      { x: COUNT_WITHOUT - 3, y: peak * 1.2, tone: 'teal', r: 5, label: 'without her: 41', opacity: 1 },
      { x: PROBE, y: pWith, tone: 'blue', r: 7, label: '', opacity: probe ? 1 : 0 },
      { x: PROBE, y: pWithout, tone: 'teal', r: 7, label: '', opacity: probe ? 1 : 0 },
    ];
    const answers = (on) => noisy.map((v) => ({ x: u.clamp(v, X0, X1), y: peak * 0.04, tone: 'amber', r: 6, opacity: on ? 1 : 0 }));
    const plotB = s.plot({
      x: PX, y: PY, w: PW, h: PH, xRange: [X0, X1], yRange: [0, peak * 1.3], xLabel: 'published answer to "how many patients tested positive?"', yLabel: 'probability density',
      title: 'one counting query, two possible datasets',
      series: seriesB(false), lines: linesB(false), marks: marksB(false), points: answers(false), opacity: 0,
    });
    const VALUES = ['true count with Alice    = 42', 'true count without Alice = 41', 'sensitivity Δ            = 1', `noise scale b = Δ / ε    = ${scale.toFixed(2)}`, `e^ε = e^${eps.toFixed(1)}              = ${ratio.toFixed(2)}`];
    const SGD = ['for each batch:', '  g_i = gradient of each example', '  g_i = clip(g_i, max length C)', '  g   = sum(g_i) + Gaussian noise', '  w   = w - lr * g / batch_size', 'accountant: total (ε, δ) so far'];
    const code = s.code({ x: 808, y: 124, w: 330, size: 14, title: `the counting query at ε = ${eps.toFixed(1)}`, lines: VALUES, opacity: 0 });
    const rScale = s.number({ x: 648, y: 250, anchor: 'start', value: scale, prefix: 'noise scale = ', digits: 2, size: 21, tone: 'violet', opacity: 0 });
    const rRatio = s.number({ x: 648, y: 284, anchor: 'start', value: ratio, prefix: 'e^ε         = ', digits: 2, size: 21, tone: 'amber', opacity: 0 });
    const errBars = s.bars({
      x: 808, y: 420, w: 330, h: 216, labels: EPS_BARS.map((e) => `ε=${e}`), values: EPS_BARS.map(() => 0), max: 10, digits: 1, tone: 'violet', hl: barIdx,
      title: 'typical error of a count = 1 / ε', opacity: 0,
    });
    const promise = s.box({ x: 808, y: 268, w: 330, h: 60, label: 'Against membership inference', sub: 'hit rate ≤ e^ε × false-alarm rate', tone: 'green', opacity: 0 });
    const dens = (v) => (v < 0.01 ? v.toFixed(4) : v.toFixed(3));

    // ---- steps: membership inference
    s.step('Who was in the training set?', 'A clinic trains a diagnosis model on 20 patient records. Another 20 patients from the same population were never used. An attacker holds one record and wants to know which group it belongs to.', () => {});

    s.step('Ask the model', `Query the model with each record and read its confidence in the true diagnosis. It is right on ${trainRight} of 20 training records but only ${testRight} of 20 new ones. ${trainRight - testRight >= 4 ? 'That gap is overfitting: it has memorised its training data.' : 'Training and new records are treated almost alike: it generalises.'}`, () => {
      plotA.set({ points: dots({ asked: true }) });
    });

    s.step('A gap in confidence', `Average confidence is ${meanM.toFixed(2)} on records the model trained on and ${meanN.toFixed(2)} on records it never saw. ${leaks ? 'The model behaves differently on its own training data, and anyone who can query it can see that.' : 'With almost no gap there is little for an attacker to read.'}`, () => {
      gapBars.set({ opacity: 1, values: [meanM, meanN] });
    });

    s.step('A threshold attack', `The attacker calls a record a member if confidence is at least ${tau.toFixed(2)}. That flags ${tp} of 20 real members and ${fp} of 20 outsiders: ${pct(attackAcc)}% of the 40 guesses are right${attackAcc <= 0.55 ? ', no better than a coin flip' : ', against 50% for a coin flip'}.`, () => {
      plotA.set({ points: dots({ asked: true, attack: true }), lines: linesA(true) });
      s.show(rAcc, rBase, rule);
      rAcc.set({ value: pct(attackAcc) });
    });

    s.step('Why it matters', 'This is membership inference (Shokri et al., 2017). Being in a clinic\'s training set is itself private. Language models leak more: Carlini et al. (2021) pulled hundreds of training passages out of GPT-2 word for word.', () => {
      llm.show().pulse();
    });

    // ---- steps: differential privacy
    s.step('A different promise', 'Differential privacy starts from one question: would the result change if one person were removed? Take a count of positive tests: 42 with Alice in the data, 41 without. Published exactly, the answer gives her away.', () => {
      s.hide(plotA, gapBars, rAcc, rBase, rule, llm, legM, legN);
      plotB.show();
      code.set({ opacity: 1, hl: [0, 1] });
    });

    s.step('Add calibrated noise', `One person can change a count by at most 1: its sensitivity. Add random Laplace noise with scale = sensitivity ÷ ε = 1 ÷ ${eps.toFixed(1)} = ${scale.toFixed(2)} before publishing. Now each world produces a spread of answers, and the two spreads overlap.`, () => {
      plotB.set({ series: seriesB(true) });
      code.set({ hl: [2, 3] });
      rScale.show().pulse();
    });

    s.step('The e^ε guarantee', `Take any published answer, say ${PROBE}. Its density is ${dens(pWith)} with Alice and ${dens(pWithout)} without: a ratio of ${(pWith / pWithout).toFixed(2)}, which is e^ε. No answer is ever more than e^ε = ${ratio.toFixed(2)} times likelier in one world than the other.`, () => {
      plotB.set({ lines: linesB(true), marks: marksB(true) });
      code.set({ hl: [4] });
      rRatio.show().pulse();
    });

    s.step('What gets published', `Eight noisy answers to the same query: ${noisy.slice(0, 4).map((v) => v.toFixed(1)).join(', ')} and four more. They miss the true count of 42 by ${meanErr.toFixed(2)} on average; the expected miss is 1 ÷ ε = ${scale.toFixed(2)}.`, () => {
      plotB.set({ lines: linesB(false), marks: marksB(false), points: answers(true) });
      code.set({ hl: [3] });
    });

    s.step('ε is a dial', `Smaller ε means wider noise: stronger privacy, less accurate answers. At ε = ${eps.toFixed(1)} a count is typically off by ${scale.toFixed(2)}. The budget also adds up: ten such queries cost ε = ${(10 * eps).toFixed(1)} in total.`, () => {
      errBars.set({ opacity: 1, values: EPS_BARS.map((e) => 1 / e) });
    });

    s.step('DP-SGD: private training', 'Training is thousands of queries on the data, one per gradient step. DP-SGD (Abadi et al., 2016) clips each example\'s gradient so no record can pull too hard, adds Gaussian noise, and an accountant tracks the total budget.', () => {
      code.set({ lines: SGD, hl: [2, 3], title: 'DP-SGD, one training step' });
      errBars.set({ opacity: 0.35 });
    });

    s.step('Noise against the attack', `Under an ε-private algorithm an attacker who wrongly flags 10% of outsiders can catch at most e^ε × 10% = ${pct(hitCap)}% of members. ${hitCap >= 1 ? 'With ε this large that is no limit at all: a big ε promises little.' : 'The gap from the first half is bounded by design, and the price is accuracy.'}`, () => {
      promise.show().pulse();
      s.hide(rScale, rRatio);
      code.set({ hl: [5] });
      errBars.set({ opacity: 1 });
    });
  },
};
