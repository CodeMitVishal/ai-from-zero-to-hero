// Hybrid search and reranking on six help-centre documents.
// BM25 and reciprocal rank fusion are computed for real from the token lists below.
// The vector similarities and cross-encoder scores stand in for model outputs:
// they are hand-picked, illustrative values.
const DOCS = [
  { title: 'E-4012: invoice export fails', terms: ['error', 'e-4012', 'invoice', 'export', 'fail', 'date', 'range', 'exceed', '12', 'month'] },
  { title: 'E-4021: invoice import fails', terms: ['error', 'e-4021', 'invoice', 'import', 'fail', 'file', 'duplicate', 'row'] },
  { title: 'Download invoices as PDF', terms: ['download', 'invoice', 'bill', 'statement', 'pdf'] },
  { title: 'Export reports to CSV', terms: ['export', 'report', 'csv', 'analytics', 'dashboard'] },
  { title: 'Update billing address', terms: ['update', 'bill', 'address', 'payment', 'card'] },
  { title: 'Fix failed logins', terms: ['troubleshoot', 'fail', 'login', 'password', 'reset'] },
];
const QUERIES = {
  'error code': {
    text: 'invoice export error E-4012',
    terms: ['invoice', 'export', 'error', 'e-4012'],
    dense: [0.82, 0.84, 0.61, 0.66, 0.38, 0.30],
    cross: [0.97, 0.22, 0.12, 0.15, 0.02, 0.01],
    relevant: 0,
    denseNote: 'An embedding captures the topic, an invoice export or import error, but barely distinguishes E-4012 from E-4021. It ranks D2, the wrong error code, first.',
    clash: 'BM25 is exact about the identifier and puts D1 first. The embedding blurs the two error codes and puts D2 first. Each retriever is blind where the other can see.',
  },
  paraphrase: {
    text: 'can I get my receipts as a file?',
    terms: ['get', 'receipt', 'file'],
    dense: [0.55, 0.52, 0.80, 0.49, 0.58, 0.21],
    cross: [0.18, 0.06, 0.93, 0.10, 0.15, 0.01],
    relevant: 2,
    denseNote: 'An embedding matches meaning, not spelling: "receipts as a file" lands close to "download invoices as PDF", so D3 comes first although it shares no word with the question.',
    clash: 'BM25 only found the word "file", in a page about importing files. The embedding found the paraphrase. Each retriever is blind where the other can see.',
  },
};
const K1 = 1.2, B = 0.75, RRF_K = 60;
const N = DOCS.length;
const AVGDL = DOCS.reduce((t, d) => t + d.terms.length, 0) / N;
const df = (t) => DOCS.filter((d) => d.terms.includes(t)).length;
const idf = (t) => Math.log(1 + (N - df(t) + 0.5) / (df(t) + 0.5));
const bm25 = (query, d) => query.reduce((score, t) => {
  const tf = d.terms.filter((x) => x === t).length;
  return score + (tf ? idf(t) * (tf * (K1 + 1)) / (tf + K1 * (1 - B + B * d.terms.length / AVGDL)) : 0);
}, 0);
// rank[i] = 1-based rank of document i, or 0 if the retriever did not return it
const rankOf = (scores, returned = () => true) => {
  const order = scores.map((_, i) => i).filter((i) => returned(scores[i])).sort((a, b) => scores[b] - scores[a] || a - b);
  return scores.map((_, i) => order.indexOf(i) + 1);
};

export default {
  id: 'hybrid-search-reranking',
  title: 'Hybrid search and reranking',
  tagline: 'Keyword and vector search fail on different questions. Fuse their rankings, then let a slower model re-score the shortlist.',

  mechanism: [
    {
      h: 'Two retrievers, two blind spots',
      p: [
        'Vector search embeds the query and every document separately and compares the vectors. It finds paraphrases, but an embedding is a blurry summary: exact identifiers, product codes, numbers and negation are easily lost.',
        'Keyword search matches the literal terms. It is precise about identifiers and useless when the question uses different words from the document. Hybrid search runs both retrievers on every query and combines their results.',
      ],
    },
    {
      h: 'BM25: keyword scoring',
      p: [
        'BM25 scores a document by adding up a contribution for each query term it contains. Three ideas shape that contribution. Rare terms count more: inverse document frequency (idf) is high for a term found in few documents. Repetition saturates: the tenth occurrence adds much less than the first, controlled by k1. Long documents are discounted: a match in a short document means more, controlled by b.',
        'It needs no model and no training, only an inverted index from each term to the documents that contain it. The idf in this lesson is the Lucene form, ln(1 + (N − df + 0.5) / (df + 0.5)), which Elasticsearch and OpenSearch use and which is never negative; N is the number of documents and df the number that contain the term.',
      ],
      formula: 'BM25(q, d) = Σ_t idf(t) · tf · (k1 + 1) / ( tf + k1 · (1 − b + b · |d| / avgdl) )',
    },
    {
      h: 'Reciprocal rank fusion',
      p: [
        'BM25 scores and cosine similarities live on different scales, so they cannot simply be added. Reciprocal rank fusion (RRF) ignores the scores and uses only positions: each list gives a document 1 / (k + rank), and the contributions are summed. A document near the top of both lists wins; one that appears in a single list still gets credit.',
        'The constant k, commonly 60, flattens the difference between neighbouring ranks so that no single list dominates.',
      ],
      formula: 'RRF(d) = Σ over lists  1 / (k + rank_list(d))     k = 60',
    },
    {
      h: 'Reranking with a cross-encoder',
      p: [
        'Both retrievers score the query and the document independently, which is what makes them fast. A cross-encoder reads the query and one candidate together in a single input, so every query word can attend to every document word, and outputs one relevance score. It is far more accurate and needs one model call per candidate, so it is only run on a shortlist: retrieve many, rerank few.',
        'Anthropic published one measurement of the combined effect, on their own datasets: the rate at which the right chunk was missing from the top 20 fell from 5.7% to 3.7% with contextual embeddings, to 2.9% when contextual BM25 was added, and to 1.9% with reranking. Treat these as an example, not a constant.',
      ],
    },
  ],

  toolsNote: 'Every piece here is interchangeable. What matters is knowing which of the three jobs a tool does: lexical scoring, rank fusion or pairwise re-scoring.',
  tools: [
    { name: 'Elasticsearch / OpenSearch', kind: 'search engine', note: 'An inverted index scored with BM25 by default, plus vector kNN search, and built-in ways to fuse the two result lists.' },
    { name: 'Qdrant · Weaviate', kind: 'vector database', note: 'Hybrid queries that run a sparse or keyword search next to the dense search and fuse the results on the server.' },
    { name: 'Vespa', kind: 'search engine', note: 'Lets you write the ranking as phases: a cheap first-phase expression over many documents, then a costlier model over the top hits.' },
    { name: 'Cohere Rerank', kind: 'hosted model', note: 'A reranking API: send the query and a list of candidate texts, get back a relevance score for each pair.' },
    { name: 'BGE-reranker', kind: 'open model', note: 'Open-weight cross-encoders that you run yourself, commonly through the sentence-transformers CrossEncoder class.' },
    { name: 'rank_bm25', kind: 'Python library', note: 'A small in-memory implementation of BM25 and its variants, handy for prototypes and for checking what a search engine is doing.' },
  ],

  pipeline: {
    stages: ['Embed query', 'BM25 search', 'Vector search', 'Fuse (RRF)', 'Rerank shortlist', 'Top few to prompt', 'Generate'],
    active: 3,
    note: 'The two searches run in parallel on every request. Fusion is arithmetic and costs nothing; the reranker is the slow step, so the size of the shortlist is a latency decision.',
  },

  pitfalls: [
    'Adding BM25 scores to cosine similarities. The scales are unrelated; fuse ranks, or normalise the scores deliberately.',
    'Reranking too short a list. A reranker can only reorder what it is given: if the right document was cut before it, no model can bring it back.',
    'Assuming published gains transfer. Improvement from hybrid search and reranking depends on the corpus and the questions; measure retrieval on your own data.',
    'Forgetting the analyser. BM25 only matches after tokenising, lower-casing and stemming, and those choices decide whether "invoices" finds "invoice" or E-4012 stays one token.',
  ],

  takeaways: [
    'Keyword search is exact about terms; vector search is tolerant about wording. Their failures rarely coincide.',
    'Reciprocal rank fusion merges ranked lists using positions only: score(d) = Σ 1 / (k + rank).',
    'A cross-encoder reads query and document together: more accurate, one model call per candidate.',
    'Retrieve many cheaply, rerank a shortlist, pass only the best few to the prompt.',
  ],

  sources: [
    { title: 'Anthropic: Introducing Contextual Retrieval (2024)', url: 'https://www.anthropic.com/news/contextual-retrieval' },
    { title: 'Cormack, Clarke & Büttcher, "Reciprocal Rank Fusion outperforms Condorcet and individual rank learning methods" (SIGIR 2009)', url: 'https://dl.acm.org/doi/10.1145/1571941.1572114' },
    { title: 'Robertson & Zaragoza, "The Probabilistic Relevance Framework: BM25 and Beyond" (2009)', url: 'https://www.staff.city.ac.uk/~sbrp622/papers/foundations_bm25_review.pdf' },
    { title: 'Nogueira & Cho, "Passage Re-ranking with BERT" (2019)', url: 'https://arxiv.org/abs/1901.04085' },
    { title: 'roadmap.sh: AI Engineer roadmap (Retrieval process)', url: 'https://roadmap.sh/ai-engineer' },
  ],

  build(s) {
    const which = s.select('query', { label: 'Question', options: Object.keys(QUERIES), value: 'error code' });
    const keep = s.slider('shortlist', { label: 'Shortlist sent to the reranker', min: 1, max: 5, step: 1, value: 3 });
    const Q = QUERIES[which];

    // ---- the real arithmetic
    const lex = DOCS.map((d) => bm25(Q.terms, d));
    const lexRank = rankOf(lex, (v) => v > 0);
    const denseRank = rankOf(Q.dense);
    const fused = DOCS.map((_, i) => (lexRank[i] ? 1 / (RRF_K + lexRank[i]) : 0) + 1 / (RRF_K + denseRank[i]));
    const fusedRank = rankOf(fused);
    const shortlist = DOCS.map((_, i) => i).filter((i) => fusedRank[i] <= keep);
    const cross = DOCS.map((_, i) => (shortlist.includes(i) ? Q.cross[i] : 0));
    const crossRank = rankOf(cross, (v) => v > 0);
    const at = (rank, n) => rank.indexOf(n);            // document index at rank n
    const lexTop = at(lexRank, 1), denseTop = at(denseRank, 1), fusedTop = at(fusedRank, 1), finalTop = at(crossRank, 1);
    const correct = finalTop === Q.relevant;
    const matched = lexRank.filter((r) => r > 0).length;
    const tie = Math.abs(fused[fusedTop] - fused[at(fusedRank, 2)]) < 1e-12;
    const label = (rank) => DOCS.map((_, i) => `D${i + 1} ${rank[i] ? `#${rank[i]}` : '–'}`);
    const D = (i) => `D${i + 1}`;
    const idfLine = Q.terms.map((t) => `${t} ${df(t) ? idf(t).toFixed(2) : 'not in any document'}`).join('  ·  ');

    // ---- layout: question and documents on the left, four score panels on the right
    const query = s.box({ x: 170, y: 46, w: 300, h: 60, label: Q.text, sub: `terms: ${Q.terms.join(' · ')}`, size: 15, tone: 'amber' });
    const docs = DOCS.map((d, i) => s.box({ x: 170, y: 124 + i * 50, w: 300, h: 42, label: `D${i + 1} · ${d.title}`, size: 14, tone: 'ink', radius: 10 }));
    const result = s.box({ x: 170, y: 462, w: 300, h: 72, label: '', sub: '', size: 16, tone: 'green', opacity: 0 });

    const panel = (x, y, title, tone, max, digits) => s.bars({ x, y, w: 300, h: 215, horizontal: true, labelW: 66, labels: label(DOCS.map(() => 0)), values: DOCS.map(() => 0), max, digits, tone, title, opacity: 0 });
    const pLex = panel(492, 135, 'BM25 · keyword score', 'blue', Math.max(...lex) * 1.05, 2);
    const pDense = panel(826, 135, 'vectors · cosine similarity', 'violet', 1, 2);
    const pFused = panel(492, 385, 'RRF · fused rank score', 'teal', 2 / (RRF_K + 1), 4);
    const pCross = panel(826, 385, 'cross-encoder · relevance', 'green', 1, 2);
    const aLex = s.arrow({ from: { x: 492, y: 246 }, to: { x: 492, y: 272 }, tone: 'teal', width: 2.5, gap: 0, opacity: 0, progress: 0 });
    const aDense = s.arrow({ from: { x: 770, y: 246 }, to: { x: 600, y: 272 }, tone: 'teal', width: 2.5, gap: 0, opacity: 0, progress: 0 });
    const aCross = s.arrow({ from: { x: 645, y: 385 }, to: { x: 673, y: 385 }, tone: 'green', width: 2.5, gap: 0, opacity: 0, progress: 0 });
    const intro = s.text({ x: 660, y: 270, text: 'Two retrievers will rank the same six pages.\nNeither is right every time.', size: 22, tone: 'muted' });
    const formula = s.text({ x: 660, y: 528, text: '', mono: true, size: 14, tone: 'ink', opacity: 0 });

    // ---- steps
    s.step('Six documents, one question', `A help centre with six pages, and the question "${Q.text}". The page that answers it is ${D(Q.relevant)}. Two different retrievers will each rank the six pages.`, () => {
      query.glow();
    });

    s.step('Keyword search: BM25', `BM25 adds up a score for every query term a document contains. ${matched === 1 ? `Only one document, ${D(lexTop)}, contains any of the terms` : `${matched} documents contain at least one term, and ${D(lexTop)} scores highest with ${lex[lexTop].toFixed(2)}`}. Documents with no matching term are not returned at all.`, () => {
      query.glow(false);
      intro.hide();
      pLex.set({ opacity: 1, values: lex, labels: label(lexRank), hl: lexTop });
      formula.set({ opacity: 1, text: 'BM25 = Σ idf(t) · tf·(k1+1) / (tf + k1·(1 − b + b·|d|/avgdl))' });
    });

    s.step('Rare terms weigh more', which === 'error code'
      ? `The weight of a term is its inverse document frequency. "e-4012" is in 1 of 6 documents and weighs ${idf('e-4012').toFixed(2)}; "invoice" is in 3 and weighs ${idf('invoice').toFixed(2)}. The exact code is the heaviest term in the query, and only D1 contains it.`
      : `The weight of a term is its inverse document frequency. "file" is in 1 of 6 documents and weighs ${idf('file').toFixed(2)}. "receipt" is in none, so it adds nothing: BM25 cannot know that a receipt is an invoice.`, () => {
      formula.set({ text: `idf:  ${idfLine}` });
      docs[lexTop].tone('blue');
      pLex.pulse();
    });

    s.step('Vector search', Q.denseNote, () => {
      docs[lexTop].tone('ink');
      pDense.set({ opacity: 1, values: Q.dense, labels: label(denseRank), hl: denseTop });
      formula.set({ text: 'cosine(q, d) = q · d / (‖q‖ ‖d‖)      illustrative values' });
    });

    s.step('Two rankings disagree', Q.clash, () => {
      s.spotlight(pLex, pDense, docs[lexTop], docs[denseTop], query);
      docs[lexTop].tone('blue');
      docs[denseTop].tone('violet');
      formula.hide();
    });

    s.step('Reciprocal rank fusion', `Scores on different scales cannot be added, so fusion uses ranks. Each list gives a document 1/(60 + rank). ${D(fusedTop)}: ${lexRank[fusedTop] ? `1/${RRF_K + lexRank[fusedTop]} + ` : ''}1/${RRF_K + denseRank[fusedTop]} = ${fused[fusedTop].toFixed(4)}.${tie ? ` ${D(at(fusedRank, 2))} ties with it: each was first in one list and second in the other.` : ''}`, () => {
      s.spotlight();
      docs.forEach((d) => d.tone('ink'));
      pFused.set({ opacity: 1, values: fused, labels: label(fusedRank), hl: tie ? [fusedTop, at(fusedRank, 2)] : fusedTop });
      aLex.set({ opacity: 1, progress: 1 });
      aDense.set({ opacity: 1, progress: 1 });
      formula.set({ opacity: 1, text: 'RRF(d) = Σ over lists  1 / (60 + rank(d))' });
    });

    s.step('Keep a shortlist', `Fusion is cheap but crude: it knows positions, not content. Keep the top ${keep} fused result${keep > 1 ? 's' : ''}, ${shortlist.map(D).join(', ')}, as candidates. ${shortlist.includes(Q.relevant) ? `The right page, ${D(Q.relevant)}, is among them.` : `The right page, ${D(Q.relevant)}, did not make the cut.`}`, () => {
      pFused.set({ hl: shortlist });
      docs.forEach((d, i) => (shortlist.includes(i) ? d.tone('teal') : d.dim()));
    });

    s.step('Rerank with a cross-encoder', `A cross-encoder reads the question and one candidate together and outputs a relevance score. That is ${keep} model call${keep > 1 ? 's' : ''} here, one per candidate, which is why it only sees the shortlist. It scores ${D(finalTop)} at ${cross[finalTop].toFixed(2)}.`, () => {
      pCross.set({ opacity: 1, values: cross, labels: label(crossRank), hl: finalTop });
      aCross.set({ opacity: 1, progress: 1 });
      formula.set({ text: 'score = model( [question] + [document] )      illustrative values' });
    });

    s.step(correct ? 'The right page wins' : 'Cut too early', correct
      ? `${D(finalTop)} goes to the prompt. Neither retriever was reliable alone on both kinds of question; fused, they put the right page on the shortlist, and the reranker put it first.`
      : `${D(finalTop)} goes to the prompt, and it is the wrong page. The right one, ${D(Q.relevant)}, was dropped before reranking. A reranker can only reorder what it is given: widen the shortlist.`, () => {
      docs.forEach((d, i) => { d.dim(false); d.tone(i === finalTop ? (correct ? 'green' : 'rose') : 'ink'); });
      docs[finalTop].glow();
      result.set({ opacity: 1, label: `To the prompt: ${D(finalTop)}`, sub: correct ? 'the page that answers the question' : `wrong page: ${D(Q.relevant)} never reached the reranker`, tone: correct ? 'green' : 'rose' });
      result.pulse();
      formula.hide();
    });

    s.step('Retrieve many, rerank few', 'Two cheap retrievers cast a wide net, rank fusion merges it, and one accurate but slow model orders the shortlist. Each stage looks at fewer documents with more care.', () => {
      docs[finalTop].glow(false);
      formula.set({ opacity: 1, text: 'BM25 ∥ vectors  →  RRF  →  shortlist  →  cross-encoder  →  prompt' });
      [pLex, pDense, pFused, pCross].forEach((p) => p.pulse());
    });
  },
};
