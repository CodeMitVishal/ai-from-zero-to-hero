// Multi-head attention: the same 4 tokens as the self-attention lesson, d_model = 4 split into two heads of d_k = 2.
const TOKENS = ['the', 'cat', 'sat', 'it'];
// Hand-picked so the patterns are easy to read. In a real model each comes from x · W, all learned.
// Head A: every token asks for the token just before it.
const QA = [[3, 0], [3, 0], [0, 3], [-3, 0]];
const KA = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const VA = [[0.5, 0.1], [0.2, 0.7], [0.9, 0.3], [0.1, 0.4]];
// Head B: the head from the self-attention lesson, where "it" finds "cat".
const QB = [[0.3, 0.3], [0.6, 1.0], [1.2, 0.9], [1.8, 0.2]];
const KB = [[0.2, 0.1], [1.6, 0.4], [0.3, 1.2], [0.5, 0.3]];
const VB = [[0.1, 0.2], [0.9, 0.8], [0.2, 0.6], [0.4, 0.1]];
// Output projection: mixes the concatenated head outputs back into one d_model vector.
const WO = [
  [0.8, 0.0, 0.3, 0.0],
  [0.0, 0.8, 0.0, 0.3],
  [0.3, 0.0, 0.8, 0.0],
  [0.0, 0.3, 0.0, 0.8],
];
const NB = ' ';
const HEADS = [1, 2, 4, 8, 16];
const DM = 512; // d_model of the original Transformer, used for the cost comparison

export default {
  id: 'multi-head-attention',
  title: 'Multi-head attention',
  tagline: 'Several small attention operations run side by side, each free to look for a different relation, at the cost of one big one.',

  mechanism: [
    {
      h: 'The limit of a single head',
      p: [
        'One attention head gives each token a single set of weights that sum to 1. A token often needs several things from its context at once: the word it refers to, the word just before it, the verb it belongs to. With one softmax those needs compete for the same budget and the result is a blurred average.',
        'Multi-head attention removes the competition. It runs h separate attention operations in parallel, each with its own softmax, and keeps their results in separate slots instead of averaging them.',
      ],
    },
    {
      h: 'Split the width, not the work',
      p: [
        'Each head has its own learned projections W_Q, W_K and W_V, and each projects into a smaller space of d_k = d_model / h dimensions. In the original Transformer d_model = 512 and h = 8, so every head works with 64-dimensional queries, keys and values.',
        'Inside a head the computation is exactly scaled dot-product attention from the previous lesson, with √d_k now being the square root of the smaller per-head width.',
      ],
      formula: 'head_i = softmax( Q_i·K_iᵀ / √d_k ) · V_i        d_k = d_model / h',
    },
    {
      h: 'Concatenate, then mix',
      p: [
        'Every head produces a d_k-dimensional vector per token. The h vectors are concatenated, which brings the width back to d_model, and multiplied by one more learned matrix, W_O. That output projection lets the model combine what the different heads found before writing the result back to the token.',
        'In code the heads are not separate modules. One large projection produces all the queries at once, the result is reshaped to add a "head" dimension, and attention runs on all heads as one batched matrix operation.',
      ],
      formula: 'MultiHead(X) = Concat( head_1, …, head_h ) · W_O',
    },
    {
      h: 'What heads learn, and what they cost',
      p: [
        'Because each head is h times narrower, the total number of weights and the compute are about the same as one full-width head. More heads is a different way to spend the same budget, not a bigger budget.',
        'Studies of trained models find heads with recognisable jobs, such as attending to the previous token or linking a pronoun to its noun, alongside many heads that can be removed with little loss. Nobody assigns these roles; they emerge from training.',
      ],
    },
  ],

  toolsNote: 'Frameworks implement all heads as one batched tensor operation. The number of heads is a single constructor argument.',
  tools: [
    { name: 'PyTorch nn.MultiheadAttention', kind: 'framework', note: 'Takes embed_dim and num_heads (embed_dim must divide evenly), holds the stacked Q, K, V projection and the output projection, and reshapes to (batch, heads, tokens, head_dim) before calling the attention kernel.' },
    { name: 'nanoGPT CausalSelfAttention', kind: 'teaching code', note: 'One linear layer produces queries, keys and values for all heads, a view/transpose splits them into heads, and a second linear layer (c_proj) is the W_O of this lesson.' },
    { name: 'Hugging Face Transformers', kind: 'library', note: 'Model configs expose the head count (num_attention_heads or n_head). Passing output_attentions=True returns one weight matrix per layer and per head.' },
    { name: 'BertViz', kind: 'inspection', note: 'Draws the attention pattern of each head separately, which makes it easy to see heads that track position and heads that track meaning.' },
    { name: 'TransformerLens', kind: 'inspection', note: 'Exposes each head\'s output as a separate hook point, so a single head can be zeroed or patched to measure what it contributes.' },
    { name: 'Grouped-query attention', kind: 'variant', note: 'Used in many current LLMs: several query heads share one key and value head. The attention patterns stay separate while the stored keys and values, and so the KV cache, shrink.' },
  ],

  pipeline: {
    stages: ['Tokenise', 'Embed + position', 'Multi-head attention', 'MLP', 'Repeat × N layers', 'Unembed', 'Sample'],
    active: 2,
    note: 'Every attention layer in a transformer is multi-head. The heads of one layer run in parallel; their concatenated, mixed output is added back to each token\'s vector before the MLP.',
  },

  pitfalls: [
    'More heads does not mean more compute. Each head works in d_model / h dimensions, so the total stays about the same as one full-width head.',
    'Heads are not designed for a job. Any "syntax head" or "coreference head" is a description of what training happened to produce, and many heads have no tidy interpretation.',
    'A head\'s attention pattern is not the head\'s effect. What it writes also depends on its value projection and on W_O.',
    'Very many heads make each one very narrow. With d_k too small a head cannot represent a useful query, which is why d_model and h are scaled together.',
  ],

  takeaways: [
    'Multi-head attention runs h independent attention operations, each in a d_model / h dimensional subspace.',
    'Each head has its own softmax, so one token can attend to different places for different reasons.',
    'Head outputs are concatenated back to d_model and mixed by the output projection W_O.',
    'The parameter count and compute are roughly those of a single full-width head.',
  ],

  sources: [
    { title: 'Vaswani et al., "Attention Is All You Need" (2017), section 3.2.2', url: 'https://arxiv.org/abs/1706.03762' },
    { title: 'Clark et al., "What Does BERT Look At? An Analysis of BERT\'s Attention" (2019)', url: 'https://arxiv.org/abs/1906.04341' },
    { title: 'Michel, Levy, Neubig, "Are Sixteen Heads Really Better than One?" (2019)', url: 'https://arxiv.org/abs/1905.10650' },
    { title: 'PyTorch docs: torch.nn.MultiheadAttention', url: 'https://pytorch.org/docs/stable/generated/torch.nn.MultiheadAttention.html' },
    { title: 'Ainslie et al., "GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints" (2023)', url: 'https://arxiv.org/abs/2305.13245' },
  ],

  build(s) {
    const { u } = s;
    const qi = TOKENS.indexOf(s.select('query', { label: 'Token asking the question', options: TOKENS, value: 'it' }));
    const h = Number(s.select('heads', { label: 'Heads for the cost comparison (d_model = 512)', options: HEADS.map((v) => ({ value: String(v), label: `h = ${v}` })), value: '8' }));
    const me = TOKENS[qi];

    // ---- the real arithmetic
    const attend = (Q, K) => Q.map((q) => u.softmax(K.map((k) => u.dot(q, k) / Math.sqrt(q.length))));
    const QF = QA.map((q, i) => [...q, ...QB[i]]), KF = KA.map((k, i) => [...k, ...KB[i]]);
    const full = attend(QF, KF);          // one head, d_k = 4
    const wA = attend(QA, KA), wB = attend(QB, KB); // two heads, d_k = 2 each
    const blend = (w, V) => [0, 1].map((d) => u.sum(w.map((wj, j) => wj * V[j][d])));
    const outA = blend(wA[qi], VA), outB = blend(wB[qi], VB);
    const cat = [...outA, ...outB];
    const fin = WO[0].map((_, c) => u.sum(cat.map((v, r) => v * WO[r][c])));
    const rank = (row) => row.map((v, i) => i).sort((a, b) => row[b] - row[a]);
    const pct = (v) => `${Math.round(v * 100)}%`;
    const [f1, f2] = rank(full[qi]);
    const a1 = rank(wA[qi])[0], b1 = rank(wB[qi])[0];
    const dk = DM / h;
    const nf = (n) => n.toLocaleString('en-GB');

    // ---- layout
    const toks = s.tokens(TOKENS, { x: 500, y: 38, gap: 44, size: 17 });
    const big = s.text({ x: 500, y: 300, text: 'One attention head gives each token one set of weights.\nReading a sentence takes several at once.', size: 23, tone: 'muted' });
    const fullM = s.matrix({ x: 500, y: 306, cell: 64, gap: 5, values: full, range: [0, 1], showValues: true, digits: 2, tone: 'blue', rowLabels: TOKENS, colLabels: TOKENS, title: 'one head · queries and keys use all 4 dimensions', opacity: 0 });

    const HY = 292;
    const half = (x, values, tone, title, labels) => s.matrix({ x, y: HY, cell: 50, values, range: [-3, 3], diverging: true, showValues: true, digits: 1, tone, title, rowLabels: labels ? TOKENS : [], opacity: 0 });
    const qaM = half(140, QA, 'teal', 'head A · queries', true);
    const kaM = half(274, KA, 'teal', 'head A · keys');
    const qbM = half(480, QB, 'violet', 'head B · queries', true);
    const kbM = half(614, KB, 'violet', 'head B · keys');
    const splitT = s.text({ x: 838, y: 262, text: 'd_k = d_model / h\n= 4 / 2 = 2', size: 24, mono: true, tone: 'ink', opacity: 0 });
    const splitN = s.text({ x: 838, y: 350, text: 'each head has its own\nlearned W_Q, W_K, W_V', size: 17, tone: 'muted', opacity: 0 });
    const halves = [qaM, kaM, qbM, kbM, splitT, splitN];

    const AY = 236;
    const attA = s.matrix({ x: 205, y: AY, cell: 56, values: wA, range: [0, 1], showValues: true, digits: 2, tone: 'teal', rowLabels: TOKENS, colLabels: TOKENS, title: 'head A · attention weights', opacity: 0 });
    const attB = s.matrix({ x: 545, y: AY, cell: 56, values: wB, range: [0, 1], showValues: true, digits: 2, tone: 'violet', rowLabels: TOKENS, colLabels: TOKENS, title: 'head B · attention weights', opacity: 0 });
    const oA = s.matrix({ x: 205, y: 424, cell: 50, values: [outA], range: [0, 1], showValues: true, digits: 2, tone: 'teal', rowLabels: ['out A'], opacity: 0 });
    const oB = s.matrix({ x: 545, y: 424, cell: 50, values: [outB], range: [0, 1], showValues: true, digits: 2, tone: 'violet', rowLabels: ['out B'], opacity: 0 });
    const cA = s.matrix({ x: 321, y: 510, cell: 50, values: [outA], range: [0, 1], showValues: true, digits: 2, tone: 'teal', rowLabels: ['concat'], opacity: 0 });
    const cB = s.matrix({ x: 429, y: 510, cell: 50, values: [outB], range: [0, 1], showValues: true, digits: 2, tone: 'violet', opacity: 0 });
    const woM = s.matrix({ x: 845, y: 268, cell: 46, values: WO, range: [0, 1], showValues: true, digits: 1, tone: 'ink', title: 'W_O · learned output projection', opacity: 0 });
    const finM = s.matrix({ x: 845, y: 510, cell: 50, values: [fin], range: [0, 1], showValues: true, digits: 2, tone: 'amber', title: `new “${me}” · back to d_model = 4`, opacity: 0 });
    const arA = s.arrow({ from: attA, to: oA, fromSide: 'bottom', toSide: 'top', tone: 'teal', opacity: 0, progress: 0 });
    const arB = s.arrow({ from: attB, to: oB, fromSide: 'bottom', toSide: 'top', tone: 'violet', opacity: 0, progress: 0 });
    const arCA = s.arrow({ from: oA, to: cA, fromSide: 'bottom', toSide: 'top', tone: 'teal', opacity: 0, progress: 0 });
    const arCB = s.arrow({ from: oB, to: cB, fromSide: 'bottom', toSide: 'top', tone: 'violet', opacity: 0, progress: 0 });
    const arO = s.arrow({ from: cB, to: finM, fromSide: 'right', toSide: 'left', tone: 'amber', label: '× W_O', opacity: 0, progress: 0, gap: 12 });
    const headF = s.text({ x: 845, y: 236, text: 'inside each head:\nweights = softmax(Q·Kᵀ/√d_k)\noutput = weights · V\n\nd_k = 2, own softmax', size: 16, mono: true, tone: 'muted', opacity: 0 });
    const heads = [attA, attB, oA, oB, cA, cB, woM, finM, arA, arB, arCA, arCB, arO];

    const costB = s.bars({ x: 262, y: 306, w: 440, h: 340, horizontal: true, labels: HEADS.map((v) => `h = ${v}`), values: HEADS.map((v) => DM / v), max: DM, digits: 0, labelW: 74, tone: 'blue', hl: HEADS.indexOf(h), title: 'dimensions per head · d_k = 512 / h', opacity: 0 });
    const costT = s.text({
      x: 530, y: 306, anchor: 'start', mono: true, size: 18, tone: 'ink', opacity: 0,
      text: [`h = ${h} head${h > 1 ? 's' : ''} → d_k = 512 / ${h} = ${dk}`, '', `W_Q, W_K, W_V: 3 × ${h} × (512 × ${dk})`, `${NB}${NB}= ${nf(3 * h * DM * dk)} weights`, '', `W_O: 512 × 512 = ${nf(DM * DM)} weights`, '', `total ${nf(3 * h * DM * dk + DM * DM)}, the same for any h`].join('\n'),
    });

    s.step('One head, one answer', `In the last lesson each token got one set of attention weights. But “${me}” may need more than one thing from the sentence at the same time.`, () => {
      toks[qi].tone('violet').glow();
    });

    big.hide();

    s.step('A single pattern', `With one head using all four dimensions, “${me}” has to share one softmax between everything it wants: ${pct(full[qi][f1])} on “${TOKENS[f1]}”, ${pct(full[qi][f2])} on “${TOKENS[f2]}”. Two needs are blurred into one average.`, () => {
      fullM.set({ opacity: 1, hlRow: qi });
    });

    s.step('Split the width', 'Give every token two small query and key vectors instead of one large pair. Each set comes from its own learned projection and lives in d_k = 4 / 2 = 2 dimensions. Each set is one head. The numbers are hand-picked so the patterns are easy to read.', () => {
      fullM.hide();
      s.show(halves);
    });

    s.step('Head A looks back', `Head A runs ordinary attention on its own queries and keys. Its pattern is positional: each token attends mostly to the one before it, and the first token to itself. “${me}” puts ${pct(wA[qi][a1])} on “${TOKENS[a1]}”.`, () => {
      s.hide(halves);
      headF.show();
      attA.set({ opacity: 1, hlRow: qi });
    });

    s.step('Head B looks for meaning', `Head B is the head from the self-attention lesson, with its own softmax. “${me}” puts ${pct(wB[qi][b1])} on “${TOKENS[b1]}”. Neither head had to give up weight for the other.`, () => {
      attB.set({ opacity: 1, hlRow: qi });
    });

    s.step('Each head blends its values', `Each head has its own value vectors and takes its own weighted sum. For “${me}” head A returns [${outA.map((v) => v.toFixed(2)).join(', ')}] and head B returns [${outB.map((v) => v.toFixed(2)).join(', ')}]: two numbers each.`, () => {
      s.show(oA, oB);
      arA.set({ opacity: 1, progress: 1 });
      arB.set({ opacity: 1, progress: 1 });
    });

    s.step('Concatenate', 'The head outputs are placed side by side, not averaged. Two heads of two dimensions give back a vector of d_model = 4, and what each head found stays in its own slots.', () => {
      s.show(cA, cB);
      arCA.set({ opacity: 1, progress: 1 });
      arCB.set({ opacity: 1, progress: 1 });
    });

    s.step('Mix with W_O', `One more learned matrix, W_O, multiplies the concatenated vector so information from different heads can combine. The result, [${fin.map((v) => v.toFixed(2)).join(', ')}], is the layer's output for “${me}”.`, () => {
      headF.hide();
      woM.show();
      finM.show().pulse();
      arO.set({ opacity: 1, progress: 1 });
    });

    s.step('Same cost as one head', `In the original Transformer d_model = 512. With h = ${h}, each head works in ${dk} dimensions, and the projections hold ${nf(3 * h * DM * dk + DM * DM)} weights in total. Change h: the total does not move.`, () => {
      s.hide(heads);
      s.show(costB, costT);
    });

    s.step('Specialists side by side', 'Multi-head attention is several narrow attention operations in parallel, each with its own softmax, concatenated and mixed. One token can read different places for different reasons in a single layer.', () => {
      s.hide(costB, costT);
      s.show(heads);
      [arA, arB, arCA, arCB, arO].forEach((a) => a.set({ progress: 1 }));
      attA.set({ hlRow: -1 });
      attB.set({ hlRow: -1 });
    });
  },
};
