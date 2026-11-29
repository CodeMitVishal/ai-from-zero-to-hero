// Learned embeddings: a real skip-gram model with negative sampling, trained in code on eight tiny sentences.
const WORDS = ['cat', 'dog', 'car', 'bus', 'sleeps', 'eats', 'drives', 'stops'];
const SENTENCES = [['cat', 'sleeps'], ['dog', 'sleeps'], ['cat', 'eats'], ['dog', 'eats'], ['car', 'drives'], ['bus', 'drives'], ['car', 'stops'], ['bus', 'stops']];
const id = (w) => WORDS.indexOf(w);
// window of 1 over two-word sentences: each word is the centre once, with the other as its context
const PAIRS = SENTENCES.flatMap(([a, b]) => [[id(a), id(b)], [id(b), id(a)]]);
const LR = 0.2, NEG = 2, EPOCHS = 40, SEED = 341, INIT = 1.5;
const sig = (z) => 1 / (1 + Math.exp(-z));

let cache = null;
function train(u) {
  if (cache) return cache;
  const rand = u.rng(SEED);
  const init = () => WORDS.map(() => [(rand() * 2 - 1) * INIT, (rand() * 2 - 1) * INIT]);
  const v = init(); // centre-word vectors: the embedding table we keep
  const c = init(); // context-word vectors: used only during training
  const snaps = [v.map((r) => r.slice())];
  const firsts = {};
  const update = (ci, oi, y) => {
    const score = u.dot(c[oi], v[ci]);
    const p = sig(score);
    const g = p - y; // gradient of the logistic loss with respect to the score
    const before = v[ci].slice(), ctx = c[oi].slice();
    v[ci] = before.map((x, k) => x - LR * g * ctx[k]);
    c[oi] = ctx.map((x, k) => x - LR * g * before[k]);
    const key = y ? 'pos' : 'neg';
    if (!firsts[key]) firsts[key] = { centre: ci, other: oi, score, p, before, ctx, after: v[ci].slice() };
  };
  for (let e = 0; e < EPOCHS; e++) {
    for (const [ci, oi] of PAIRS) {
      update(ci, oi, 1);
      for (let n = 0; n < NEG; n++) {
        let neg;
        do { neg = Math.floor(rand() * WORDS.length); } while (neg === oi || neg === ci);
        update(ci, neg, 0);
      }
    }
    snaps.push(v.map((r) => r.slice()));
  }
  cache = { snaps, firsts };
  return cache;
}

// Hand-placed vectors for the analogy illustration (not trained).
const HAND = { man: [1.0, 1.0], woman: [1.2, 3.0], king: [4.0, 1.4], queen: [4.3, 3.3], prince: [4.9, 0.7], apple: [1.2, 5.0] };

export default {
  id: 'word-embeddings',
  title: 'Learned embeddings',
  tagline: 'A lookup table of vectors, trained so that words used in similar ways end up close together.',

  mechanism: [
    {
      h: 'From ids to vectors',
      p: [
        'A model cannot do arithmetic on the word "cat". It first replaces each word (or token, or category) with an integer id. Ids carry no meaning: 7 is not more similar to 8 than to 800. Writing each id as a one-hot vector does not help, because every pair of one-hot vectors is equally far apart.',
        'An embedding is a table E with one row per vocabulary item and d columns. Looking up id i returns row i, a dense vector of d real numbers. Mathematically this is the one-hot vector multiplied by the matrix E; in practice it is an array index. The table\'s values are parameters, learned by gradient descent like any other weights.',
      ],
      formula: 'embedding(i) = E[i]  =  one_hot(i) · E        E has shape (vocabulary size × d)',
    },
    {
      h: 'word2vec: learn from neighbours',
      p: [
        'word2vec (2013) trains the table with a simple self-supervised task. Slide a window over text. For each centre word and each word near it, form a (centre, context) pair. Skip-gram with negative sampling scores a pair with the dot product of the centre word\'s vector v and the context word\'s vector u, and turns the score into a probability with a sigmoid.',
        'Training raises that probability for real pairs. To stop every vector collapsing to the same point, it also draws a few random words as "negative samples" and lowers the probability for those. Each update nudges the centre vector towards the vectors of words it appears with and away from words it does not.',
      ],
      formula: 'maximise   log σ(u_context · v_centre)  +  Σ_negatives  log σ(−u_neg · v_centre)',
    },
    {
      h: 'Why similar words end up together',
      p: [
        'Two words that occur in the same contexts receive the same pushes and pulls, so their vectors drift to the same region. Nobody tells the model that "cat" and "dog" are related; it follows from how they are used. Distance in the space, usually measured by cosine similarity, becomes a measure of similarity in usage.',
        'Some relations show up as roughly constant offsets, the well-known king − man + woman ≈ queen. This is approximate, and the standard evaluation excludes the three query words from the candidate answers.',
      ],
      formula: 'cosine(a, b) = a · b / (‖a‖ · ‖b‖)',
    },
    {
      h: 'Static versus contextual',
      p: [
        'A word2vec or GloVe table gives one vector per word regardless of the sentence: "bank" by a river and "bank" with money share a vector. These are called static embeddings.',
        'A transformer still begins with exactly this kind of lookup table, over tokens. Its attention layers then mix in the surrounding tokens, so the vector for each position becomes contextual. The same lookup mechanism is also how models embed categorical features such as user or product ids.',
      ],
    },
  ],

  toolsNote: 'The lookup itself is one array index. The tools differ in how the table is trained.',
  tools: [
    { name: 'PyTorch nn.Embedding', kind: 'framework', note: 'A weight matrix of shape (num_embeddings, embedding_dim). Calling it with integer ids returns the matching rows; gradients flow only into the rows that were looked up.' },
    { name: 'gensim Word2Vec', kind: 'library', note: 'Trains skip-gram or CBOW vectors on your own corpus with negative sampling, then answers nearest-neighbour queries by cosine similarity.' },
    { name: 'GloVe', kind: 'pretrained vectors', note: 'Vectors fitted to global word co-occurrence counts instead of a sliding-window prediction task. Distributed as downloadable tables.' },
    { name: 'fastText', kind: 'library', note: 'Represents a word as the sum of vectors for its character n-grams, so it can produce a vector for a word it never saw in training.' },
    { name: 'TensorFlow Embedding Projector', kind: 'visualiser', note: 'Projects a high-dimensional embedding table to 2-D or 3-D with PCA, t-SNE or UMAP so you can inspect neighbourhoods.' },
  ],

  pipeline: {
    stages: ['Text', 'Tokenise to ids', 'Embedding lookup', 'Model layers', 'Output'],
    active: 2,
    note: 'The embedding table is the first layer of nearly every model that reads text or categorical data: it turns ids into vectors the rest of the network can compute with.',
  },

  pitfalls: [
    'Reading too much into analogies. king − man + woman ≈ queen is approximate, and reported results exclude the query words themselves.',
    'Expecting one static vector to capture several senses of a word. It is an average over all the contexts the word appeared in.',
    'Treating a 2-D plot of embeddings as the embedding. Real tables have hundreds of dimensions; projections distort distances.',
    'Forgetting that embeddings inherit whatever is in the training text, including its biases.',
  ],

  takeaways: [
    'An embedding is a trainable lookup table: id in, vector out. It equals a one-hot vector times a matrix.',
    'word2vec trains it by making real (centre, context) pairs score high and random pairs score low.',
    'Words used in similar contexts get similar vectors, so distance reflects similarity of use.',
    'Static embeddings give one vector per word; transformers start from such a table and make the vectors contextual.',
  ],

  sources: [
    { title: 'Mikolov et al., "Efficient Estimation of Word Representations in Vector Space" (2013)', url: 'https://arxiv.org/abs/1301.3781' },
    { title: 'Mikolov et al., "Distributed Representations of Words and Phrases and their Compositionality" (negative sampling, 2013)', url: 'https://arxiv.org/abs/1310.4546' },
    { title: 'Google ML Crash Course: Embeddings', url: 'https://developers.google.com/machine-learning/crash-course/embeddings' },
    { title: 'Stanford CS224n: Natural Language Processing with Deep Learning (word vectors)', url: 'https://web.stanford.edu/class/cs224n/' },
    { title: 'PyTorch docs: torch.nn.Embedding', url: 'https://pytorch.org/docs/stable/generated/torch.nn.Embedding.html' },
  ],

  build(s) {
    const { u } = s;
    const epoch = s.slider('epoch', { label: 'Training epochs', min: 0, max: EPOCHS, step: 5, value: EPOCHS });
    const word = s.select('word', { label: 'Word to look up', options: WORDS, value: 'cat' });
    const wi = id(word);
    const f = (v, d = 2) => v.toFixed(d).replace('-', '−');
    const vec = (p) => `(${f(p[0])}, ${f(p[1])})`;

    // ---- the real training run
    const { snaps, firsts } = train(u);
    const E0 = snaps[0], E = snaps[epoch];
    const cosAt = (tab, a, b) => u.cosine(tab[id(a)], tab[id(b)]);
    const simsOf = (tab) => WORDS.map((w, i) => ({ w, s: u.cosine(tab[wi], tab[i]) })).filter((r) => r.w !== word).sort((a, b) => b.s - a.s);
    const sims0 = simsOf(E0), sims = simsOf(E);
    const { pos, neg } = firsts;
    // the word that occurs in exactly the same contexts as the selected one
    const ctxOf = (w) => SENTENCES.filter((p) => p.includes(w)).map((p) => p.find((x) => x !== w)).sort().join();
    const mate = WORDS.find((w) => w !== word && ctxOf(w) === ctxOf(word));
    // analogy on the hand-placed vectors
    const target = HAND.king.map((x, k) => x - HAND.man[k] + HAND.woman[k]);
    const cands = Object.keys(HAND).filter((w) => !['king', 'man', 'woman'].includes(w)).map((w) => ({ w, s: u.cosine(target, HAND[w]) })).sort((a, b) => b.s - a.s);

    // ---- left: one-hot matrix (first two steps), then the embedding space
    const oneHot = s.matrix({ x: 268, y: 304, cell: 44, gap: 3, values: WORDS.map((_, i) => WORDS.map((__, j) => (i === j ? 1 : 0))), range: [0, 1], showValues: true, digits: 0, tone: 'blue', rowLabels: WORDS, colLabels: WORDS.map((_, i) => String(i)), title: 'one-hot vectors: one row per word', hlRow: -1 });
    const R = [-3, 3];
    const tones = WORDS.map((_, i) => (i < 2 ? 'blue' : i < 4 ? 'teal' : 'muted'));
    // words that sit almost on top of each other share one label
    const labels = (tab) => {
      const out = WORDS.map(() => null);
      WORDS.forEach((w, i) => {
        if (out[i] !== null) return;
        const group = [w];
        WORDS.forEach((w2, j) => { if (j > i && out[j] === null && Math.abs(tab[i][0] - tab[j][0]) < 0.75 && Math.abs(tab[i][1] - tab[j][1]) < 0.36) { group.push(w2); out[j] = ''; } });
        out[i] = group.join(', ');
      });
      return out;
    };
    const wordMarks = (tab, extra) => {
      const lab = labels(tab);
      return [
        ...WORDS.map((w, i) => ({ x: u.clamp(tab[i][0], -2.9, 2.9), y: u.clamp(tab[i][1], -2.9, 2.7), tone: i === wi ? 'amber' : tones[i], r: i === wi ? 8 : 6, label: lab[i], opacity: 1 })),
        extra || { x: 0, y: 0, tone: 'rose', r: 5, label: '', opacity: 0 },
      ];
    };
    const noLines = u.range(9, () => ({ x1: 0, y1: 0, x2: 0, y2: 0, tone: 'muted', width: 1.5, opacity: 0 }));
    const pairLines = (tab) => [...SENTENCES.map(([a, b]) => ({ x1: tab[id(a)][0], y1: tab[id(a)][1], x2: tab[id(b)][0], y2: tab[id(b)][1], tone: 'muted', width: 1.6, dashed: true, opacity: 0.8 })), noLines[0]];
    const oneLine = (from, to, tone) => [...noLines.slice(0, 8), { x1: from[0], y1: from[1], x2: to[0], y2: to[1], tone, width: 3, opacity: 1 }];
    const space = s.plot({ x: 245, y: 290, w: 450, h: 480, xRange: R, yRange: R, xLabel: 'dimension 1', yLabel: 'dimension 2', title: 'each row of E as a point', marks: wordMarks(E0), lines: noLines, opacity: 0 });

    // ---- middle: the embedding table. right: notes and similarity bars
    const table = s.matrix({ x: 604, y: 296, cell: 40, gap: 3, values: E0, range: [-2.5, 2.5], diverging: true, showValues: true, digits: 2, tone: 'violet', rowLabels: WORDS, colLabels: ['d1', 'd2'], title: 'table E', hlRow: -1, opacity: 0 });
    const info = s.code({ x: 822, y: 118, w: 316, size: 13.5, title: 'the problem', lines: ['a word enters as an id: cat = 0', 'one-hot: a single 1, the rest 0', 'every pair is equally far apart', 'cat is no nearer to dog than to bus'] });
    const bars = s.bars({ x: 822, y: 372, w: 316, h: 300, horizontal: true, labelW: 66, labels: sims0.map((r) => r.w), values: sims0.map((r) => r.s), max: 1, digits: 2, tone: 'violet', hl: 0, hlTone: 'amber', title: `cosine similarity to “${word}”, untrained`, opacity: 0 });
    const big = s.text({ x: 822, y: 360, text: 'Ids say which word it is.\nThey say nothing about\nwhat the word means.', size: 20, tone: 'muted' });

    s.step('Words as ids', 'A model sees a word as an integer id. As a one-hot vector, each word is a row with a single 1. Any two rows are equally different, so nothing here says that “cat” is more like “dog” than like “bus”.', () => {});

    s.step('A lookup table', `An embedding is a table E with one row per word and a few columns, here 2. Looking up “${word}” (id ${wi}) returns row ${wi}: ${vec(E0[wi])}. That is the same as multiplying its one-hot vector by E. The numbers start out random.`, () => {
      big.hide();
      oneHot.set({ hlRow: wi });
      table.set({ opacity: 1, hlRow: wi });
      info.set({ title: 'embedding lookup', lines: [`E has ${WORDS.length} rows × 2 columns`, `id of “${word}” = ${wi}`, `E[${wi}] = ${vec(E0[wi])}`, '= one_hot · E, done as an index'] });
    });

    s.step('Rows are points', `Each row is a point in space. Before training the positions are meaningless: the cosine similarity of “cat” and “dog” is ${f(cosAt(E0, 'cat', 'dog'))}, while “cat” and “car” score ${f(cosAt(E0, 'cat', 'car'))}.`, () => {
      oneHot.hide();
      space.show(); bars.show();
      table.set({ hlRow: -1 });
      info.set({ title: 'before training', lines: ['random starting values', `cos(cat, dog) = ${f(cosAt(E0, 'cat', 'dog'))}`, `cos(cat, car) = ${f(cosAt(E0, 'cat', 'car'))}`, `cos(car, bus) = ${f(cosAt(E0, 'car', 'bus'))}`] });
    });

    s.step('Training pairs from text', 'word2vec learns from raw text. Slide a window over each sentence and pair every word with its neighbours: (cat, sleeps), (sleeps, cat) and so on. The dashed lines join words that occur together. No labels are needed.', () => {
      space.set({ lines: pairLines(E0), title: 'dashed: words that appear together' });
      info.set({ title: 'the whole corpus', lines: ['cat sleeps · dog sleeps', 'cat eats · dog eats', 'car drives · bus drives', 'car stops · bus stops'] });
    });

    s.step('Pull real pairs together', `Take the pair (${WORDS[pos.centre]}, ${WORDS[pos.other]}). Score = context vector · centre vector = ${f(pos.score)}; σ gives ${f(pos.p)}, but it should be 1. The update moves “${WORDS[pos.centre]}” from ${vec(pos.before)} to ${vec(pos.after)}, towards that context vector.`, () => {
      space.set({
        lines: oneLine(pos.before, pos.ctx, 'green'), title: 'a real pair: move towards the context vector',
        marks: wordMarks(E0, { x: u.clamp(pos.ctx[0], -2.9, 2.9), y: u.clamp(pos.ctx[1], -2.9, 2.7), tone: 'green', r: 6, label: `${WORDS[pos.other]} as context`, opacity: 1 }),
      });
      table.set({ hlRow: pos.centre });
      info.set({ title: 'positive pair, label 1', lines: [`score = u · v = ${f(pos.score)}`, `p = σ(score) = ${f(pos.p)}`, `v ← v + ${LR}·(1 − p)·u`, `  = ${vec(pos.after)}`] });
    });

    s.step('Push random pairs apart', `Then draw a random word, here “${WORDS[neg.other]}”, and treat (${WORDS[neg.centre]}, ${WORDS[neg.other]}) as a pair that should not occur. σ(score) = ${f(neg.p)}, but it should be 0, so “${WORDS[neg.centre]}” is moved away from that vector. These are negative samples.`, () => {
      space.set({
        lines: oneLine(neg.before, neg.ctx, 'rose'), title: 'a random pair: move away from it',
        marks: wordMarks(E0, { x: u.clamp(neg.ctx[0], -2.9, 2.9), y: u.clamp(neg.ctx[1], -2.9, 2.7), tone: 'rose', r: 6, label: `${WORDS[neg.other]} as context`, opacity: 1 }),
      });
      info.set({ title: 'negative sample, label 0', lines: [`score = u · v = ${f(neg.score)}`, `p = σ(score) = ${f(neg.p)}`, `v ← v − ${LR}·p·u`, `  = ${vec(neg.after)}`] });
    });

    s.step(epoch ? `After ${epoch} epochs` : 'Before any training', epoch
      ? `Repeat for every pair, ${epoch} times over the corpus. The points have moved: cos(cat, dog) is now ${f(cosAt(E, 'cat', 'dog'))} and cos(cat, car) is ${f(cosAt(E, 'cat', 'car'))}. Drag the epochs slider to watch the clusters form.`
      : 'With the slider at 0 epochs nothing has been trained and the points are still where they started. Drag the epochs slider up to watch the clusters form.', () => {
      space.set({ lines: noLines, marks: wordMarks(E), title: `embedding space after ${epoch} epochs` });
      table.set({ values: E, hlRow: -1 });
      bars.set({ labels: sims.map((r) => r.w), values: sims.map((r) => r.s), title: `cosine similarity to “${word}”, ${epoch} epochs` });
      info.set({ title: `after ${epoch} epochs`, lines: [`${PAIRS.length} pairs, ${NEG} negatives each`, `cos(cat, dog) = ${f(cosAt(E, 'cat', 'dog'))}`, `cos(cat, car) = ${f(cosAt(E, 'cat', 'car'))}`, `cos(car, bus) = ${f(cosAt(E, 'car', 'bus'))}`] });
    });

    s.step('Same contexts, same place', `Words that appear with the same neighbours receive the same pushes, so they drift together. After ${epoch} epochs the word nearest to “${word}” by cosine similarity is “${sims[0].w}” (${f(sims[0].s)}).${epoch === 0 ? ' Nothing is trained yet, so that is chance.' : sims[0].w === mate ? ' Distance now reflects usage.' : ` Too early: “${mate}”, used the same way, is not nearest yet.`}`, () => {
      bars.pulse();
      table.set({ hlRow: wi });
      space.set({ title: 'words used alike sit together' });
      info.set({ title: 'cosine similarity', lines: ['cos(a, b) = a·b / (‖a‖·‖b‖)', ' 1: same direction', ' 0: unrelated', '−1: opposite'] });
    });

    s.step('Offsets as relations', `In large trained tables some relations are roughly constant offsets. In this hand-placed illustration king − man + woman = ${vec(target)}; the nearest other word is “${cands[0].w}”. In practice this is approximate, and the three query words are excluded.`, () => {
      bars.hide(); table.hide();
      const hw = Object.keys(HAND);
      space.set({
        xRange: [0, 6], yRange: [0, 6], title: 'illustration: hand-placed vectors, not trained',
        marks: [
          ...hw.map((w) => ({ x: HAND[w][0], y: HAND[w][1], tone: w === cands[0].w ? 'green' : 'blue', r: 7, label: w, opacity: 1 })),
          { x: target[0], y: target[1], tone: 'amber', r: 5, label: '', opacity: 1 },
          ...u.range(WORDS.length + 1 - hw.length - 1, () => ({ x: 3, y: 3, tone: 'muted', r: 5, label: '', opacity: 0 })),
        ],
        lines: [
          { x1: HAND.man[0], y1: HAND.man[1], x2: HAND.woman[0], y2: HAND.woman[1], tone: 'violet', width: 3, opacity: 1 },
          { x1: HAND.king[0], y1: HAND.king[1], x2: target[0], y2: target[1], tone: 'violet', width: 3, dashed: true, opacity: 1 },
          ...noLines.slice(2),
        ],
      });
      info.set({ x: 760, w: 440, title: 'vector arithmetic', lines: ['king − man + woman', ` = ${vec(HAND.king)} − ${vec(HAND.man)} + ${vec(HAND.woman)}`, ` = ${vec(target)}`, `nearest by cosine, excluding the three: ${cands[0].w}`] });
    });

    s.step('One vector per word', 'A trained table gives each word one fixed vector, whatever the sentence. Transformers begin with this same lookup over tokens, then use attention to make each vector depend on its context.', () => {
      space.set({ xRange: R, yRange: R, lines: noLines, marks: wordMarks(E), title: `embedding space after ${epoch} epochs` });
      table.set({ opacity: 1, hlRow: -1 });
      info.set({ x: 822, w: 316, y: 132, title: 'what to remember', lines: ['id → row of a trainable table', 'trained from which words co-occur', 'similar use → nearby vectors', 'static: one vector per word', 'first layer of every language model'] });
      bars.set({ opacity: 1, y: 386, h: 276 });
    });
  },
};
