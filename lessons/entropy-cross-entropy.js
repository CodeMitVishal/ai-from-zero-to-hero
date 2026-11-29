// Entropy, cross-entropy and KL divergence on a four-outcome weather forecast, then the classification loss.
const OUT = ['sun', 'cloud', 'rain', 'snow'];
const P = [0.5, 0.25, 0.125, 0.125];              // what actually happens
const MODELS = {
  'uniform (knows nothing)': [0.25, 0.25, 0.25, 0.25],
  'close to reality': [0.4, 0.3, 0.15, 0.15],
  'perfect (q = p)': [0.5, 0.25, 0.125, 0.125],
  'confidently wrong': [0.05, 0.05, 0.1, 0.8],
};
const TRUE_CLASS = 2;                             // one-hot part: it rained
const SEQ = ['the', 'cat', 'sat', 'down'];
const g = (v, d = 3) => { const n = Number(v.toFixed(d)); return String(n === 0 ? 0 : n); };
const log2 = Math.log2;

export default {
  id: 'entropy-cross-entropy',
  title: 'Entropy and cross-entropy',
  tagline: 'Surprise, measured in bits. Averaged over reality it is entropy; averaged using a model\'s beliefs it is the loss that trains classifiers and LLMs.',

  mechanism: [
    {
      h: 'Surprise',
      p: [
        'An event you were sure of tells you nothing when it happens. An event you thought unlikely tells you a lot. Information theory measures this as the negative logarithm of the event\'s probability: certain events score 0 and the score grows without limit as the probability approaches 0.',
        'The logarithm makes surprise add up: two independent events together carry the sum of their individual surprises, because their probabilities multiply. With log base 2 the unit is the bit, and one bit is the surprise of a fair coin flip. With the natural log the unit is the nat.',
      ],
      formula: 'surprise(x) = −log p(x)',
    },
    {
      h: 'Entropy: the average surprise of a distribution',
      p: [
        'Entropy is the surprise you should expect on average when outcomes are drawn from a distribution p. Weight each outcome\'s surprise by how often it occurs and add them up.',
        'A distribution concentrated on one outcome has entropy 0. A uniform distribution has the highest entropy possible for its number of outcomes. Entropy is a property of reality, not of any model: it is the unavoidable uncertainty.',
      ],
      formula: 'H(p) = −Σ p(x) · log p(x)',
    },
    {
      h: 'Cross-entropy and KL divergence',
      p: [
        'Now suppose outcomes follow p but you measure surprise using a model\'s probabilities q. The average is the cross-entropy H(p, q). It is never smaller than H(p), and it equals H(p) only when q matches p exactly.',
        'The excess is the Kullback-Leibler divergence KL(p‖q): the extra surprise you pay for believing q when the truth is p. It is zero or positive, and it is not symmetric, so KL(p‖q) and KL(q‖p) generally differ and KL is not a distance.',
      ],
      formula: 'H(p, q) = −Σ p(x) · log q(x) = H(p) + KL(p‖q)',
    },
    {
      h: 'Why it is the loss function',
      p: [
        'In classification the label says one class happened, so p puts probability 1 on it and 0 elsewhere. The sum collapses to a single term: minus the log of the probability the model gave to the correct class. This is the negative log-likelihood.',
        'Averaging it over a dataset and minimising it is the same as maximising the probability the model assigns to the data, which is maximum-likelihood estimation. For a language model the average is taken over tokens, and its exponential is the perplexity: roughly the number of equally likely choices the model is hesitating between.',
      ],
      formula: 'loss = −log q(correct class)        perplexity = exp(mean loss in nats)',
    },
  ],

  toolsNote: 'Every framework ships this loss. They all compute minus the log of the probability assigned to the correct class, in nats, usually straight from the raw scores for numerical stability.',
  tools: [
    { name: 'PyTorch nn.CrossEntropyLoss', kind: 'framework', note: 'Takes raw logits and class indices, applies log-softmax and picks out the negative log-probability of the correct class. Working from logits avoids taking the log of a rounded-off probability.' },
    { name: 'PyTorch F.kl_div', kind: 'framework', note: 'Computes KL divergence between two distributions. It expects the first argument as log-probabilities, a frequent source of mistakes. Used in distillation and variational models.' },
    { name: 'Keras CategoricalCrossentropy', kind: 'framework', note: 'The same loss for one-hot labels; the Sparse variant accepts integer class indices. from_logits=True makes it apply the softmax internally.' },
    { name: 'scikit-learn log_loss', kind: 'library', note: 'Evaluates predicted probabilities against true labels by averaging the negative log-probability of the correct class.' },
    { name: 'SciPy scipy.stats.entropy', kind: 'library', note: 'With one argument returns H(p); with two returns KL(p‖q). Natural log by default, with a base parameter for bits.' },
    { name: 'Optax softmax_cross_entropy', kind: 'library', note: 'The JAX counterpart: cross-entropy between logits and a label distribution, per example.' },
  ],

  pipeline: {
    stages: ['Logits', 'Softmax: probabilities q', 'Compare with labels p', 'Cross-entropy loss', 'Gradients and update'],
    active: 3,
    note: 'Cross-entropy turns "how wrong were the predicted probabilities?" into the single number that backpropagation then reduces.',
  },

  pitfalls: [
    'Mixing units. Log base 2 gives bits, the natural log gives nats, and 1 nat is about 1.44 bits. Frameworks report nats.',
    'Treating KL as a distance. KL(p‖q) and KL(q‖p) are different quantities that punish different mistakes.',
    'Expecting the loss to reach 0. Cross-entropy cannot go below the entropy of the data. If the labels are genuinely uncertain, some loss is irreducible.',
    'Applying softmax before a loss that expects logits. In PyTorch that silently applies softmax twice and flattens the gradients.',
    'Predicting exactly 0 for something that happens. The surprise is infinite, which is why implementations work from logits or clip probabilities.',
  ],

  takeaways: [
    'Surprise is −log p. Entropy is the average surprise of a distribution.',
    'Cross-entropy is the average surprise when reality follows p and the model believes q. It is at least the entropy.',
    'KL divergence is the gap between the two: zero only when the model matches reality.',
    'With one-hot labels the loss is −log q(correct), so minimising it is maximum likelihood.',
  ],

  sources: [
    { title: 'Shannon, "A Mathematical Theory of Communication" (1948)', url: 'https://people.math.harvard.edu/~ctm/home/text/others/shannon/entropy/entropy.pdf' },
    { title: 'Goodfellow, Bengio, Courville, "Deep Learning", ch. 3.13: Information Theory', url: 'https://www.deeplearningbook.org/contents/prob.html' },
    { title: 'PyTorch documentation: CrossEntropyLoss', url: 'https://pytorch.org/docs/stable/generated/torch.nn.CrossEntropyLoss.html' },
    { title: 'Andrej Karpathy, "Neural Networks: Zero to Hero" (makemore lectures)', url: 'https://karpathy.ai/zero-to-hero.html' },
    { title: 'Chip Huyen, "AI Engineering", ch. 3: language modelling metrics (table of contents)', url: 'https://github.com/chiphuyen/aie-book/blob/main/ToC.md' },
  ],

  build(s) {
    const { u } = s;
    const model = s.select('q', { label: 'Model\'s forecast q', options: Object.keys(MODELS), value: 'uniform (knows nothing)' });
    const c = s.slider('c', { label: 'One-hot part: model probability on the true class', min: 0.05, max: 0.95, step: 0.05, value: 0.7 });
    const Q = MODELS[model];

    // ---- the real arithmetic, in bits
    const sP = P.map((v) => -log2(v));
    const sQ = Q.map((v) => -log2(v));
    const H = u.sum(P.map((v, i) => v * sP[i]));
    const CE = u.sum(P.map((v, i) => v * sQ[i]));
    const KL = CE - H;
    // ---- one-hot label: only the true class counts
    const Q1 = [(1 - c) * 0.5, (1 - c) * 0.3, c, (1 - c) * 0.2];
    const P1 = OUT.map((_, i) => (i === TRUE_CLASS ? 1 : 0));
    const bits1 = -log2(c), nats1 = -Math.log(c);
    // ---- a four-token sequence: probability the model gave each correct next token
    const seqP = [0.5, 0.2, c, 0.1];
    const nll = seqP.map((v) => -Math.log(v));
    const like = seqP.reduce((a, b) => a * b, 1);
    const meanNll = u.mean(nll);
    const ppl = Math.exp(meanNll);

    // ---- helpers for the surprise plot
    const YB = 5, YN = 4;
    const bMax = Math.min(1, Math.max(...P, ...Q) * 1.15);
    const curveBits = u.sample((x) => -log2(x), 0.03, 1, 80);
    const curveNats = u.sample((x) => -Math.log(x), 0.03, 1, 80);
    const marksFor = (xs, names, fn, top, unit) => {
      // outcomes that share a probability share one label
      const seen = new Map();
      return xs.map((x, i) => {
        const key = x.toFixed(6);
        const first = !seen.has(key);
        if (first) seen.set(key, names.filter((_, j) => xs[j].toFixed(6) === key));
        const group = seen.get(key);
        const label = first ? `${group.length === names.length && names.length > 1 ? 'all' : group.join(', ')}: ${g(fn(x), 2)}${unit}` : '';
        return { x, y: Math.min(fn(x), top), tone: 'amber', r: 7, label, opacity: 1 };
      });
    };
    const hidden = OUT.map(() => ({ x: 0.5, y: 1, tone: 'amber', r: 7, label: '', opacity: 0 }));

    // ---- layout
    const sp = s.plot({
      x: 250, y: 262, w: 460, h: 440, xRange: [0, 1], yRange: [0, YB], xLabel: 'probability of the event', title: 'surprise = −log₂(probability), in bits',
      series: [{ points: curveBits, tone: 'rose', width: 3 }], marks: hidden,
    });
    const intro = s.text({ x: 740, y: 150, text: 'surprise(x) = −log₂ p(x)', size: 26 });
    const ex = s.text({ x: 740, y: 300, text: 'p = 1    →  0 bits\np = 1/2  →  1 bit\np = 1/4  →  2 bits\np = 1/8  →  3 bits', mono: true, size: 20, tone: 'muted', opacity: 0 });
    const bp = s.bars({ x: 620, y: 142, w: 230, h: 224, values: P, labels: OUT, max: bMax, digits: 3, tone: 'blue', title: 'reality p', opacity: 0 });
    const bq = s.bars({ x: 860, y: 142, w: 230, h: 224, values: Q, labels: OUT, max: bMax, digits: 3, tone: 'violet', title: 'model q', opacity: 0 });
    const sMax = Math.max(2.4, CE * 1.05);
    const sm = s.bars({ x: 740, y: 356, w: 470, h: 164, horizontal: true, values: [0, 0, 0], labels: ['H(p)', 'H(p, q)', 'KL(p‖q)'], max: sMax, labelW: 84, digits: 3, tone: 'blue', hlTone: 'amber', title: 'average surprise, in bits', opacity: 0 });
    const seq = s.bars({ x: 740, y: 142, w: 470, h: 224, values: seqP, labels: SEQ, max: 1, digits: 2, tone: 'violet', title: 'probability the model gave each correct next token', opacity: 0 });
    const rows = u.range(3, (i) => s.text({ x: 508, y: 300 + i * 40, anchor: 'start', text: '', size: 16, opacity: 0 }));
    const formula = s.text({ x: 740, y: 486, text: '', size: 18, opacity: 0 });

    s.step('Surprise', 'How much does an event tell you when it happens? Measure it as −log₂ of its probability. A certain event carries 0 bits. The less likely the event, the more surprising it is, without limit.', () => {});

    s.step('A coin flip is one bit', 'A fair coin lands heads with probability 1/2: surprise 1 bit. Halve the probability and the surprise goes up by exactly one more bit: 2 bits at 1/4, 3 bits at 1/8. That is what the logarithm buys.', () => {
      sp.set({ marks: [{ x: 0.5, y: 1, tone: 'amber', r: 7, label: '1/2: 1 bit', opacity: 1 }, { x: 0.25, y: 2, tone: 'amber', r: 7, label: '1/4: 2 bits', opacity: 1 }, { x: 0.125, y: 3, tone: 'amber', r: 7, label: '1/8: 3 bits', opacity: 1 }, hidden[3]] });
      ex.show();
    });

    s.step('A distribution', 'Now a whole distribution: tomorrow is sunny half the time, cloudy a quarter, and rain or snow an eighth each. Each outcome has its own surprise: 1, 2, 3 and 3 bits.', () => {
      s.hide(intro, ex);
      bp.show();
      sp.set({ marks: marksFor(P, OUT, (x) => -log2(x), YB, '') });
    });

    s.step('Entropy: average surprise', `Weight each surprise by how often it occurs: 0.5×1 + 0.25×2 + 0.125×3 + 0.125×3 = ${g(H)} bits. That average is the entropy H(p), the uncertainty built into the weather itself.`, () => {
      sm.set({ opacity: 1, values: [H, 0, 0], hl: 0 });
      formula.set({ opacity: 1, text: 'H(p) = −Σ p(x) · log₂ p(x)' });
    });

    s.step('A model makes a forecast', `A model does not know p. It has its own probabilities q: here ${Q.map((v) => g(v)).join(', ')}. The question is how good that forecast is.`, () => {
      bq.show().pulse();
      sm.set({ hl: -1 });
    });

    s.step('Cross-entropy', `Outcomes still arrive with frequencies p, but the surprise is now what the model feels: −log₂ q. The average is ${P.map((v, i) => `${g(v)}×${g(sQ[i], 2)}`).join(' + ')} = ${g(CE)} bits.`, () => {
      sp.set({ marks: marksFor(Q, OUT, (x) => -log2(x), YB, '') });
      sm.set({ values: [H, CE, 0], hl: 1 });
      formula.set({ text: 'H(p, q) = −Σ p(x) · log₂ q(x)' });
    });

    s.step('The gap is KL divergence', KL < 1e-9
      ? `Here q equals p, so the model is exactly as surprised as reality requires: H(p, q) = H(p) = ${g(H)} bits and the gap, KL(p‖q), is 0. That is the best any model can do.`
      : `The model is more surprised than it needed to be. The excess, ${g(CE)} − ${g(H)} = ${g(KL)} bits, is the KL divergence. It is never negative and is 0 only when q matches p, so cross-entropy can never drop below entropy.`, () => {
      sm.set({ values: [H, CE, KL], hl: 2 });
      formula.set({ text: 'H(p, q) = H(p) + KL(p‖q)' });
    });

    s.step('One-hot labels', `In classification the label is certain: it rained. Reality is now 1 for rain and 0 elsewhere, so H(p) = 0 and only one term survives. The model gave rain ${g(c)}; the loss is −log₂(${g(c)}) = ${g(bits1)} bits.`, () => {
      bp.set({ values: P1, max: 1, title: 'label p (one-hot)', hl: TRUE_CLASS });
      bq.set({ values: Q1, max: 1, hl: TRUE_CLASS, hlTone: 'amber' });
      sp.set({ marks: OUT.map((_, i) => (i === TRUE_CLASS ? { x: c, y: Math.min(bits1, YB), tone: 'amber', r: 8, label: `rain: ${g(bits1, 2)} bits`, opacity: 1 } : { ...hidden[i], x: c, y: Math.min(bits1, YB) })) });
      sm.set({ values: [0, bits1, bits1], max: Math.max(sMax, bits1 * 1.05), hl: 1 });
      formula.set({ text: 'loss = −log q(correct class)' });
    });

    s.step('Frameworks use nats', `Training code uses the natural log, so the unit is the nat: −ln(${g(c)}) = ${g(nats1)}. Same curve, rescaled. Confidence in the right answer costs almost nothing; at q = 0.05 the loss is ${g(-Math.log(0.05), 2)} and it keeps climbing.`, () => {
      sp.set({
        yRange: [0, YN], title: 'loss = −ln q(correct class), in nats', xLabel: 'probability the model gave the correct class',
        series: [{ points: curveNats, tone: 'rose', width: 3 }],
        marks: OUT.map((_, i) => ({ x: c, y: Math.min(nats1, YN), tone: 'amber', r: 8, label: i === TRUE_CLASS ? `loss ${g(nats1)}` : '', opacity: i === TRUE_CLASS ? 1 : 0 })),
      });
      sm.set({ values: [0, nats1, nats1], max: Math.max(2.4, nats1 * 1.05), title: 'the same quantities, in nats' });
    });

    s.step('Many examples: likelihood', `A language model is scored on every token. Say it gave four correct tokens these probabilities. The probability of the whole sequence is their product, ${g(like, 5)}. −ln turns the product into a sum, so minimising the average loss maximises the likelihood.`, () => {
      s.hide(bp, bq, sm);
      seq.show();
      sp.set({ marks: marksFor(seqP, SEQ, (x) => -Math.log(x), YN, '') });
      rows[0].set({ opacity: 1, text: `likelihood = ${seqP.map((v) => g(v)).join(' × ')} = ${g(like, 5)}` });
      rows[1].set({ opacity: 1, text: `−ln(likelihood) = ${nll.map((v) => g(v)).join(' + ')} = ${g(u.sum(nll))}` });
      rows[2].set({ opacity: 1, text: `mean loss = ${g(u.sum(nll))} / ${SEQ.length} = ${g(meanNll)} nats per token`, tone: 'rose' });
      formula.set({ text: 'minimise cross-entropy  =  maximise likelihood' });
    });

    s.step('Perplexity', `Exponentiate the mean loss: e^${g(meanNll)} = ${g(ppl, 2)}. This model is as unsure as if it were choosing evenly among about ${g(ppl, 1)} tokens each step. One idea runs through all of it: loss is the surprise of a model at what really happened.`, () => {
      rows[2].set({ text: `perplexity = exp(${g(meanNll)}) = ${g(ppl, 2)}`, size: 20, weight: 600 });
      formula.set({ text: 'surprise → entropy → cross-entropy → loss → perplexity' });
      seq.set({ hl: seqP.indexOf(Math.min(...seqP)), hlTone: 'rose' });
    });
  },
};
