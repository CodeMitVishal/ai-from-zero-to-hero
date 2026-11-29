// One transformer block, run on real numbers: 3 tokens, d_model = 4, MLP hidden width 16.
// A toggle switches the wiring between pre-norm (GPT-style) and post-norm (the 2017 paper).
const TOKENS = ['the', 'cat', 'sat'];
const VOCAB = ['on', 'down', 'the', 'cat', 'mat'];
const D = 4, HID = 16;
// The residual stream entering the block: one row per token.
const X0 = [
  [0.5, -1.0, 0.2, 1.1],
  [1.2, 0.4, -0.6, 0.2],
  [-0.3, 0.9, 1.0, -0.8],
];
// Causal attention weights (rows sum to 1), as computed in the self-attention lesson.
const ATT = [
  [1.0, 0.0, 0.0],
  [0.3, 0.7, 0.0],
  [0.1, 0.6, 0.3],
];
// Value and output projection of the attention layer, folded into one 4 × 4 matrix.
const WOV = [
  [0.6, -0.3, 0.0, 0.2],
  [0.2, 0.5, -0.4, 0.0],
  [0.0, 0.3, 0.6, -0.2],
  [-0.3, 0.0, 0.2, 0.5],
];

const matmul = (A, B) => A.map((r) => B[0].map((_, c) => r.reduce((s, v, k) => s + v * B[k][c], 0)));
const add = (A, B) => A.map((r, i) => r.map((v, j) => v + B[i][j]));
const stats = (r) => { const m = r.reduce((a, b) => a + b, 0) / r.length; return { m, sd: Math.sqrt(r.reduce((a, v) => a + (v - m) ** 2, 0) / r.length) }; };
// LayerNorm with gain 1 and bias 0: every row is rescaled to mean 0, standard deviation 1.
const layerNorm = (A) => A.map((r) => { const { m, sd } = stats(r); return r.map((v) => (v - m) / sd); });
// GELU, in the tanh form used by GPT-2.
const gelu = (x) => 0.5 * x * (1 + Math.tanh(Math.sqrt(2 / Math.PI) * (x + 0.044715 * x ** 3)));

export default {
  id: 'transformer-block',
  title: 'The transformer block',
  tagline: 'Attention and an MLP, each adding its result to a running sum. Stack this unit N times and you have the model.',

  mechanism: [
    {
      h: 'A stream that sub-layers write to',
      p: [
        'A transformer keeps one vector per token position. A block does not replace those vectors; it computes an update and adds it. The same is true of the next block, and the next. Seen across the whole model, each position carries a running sum that every sub-layer reads from and writes to. That sum is called the residual stream.',
        'The addition is the residual (skip) connection. It gives gradients a direct path from the output back to the earliest layers, which is what makes networks dozens of blocks deep trainable.',
      ],
      formula: 'x ← x + Attention( Norm(x) )        x ← x + MLP( Norm(x) )',
    },
    {
      h: 'Two sub-layers with different jobs',
      p: [
        'Attention moves information between positions: a token\'s update is a weighted mix of the other tokens\' vectors. It is the only part of the block where rows interact.',
        'The MLP then works on every position independently, with the same weights for each. It widens the vector to about four times d_model, applies a non-linearity such as GELU, and projects back down. With that expansion the MLP holds roughly two thirds of a block\'s weights.',
      ],
      formula: 'MLP(x) = W₂ · GELU( W₁·x + b₁ ) + b₂        W₁: d → 4d,  W₂: 4d → d',
    },
    {
      h: 'Where the normalisation goes',
      p: [
        'Layer normalisation rescales each token\'s vector to mean 0 and standard deviation 1, then applies a learned gain and bias. It keeps the numbers flowing through a deep stack in a stable range.',
        'The 2017 Transformer normalised after each addition (post-norm). GPT-2 and nearly every large language model since normalise the input of each sub-layer instead (pre-norm) and add one final norm after the last block. In pre-norm the stream itself is never normalised inside the stack, so the skip path stays a plain sum and deep models train more stably.',
      ],
      formula: 'post-norm:  x ← Norm( x + Sublayer(x) )        pre-norm:  x ← x + Sublayer( Norm(x) )',
    },
    {
      h: 'Stacking and reading out',
      p: [
        'A block maps n vectors of width d_model to n vectors of the same width, so blocks can be stacked. Each has its own weights. The original Transformer used 6 encoder and 6 decoder blocks with d_model = 512 and an MLP width of 2,048; GPT-2 small uses 12 blocks.',
        'After the last block, the vector at each position is multiplied by the unembedding matrix to give one score per vocabulary entry. Softmax turns the scores at the final position into the next-token distribution.',
      ],
    },
  ],

  toolsNote: 'Every framework ships this unit. The differences between model families are small choices inside it: where the norm sits, which activation, which norm.',
  tools: [
    { name: 'nanoGPT', kind: 'teaching code', note: 'Its Block class is the two lines in this animation: x = x + attn(ln_1(x)), then x = x + mlp(ln_2(x)). The MLP is Linear(d, 4d), GELU, Linear(4d, d).' },
    { name: 'PyTorch nn.TransformerEncoderLayer', kind: 'framework', note: 'A ready-made block: multi-head attention, a feed-forward network of width dim_feedforward, two LayerNorms and dropout. norm_first=True selects pre-norm; the default is post-norm.' },
    { name: 'Hugging Face Transformers', kind: 'library', note: 'Each architecture defines its own block class, and the config sets the number of blocks, the hidden width and the activation. Loading a checkpoint fills the weights of every block.' },
    { name: 'TransformerLens', kind: 'inspection', note: 'Exposes the residual stream before and after every sub-layer as named hook points, so you can read or edit exactly what attention or the MLP wrote.' },
    { name: 'KerasHub', kind: 'library', note: 'Provides TransformerEncoder and TransformerDecoder layers for Keras with the same ingredients and a normalize_first switch.' },
  ],

  pipeline: {
    stages: ['Tokenise', 'Embed + position', 'Block 1', 'Block 2 … N', 'Final norm', 'Unembed', 'Sample'],
    active: 2,
    note: 'The block is the repeated unit between the embedding layer and the output layer. Nearly all of a model\'s weights and compute are inside the stack of blocks.',
  },

  pitfalls: [
    'Attention and the MLP are not interchangeable. Attention moves information between positions; the MLP transforms each position on its own and never sees the neighbours.',
    'The original paper is post-norm, modern LLMs are pre-norm. Diagrams copied from the 2017 paper do not match GPT-style code.',
    'Removing the residual connections does not give a slightly worse model; a deep stack without them is very hard to train at all.',
    'Blocks do not share weights. A 12-block model has 12 separate attention layers and 12 separate MLPs.',
    'Current models vary the details: RMSNorm instead of LayerNorm, SiLU-based gated MLPs instead of GELU. The wiring in this lesson is unchanged.',
  ],

  takeaways: [
    'A block is two sub-layers, attention then an MLP, each wrapped in a residual connection with a normalisation step.',
    'Attention mixes across positions; the MLP processes each position independently after widening it about four times.',
    'In pre-norm models the output is the input plus everything the sub-layers wrote: a running sum called the residual stream.',
    'Input and output have the same shape, so blocks stack; a final norm and the unembedding turn the last stream into token scores.',
  ],

  sources: [
    { title: 'Vaswani et al., "Attention Is All You Need" (2017), sections 3.1 and 3.3', url: 'https://arxiv.org/abs/1706.03762' },
    { title: 'Andrej Karpathy, "Let\'s build GPT: from scratch, in code, spelled out" (Neural Networks: Zero to Hero)', url: 'https://karpathy.ai/zero-to-hero.html' },
    { title: 'karpathy/nanoGPT: model.py', url: 'https://github.com/karpathy/nanoGPT' },
    { title: 'Xiong et al., "On Layer Normalization in the Transformer Architecture" (2020)', url: 'https://arxiv.org/abs/2002.04745' },
    { title: 'Elhage et al., "A Mathematical Framework for Transformer Circuits" (2021)', url: 'https://transformer-circuits.pub/2021/framework/index.html' },
  ],

  build(s) {
    const { u } = s;
    const pre = s.toggle('prenorm', { label: 'Pre-norm wiring (off = post-norm, as in 2017)', value: true });

    // ---- run the block for real
    const rand = u.rng(9);
    const W1 = u.range(D, () => u.range(HID, () => u.round(u.gauss(rand) * 0.6, 2)));
    const W2 = u.range(HID, () => u.range(D, () => u.round(u.gauss(rand) * 0.25, 2)));
    const WU = u.range(D, () => u.range(VOCAB.length, () => u.round(u.gauss(rand) * 0.9, 2)));
    const attn = (A) => matmul(matmul(ATT, A), WOV);
    let N1, D1, S1, X1, N2, P, G, D2, S2, X2;
    if (pre) {
      N1 = layerNorm(X0); D1 = attn(N1); X1 = add(X0, D1);
      N2 = layerNorm(X1); P = matmul(N2, W1); G = P.map((r) => r.map(gelu)); D2 = matmul(G, W2); X2 = add(X1, D2);
    } else {
      D1 = attn(X0); S1 = add(X0, D1); X1 = layerNorm(S1);
      P = matmul(X1, W1); G = P.map((r) => r.map(gelu)); D2 = matmul(G, W2); S2 = add(X1, D2); X2 = layerNorm(S2);
    }
    const last = TOKENS.length - 1;
    const readout = pre ? layerNorm([X2[last]])[0] : X2[last];
    const probs = u.softmax(matmul([readout], WU)[0]);
    const top = probs.indexOf(Math.max(...probs));
    const f = (v) => v.toFixed(2).replace('-', '−');
    const pc = (v) => `${Math.round(v * 100)}%`;

    // ---- left: the wiring diagram (coordinates depend on the variant, element count does not)
    const SX = 75, BX = 195;
    const g = pre
      ? { n1: [BX, 104], at: [BX, 176], a1: [SX, 232], n2: [BX, 302], ml: [BX, 374], a2: [SX, 430] }
      : { at: [BX, 122], a1: [SX, 170], n1: [SX, 236], ml: [BX, 320], a2: [SX, 368], n2: [SX, 434] };
    const pt = (x, y) => ({ x, y });
    const wires = pre
      ? [[pt(SX, 54), pt(SX, 215)], [pt(SX, 249), pt(SX, 413)], [pt(SX, 447), pt(SX, 481)],
        [pt(SX, 78), pt(138, 104)], [pt(BX, 126), pt(BX, 153)], [pt(BX, 198), pt(92, 232)],
        [pt(SX, 276), pt(138, 302)], [pt(BX, 324), pt(BX, 351)], [pt(BX, 396), pt(92, 430)]]
      : [[pt(SX, 54), pt(SX, 153)], [pt(SX, 258), pt(SX, 351)], [pt(SX, 456), pt(SX, 481)],
        [pt(SX, 78), pt(138, 122)], [pt(SX, 187), pt(SX, 213)], [pt(BX, 144), pt(92, 170)],
        [pt(SX, 276), pt(138, 320)], [pt(SX, 385), pt(SX, 411)], [pt(BX, 342), pt(92, 368)]];
    const arrows = wires.map(([a, b], i) => s.arrow({ from: a, to: b, tone: i < 3 || (!pre && (i === 4 || i === 7)) ? 'blue' : 'muted', width: i < 3 ? 3 : 2 }));
    const inB = s.box({ x: SX, y: 36, w: 96, h: 34, label: 'x in', tone: 'blue', size: 15 });
    const outB = s.box({ x: SX, y: 500, w: 96, h: 34, label: 'x out', tone: 'blue', size: 15 });
    const n1B = s.box({ x: g.n1[0], y: g.n1[1], w: 110, h: 42, label: 'LayerNorm', tone: 'teal', size: 15 });
    const atB = s.box({ x: g.at[0], y: g.at[1], w: 110, h: 42, label: 'Attention', tone: 'violet', size: 15 });
    const a1C = s.circle({ x: g.a1[0], y: g.a1[1], r: 15, label: '+', tone: 'ink', size: 18 });
    const n2B = s.box({ x: g.n2[0], y: g.n2[1], w: 110, h: 42, label: 'LayerNorm', tone: 'teal', size: 15 });
    const mlB = s.box({ x: g.ml[0], y: g.ml[1], w: 110, h: 42, label: 'MLP', tone: 'violet', size: 15 });
    const a2C = s.circle({ x: g.a2[0], y: g.a2[1], r: 15, label: '+', tone: 'ink', size: 18 });
    const variant = s.text({ x: 196, y: 500, text: pre ? 'pre-norm' : 'post-norm', size: 15, tone: 'muted', italic: true });
    const nodes = { n1: n1B, at: atB, a1: a1C, n2: n2B, ml: mlB, a2: a2C };

    // ---- right: the numbers
    const CELL = 44, RY = 160, cS = 406, cM = 638, cR = 870;
    const mk = (x, tone, labels) => s.matrix({ x, y: RY, cell: CELL, values: X0, range: [-2.5, 2.5], diverging: true, showValues: true, digits: 2, tone, rowLabels: labels ? TOKENS : [], title: '', opacity: 0 });
    const mS = mk(cS, 'blue', true), mM = mk(cM, 'violet'), mR = mk(cR, 'blue');
    const sg1 = s.text({ x: 522, y: RY, text: '', size: 30, weight: 700, tone: 'muted', opacity: 0 });
    const sg2 = s.text({ x: 754, y: RY, text: '=', size: 30, weight: 700, tone: 'muted', opacity: 0 });
    const head = s.text({ x: 638, y: 36, text: 'the residual stream: one row per token, d_model = 4', size: 19, tone: 'ink' });
    const detail = s.text({ x: 638, y: 330, text: '', size: 18, tone: 'muted', opacity: 0 });
    const attM = s.matrix({ x: 470, y: 338, cell: 34, values: ATT, range: [0, 1], showValues: true, digits: 1, tone: 'violet', rowLabels: TOKENS, colLabels: TOKENS, title: 'attention weights', opacity: 0 });
    const attT = s.text({ x: 570, y: 338, anchor: 'start', text: '', size: 17, tone: 'muted', opacity: 0 });
    const strip = s.matrix({ x: 638, y: 332, cell: 34, values: P, range: [-3, 3], diverging: true, tone: 'amber', rowLabels: TOKENS, title: '', opacity: 0 });
    const code = s.code({
      x: 638, y: 478, w: 560, size: 15, title: pre ? 'one block · pre-norm' : 'one block · post-norm',
      lines: pre
        ? ['def block(x):', '    x = x + attn(norm1(x))   # mix across positions', '    x = x + mlp(norm2(x))    # transform each position', '    return x']
        : ['def block(x):', '    x = norm1(x + attn(x))   # mix across positions', '    x = norm2(x + mlp(x))    # transform each position', '    return x'],
    });

    // stack and read-out view
    const chainLabels = pre ? ['Embed', 'Block 1', 'Block 2', '… Block N', 'Final norm', 'Unembed'] : ['Embed', 'Block 1', 'Block 2', '… Block N', 'Unembed', 'Softmax'];
    const chain = chainLabels.map((label, i) => s.box({ x: 348 + i * 116, y: 150, w: 100, h: 52, label, size: 15, tone: i === 0 ? 'blue' : i < 4 ? 'violet' : 'teal', opacity: 0 }));
    const chainA = chain.slice(1).map((b, i) => s.arrow({ from: chain[i], to: b, opacity: 0, progress: 0, gap: 4 }));
    const chainT = s.text({ x: 638, y: 250, text: 'Same wiring in every block, different weights.\nGPT-2 small stacks 12. The 2017 Transformer used 6 + 6.', size: 18, tone: 'muted', opacity: 0 });
    const outBars = s.bars({ x: 638, y: 400, w: 540, h: 250, values: probs, labels: VOCAB, max: 1, hl: top, tone: 'blue', hlTone: 'green', title: 'next-token probabilities after “the cat sat”', opacity: 0 });

    // ---- the seven operations inside the block, in the order this variant runs them
    const F = [];
    const glowOnly = (...keys) => Object.entries(nodes).forEach(([k, el]) => el.glow(keys.includes(k)));
    const slots = ({ S, M, R, s1 = '', s2 = '' }) => {
      mS.set({ opacity: 1, values: S.v, title: S.t, tone: S.tone || 'blue' });
      if (M) mM.set({ opacity: 1, values: M.v, title: M.t, tone: M.tone || 'violet', range: M.range || [-2.5, 2.5] }); else mM.hide();
      if (R) mR.set({ opacity: 1, values: R.v, title: R.t, tone: R.tone || 'blue' }); else mR.hide();
      sg1.set({ opacity: s1 ? 1 : 0, text: s1 || sg1.p.text });
      sg2.set({ opacity: s2 ? 1 : 0 });
    };
    const lower = (kind, text = '') => {
      detail.set({ opacity: kind === 'text' ? 1 : 0, text: kind === 'text' ? text : detail.p.text });
      attM.set({ opacity: kind === 'att' ? 1 : 0 });
      attT.set({ opacity: kind === 'att' ? 1 : 0, text: kind === 'att' ? text : attT.p.text });
      strip.set({ opacity: kind === 'pre' || kind === 'act' ? 1 : 0 });
      if (kind === 'pre') strip.set({ values: P, title: `MLP hidden layer · each row × W₁ · ${D} → ${HID} values` });
      if (kind === 'act') strip.set({ values: G, title: 'after GELU · negative values pushed towards 0' });
    };
    const DR = [-1.5, 1.5];
    const normText = (A, i) => { const { m, sd } = stats(A[i]); return `row “${TOKENS[i]}”: mean ${f(m)}, std ${f(sd)}\neach value becomes (x − mean) / std`; };
    const attText = `each row is a mix of the rows it may see\n“${TOKENS[last]}” = ${pc(ATT[last][0])} “${TOKENS[0]}” + ${pc(ATT[last][1])} “${TOKENS[1]}” + ${pc(ATT[last][2])} itself`;
    const attCap = `Attention is the only step where rows exchange information: each token's output mixes the rows it is allowed to see. “${TOKENS[last]}” reads ${pc(ATT[last][0])} “${TOKENS[0]}”, ${pc(ATT[last][1])} “${TOKENS[1]}” and ${pc(ATT[last][2])} itself.`;
    const expandCap = `The MLP works on each row alone, with the same weights for every row. A first matrix widens each ${D}-number row to ${HID} numbers, four times the width, giving the layer room to compute many features.`;
    const projCap = `GELU pushes negative values towards zero; that bend is what lets the layer compute more than a linear map. A second matrix then brings the ${HID} numbers back down to ${D}.`;

    if (pre) {
      F.push({ title: 'Normalise a copy', cap: 'Pre-norm: the sub-layer reads a normalised copy of the stream. LayerNorm rescales each row to mean 0 and standard deviation 1. The stream itself is left untouched.', glow: ['n1'], hl: [1], head: 'LayerNorm: rescale each row', run: () => { slots({ S: { v: X0, t: 'stream x' }, M: { v: N1, t: 'norm(x)', tone: 'teal' }, s1: '→' }); lower('text', normText(X0, 1)); } });
      F.push({ title: 'Attention mixes positions', cap: attCap, glow: ['at'], hl: [1], head: 'Attention: read from other positions', run: () => { slots({ S: { v: X0, t: 'stream x' }, M: { v: D1, t: 'attention output Δ', range: DR }, s1: '→' }); lower('att', attText); } });
      F.push({ title: 'Add it back', cap: `The attention output is added to the stream, not written over it. For “${TOKENS[1]}” the first value goes from ${f(X0[1][0])} to ${f(X1[1][0])}. Everything the stream held before is still in there.`, glow: ['a1'], hl: [1], head: 'Residual connection: x ← x + Δ', run: () => { slots({ S: { v: X0, t: 'stream x' }, M: { v: D1, t: 'attention output Δ', range: DR }, R: { v: X1, t: 'updated stream' }, s1: '+', s2: '=' }); lower('text', 'the skip path carries x forward unchanged;\nthe sub-layer only adds to it'); } });
      F.push({ title: 'Normalise again', cap: 'The second sub-layer also reads a freshly normalised copy, this time of the updated stream. Each sub-layer gets well-scaled inputs however large the stream has grown.', glow: ['n2'], hl: [2], head: 'LayerNorm: rescale each row', run: () => { slots({ S: { v: X1, t: 'stream x' }, M: { v: N2, t: 'norm(x)', tone: 'teal' }, s1: '→' }); lower('text', normText(X1, 1)); } });
      F.push({ title: 'MLP: widen each row', cap: expandCap, glow: ['ml'], hl: [2], head: 'MLP, step 1: expand', run: () => { slots({ S: { v: X1, t: 'stream x' }, M: { v: N2, t: 'norm(x)', tone: 'teal' }, s1: '→' }); lower('pre'); } });
      F.push({ title: 'Bend, then project back', cap: projCap, glow: ['ml'], hl: [2], head: 'MLP, step 2: GELU, then project down', run: () => { slots({ S: { v: X1, t: 'stream x' }, M: { v: D2, t: 'MLP output Δ', range: DR }, s1: '→' }); lower('act'); } });
      F.push({ title: 'Add again', cap: `The MLP output joins the stream the same way. For “${TOKENS[1]}” the first value is now ${f(X2[1][0])}. The block is done, and its output has the same shape as its input.`, glow: ['a2'], hl: [2], head: 'Residual connection: x ← x + Δ', run: () => { slots({ S: { v: X1, t: 'stream x' }, M: { v: D2, t: 'MLP output Δ', range: DR }, R: { v: X2, t: 'stream out' }, s1: '+', s2: '=' }); lower('text', 'x out = x in + attention output + MLP output'); } });
    } else {
      F.push({ title: 'Attention mixes positions', cap: attCap, glow: ['at'], hl: [1], head: 'Attention: read from other positions', run: () => { slots({ S: { v: X0, t: 'stream x' }, M: { v: D1, t: 'attention output Δ', range: DR }, s1: '→' }); lower('att', attText); } });
      F.push({ title: 'Add it back', cap: `Post-norm: attention read the stream directly, and its output is added to it. For “${TOKENS[1]}” the first value goes from ${f(X0[1][0])} to ${f(S1[1][0])}.`, glow: ['a1'], hl: [1], head: 'Residual connection: x + Δ', run: () => { slots({ S: { v: X0, t: 'stream x' }, M: { v: D1, t: 'attention output Δ', range: DR }, R: { v: S1, t: 'sum' }, s1: '+', s2: '=' }); lower('text', 'the skip path carries x forward;\nthe sub-layer adds to it'); } });
      F.push({ title: 'Normalise the stream', cap: 'Post-norm normalises after the addition, on the stream itself. Every row now has mean 0 and standard deviation 1, but the path from input to output no longer is a plain sum: it passes through a norm.', glow: ['n1'], hl: [1], head: 'LayerNorm: rescale each row', run: () => { slots({ S: { v: S1, t: 'sum' }, M: { v: X1, t: 'stream x = norm(sum)', tone: 'teal' }, s1: '→' }); lower('text', normText(S1, 1)); } });
      F.push({ title: 'MLP: widen each row', cap: expandCap, glow: ['ml'], hl: [2], head: 'MLP, step 1: expand', run: () => { slots({ S: { v: X1, t: 'stream x', tone: 'teal' } }); lower('pre'); } });
      F.push({ title: 'Bend, then project back', cap: projCap, glow: ['ml'], hl: [2], head: 'MLP, step 2: GELU, then project down', run: () => { slots({ S: { v: X1, t: 'stream x', tone: 'teal' }, M: { v: D2, t: 'MLP output Δ', range: DR }, s1: '→' }); lower('act'); } });
      F.push({ title: 'Add again', cap: `The MLP output is added to the stream. For “${TOKENS[1]}” the first value goes from ${f(X1[1][0])} to ${f(S2[1][0])}.`, glow: ['a2'], hl: [2], head: 'Residual connection: x + Δ', run: () => { slots({ S: { v: X1, t: 'stream x', tone: 'teal' }, M: { v: D2, t: 'MLP output Δ', range: DR }, R: { v: S2, t: 'sum' }, s1: '+', s2: '=' }); lower('text', 'same pattern as the attention sub-layer'); } });
      F.push({ title: 'Normalise again', cap: 'A second norm rescales the stream once more, and the block is done. Its output has the same shape as its input, so the next block can take it as it is.', glow: ['n2'], hl: [2], head: 'LayerNorm: rescale each row', run: () => { slots({ S: { v: S2, t: 'sum' }, M: { v: X2, t: 'stream out = norm(sum)', tone: 'teal' }, s1: '→' }); lower('text', normText(S2, 1)); } });
    }

    s.step('The residual stream', `A block receives one vector per token, here 3 rows of 4 numbers. It reads them, computes updates and adds them back. This one is wired ${pre ? 'pre-norm, as in GPT-style models' : 'post-norm, as in the 2017 paper'}.`, () => {
      slots({ S: { v: X0, t: 'stream x' } });
      inB.glow();
    });

    F.forEach((fr, i) => {
      s.step(fr.title, fr.cap, () => {
        inB.glow(false);
        glowOnly(...fr.glow);
        head.set({ text: fr.head });
        code.set({ hl: fr.hl });
        fr.run();
        if (i === F.length - 1) outB.glow();
      });
    });

    const panel = [mS, mM, mR, sg1, sg2, detail, attM, attT, strip, code];

    s.step('Stack the block', 'Because output and input have the same shape, blocks are stacked: the stream leaving one enters the next. Every block has the same wiring and its own weights, and each adds a little more to the stream.', () => {
      s.hide(panel);
      glowOnly();
      outB.glow(false);
      head.set({ text: 'the whole diagram on the left is one “Block” here' });
      chain.slice(0, 4).forEach((b) => b.show());
      chainA.slice(0, 3).forEach((a) => a.set({ opacity: 1, progress: 1 }));
      chainT.show();
    });

    s.step('Read out the next token', `After the last block${pre ? ' and a final norm' : ''}, the vector at the last position is multiplied by the unembedding matrix: one score per vocabulary entry. Softmax gives probabilities. This toy model puts ${pc(probs[top])} on “${VOCAB[top]}”.`, () => {
      head.set({ text: 'from the final stream to a prediction' });
      chainT.hide();
      chain.slice(4).forEach((b) => b.show());
      chainA.slice(3).forEach((a) => a.set({ opacity: 1, progress: 1 }));
      outBars.show();
    });

    s.step(pre ? 'A running sum' : 'Same parts, different order', pre
      ? 'In a pre-norm block the output is exactly the input plus what attention wrote plus what the MLP wrote. Attention moves information between positions, the MLP transforms it in place, and the stream keeps the total.'
      : 'Post-norm uses the same parts but puts each norm on the stream, so the output is not a plain sum of the input and the updates. Attention still moves information between positions and the MLP still transforms it in place.', () => {
      s.hide(chain, chainA, outBars);
      head.set({ text: pre ? 'one block: x out = x in + attention output + MLP output' : 'one block: x out = norm( norm(x in + attention) + MLP )' });
      code.set({ opacity: 1, hl: [1, 2] });
      if (pre) slots({ S: { v: X0, t: 'stream in' }, M: { v: add(D1, D2), t: 'attention Δ + MLP Δ', range: DR }, R: { v: X2, t: 'stream out' }, s1: '+', s2: '=' });
      else slots({ S: { v: X0, t: 'stream in' }, M: { v: X2, t: 'stream out', tone: 'teal' }, s1: '→' });
      lower('text', pre ? 'attention: mixes across positions\nMLP: transforms each position on its own' : 'attention: mixes across positions\nMLP: transforms each position on its own');
      inB.glow();
      outB.glow();
    });
  },
};
