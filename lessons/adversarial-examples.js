// Adversarial examples with the Fast Gradient Sign Method, on a logistic classifier
// trained in code on 5×5 images. Every number on screen is computed from that model.
const N = 5, D = N * N;
const HI = 0.7, LO = 0.3, NOISE = 0.12, SEED = 5;
const ITERS = 800, LR = 0.5, L2 = 0.003, ADV_EPS = 0.1;
const EPS_MAX = 0.3;

export default {
  id: 'adversarial-examples',
  title: 'Adversarial examples',
  tagline: 'Nudge every input value a little in the direction the model is most sensitive to, and its answer flips.',

  mechanism: [
    {
      h: 'An attack on the input, not the model',
      p: [
        'An adversarial example is an input that has been changed slightly, on purpose, so that a trained model gives the wrong answer. The model\'s weights are not touched and the training data is not touched. The attack happens when the model is used, which is why standards such as NIST AI 100-2 call it an evasion attack.',
        'The surprising part, first reported by Szegedy and colleagues in 2013, is how small the change can be. An image that a model labels correctly with high confidence can be turned into one it labels wrongly with high confidence, while a person sees the same picture.',
      ],
    },
    {
      h: 'The gradient with respect to the input',
      p: [
        'Training computes the gradient of the loss with respect to the weights and moves the weights to make the loss smaller. An attacker computes the gradient of the same loss with respect to the input and moves the input to make the loss larger. The machinery is identical: backpropagation, run one layer further back to the pixels.',
        'For the logistic classifier in the animation the result is short enough to read: the gradient for each pixel is the model\'s error (p − y) times that pixel\'s weight. The Fast Gradient Sign Method of Goodfellow, Shlens and Szegedy (2014) keeps only the sign of each entry and steps every pixel by the same small amount ε in that direction.',
      ],
      formula: 'x′ = x + ε · sign( ∇ₓ L(x, y) )        for logistic regression: ∇ₓ L = (p − y) · w',
    },
    {
      h: 'Why small steps add up',
      p: [
        'Each pixel moves by only ε, but every pixel moves the way that hurts. In a linear model the score therefore changes by ε times the sum of the absolute weights, Σ|w|. With many inputs that sum is large, so a small ε produces a large change in the score. Goodfellow and colleagues argued that this near-linear behaviour, not some exotic flaw, is the main cause. Random noise of the same size does little, because its ups and downs cancel.',
        'In this 25-pixel toy the flip needs a step you can see. Real image models have hundreds of thousands of inputs and lean on many faint patterns that people do not notice, so far smaller steps work: the paper\'s well-known ImageNet example used ε = 0.007, about one brightness level in 256, to turn a correct "panda" into a confident "gibbon". Ilyas and colleagues (2019) showed that models really do use such faint but predictive features.',
      ],
      formula: 'score change = ε · Σ|wᵢ|',
    },
    {
      h: 'Defences, in honest terms',
      p: [
        'Adversarial training is the defence with the best record: generate adversarial examples against the current model during training and train on them, as Madry and colleagues formalised in 2017 using a stronger multi-step attack. It makes the model stop relying on fragile features. It costs more compute, usually some accuracy on clean inputs, and it only protects against the kind and size of change it was trained on.',
        'Input checks, such as smoothing, compression or a detector in front of the model, raise the cost of an attack, but many published ones were later broken by attackers who adapted to them. Treat robustness as a number you measure under attack, not a property you have. Around the model, the usual controls still help: do not return raw scores if labels are enough, rate-limit and monitor queries, and keep a person or a second system in the loop for high-stakes decisions.',
        'This is not only about pictures. Stickers on road signs fool vision models, malware authors change bytes that do not affect behaviour to slip past a classifier, fraudsters adjust amounts and timing to stay under a fraud model\'s threshold, and gradient-guided search finds strings that push language models past their safety training.',
      ],
    },
  ],

  toolsNote: 'Attack libraries exist so defenders can measure robustness before an attacker does. All of them compute the gradient with respect to the input, then vary how the step is taken.',
  tools: [
    { name: 'PyTorch autograd', kind: 'framework', note: 'Set x.requires_grad_(True), run the forward pass and call loss.backward(): x.grad now holds the gradient with respect to the input. FGSM is then one line: x + eps * x.grad.sign().' },
    { name: 'Adversarial Robustness Toolbox (ART)', kind: 'library', note: 'Wraps a model from any major framework and runs evasion attacks against it (FGSM, projected gradient descent, black-box methods), plus an adversarial trainer and input-preprocessing defences.' },
    { name: 'Foolbox', kind: 'library', note: 'Runs many attacks on PyTorch, TensorFlow and JAX models and searches for the smallest perturbation that changes the label, which gives a robustness measurement per input.' },
    { name: 'RobustBench', kind: 'benchmark', note: 'A public leaderboard that evaluates image models with a fixed ensemble of strong attacks at a fixed ε, so robustness claims can be compared on equal terms.' },
    { name: 'MITRE ATLAS', kind: 'knowledge base', note: 'Catalogues the attack as Evade AI Model (AML.T0015) and Craft Adversarial Data (AML.T0043), with case studies of real systems and mitigations to map your controls against.' },
  ],

  pipeline: {
    stages: ['Train', 'Test on clean data', 'Test under attack', 'Deploy behind an API', 'Monitor inputs and queries'],
    active: 2,
    note: 'Evasion happens at inference, but the defence starts earlier: robustness is measured with attacks before release, and adversarial training feeds those attacks back into the training loop.',
  },

  pitfalls: [
    'Reporting only clean accuracy. A model can be 100% accurate on the test set and 0% accurate under attack, as the toy shows once ε reaches 0.25.',
    'Believing the attacker needs your weights. Adversarial examples often transfer between models trained for the same task, and gradients can be estimated from queries alone.',
    'Trusting a defence that hides the gradient. Preprocessing tricks that merely make the gradient hard to compute have repeatedly been broken by adapted attacks.',
    'Assuming adversarial training makes a model safe. It raises the ε needed, for the perturbation type it was trained on, and usually costs some clean accuracy.',
    'Thinking the perturbation must be invisible. In fraud, spam and malware the attacker only needs the change to keep the input working for them.',
  ],

  takeaways: [
    'An adversarial example changes the input at test time; the model and its training data are untouched.',
    'FGSM steps every input value by ε in the direction of the sign of the loss gradient with respect to the input.',
    'In a linear model the score moves by ε · Σ|w|, so many small coordinated changes add up while random noise cancels.',
    'Adversarial training helps and has a cost; robustness must be measured under attack and is not a solved problem.',
  ],

  sources: [
    { title: 'Goodfellow, Shlens, Szegedy, "Explaining and Harnessing Adversarial Examples" (2014)', url: 'https://arxiv.org/abs/1412.6572' },
    { title: 'Szegedy et al., "Intriguing properties of neural networks" (2013)', url: 'https://arxiv.org/abs/1312.6199' },
    { title: 'Madry et al., "Towards Deep Learning Models Resistant to Adversarial Attacks" (2017)', url: 'https://arxiv.org/abs/1706.06083' },
    { title: 'Ilyas et al., "Adversarial Examples Are Not Bugs, They Are Features" (2019)', url: 'https://arxiv.org/abs/1905.02175' },
    { title: 'NIST AI 100-2 E2025, "Adversarial Machine Learning: A Taxonomy and Terminology of Attacks and Mitigations" (2025)', url: 'https://csrc.nist.gov/pubs/ai/100/2/e2025/final' },
  ],

  build(s) {
    const { u } = s;
    const eps = s.slider('eps', { label: 'Step size ε', min: 0, max: EPS_MAX, step: 0.01, value: 0.1 });
    const which = s.select('input', { label: 'Input image', options: [{ value: 'vertical', label: 'A vertical stripe' }, { value: 'horizontal', label: 'A horizontal stripe' }], value: 'vertical' });

    // ---- data: 5×5 images with a bright stripe down the middle (class 1) or across it (class 0), plus noise
    const template = (c) => u.range(D, (i) => ((c ? i % N === 2 : Math.floor(i / N) === 2) ? HI : LO));
    const gen = (seed, n) => { const r = u.rng(seed); return u.range(n, (i) => ({ x: template(i % 2).map((v) => u.clamp(v + NOISE * u.gauss(r), 0, 1)), y: i % 2 })); };
    const trainSet = gen(SEED, 40), testSet = gen(SEED + 50, 200);
    const clip = (v) => u.clamp(v, 0, 1);

    // ---- the model: logistic regression by gradient descent; advEps > 0 trains on FGSM copies instead
    const fit = (advEps) => {
      const w = new Array(D).fill(0); let b = 0;
      for (let it = 0; it < ITERS; it++) {
        const g = new Array(D).fill(0); let gb = 0;
        for (const ex of trainSet) {
          const dir = ex.y ? -1 : 1;                       // sign of (p − y)
          const x = advEps ? ex.x.map((v, j) => clip(v + advEps * dir * Math.sign(w[j]))) : ex.x;
          const e = u.sigmoid(u.dot(w, x) + b) - ex.y;
          for (let j = 0; j < D; j++) g[j] += e * x[j]; gb += e;
        }
        for (let j = 0; j < D; j++) w[j] -= LR * (g[j] / trainSet.length + L2 * w[j]);
        b -= LR * gb / trainSet.length;
      }
      return { w, b };
    };
    const model = fit(0), robust = fit(ADV_EPS);
    const score = (m, x) => u.dot(m.w, x) + m.b;
    const fgsm = (m, x, y, e) => { const p = u.sigmoid(score(m, x)); return x.map((v, j) => clip(v + e * Math.sign((p - y) * m.w[j]))); };
    const accUnder = (m, e) => testSet.filter((ex) => (score(m, fgsm(m, ex.x, ex.y, e)) > 0 ? 1 : 0) === ex.y).length / testSet.length;

    // ---- the chosen input
    const y = which === 'vertical' ? 1 : 0;
    const names = ['horizontal', 'vertical'];
    const me = names[y], other = names[1 - y];
    const x = testSet[y ? 1 : 0].x;
    const z = score(model, x), p = u.sigmoid(z);
    const grad = model.w.map((wj) => (p - y) * wj);
    const sign = grad.map((g) => Math.sign(g));
    const xa = fgsm(model, x, y, eps);
    const za = score(model, xa), pa = u.sigmoid(za);
    const conf = (pp) => (y ? pp : 1 - pp);              // confidence in the true class
    const l1 = u.sum(model.w.map(Math.abs));
    const flipped = (za > 0 ? 1 : 0) !== y;
    // the smallest ε (to 0.001) at which the label changes, found by scanning
    let epsStar = null;
    for (let e = 0; e <= 0.6; e += 0.001) { if ((score(model, fgsm(model, x, y, e)) > 0 ? 1 : 0) !== y) { epsStar = e; break; } }
    const curve = u.range(61, (i) => { const e = (EPS_MAX * i) / 60; return [e, conf(u.sigmoid(score(model, fgsm(model, x, y, e))))]; });
    // random ±ε patterns of the same size, 200 of them
    const rr = u.rng(77);
    const randZ = u.range(200, () => score(model, x.map((v) => clip(v + eps * (rr() < 0.5 ? -1 : 1)))));
    const randShift = u.mean(randZ.map((v) => Math.abs(v - z)));
    const randFlips = randZ.filter((v) => (v > 0 ? 1 : 0) !== y).length;
    const randConf = conf(u.sigmoid(u.mean(randZ)));
    // robustness of the two models on 200 test images
    const sweep = u.range(31, (i) => (EPS_MAX * i) / 30);
    const accStd = sweep.map((e) => accUnder(model, e)), accRob = sweep.map((e) => accUnder(robust, e));
    const aStd = accUnder(model, eps), aRob = accUnder(robust, eps);
    const aStdMax = accUnder(model, EPS_MAX), aRobMax = accUnder(robust, EPS_MAX);
    const nearZero = (m) => m.w.filter((v) => Math.abs(v) < 0.05).length;
    const pct = (v) => Math.round(v * 100);
    const grid = (v) => u.range(N, (r) => v.slice(r * N, r * N + N));
    const maxW = Math.max(...model.w.map(Math.abs), ...robust.w.map(Math.abs));
    const maxG = Math.max(...grad.map(Math.abs), 1e-6);

    // ---- layout: the equation x + ε·sign = x′ across the top; readouts and charts below
    const CELL = 44, GAP = 3, MY = 172;
    const mX = s.matrix({ x: 150, y: MY, cell: CELL, gap: GAP, values: grid(x), range: [0, 1], showValues: true, digits: 2, tone: 'blue', title: `input x · a ${me} stripe` });
    const mG = s.matrix({ x: 470, y: MY, cell: CELL, gap: GAP, values: grid(model.w), range: [-maxW, maxW], diverging: true, showValues: true, digits: 1, tone: 'violet', title: 'weights w', opacity: 0 });
    const mA = s.matrix({ x: 790, y: MY, cell: CELL, gap: GAP, values: grid(x), range: [0, 1], showValues: true, digits: 2, tone: 'amber', title: 'adversarial x′', opacity: 0 });
    const op1 = s.text({ x: 310, y: MY, text: '+ ε ×', size: 24, weight: 600, tone: 'ink', opacity: 0 });
    const op2 = s.text({ x: 630, y: MY, text: '=', size: 26, weight: 600, tone: 'ink', opacity: 0 });
    const hint = s.text({ x: 800, y: MY, text: 'each cell is one pixel\n0 = dark, 1 = bright', size: 19, tone: 'muted', mono: true });
    const RX = 36;
    const hClean = s.text({ x: RX, y: 326, anchor: 'start', text: 'original image', size: 14.5, weight: 600, tone: 'blue' });
    const rZ = s.number({ x: RX, y: 352, anchor: 'start', value: z, prefix: 'score z     = ', digits: 2, size: 17, tone: 'ink' });
    const rP = s.number({ x: RX, y: 378, anchor: 'start', value: p, prefix: 'p(vertical) = ', digits: 2, size: 17, tone: 'ink' });
    const hAdv = s.text({ x: RX, y: 420, anchor: 'start', text: `after the step, ε = ${eps.toFixed(2)}`, size: 14.5, weight: 600, tone: 'amber', opacity: 0 });
    const rZa = s.number({ x: RX, y: 446, anchor: 'start', value: z, prefix: 'score z     = ', digits: 2, size: 17, tone: 'ink', opacity: 0 });
    const rPa = s.number({ x: RX, y: 472, anchor: 'start', value: p, prefix: 'p(vertical) = ', digits: 2, size: 17, tone: 'ink', opacity: 0 });
    const verdict = s.text({ x: RX, y: 516, anchor: 'start', text: `label: ${me}`, size: 19, weight: 600, tone: 'green' });
    const confPlot = s.plot({
      x: 468, y: 426, w: 372, h: 236, xRange: [0, EPS_MAX], yRange: [0, 1], xLabel: 'step size ε', title: `confidence in "${me}" as ε grows`,
      series: [{ points: curve, tone: 'rose', width: 3 }],
      lines: [
        { x1: 0, y1: 0.5, x2: EPS_MAX, y2: 0.5, tone: 'muted', width: 1.5, dashed: true, opacity: 1 },
        { x1: epsStar ?? EPS_MAX, y1: 0, x2: epsStar ?? EPS_MAX, y2: 1, tone: 'amber', width: 2.5, dashed: true, opacity: 0 },
      ],
      marks: [{ x: eps, y: conf(pa), tone: 'amber', r: 8, label: `ε = ${eps.toFixed(2)}: ${conf(pa).toFixed(2)}`, opacity: 1 }],
      opacity: 0,
    });
    const bars = s.bars({
      x: 824, y: 410, w: 312, h: 204, horizontal: true, labelW: 112, labels: ['original', 'random ±ε', 'gradient ±ε'], values: [conf(p), conf(p), conf(p)], max: 1, digits: 2,
      tone: 'blue', hl: 2, hlTone: 'rose', title: `confidence at ε = ${eps.toFixed(2)}`, opacity: 0,
    });
    const robPlot = s.plot({
      x: 824, y: 426, w: 312, h: 236, xRange: [0, EPS_MAX], yRange: [0, 100], xLabel: 'ε · rose: standard, green: hardened', title: 'accuracy under attack (%)',
      series: [
        { points: sweep.map((e, i) => [e, pct(accStd[i])]), tone: 'rose', width: 3 },
        { points: sweep.map((e, i) => [e, pct(accRob[i])]), tone: 'green', width: 3 },
      ],
      lines: [{ x1: eps, y1: 0, x2: eps, y2: 100, tone: 'amber', width: 2, dashed: true, opacity: 1 }],
      regions: [{ x0: 0.25, y0: 0, x1: EPS_MAX, y1: 100, tone: 'rose', opacity: 0 }],
      opacity: 0,
    });
    const USES = [['Images', 'stickers on real objects'], ['Malware', 'bytes changed, behaviour kept'], ['Fraud', 'amounts and timing tuned'], ['Language models', 'strings found by gradient search']];
    const uses = USES.map(([label, sub], i) => s.box({ x: 150, y: 334 + i * 62, w: 244, h: 54, label, sub, size: 15, tone: 'ink', opacity: 0 }));
    const readouts = [hClean, rZ, rP, hAdv, rZa, rPa, verdict];

    const showAttack = () => {
      hint.hide();
      mA.set({ opacity: 1, values: grid(xa) });
      s.show(op1, op2);
    };

    // ---- steps
    s.step('An image and a verdict', `A small model has learned to tell a vertical stripe from a horizontal one in 5×5 images. For this ${me} stripe it outputs p(vertical) = ${p.toFixed(2)}: it is ${pct(conf(p))}% sure of the right answer.`, () => {});

    s.step('How the model decides', `It is logistic regression: one learned weight per pixel. The score is z = w·x + b = ${z.toFixed(2)}, and p = sigmoid(z). Positive weights vote "vertical", negative ones vote "horizontal". The weights will not be changed.`, () => {
      mG.show().pulse();
      hint.set({ text: 'z = w · x + b\np = sigmoid(z)', tone: 'violet' });
    });

    s.step('Gradient for the input', `Training asks how to change the weights to lower the loss. The attacker asks how to change the pixels to raise it. For this model the answer is (p − y)·w = ${(p - y).toFixed(3)} × w: one number per pixel.`, () => {
      mG.set({ values: grid(grad), range: [-maxG, maxG], digits: 2, tone: 'rose', title: '∇ₓ loss = (p − y) · w' });
      hint.set({ text: 'training: ∂loss/∂w\nattack:   ∂loss/∂x', tone: 'rose' });
    });

    s.step('Keep only the sign', 'The Fast Gradient Sign Method throws away the sizes and keeps the direction for each pixel: +1 means raising this pixel raises the loss, −1 means lowering it does.', () => {
      mG.set({ values: grid(sign), range: [-1, 1], digits: 0, title: 'sign( ∇ₓ loss )' });
      hint.set({ text: 'x′ = x + ε · sign(∇ₓ loss)' });
    });

    s.step('One step of size ε', eps === 0
      ? 'Move every pixel by ε in its harmful direction: x′ = x + ε·sign(∇ₓ loss). The slider is at ε = 0, so x′ is the original image. Raise it to see the attack.'
      : `Move every pixel by ε = ${eps.toFixed(2)} in its harmful direction: x′ = x + ε·sign(∇ₓ loss), kept between 0 and 1. No pixel changes by more than ${eps.toFixed(2)}${eps <= NOISE ? `, which is within the random noise each pixel already carries (about ${NOISE})` : ''}.`, () => {
      showAttack();
    });

    s.step(eps === 0 ? 'No step, no change' : 'The score moves a lot', eps === 0
      ? `With ε = 0 no pixel moves, so the score stays at ${z.toFixed(2)} and p(vertical) at ${p.toFixed(2)}. Each pixel would shift the score by ε × |w|, and all in the same direction. Raise the slider to see them add up.`
      : `Every pixel pushes the same way, so the shifts add up: about ε × Σ|w| = ${eps.toFixed(2)} × ${l1.toFixed(1)} = ${(eps * l1).toFixed(2)}. The score goes from ${z.toFixed(2)} to ${za.toFixed(2)} and p(vertical) from ${p.toFixed(2)} to ${pa.toFixed(2)}.`, () => {
      s.show(hAdv, rZa, rPa);
      rZa.set({ value: za }); rPa.set({ value: pa });
      verdict.set({ text: `label: ${flipped ? other : me}${flipped ? ' (wrong)' : ''}`, tone: flipped ? 'rose' : 'green' });
    });

    s.step('Confidence falls with ε', `Repeat for every step size. Confidence in "${me}" slides from ${conf(p).toFixed(2)} at ε = 0 to ${curve[60][1].toFixed(2)} at ε = ${EPS_MAX.toFixed(2)}. At the slider's ε = ${eps.toFixed(2)} it is ${conf(pa).toFixed(2)}.`, () => {
      confPlot.show();
    });

    s.step('The flip point', epsStar == null
      ? 'Where the curve crosses 0.5 the label changes. For this image that does not happen inside the range tested.'
      : `The curve crosses 0.5 at ε = ${epsStar.toFixed(3)}: from there the model says "${other}". At the slider's ε = ${eps.toFixed(2)} the label ${flipped ? `has flipped to "${other}"` : `is still "${me}"`}. Simple estimate: |z| ÷ Σ|w| = ${(Math.abs(z) / l1).toFixed(3)}.`, () => {
      confPlot.set({ lines: [
        { x1: 0, y1: 0.5, x2: EPS_MAX, y2: 0.5, tone: 'muted', width: 1.5, dashed: true, opacity: 1 },
        { x1: epsStar ?? EPS_MAX, y1: 0, x2: epsStar ?? EPS_MAX, y2: 1, tone: 'amber', width: 2.5, dashed: true, opacity: epsStar == null ? 0 : 1 },
      ] });
      verdict.pulse();
    });

    s.step('Random noise does not', eps === 0
      ? 'A fair comparison is random noise of the same size: every pixel moved by ε with a random sign. With ε = 0 neither moves anything, so the three bars are equal. Raise the slider to compare.'
      : `Change every pixel by the same ε but with random signs, 200 times. The score moves by ${randShift.toFixed(2)} on average, against ${Math.abs(za - z).toFixed(2)} for the gradient signs, and ${randFlips} of 200 tries flip the label. Direction matters, not size.`, () => {
      bars.set({ opacity: 1, values: [conf(p), randConf, conf(pa)] });
    });

    s.step('Train on the attack', `Adversarial training: retrain on images already attacked at ε = ${ADV_EPS}. The new weights drop the faint background pixels (${nearZero(robust)} of 25 near zero, was ${nearZero(model)}). Attacked at ε = ${eps.toFixed(2)}, accuracy is ${pct(aRob)}% against ${pct(aStd)}% before.`, () => {
      bars.hide();
      robPlot.show();
      mG.set({ values: grid(robust.w), range: [-maxW, maxW], digits: 1, tone: 'violet', title: 'weights after adversarial training' });
      s.hide(op1, op2);
      mA.set({ opacity: 0.25 });
    });

    s.step('Not a solved problem', `It buys margin, not immunity. At ε = ${EPS_MAX.toFixed(2)} the hardened model scores ${pct(aRobMax)}% and the standard one ${pct(aStdMax)}%. Input filters and detectors add cost for an attacker but have often been bypassed. Measure accuracy under attack.`, () => {
      robPlot.set({ regions: [{ x0: 0.25, y0: 0, x1: EPS_MAX, y1: 100, tone: 'rose', opacity: 1 }] });
    });

    s.step('Where this matters', 'The same recipe works wherever a model scores inputs an attacker controls. One idea to keep: a small change in the worst direction beats a large change in a random one, so test models under attack.', () => {
      s.hide(readouts);
      uses.forEach((b) => b.show());
      mG.set({ values: grid(sign), range: [-1, 1], digits: 0, tone: 'rose', title: 'sign( ∇ₓ loss )' });
      showAttack();
    });
  },
};
