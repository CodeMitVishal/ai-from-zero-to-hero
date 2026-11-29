// Retrieval-augmented generation, end to end: index once, retrieve per question.
const CHUNKS = [
  { x: 0.20, y: 0.74, label: 'refund policy' },
  { x: 0.30, y: 0.60, label: 'returns window' },
  { x: 0.16, y: 0.50, label: 'refund timing' },
  { x: 0.70, y: 0.78, label: 'shipping zones' },
  { x: 0.80, y: 0.62, label: 'delivery times' },
  { x: 0.62, y: 0.26, label: 'careers page' },
  { x: 0.84, y: 0.20, label: 'press release' },
  { x: 0.42, y: 0.16, label: 'privacy notice' },
];
const QUERY = { x: 0.27, y: 0.69 };

export default {
  id: 'rag-pipeline',
  title: 'Retrieval-augmented generation',
  tagline: 'Give the model an open book: fetch the passages that matter, then let it answer from them.',

  mechanism: [
    {
      h: 'Why retrieval at all',
      p: [
        'A language model only knows what was in its training data, frozen at a cut-off date, and it has never seen your company\'s documents. Ask it about them and it will either refuse or produce a fluent guess.',
        'Retrieval-augmented generation (RAG) fixes this without retraining. Before the model answers, a search step finds the relevant passages and pastes them into the prompt. The model\'s job changes from "recall" to "read and summarise".',
      ],
    },
    {
      h: 'Indexing: done ahead of time',
      p: [
        'Documents are split into chunks small enough to be specific. Each chunk goes through an embedding model, which maps text to a vector such that passages with similar meaning land near each other. Vectors and their source text are stored in a vector index.',
        'This is a batch job. It reruns when documents change, not when users ask questions.',
      ],
    },
    {
      h: 'Retrieval: done per question',
      p: [
        'The question is embedded with the same model, so it lands in the same space. The index returns the k nearest chunk vectors, usually by cosine similarity, using an approximate nearest-neighbour structure so the search stays fast across millions of vectors.',
        'Many systems then rerank that shortlist with a slower, more accurate model, and mix in keyword search so exact terms such as product codes are not missed.',
      ],
      formula: 'similarity(q, d) = (q · d) / (‖q‖ · ‖d‖)',
    },
    {
      h: 'Generation: grounded, with citations',
      p: [
        'The retrieved chunks are placed in the prompt along with the question and an instruction to answer only from the provided context. Because the model can see where each statement came from, it can cite sources, and you can check them.',
        'Quality is bounded by retrieval. If the right chunk is not in the prompt, the best model in the world cannot use it. Most RAG debugging is retrieval debugging.',
      ],
    },
  ],

  toolsNote: 'RAG is a pattern, not a product. Every stage has interchangeable implementations; these are common ones and the job each does.',
  tools: [
    { name: 'Embedding models', kind: 'model', note: 'OpenAI text-embedding-3, Cohere Embed, Voyage, or open models such as BGE and E5 via sentence-transformers. All do the same job: text in, fixed-length vector out.' },
    { name: 'pgvector', kind: 'vector store', note: 'A Postgres extension that adds a vector column type and HNSW / IVFFlat indexes, so vectors live beside your relational data.' },
    { name: 'FAISS', kind: 'library', note: 'An in-process library of nearest-neighbour index types (flat, IVF, HNSW, product quantisation). Many vector databases build on the same algorithms.' },
    { name: 'Qdrant · Weaviate · Pinecone · Milvus', kind: 'vector database', note: 'Dedicated services that add filtering, replication and hybrid search around an approximate nearest-neighbour index.' },
    { name: 'Elasticsearch / OpenSearch', kind: 'search engine', note: 'BM25 keyword search plus vector search in one engine, which makes hybrid retrieval straightforward.' },
    { name: 'LlamaIndex · LangChain · Haystack', kind: 'framework', note: 'Glue code: loaders, chunkers, retrievers and prompt assembly. Useful to start with; the pipeline underneath is the one in this animation.' },
    { name: 'Rerankers', kind: 'model', note: 'Cross-encoders such as Cohere Rerank or BGE-reranker read the question and a chunk together and output a relevance score.' },
  ],

  pipeline: {
    stages: ['Load documents', 'Chunk', 'Embed', 'Index', 'Retrieve top-k', 'Rerank', 'Assemble prompt', 'Generate', 'Cite & evaluate'],
    active: 4,
    note: 'The first four stages run offline whenever documents change. The rest run on every request, so their latency is what the user feels.',
  },

  pitfalls: [
    'Using a different embedding model for questions than for documents. The two must share a vector space or distances mean nothing.',
    'Chunks that are too large dilute the match; chunks that are too small lose the context needed to answer. Measure, do not guess.',
    'Retrieved text is untrusted input. A document can contain instructions aimed at the model (prompt injection); never give retrieved text the authority of the system prompt.',
    'Evaluating only the final answer. Measure retrieval separately: was the right chunk in the top k?',
    'Ignoring permissions. Filter by what this user is allowed to see before the chunks reach the prompt.',
  ],

  takeaways: [
    'RAG is two pipelines: an offline one that builds an index and an online one that retrieves and generates.',
    'The question and the documents must be embedded by the same model.',
    'The answer can only be as good as what retrieval put in the prompt.',
    'Grounding in retrieved text is what makes citations and freshness possible without retraining.',
  ],

  sources: [
    { title: 'Lewis et al., "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks" (2020)', url: 'https://arxiv.org/abs/2005.11401' },
    { title: 'Anthropic: Contextual Retrieval', url: 'https://www.anthropic.com/news/contextual-retrieval' },
    { title: 'pgvector documentation', url: 'https://github.com/pgvector/pgvector' },
    { title: 'Hugging Face LLM Course: Semantic search with FAISS', url: 'https://huggingface.co/learn/llm-course/chapter5/6' },
  ],

  build(s) {
    const k = s.slider('k', { label: 'Chunks to retrieve (top-k)', min: 1, max: 5, step: 1, value: 3 });
    const dist = (c) => Math.hypot(c.x - QUERY.x, c.y - QUERY.y);
    const order = CHUNKS.map((c, i) => i).sort((a, b) => dist(CHUNKS[a]) - dist(CHUNKS[b]));
    const top = order.slice(0, k);
    const noisy = top.filter((i) => i > 2).length; // chunks 0–2 are the relevant ones
    const hasTiming = top.includes(2); // was the "refund timing" chunk retrieved?

    // ---- layout: offline lane on top, online lane below, the index shared on the right
    s.frame({ x: 345, y: 118, w: 650, h: 168, label: 'Indexing · offline, when documents change', tone: 'blue' });
    s.frame({ x: 500, y: 438, w: 960, h: 196, label: 'Answering · online, every request', tone: 'teal' });
    const docs = s.box({ x: 110, y: 130, w: 156, h: 70, label: 'Documents', sub: 'PDFs, wiki, tickets', tone: 'ink' });
    const chunker = s.box({ x: 322, y: 130, w: 160, h: 70, label: 'Chunker', sub: 'split into passages', tone: 'blue', opacity: 0 });
    const emb1 = s.box({ x: 540, y: 130, w: 160, h: 70, label: 'Embedding model', sub: 'text → vector', tone: 'violet', opacity: 0 });
    const index = s.plot({
      x: 842, y: 172, w: 290, h: 300, title: 'vector index', ticks: false, xRange: [0, 1], yRange: [0, 1],
      points: CHUNKS.map((c) => ({ x: c.x, y: c.y, tone: 'blue', r: 6, opacity: 0 })),
      marks: [{ x: QUERY.x, y: QUERY.y, tone: 'amber', r: 8, label: 'question', opacity: 0 }],
      lines: top.map((i) => ({ x1: QUERY.x, y1: QUERY.y, x2: QUERY.x, y2: QUERY.y, tone: 'amber', width: 2, opacity: 0 })),
      opacity: 0,
    });
    const a1 = s.arrow({ from: docs, to: chunker, opacity: 0, progress: 0 });
    const a2 = s.arrow({ from: chunker, to: emb1, opacity: 0, progress: 0 });
    const a3 = s.arrow({ from: emb1, to: index, toSide: 'left', opacity: 0, progress: 0 });

    const ask = s.box({ x: 118, y: 448, w: 196, h: 76, label: 'Question', sub: 'How long do refunds take?', tone: 'amber', opacity: 0 });
    const emb2 = s.box({ x: 334, y: 448, w: 150, h: 70, label: 'Same embedder', sub: 'text → vector', size: 15, tone: 'violet', opacity: 0 });
    const prompt = s.box({ x: 548, y: 448, w: 170, h: 100, label: 'Prompt', sub: 'chunks + question', tone: 'teal', opacity: 0 });
    const llm = s.box({ x: 745, y: 448, w: 140, h: 76, label: 'LLM', sub: 'reads, then writes', tone: 'ink', opacity: 0 });
    const answer = s.box({ x: 906, y: 448, w: 130, h: 100, label: 'Answer', sub: hasTiming ? '5–7 days [1][3]' : 'timing not found', tone: 'green', opacity: 0 });
    const b1 = s.arrow({ from: ask, to: emb2, opacity: 0, progress: 0 });
    const b2 = s.arrow({ from: emb2, to: index, fromSide: 'top', toSide: 'left', bend: -40, tone: 'amber', label: 'query vector', opacity: 0, progress: 0 });
    const b3 = s.arrow({ from: index, to: prompt, fromSide: 'bottom', toSide: 'top', bend: -30, tone: 'amber', label: `top ${k}`, opacity: 0, progress: 0 });
    const b4 = s.arrow({ from: prompt, to: llm, opacity: 0, progress: 0 });
    const b5 = s.arrow({ from: llm, to: answer, opacity: 0, progress: 0 });
    const b6 = s.arrow({ from: ask, to: prompt, fromSide: 'bottom', toSide: 'bottom', bend: 44, dashed: true, opacity: 0, progress: 0 });
    const pkt = s.packet({ x: docs.x, y: docs.y, opacity: 0 });

    const pts = (fn) => CHUNKS.map((c, i) => ({ x: c.x, y: c.y, r: 6, tone: 'blue', opacity: 1, ...fn(i) }));

    s.step('The gap', 'A model knows only its training data. It has never read your documents, so questions about them get a guess. RAG closes that gap with search.', () => {
      docs.glow();
    });

    s.step('Split into chunks', 'Each document is cut into passages of a few hundred tokens. A chunk should be small enough to be about one thing and large enough to make sense alone.', () => {
      docs.glow(false);
      chunker.show();
      a1.set({ opacity: 1, progress: 1, flow: true });
    });

    s.step('Embed every chunk', 'An embedding model turns each chunk into a vector, a point in space. Chunks that mean similar things land close together.', () => {
      a1.set({ flow: false });
      emb1.show();
      a2.set({ opacity: 1, progress: 1, flow: true });
    });

    s.step('Store in a vector index', 'The vectors, with their original text, go into an index built for nearest-neighbour search. Notice the clusters: refunds, shipping, and unrelated pages.', () => {
      a2.set({ flow: false });
      index.set({ opacity: 1, points: pts(() => ({})) });
      a3.set({ opacity: 1, progress: 1 });
    });

    s.step('A question arrives', 'Indexing is finished and waiting. Now a user asks something. Everything from here happens per request, in real time.', () => {
      s.spotlight(index, ask);
      ask.show().pulse();
    });

    s.step('Embed the question', 'The question goes through the same embedding model, so it lands in the same space as the chunks.', () => {
      s.spotlight();
      emb2.show();
      b1.set({ opacity: 1, progress: 1 });
      b2.set({ opacity: 1, progress: 1 });
      index.set({ marks: [{ x: QUERY.x, y: QUERY.y, tone: 'amber', r: 8, label: 'question', opacity: 1 }] });
    });

    s.step(`Find the ${k} nearest`, `The index returns the ${k} chunk${k > 1 ? 's' : ''} closest to the question vector. Nothing is matched by keyword${hasTiming ? '; "how long" found "refund timing" by meaning.' : `. With k = ${k} the "refund timing" chunk is just outside the cut, so the model will not see it.`}`, () => {
      index.set({
        points: pts((i) => (top.includes(i) ? { tone: 'amber', r: 8 } : { opacity: 0.35 })),
        lines: top.map((i) => ({ x1: QUERY.x, y1: QUERY.y, x2: CHUNKS[i].x, y2: CHUNKS[i].y, tone: 'amber', width: 2, opacity: 1 })),
      });
    });

    s.step('Assemble the prompt', `The retrieved text is pasted into the prompt beside the question, with an instruction to answer only from it.${noisy ? ` With k = ${k}, ${noisy} of those chunks ${noisy > 1 ? 'are' : 'is'} off-topic: more context is not always better.` : ''}`, () => {
      prompt.show().pulse();
      b3.set({ opacity: 1, progress: 1 });
      b6.set({ opacity: 1, progress: 1 });
    });

    s.step('Generate', 'The model reads the passages and writes an answer. It is doing reading comprehension, not recall.', () => {
      llm.show();
      b4.set({ opacity: 1, progress: 1, flow: true });
    });

    s.step('Answer with citations', 'Because every claim came from a known chunk, the answer can cite its sources, and a person or an automated check can verify them.', () => {
      b4.set({ flow: false });
      answer.show().pulse();
      b5.set({ opacity: 1, progress: 1 });
    });

    s.step('Two pipelines, one index', 'Offline: load, chunk, embed, index. Online: embed, retrieve, assemble, generate. If the right chunk is never retrieved, no model can save the answer.', () => {
      index.glow();
      pkt.hide();
    });
  },
};
