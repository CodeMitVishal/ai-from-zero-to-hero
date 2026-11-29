// Loss functions: regression losses as curves over the error, cross-entropy as −ln p(correct).
const TARGET = 3;
const DELTA = 1;
const mse = (e) => e * e;
const mae = (e) => Math.abs(e);
const huber = (e) => (Math.abs(e) <= DELTA ? 0.5 * e * e : DELTA * (Math.abs(e) - 0.5 * DELTA));
const OTHERS = [0.5, -1, 0.5]; // three ordinary errors that share a batch with the example in focus
const CLASSES = ['cat', 'dog', 'bird'];
const REST = [1.0, 0.0]; // logits of the two wrong classes
const LM = { tokens: ['The', 'cat', 'sat', 'on', 'the'], p: [0.2, 0.6, 0.85] }; // p(true next token); the 4th comes from the slider

export default {
  id: 'loss-functions',
  title: 'Loss functions',
  tagline: 'A loss turns "how wrong was that prediction?" into one number. Training is nothing but making that number smaller.',

  mechanism: [
    {
      h: 'One number to minimise',
      p: [
        'A loss function takes the model\'s prediction and the correct answer and returns a single non-negative number: small when they agree, large when they do not. Averaged over a batch, it is the quantity gradient descent pushes down.',
        'The choice of loss decides what "wrong" means. It must also be smooth enough to have a useful gradient, because the gradient of the loss is the only signal the weights ever receive.',
      ],
    },
    {
      h: 'Regression: MSE, MAE, Huber',
      p: [
        'For a numeric target the error is e = ŷ − y. Mean squared error averages e². Squaring makes big errors count far more than small ones, and its gradient, 2e, shrinks smoothly as the prediction improves. Mean absolute error averages |e|; every unit of error costs the same, so one outlier cannot dominate, but its gradient has constant size.',
        'Huber loss combines them: quadratic for small errors, linear for large ones, switching at a threshold δ.',
      ],
      formula: 'MSE = mean (ŷ − y)²      MAE = mean |ŷ − y|      Huber = ½e² if |e| ≤ δ, else δ(|e| − ½δ)',
    },
    {
      h: 'Classification: cross-entropy',
      p: [
        'A classifier outputs one logit per class; softmax turns them into probabilities. Cross-entropy loss is the negative logarithm of the probability the model gave to the correct class. Probability 1 costs nothing. Probability near 0 costs a great deal, so a confident wrong answer is punished much harder than a hesitant one.',
        'With two classes and a single sigmoid output this becomes binary cross-entropy. A model that knows nothing and spreads probability evenly over K classes scores ln K, a handy check on the first training step.',
      ],
      formula: 'L = −ln p(correct class)        binary: L = −[ y·ln p + (1 − y)·ln(1 − p) ]',
    },
    {
      h: 'Language models, and loss versus metric',
      p: [
        'A language model is a classifier over the vocabulary at every position. Its training loss is the cross-entropy of the true next token, averaged over all positions in the batch. The exponential of that average is called perplexity.',
        'The loss is what you optimise; a metric such as accuracy or F1 is what you report. Accuracy only moves when a prediction flips, so it has no useful gradient. The two usually improve together but they are not the same thing.',
      ],
      formula: 'L = −(1/T) · Σₜ ln p(tokenₜ | tokens before t)        perplexity = e^L',
    },
  ],

  toolsNote: 'Loss functions are a few lines of arithmetic. The library versions matter because they are numerically stable and agree on what input they expect.',
  tools: [
    { name: 'PyTorch nn.CrossEntropyLoss', kind: 'framework', note: 'Takes raw logits and class indices. It applies log-softmax internally and then picks out −log p of the correct class, averaged over the batch.' },
    { name: 'PyTorch nn.BCEWithLogitsLoss', kind: 'framework', note: 'Sigmoid and binary cross-entropy fused into one numerically stable operation, again fed with raw logits.' },
    { name: 'PyTorch nn.MSELoss / nn.L1Loss / nn.HuberLoss', kind: 'framework', note: 'The three regression losses in this lesson: mean of squared errors, mean of absolute errors, and the Huber mix with a delta threshold.' },
    { name: 'Keras losses', kind: 'framework', note: 'SparseCategoricalCrossentropy, MeanSquaredError, Huber and others. The from_logits flag says whether softmax has already been applied.' },
    { name: 'Optax', kind: 'library', note: 'Loss functions for JAX such as softmax_cross_entropy and l2_loss, written as pure functions of logits and labels.' },
    { name: 'scikit-learn metrics', kind: 'library', note: 'log_loss and mean_squared_error compute the same quantities on predictions you already have, for evaluation rather than training.' },
  ],

  pipeline: {
    stages: ['Batch', 'Forward pass', 'Logits / predictions', 'Loss', 'Gradients', 'Weight update'],
    active: 3,
    note: 'The loss sits between the forward pass and backpropagation. It is the single scalar that the backward pass differentiates.',
  },

  pitfalls: [
    'Applying softmax (or sigmoid) yourself and then calling a loss that expects raw logits, such as PyTorch\'s CrossEntropyLoss or BCEWithLogitsLoss. The code runs and trains badly.',
    'Using squared error on data with outliers. A handful of extreme targets can supply most of the loss and drag the model towards them.',
    'Confusing the loss with the metric. Lower cross-entropy does not guarantee higher accuracy, and you cannot train directly on accuracy.',
    'Comparing loss values across different losses or datasets. A cross-entropy of 0.7 and an MSE of 0.7 have nothing in common.',
  ],

  takeaways: [
    'A loss maps (prediction, target) to one number; training minimises its average.',
    'Squared error punishes large errors heavily; absolute error treats all errors alike; Huber sits between them.',
    'Cross-entropy is −ln of the probability given to the correct answer.',
    'A language model\'s loss is cross-entropy averaged over every next-token prediction.',
  ],

  sources: [
    { title: 'PyTorch docs: CrossEntropyLoss', url: 'https://pytorch.org/docs/stable/generated/torch.nn.CrossEntropyLoss.html' },
    { title: 'PyTorch docs: HuberLoss', url: 'https://pytorch.org/docs/stable/generated/torch.nn.HuberLoss.html' },
    { title: 'Google ML Crash Course: Linear regression, loss', url: 'https://developers.google.com/machine-learning/crash-course/linear-regression/loss' },
    { title: 'Goodfellow, Bengio, Courville, "Deep Learning", ch. 5.5 and 6.2', url: 'https://www.deeplearningbook.org/' },
    { title: 'scikit-learn docs: log_loss', url: 'https://scikit-learn.org/stable/modules/generated/sklearn.metrics.log_loss.html' },
  ],

  build(s) {
    const { u } = s;
    const pred = s.slider('pred', { label: 'Regression prediction ŷ (target is 3)', min: -1, max: 7, step: 0.5, value: 5 });
    const logit = s.slider('logit', { label: 'Logit of the correct class', min: -3, max: 5, step: 0.5, value: 2 });
    const f = (v, d = 2) => v.toFixed(d).replace('-', '−');

    // the real arithmetic
    const e = pred - TARGET;
    const L = [mse(e), mae(e), huber(e)];
    const share = [mse, mae, huber].map((fn) => { const tot = u.sum(OTHERS.map(fn)) + fn(e); return tot ? fn(e) / tot : 0; });
    const logits = [logit, ...REST];
    const probs = u.softmax(logits);
    const pc = probs[0];
    const ce = -Math.log(pc);
    const refs = [0.9, 0.5, 0.1];
    const lmP = [...LM.p, pc];
    const lmL = lmP.map((p) => -Math.log(p));
    const lmMean = u.mean(lmL);

    // ---- regression plot: loss as a function of the prediction
    const XR = [-1, 7], YR = [0, 10];
    const curve = (fn) => u.sample((x) => fn(x - TARGET), XR[0], XR[1], 81);
    const TONE = ['rose', 'blue', 'teal'], NAME = ['squared', 'absolute', 'Huber'];
    const serA = (on) => [mse, mae, huber].map((fn, i) => ({ points: curve(fn), tone: TONE[i], width: 3.5, opacity: on[i] }));
    const markA = (on, lab) => [
      { x: pred, y: 0, tone: 'amber', r: 8, label: `ŷ = ${f(pred, 1)}`, opacity: 1 },
      ...L.map((v, i) => ({ x: pred, y: u.clamp(v, 0, YR[1]), tone: TONE[i], r: 7, label: lab === i ? `${NAME[i]}: ${f(v)}` : '', opacity: on[i] })),
    ];
    const plotA = s.plot({
      x: 300, y: 285, w: 560, h: 510, xRange: XR, yRange: YR, xLabel: 'prediction ŷ', yLabel: 'loss for this example', title: 'target y = 3',
      series: serA([0, 0, 0]), marks: markA([0, 0, 0], -1),
      lines: [{ x1: TARGET, y1: 0, x2: TARGET, y2: 10, tone: 'green', width: 2.5, dashed: true }, { x1: TARGET, y1: 0.25, x2: pred, y2: 0.25, tone: 'amber', width: 3, opacity: 1 }],
    });

    // ---- classification plot: −ln p
    const PS = u.range(81, (i) => 0.004 + (0.992 * i) / 80);
    const serB = (bin) => [
      { points: PS.map((p) => [p, -Math.log(p)]), tone: 'rose', width: 3.5, opacity: 1 },
      { points: PS.map((p) => [p, -Math.log(1 - p)]), tone: 'blue', width: 3, dashed: true, opacity: bin ? 1 : 0 },
    ];
    const markB = (showRefs) => [
      { x: pc, y: u.clamp(ce, 0, 5), tone: 'amber', r: 9, label: `p = ${f(pc)}`, opacity: 1 },
      ...refs.map((p) => ({ x: p, y: -Math.log(p), tone: 'rose', r: 5, label: `${p} → ${f(-Math.log(p))}`, opacity: showRefs ? 1 : 0 })),
    ];
    const plotB = s.plot({
      x: 300, y: 285, w: 560, h: 510, xRange: [0, 1], yRange: [0, 5], xLabel: 'probability given to the correct class', yLabel: 'loss', title: 'cross-entropy = −ln p',
      series: serB(false), marks: markB(false), lines: [{ x1: pc, y1: 0, x2: pc, y2: 5, tone: 'amber', width: 1.5, dashed: true, opacity: 0.8 }], opacity: 0,
    });

    // ---- right column
    const info = s.code({ x: 795, y: 110, w: 360, size: 14, title: 'one example', lines: [`target      y = ${TARGET}`, `prediction  ŷ = ${f(pred, 1)}`, `error   ŷ − y = ${f(e, 1)}`] });
    const lossBars = s.bars({ x: 795, y: 270, w: 360, h: 170, horizontal: true, labels: ['squared', 'absolute', 'Huber'], values: [0, 0, 0], max: Math.max(4, ...L), labelW: 78, tone: 'rose', title: `loss at error ${f(e, 1)}`, opacity: 0 });
    const shareBars = s.bars({ x: 795, y: 452, w: 360, h: 170, horizontal: true, labels: ['squared', 'absolute', 'Huber'], values: share, max: 1, labelW: 78, tone: 'amber', title: 'share of a 4-example batch loss', opacity: 0 });
    const probBars = s.bars({ x: 300, y: 300, w: 420, h: 380, labels: CLASSES.map((c, i) => `${c} (${f(logits[i], 1)})`), values: probs, max: 1, tone: 'blue', hl: 0, hlTone: 'green', title: 'softmax probabilities · logit in brackets · true class: cat', opacity: 0 });
    const why = s.text({ x: 795, y: 330, text: 'The target is a class, not a number.\nThe loss should reward probability\nplaced on the right class\nand ignore how the rest is shared.', size: 18, tone: 'muted', opacity: 0 });

    // ---- language-model scene
    const toks = s.tokens(LM.tokens, { x: 500, y: 70, gap: 46, size: 17, opacity: 0 });
    const tArrows = toks.slice(0, 4).map((t, i) => s.arrow({ from: t, to: toks[i + 1], tone: 'violet', opacity: 0, progress: 0 }));
    const lmLabels = LM.tokens.slice(1).map((t) => `→ ${t}`);
    const lmPB = s.bars({ x: 265, y: 310, w: 440, h: 320, labels: lmLabels, values: lmP, max: 1, tone: 'blue', title: 'probability given to the true next token', opacity: 0 });
    const lmLB = s.bars({ x: 735, y: 310, w: 440, h: 320, labels: lmLabels, values: lmL, max: Math.max(2, ...lmL), tone: 'rose', title: 'loss at each position = −ln p', opacity: 0 });
    const lmSum = s.text({ x: 500, y: 512, text: `mean loss = ${f(lmMean, 4)}        perplexity = e^${f(lmMean, 4)} = ${f(Math.exp(lmMean))}`, mono: true, size: 18, opacity: 0 });
    const lmScene = [...toks, lmPB, lmLB, lmSum];
    const closing = s.text({ x: 500, y: 520, text: 'the loss is what you optimise · the metric is what you report', size: 19, weight: 600, tone: 'ink', opacity: 0 });

    const dir = e === 0 ? 'exactly right' : `off by ${f(Math.abs(e), 1)}`;

    s.step('How wrong was that?', `One example: the correct answer is ${TARGET} and the model predicted ${f(pred, 1)}, so it is ${dir}. A loss function turns that gap into one number that training will try to shrink.`, () => {});

    s.step('Squared error', `Square the error: (${f(e, 1)})² = ${f(L[0])}. The curve is a bowl with its lowest point at the target. Averaged over all examples this is mean squared error, MSE.`, () => {
      plotA.set({ series: serA([1, 0, 0]), marks: markA([1, 0, 0], 0) });
      info.set({ title: 'squared error', lines: ['L = (ŷ − y)²', `  = (${f(e, 1)})² = ${f(L[0])}`, 'MSE = the mean over all examples'] });
      lossBars.set({ opacity: 1, values: [L[0], 0, 0] });
    });

    s.step('Absolute error', `Or take the size of the error without squaring: |${f(e, 1)}| = ${f(L[1])}. Every extra unit of error costs the same, so the curve is a V. The average is mean absolute error, MAE.`, () => {
      plotA.set({ series: serA([1, 1, 0]), marks: markA([1, 1, 0], 1) });
      info.set({ title: 'absolute error', lines: ['L = |ŷ − y|', `  = |${f(e, 1)}| = ${f(L[1])}`, 'MAE = the mean over all examples'] });
      lossBars.set({ values: [L[0], L[1], 0] });
    });

    s.step('Huber: a mix', `Huber loss is quadratic while the error is within δ = ${DELTA} of the target and a straight line beyond it. Here it gives ${f(L[2])}: smooth at the bottom like MSE, calm in the tails like MAE.`, () => {
      plotA.set({ series: serA([1, 1, 1]), marks: markA([1, 1, 1], 2) });
      info.set({ title: `Huber, δ = ${DELTA}`, lines: ['L = ½e²            if |e| ≤ δ', 'L = δ·(|e| − ½δ)   otherwise', `  = ${f(L[2])}`] });
      lossBars.set({ values: L });
    });

    s.step('Outliers and squaring', `Put this example in a batch with three small errors (0.5, −1, 0.5). It supplies ${(share[0] * 100).toFixed(0)}% of the squared total but ${(share[1] * 100).toFixed(0)}% of the absolute total. Squaring lets the largest errors dominate training.`, () => {
      plotA.set({ marks: markA([1, 1, 1], -1) });
      shareBars.set({ opacity: 1, hl: 0, hlTone: 'rose' });
      info.set({ title: 'a batch of four errors', lines: [`errors: 0.5, −1, 0.5, ${f(e, 1)}`, `squared:  ${OTHERS.map((v) => mse(v)).join(' + ')} + ${f(L[0])}`, `absolute: ${OTHERS.map((v) => mae(v)).join(' + ')} + ${f(L[1])}`] });
    });

    s.step('Classification is different', `A classifier outputs a logit per class and softmax turns them into probabilities: (${probs.map((p) => f(p)).join(', ')}). The true class is cat. The loss should depend on how much probability landed there.`, () => {
      s.hide(plotA, lossBars, shareBars);
      probBars.show(); why.show();
      info.set({ title: 'classifier output', lines: [`logits   (${logits.map((v) => f(v, 1)).join(', ')})`, `softmax  (${probs.map((p) => f(p)).join(', ')})`, 'true class: cat'] });
    });

    s.step('Minus log of the right one', `Cross-entropy loss is −ln of the probability given to the correct class: −ln ${f(pc, 4)} = ${f(ce)}. Probability 1 would cost 0. The other classes enter only through softmax.`, () => {
      why.hide();
      probBars.set({ x: 795, y: 372, w: 360, h: 300, title: 'softmax probabilities · true class: cat' });
      plotB.show();
      info.set({ title: 'cross-entropy', lines: ['L = −ln p(correct class)', `  = −ln ${f(pc, 4)} = ${f(ce)}`, 'computed from the raw logits'] });
    });

    s.step('Confidently wrong costs most', `The curve climbs steeply as p approaches 0. Probability 0.9 costs ${f(-Math.log(0.9))}, 0.5 costs ${f(-Math.log(0.5))}, 0.1 costs ${f(-Math.log(0.1))}. A confident wrong answer is punished far more than an unsure one.`, () => {
      plotB.set({ marks: markB(true) });
      info.set({ title: 'a useful check', lines: ['even guess over K classes: L = ln K', `here K = 3:  ln 3 = ${f(Math.log(3))}`, 'expect about that at step 0'] });
    });

    s.step('Binary cross-entropy', 'With two classes one sigmoid output p is enough. If the label is 1 the loss is −ln p (solid); if it is 0 the loss is −ln(1 − p) (dashed). It is the same idea with the two cases written in one formula.', () => {
      plotB.set({ series: serB(true), marks: markB(false), title: 'binary cross-entropy: label 1 solid, label 0 dashed', xLabel: 'predicted probability p' });
      info.set({ title: 'binary cross-entropy', lines: ['p = σ(z)       one logit, one output', 'L = −[ y·ln p + (1−y)·ln(1−p) ]', 'y = 1: −ln p      y = 0: −ln(1−p)'] });
    });

    s.step('A language model\'s loss', `A language model classifies the next token at every position. Take −ln of the probability it gave each true next token and average: ${f(lmMean, 4)}. Its exponential, ${f(Math.exp(lmMean))}, is the perplexity.`, () => {
      s.hide(plotB, probBars, info);
      s.show(lmScene);
      tArrows.forEach((a) => a.set({ opacity: 1, progress: 1 }));
    });

    s.step('Optimise the loss, report the metric', 'Regression uses MSE, MAE or Huber; classification and language modelling use cross-entropy. A loss must give a useful gradient. Accuracy and F1 do not, so they are for reporting, not for training.', () => {
      s.hide(lmScene, tArrows);
      plotA.set({ opacity: 1, x: 258, y: 255, w: 476, h: 420, title: 'regression: squared, absolute, Huber' });
      plotB.set({ opacity: 1, x: 742, y: 255, w: 476, h: 420, series: serB(false), marks: markB(false), title: 'classification: −ln p(correct)', xLabel: 'probability given to the correct class' });
      closing.show();
    });
  },
};
