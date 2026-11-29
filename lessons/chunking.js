// Chunking: one small help-centre page (10 sentences, 240 tokens) split four ways.
// Token counts are scaled down so the whole page fits on screen; real chunks are
// usually a few hundred tokens.
const SENT = [ // n = tokens, sec = section index, e = toy 2-D sentence embedding
  { n: 22, sec: 0, e: [0.95, 0.30] },
  { n: 26, sec: 0, e: [0.90, 0.42] },
  { n: 18, sec: 0, e: [0.97, 0.22] },
  { n: 30, sec: 0, e: [0.88, 0.47] },
  { n: 24, sec: 1, e: [0.10, 0.99] },
  { n: 28, sec: 1, e: [0.02, 1.00] },
  { n: 20, sec: 1, e: [0.18, 0.98] },
  { n: 26, sec: 2, e: [-0.80, 0.60] },
  { n: 22, sec: 2, e: [-0.86, 0.51] },
  { n: 24, sec: 2, e: [-0.74, 0.67] },
];
const SECTIONS = ['Refunds', 'Shipping', 'Warranty'];
const KEY = 3;          // S4 holds the answer to "how long do refunds take?"
const THRESHOLD = 0.8;  // semantic splitter: cut where neighbour similarity falls below this
const POOL = 8;         // chunk boxes created up front

const START = []; let acc = 0;
for (const s of SENT) { START.push(acc); acc += s.n; }
const TOTAL = acc; // 240
const END = SENT.map((s, i) => START[i] + s.n);

// ---- the four splitters, run for real -----------------------------------------
function fixed(size, overlap) {
  const out = [];
  for (let a = 0; ; a += size - overlap) {
    out.push([a, Math.min(a + size, TOTAL)]);
    if (a + size >= TOTAL) break;
  }
  return out;
}
// Greedily merge neighbouring pieces while the merged piece stays within the limit.
function merge(pieces, size) {
  const out = [];
  for (const p of pieces) {
    const last = out[out.length - 1];
    if (last && p[1] - last[0] <= size) last[1] = p[1];
    else out.push([...p]);
  }
  return out;
}
function sectionPieces() {
  return SECTIONS.map((_, k) => {
    const idx = SENT.map((s, i) => (s.sec === k ? i : -1)).filter((i) => i >= 0);
    return [START[idx[0]], END[idx[idx.length - 1]]];
  });
}
function recursive(size) {
  const out = [];
  for (const sec of merge(sectionPieces(), size)) {
    if (sec[1] - sec[0] <= size) { out.push(sec); continue; }
    const sentences = SENT.map((_, i) => [START[i], END[i]]).filter((p) => p[0] >= sec[0] && p[1] <= sec[1]);
    out.push(...merge(sentences, size));
  }
  return out;
}
function semantic(sims) {
  const out = [[0, END[0]]];
  for (let i = 1; i < SENT.length; i++) {
    if (sims[i - 1] < THRESHOLD) out.push([START[i], END[i]]);
    else out[out.length - 1][1] = END[i];
  }
  return out;
}
const cutSentences = (chunks) => SENT.map((_, i) => i).filter((i) => !chunks.some((c) => c[0] <= START[i] && END[i] <= c[1]));
const stored = (chunks) => chunks.reduce((t, c) => t + c[1] - c[0], 0);
const names = (ids) => ids.map((i) => `S${i + 1}`).join(', ');

export default {
  id: 'chunking',
  title: 'Chunking documents',
  tagline: 'Split documents into pieces small enough to match one question and whole enough to answer it.',

  mechanism: [
    {
      h: 'Why documents are split',
      p: [
        'A retriever returns whole units. If the unit is a 40-page manual, its embedding is an average of everything in it and matches nothing in particular, and pasting it into the prompt spends the context window on text that is mostly irrelevant.',
        'So before embedding, each document is parsed to text and cut into chunks. A chunk is the unit that gets one vector, one row in the index and, if retrieved, one slot in the prompt. Every later stage inherits the quality of this cut.',
      ],
    },
    {
      h: 'Fixed size with overlap',
      p: [
        'The simplest splitter counts tokens: every N tokens, start a new chunk. It is fast and predictable, but it is blind to the text, so a cut can land in the middle of a sentence and leave each half without the words that give it meaning.',
        'Overlap softens this. Each chunk starts M tokens before the previous one ended, so text near a boundary appears in two chunks. The price is duplicated storage and near-duplicate search results, and it only rescues a sentence if the overlap is long enough to cover it.',
      ],
      formula: 'chunks = ⌈ (L − M) / (N − M) ⌉     L = document length, N = chunk size, M = overlap',
    },
    {
      h: 'Splitting on structure and on meaning',
      p: [
        'A recursive splitter takes an ordered list of separators, for example heading, paragraph, sentence. It splits on the largest one, keeps every piece that fits under the limit, and recurses into the pieces that do not, merging small neighbours back together up to the limit. Cuts then fall on boundaries the author chose.',
        'Structure-aware splitters go further and treat tables, lists and code blocks as units that must not be broken. Semantic splitters ignore layout: they embed each sentence, compare neighbours, and start a new chunk where the similarity drops, which signals a change of topic.',
      ],
    },
    {
      h: 'What travels with a chunk',
      p: [
        'Each chunk is stored with metadata: source document, section, page or token span, and who is allowed to read it. Metadata is what makes citations, filtering and permission checks possible later.',
        'A chunk can also lose meaning when it is lifted out of its page: "it reaches your card in 5 to 7 days" no longer says what "it" is. Contextual retrieval asks a model to write a short description of where the chunk sits in its document and prepends it before embedding and keyword indexing. Anthropic describes adding roughly 50 to 100 tokens of such context to chunks of a few hundred tokens.',
      ],
    },
  ],

  toolsNote: 'Splitters are small pieces of code. Parsing the source into clean text is usually the harder half of the job.',
  tools: [
    { name: 'LangChain text splitters', kind: 'library', note: 'RecursiveCharacterTextSplitter tries a list of separators in order (blank line, newline, space, character) and merges pieces up to chunk_size with chunk_overlap. Variants split by tokens, Markdown headings or code syntax.' },
    { name: 'LlamaIndex node parsers', kind: 'library', note: 'Turn documents into nodes that carry text, metadata and links to neighbouring nodes. Includes sentence-based, hierarchical and embedding-similarity (semantic) splitters.' },
    { name: 'Unstructured', kind: 'parser', note: 'Partitions PDFs, HTML and office files into typed elements such as titles, narrative text and tables, then chunks along those elements instead of raw character counts.' },
    { name: 'Docling', kind: 'parser', note: 'Converts PDFs and office documents into a structured representation using layout and table-structure models, so headings, reading order and tables survive before any splitting happens.' },
    { name: 'Chonkie', kind: 'library', note: 'A lightweight library dedicated to chunking: token, sentence, recursive and semantic chunkers behind one interface.' },
  ],

  pipeline: {
    stages: ['Load documents', 'Parse to text', 'Chunk', 'Embed', 'Index', 'Retrieve', 'Generate'],
    active: 2,
    note: 'Chunking runs offline, between parsing and embedding. Changing the chunking strategy means re-embedding and re-indexing the corpus, so it is worth evaluating before the index grows.',
  },

  pitfalls: [
    'Looking for the one correct chunk size. There is none: size and overlap are parameters to tune against retrieval metrics on your own questions.',
    'Chunks that are too small match precisely but lose the surrounding context needed to answer; chunks that are too large dilute the embedding and waste the context window.',
    'Blaming the splitter for a parsing problem. Broken PDF tables, scanned pages and lost reading order usually limit retrieval more than the choice of splitter.',
    'Dropping metadata. Without source, section and permissions on every chunk you cannot cite, filter or enforce access later.',
  ],

  takeaways: [
    'A chunk is the unit of retrieval: it gets one vector and, if retrieved, one slot in the prompt.',
    'Fixed-size splitting is blind to the text; overlap, structure and semantic boundaries are ways to stop cuts from destroying meaning.',
    'Keep metadata with every chunk, and consider prepending a short description of its place in the document before embedding.',
    'Chunk size is a tunable parameter. Measure retrieval quality; do not guess.',
  ],

  sources: [
    { title: 'Anthropic: Introducing Contextual Retrieval (2024)', url: 'https://www.anthropic.com/research/contextual-retrieval' },
    { title: 'LangChain text splitters (source and README)', url: 'https://github.com/langchain-ai/langchain/tree/master/libs/text-splitters' },
    { title: 'Docling: document conversion for generative AI', url: 'https://github.com/docling-project/docling' },
    { title: 'roadmap.sh: AI Engineer roadmap (Chunking)', url: 'https://roadmap.sh/ai-engineer' },
  ],

  build(s) {
    const { u } = s;
    const N = s.slider('size', { label: 'Chunk size N (tokens)', min: 60, max: 120, step: 20, value: 80 });
    const M = s.slider('overlap', { label: 'Overlap M (tokens)', min: 10, max: 30, step: 10, value: 20 });

    // ---- run the splitters
    const plain = fixed(N, 0);
    const lapped = fixed(N, M);
    const sections = sectionPieces();
    const rec = recursive(N);
    const sims = SENT.slice(1).map((sn, i) => u.cosine(SENT[i].e, sn.e));
    const sem = semantic(sims);
    const cutPlain = cutSentences(plain), cutLapped = cutSentences(lapped);
    const tooBig = sections.filter((c) => c[1] - c[0] > N).length;
    const keyChunk = rec.findIndex((c) => c[0] <= START[KEY] && END[KEY] <= c[1]);
    const dips = sims.map((v, i) => i).filter((i) => sims[i] < THRESHOLD);

    // ---- layout
    const px = (t) => 50 + 3.75 * t;
    s.text({ x: 500, y: 22, text: 'returns.md · one help-centre page · 10 sentences · 240 tokens', size: 15, tone: 'muted' });
    const heads = SECTIONS.map((name, k) => {
      const [a, b] = sections[k];
      return s.text({ x: px((a + b) / 2), y: 54, text: `## ${name}`, mono: true, size: 14, tone: 'muted' });
    });
    const sent = SENT.map((sn, i) => s.box({ x: px(START[i] + sn.n / 2), y: 100, w: 3.75 * sn.n - 4, h: 52, label: `S${i + 1}`, sub: `${sn.n} tok`, tone: 'ink', radius: 10 }));
    const chunk = u.range(POOL, () => s.box({ x: 500, y: 172, w: 60, h: 38, label: '', size: 14, tone: 'blue', radius: 10, opacity: 0 }));
    const intro = s.text({ x: 500, y: 380, text: 'One vector for the whole page would average three topics.\nRetrieval needs smaller, more specific units.', size: 22, tone: 'muted' });

    const sizes = s.bars({ x: 250, y: 400, w: 440, h: 270, values: plain.map(() => 0), labels: plain.map((_, i) => `c${i + 1}`), max: 120, digits: 0, tone: 'blue', title: 'tokens per chunk', opacity: 0 });
    const tChunks = s.box({ x: 574, y: 322, w: 148, h: 96, label: '0', sub: 'chunks', size: 30, tone: 'blue', opacity: 0 });
    const tCut = s.box({ x: 740, y: 322, w: 148, h: 96, label: '0', sub: 'sentences cut', size: 30, tone: 'rose', opacity: 0 });
    const tStored = s.box({ x: 906, y: 322, w: 148, h: 96, label: '0', sub: 'tokens stored', size: 30, tone: 'ink', opacity: 0 });
    const tKey = s.box({ x: 740, y: 446, w: 480, h: 96, label: '', sub: '“…the refund is issued and reaches your card in 5 to 7 working days.”', size: 18, tone: 'rose', opacity: 0 });
    const tiles = [tChunks, tCut, tStored, tKey];

    const simPlot = s.plot({
      x: 484, y: 405, w: 968, h: 250, xRange: [0, TOTAL], yRange: [0, 1.2], xLabel: 'token position in the page', title: 'similarity between neighbouring sentences · toy embeddings',
      series: [{ points: sims.map((v, i) => [END[i], v]), tone: 'violet', width: 2.5 }],
      points: sims.map((v, i) => ({ x: END[i], y: v, tone: 'violet', r: 6 })),
      lines: [{ x1: 0, y1: THRESHOLD, x2: TOTAL, y2: THRESHOLD, tone: 'rose', width: 2, dashed: true, opacity: 0 }],
      marks: dips.map((i) => ({ x: END[i], y: sims[i], tone: 'rose', r: 8, label: sims[i].toFixed(2), opacity: 0 })),
      opacity: 0,
    });

    const span = rec[keyChunk];
    const cardLines = (withContext) => [
      '{',
      `  "text":    "${span[0] < START[KEY] ? '… ' : ''}the refund is issued and reaches your card in 5 to 7 working days."`,
      '  "source":  "help-centre/returns.md"',
      '  "section": "Refunds"',
      `  "tokens":  [${span[0]}, ${span[1]}]`,
      '  "access":  ["customers", "support"]',
      withContext ? '  "context": "From a shop\'s returns page. This part says how long a refund takes."' : '',
      '}',
    ];
    const card = s.code({ x: 500, y: 400, w: 800, lines: cardLines(false), title: `what is stored for chunk ${keyChunk + 1}`, size: 14, opacity: 0 });

    const strategies = [`fixed ${N}`, `fixed ${N} + overlap ${M}`, 'recursive', 'semantic'];
    const sumCut = s.bars({ x: 255, y: 405, w: 460, h: 230, horizontal: true, labelW: 196, labels: strategies, values: [0, 0, 0, 0], max: 4, digits: 0, tone: 'rose', title: 'sentences cut in two', opacity: 0 });
    const sumCount = s.bars({ x: 745, y: 405, w: 460, h: 230, horizontal: true, labelW: 196, labels: strategies, values: [0, 0, 0, 0], max: 8, digits: 0, tone: 'blue', title: 'chunks produced', opacity: 0 });

    // ---- state helpers
    const showChunks = (list, { stagger = false, ghost = false, limit = Infinity } = {}) => {
      chunk.forEach((c, i) => {
        const piece = list[i];
        if (!piece) { c.hide(); return; }
        const len = piece[1] - piece[0];
        c.set({
          x: px((piece[0] + piece[1]) / 2), y: stagger && i % 2 ? 218 : 172, w: 3.75 * len - 4,
          label: `c${i + 1} · ${len}`, opacity: 1, variant: ghost ? 'ghost' : 'soft', tone: len > limit ? 'rose' : 'blue',
        });
      });
    };
    const markCuts = (list) => {
      const cut = cutSentences(list);
      sent.forEach((b, i) => b.tone(cut.includes(i) ? 'rose' : 'ink'));
      return cut;
    };
    const setStats = (list) => {
      const cut = markCuts(list);
      sizes.set({ opacity: 1, values: list.map((c) => c[1] - c[0]), labels: list.map((_, i) => `c${i + 1}`) });
      tChunks.set({ opacity: 1, label: String(list.length) });
      tCut.set({ opacity: 1, label: String(cut.length), tone: cut.length ? 'rose' : 'green' });
      tStored.set({ opacity: 1, label: String(stored(list)) });
      const broken = cut.includes(KEY);
      tKey.set({ label: broken ? 'S4 is cut in two' : 'S4 stays whole', tone: broken ? 'rose' : 'green' });
    };

    // ---- steps
    s.step('One page, three topics', 'A help-centre page with three sections. Embedded whole, refunds, shipping and warranty blur into one vector. The sizes here are scaled down; real chunks are usually a few hundred tokens.', () => {});

    s.step(`Cut every ${N} tokens`, `The simplest splitter counts tokens and starts a new chunk every ${N}. It gives ${plain.length} chunks and never looks at the text, so it cuts ${cutPlain.length ? `through ${names(cutPlain)}` : 'wherever the count lands'}.`, () => {
      intro.hide();
      showChunks(plain);
      setStats(plain);
    });

    const blind = cutPlain.includes(KEY)
      ? `S4 says the refund is issued and reaches your card in 5 to 7 working days. The cut at token ${plain.find((c) => c[1] > START[KEY])[1]} splits it: one chunk has "refund", the next has "5 to 7 days", and neither answers the question.`
      : cutPlain.length
        ? `At this size S4, the sentence about refund timing, happens to survive, but ${names(cutPlain)} ${cutPlain.length > 1 ? 'are' : 'is'} cut in two. Where a blind cut lands is luck: change N and other sentences break.`
        : `At ${N} tokens every cut happens to fall between sentences, so S4, the sentence about refund timing, survives. That is luck, not design: move the slider and sentences start to break.`;
    s.step('A blind cut', blind, () => {
      tKey.show().pulse();
      sent[KEY].glow();
      s.spotlight(sent[KEY], tKey, ...chunk.filter((c, i) => plain[i] && plain[i][0] < END[KEY] && plain[i][1] > START[KEY]));
    });

    s.step('Add overlap', `Each chunk now starts ${M} tokens before the previous one ended, so boundary text appears twice. ${cutLapped.length ? `${names(cutLapped)} still ${cutLapped.length > 1 ? 'are' : 'is'} not whole in any chunk` : 'Every sentence is now whole in at least one chunk'}, at the cost of ${stored(lapped)} stored tokens for a ${TOTAL}-token page.`, () => {
      s.spotlight();
      showChunks(lapped, { stagger: true });
      setStats(lapped);
    });

    s.step('Split on structure first', `A recursive splitter tries the largest separator first: headings. That gives three pieces of ${sections.map((c) => c[1] - c[0]).join(', ')} tokens. ${tooBig ? `${tooBig === 1 ? 'One is' : `${tooBig} are`} over the ${N}-token limit and must be split again.` : `All of them fit under ${N} tokens.`}`, () => {
      showChunks(sections, { ghost: true, limit: N });
      heads.forEach((h) => h.set({ tone: 'amber', weight: 700 }));
      sent.forEach((b) => b.tone('ink'));
      s.spotlight(...heads, ...sent, ...chunk);
    });

    s.step('Recurse into what is too big', `${tooBig ? 'An oversized piece is split on the next separator, sentences, and neighbours are merged back up to the limit.' : 'Nothing needs a second pass, so the sections become the chunks.'} Result: ${rec.length} chunks of ${rec.map((c) => c[1] - c[0]).join(', ')} tokens, and no sentence is cut.`, () => {
      s.spotlight();
      heads.forEach((h) => h.set({ tone: 'muted', weight: 500 }));
      showChunks(rec);
      setStats(rec);
    });

    s.step('Semantic: compare neighbours', `A semantic splitter ignores layout. It embeds every sentence and measures the cosine similarity of each one with the next. Inside a topic it stays near 1; between S4 and S5 it falls to ${sims[3].toFixed(2)}.`, () => {
      s.hide(tiles, sizes);
      simPlot.show();
    });

    s.step('Cut at the dips', `Start a new chunk wherever similarity drops below ${THRESHOLD}. The two dips, ${dips.map((i) => sims[i].toFixed(2)).join(' and ')}, give ${sem.length} chunks of ${sem.map((c) => c[1] - c[0]).join(', ')} tokens. Size is not controlled, so real splitters add a maximum.`, () => {
      simPlot.set({
        lines: [{ x1: 0, y1: THRESHOLD, x2: TOTAL, y2: THRESHOLD, tone: 'rose', width: 2, dashed: true, opacity: 1 }],
        marks: dips.map((i) => ({ x: END[i], y: sims[i], tone: 'rose', r: 8, label: sims[i].toFixed(2), opacity: 1 })),
      });
      showChunks(sem);
      chunk.forEach((c) => c.pulse());
    });

    s.step('Keep the metadata', `A chunk is stored as more than text. Source, section, position and access rights travel with it, so the system can later cite it, filter by section and hide it from users who may not read it.`, () => {
      simPlot.hide();
      showChunks(rec);
      card.show();
      card.set({ hl: [2, 3, 4, 5] });
      sent[KEY].glow();
    });

    s.step('Add context before embedding', 'Lifted out of its page, a chunk can lose what it refers to. Contextual retrieval has a model write a short note on where the chunk sits in the document, and prepends it before the chunk is embedded and indexed.', () => {
      card.set({ lines: cardLines(true), hl: [6] });
      card.pulse();
    });

    s.step('Compare, then measure', `Same page, four splitters, at N = ${N} and M = ${M}. Cut sentences are only a hint. No size is best everywhere: pick a strategy, then tune it against retrieval metrics on real questions.`, () => {
      card.hide();
      sent[KEY].glow(false);
      sumCut.set({ opacity: 1, values: [cutPlain.length, cutLapped.length, cutSentences(rec).length, cutSentences(sem).length] });
      sumCount.set({ opacity: 1, values: [plain.length, lapped.length, rec.length, sem.length] });
    });
  },
};
