// Multimodal models in three parts, all computed: an 8×8 image cut into patches
// and projected (ViT), a contrastive similarity matrix that is really trained
// (CLIP), and the token budget of an image inside an LLM prompt (VLM).
const IMAGE = [ // a tree, a sun and the ground; 0 = dark, 1 = bright
  [0.1, 0.1, 0.1, 0.1, 0.1, 0.9, 1.0, 0.1],
  [0.1, 0.1, 0.1, 0.1, 0.1, 1.0, 0.9, 0.1],
  [0.1, 0.1, 0.3, 0.1, 0.1, 0.1, 0.1, 0.1],
  [0.1, 0.3, 0.6, 0.3, 0.1, 0.1, 0.1, 0.1],
  [0.3, 0.6, 0.8, 0.6, 0.3, 0.1, 0.1, 0.1],
  [0.1, 0.1, 0.5, 0.1, 0.1, 0.1, 0.1, 0.1],
  [0.6, 0.6, 0.6, 0.6, 0.6, 0.6, 0.6, 0.6],
  [0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 0.7],
];
const SIDE = 8, DIM = 3;
const PICS = ['dog photo', 'cat photo', 'bar chart'];
const CAPTIONS = ['"a dog"', '"a cat"', '"a chart"'];
const QUESTION = ['What', 'is', 'in', 'this', 'image', '?'];
const ANSWER = ['A', 'tree', 'and', 'a', 'sun'];
const TAU = 0.1, CLIP_STEPS = 150, CLIP_LR = 0.3;

const softmax = (v) => { const m = Math.max(...v); const e = v.map((x) => Math.exp(x - m)); const t = e.reduce((a, b) => a + b, 0); return e.map((x) => x / t); };
const unit = (v) => { const n = Math.hypot(...v) || 1; return v.map((x) => x / n); };

// Contrastive training of 3 image vectors and 3 caption vectors (18 numbers).
function clip(gauss) {
  let p = Array.from({ length: 18 }, () => gauss());
  const sims = (q) => {
    const im = [0, 1, 2].map((i) => unit(q.slice(i * 3, i * 3 + 3)));
    const tx = [0, 1, 2].map((i) => unit(q.slice(9 + i * 3, 12 + i * 3)));
    return im.map((a) => tx.map((b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  };
  const loss = (q) => {
    const S = sims(q);
    let L = 0;
    for (let i = 0; i < 3; i++) {
      L -= Math.log(softmax(S[i].map((v) => v / TAU))[i]);          // image → which caption
      L -= Math.log(softmax(S.map((row) => row[i] / TAU))[i]);      // caption → which image
    }
    return L / 6;
  };
  const before = sims(p), lossBefore = loss(p);
  for (let t = 0; t < CLIP_STEPS; t++) {
    const g = p.map((_, k) => { const a = p.slice(), b = p.slice(); a[k] += 1e-4; b[k] -= 1e-4; return (loss(a) - loss(b)) / 2e-4; });
    p = p.map((v, k) => v - CLIP_LR * g[k]);
  }
  return { before, after: sims(p), lossBefore, lossAfter: loss(p) };
}

export default {
  id: 'multimodal-models',
  title: 'Multimodal models',
  tagline: 'Cut an image into patches, turn each patch into a vector, and a transformer can read pictures the way it reads words.',

  mechanism: [
    {
      h: 'Vision transformer: an image as a sequence',
      p: [
        'A transformer takes a sequence of vectors. Text becomes one by tokenising and embedding. A vision transformer (ViT) does the equivalent for an image: it cuts the image into a grid of fixed-size square patches, for example 16 × 16 pixels each, and flattens each patch into a list of pixel values.',
        'Each flattened patch is multiplied by one learned matrix, which projects it to the model\'s vector size, and a position embedding is added so the model knows where the patch sat in the grid. From there on the patches go through ordinary transformer layers. A 224 × 224 image with 16 × 16 patches gives 14 × 14 = 196 patch vectors.',
      ],
      formula: 'patches = (H / P) × (W / P)        zᵢ = flatten(patchᵢ)·E + posᵢ',
    },
    {
      h: 'CLIP: one space for images and text',
      p: [
        'CLIP trains two encoders together, one for images and one for text, on a very large set of (image, caption) pairs. Each encoder outputs a single vector. In a batch of N pairs there are N × N possible image and caption combinations, and only the N on the diagonal are true matches.',
        'The contrastive loss raises the cosine similarity of the true pairs and lowers all the others, in both directions: each image must pick out its caption and each caption its image. The result is a shared embedding space where a photo of a dog lies near the words "a dog".',
        'That makes CLIP useful for retrieval and for classification without task-specific training: embed the candidate labels as text and choose the nearest. CLIP produces vectors. It does not write text.',
      ],
      formula: 'L = ½ · [ CE(rows of S / τ, diagonal) + CE(columns of S / τ, diagonal) ]',
    },
    {
      h: 'Vision-language models: image tokens in the prompt',
      p: [
        'A vision-language model joins a vision encoder to a language model. The encoder turns the image into patch vectors. A small projection layer maps those vectors into the language model\'s embedding space, where they are inserted into the input sequence next to the embedded text tokens.',
        'After that nothing is special: the language model attends over image positions and text positions alike and generates its answer one token at a time. Each image therefore occupies part of the context window, and the number of positions grows with resolution.',
      ],
    },
    {
      h: 'The same pattern for sound',
      p: [
        'Other modalities follow the same recipe: find a way to turn the signal into a sequence of vectors. Whisper, a speech recognition model, converts audio into a log-mel spectrogram (a picture of energy at each frequency over time), feeds it to a transformer encoder, and a decoder generates the transcript as text tokens.',
      ],
    },
  ],

  toolsNote: 'Most applications call a hosted multimodal model. These are the open pieces underneath and what each one computes.',
  tools: [
    { name: 'open_clip · SigLIP', kind: 'model', note: 'Image and text encoders trained contrastively. You call encode_image and encode_text and compare the vectors with cosine similarity. SigLIP replaces the softmax loss with a per-pair sigmoid loss.' },
    { name: 'LLaVA', kind: 'model', note: 'An open vision-language model built as described here: a CLIP vision encoder, a projection layer, and a language model that receives the projected patch vectors as extra input positions.' },
    { name: 'Whisper', kind: 'model', note: 'Encoder-decoder transformer for speech: the encoder reads a log-mel spectrogram, the decoder writes text tokens.' },
    { name: 'Hugging Face Transformers', kind: 'library', note: 'Image processors resize and normalise pixels and model classes do the patch embedding; a processor object pairs the image side with the tokenizer for vision-language models.' },
    { name: 'Claude, GPT and Gemini APIs', kind: 'service', note: 'Accept images inside a message. The provider encodes the image into positions in the model\'s context, and bills them as input tokens.' },
  ],

  pipeline: {
    stages: ['Image', 'Patchify', 'Patch embeddings', 'Vision encoder', 'Projector', 'LLM input sequence', 'Generate'],
    active: 2,
    note: 'Patch embedding is the bridge: once the image is a sequence of vectors, everything downstream is the transformer machinery used for text.',
  },

  pitfalls: [
    'Images are not free. They occupy context-window positions and are billed as input tokens, and the count rises with resolution.',
    'CLIP embeds; it does not generate. It can rank captions for an image, not write one.',
    'A contrastive model learns what distinguishes one image from the others in a batch. Fine detail such as counting objects or reading small text is often not captured in its single vector.',
    'Mixing embeddings from different models. An image vector from one model and a text vector from another do not share a space.',
  ],

  takeaways: [
    'A vision transformer turns an image into a sequence of patch vectors with one linear projection plus position embeddings.',
    'CLIP trains an image encoder and a text encoder so that matching pairs have high cosine similarity.',
    'A vision-language model projects patch vectors into an LLM\'s input sequence and then generates text as usual.',
    'Image input costs context: halving the patch side or doubling the resolution multiplies the count by four.',
  ],

  sources: [
    { title: 'Dosovitskiy et al., "An Image is Worth 16x16 Words" (2020)', url: 'https://arxiv.org/abs/2010.11929' },
    { title: 'Radford et al., "Learning Transferable Visual Models From Natural Language Supervision" (CLIP, 2021)', url: 'https://arxiv.org/abs/2103.00020' },
    { title: 'Liu et al., "Visual Instruction Tuning" (LLaVA, 2023)', url: 'https://arxiv.org/abs/2304.08485' },
    { title: 'Radford et al., "Robust Speech Recognition via Large-Scale Weak Supervision" (Whisper, 2022)', url: 'https://arxiv.org/abs/2212.04356' },
  ],

  build(s) {
    const { u } = s;
    const patchOpt = s.select('patch', { label: 'Patch size', options: ['4 × 4 pixels', '2 × 2 pixels'], value: '4 × 4 pixels' });
    const pic = PICS.indexOf(s.select('pic', { label: 'Image to classify with CLIP', options: PICS, value: 'dog photo' }));
    const P = patchOpt.startsWith('4') ? 4 : 2;
    const G = SIDE / P, N = G * G;                       // patches per side, patches in total

    // ---- part 1: patch embedding, really computed
    const er = u.rng(7);
    const E = u.range(P * P, () => u.range(DIM, () => 0.5 * u.gauss(er)));           // learned projection (random here)
    const pos = u.range(N, () => u.range(DIM, () => 0.2 * u.gauss(er)));             // position embeddings
    const patchPixels = (n) => { const r0 = Math.floor(n / G) * P, c0 = (n % G) * P; return u.range(P * P, (k) => IMAGE[r0 + Math.floor(k / P)][c0 + (k % P)]); };
    const emb = u.range(N, (n) => { const px = patchPixels(n); return u.range(DIM, (d) => u.sum(px.map((v, k) => v * E[k][d])) + pos[n][d]); });
    const embT = u.range(DIM, (d) => emb.map((e) => e[d]));                            // one column per patch
    const f1 = (v) => v.toFixed(1), f2 = (v) => v.toFixed(2);

    // ---- part 2: CLIP, really trained
    const cr = u.rng(3);
    const C = clip(() => u.gauss(cr));
    const diag = u.mean([0, 1, 2].map((i) => C.after[i][i]));
    const off = u.mean(C.after.flatMap((row, i) => row.filter((_, j) => j !== i)));
    const probs = softmax(C.after[pic].map((v) => v / TAU));

    // ---- layout: the image is 16 blocks of 2×2 pixels so it can be cut and moved
    const CELL = 36, PITCH = 2 * CELL + 4;               // one block is 74 px, blocks sit 76 px apart
    const blocks = u.range(16, (k) => {
      const bi = Math.floor(k / 4), bj = k % 4;
      return s.matrix({ x: 0, y: 0, cell: CELL, gap: 2, values: [[IMAGE[2 * bi][2 * bj], IMAGE[2 * bi][2 * bj + 1]], [IMAGE[2 * bi + 1][2 * bj], IMAGE[2 * bi + 1][2 * bj + 1]]], range: [0, 1], showValues: true, digits: 1, tone: 'blue' });
    });
    const layout = (mode) => blocks.forEach((b, k) => {
      const bi = Math.floor(k / 4), bj = k % 4;
      const gi = Math.floor(bi / (P / 2)), gj = Math.floor(bj / (P / 2));            // which patch this block belongs to
      const inI = bi - gi * (P / 2) - (P / 2 - 1) / 2, inJ = bj - gj * (P / 2) - (P / 2 - 1) / 2; // offset inside the patch
      if (mode === 'whole') b.set({ x: 200 + (bj - 1.5) * PITCH, y: 286 + (bi - 1.5) * PITCH, scale: 1, opacity: 1, showValues: true });
      if (mode === 'cut') { const sp = P === 4 ? 26 : 13; b.set({ x: 200 + (bj - 1.5) * PITCH + (gj - (G - 1) / 2) * sp, y: 286 + (bi - 1.5) * PITCH + (gi - (G - 1) / 2) * sp, scale: 0.9, showValues: false }); }
      if (mode === 'row') { const sc = 0.66, n = gi * G + gj, step = P === 4 ? 150 : 56; b.set({ x: 500 + (n - (N - 1) / 2) * step + inJ * PITCH * sc, y: 96 + inI * PITCH * sc, scale: sc, opacity: 1, showValues: false }); }
      if (mode === 'thumb') b.set({ x: 96 + (bj - 1.5) * PITCH * 0.42, y: 120 + (bi - 1.5) * PITCH * 0.42, scale: 0.42, opacity: 1, showValues: false });
      if (mode === 'gone') b.set({ opacity: 0 });
    });
    layout('whole');
    const intro = s.text({ x: 690, y: 286, size: 21, tone: 'muted', text: 'An 8 × 8 greyscale image.\nEvery pixel is one number:\n0 is dark, 1 is bright.\n\nA transformer reads a sequence\nof vectors, so the image has\nto become one.' });
    const embM = s.matrix({
      x: 500, y: 300, cell: P === 4 ? 60 : 46, gap: P === 4 ? 8 : 10, values: embT, range: [-2, 2], showValues: true, digits: 1, tone: 'violet',
      title: 'patch embeddings · one column per patch', opacity: 0,
    });
    const toEmb = s.arrow({ from: { x: 500, y: 152 }, to: { x: 500, y: P === 4 ? 176 : 196 }, tone: 'violet', opacity: 0, progress: 0 });
    const embNote = s.text({ x: 524, y: P === 4 ? 164 : 174, anchor: 'start', size: 15, tone: 'violet', text: 'flatten · multiply by learned matrix E · add position', opacity: 0 });
    const vit = s.box({ x: 500, y: 478, w: 460, h: 68, label: 'Transformer layers', sub: 'self-attention and MLP, the same blocks a language model uses', tone: 'violet', opacity: 0 });
    const toVit = s.arrow({ from: embM, to: vit, tone: 'violet', opacity: 0, progress: 0 });

    // CLIP
    const encI = s.box({ x: 98, y: 330, w: 156, h: 70, label: 'Image encoder', sub: 'image → 1 vector', tone: 'blue', opacity: 0 });
    const encT = s.box({ x: 440, y: 86, w: 290, h: 66, label: 'Text encoder', sub: 'caption → 1 vector', tone: 'teal', opacity: 0 });
    const simM = s.matrix({
      x: 440, y: 330, cell: 92, gap: 6, values: C.before, range: [-1, 1], diverging: true, showValues: true, digits: 2, tone: 'green',
      rowLabels: PICS, colLabels: CAPTIONS, opacity: 0,
    });
    const aI = s.arrow({ from: encI, to: { x: 208, y: 330 }, fromSide: 'right', tone: 'blue', opacity: 0, progress: 0 });
    const aT = s.arrow({ from: encT, to: { x: 440, y: 156 }, fromSide: 'bottom', tone: 'teal', opacity: 0, progress: 0 });
    const simTitle = s.text({ x: 440, y: 506, size: 16, tone: 'muted', text: 'each cell: cosine similarity of an image vector and a caption vector', opacity: 0 });
    const clipBars = s.bars({
      x: 812, y: 330, w: 330, h: 250, horizontal: true, labels: CAPTIONS, values: probs, max: 1, labelW: 96, tone: 'teal', hl: pic, hlTone: 'green',
      title: `softmax over captions · ${PICS[pic]}`, opacity: 0,
    });
    const clipNote = s.text({ x: 800, y: 330, size: 18, tone: 'muted', text: 'Before training the\nnumbers mean nothing:\nthe encoders are random.', opacity: 0 });

    // vision-language model
    const tw = N * 25 - 3;
    const enc2 = s.box({ x: 330, y: 120, w: 200, h: 64, label: 'Vision encoder', sub: 'patch vectors', tone: 'blue', opacity: 0 });
    const proj = s.box({ x: 580, y: 120, w: 200, h: 64, label: 'Projector', sub: "into the LLM's space", tone: 'violet', opacity: 0 });
    const v1 = s.arrow({ from: { x: 166, y: 120 }, to: enc2, opacity: 0, progress: 0 });
    const v2 = s.arrow({ from: enc2, to: proj, opacity: 0, progress: 0 });
    const seq = s.frame({ x: 500, y: 300, w: 940, h: 84, tone: 'violet', opacity: 0 });
    const seqLabel = s.text({ x: 966, y: 236, anchor: 'end', size: 16, tone: 'violet', weight: 600, text: `LLM input: ${N} image positions + ${QUESTION.length} text tokens = ${N + QUESTION.length}`, opacity: 0 });
    const imgTok = s.matrix({ x: 52 + tw / 2, y: 300, cell: 22, gap: 3, values: [u.range(N, (n) => u.clamp(0.35 + 0.3 * emb[n][0], 0.15, 1))], range: [0, 1], tone: 'violet', opacity: 0 });
    const v3 = s.arrow({ from: proj, to: imgTok, fromSide: 'bottom', toSide: 'top', bend: -30, tone: 'violet', opacity: 0, progress: 0 });
    const qTok = s.tokens(QUESTION, { x: (52 + tw + 24 + 948) / 2, y: 300, gap: 8, size: 15, tone: 'teal', opacity: 0 });
    const llm = s.box({ x: 500, y: 410, w: 400, h: 60, label: 'Language model', sub: 'attends over image and text positions alike', tone: 'ink', opacity: 0 });
    const v4 = s.arrow({ from: { x: 500, y: 346 }, to: llm, opacity: 0, progress: 0 });
    const outTok = s.tokens(ANSWER, { x: 500, y: 506, gap: 8, size: 15, tone: 'green', opacity: 0 });
    const v5 = s.arrow({ from: llm, to: { x: 500, y: 484 }, opacity: 0, progress: 0 });
    const cost = s.text({ x: 944, y: 120, anchor: 'end', size: 17, tone: 'amber', text: `(${SIDE} ÷ ${P})² = ${N} positions\nper image at this patch size`, opacity: 0 });
    const part1 = [embM, toEmb, embNote, vit, toVit];
    const part2 = [encI, encT, simM, aI, aT, clipBars, clipNote, simTitle];

    s.step('An image is a grid of numbers', 'This 8 × 8 picture of a tree and a sun is just 64 brightness values. A transformer cannot take a grid. It takes a sequence of vectors, so the first job is to turn the picture into one.', () => {});

    s.step('Cut it into patches', `Slice the image into squares of ${P} × ${P} pixels. That gives ${G} × ${G} = ${N} patches. Each patch plays the role a token plays in text.`, () => {
      intro.set({ text: `${SIDE} ÷ ${P} = ${G} patches per side\n${G} × ${G} = ${N} patches\n\nEach patch holds\n${P} × ${P} = ${P * P} pixel values.` });
      layout('cut');
    });

    s.step('Line them up', `Read the patches left to right, top to bottom, like words on a page. The image is now a sequence of ${N} items, and each item is a list of ${P * P} pixel values.`, () => {
      intro.set({ y: 330, text: `A sequence of ${N} patches,\neach a list of ${P * P} pixel values.\n\nNext: one vector per patch.` , x: 500 });
      layout('row');
    });

    s.step('Project each patch to a vector', `Flatten a patch into ${P * P} numbers, multiply by one learned ${P * P} × ${DIM} matrix (random in this toy) and add a position vector. Patch 1 becomes [${emb[0].map(f1).join(', ')}]. Real models use hundreds of numbers per patch, not ${DIM}.`, () => {
      intro.hide();
      embM.set({ opacity: 1, hlCol: 0 });
      toEmb.set({ opacity: 1, progress: 1 });
      embNote.show();
    });

    s.step('Now it is a transformer problem', `These ${N} vectors go through ordinary transformer layers, exactly as word embeddings would. This is a vision transformer. A 224 × 224 image cut into 16 × 16 patches gives 196 of them.`, () => {
      embM.set({ hlCol: -1 });
      vit.show();
      toVit.set({ opacity: 1, progress: 1 });
    });

    s.step('Two encoders, one space', 'CLIP pairs an image encoder with a text encoder. Each returns a single vector, and the score for an image and a caption is the cosine similarity of the two. Untrained, the scores are arbitrary.', () => {
      layout('gone');
      s.hide(part1);
      s.show(encI, encT, simM, clipNote, simTitle);
      aI.set({ opacity: 1, progress: 1 });
      aT.set({ opacity: 1, progress: 1 });
    });

    s.step('Contrastive training', `Matching pairs sit on the diagonal. The loss pulls those up and pushes every other cell down. This toy trains the six vectors directly: after ${CLIP_STEPS} gradient steps the diagonal averages ${f2(diag)}, the rest ${f2(off)}, and the loss fell from ${f2(C.lossBefore)} to ${C.lossAfter < 0.005 ? 'almost 0' : f2(C.lossAfter)}.`, () => {
      simM.set({ values: C.after, hl: [[0, 0], [1, 1], [2, 2]] });
      clipNote.set({ text: 'Each image must pick its\ncaption, and each caption\nits image.' });
    });

    s.step('Classify by comparing', `To label the ${PICS[pic]}, embed each candidate caption and take a softmax over its row (scores ÷ ${TAU}). ${CAPTIONS[pic]} gets ${f2(probs[pic])}. No classifier was trained. CLIP ranks text; it cannot write it.`, () => {
      simM.set({ hl: [], hlRow: pic });
      clipNote.hide();
      clipBars.show();
    });

    s.step('Image tokens for a language model', `A vision-language model goes further. A projector maps the ${N} patch vectors into the language model's embedding space and they are placed in the input sequence, next to the embedded text of the question.`, () => {
      s.hide(part2);
      layout('thumb');
      s.show(enc2, proj, seq, seqLabel, imgTok, qTok);
      [v1, v2, v3].forEach((a) => a.set({ opacity: 1, progress: 1 }));
    });

    s.step('Then it is next-token prediction', 'From here nothing is special. The language model attends over image positions and text positions together and writes its answer one token at a time.', () => {
      llm.show();
      v4.set({ opacity: 1, progress: 1 });
      v5.set({ opacity: 1, progress: 1 });
      s.show(outTok);
    });

    s.step('Images spend context', `The image took ${N} of the ${N + QUESTION.length} input positions. ${P === 4 ? 'Halve the patch side and it would take 16.' : 'With 4 × 4 patches it would take only 4.'} Patches become vectors, and vectors feed a shared space (CLIP) or a language model's prompt.`, () => {
      cost.show();
      seq.tone('amber');
      seqLabel.tone('amber');
    });
  },
};
