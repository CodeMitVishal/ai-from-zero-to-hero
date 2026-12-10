// Quiz for lessons/vector-indexes-ann.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'An index returns 2 of the 3 true nearest neighbours for a query. What is its recall@3, to two decimals?',
    step: 2,
    num: 0.67, tol: 0.005,
    why: 'recall@k = |returned ∩ true top-k| / k = 2 / 3 = 0.67. In the lesson both IVF and HNSW reach 0.67 with 10 comparisons, while exact search gets 1 with 24.',
  },
  {
    q: 'Why does the IVF search in this step miss one of the true neighbours?',
    show: 5, step: 5,
    a: 'It sits just across a cell boundary, in a cell not probed',
    wrong: ['Its vector was compressed too much to compare', 'k-means put it under every centroid at once', 'The search stopped after the first match'],
    why: 'IVF scans only the nprobe nearest cells. A neighbour just across a boundary is missed unless its cell is probed too. Raising nprobe trades speed for recall.',
  },
  {
    q: 'The greedy walk has stopped on the top layer: no neighbour is closer to the query. What does HNSW do next?',
    show: 7, step: 8,
    a: 'Starts from that vector one layer down and hops again',
    wrong: ['Returns that vector as the final answer', 'Restarts from a random vector on layer 0', 'Scans every vector on the bottom layer'],
    why: 'The vector it stopped on becomes the starting point one layer down, where there are more vectors and shorter links. On layer 0 it runs a best-first search keeping the ef best candidates.',
  },
  {
    q: 'A team ships an HNSW index after checking only that queries are fast. What should they also measure?',
    step: 12,
    a: 'Recall@k against an exact scan on real queries',
    wrong: ['How long the k-means step took to build', 'How many layers the graph ended up with', 'The share of vectors stored as PQ codes'],
    why: 'An ANN index can silently miss true neighbours. nprobe and ef trade latency for recall, so set them from recall measured against exact search on a sample of real queries.',
  },
  {
    q: 'You use pgvector with an hnsw index. Which setting trades speed for recall at query time?',
    step: 9,
    a: 'hnsw.ef_search',
    wrong: ['ivfflat.probes', 'ef_construction', 'nlist'],
    why: 'pgvector\'s query-time knobs are hnsw.ef_search for hnsw and ivfflat.probes for ivfflat. ef_construction is set when building in hnswlib, and nlist is the number of IVF cells.',
  },
];
