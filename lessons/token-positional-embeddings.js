// Token embeddings and three ways of injecting position, on a 5-token sentence with d_model = 4.
const TOKENS = ['the', 'dog', 'saw', 'the', 'cat'];
const VOCAB = ['the', 'cat', 'dog', 'saw', 'ran'];
// A toy embedding table (vocabulary 5 × d_model 4). In a real model these numbers are learned.
const E = [
  [0.2, -0.4, 0.1, 0.6],   // the
  [0.9, 0.7, -0.3, 0.1],   // cat
  [0.8, 0.5, -0.5, 0.2],   // dog
  [-0.6, 0.3, 0.8, -0.2],  // saw
  [-0.5, 0.1, 0.9, -0.4],  // ran
];
const D = 4;
// Sinusoidal encoding from "Attention Is All You Need", section 3.5.
const sinusoid = (pos) => Array.from({ length: D }, (_, k) => {
  const angle = pos / 10000 ** ((2 * Math.floor(k / 2)) / D);
  return k % 2 === 0 ? Math.sin(angle) : Math.cos(angle);
});
// RoPE demo: one pair of query/key dimensions, rotated by position × THETA.
const THETA = 0.8;
const NB = '\u00a0'; // SVG collapses runs of ordinary spaces
const Q_SAW = [1.0, 0.4];
const K_THE = [0.9, 0.5];
const rot = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

export default {
  id: 'token-positional-embeddings',
  title: 'Token embeddings and positional encoding',
  tagline: 'A lookup table turns each token id into a vector; a second mechanism tells an order-blind model where each token sits.',

  mechanism: [
    {
      h: 'Embedding is a table lookup',
      p: [
        'The tokeniser hands the model a list of integers. The embedding matrix E has one row for every entry in the vocabulary and d_model columns. Token id 464 simply selects row 464. Mathematically this is a one-hot vector multiplied by a matrix, but it is implemented as indexing.',
        'The rows start as random numbers and are trained with the rest of the model: through the lookup, only the rows of tokens that appeared in a batch receive a gradient. For GPT-2 small the table is 50,257 × 768, about 38.6 million weights.',
      ],
      formula: 'x_i = E[ token_id_i ]        E has shape  vocabulary × d_model',
    },
    {
      h: 'Why position has to be added',
      p: [
        'Self-attention compares every token with every other token and takes weighted sums. Nothing in that arithmetic depends on where a token sits, so "the dog saw the cat" and "the cat saw the dog" would produce the same set of output vectors. The model needs position information from somewhere else.',
        'The original Transformer builds a position vector from sines and cosines of different wavelengths and adds it to the token vector. Neighbouring positions differ in the fast dimensions; far-apart positions differ in the slow ones. Being a formula, it has no learned weights.',
      ],
      formula: 'PE(pos, 2i) = sin( pos / 10000^(2i/d) )      PE(pos, 2i+1) = cos( pos / 10000^(2i/d) )',
    },
    {
      h: 'Learned absolute positions',
      p: [
        'GPT-2 and BERT drop the formula and learn a second embedding table indexed by position: row 0 for the first token, row 1 for the second, and so on. The token vector and the position vector are added, exactly as before.',
        'The cost is a hard limit: the table has a fixed number of rows (1,024 in GPT-2, 512 in BERT), and the model has never trained a vector for any position beyond it.',
      ],
    },
    {
      h: 'Rotary embeddings (RoPE)',
      p: [
        'RoPE does not touch the input at all. Inside every attention layer, the query and key vectors are split into pairs of dimensions, and each pair is rotated by an angle proportional to the token\'s position. Each pair has its own rotation speed, following the same geometric series of wavelengths as the sinusoidal scheme.',
        'A dot product depends only on the angle between two vectors. If the query was turned by m·θ and the key by n·θ, the score depends on (m − n)·θ: the relative distance. Absolute position cancels out, which is why most current LLMs, including the Llama and Mistral families, use it.',
      ],
      formula: 'score(q at m, k at n) = (R(mθ)·q) · (R(nθ)·k) = q · R((n − m)θ)·k',
    },
  ],

  toolsNote: 'The lookup is one line in every framework. What differs between model families is where position is injected.',
  tools: [
    { name: 'PyTorch nn.Embedding', kind: 'framework', note: 'A weight matrix of shape (num_embeddings, embedding_dim) that is indexed by integer ids. The same class is used for token tables and for learned position tables.' },
    { name: 'Hugging Face Transformers', kind: 'library', note: 'Each model class holds its own embedding layers; in GPT-2 they are wte (token) and wpe (position), summed before the first block. Reading the model code shows which position scheme a model uses.' },
    { name: 'nanoGPT', kind: 'teaching code', note: 'About 300 lines that show the whole input path: tok_emb = wte(idx), pos_emb = wpe(pos), x = tok_emb + pos_emb, and the output layer sharing its weights with wte.' },
    { name: 'rotary-embedding-torch', kind: 'library', note: 'A small standalone implementation of RoPE: it builds the per-pair rotation frequencies and applies the rotation to query and key tensors before the dot product.' },
    { name: 'x-transformers', kind: 'library', note: 'A configurable transformer implementation in which absolute, sinusoidal, relative and rotary position schemes can be switched with a flag, useful for comparing them.' },
  ],

  pipeline: {
    stages: ['Tokenise', 'Embed + position', 'Self-attention', 'MLP', 'Repeat × N layers', 'Unembed', 'Sample'],
    active: 1,
    note: 'This is the only step that turns discrete ids into continuous vectors. With sinusoidal or learned positions the order information is added here; with RoPE it is applied later, inside every attention layer.',
  },

  pitfalls: [
    'RoPE is not added to the input embeddings. It rotates queries and keys inside attention, in every layer; the value vectors and the residual stream are left alone.',
    'A token embedding is the same wherever the word appears and whatever it means there. The contextual meaning is built later by the attention layers, not stored in the table.',
    'Learned absolute positions give a hard maximum length. Inputs longer than the table cannot be represented, however much memory you have.',
    'The output layer that turns the final vector into vocabulary scores (the unembedding) is often the same matrix as E, used in reverse. This weight tying saves parameters; it is a design choice, not a law.',
  ],

  takeaways: [
    'An embedding layer is a learned table: token id in, row of numbers out.',
    'Attention cannot see order, so position must be injected separately.',
    'Sinusoidal and learned schemes add a position vector to the input; RoPE rotates queries and keys inside attention.',
    'With RoPE the attention score depends on the distance between two tokens, not on where they sit in absolute terms.',
  ],

  sources: [
    { title: 'Vaswani et al., "Attention Is All You Need" (2017), sections 3.4 and 3.5', url: 'https://arxiv.org/abs/1706.03762' },
    { title: 'Su et al., "RoFormer: Enhanced Transformer with Rotary Position Embedding" (2021)', url: 'https://arxiv.org/abs/2104.09864' },
    { title: 'Stanford CS336: Language Modeling from Scratch (Spring 2025), architectures lecture', url: 'https://cs336.stanford.edu/spring2025/' },
    { title: 'PyTorch docs: torch.nn.Embedding', url: 'https://pytorch.org/docs/stable/generated/torch.nn.Embedding.html' },
  ],

  build(s) {
    const { u } = s;
    const shift = s.slider('shift', { label: 'Tokens placed before the sentence', min: 0, max: 20, step: 1, value: 0 });

    // ---- the real numbers
    const ids = TOKENS.map((t) => VOCAB.indexOf(t));
    const pos = TOKENS.map((_, i) => shift + i);
    const X = ids.map((id) => E[id]);
    const PE = pos.map(sinusoid);
    const rand = u.rng(7);
    const TABLE = u.range(26, () => u.range(D, () => u.round(u.clamp(u.gauss(rand) * 0.45, -1, 1), 2)));
    const PL = pos.map((p) => TABLE[p]);
    const add = (A, B) => A.map((r, i) => r.map((v, j) => v + B[i][j]));
    const SUM = add(X, PE), SUML = add(X, PL);
    // RoPE: "saw" (index 2) asks; the two copies of "the" (index 0 and 3) answer with the same key content
    const m = pos[2], n0 = pos[0], n3 = pos[3];
    const qR = rot(Q_SAW, m * THETA), k0R = rot(K_THE, n0 * THETA), k3R = rot(K_THE, n3 * THETA);
    const sc0 = u.dot(qR, k0R), sc3 = u.dot(qR, k3R);
    const f2 = (v) => v.toFixed(2).replace('-', '−');
    const off = (v) => String(v).replace('-', '−');

    // ---- layout
    const toks = s.tokens(TOKENS, { x: 500, y: 38, gap: 34, size: 17, tone: 'blue' });
    const idT = toks.map((t, i) => s.text({ x: t.x, y: 72, text: `id ${ids[i]}`, size: 14, mono: true, tone: 'muted' }));
    const posT = toks.map((t, i) => s.text({ x: t.x, y: 92, text: `pos ${pos[i]}`, size: 14, mono: true, tone: 'amber', opacity: 0 }));
    const big = s.text({ x: 500, y: 300, text: 'Attention works on vectors.\nEach id has to become one, and carry its position.', size: 23, tone: 'muted' });

    const CELL = 56, MY = 312;
    const eM = s.matrix({ x: 215, y: MY, cell: CELL, values: E, range: [-1, 1], diverging: true, showValues: true, digits: 1, tone: 'violet', rowLabels: VOCAB.map((w, i) => `${i} ${w}`), title: 'embedding table E · vocabulary 5 × d_model 4', opacity: 0 });
    const xM = s.matrix({ x: 640, y: MY, cell: CELL, values: X, range: [-1, 1], diverging: true, showValues: true, digits: 1, tone: 'blue', rowLabels: TOKENS, title: 'token vectors · one row per token', opacity: 0 });
    const look = s.arrow({ from: eM, to: { x: 474, y: MY }, label: 'row = token id', tone: 'violet', opacity: 0, progress: 0, gap: 14 });
    const peM = s.matrix({ x: 496, y: MY, cell: CELL, values: PE, range: [-1, 1], diverging: true, showValues: true, digits: 2, tone: 'amber', rowLabels: pos.map(String), title: 'position vectors · sin / cos formula', opacity: 0 });
    const sumM = s.matrix({ x: 826, y: MY, cell: CELL, values: SUM, range: [-1.6, 1.6], diverging: true, showValues: true, digits: 2, tone: 'teal', title: 'input to the first block', opacity: 0 });
    const plus = s.text({ x: 324, y: MY, text: '+', size: 34, weight: 700, tone: 'muted', opacity: 0 });
    const eq = s.text({ x: 660, y: MY, text: '=', size: 34, weight: 700, tone: 'muted', opacity: 0 });
    const bag = s.text({ x: 690, y: 300, text: '"the dog saw the cat"\n"the cat saw the dog"\n\nthe same five vectors,\na different meaning', size: 23, tone: 'ink', opacity: 0 });
    const waves = s.plot({
      x: 818, y: MY, w: 324, h: 330, xRange: [0, 26], yRange: [-1.2, 1.2], xLabel: 'position', title: 'dimension 0 (fast) and dimension 2 (slow)',
      series: [
        { points: u.sample((p) => Math.sin(p), 0, 26, 130), tone: 'amber', width: 2.5 },
        { points: u.sample((p) => Math.sin(p / 100), 0, 26, 130), tone: 'teal', width: 2.5 },
      ],
      points: [...pos.map((p) => ({ x: p, y: Math.sin(p), tone: 'amber', r: 5 })), ...pos.map((p) => ({ x: p, y: Math.sin(p / 100), tone: 'teal', r: 5 }))],
      opacity: 0,
    });
    const formula = s.text({ x: 500, y: 522, text: '', size: 17, mono: true, tone: 'ink', opacity: 0 });

    // RoPE view
    const rope = s.plot({
      x: 232, y: 326, w: 388, h: 394, xRange: [-1.4, 1.4], yRange: [-1.4, 1.4], title: 'one pair of query / key dimensions',
      lines: [
        { x1: 0, y1: 0, x2: Q_SAW[0], y2: Q_SAW[1], tone: 'violet', width: 2, dashed: true, opacity: 0.6 },
        { x1: 0, y1: 0, x2: K_THE[0], y2: K_THE[1], tone: 'blue', width: 2, dashed: true, opacity: 0.6 },
        { x1: 0, y1: 0, x2: qR[0], y2: qR[1], tone: 'violet', width: 3.5 },
        { x1: 0, y1: 0, x2: k0R[0], y2: k0R[1], tone: 'blue', width: 3.5 },
        { x1: 0, y1: 0, x2: k3R[0], y2: k3R[1], tone: 'teal', width: 3.5 },
      ],
      marks: [
        { x: qR[0], y: qR[1], tone: 'violet', r: 6, label: `q saw@${m}` },
        { x: k0R[0], y: k0R[1], tone: 'blue', r: 6, label: `k the@${n0}` },
        { x: k3R[0], y: k3R[1], tone: 'teal', r: 6, label: `k the@${n3}` },
      ],
      opacity: 0,
    });
    const RX = 470;
    const r1 = s.text({ x: RX, y: 172, anchor: 'start', text: `Turn each query and key by  position × θ\nθ = ${THETA} rad for this pair. Dashed = before turning.`, size: 20, tone: 'ink', opacity: 0 });
    const r2 = s.text({ x: RX, y: 268, anchor: 'start', text: (`saw@${m} · the@${n0}`.padEnd(18) + `offset ${off(m - n0)}`.padEnd(12) + `score ${f2(sc0)}`).replace(/ /g, NB), size: 20, weight: 700, mono: true, tone: 'blue', opacity: 0 });
    const r3 = s.text({ x: RX, y: 310, anchor: 'start', text: (`saw@${m} · the@${n3}`.padEnd(18) + `offset ${off(m - n3)}`.padEnd(12) + `score ${f2(sc3)}`).replace(/ /g, NB), size: 20, weight: 700, mono: true, tone: 'teal', opacity: 0 });
    const r4 = s.text({ x: RX, y: 420, anchor: 'start', text: 'Both keys hold the same word, so the same numbers.\nThe scores differ only because the distances differ.\nShift the whole sentence: every vector turns together\nand both scores stay exactly the same.', size: 18, tone: 'muted', opacity: 0 });

    // summary
    const sumY = 250;
    const b1 = s.box({ x: 180, y: sumY, w: 296, h: 110, label: 'Sinusoidal', sub: 'fixed waves, added to the input', tone: 'amber', size: 22, opacity: 0 });
    const b2 = s.box({ x: 500, y: sumY, w: 296, h: 110, label: 'Learned table', sub: 'one trained row per position, added', tone: 'violet', size: 22, opacity: 0 });
    const b3 = s.box({ x: 820, y: sumY, w: 296, h: 110, label: 'Rotary (RoPE)', sub: 'turns queries and keys in attention', tone: 'teal', size: 22, opacity: 0 });
    const c1 = s.text({ x: 180, y: 340, text: 'original Transformer (2017)', size: 17, tone: 'muted', opacity: 0 });
    const c2 = s.text({ x: 500, y: 340, text: 'GPT-2, BERT', size: 17, tone: 'muted', opacity: 0 });
    const c3 = s.text({ x: 820, y: 340, text: 'Llama, Mistral, most current LLMs', size: 17, tone: 'muted', opacity: 0 });
    const c4 = s.text({ x: 500, y: 446, text: 'The token lookup is identical in all three.\nOnly the route by which position reaches attention differs.', size: 23, tone: 'ink', opacity: 0 });

    const same = [0, 1, 2, 3].flatMap((c) => [[0, c], [3, c]]);

    s.step('Ids in, vectors needed', `The tokeniser produced five ids. “the” appears twice and has id ${ids[0]} both times. Two things are still missing: a vector for each id, and any notion of order.`, () => {});

    big.hide();

    s.step('A table of vectors', 'The embedding table E has one row per vocabulary entry and d_model columns, here 5 × 4. Its values start random and are learned by gradient descent like every other weight.', () => {
      eM.show();
    });

    s.step('Look up one row per token', `Embedding is a lookup: token id ${ids[1]} (“${TOKENS[1]}”) selects row ${ids[1]} of E. Both copies of “the” get exactly the same four numbers, wherever they sit.`, () => {
      eM.set({ hlRow: ids[1] });
      xM.set({ opacity: 1, hl: same });
      look.set({ opacity: 1, progress: 1 });
    });

    s.step('Attention is order-blind', 'Self-attention treats its input as a set: shuffle the rows and the outputs are shuffled the same way. Without position information these two sentences would look identical to the model.', () => {
      s.hide(eM, look);
      xM.set({ x: 175 });
      bag.show();
    });

    s.step('Sinusoidal positions', `The original Transformer gives every position a fixed vector of sines and cosines at different wavelengths. Fast waves separate neighbours, slow ones separate distant positions. Position ${pos[1]} gets [${PE[1].map(f2).join(', ')}].`, () => {
      bag.hide();
      posT.forEach((t) => t.show());
      peM.set({ opacity: 1 });
      plus.show();
      waves.show();
      xM.set({ hl: [] });
      formula.set({ opacity: 1, text: 'PE(pos, 2i) = sin(pos / 10000^(2i/d))    PE(pos, 2i+1) = cos(pos / 10000^(2i/d))' });
    });

    s.step('Add, do not append', `The position vector is added to the token vector, so the width stays d_model. The two copies of “the” now differ: ${f2(SUM[0][0])} against ${f2(SUM[3][0])} in the first dimension.`, () => {
      waves.hide();
      eq.show();
      sumM.set({ opacity: 1, hl: same });
      formula.set({ text: 'x_i = E[token_i] + PE(pos_i)' });
    });

    s.step('Learned positions', 'GPT-2 and BERT replace the formula with a second lookup table: one learned row per position, added in the same way. The table has a fixed number of rows, 1,024 in GPT-2 and 512 in BERT, which caps the sequence length.', () => {
      peM.set({ values: PL, title: 'learned position table P', tone: 'violet' });
      sumM.set({ values: SUML });
      formula.set({ text: 'x_i = E[token_i] + P[pos_i]' });
    });

    s.step('Rotate, do not add', `Rotary embeddings (RoPE) leave the input alone. Inside each attention layer, every pair of query and key dimensions is turned by position × θ. “saw” at position ${m} turns by ${(m * THETA).toFixed(1)} rad.`, () => {
      s.hide(xM, peM, sumM, plus, eq, formula);
      rope.show();
      r1.show();
    });

    s.step('Only the distance matters', `A dot product depends on the angle between two vectors. Each was turned by its own position, so only the difference is left: offset ${off(m - n0)} scores ${f2(sc0)}, offset ${off(m - n3)} scores ${f2(sc3)}. Shifting the sentence changes nothing.`, () => {
      s.show(r2, r3, r4);
    });

    s.step('Three ways to say where', 'Position enters by a fixed formula, a learned table, or a rotation inside attention. Most current LLMs rotate, because the attention score then depends directly on how far apart two tokens are.', () => {
      s.hide(rope, r1, r2, r3, r4);
      s.show(b1, b2, b3, c1, c2, c3, c4);
    });
  },
};
