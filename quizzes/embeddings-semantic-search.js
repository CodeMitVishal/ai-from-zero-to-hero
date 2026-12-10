// Quiz for lessons/embeddings-semantic-search.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'In this untrained space the page nearest the query is careers. What makes related texts point the same way in a real embedding model?',
    show: 8, step: 9,
    a: 'Contrastive training on pairs that belong together',
    wrong: ['Mean pooling of the token vectors', 'Normalising every vector to length 1', 'Counting the words two texts share'],
    why: 'Training pulls a question and its answering passage together and pushes the other passages in the batch away. After many pairs, direction encodes meaning. Pooling alone does not.',
  },
  {
    q: 'The query vector q and page d1 have dot product 0.596. q has length 0.602 and d1 has length 1. What is their cosine similarity, to two decimals?',
    step: 6,
    num: 0.99, tol: 0.005,
    why: 'Cosine similarity is the dot product divided by the two lengths: 0.596 ÷ (0.602 × 1) = 0.990. A value near 1 means the two vectors point the same way.',
  },
  {
    q: 'The dashed arrow is a new query. What does this step show about embedding search?',
    show: 10, step: 10,
    a: 'Negation barely moves the vector, so similar is not relevant',
    wrong: ['Short queries always score lower than long ones', 'The query was embedded with a different model', 'Mean pooling drops every word after the first'],
    why: '"I do not want a refund" scores 0.99 with the refund page, because "not" barely moves the vector. Embeddings also blur exact codes and numbers, so keyword search is kept alongside.',
  },
  {
    q: 'A team switches to a new embedding model for queries but keeps the stored document vectors. What goes wrong?',
    step: 11,
    a: 'Old and new vectors do not share a space, so scores mean nothing',
    wrong: ['Only the top result changes, the rest stay right', 'Queries get slower but results stay the same', 'The new model reads the old vectors as text'],
    why: 'Both halves must use the same model, or the two sets of vectors cannot be compared. Change the model and every stored vector must be recomputed.',
  },
  {
    q: 'Which embedding model expects a "query: " or "passage: " prefix at the start of its input, because it was trained with them?',
    step: 5,
    a: 'E5',
    wrong: ['OpenAI text-embedding-3', 'Voyage AI', 'sentence-transformers'],
    why: 'E5 was trained with those prefixes, and forgetting them means the vectors no longer share a space. text-embedding-3 offers a dimensions parameter instead; sentence-transformers is a library.',
  },
];
