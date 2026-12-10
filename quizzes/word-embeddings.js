// Quiz for lessons/word-embeddings.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Nobody told word2vec that "cat" and "dog" are related. Why have they ended up next to each other in this picture?',
    show: 8, step: 8,
    a: 'They appear with the same neighbours, so they get the same pushes',
    wrong: ['Their ids sit next to each other in the vocabulary', 'Their one-hot vectors start out close together', 'The training pairs are labelled with related words'],
    why: 'Words used in the same contexts receive the same pushes and pulls during training, so they drift to the same region. Ids carry no meaning and every pair of one-hot vectors is equally far apart.',
  },
  {
    q: 'Why does word2vec also train on random "negative" pairs such as (cat, drives)?',
    step: 6,
    a: 'To stop every vector collapsing to the same point',
    wrong: ['To mark which words are synonyms of each other', 'To make the embedding table smaller', 'To give each word a vector that depends on its sentence'],
    why: 'Raising the score of real pairs alone would pull everything together. Negative samples are pairs that should not occur, so their score is lowered and the vectors move apart.',
  },
  {
    q: 'After the 40 epochs of training shown here, what is the cosine similarity of "cat" and "dog"?',
    show: 7, step: 7,
    num: 0.97, tol: 0.005,
    why: 'Before training it was 0.01, essentially random. After 40 epochs it is 0.97 and "dog" is the nearest word to "cat", while cat and car have moved to −0.92.',
  },
  {
    q: 'A word2vec table gives "bank" by a river and "bank" with money two different vectors.',
    step: 10,
    a: false,
    why: 'A static embedding has one vector per word, whatever the sentence. That vector is an average over all its contexts. Transformers make vectors contextual with attention.',
  },
  {
    q: 'Which tool can produce a vector for a word it never saw in training?',
    step: 10,
    a: 'fastText',
    wrong: ['GloVe', 'gensim Word2Vec', 'TensorFlow Embedding Projector'],
    why: 'fastText represents a word as the sum of vectors for its character n-grams, so an unseen word can still be built from pieces. The Embedding Projector only visualises a table.',
  },
];
