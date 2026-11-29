// Optimisers on a narrow valley: L(θ) = ½(θ₁² + 20·θ₂²). SGD, momentum, Adam, a schedule and AdamW.
const K = 20; // the valley is K times steeper across (θ₂) than along (θ₁)
const START = [-4, 1];
const N = 30;
const B1 = 0.9, B2 = 0.999, EPS = 1e-8; // Adam paper defaults
const ADAM_LR = 0.3, WARM = 5;
const grad = ([a, b]) => [a, K * b];
const loss = ([a, b]) => 0.5 * (a * a + K * b * b);

function runSGD(eta) {
  let t = START; const path = [t];
  for (let i = 0; i < N; i++) { const g = grad(t); t = [t[0] - eta * g[0], t[1] - eta * g[1]]; path.push(t); }
  return path;
}
function runMomentum(eta, beta) {
  let t = START, v = [0, 0]; const path = [t], log = [];
  for (let i = 0; i < N; i++) {
    const g = grad(t);
    v = [beta * v[0] + g[0], beta * v[1] + g[1]];
    t = [t[0] - eta * v[0], t[1] - eta * v[1]];
    path.push(t); log.push({ g, v });
  }
  return { path, log };
}
function runAdam(lrAt) {
  let t = START, m = [0, 0], v = [0, 0]; const path = [t], log = [];
  for (let k = 1; k <= N; k++) {
    const g = grad(t);
    m = m.map((x, i) => B1 * x + (1 - B1) * g[i]);
    v = v.map((x, i) => B2 * x + (1 - B2) * g[i] * g[i]);
    const mh = m.map((x) => x / (1 - B1 ** k)), vh = v.map((x) => x / (1 - B2 ** k));
    const step = mh.map((x, i) => -lrAt(k) * x / (Math.sqrt(vh[i]) + EPS));
    t = t.map((x, i) => x + step[i]);
    path.push(t); log.push({ g, m, mh, vh, step });
  }
  return { path, log };
}
// linear warm-up for WARM steps, then cosine decay to zero at step N
const schedule = (k) => (k <= WARM ? ADAM_LR * k / WARM : ADAM_LR * 0.5 * (1 + Math.cos(Math.PI * (k - WARM) / (N - WARM))));

export default {
  id: 'optimizers',
  title: 'Optimisers: SGD, momentum, Adam',
  tagline: 'The gradient says which way is downhill. The optimiser decides how far to go, and how much to trust the past.',

  mechanism: [
    {
      h: 'Plain SGD and its problem',
      p: [
        'Stochastic gradient descent moves every parameter against its gradient, scaled by one learning rate η. That single number has to suit every direction at once.',
        'Loss surfaces are rarely round. In a narrow valley the gradient points mostly across the valley, not along it. A learning rate small enough to stay stable across the steep direction is far too small for the gentle one, so SGD zig-zags between the walls while creeping towards the minimum.',
      ],
      formula: 'θ ← θ − η·g',
    },
    {
      h: 'Momentum: remember the direction',
      p: [
        'Momentum keeps a velocity: a running sum of past gradients in which older ones fade by a factor β each step. The parameter moves along the velocity, not the raw gradient.',
        'Gradients that keep pointing the same way add up, so speed builds along the valley floor. Gradients that flip sign from step to step largely cancel, which damps the zig-zag. If the gradient stayed constant the velocity would settle at g / (1 − β).',
      ],
      formula: 'v ← β·v + g        θ ← θ − η·v',
    },
    {
      h: 'Adam: a step size per parameter',
      p: [
        'Adam keeps two running averages for every parameter: m, the average gradient (momentum), and v, the average squared gradient. The update divides m by √v, so a parameter whose gradients are consistently large takes steps of about the same size as one whose gradients are small.',
        'Both averages start at zero and are therefore biased towards zero during the first steps. Dividing by (1 − βᵗ) corrects this; the correction fades to 1 as t grows. The defaults from the paper are β₁ = 0.9, β₂ = 0.999, ε = 10⁻⁸ and η = 0.001.',
      ],
      formula: 'm ← β₁m + (1−β₁)g     v ← β₂v + (1−β₂)g²     θ ← θ − η · m̂ / (√v̂ + ε)',
    },
    {
      h: 'AdamW and learning-rate schedules',
      p: [
        'Weight decay shrinks every weight a little each step. In plain Adam it is usually added to the gradient as an L2 penalty, where it is then divided by √v like everything else, so weights with large gradients are decayed less. AdamW applies the decay directly to the weights, outside the adaptive part. It is the usual choice for training transformers.',
        'The learning rate is rarely constant. A common schedule raises it linearly from near zero for a short warm-up, while Adam\'s averages are still unreliable, and then lowers it smoothly, often along a cosine curve, so the model can settle.',
      ],
      formula: 'AdamW:  θ ← θ − η·( m̂ / (√v̂ + ε) + λ·θ )',
    },
  ],

  toolsNote: 'An optimiser object holds the per-parameter state (velocity, m, v) and applies the update rule each time you call step.',
  tools: [
    { name: 'PyTorch torch.optim.SGD', kind: 'framework', note: 'θ ← θ − lr·g, with optional momentum (a velocity buffer per parameter), Nesterov momentum and weight decay.' },
    { name: 'PyTorch torch.optim.Adam / AdamW', kind: 'framework', note: 'Keep m and v buffers for every parameter and apply the bias-corrected update. AdamW applies weight decay to the weights directly instead of adding it to the gradient.' },
    { name: 'torch.optim.lr_scheduler', kind: 'framework', note: 'Objects that change the optimiser\'s learning rate over time: LinearLR for warm-up, CosineAnnealingLR for decay, OneCycleLR for both.' },
    { name: 'Optax', kind: 'library', note: 'Optimisers for JAX built by chaining small gradient transformations, for example scale_by_adam, add_decayed_weights and a schedule.' },
    { name: 'Hugging Face get_cosine_schedule_with_warmup', kind: 'library', note: 'Returns a scheduler that multiplies the learning rate by a linear ramp followed by a cosine decay, the usual recipe for fine-tuning transformers.' },
    { name: 'bitsandbytes 8-bit optimisers', kind: 'library', note: 'Versions of Adam and AdamW that store the m and v state in 8 bits per value to cut optimiser memory.' },
  ],

  pipeline: {
    stages: ['Forward pass', 'Loss', 'Backward pass (gradients)', 'Optimiser step', 'Scheduler step', 'Next batch'],
    active: 3,
    note: 'Backpropagation hands the optimiser one gradient per parameter. The optimiser turns those into updates; the scheduler adjusts the learning rate for the next step.',
  },

  pitfalls: [
    'Reusing a learning rate across optimisers. A good SGD rate and a good Adam rate can differ by orders of magnitude, because Adam normalises the step size.',
    'Using Adam with an L2 penalty and calling it weight decay. The adaptive denominator rescales the penalty; AdamW is the decoupled version.',
    'Skipping warm-up on transformers. Early steps with a full learning rate and unreliable statistics often destabilise training.',
    'Forgetting that Adam stores two extra numbers per parameter. Optimiser state is part of the memory budget and must be saved in checkpoints to resume training.',
  ],

  takeaways: [
    'SGD uses one learning rate for every direction, which makes narrow valleys slow.',
    'Momentum averages past gradients: consistent directions accelerate, oscillating ones cancel.',
    'Adam divides by a running root-mean-square of the gradient, giving each parameter its own effective step size.',
    'AdamW with warm-up and decay is the standard recipe for transformers.',
  ],

  sources: [
    { title: 'Kingma & Ba, "Adam: A Method for Stochastic Optimization" (2014)', url: 'https://arxiv.org/abs/1412.6980' },
    { title: 'Loshchilov & Hutter, "Decoupled Weight Decay Regularization" (AdamW, 2017)', url: 'https://arxiv.org/abs/1711.05101' },
    { title: 'Ruder, "An overview of gradient descent optimization algorithms" (2016)', url: 'https://arxiv.org/abs/1609.04747' },
    { title: 'PyTorch docs: torch.optim', url: 'https://pytorch.org/docs/stable/optim.html' },
    { title: 'Goh, "Why Momentum Really Works", Distill (2017)', url: 'https://distill.pub/2017/momentum/' },
  ],

  build(s) {
    const { u } = s;
    const eta = s.slider('eta', { label: 'Learning rate η (SGD and momentum)', min: 0.02, max: 0.11, step: 0.01, value: 0.09 });
    const beta = s.slider('beta', { label: 'Momentum β', min: 0, max: 0.9, step: 0.1, value: 0.5 });
    const f = (v, d = 2) => (Object.is(Number(v.toFixed(d)), -0) ? 0 : v).toFixed(d).replace('-', '−');
    const fl = (v) => (v > 999 ? 'above 1000' : v.toFixed(2));
    const vec = (p, d = 2) => `(${f(p[0], d)}, ${f(p[1], d)})`;

    // run all four for real
    const sgd = runSGD(eta);
    const mom = runMomentum(eta, beta);
    const adam = runAdam(() => ADAM_LR);
    const adamS = runAdam(schedule);
    const g0 = grad(START);
    const fy = 1 - K * eta, fx = 1 - eta;
    const Ls = loss(sgd[N]), Lm = loss(mom.path[N]), La = loss(adam.path[N]), Lsch = loss(adamS.path[N]);
    const diverges = Math.abs(fy) > 1;
    const momLimit = (2 * (1 + beta)) / K; // momentum is stable only while η·K < 2(1 + β)
    const atLimit = beta > 0 && eta > momLimit - 1e-9;
    const corr = [1, 2, 3, 5, 10, 20, 30].map((k) => 1 / (1 - B1 ** k));
    const a1 = adam.log[0];
    const g2seen = mom.log.slice(0, 3).map((r) => r.g[1]); // the g₂ column of the table in the momentum step
    const flips = Math.min(...g2seen) < 0 && Math.max(...g2seen) > 0;

    // ---- left: the surface (contours) and the paths
    const XR = [-4.7, 1.3], YR = [-1.5, 1.5];
    const levels = [0.5, 2, 4.5, 8, 12.5, 18];
    const contour = (L) => u.range(61, (i) => { const a = (2 * Math.PI * i) / 60; return [Math.sqrt(2 * L) * Math.cos(a), Math.sqrt((2 * L) / K) * Math.sin(a)]; });
    const upTo = (path, k) => path.map((p, i) => path[Math.min(i, k)]);
    const SER = { sgd: [sgd, 'blue'], mom: [mom.path, 'teal'], adam: [adam.path, 'violet'], sch: [adamS.path, 'violet'] };
    const series = (shown) => [
      ...levels.map((L) => ({ points: contour(L), tone: 'muted', width: 1.3, opacity: 0.55 })),
      ...Object.entries(SER).map(([k, [path, tone]]) => {
        const st = shown[k];
        return { points: upTo(path, st ? st.k : 0), tone, width: st && st.thin ? 2 : 3, dashed: k === 'adam' && !!shown.sch, opacity: st ? (st.thin ? 0.55 : 1) : 0 };
      }),
    ];
    const dots = (path, k, tone) => path.map((p, i) => ({ x: p[0], y: p[1], tone, r: 4, opacity: i <= k && i > 0 ? 1 : 0 }));
    const marks = [{ x: START[0], y: START[1], tone: 'amber', r: 8, label: 'start', opacity: 1 }, { x: 0, y: 0, tone: 'green', r: 8, label: 'minimum', opacity: 1 }];
    const surf = s.plot({
      x: 300, y: 285, w: 560, h: 510, xRange: XR, yRange: YR, xLabel: 'θ₁  (along the valley)', yLabel: 'θ₂  (across the valley)', title: 'loss surface seen from above',
      series: series({}), points: dots(sgd, 0, 'blue'), marks,
    });

    // ---- right column
    const rule = s.code({ x: 795, y: 110, w: 360, size: 14, title: 'the loss', lines: [`L = ½·(θ₁² + ${K}·θ₂²)`, `gradient g = (θ₁, ${K}·θ₂)`, `start θ = (${START[0]}, ${START[1]})`.replace('-', '−')] });
    const work = s.code({ x: 795, y: 262, w: 360, size: 14, title: 'what the picture shows', lines: ['each ellipse joins points of equal loss', `the walls are ${K}× steeper than the floor`, 'the minimum is at (0, 0)'] });
    const momTab = s.matrix({
      x: 822, y: 410, cell: 60, gap: 4, values: mom.log.slice(0, 3).map((r) => [r.g[0], r.v[0], r.g[1], r.v[1]]), range: [-20, 20], diverging: true, showValues: true, digits: 2, tone: 'teal',
      rowLabels: ['step 1', 'step 2', 'step 3'], colLabels: ['g₁', 'v₁', 'g₂', 'v₂'], title: 'gradient g and velocity v', opacity: 0,
    });
    const adamTab = s.matrix({
      x: 808, y: 390, cell: 68, gap: 4, values: [0, 1].map((i) => [a1.g[i], a1.mh[i], Math.sqrt(a1.vh[i]), a1.step[i]]), range: [-20, 20], diverging: true, showValues: true, digits: 2, tone: 'violet',
      rowLabels: ['θ₁', 'θ₂'], colLabels: ['g', 'm̂', '√v̂', 'step'], title: 'Adam, step 1', opacity: 0,
    });
    const corrBars = s.bars({ x: 795, y: 372, w: 360, h: 320, values: corr, labels: ['t=1', '2', '3', '5', '10', '20', '30'], tone: 'violet', digits: 1, title: 'correction factor 1 / (1 − 0.9ᵗ)', opacity: 0 });
    const lrPlot = s.plot({
      x: 795, y: 372, w: 360, h: 320, xRange: [0, N], yRange: [0, 0.36], xLabel: 'step', title: 'learning rate over time',
      series: [{ points: u.range(N + 1, (k) => [k, k === 0 ? 0 : schedule(k)]), tone: 'amber', width: 3 }, { points: u.range(N + 1, (k) => [k, ADAM_LR]), tone: 'muted', width: 2, dashed: true }], opacity: 0,
    });
    const decayBars = s.bars({
      x: 795, y: 392, w: 360, h: 280, horizontal: true, labelW: 150, values: [0.1 / 0.1, 0.1 / 10, 0.1, 0.1], max: 1, digits: 2, tone: 'rose', hl: [2, 3], hlTone: 'green',
      labels: ['L2, small gradients', 'L2, large gradients', 'AdamW, small', 'AdamW, large'], title: 'shrink per step, in units of η·θ', opacity: 0,
    });
    const LOG = (path) => path.map((q, k) => [k, Math.log10(Math.max(loss(q), 1e-6))]);
    const lossSer = (on) => [[sgd, 'blue', on.sgd], [mom.path, 'teal', on.mom], [adam.path, 'violet', on.adam], [adamS.path, 'violet', on.sch]].map(([path, tone, o], i) => ({ points: LOG(path), tone, width: 2.5, dashed: i === 2 && !!on.sch, opacity: o ? 1 : 0 }));
    const lossPlot = s.plot({ x: 795, y: 432, w: 360, h: 212, xRange: [0, N], yRange: [-4, 1.5], xLabel: 'step', title: 'log₁₀ of the loss, step by step', series: lossSer({}), opacity: 0 });
    const lower = [work, momTab, adamTab, corrBars, lrPlot, decayBars, lossPlot];
    const only = (el, curves) => { s.hide(lower); if (el) el.show(); if (curves) lossPlot.set({ opacity: 1, series: lossSer(curves) }); };

    s.step('A narrow valley', `This loss has two parameters. It rises ${K} times faster across the valley (θ₂) than along it (θ₁). Shapes like this are common in real networks, and they are what separates one optimiser from another.`, () => {});

    s.step('SGD: one step', `The gradient at the start is ${vec(g0, 0)}: it points mostly across the valley. SGD moves by −η·g = ${vec(g0.map((g) => -eta * g))}, ${START[1] * sgd[1][1] < 0 ? 'jumping over the valley floor to the other wall' : 'heading mainly for the valley floor'}.`, () => {
      surf.set({ series: series({ sgd: { k: 1 } }), points: dots(sgd, 1, 'blue') });
      rule.set({ title: 'SGD', lines: ['g = gradient of the loss', 'θ ← θ − η·g', `η = ${eta}`] });
      work.set({ title: 'step 1 by hand', lines: [`g     = ${vec(g0, 0)}`, `−η·g  = ${vec(g0.map((g) => -eta * g))}`, `new θ = ${vec(sgd[1])}`] });
    });

    s.step(diverges ? 'SGD diverges' : 'SGD: thirty steps', diverges
      ? `Each step multiplies θ₂ by 1 − ${K}η = ${f(fy)}. Its size is above 1, so the zig-zag grows without limit. With this valley any η above ${f(2 / K, 1)} diverges, however gentle the other direction is.`
      : `Each step multiplies θ₂ by 1 − ${K}η = ${f(fy)} and θ₁ by 1 − η = ${f(fx)}. The steep direction caps η below ${f(2 / K, 1)}, so progress along the valley is slow: after ${N} steps the loss is ${fl(Ls)}.`, () => {
      surf.set({ series: series({ sgd: { k: N } }), points: dots(sgd, N, 'blue') });
      lossPlot.set({ opacity: 1, series: lossSer({ sgd: 1 }) });
      work.set({ title: 'why it is slow', lines: [`θ₂ ← (1 − ${K}η)·θ₂ = ${f(fy)}·θ₂`, `θ₁ ← (1 − η)·θ₁  = ${f(fx)}·θ₁`, `loss after ${N} steps: ${fl(Ls)}`] });
    });

    s.step('Momentum: keep a velocity', `Momentum adds each gradient to a velocity that fades by β = ${beta} per step, and moves along the velocity. ${beta === 0 ? 'With β = 0 nothing is remembered: v equals g.' : `Along the valley (g₁) the gradients agree, so v₁ grows beyond g₁; across it (g₂) ${flips ? 'they change sign and partly cancel' : 'they keep their sign in these steps, so nothing cancels yet'}.`}`, () => {
      surf.set({ series: series({ sgd: { k: N, thin: true }, mom: { k: 3 } }), points: dots(mom.path, 3, 'teal') });
      rule.set({ title: 'momentum', lines: ['v ← β·v + g', 'θ ← θ − η·v', `β = ${beta}    η = ${eta}`] });
      only(momTab);
    });

    s.step('Momentum: thirty steps', `After ${N} steps momentum reaches a loss of ${fl(Lm)}; plain SGD reached ${fl(Ls)}. ${beta === 0 ? 'With β = 0 the velocity is just the gradient, so the two are identical.' : atLimit ? `This η is at momentum's own stability limit, 2(1 + β)/${K} = ${f(momLimit)}: θ₂ swings without settling, so the loss stays high.` : diverges && Lm < 1 ? 'Averaging the alternating gradients keeps it stable at a learning rate where plain SGD blew up.' : Lm < Ls ? 'The built-up velocity carries it along the valley floor faster.' : 'Here the velocity overshoots: too much momentum for this learning rate.'}`, () => {
      surf.set({ series: series({ sgd: { k: N, thin: true }, mom: { k: N } }), points: dots(mom.path, N, 'teal') });
      only(work, { sgd: 1, mom: 1 });
      work.set({ title: `after ${N} steps`, lines: [`SGD       loss ${fl(Ls)}`, `momentum  loss ${fl(Lm)}`, `steady gradient: v → g / (1 − β)`] });
    });

    s.step('Adam: scale each parameter', `Adam divides the averaged gradient m̂ by √v̂, the typical size of that parameter's gradient. On step 1 the gradients are ${f(g0[0], 0)} and ${f(g0[1], 0)}, yet both parameters move by the same distance: the learning rate, fixed at ${ADAM_LR} for this toy.`, () => {
      surf.set({ series: series({ sgd: { k: N, thin: true }, mom: { k: N, thin: true }, adam: { k: 1 } }), points: dots(adam.path, 1, 'violet') });
      rule.set({ title: 'Adam', lines: ['m ← β₁·m + (1−β₁)·g', 'v ← β₂·v + (1−β₂)·g²', 'θ ← θ − η · m̂ / (√v̂ + ε)'] });
      only(adamTab);
    });

    s.step('Bias correction', `m and v start at 0, so after one step m is only (1 − β₁)·g = ${f(a1.m[0], 1)}, a tenth of the gradient. Dividing by 1 − β₁ᵗ restores it: m̂ = ${f(a1.mh[0], 1)}. The correction is 10 at step 1 and close to 1 by step 30.`, () => {
      rule.set({ title: 'bias correction', lines: ['m̂ = m / (1 − β₁ᵗ)', 'v̂ = v / (1 − β₂ᵗ)', `β₁ = ${B1}   β₂ = ${B2}   ε = 1e−8`] });
      only(corrBars);
    });

    s.step('Adam: thirty steps', `Adam moves at a similar speed in both directions whatever the gradient sizes, so it does not zig-zag between the walls. With a constant learning rate it overshoots the minimum and circles: after ${N} steps the loss is ${fl(La)}.`, () => {
      surf.set({ series: series({ sgd: { k: N, thin: true }, mom: { k: N, thin: true }, adam: { k: N } }), points: dots(adam.path, N, 'violet') });
      rule.set({ title: 'Adam', lines: ['m ← β₁·m + (1−β₁)·g', 'v ← β₂·v + (1−β₂)·g²', 'θ ← θ − η · m̂ / (√v̂ + ε)'] });
      only(work, { sgd: 1, mom: 1, adam: 1 });
      work.set({ title: `after ${N} steps`, lines: [`Adam, constant η = ${ADAM_LR}`, `loss ${fl(La)}, still circling`, 'each step is about η long'] });
    });

    s.step('Warm up, then decay', `A schedule changes η over time: a linear warm-up for ${WARM} steps, then a cosine decay to zero. The same Adam run now shrinks its steps as it arrives and settles: loss ${fl(Lsch)} instead of ${fl(La)}.`, () => {
      surf.set({ series: series({ adam: { k: N, thin: true }, sch: { k: N } }), points: dots(adamS.path, N, 'violet') });
      rule.set({ title: 'learning-rate schedule', lines: [`steps 1–${WARM}: η rises linearly`, `steps ${WARM + 1}–${N}: cosine decay to 0`, `peak η = ${ADAM_LR}`] });
      only(lrPlot);
    });

    s.step('AdamW: decay done separately', 'An L2 penalty adds λ·θ to the gradient, where Adam divides it by √v̂. Taking √v̂ as roughly the gradient size, a weight with gradients near 0.1 is shrunk about 100 times more per step than an equal weight with gradients near 10. AdamW shrinks both by η·λ·θ.', () => {
      rule.set({ title: 'weight decay', lines: ['Adam + L2:  g ← g + λ·θ, then ÷ √v̂', 'AdamW:      θ ← θ − η·λ·θ, separately', 'toy: λ = 0.1, assume √v̂ ≈ |g|'] });
      only(decayBars);
    });

    s.step('Same gradient, different steps', 'SGD: one step size for all. Momentum: remember the direction. Adam: a step size per parameter. On a two-parameter toy, momentum can finish lower; Adam pays off when millions of weights have untuned scales. AdamW plus a schedule is the usual transformer choice.', () => {
      surf.set({ series: series({ sgd: { k: N }, mom: { k: N }, sch: { k: N } }), points: dots(adamS.path, N, 'violet'), title: 'blue: SGD · teal: momentum · violet: Adam with schedule' });
      rule.set({ title: 'typical use', lines: ['SGD + momentum     many vision models', 'Adam / AdamW       most deep learning', 'AdamW + schedule   transformers'] });
      only(work, { sgd: 1, mom: 1, sch: 1 });
      work.set({ title: `loss after ${N} steps`, lines: [`SGD, η = ${eta}`.padEnd(26) + fl(Ls), `momentum, β = ${beta}`.padEnd(26) + fl(Lm), `Adam + schedule`.padEnd(26) + fl(Lsch)] });
    });
  },
};
