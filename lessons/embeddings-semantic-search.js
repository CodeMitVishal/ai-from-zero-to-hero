// Semantic search in two dimensions: token vectors are mean-pooled into a query
// vector, then ranked against stored document vectors by cosine similarity.
const polar = (r, deg) => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)];
const DOCS = [
  { id: 'd1', label: 'refund timing', text: 'Refunds take 5 to 7 business days', deg: 16 },
  { id: 'd2', label: 'return an item', text: 'How to return an item', deg: 40 },
  { id: 'd3', label: 'shipping costs', text: 'Shipping costs by country', deg: 78 },
  { id: 'd4', label: 'track a parcel', text: 'Track your parcel', deg: 100 },
  { id: 'd5', label: 'careers', text: 'Careers at Acme', deg: 155 },
].map((d) => ({ ...d, vec: polar(1, d.deg) }));
// Per-token output of the encoder for each query (length, direction). Content words carry most of the weight.
const QUERIES = {
  'when do I get my money back': [['when', 0.5, 40], ['do', 0.3, 50], ['I', 0.3, 30], ['get', 0.6, 25], ['my', 0.4, 30], ['money', 1.2, 12], ['back', 1.0, 18]],
  'where is my package': [['where', 0.7, 110], ['is', 0.3, 70], ['my', 0.4, 60], ['package', 1.3, 98]],
};
const NEGATED = [['I', 0.3, 20], ['do', 0.3, 30], ['not', 0.3, 120], ['want', 0.5, 20], ['a', 0.2, 20], ['refund', 1.4, 12]];
const words = (t) => t.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

export default {
  id: 'embeddings-semantic-search',
  title: 'Embeddings & semantic search',
  tagline: 'Turn every text into a vector so that similar meanings point the same way, then search by comparing directions.',

  mechanism: [
    {
      h: 'From text to one vector',
      p: [
        'An embedding model is usually a transformer encoder followed by a pooling step. The encoder reads the tokens and produces one contextual vector per token. Pooling collapses those into a single vector for the whole text, most often by averaging them (mean pooling) or by taking the vector of a special first token. Some newer embedding models are built on a decoder language model instead and take the vector of the last token.',
        'Whatever the length of the input, the output has a fixed size, commonly between 384 and 3,072 numbers. That vector is the embedding. The model is small and fast compared with a chat model, and it is a different model: it produces vectors, not text.',
      ],
      formula: 'embedding(text) = pool( encoder(tokens) )        mean pooling:  (v₁ + v₂ + … + vₙ) / n',
    },
    {
      h: 'Why similar meanings land close',
      p: [
        'The space is shaped by contrastive training. The model is shown pairs that belong together, such as a question and a passage that answers it. The loss pulls the two vectors of a pair towards each other and pushes the passage vectors of the other pairs in the batch away.',
        'After many millions of pairs, direction in the space encodes meaning. "Money back" and "refund" share no words, but they were pulled together because they appeared in matching pairs.',
      ],
    },
    {
      h: 'Search is a comparison of directions',
      p: [
        'Indexing happens once: embed every document and store the vectors. At query time, embed the query with the same model, score it against every stored vector and return the k highest. The usual score is cosine similarity, the cosine of the angle between two vectors, which ignores their lengths.',
        'Many models output vectors of length 1, in which case cosine similarity is simply the dot product. With millions of vectors an approximate nearest-neighbour index replaces the exhaustive comparison.',
      ],
      formula: 'cos(q, d) = (q · d) / (‖q‖ · ‖d‖)',
    },
    {
      h: 'What embeddings miss',
      p: [
        'Similar is not the same as relevant. One vector per text blurs detail: exact identifiers, numbers and negation change the meaning a lot and the vector very little. "I do not want a refund" lands next to documents about refunds.',
        'This is why production systems pair embedding search with keyword search and a reranking step, and why you must evaluate retrieval on your own queries rather than assume it works.',
      ],
    },
  ],

  toolsNote: 'All of these do the same job, text in and a fixed-length vector out. They differ in size, languages, vector length and where they run.',
  tools: [
    { name: 'sentence-transformers', kind: 'library', note: 'model.encode(texts) tokenises, runs the encoder, applies the pooling module and optionally normalises. It also contains the contrastive losses used to train such models.' },
    { name: 'BGE · E5', kind: 'open models', note: 'Open-weight embedding models you can run yourself. E5 expects a "query: " or "passage: " prefix on the input, because it was trained with them.' },
    { name: 'OpenAI text-embedding-3', kind: 'API', note: 'Hosted embedding models; a dimensions parameter lets you shorten the returned vector to trade accuracy for storage.' },
    { name: 'Cohere Embed', kind: 'API', note: 'Takes an input_type that says whether the text is a search query or a document, so each side is embedded appropriately.' },
    { name: 'Voyage AI', kind: 'API', note: 'Hosted embedding models, including ones specialised for domains such as code, law and finance.' },
    { name: 'Gemini embeddings', kind: 'API', note: 'Hosted embeddings that are told the task (retrieval query, retrieval document, classification and others): through a task type parameter on gemini-embedding-001, and through a task prefix written into the text on the newer gemini-embedding-2.' },
  ],

  pipeline: {
    stages: ['Documents', 'Embed (once)', 'Store vectors', 'Embed the query', 'Cosine similarity', 'Top-k results'],
    active: 4,
    note: 'Embedding the corpus is the offline half; embedding the query and comparing is the online half. Both halves must use the same model, or the two sets of vectors do not share a space.',
  },

  pitfalls: [
    'Embedding queries and documents with different models, or forgetting the query and document prefixes a model was trained with. The vectors then do not share a space.',
    'Changing the embedding model without re-embedding every stored document. Old and new vectors cannot be compared.',
    'Using a chat model\'s API and expecting embeddings, or the reverse. They are separate models with separate endpoints.',
    'Trusting similarity as relevance. Embeddings miss exact identifiers, numbers and negation, which is the reason for hybrid search.',
  ],

  takeaways: [
    'An embedding model maps a text of any length to one fixed-size vector: encoder, then pooling.',
    'Contrastive training pulls matching texts together, so direction in the space carries meaning.',
    'Semantic search embeds the query, compares it with stored document vectors by cosine similarity and returns the top k.',
    'Same model on both sides, re-embed when it changes, and add keyword search for what vectors miss.',
  ],

  sources: [
    { title: 'Reimers and Gurevych, "Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks" (2019)', url: 'https://arxiv.org/abs/1908.10084' },
    { title: 'Wang et al., "Text Embeddings by Weakly-Supervised Contrastive Pre-training" (E5, 2022)', url: 'https://arxiv.org/abs/2212.03533' },
    { title: 'Hugging Face LLM Course: Semantic search with FAISS', url: 'https://huggingface.co/learn/llm-course/chapter5/6' },
    { title: 'Sentence Transformers documentation', url: 'https://sbert.net/' },
  ],

  build(s) {
    const { u } = s;
    const qText = s.select('query', { label: 'Query', options: Object.keys(QUERIES), value: 'when do I get my money back' });
    const k = s.slider('k', { label: 'Results to return (top-k)', min: 1, max: 3, step: 1, value: 2 });

    // ---- the real arithmetic
    const tokens = QUERIES[qText];
    const tv = tokens.map(([, r, deg]) => polar(r, deg));
    const pool = (vs) => [u.mean(vs.map((v) => v[0])), u.mean(vs.map((v) => v[1]))];
    const q = pool(tv);
    const sims = DOCS.map((d) => u.cosine(q, d.vec));
    const order = sims.map((_, i) => i).sort((a, b) => sims[b] - sims[a]);
    const top = order.slice(0, k), best = order[0];
    const shared = DOCS.map((d) => words(d.text).filter((w) => words(qText).includes(w)).length);
    const neg = pool(NEGATED.map(([, r, deg]) => polar(r, deg)));
    const negSim = u.cosine(neg, DOCS[0].vec);
    // an untrained encoder: the same texts at arbitrary directions
    const rr = u.rng(9);
    const wild = DOCS.map(() => polar(1, 12 + 156 * rr()));
    const wildQ = polar(u.norm(q), 12 + 156 * rr());
    const wildSims = wild.map((v) => u.cosine(wildQ, v));
    const wildBest = wildSims.indexOf(Math.max(...wildSims));
    const f2 = (v) => v.toFixed(2);
    const f3 = (v) => v.toFixed(3);
    const pair = (v) => `(${f2(v[0])}, ${f2(v[1])})`;

    // ---- layout
    s.text({ x: 22, y: 30, anchor: 'start', size: 17, weight: 600, text: `Query:  “${qText}”` });
    const tokM = s.matrix({ x: 150, y: 96 + (tokens.length * 48 - 4) / 2, cell: 44, values: tv, range: [-1.2, 1.2], diverging: true, showValues: true, digits: 2, tone: 'violet', rowLabels: tokens.map((t) => t[0]), title: 'token vectors', opacity: 0 });
    const poolY = 96 + tokens.length * 48 + 62;
    const poolM = s.matrix({ x: 150, y: poolY, cell: 44, values: [q], range: [-1.2, 1.2], diverging: true, showValues: true, digits: 2, tone: 'amber', rowLabels: ['mean'], title: 'query vector q', opacity: 0 });
    const poolA = s.arrow({ from: { x: 150, y: poolY - 62 }, to: { x: 150, y: poolY - 46 }, tone: 'amber', opacity: 0, progress: 0, gap: 0 });
    const list = s.text({ x: 226, y: 220, anchor: 'start', mono: true, size: 15, text: `the knowledge base\n\n${DOCS.map((d) => `${d.id}  ${d.text}`).join('\n')}` });
    const arc = u.range(41, (i) => polar(1, i * 4.5));
    const docLines = (vs, hot = [], o = 1) => vs.map((v, i) => ({ x1: 0, y1: 0, x2: v[0], y2: v[1], tone: hot.includes(i) ? 'amber' : 'blue', width: hot.includes(i) ? 4 : 2.5, opacity: o }));
    const docMarks = (vs, o = 1) => vs.map((v, i) => ({ x: v[0], y: v[1], tone: 'blue', r: 6, label: DOCS[i].id, opacity: o }));
    const qLine = (v, o = 1) => ({ x1: 0, y1: 0, x2: v[0], y2: v[1], tone: 'amber', width: 4, opacity: o });
    const qMark = (v, o = 1) => ({ x: v[0], y: v[1], tone: 'amber', r: 7, label: 'q', opacity: o });
    const negShown = neg.map((v) => (0.86 * v) / u.norm(neg));       // drawn longer than q so both stay visible; only direction matters
    const nLine = (o) => ({ x1: 0, y1: 0, x2: negShown[0], y2: negShown[1], tone: 'rose', width: 3.5, dashed: true, opacity: o });
    const nMark = (o) => ({ x: negShown[0], y: negShown[1], tone: 'rose', r: 6, label: '', opacity: o });
    const scene = (dv, qv, { docs = 1, hot = [], n = 0 } = {}) => ({ lines: [...docLines(dv, hot, docs), qLine(qv), nLine(n)], marks: [...docMarks(dv, docs), qMark(qv), nMark(n)] });
    const plot = s.plot({
      x: 416, y: 216, w: 400, h: 276, xRange: [-1.15, 1.15], yRange: [-0.12, 1.24], title: 'a toy embedding space · 2 dimensions', ticks: false,
      series: [{ points: arc, tone: 'muted', width: 1.5, dashed: true }],
      ...scene(DOCS.map((d) => d.vec), q, { docs: 0 }), opacity: 0,
    });
    const maths = s.text({ x: 252, y: 440, anchor: 'start', mono: true, size: 15, text: '', opacity: 0 });
    const bars = s.bars({
      x: 806, y: 300, w: 348, h: 440, horizontal: true, labels: DOCS.map((d) => `${d.id} ${d.label}`), values: shared, max: 1, digits: 0, labelW: 142, tone: 'muted',
      title: 'words shared with the query',
    });
    const real = DOCS.map((d) => d.vec);

    s.step('Keywords miss the meaning', `Five help-centre pages and one question. Keyword search counts shared words, and here every count is ${Math.max(...shared)}. The page about ${DOCS[best].label} answers the question, but it uses different words.`, () => {});

    s.step('Tokens become vectors', `An embedding model is usually a transformer encoder. It reads the ${tokens.length} query tokens and outputs one vector per token. The vectors here are hand-made, with 2 numbers each so they can be drawn; real models use hundreds or thousands.`, () => {
      tokM.show();
    });

    s.step('Pool into one vector', `Average the token vectors, column by column, to get a single vector for the whole query: q = ${pair(q)}. This is mean pooling. Any length of text gives a vector of the same size.`, () => {
      poolM.show().pulse();
      poolA.set({ opacity: 1, progress: 1 });
    });

    s.step('A direction in space', 'Plot q as an arrow from the origin. On its own it means nothing. Its meaning comes from where it points compared with other texts embedded by the same model.', () => {
      list.hide();
      plot.show();
    });

    s.step('Documents were embedded earlier', 'Every page went through the same model once, at indexing time, and its vector was stored. Pages about related things point in similar directions: d1 and d2, d3 and d4.', () => {
      plot.set(scene(real, q));
    });

    s.step('Measure the angle', `Cosine similarity is the dot product divided by the two lengths. For ${DOCS[best].id}: ${f3(u.dot(q, DOCS[best].vec))} ÷ (${f3(u.norm(q))} × 1) = ${f3(sims[best])}. A value near 1 means the same direction.`, () => {
      bars.set({ values: sims, digits: 2, tone: 'blue', title: 'cosine similarity to the query' });
      maths.set({ opacity: 1, text: `q = ${pair(q)}   ${DOCS[best].id} = ${pair(DOCS[best].vec)}\nq·${DOCS[best].id} = ${f2(q[0])}×${f2(DOCS[best].vec[0])} + ${f2(q[1])}×${f2(DOCS[best].vec[1])} = ${f3(u.dot(q, DOCS[best].vec))}\n‖q‖ = ${f3(u.norm(q))} ,  ‖${DOCS[best].id}‖ = 1\ncos = ${f3(u.dot(q, DOCS[best].vec))} ÷ ${f3(u.norm(q))} = ${f3(sims[best])}` });
      plot.set(scene(real, q, { hot: [best] }));
    });

    s.step(`Return the top ${k}`, `Sort by similarity and keep the best ${k}: ${top.map((i) => `${DOCS[i].id} (${f2(sims[i])})`).join(', ')}. The question and “${DOCS[best].text}” share no words; they matched because they point the same way.`, () => {
      bars.set({ hl: top, hlTone: 'amber' });
      plot.set(scene(real, q, { hot: top }));
    });

    s.step('An untrained space is useless', `Why do related texts sit close? Not by default. With an untrained encoder the same texts land in arbitrary directions, and the nearest page to the query would be ${DOCS[wildBest].id}, ${DOCS[wildBest].label}.`, () => {
      maths.hide();
      plot.set({ ...scene(wild, wildQ), title: 'the same texts, untrained encoder' });
      bars.set({ values: wildSims, hl: wildBest, hlTone: 'rose', title: 'cosine similarity · untrained' });
    });

    s.step('Contrastive training', 'Training shows the model pairs that belong together, such as a question and the passage that answers it. The loss pulls each pair together and pushes the other passages in the batch away, until direction encodes meaning.', () => {
      plot.set({ ...scene(real, q, { hot: [best] }), title: 'embedding space · after training' });
      bars.set({ values: sims, hl: top, hlTone: 'amber', title: 'cosine similarity to the query' });
    });

    s.step('Similar is not relevant', `“I do not want a refund” pools to the dashed direction: cosine ${f2(negSim)} with d1, the refund page. The word “not” barely moves the vector. Embeddings also blur exact codes and numbers, which is why keyword search is kept alongside.`, () => {
      plot.set(scene(real, q, { hot: [0], n: 1 }));
    });

    s.step('Embed once, compare every time', `Documents are embedded once and stored. Each query is embedded with the same model and compared by cosine similarity, and the top ${k} come back. Change the model and every stored vector must be recomputed.`, () => {
      plot.set(scene(real, q, { hot: top }));
      maths.set({ opacity: 1, text: 'index time:  vector = embed(document)\nquery time:  q = embed(query)\n             score = cos(q, vector)\n             return the k best' });
    });
  },
};
