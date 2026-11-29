// Three wirings of the same block: encoder-only, decoder-only, encoder-decoder.
// The attention masks are computed, and a select control moves the token whose view is highlighted.
const TOK = ['the', 'cat', 'sat', 'on', 'it'];
const SRC = ['le', 'chat', 'dort'];
const TGT = ['the', 'cat', 'sleeps'];
// Cross-attention weights for the translation example (rows: target words, columns: source words).
// Hand-picked to show the alignment a trained model learns; each row sums to 1.
const CROSS = [
  [0.85, 0.10, 0.05],
  [0.08, 0.86, 0.06],
  [0.04, 0.10, 0.86],
];

export default {
  id: 'encoder-decoder-variants',
  title: 'Encoder-only, decoder-only, encoder-decoder',
  tagline: 'One block, three wirings: an attention mask and a training objective decide whether a transformer reads, writes or translates.',

  mechanism: [
    {
      h: 'Same block, two choices',
      p: [
        'BERT, GPT and T5 are built from the same transformer block. They differ in two decisions. The first is the attention mask: which positions each token is allowed to look at. The second is the pretraining objective: what the model is asked to predict.',
        'Those two decisions determine what comes out of the model and therefore what it can be used for.',
      ],
    },
    {
      h: 'Encoder-only: read everything, predict the blanks',
      p: [
        'An encoder uses no mask between tokens: every position attends to every other, left and right. It is pretrained by masked language modelling. In BERT, 15% of the tokens are selected; of those, 80% are replaced by a [MASK] token, 10% by a random token and 10% are left unchanged, and the model must recover the originals.',
        'The output is one contextual vector per input token. A small head on top turns those vectors into a class label, a tag per token, a single embedding for the passage, or a relevance score. It has no next-token output, so it is not used to write text.',
      ],
    },
    {
      h: 'Decoder-only: see the past, predict the next token',
      p: [
        'A decoder applies a causal mask: position i may attend to positions 1 to i and nothing later. It is pretrained on next-token prediction at every position in parallel. Because of the mask, no position can see the token it is being asked to predict.',
        'The output at the last position is a probability distribution over the next token. Sampling a token, appending it and running again produces text. Nearly all chat LLMs are decoder-only: the prompt and the answer are one continuous sequence.',
      ],
      formula: 'encoder:  mask[i][j] = 1 for all i, j        decoder:  mask[i][j] = 1 only if j ≤ i',
    },
    {
      h: 'Encoder-decoder: read one sequence, write another',
      p: [
        'The original Transformer has both stacks. The encoder reads the source with full attention. The decoder generates the target with a causal mask, and each decoder block has one extra layer, cross-attention, whose queries come from the decoder and whose keys and values are the encoder outputs.',
        'This suits tasks where the input and the output are different sequences: translation, summarisation, speech recognition. T5 and BART are text-to-text models of this shape; Whisper encodes audio and decodes text.',
      ],
    },
  ],

  toolsNote: 'The model class you load tells you which wiring you get, and so what kind of output to expect.',
  tools: [
    { name: 'BERT · RoBERTa · ModernBERT', kind: 'encoder', note: 'Bidirectional encoders pretrained with masked language modelling. Fine-tuned with a classification, tagging or ranking head; they return vectors, not text.' },
    { name: 'GPT · Llama · Mistral', kind: 'decoder', note: 'Causal decoders pretrained on next-token prediction. Everything, instructions, context and answer, is one token sequence that the model continues.' },
    { name: 'T5 · BART · Whisper', kind: 'encoder-decoder', note: 'An encoder reads the whole input (text, or audio features in Whisper) and a decoder generates the output while cross-attending to the encoder states.' },
    { name: 'Hugging Face Auto classes', kind: 'library', note: 'AutoModelForMaskedLM, AutoModelForCausalLM and AutoModelForSeq2SeqLM load the three wirings with the matching output head; AutoModel returns the bare per-token vectors.' },
    { name: 'sentence-transformers', kind: 'library', note: 'Wraps an encoder with a pooling step, typically the mean of the token vectors, to produce one embedding per text, and trains it so that similar texts land close together.' },
  ],

  pipeline: {
    stages: ['Task', 'Choose wiring', 'Pretrain objective', 'Fine-tune / prompt', 'Output head', 'Use'],
    active: 1,
    note: 'In a RAG system both kinds usually appear: an encoder-style model makes the embeddings and reranks, and a decoder-only LLM writes the answer.',
  },

  pitfalls: [
    'An embedding model is not the chat model with a different setting. It is usually a separate encoder, or a decoder adapted with pooling, trained for a different objective.',
    'The names are confusing: a "decoder-only" model still reads its prompt. It reads and writes with the same causal stack.',
    'An encoder cannot see more than its fixed maximum input and is not built to generate. Asking BERT to write a sentence is a category error, not a prompt problem.',
    'Bidirectional attention is why encoders are strong at understanding tasks for their size: every token sees its full context. A causal model sees only the left side at each position.',
  ],

  takeaways: [
    'Encoder-only: full attention, masked-token pretraining, outputs one vector per token. Used for classification, embeddings and reranking.',
    'Decoder-only: causal mask, next-token pretraining, outputs the next-token distribution. Used for generation; nearly all chat LLMs are this.',
    'Encoder-decoder: a full-attention encoder plus a causal decoder joined by cross-attention. Used when one sequence is turned into another.',
    'The attention mask and the training objective, not the block, are what differ.',
  ],

  sources: [
    { title: 'Hugging Face LLM Course, chapter 1: How do Transformers work?', url: 'https://huggingface.co/learn/llm-course/chapter1/4' },
    { title: 'Devlin et al., "BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding" (2018)', url: 'https://arxiv.org/abs/1810.04805' },
    { title: 'Vaswani et al., "Attention Is All You Need" (2017)', url: 'https://arxiv.org/abs/1706.03762' },
    { title: 'Raffel et al., "Exploring the Limits of Transfer Learning with a Unified Text-to-Text Transformer" (T5, 2019)', url: 'https://arxiv.org/abs/1910.10683' },
    { title: 'Radford et al., "Robust Speech Recognition via Large-Scale Weak Supervision" (Whisper, 2022)', url: 'https://arxiv.org/abs/2212.04356' },
  ],

  build(s) {
    const { u } = s;
    const fi = TOK.indexOf(s.select('focus', { label: 'Token whose view is highlighted', options: TOK, value: 'sat' }));
    const F = TOK[fi];
    const n = TOK.length;

    // ---- the masks, computed
    const full = u.range(n, () => u.range(n, () => 1));
    const causal = u.range(n, (i) => u.range(n, (j) => (j <= i ? 1 : 0)));
    const seesEnc = u.sum(full[fi]), seesDec = u.sum(causal[fi]);
    const after = n - 1 - fi;
    const next = fi < n - 1 ? TOK[fi + 1] : null;
    const tb = CROSS[1].indexOf(Math.max(...CROSS[1]));

    // ---- layout: three columns
    const CX = [170, 500, 830];
    const tones = ['blue', 'violet', 'teal'];
    ['Encoder-only · BERT family', 'Decoder-only · GPT family', 'Encoder-decoder · T5, Whisper'].forEach((label, i) => s.frame({ x: CX[i], y: 283, w: 300, h: 506, label, tone: tones[i] }));
    const intro = ['reads', 'writes', 'reads,\nthen writes'].map((text, i) => s.text({ x: CX[i], y: 283, text, size: 30, weight: 700, tone: tones[i] }));

    const pillW = (t) => 18 + 9 * t.length;
    const row = (words, cx, y, props) => {
      const total = u.sum(words.map(pillW)) + 5 * (words.length - 1);
      let x = cx - total / 2;
      return words.map((t) => { const w = pillW(t); const el = s.token({ text: t, x: x + w / 2, y, w, h: 32, radius: 16, size: 14, opacity: 0, ...props }); x += w + 5; return el; });
    };
    const maskM = (i, values) => s.matrix({ x: CX[i] + 18, y: 206, cell: 34, gap: 3, values, range: [0, 1], tone: tones[i], rowLabels: TOK, colLabels: TOK, title: 'row may attend to column', opacity: 0 });

    // column 1: encoder
    const m1 = maskM(0, full);
    const n1 = s.text({ x: CX[0], y: 320, text: `“${F}” sees ${seesEnc} of ${n} tokens`, size: 16, tone: 'blue', opacity: 0 });
    const mlmWords = TOK.map((t, i) => (i === fi ? '[MASK]' : t));
    const mlm = row(mlmWords, CX[0], 364, { tone: 'blue' });
    const p1 = s.text({ x: CX[0], y: 406, text: `left and right context → “${F}”`, size: 15, tone: 'green', opacity: 0 });
    const o1 = s.box({ x: CX[0], y: 478, w: 270, h: 62, label: 'one vector per token', sub: 'classify · embed · rerank', tone: 'blue', size: 17, opacity: 0 });

    // column 2: decoder
    const m2 = maskM(1, causal);
    const n2 = s.text({ x: CX[1], y: 320, text: `“${F}” sees ${seesDec} of ${n} tokens`, size: 16, tone: 'violet', opacity: 0 });
    const clm = row(TOK, CX[1], 358, { tone: 'violet' });
    const clmArrow = clm.map((t) => s.text({ x: t.x, y: 385, text: '↓', size: 15, tone: 'muted', opacity: 0 }));
    const clmTarget = clm.map((t, i) => s.text({ x: t.x, y: 405, text: i < n - 1 ? TOK[i + 1] : 'end', size: 14, mono: true, weight: i === fi ? 700 : 500, tone: i === fi ? 'amber' : 'green', opacity: 0 }));
    const o2 = s.box({ x: CX[1], y: 478, w: 270, h: 62, label: 'next-token probabilities', sub: 'sample, append, repeat: generation', tone: 'violet', size: 17, opacity: 0 });

    // column 3: encoder-decoder
    const src = row(SRC, CX[2], 84, { tone: 'blue' });
    const encB = s.box({ x: CX[2], y: 128, w: 250, h: 38, label: 'Encoder · sees the whole source', tone: 'blue', size: 14, opacity: 0 });
    const cross = s.matrix({ x: CX[2] + 28, y: 280, cell: 44, values: CROSS, range: [0, 1], showValues: true, digits: 2, tone: 'teal', rowLabels: TGT, colLabels: SRC, opacity: 0 });
    const decB = s.box({ x: CX[2], y: 392, w: 262, h: 38, label: 'Decoder · causal + cross-attention', tone: 'violet', size: 14, opacity: 0 });
    const tgt = row(TGT, CX[2], 444, { tone: 'green' });
    const o3 = s.text({ x: CX[2], y: 494, text: 'translate · summarise · transcribe', size: 16, tone: 'teal', opacity: 0 });
    const e1 = s.arrow({ from: { x: CX[2] + 28, y: 149 }, to: { x: CX[2] + 28, y: 186 }, tone: 'blue', label: 'keys, values', opacity: 0, progress: 0 });
    const e2 = s.arrow({ from: { x: CX[2] + 28, y: 371 }, to: { x: CX[2] + 28, y: 354 }, tone: 'violet', label: 'queries', opacity: 0, progress: 0 });

    s.step('One block, three wirings', 'The same transformer block can be wired three ways. What changes is which tokens may attend to which, and what the model is trained to predict. Those two choices decide what each family is good for.', () => {});

    s.step('Encoder: everyone sees everyone', `In an encoder nothing is masked: every token attends to every other, in both directions. “${F}” sees all ${n} tokens${after ? `, including the ${after} that come${after === 1 ? 's' : ''} after it` : ', and every earlier token sees it too'}.`, () => {
      intro[0].hide();
      m1.set({ opacity: 1, hlRow: fi });
      n1.show();
    });

    s.step('Trained by filling blanks', `Encoders are pretrained by hiding tokens and predicting them from both sides. BERT selects 15% of tokens: of those, 80% become [MASK], 10% a random token, 10% stay as they are. Here “${F}” is hidden.`, () => {
      mlm.forEach((t, i) => { t.show(); if (i === fi) t.tone('amber').glow(); });
      p1.show();
    });

    s.step('Out: one vector per token', 'The result is one context-aware vector per token, with no next-token output for writing text. A small head uses those vectors: a classifier, a pooling step that makes one embedding for the passage, or a relevance score in a reranker.', () => {
      o1.show().pulse();
    });

    s.step('Decoder: only the past', `A decoder adds a causal mask: a token may attend to itself and to earlier tokens, never to later ones. “${F}” sees ${seesDec} of ${n}${seesDec === n ? ', only because it is last' : ''}. This is what makes left-to-right generation possible.`, () => {
      intro[1].hide();
      m2.set({ opacity: 1, hlRow: fi });
      n2.show();
    });

    s.step('Trained to predict the next token', `Decoders are pretrained to predict the next token at every position at once. The mask guarantees that no position can look at its own answer. From “${F}” the model must predict ${next ? `“${next}”` : 'the end of the text'}.`, () => {
      s.show(clm, clmArrow, clmTarget);
      clm[fi].glow();
    });

    s.step('Out: the next token', 'The output is a probability distribution over the next token. Sample one, append it, run again: that loop is text generation. Chat LLMs, such as the GPT, Llama and Mistral families, are decoder-only.', () => {
      o2.show().pulse();
    });

    s.step('Encoder-decoder: two stacks', 'The original Transformer has both. An encoder reads the whole source sentence with full attention. A decoder writes the target one token at a time under a causal mask.', () => {
      intro[2].hide();
      s.show(src, encB, decB, tgt);
    });

    s.step('Cross-attention joins them', `Each decoder block has one extra attention layer. Its queries come from the decoder; its keys and values are the encoder outputs. So every word being written can consult the entire source. With the illustrative weights here, “${TGT[1]}” puts ${Math.round(CROSS[1][tb] * 100)}% on “${SRC[tb]}”.`, () => {
      cross.set({ opacity: 1, hlRow: 1 });
      e1.set({ opacity: 1, progress: 1 });
      e2.set({ opacity: 1, progress: 1 });
    });

    s.step('Sequence in, sequence out', 'This shape fits tasks where input and output are different sequences: translation, summarisation, speech recognition. T5 and BART map text to text; Whisper encodes audio and decodes text.', () => {
      o3.show();
      cross.set({ hlRow: -1 });
    });

    s.step('Pick by the job', 'Need vectors for search or classification: an encoder. Need text written: a decoder, which is what nearly every chat LLM is. Need one sequence turned into another, such as speech into text: an encoder-decoder.', () => {
      m1.set({ hlRow: -1 });
      m2.set({ hlRow: -1 });
      mlm[fi].glow(false);
      clm[fi].glow(false);
      [o1, o2].forEach((b) => b.glow());
    });
  },
};
