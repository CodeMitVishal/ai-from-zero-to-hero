// Gradient descent on a one-parameter loss, with a live learning-rate slider.
const loss = (w) => (w - 3) ** 2 + 1;
const grad = (w) => 2 * (w - 3);
const ITER = 7;

export default {
  id: 'gradient-descent',
  title: 'Gradient descent',
  tagline: 'Measure the slope, take a small step downhill, repeat. Almost every neural network and many simpler models are trained this way.',

  mechanism: [
    {
      h: 'Learning is minimisation',
      p: [
        'A model has parameters (weights). A loss function turns "how wrong is the model on this data?" into one number. Training means finding the weights that make that number as small as possible.',
        'For a model with millions of weights you cannot try every combination. You need a rule that says, from where you stand, which way to move.',
      ],
    },
    {
      h: 'The gradient points uphill',
      p: [
        'The derivative of the loss with respect to a weight is the slope: how much the loss changes if you nudge that weight. Collect the slope for every weight and you have the gradient, a vector that points in the direction of steepest increase.',
        'So you step the other way. The learning rate η decides how far.',
      ],
      formula: 'w ← w − η · ∂L/∂w',
    },
    {
      h: 'The learning rate is the whole game',
      p: [
        'Too small and training crawls. Too large and each step overshoots the minimum; past a critical value the overshoot grows every step and the loss explodes.',
        'For this lesson\'s loss L(w) = (w − 3)² + 1, each step multiplies the distance to the minimum by (1 − 2η). That shrinks when 0 < η < 1, flips sign and oscillates between 0.5 and 1, and diverges above 1. Drag the slider and watch all three.',
      ],
      formula: 'w_new − 3 = (1 − 2η) · (w − 3)',
    },
    {
      h: 'Batch, stochastic, mini-batch',
      p: [
        'Computing the gradient over the full dataset each step is exact but slow. Stochastic gradient descent estimates it from one example; mini-batch uses a few dozen to a few thousand. The estimate is noisy, but you take many more steps per second, and the noise often helps escape poor regions.',
        'Real loss surfaces are not bowls. They have plateaus, ravines and saddle points, which is why momentum and adaptive optimisers such as Adam exist. They change how the step is taken, not the idea.',
      ],
    },
  ],

  toolsNote: 'Frameworks compute the gradient for you with automatic differentiation; an optimiser object then applies the update rule.',
  tools: [
    { name: 'PyTorch', kind: 'framework', note: 'loss.backward() fills in .grad for every parameter by reverse-mode autodiff; torch.optim.SGD or Adam then applies w ← w − η·grad in optimizer.step().' },
    { name: 'JAX + Optax', kind: 'framework', note: 'jax.grad turns a loss function into a gradient function; Optax supplies composable update rules.' },
    { name: 'TensorFlow / Keras', kind: 'framework', note: 'tf.GradientTape records operations to differentiate; model.fit wraps the whole loop.' },
    { name: 'scikit-learn', kind: 'library', note: 'SGDClassifier and SGDRegressor train linear models with stochastic gradient descent; many other estimators use specialised solvers instead.' },
    { name: 'XGBoost / LightGBM', kind: 'library', note: 'Gradient boosting applies the same idea in function space: each new tree is fitted to the negative gradient of the loss with respect to the current predictions.' },
  ],

  pipeline: {
    stages: ['Data batch', 'Forward pass', 'Loss', 'Gradients (backprop)', 'Weight update', 'Repeat'],
    active: 4,
    note: 'Gradient descent is the update step of the training loop. Backpropagation supplies the gradient; the optimiser decides how to use it.',
  },

  pitfalls: [
    'A loss that goes up, or becomes NaN, usually means the learning rate is too high.',
    'Features on very different scales make the surface a long narrow valley, and plain gradient descent zig-zags across it. Scale your inputs.',
    'Reaching a flat spot does not mean you found the global minimum. In deep networks you usually have not, and it usually does not matter.',
    'Gradient descent minimises training loss. Whether the model generalises is a separate question answered by validation data.',
  ],

  takeaways: [
    'Training is minimising a loss; the gradient says which way is uphill, so you step the opposite way.',
    'The update rule is w ← w − η·∇L, repeated many times.',
    'The learning rate is the most important hyperparameter: too low is slow, too high diverges.',
    'SGD and mini-batches trade gradient accuracy for many more updates per second.',
  ],

  sources: [
    { title: 'Google ML Crash Course: Gradient descent', url: 'https://developers.google.com/machine-learning/crash-course/linear-regression/gradient-descent' },
    { title: 'Goodfellow, Bengio, Courville, "Deep Learning", ch. 4.3 and ch. 8', url: 'https://www.deeplearningbook.org/' },
    { title: 'Ruder, "An overview of gradient descent optimization algorithms" (2016)', url: 'https://arxiv.org/abs/1609.04747' },
    { title: 'PyTorch docs: torch.optim', url: 'https://docs.pytorch.org/docs/stable/optim.html' },
  ],

  build(s) {
    const { u } = s;
    const lr = s.slider('lr', { label: 'Learning rate η', min: 0.05, max: 1.1, step: 0.05, value: 0.2 });
    const w0 = s.slider('w0', { label: 'Starting weight', min: -1.5, max: 7.5, step: 0.5, value: -1 });

    // run the real algorithm
    const ws = [w0];
    for (let i = 0; i < ITER; i++) ws.push(ws[i] - lr * grad(ws[i]));
    const X = [-2, 8], Y = [0, 28];
    const cx = (w) => u.clamp(w, X[0], X[1]);
    const cy = (l) => u.clamp(l, Y[0], Y[1]);
    const atOne = Math.abs(lr - 1) < 1e-9;      // exactly η = 1: the step neither shrinks nor grows
    const diverges = lr > 1 && !atOne;
    const oscillates = lr > 0.5 && !diverges;
    const final = ws[ITER];
    const lossMax = Math.max(...ws.map(loss), 1);

    const curve = s.plot({
      x: 300, y: 282, w: 560, h: 520, xRange: X, yRange: Y, xLabel: 'weight w', yLabel: 'loss L(w)', title: 'loss surface',
      series: [{ points: u.sample(loss, X[0], X[1], 70), tone: 'blue', width: 3 }],
      marks: [{ x: cx(w0), y: cy(loss(w0)), tone: 'amber', r: 9, label: '', opacity: 0 }],
      lines: [{ x1: w0, y1: loss(w0), x2: w0, y2: loss(w0), tone: 'rose', width: 2.5, opacity: 0 }],
      points: ws.slice(0, ITER).map((w) => ({ x: cx(w), y: cy(loss(w)), tone: 'amber', r: 4, opacity: 0 })),
    });
    const code = s.code({
      x: 790, y: 108, w: 372, title: 'the whole algorithm',
      lines: ['repeat:', '  g = dL/dw        # slope here', '  w = w - lr * g   # step downhill'],
    });
    const rW = s.number({ x: 640, y: 236, anchor: 'start', value: w0, prefix: 'w    = ', digits: 3, size: 18 });
    const rG = s.number({ x: 640, y: 266, anchor: 'start', value: grad(w0), prefix: 'dL/dw = ', digits: 3, size: 18, tone: 'rose', opacity: 0 });
    const rL = s.number({ x: 640, y: 296, anchor: 'start', value: loss(w0), prefix: 'loss = ', digits: 3, size: 18, tone: 'blue' });
    const hist = s.plot({
      x: 790, y: 432, w: 372, h: 216, xRange: [0, ITER], yRange: [0, lossMax * 1.1], xLabel: 'step', title: 'loss per step',
      series: [{ points: u.range(ITER + 1, () => [0, loss(w0)]), tone: 'teal', width: 3 }], opacity: 0,
    });

    const tangent = (w) => {
      const g = grad(w), half = 1.4;
      return { x1: w - half, y1: loss(w) - g * half, x2: w + half, y2: loss(w) + g * half, tone: 'rose', width: 2.5, opacity: 1 };
    };
    const setState = (k, { showTangent = false } = {}) => {
      const w = ws[k];
      curve.set({
        marks: [{ x: cx(w), y: cy(loss(w)), tone: 'amber', r: 9, label: `w = ${w.toFixed(2)}`, opacity: 1 }],
        lines: [{ ...tangent(w), opacity: showTangent ? 1 : 0 }],
        points: ws.slice(0, ITER).map((p, i) => ({ x: cx(p), y: cy(loss(p)), tone: 'amber', r: 4, opacity: i < k ? 0.55 : 0 })),
      });
      rW.set({ value: w }); rG.set({ value: grad(w) }); rL.set({ value: loss(w) });
      hist.set({ series: [{ points: u.range(ITER + 1, (i) => [Math.min(i, k), loss(ws[Math.min(i, k)])]), tone: 'teal', width: 3 }] });
    };

    s.step('A loss surface', 'The curve shows the loss for every possible value of one weight. Training means finding the bottom, at w = 3. The model cannot see the curve; it can only measure where it stands.', () => {
      rW.hide(); rL.hide(); code.hide();
    });

    s.step('Start somewhere', `Weights begin at an arbitrary value. Here w = ${w0}, where the loss is ${loss(w0).toFixed(2)}.`, () => {
      setState(0);
      rW.show(); rL.show();
    });

    s.step('Measure the slope', `The derivative dL/dw = 2(w − 3) = ${grad(w0).toFixed(2)}. ${grad(w0) < 0 ? 'It is negative: the loss falls as w increases, so downhill is to the right.' : grad(w0) > 0 ? 'It is positive: the loss rises as w increases, so downhill is to the left.' : 'It is zero: this is already the minimum.'}`, () => {
      setState(0, { showTangent: true });
      rG.show().pulse();
      code.set({ opacity: 1, hl: [1] });
    });

    s.step('Step against it', `Move by the learning rate times the slope: w = ${w0} − ${lr} × (${grad(w0).toFixed(2)}) = ${ws[1].toFixed(2)}. The loss is now ${loss(ws[1]).toFixed(2)}.`, () => {
      setState(1);
      code.set({ hl: [2] });
      hist.show();
    });

    for (let k = 2; k <= ITER; k++) {
      const last = k === ITER;
      const title = last ? (diverges ? 'It diverged' : Math.abs(final - 3) < 0.05 ? 'Converged' : atOne ? 'Stuck bouncing' : oscillates ? 'Bouncing in' : 'Getting there') : k === 2 ? 'Measure again, step again' : `Update number ${k}`;
      const still = ws[k] === ws[k - 1];     // a slope of exactly zero: no step is taken
      let cap = `Slope at w = ${ws[k - 1].toFixed(2)} is ${grad(ws[k - 1]).toFixed(2)}, so w ${still ? 'stays at' : 'moves to'} ${ws[k].toFixed(2)}. Loss ${loss(ws[k]).toFixed(2)}.`;
      if (k === 2 && !diverges && !atOne) {
        cap += ws[1] === ws[0]
          ? ' With a slope of zero there is nothing to step along: w started at the minimum.'
          : still
            ? ` The first step landed exactly on the minimum, so nothing is left to correct. For this loss that happens at η = ${lr}.`
            : ' Notice the step is shorter: the slope is flatter near the bottom, so the steps shrink on their own.';
      }
      if (k === 2 && atOne) cap += ' The step is exactly as long as the first, in the opposite direction.';
      if (last) {
        cap = diverges
          ? `With η = ${lr} every step overshoots further than the last and the loss blows up. Lower the learning rate.`
          : Math.abs(final - 3) < 0.05
            ? `After ${ITER} steps w = ${final.toFixed(3)}, ${final === 3 ? 'exactly at' : 'within a hair of'} the minimum at 3.${oscillates ? ' It got there by jumping across the valley each step: η is above 0.5.' : ''}`
            : atOne
              ? 'At exactly η = 1 each step lands the same distance on the other side of the minimum, so it bounces between two points forever and the loss never falls.'
              : `After ${ITER} steps w = ${final.toFixed(2)}. ${oscillates ? 'It is hopping across the valley and settling slowly.' : 'It is heading the right way but needs more steps. Try a larger learning rate.'}`;
      }
      s.step(title, cap, () => {
        setState(k, { showTangent: !last });
        code.set({ hl: [1, 2] });
      });
    }
  },
};
