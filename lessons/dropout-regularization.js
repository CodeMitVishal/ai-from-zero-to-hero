// Overfitting and dropout. Two real computations:
//  1. a 12-weight polynomial model trained by gradient descent on 12 noisy points (it overfits),
//  2. inverted dropout applied to a layer of 8 activations.
const DEG = 11, NTRAIN = 12, SIGMA = 0.35, LR = 0.2, STEPS = 4000, EVERY = 100, DECAY = 0.02, SEED = 1;
const target = (x) => Math.sin(2.5 * x);
const phi = (x) => Array.from({ length: DEG + 1 }, (_, k) => Math.cos(k * Math.acos(Math.min(1, Math.max(-1, x))))); // Chebyshev features

let cache = null;
function experiment(u) {
  if (cache) return cache;
  const rand = u.rng(SEED);
  const xt = u.range(NTRAIN, (i) => -1 + (2 * (i + 0.5)) / NTRAIN + (rand() - 0.5) * 0.05);
  const yt = xt.map((x) => target(x) + SIGMA * u.gauss(rand));
  const xv = u.range(40, (i) => -0.97 + (1.94 * i) / 39);
  const yv = xv.map((x) => target(x) + SIGMA * u.gauss(rand));
  const Pt = xt.map(phi), Pv = xv.map(phi);
  const mse = (P, y, w) => u.mean(P.map((row, i) => (u.dot(row, w) - y[i]) ** 2));
  const train = (lam) => {
    let w = u.range(DEG + 1, () => 0);
    const hist = [];
    for (let st = 0; st <= STEPS; st++) {
      if (st % EVERY === 0) hist.push({ step: st, train: mse(Pt, yt, w), val: mse(Pv, yv, w), w: w.slice() });
      const g = u.range(DEG + 1, () => 0);
      Pt.forEach((row, i) => { const e = u.dot(row, w) - yt[i]; row.forEach((p, k) => { g[k] += (2 * e * p) / NTRAIN; }); });
      w = w.map((wk, k) => wk - LR * (g[k] + lam * wk)); // lam·w is the weight-decay term
    }
    return hist;
  };
  const plain = train(0), decay = train(DECAY);
  const best = plain.reduce((a, b) => (b.val < a.val ? b : a));
  cache = { xt, yt, plain, decay, best };
  return cache;
}

const H = [0.9, 0.2, 1.4, 0.6, 1.1, 0.3, 0.8, 1.7]; // activations of one hidden layer for one input
const MASK_STEPS = 5;

export default {
  id: 'dropout-regularization',
  title: 'Overfitting & dropout',
  tagline: 'Randomly switching units off during training stops a network leaning on any one of them, so it memorises less.',

  mechanism: [
    {
      h: 'The problem: memorising',
      p: [
        'A network with enough parameters can drive its training loss towards zero by memorising the training examples, noise included. That does not help on new data. The sign is a gap: training loss keeps falling while the loss on held-out validation data stops improving and then rises.',
        'Regularisation is the name for anything that makes memorising harder, or stops training before it happens.',
      ],
    },
    {
      h: 'Dropout during training',
      p: [
        'For every training step, dropout draws a fresh random mask. Each activation in the layer is set to zero with probability p, independently of the others. The survivors are multiplied by 1 / (1 − p), so the expected value of each activation is the same as without dropout. This form is called inverted dropout.',
        'Because any unit may vanish on any step, no unit can rely on a particular partner being present. Units are pushed to be useful on their own, and the layer spreads information across many of them. Each step in effect trains a different thinned network, all sharing the same weights.',
      ],
      formula: 'training:  h ← h · mask / (1 − p)        mask ~ Bernoulli(1 − p)',
    },
    {
      h: 'Dropout at inference',
      p: [
        'When the model is evaluated or deployed, dropout is switched off: every unit is active and nothing is rescaled. Thanks to the scaling done during training, the next layer sees inputs of the same average size as before.',
        'The original paper described it the other way round, with no scaling in training and weights multiplied by the keep probability at test time. The two are equivalent in expectation; frameworks use the inverted form so that inference needs no change.',
      ],
      formula: 'inference:  h ← h',
    },
    {
      h: 'Companion techniques',
      p: [
        'Weight decay shrinks every weight slightly on every step, which favours smoother functions over ones with large, finely balanced weights. Early stopping watches the validation loss and keeps the checkpoint where it was lowest. Data augmentation creates altered copies of the training examples (crops, flips, noise), so there is more variety to fit and less to memorise.',
        'These are combined freely. Large language models pretrained on very large datasets often use little or no dropout, because with that much data memorising is less of a risk.',
      ],
    },
  ],

  toolsNote: 'Dropout is one line in a model definition. The part people get wrong is the switch between training and evaluation mode.',
  tools: [
    { name: 'PyTorch nn.Dropout', kind: 'framework', note: 'Dropout(p) zeroes each element with probability p and scales the rest by 1/(1−p), but only in training mode. model.train() turns it on; model.eval() makes it the identity.' },
    { name: 'Keras Dropout / EarlyStopping', kind: 'framework', note: 'Dropout(rate) is active only when the layer is called with training=True, which fit() does for you. The EarlyStopping callback halts training when a monitored metric stops improving and can restore the best weights.' },
    { name: 'AdamW weight_decay', kind: 'optimiser option', note: 'Subtracts lr × weight_decay × w from every weight on each step, separately from the gradient update.' },
    { name: 'torchvision transforms / Albumentations', kind: 'library', note: 'Apply random crops, flips, colour changes and similar edits to each image as it is loaded, so the model rarely sees exactly the same input twice.' },
    { name: 'PyTorch Lightning callbacks', kind: 'library', note: 'EarlyStopping and ModelCheckpoint watch a validation metric during training and keep the best checkpoint.' },
  ],

  pipeline: {
    stages: ['Batch (augmented)', 'Forward pass with dropout', 'Loss', 'Backward pass', 'Optimiser step + weight decay', 'Validate, maybe stop'],
    active: 1,
    note: 'Dropout acts inside the forward pass, during training only. Augmentation acts on the data before it, weight decay in the optimiser step after it, and early stopping around the whole loop.',
  },

  pitfalls: [
    'Forgetting model.eval() before inference in PyTorch. Dropout stays active and predictions become noisy and worse.',
    'Scaling twice, or not at all. Modern frameworks rescale during training; do not also rescale at test time.',
    'Adding heavy dropout to a model that is underfitting. Regularisation helps with a gap between training and validation loss, not with a training loss that is already too high.',
    'Judging a model by its training loss. Only held-out data shows whether it has learned or memorised.',
  ],

  takeaways: [
    'Overfitting shows up as training loss falling while validation loss rises.',
    'Dropout zeroes each activation with probability p during training and scales the survivors by 1/(1−p).',
    'At inference dropout is off and nothing is rescaled.',
    'Weight decay, early stopping and data augmentation attack the same problem from other directions.',
  ],

  sources: [
    { title: 'Srivastava et al., "Dropout: A Simple Way to Prevent Neural Networks from Overfitting" (2014)', url: 'https://jmlr.org/papers/v15/srivastava14a.html' },
    { title: 'PyTorch docs: torch.nn.Dropout', url: 'https://pytorch.org/docs/stable/generated/torch.nn.Dropout.html' },
    { title: 'Goodfellow, Bengio, Courville, "Deep Learning", ch. 7: Regularization', url: 'https://www.deeplearningbook.org/' },
    { title: 'Loshchilov & Hutter, "Decoupled Weight Decay Regularization" (2017)', url: 'https://arxiv.org/abs/1711.05101' },
    { title: 'Keras docs: EarlyStopping', url: 'https://keras.io/api/callbacks/early_stopping/' },
  ],

  build(s) {
    const { u } = s;
    const p = s.slider('p', { label: 'Dropout probability p', min: 0, max: 0.8, step: 0.1, value: 0.5 });
    const stepNo = s.slider('step', { label: 'Training step (new random mask)', min: 1, max: MASK_STEPS, step: 1, value: 1 });
    const f = (v, d = 2) => v.toFixed(d);

    // ---- real computation 1: the overfitting experiment
    const ex = experiment(u);
    const last = ex.plain[ex.plain.length - 1], lastD = ex.decay[ex.decay.length - 1], best = ex.best;
    const fit = (w) => u.sample((x) => u.dot(phi(x), w), -1, 1, 61);

    // ---- real computation 2: dropout on one layer
    const scale = 1 / (1 - p);
    const draws = u.range(MASK_STEPS, (k) => { const r = u.rng(40 + k); return H.map(() => r()); });
    const masks = draws.map((d) => d.map((v) => (v >= p ? 1 : 0)));
    const mask = masks[stepNo - 1];
    const total = u.sum(H);
    const maskedV = H.map((h, i) => h * mask[i]);
    const scaledV = maskedV.map((v) => v * scale);
    const masked = u.sum(maskedV), scaled = u.sum(scaledV);
    const dropped = mask.filter((m) => m === 0).length;
    const r2 = u.rng(999);
    const avg = u.mean(u.range(1000, () => u.sum(H.map((h) => (r2() >= p ? h * scale : 0)))));

    // ---- scene A: loss curves (left) and the fitted curve (right)
    const X = (h) => h.step / 100;
    const lossSer = (wd) => [
      { points: ex.plain.map((h) => [X(h), h.train]), tone: 'blue', width: 3, opacity: 1 },
      { points: ex.plain.map((h) => [X(h), h.val]), tone: 'rose', width: 3.5, opacity: 1 },
      { points: ex.decay.map((h) => [X(h), h.val]), tone: 'green', width: 3.5, opacity: wd ? 1 : 0 },
    ];
    const lossPlot = s.plot({
      x: 300, y: 285, w: 560, h: 510, xRange: [0, STEPS / 100], yRange: [0, 0.9], xLabel: 'training steps (hundreds)', yLabel: 'mean squared error', title: 'blue: training loss · rose: validation loss',
      series: lossSer(false),
      marks: [{ x: STEPS / 100, y: last.val, tone: 'rose', r: 6, label: `val ${f(last.val)}`, opacity: 1 }, { x: X(best), y: best.val, tone: 'amber', r: 8, label: `best: ${f(best.val)}`, opacity: 0 }],
      lines: [{ x1: X(best), y1: 0, x2: X(best), y2: 0.9, tone: 'amber', width: 2, dashed: true, opacity: 0 }],
    });
    const fitSer = (alt, altTone) => [
      { points: u.sample(target, -1, 1, 61), tone: 'muted', width: 2.5, dashed: true, opacity: 1 },
      { points: fit(last.w), tone: 'rose', width: 3, opacity: alt ? 0.35 : 1 },
      { points: fit(alt || last.w), tone: altTone || 'green', width: 3.5, opacity: alt ? 1 : 0 },
    ];
    const fitPlot = s.plot({
      x: 795, y: 378, w: 360, h: 324, xRange: [-1, 1], yRange: [-2, 2], xLabel: 'x', title: 'dashed: truth · rose: the trained model',
      series: fitSer(null), points: ex.xt.map((x, i) => ({ x, y: u.clamp(ex.yt[i], -2, 2), tone: 'blue', r: 5 })),
    });
    const info = s.code({ x: 795, y: 110, w: 360, size: 14, title: 'a model that can memorise', lines: [`${DEG + 1} weights, ${NTRAIN} noisy training points`, `training loss    ${f(last.train)}`, `validation loss  ${f(last.val)}`] });
    const sceneA = [lossPlot, fitPlot, info];

    // ---- scene B: a layer of eight units feeding the next layer
    const uy = (i) => 56 + i * 62;
    const units = H.map((h, i) => s.circle({ x: 130, y: uy(i), r: 25, label: f(h, 1), tone: 'blue', opacity: 0 }));
    const next = s.circle({ x: 380, y: 273, r: 48, label: f(total, 1), size: 22, sub: 'next layer: the sum', tone: 'violet', opacity: 0 });
    const wires = units.map((c) => s.arrow({ from: c, to: next, tone: 'blue', width: 2, gap: 5, opacity: 0 }));
    const code = s.code({ x: 740, y: 104, w: 470, size: 14.5, title: 'dropout in training mode', lines: ['mask = random(h.shape) >= p      # 1 = keep', 'h    = h * mask / (1 - p)', '# evaluation mode: h is returned unchanged'], opacity: 0 });
    const bars = s.bars({
      x: 740, y: 262, w: 470, h: 176, horizontal: true, labelW: 172, labels: ['no dropout', 'masked', 'masked and rescaled', 'mean of 1000 masks'],
      values: [total, 0, 0, 0], max: Math.max(total * 1.6, scaled), digits: 2, tone: 'violet', title: 'what the next layer receives', opacity: 0,
    });
    const maskM = s.matrix({ x: 700, y: 470, cell: 28, gap: 3, values: masks, range: [0, 1], tone: 'blue', rowLabels: u.range(MASK_STEPS, (k) => `step ${k + 1}`), title: 'masks: dark = kept, pale = dropped', hlRow: -1, opacity: 0 });
    const maskNote = s.text({ x: 905, y: 470, text: 'a new random\nmask on every\ntraining step', size: 15, tone: 'muted', opacity: 0 });
    const sceneB = [...units, next, code, bars];
    const showUnits = (vals, m) => units.forEach((c, i) => c.set({ label: f(vals[i], 1), dim: m ? m[i] === 0 : false, tone: m && m[i] === 0 ? 'muted' : 'blue' }));
    const showWires = (m) => wires.forEach((a, i) => a.set({ opacity: m && m[i] === 0 ? 0 : 1 }));

    s.step('A model that memorises', `A model with ${DEG + 1} weights is trained on ${NTRAIN} noisy points. Training loss falls to ${f(last.train)}, but validation loss bottoms out early and climbs to ${f(last.val)}: the curve bends to hit every point, noise included. That gap is overfitting.`, () => {});

    s.step('A layer of activations', `Dropout attacks the problem inside the network. Take one hidden layer: for some input its eight units output these values, and a unit in the next layer adds them up to ${f(total, 1)}.`, () => {
      s.hide(sceneA);
      s.show(sceneB);
      showWires(null);
    });

    s.step('Drop units at random', `During training each unit is set to zero with probability p = ${p}, independently. ${dropped === 0 ? 'On this step none happens to be dropped, so the next layer still receives ' + f(total, 1) + '.' : `On this step ${dropped} of the 8 ${dropped === 1 ? 'is' : 'are'} dropped, and the next layer receives only ${f(masked)} instead of ${f(total, 1)}.`}`, () => {
      showUnits(maskedV, mask); showWires(mask);
      next.set({ label: f(masked, 1) });
      bars.set({ values: [total, masked, 0, 0], hl: 1 });
      code.set({ hl: [0] });
    });

    s.step('Rescale the survivors', `Multiply every surviving activation by 1 / (1 − p) = ${f(scale)}. The sum becomes ${f(scaled)}. ${p === 0 ? 'With p = 0 nothing is dropped or rescaled.' : `It will rarely equal ${f(total, 1)} on a single step, but its average over many masks does.`} This is inverted dropout.`, () => {
      showUnits(scaledV, mask);
      next.set({ label: f(scaled, 1) }).pulse();
      bars.set({ values: [total, masked, scaled, 0], hl: 2 });
      code.set({ hl: [1] });
    });

    s.step('A new mask every step', `Each training step draws a fresh mask, so each step trains a different thinned network that shares the same weights. No unit can count on a particular partner being there, so each has to be useful on its own.`, () => {
      s.show(maskM, maskNote);
      maskM.set({ hlRow: stepNo - 1 });
      code.set({ hl: [0, 1] });
    });

    s.step('The average is preserved', `Over 1000 random masks the rescaled sum averages ${f(avg)}, against ${f(total, 1)} with no dropout. ${p === 0 ? 'With p = 0 no unit is ever dropped, so there is no noise at all.' : 'The next layer sees noisier inputs during training, but not systematically larger or smaller ones.'}`, () => {
      bars.set({ values: [total, masked, scaled, avg], hl: 3 });
    });

    s.step('Inference: dropout off', `When the model is evaluated or deployed, every unit stays on and nothing is rescaled: the sum is exactly ${f(total, 1)}. In PyTorch that switch is model.eval(). Forgetting it leaves random masks active in production.`, () => {
      showUnits(H, null); showWires(null);
      next.set({ label: f(total, 1) }).glow();
      bars.set({ hl: 0 });
      maskM.set({ hlRow: -1, opacity: 0.35 }); maskNote.set({ opacity: 0.35 });
      code.set({ hl: [2], title: 'dropout in evaluation mode' });
    });

    s.step('Weight decay', `Other regularisers act elsewhere. Weight decay shrinks every weight a little each step. Retraining the first model with it (green) gives a curve that stays closer to the truth, and a validation loss of ${f(lastD.val)} instead of ${f(last.val)}.`, () => {
      s.hide(sceneB, wires, maskM, maskNote);
      s.show(sceneA);
      lossPlot.set({ series: lossSer(true), title: 'blue: training · rose: validation · green: with weight decay' });
      fitPlot.set({ series: fitSer(lastD.w, 'green'), title: 'dashed: truth · green: with weight decay' });
      info.set({ title: 'weight decay', lines: ['w ← w − lr·(gradient + λ·w)', `λ = ${DECAY}`, `validation loss  ${f(lastD.val)}  (was ${f(last.val)})`] });
    });

    s.step('Early stopping', `Or stop at the right moment. Of the checkpoints saved every ${EVERY} steps, validation loss was lowest, ${f(best.val)}, at step ${best.step}. Early stopping keeps that one (amber) and discards the later ones, where the model had started fitting noise.`, () => {
      lossPlot.set({
        series: lossSer(false), title: 'blue: training loss · rose: validation loss',
        marks: [{ x: STEPS / 100, y: last.val, tone: 'rose', r: 6, label: `val ${f(last.val)}`, opacity: 1 }, { x: X(best), y: best.val, tone: 'amber', r: 8, label: `best: ${f(best.val)}`, opacity: 1 }],
        lines: [{ x1: X(best), y1: 0, x2: X(best), y2: 0.9, tone: 'amber', width: 2, dashed: true, opacity: 1 }],
      });
      fitPlot.set({ series: fitSer(best.w, 'amber'), title: 'dashed: truth · amber: the early checkpoint' });
      info.set({ title: 'early stopping', lines: ['watch validation loss during training', `best checkpoint: step ${best.step}`, `validation loss  ${f(best.val)}  (end: ${f(last.val)})`] });
    });

    s.step('Make memorising hard', 'Dropout adds noise inside the network, weight decay keeps weights small, early stopping halts before noise is learned and augmentation varies the data. All of them trade a little training loss for better results on new data.', () => {
      lossPlot.set({ series: lossSer(true), title: 'blue: training · rose: validation · green: with weight decay' });
      info.set({ title: 'four regularisers', lines: ['dropout         random masks in training', 'weight decay    shrink weights each step', 'early stopping  keep the best checkpoint', 'augmentation    vary the training data'] });
    });
  },
};
