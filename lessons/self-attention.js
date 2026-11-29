// Self-attention, worked with real numbers for a 4-token sentence, d_k = 2.
const TOKENS = ['the', 'cat', 'sat', 'it'];
// Hand-picked so the arithmetic is easy to follow on screen. In a real model
// these come from x · W_Q, x · W_K and x · W_V, all learned.
const Q = [[0.3, 0.3], [0.6, 1.0], [1.2, 0.9], [1.8, 0.2]];
const K = [[0.2, 0.1], [1.6, 0.4], [0.3, 1.2], [0.5, 0.3]];
const V = [[0.1, 0.2], [0.9, 0.8], [0.2, 0.6], [0.4, 0.1]];
const DK = 2;

export default {
  id: 'self-attention',
  title: 'Self-attention',
  tagline: 'Every token asks a question of every other token, and rebuilds itself from the answers.',

  mechanism: [
    {
      h: 'The problem it solves',
      p: [
        'A token\'s embedding is the same wherever the word appears. "it" has one vector whether it refers to a cat, a street or an idea. To understand a sentence the model needs each token\'s vector to absorb information from the tokens around it.',
        'Self-attention does this in one parallel step: every position looks at every other position and takes a weighted average of what it finds. The weights are computed from the content of the tokens themselves, which is why it is called self-attention.',
      ],
    },
    {
      h: 'Query, key, value',
      p: [
        'Each input vector is multiplied by three learned matrices to give three new vectors. The query says what this token is looking for. The key says what this token can offer. The value is what it will hand over if selected.',
        'Matching is a dot product between one token\'s query and another token\'s key. A large dot product means "this is what I was looking for".',
      ],
      formula: 'Q = X·W_Q     K = X·W_K     V = X·W_V',
    },
    {
      h: 'Scale, then softmax',
      p: [
        'Dot products grow with the number of dimensions, and large scores push softmax into a region where its gradient is nearly zero. Dividing by √d_k keeps the scores in a trainable range.',
        'Softmax turns each row of scores into positive weights that sum to 1. The output for a token is the weighted sum of all the value vectors.',
      ],
      formula: 'Attention(Q, K, V) = softmax( Q·Kᵀ / √d_k ) · V',
    },
    {
      h: 'Masking and cost',
      p: [
        'In a decoder-only model (the GPT family), a token must not see tokens that come after it, or training on next-token prediction would be cheating. Scores for future positions are set to −∞ before the softmax, so their weight is exactly zero.',
        'Every token compares with every other, so compute and memory grow with the square of the sequence length. That quadratic cost is one reason context windows are finite and why so much engineering goes into making attention cheaper.',
      ],
    },
  ],

  toolsNote: 'You will almost never write attention by hand in production. These are the pieces that implement it, and what each one is doing underneath.',
  tools: [
    { name: 'PyTorch', kind: 'framework', note: 'torch.nn.functional.scaled_dot_product_attention computes exactly this formula and picks a fused, memory-efficient kernel when one is available.' },
    { name: 'FlashAttention', kind: 'kernel', note: 'Computes exact attention in blocks that fit in fast GPU memory, so the full n×n score matrix is never materialised. Same result, far less memory traffic.' },
    { name: 'Hugging Face Transformers', kind: 'library', note: 'Ready-made model classes whose attention layers wrap the framework kernels; pass output_attentions=True to get the weight matrices back.' },
    { name: 'JAX / Flax', kind: 'framework', note: 'The same operation expressed as pure functions and compiled with XLA; common in research code.' },
    { name: 'llama.cpp', kind: 'runtime', note: 'Runs attention on CPUs and consumer GPUs using quantised weights and hand-tuned matrix kernels.' },
    { name: 'BertViz / TransformerLens', kind: 'inspection', note: 'Visualise or hook into attention patterns to study what individual heads have learned.' },
  ],

  pipeline: {
    stages: ['Tokenise', 'Embed + position', 'Self-attention', 'MLP', 'Repeat × N layers', 'Unembed', 'Sample'],
    active: 2,
    note: 'Attention is the only place in a transformer where information moves between token positions. Everything else, the MLPs and normalisation, works on each position independently.',
  },

  pitfalls: [
    'Attention weights are not an explanation. A high weight shows where information was read from in one head of one layer, not why the model produced its answer.',
    'The mask is applied to the scores before softmax (as −∞), not to the weights after it. Masking afterwards would leave rows that no longer sum to 1.',
    'Attention by itself has no sense of order: shuffle the tokens and the same weights come out shuffled. Position information has to be added separately.',
    'Cost is quadratic in sequence length. Doubling the context roughly quadruples attention compute.',
  ],

  takeaways: [
    'Self-attention replaces each token vector with a weighted average of value vectors from the whole sequence.',
    'The weights come from query·key dot products, scaled by √d_k and normalised with softmax.',
    'Input and output have the same shape, so the layer can be stacked.',
    'A causal mask is what makes a decoder predict the next token without seeing it.',
  ],

  sources: [
    { title: 'Vaswani et al., "Attention Is All You Need" (2017)', url: 'https://arxiv.org/abs/1706.03762' },
    { title: 'Jay Alammar, "The Illustrated Transformer"', url: 'https://jalammar.github.io/illustrated-transformer/' },
    { title: 'PyTorch docs: scaled_dot_product_attention', url: 'https://pytorch.org/docs/stable/generated/torch.nn.functional.scaled_dot_product_attention.html' },
    { title: 'Dao et al., "FlashAttention" (2022)', url: 'https://arxiv.org/abs/2205.14135' },
  ],

  build(s) {
    const { u } = s;
    const qi = TOKENS.indexOf(s.select('query', { label: 'Token asking the question', options: TOKENS, value: 'it' }));
    const me = TOKENS[qi];

    // the real arithmetic
    const raw = K.map((k) => u.dot(Q[qi], k));
    const scaled = raw.map((v) => v / Math.sqrt(DK));
    const w = u.softmax(scaled);
    const out = [0, 1].map((d) => u.sum(w.map((wj, j) => wj * V[j][d])));
    const best = w.indexOf(Math.max(...w));
    const full = Q.map((q) => u.softmax(K.map((k) => u.dot(q, k) / Math.sqrt(DK))));
    const causal = Q.map((q, i) => {
      const row = u.softmax(K.slice(0, i + 1).map((k) => u.dot(q, k) / Math.sqrt(DK)));
      return TOKENS.map((_, j) => (j <= i ? row[j] : 0));
    });

    // layout
    const rand = u.rng(5);
    const toks = s.tokens(TOKENS, { x: 500, y: 40, gap: 44, size: 17 });
    const xs = toks.map((t) => s.matrix({ x: t.x, y: 84, cell: 17, gap: 3, values: [u.range(4, () => rand())], tone: 'ink' }));
    const big = s.text({ x: 500, y: 300, text: 'Same word, same vector, wherever it appears.\nAttention is how a token learns from its neighbours.', size: 22, tone: 'muted' });
    const qm = s.matrix({ x: 150, y: 196, cell: 56, values: [Q[qi]], range: [0, 2], showValues: true, digits: 1, tone: 'violet', title: `query of “${me}”`, opacity: 0 });
    const km = s.matrix({ x: 150, y: 394, cell: 56, values: K, range: [0, 2], showValues: true, digits: 1, tone: 'blue', rowLabels: TOKENS, title: 'keys', opacity: 0 });
    const bars = s.bars({ x: 478, y: 390, w: 380, h: 244, horizontal: true, labels: TOKENS, values: raw.map(() => 0), max: 3.2, labelW: 52, title: 'score = q · k', tone: 'violet', opacity: 0 });
    const vm = s.matrix({ x: 800, y: 394, cell: 56, values: V, range: [0, 1], showValues: true, digits: 1, tone: 'teal', rowLabels: TOKENS, title: 'values', opacity: 0 });
    const om = s.matrix({ x: 936, y: 394, cell: 56, values: [[0], [0]], range: [0, 1], showValues: true, digits: 2, tone: 'amber', title: `new “${me}”`, opacity: 0 });
    const a1 = s.arrow({ from: qm, to: km, tone: 'violet', opacity: 0, progress: 0, gap: 10 });
    const a2 = s.arrow({ from: km, to: bars, tone: 'muted', opacity: 0, progress: 0 });
    const a3 = s.arrow({ from: bars, to: vm, tone: 'muted', opacity: 0, progress: 0, gap: 34 });
    const a4 = s.arrow({ from: vm, to: om, tone: 'amber', opacity: 0, progress: 0 });
    const formula = s.text({ x: 500, y: 540, text: '', mono: true, size: 17, tone: 'ink', opacity: 0 });
    const att = s.matrix({ x: 500, y: 330, cell: 74, gap: 6, values: full, range: [0, 1], showValues: true, digits: 2, tone: 'violet', rowLabels: TOKENS, colLabels: TOKENS, title: 'attention weights · row = token asking, column = token answering', opacity: 0 });
    const phase1 = [qm, km, bars, vm, om, a1, a2, a3, a4];

    s.step('Four tokens, four vectors', `Each token enters as its own vector. On its own, “${me}” carries no information about the rest of the sentence.`, () => {
      toks[qi].tone('violet').glow();
    });

    big.hide();

    s.step('Make a query', `“${me}” is projected by a learned matrix into a query vector: a description of what it is looking for. The numbers in this lesson are hand-picked so the arithmetic is easy to follow.`, () => {
      qm.show().pulse();
    });

    s.step('Everyone offers a key', 'Every token, including the one asking, is projected by a second matrix into a key: a description of what it contains.', () => {
      km.show();
      a1.set({ opacity: 1, progress: 1 });
    });

    s.step('Score every pair', `Take the dot product of the query with each key. For “${TOKENS[best]}”: ${Q[qi][0]}×${K[best][0]} + ${Q[qi][1]}×${K[best][1]} = ${raw[best].toFixed(2)}. A bigger number is a better match.`, () => {
      bars.set({ opacity: 1, values: raw, hl: best });
      a2.set({ opacity: 1, progress: 1 });
      formula.set({ opacity: 1, text: 'scores = q · Kᵀ' });
    });

    s.step('Scale by √d', `Divide each score by √d_k = √${DK} ≈ ${Math.sqrt(DK).toFixed(2)}. With hundreds of dimensions, raw dot products get large and would saturate the softmax.`, () => {
      bars.set({ values: scaled, title: 'score ÷ √d' });
      formula.set({ text: 'scores = q · Kᵀ / √d' });
    });

    s.step('Softmax into weights', `Softmax makes the scores positive and sum to 1. “${me}” now puts ${(w[best] * 100).toFixed(0)}% of its attention on “${TOKENS[best]}”.`, () => {
      bars.set({ values: w, max: 1, title: 'attention weight', tone: 'amber', hlTone: 'rose' });
      formula.set({ text: 'weights = softmax( q · Kᵀ / √d )' });
    });

    s.step('Blend the values', `Each token also has a value vector: what it passes on. Multiply every value by its weight and add them up. The result is the new vector for “${me}”.`, () => {
      vm.set({ opacity: 1, hlRow: best });
      a3.set({ opacity: 1, progress: 1 });
      om.set({ opacity: 1, values: [[out[0]], [out[1]]] }).pulse();
      a4.set({ opacity: 1, progress: 1 });
      formula.set({ text: 'output = softmax( q · Kᵀ / √d ) · V' });
    });

    s.step('Now do it for every token at once', 'Stack all the queries into a matrix and one matrix multiplication gives every token\'s weights together. Each row sums to 1.', () => {
      s.hide(phase1);
      att.set({ opacity: 1 }); // every row at full strength: the caption is about all of them
      toks[qi].glow(false);
      formula.set({ text: 'Attention(Q, K, V) = softmax( Q·Kᵀ / √d ) · V' });
    });

    s.step('Read the pattern', 'Bright cells show where information flows; the ringed cell in each row is where that token looks most. This grid is n × n, which is why attention cost grows with the square of the sequence length.', () => {
      att.set({ hl: full.map((r, i) => [i, r.indexOf(Math.max(...r))]) });
    });

    s.step('Causal mask', 'A model that predicts the next token must not look ahead. Scores above the diagonal are set to −∞ before softmax, so those weights become exactly 0 and each row still sums to 1.', () => {
      att.set({ values: causal, title: 'causal attention · a token can only attend to itself and earlier tokens' });
      formula.set({ text: 'softmax( Q·Kᵀ / √d + mask ) · V     mask = −∞ above the diagonal' });
    });

    s.step('Same shape out as in', 'Four vectors went in and four come out, each now mixed with context. That is why attention layers can be stacked dozens of times.', () => {
      toks.forEach((t) => t.tone('amber'));
      att.set({ opacity: 0.35 });
    });
  },
};
