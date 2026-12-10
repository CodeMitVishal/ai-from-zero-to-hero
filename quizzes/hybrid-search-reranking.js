// Quiz for lessons/hybrid-search-reranking.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Why does vector search put D2 above D1, the page that actually answers the question?',
    show: 4, step: 4,
    a: 'The embedding barely tells E-4012 apart from E-4021',
    wrong: ['D2 contains the rare term "e-4012" more often', 'BM25 removed D1 before vector search ran', 'D1 has no words in common with the question'],
    why: 'An embedding captures the topic, an invoice export or import error, but blurs exact identifiers. It puts D2, the wrong error code, first. BM25 is exact about the code and puts D1 first.',
  },
  {
    q: 'D1 is ranked first by BM25 and second by vector search. With k = 60, what is its reciprocal rank fusion score?',
    step: 6,
    num: 0.0325, tol: 0.0001,
    why: 'Each list gives 1 / (k + rank): 1 / (60 + 1) + 1 / (60 + 2) = 1/61 + 1/62 = 0.0325. D2 ties with it, being first in one list and second in the other.',
  },
  {
    q: 'A developer adds each document\'s BM25 score to its cosine similarity to merge the two lists. What is wrong with that?',
    step: 6,
    a: 'The two scores are on unrelated scales',
    wrong: ['BM25 scores are always negative', 'Cosine similarity already includes BM25', 'Adding scores is too slow for every request'],
    why: 'BM25 scores and cosine similarities live on different scales, so they cannot simply be added. Fuse the ranks, as RRF does, or normalise the scores deliberately.',
  },
  {
    q: 'Fusion has kept the top 3 results as a shortlist. What happens to it next?',
    show: 7, step: 8,
    a: 'A cross-encoder reads the question with each candidate and scores it',
    wrong: ['BM25 runs again on the 3 documents only', 'The 3 embeddings are averaged into one', 'All 3 go to the prompt in fused order'],
    why: 'A cross-encoder reads the query and one candidate together and outputs a relevance score. It needs one model call per candidate, so it only sees the shortlist. It scores D1 at 0.97.',
  },
  {
    q: 'Which tool lets you write ranking as phases: a cheap expression over many documents, then a costlier model over the top hits?',
    step: 10,
    a: 'Vespa',
    wrong: ['rank_bm25', 'Cohere Rerank', 'BGE-reranker'],
    why: 'Vespa expresses ranking as a first phase and a later, costlier phase. rank_bm25 is an in-memory BM25 library, and Cohere Rerank and BGE-reranker are reranking models.',
  },
];
