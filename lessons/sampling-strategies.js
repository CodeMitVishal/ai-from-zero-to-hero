// Sampling: temperature, top-k and top-p applied to one real list of logits, with live sliders.
// Candidates for the blank in "the cat sat on the ___", already sorted by logit.
const TOK = ['mat', 'sofa', 'floor', 'bed', 'roof', 'table', 'moon', 'piano'];
const LOGITS = [4.0, 3.3, 2.9, 2.4, 1.6, 1.1, 0.4, 0.0];
const DRAWS = 200;

const softmax = (z, T = 1) => { const m = Math.max(...z); const e = z.map((v) => Math.exp((v - m) / T)); const t = e.reduce((a, b) => a + b, 0); return e.map((v) => v / t); };
const renorm = (p) => { const t = p.reduce((a, b) => a + b, 0); return p.map((v) => v / t); };
const cumsum = (p) => { let c = 0; return p.map((v) => (c += v)); };
// temperature → top-k → top-p, in that order (the order Hugging Face's generate applies them)
function chain(logits, T, k, topP) {
  const pT = softmax(logits, T);
  const order = pT.map((_, i) => i).sort((a, b) => pT[b] - pT[a]);
  const keepK = new Set(order.slice(0, k));
  const pK = renorm(pT.map((v, i) => (keepK.has(i) ? v : 0)));
  const sorted = order.map((i) => pK[i]);
  const cum = cumsum(sorted);
  let nP = cum.findIndex((c) => c >= topP - 1e-9) + 1; // smallest set whose total reaches p
  if (nP === 0) nP = sorted.filter((v) => v > 0).length;
  nP = Math.min(nP, k);
  const keepP = new Set(order.slice(0, nP));
  const pP = renorm(pK.map((v, i) => (keepP.has(i) ? v : 0)));
  return { pT, pK, pP, nP, order };
}

export default {
  id: 'sampling-strategies',
  title: 'Sampling: temperature, top-k, top-p',
  tagline: 'The model outputs a probability for every token. These three settings decide how that distribution becomes one chosen token.',

  mechanism: [
    {
      h: 'From scores to a choice',
      p: [
        'At each step the model produces a logit for every token in its vocabulary. Softmax turns the logits into probabilities. Always taking the most probable token is greedy decoding: predictable, but prone to bland and repetitive text.',
        'Sampling instead draws a token at random in proportion to its probability. The sampling parameters do not change the model; they reshape the distribution before the draw.',
      ],
    },
    {
      h: 'Temperature rescales the logits',
      p: [
        'Every logit is divided by a temperature T before softmax. With T below 1 the differences between logits grow, so probability concentrates on the top tokens. With T above 1 the differences shrink and the distribution flattens. The ranking of tokens never changes.',
        'As T approaches 0 the top token takes all the probability, which is greedy decoding. Implementations usually treat T = 0 as "take the argmax" rather than dividing by zero.',
      ],
      formula: 'p_i = exp( z_i / T ) / Σ_j exp( z_j / T )',
    },
    {
      h: 'Top-k and top-p cut the tail',
      p: [
        'A vocabulary has tens to hundreds of thousands of tokens, most of them wrong in any given context. Each has a tiny probability, but together they add up, and one bad draw can derail a sentence. Truncation removes that tail.',
        'Top-k keeps the k most probable tokens. Top-p, also called nucleus sampling, sorts tokens by probability and keeps the smallest set whose probabilities sum to at least p. Top-k keeps a fixed number; top-p keeps few tokens when the model is confident and many when it is not. In both cases the survivors are rescaled to sum to 1.',
      ],
      formula: 'top-p: keep the smallest set V with  Σ_{i ∈ V} p_i ≥ p,  then renormalise',
    },
    {
      h: 'Penalties and the final draw',
      p: [
        'Repetition, frequency and presence penalties work on the logits before any of this: tokens that already appeared in the text have their logits lowered, in proportion to how often they appeared or by a flat amount.',
        'After all adjustments, one random number between 0 and 1 picks the token: each token owns a slice of that interval as wide as its probability. A fixed random seed makes the draw repeatable on the same software and hardware.',
      ],
    },
  ],

  toolsNote: 'Every runtime implements these as a chain of small functions applied to the logits. The names are shared; defaults and ordering are not.',
  tools: [
    { name: 'Hugging Face generate()', kind: 'library', note: 'With do_sample=True it runs a list of logits processors, temperature, then top_k, then top_p, each a small class that edits the score vector, and then draws with a multinomial sample.' },
    { name: 'llama.cpp sampler chain', kind: 'runtime', note: 'An explicit, reorderable chain of samplers (top-k, top-p, min-p, temperature, repetition penalties and others). Its default order differs from Hugging Face, with temperature applied after truncation.' },
    { name: 'vLLM SamplingParams', kind: 'server', note: 'A per-request object carrying temperature, top_p, top_k, penalties, seed and stop conditions, applied on the GPU to a whole batch of sequences at once.' },
    { name: 'Ollama', kind: 'runtime', note: 'Exposes sampler settings as model options (temperature, top_k, top_p, min_p, repeat_penalty, seed) that can be set per request or in a Modelfile.' },
    { name: 'Provider API parameters', kind: 'API', note: 'Many hosted APIs accept temperature and top_p, and some accept top_k. The sampling runs on the provider\'s servers. Newer reasoning models often fix these parameters, and some reject requests that set them.' },
  ],

  pipeline: {
    stages: ['Forward pass', 'Logits', 'Penalties', 'Temperature', 'Top-k / top-p', 'Renormalise', 'Draw', 'Append'],
    active: 4,
    note: 'Sampling sits between the model\'s output and the token that gets appended. It runs once per generated token and costs almost nothing compared with the forward pass.',
  },

  pitfalls: [
    'Temperature is not a creativity or accuracy dial. It only rescales logits: lower values make the output more predictable, not more correct.',
    'Temperature 0 on a hosted API is not a guarantee of identical output across calls. Batching, hardware and floating-point differences can still change a close decision.',
    'The order in which temperature and truncation are applied differs between libraries, so the same numbers can give different distributions in different runtimes.',
    'Tuning temperature and top-p together makes behaviour hard to reason about. Change one, hold the other at its neutral value.',
    'For structured output or extraction, sampling variety is usually unwanted. For brainstorming, very low temperature gives the same idea every time.',
  ],

  takeaways: [
    'Temperature divides the logits before softmax: below 1 sharpens the distribution, above 1 flattens it, near 0 is greedy.',
    'Top-k keeps a fixed number of tokens; top-p keeps the smallest set that reaches probability p. Both renormalise what is left.',
    'The final token is a random draw from the reshaped distribution, so repeated calls can differ.',
    'These settings change how the model\'s beliefs are used, never the beliefs themselves.',
  ],

  sources: [
    { title: 'Holtzman et al., "The Curious Case of Neural Text Degeneration" (2019): nucleus sampling', url: 'https://arxiv.org/abs/1904.09751' },
    { title: 'Hugging Face Transformers docs: Generation strategies', url: 'https://huggingface.co/docs/transformers/generation_strategies' },
    { title: 'Chip Huyen, "AI Engineering" (2025), chapter 2: Sampling (book repository)', url: 'https://github.com/chiphuyen/aie-book' },
    { title: 'llama.cpp server documentation: sampling options and the default sampler order', url: 'https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md' },
  ],

  build(s) {
    const { u } = s;
    const T = s.slider('temp', { label: 'Temperature T', min: 0.1, max: 2, step: 0.1, value: 0.7 });
    const K = s.slider('topk', { label: 'Top-k', min: 1, max: 8, step: 1, value: 5 });
    const topP = s.slider('topp', { label: 'Top-p', min: 0.1, max: 1, step: 0.05, value: 0.9 });
    const n = TOK.length;

    // ---- the real arithmetic
    const p1 = softmax(LOGITS, 1);
    const { pT, pK, pP, nP } = chain(LOGITS, T, K, topP);
    const cumT = cumsum(pT), cumK = cumsum(pK), cumP = cumsum(pP);
    const droppedK = n - K, massK = 1 - cumT[K - 1];
    const rand = u.rng(3);
    const us = u.range(DRAWS, () => rand());
    const pick = (x) => { const i = cumP.findIndex((c) => x < c); return i < 0 ? nP - 1 : i; };
    const first = pick(us[0]);
    const counts = TOK.map((_, i) => us.filter((x) => pick(x) === i).length);
    // frequency penalty: "mat" was already used once, penalty 1.0 per occurrence
    const penLogits = LOGITS.map((z, i) => (i === 0 ? z - 1.0 : z));
    const pen = chain(penLogits, T, K, topP).pP;
    const pct = (v) => (v >= 0.0995 || v === 0 ? `${Math.round(v * 100)}%` : `${(v * 100).toFixed(1)}%`);
    const q = (t) => `“${t}”`;
    const kept = (count) => u.range(count);

    // ---- layout
    const stages = ['logits z', 'z ÷ T', 'top-k', 'top-p', 'renormalise', 'draw one'];
    const boxes = stages.map((label, i) => s.box({ x: 110 + i * 156, y: 38, w: 136, h: 40, label, size: 15, tone: 'ink' }));
    stages.slice(1).forEach((_, i) => s.arrow({ from: boxes[i], to: boxes[i + 1], gap: 3 }));
    const glow = (...idx) => boxes.forEach((b, i) => { b.glow(idx.includes(i)); b.tone(idx.includes(i) ? 'amber' : 'ink'); });
    const sentence = s.text({ x: 500, y: 96, text: 'the cat sat on the ____', size: 21, mono: true, weight: 700, tone: 'ink' });

    const bars = s.bars({ x: 262, y: 338, w: 470, h: 384, horizontal: true, labels: TOK, values: LOGITS, max: 4.5, digits: 1, labelW: 72, tone: 'violet', hlTone: 'amber', title: 'logit for each candidate token' });
    const RX = 748, RY = 338;
    const note = s.text({ x: RX, y: RY, text: 'eight candidates shown\n\na real vocabulary has\ntens to hundreds of thousands\nof tokens, each with its own logit', size: 21, tone: 'muted' });

    const top4 = [0, 1, 2, 3], t4 = ['amber', 'violet', 'teal', 'blue'];
    const plotT = s.plot({
      x: RX, y: RY, w: 450, h: 384, xRange: [0, 2], yRange: [0, 1], xLabel: 'temperature T', title: 'probability of the top four tokens as T changes',
      series: top4.map((i) => ({ points: u.sample((t) => softmax(LOGITS, Math.max(t, 0.02))[i], 0.02, 2, 70), tone: t4[i], width: 2.5 })),
      lines: [{ x1: T, y1: 0, x2: T, y2: 1, tone: 'amber', width: 2, dashed: true }],
      marks: top4.map((i) => ({ x: T, y: pT[i], tone: t4[i], r: 5, label: i === 0 ? `${TOK[0]} ${pct(pT[0])}` : '' })),
      opacity: 0,
    });
    const cPoints = (cum, keepN) => cum.map((c, i) => ({ x: i + 1, y: c, tone: i < keepN ? 'amber' : 'muted', r: 6 }));
    const cSeries = (cum) => [{ points: [[0, 0], ...cum.map((c, i) => [i + 1, c])], tone: 'violet', width: 2.5 }];
    const plotC = s.plot({
      x: RX, y: RY, w: 450, h: 384, xRange: [0, 8], yRange: [0, 1.05], xLabel: 'tokens, most likely first', title: 'cumulative probability',
      series: cSeries(cumT), points: cPoints(cumT, K),
      lines: [
        { x1: K + 0.5, y1: 0, x2: K + 0.5, y2: 1.05, tone: 'rose', width: 2.5, dashed: true, opacity: 0 },
        { x1: 0, y1: topP, x2: 8, y2: topP, tone: 'rose', width: 2.5, dashed: true, opacity: 0 },
      ],
      opacity: 0,
    });
    const slices = (chosen) => pP.map((p, i) => ({ x0: i ? cumP[i - 1] : 0, x1: cumP[i], y0: 0.3, y1: 0.7, tone: i === chosen ? 'amber' : i % 2 ? 'teal' : 'violet', opacity: p > 0 ? (i === chosen ? 1 : 0.5) : 0 }));
    const edges = [0, ...cumP].map((x) => ({ x1: x, y1: 0.3, x2: x, y2: 0.7, tone: 'ink', width: 2 })).concat([0.3, 0.7].map((y) => ({ x1: 0, y1: y, x2: 1, y2: y, tone: 'ink', width: 2 })));
    const sliceMarks = (showDart) => [
      ...pP.map((p, i) => ({ x: (i ? cumP[i - 1] : 0) + p / 2, y: 0.72, r: 0.01, tone: 'ink', label: p >= 0.09 ? TOK[i] : '', opacity: p >= 0.09 ? 1 : 0 })),
      { x: us[0], y: 0.5, r: 8, tone: 'rose', label: `u = ${us[0].toFixed(2)}`, opacity: showDart ? 1 : 0 },
    ];
    const plotU = s.plot({
      x: RX, y: RY, w: 450, h: 384, xRange: [0, 1], yRange: [0, 1], grid: false, xLabel: 'random number u', title: 'each token owns a slice as wide as its probability',
      regions: slices(-1), lines: edges, marks: sliceMarks(false), opacity: 0,
    });
    const hist = s.bars({ x: RX, y: RY, w: 450, h: 384, horizontal: true, labels: TOK, values: counts.map((c) => c / DRAWS), max: 1, digits: 2, labelW: 72, tone: 'teal', title: `share of ${DRAWS} random draws`, opacity: 0 });
    const penT = s.text({ x: RX, y: RY, text: `suppose “mat” was already used once\n\nfrequency penalty 1.0 × 1 use\nlogit:  ${LOGITS[0].toFixed(1)} − 1.0 = ${penLogits[0].toFixed(1)}\n\nthen the same chain runs:\n“mat”  ${pct(pP[0])} → ${pct(pen[0])}`, size: 20, mono: true, tone: 'ink', opacity: 0 });

    s.step('Scores for the next token', 'The model has read “the cat sat on the” and produced a logit for every token in its vocabulary. Eight candidates are shown. Everything that follows only decides how one of them gets picked.', () => {
      glow(0);
    });

    s.step('Softmax into probabilities', `Softmax turns logits into probabilities. Untouched, ${q(TOK[0])} has ${pct(p1[0])} and even ${q(TOK[n - 1])} keeps ${pct(p1[n - 1])}. Always taking the top token is greedy decoding; sampling draws from the whole distribution.`, () => {
      bars.set({ values: p1, max: 1, digits: 2, title: 'probability at T = 1 (no adjustment)' });
      note.set({ text: 'p = softmax(z)\n\nall eight probabilities\nsum to 1' });
    });

    s.step('Divide by temperature', `Each logit is divided by T = ${T} before softmax. ${T < 1 ? 'Below 1 the gaps between scores widen, so the distribution sharpens' : T > 1 ? 'Above 1 the gaps shrink, so the distribution flattens' : 'At exactly 1 nothing changes'}: ${q(TOK[0])} goes from ${pct(p1[0])} to ${pct(pT[0])}, ${q(TOK[n - 1])} from ${pct(p1[n - 1])} to ${pct(pT[n - 1])}.`, () => {
      glow(1);
      bars.set({ values: pT, title: `probability at T = ${T}` });
      note.set({ text: `p = softmax(z / T)\n\nT = ${T}\n${T < 1 ? 'sharper than T = 1' : T > 1 ? 'flatter than T = 1' : 'same as before'}` });
    });

    s.step('The whole range of T', 'Temperature never changes the ranking, only how much the leader gets. As T approaches 0 the top token takes everything, which is greedy decoding. As T grows, every token drifts towards an equal share.', () => {
      note.hide();
      plotT.show();
    });

    s.step(`Top-k: keep the ${K} best`, droppedK > 0
      ? `Top-k keeps the ${K} most probable token${K > 1 ? 's' : ''} and discards the rest, however close they were. The ${droppedK} dropped token${droppedK > 1 ? 's' : ''} held ${pct(massK)} of the probability; the survivors are rescaled to sum to 1.`
      : `Top-k keeps the ${K} most probable tokens. With only eight candidates on screen and k = ${K}, nothing is removed. In a real vocabulary of tens to hundreds of thousands, k cuts off almost everything.`, () => {
      glow(2, 4);
      plotT.hide();
      plotC.set({ opacity: 1, lines: [{ x1: K + 0.5, y1: 0, x2: K + 0.5, y2: 1.05, tone: 'rose', width: 2.5, dashed: true, opacity: 1 }, { x1: 0, y1: topP, x2: 8, y2: topP, tone: 'rose', width: 2.5, dashed: true, opacity: 0 }] });
      bars.set({ values: pK, hl: kept(K), title: `after top-k = ${K}, renormalised` });
    });

    s.step('Top-p: keep the nucleus', `Top-p sorts by probability and keeps the smallest set whose total reaches p = ${topP}. Here that is ${nP} token${nP > 1 ? 's' : ''}. The set adapts: small when the model is confident, large when it is unsure. Survivors are rescaled again.`, () => {
      glow(3, 4);
      plotC.set({ series: cSeries(cumK), points: cPoints(cumK, nP), lines: [{ x1: K + 0.5, y1: 0, x2: K + 0.5, y2: 1.05, tone: 'rose', width: 2.5, dashed: true, opacity: 0 }, { x1: 0, y1: topP, x2: 8, y2: topP, tone: 'rose', width: 2.5, dashed: true, opacity: 1 }] });
      bars.set({ values: pP, hl: kept(nP), title: `after top-p = ${topP}, renormalised` });
    });

    s.step('Draw one at random', `Lay the surviving tokens along the interval from 0 to 1, each as wide as its probability, and draw a random number. This draw, ${us[0].toFixed(2)}, lands in the slice of ${q(TOK[first])}, so that is the token appended.`, () => {
      glow(5);
      plotC.hide();
      plotU.set({ opacity: 1, regions: slices(first), marks: sliceMarks(true) });
      bars.set({ hl: first, title: 'final distribution' });
      sentence.set({ text: `the cat sat on the ${TOK[first]}`, tone: 'amber' }).pulse();
    });

    s.step('Sampling follows the odds', `Draw ${DRAWS} times from the same distribution: ${q(TOK[0])} comes up ${counts[0]} times${nP > 1 ? `, ${q(TOK[1])} ${counts[1]}` : ''}. Sampling does not look for the best token. It picks each token about as often as its probability says.`, () => {
      plotU.hide();
      hist.show();
      bars.set({ hl: kept(nP) });
    });

    s.step('Penalties edit the logits', `Frequency, presence and repetition penalties act before all of this, on the logits of tokens already in the text. One earlier use of ${q(TOK[0])} at penalty 1.0 takes its logit from ${LOGITS[0].toFixed(1)} to ${penLogits[0].toFixed(1)} and its final share from ${pct(pP[0])} to ${pct(pen[0])}.`, () => {
      glow(0);
      hist.hide();
      penT.show();
      bars.set({ values: pen, hl: 0, title: 'final distribution with the penalty' });
    });

    s.step('Reshape, then draw', 'Sampling is a short chain of arithmetic on one list of scores: rescale, cut the tail, renormalise, draw. It changes how predictable the output is. It cannot make the model more correct.', () => {
      glow(0, 1, 2, 3, 4, 5);
      penT.hide();
      plotU.show();
      bars.set({ values: pP, hl: first, title: 'final distribution' });
    });
  },
};
