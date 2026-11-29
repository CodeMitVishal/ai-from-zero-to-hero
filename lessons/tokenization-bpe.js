// Byte-pair encoding, trained for real on a 17-character corpus, then used to encode an unseen word.
const CORPUS = ['the', 'cat', 'sat', 'on', 'the', 'mat'];
const WORDS = ['that', 'bath', 'theme', 'cats'];
const SEP = '\u0001';

const mergePair = (seq, a, b) => {
  const out = [];
  for (let i = 0; i < seq.length; i++) {
    if (i < seq.length - 1 && seq[i] === a && seq[i + 1] === b) { out.push(a + b); i++; } else out.push(seq[i]);
  }
  return out;
};

// The real algorithm: count adjacent pairs, merge the most frequent, repeat.
function train(words, n) {
  let seqs = words.map((w) => w.split(''));
  const states = [seqs];
  const merges = [];
  for (let m = 0; m < n; m++) {
    const stats = new Map(); // insertion order = order first seen, which breaks ties
    for (const sq of seqs) for (let i = 0; i < sq.length - 1; i++) { const k = sq[i] + SEP + sq[i + 1]; stats.set(k, (stats.get(k) || 0) + 1); }
    if (!stats.size) break;
    let best = null, count = 0;
    for (const [k, c] of stats) if (c > count) { best = k; count = c; }
    const [a, b] = best.split(SEP);
    const ranked = [...stats].map(([k, c]) => ({ a: k.split(SEP)[0], b: k.split(SEP)[1], c })).sort((x, y) => y.c - x.c);
    merges.push({ a, b, tok: a + b, count, id: 256 + m, ranked });
    seqs = seqs.map((sq) => mergePair(sq, a, b));
    states.push(seqs);
  }
  return { merges, states };
}

export default {
  id: 'tokenization-bpe',
  title: 'Tokenisation with byte-pair encoding',
  tagline: 'Text becomes integers by repeatedly merging the most frequent pair of symbols. It is the first and last step of every LLM call.',

  mechanism: [
    {
      h: 'Why not words, and why not characters',
      p: [
        'A neural network works on numbers, so text has to become a list of integers drawn from a fixed vocabulary. One id per word does not work: the vocabulary never ends, and a word that was not in the training data has no id at all.',
        'One id per character or byte solves that, since 256 byte values cover any text, but sequences become very long and attention cost grows with the square of the length. Sub-word tokenisation sits between the two: common strings get their own token, rare strings are spelled out of smaller pieces.',
      ],
    },
    {
      h: 'Training: merge the most frequent pair',
      p: [
        'Byte-pair encoding, in the byte-level form GPT models use, starts with the 256 byte values as its vocabulary. It scans a large corpus, counts every pair of adjacent symbols, and replaces the most frequent pair with a new symbol that gets the next free id. Then it counts again. A new symbol can itself be merged later, so tokens grow from letters to fragments to whole words.',
        'Training stops when the vocabulary reaches a chosen size. Nothing about language is built in: the merges are a record of which byte sequences were frequent in the corpus. The method began as a data-compression algorithm and was adapted for neural machine translation in 2016.',
      ],
      formula: 'repeat:  (a, b) = most frequent adjacent pair   →   replace every "a b" with a new symbol "ab"',
    },
    {
      h: 'Encoding and decoding',
      p: [
        'To encode new text, convert it to bytes and replay the learned merges in the order they were learned. The result is a list of token ids. Because the base vocabulary contains every byte, any input can be encoded, including typos, code and languages that were rare in the corpus. They simply cost more tokens.',
        'Decoding is a lookup: each id maps to a fixed byte string, and the strings are concatenated. Encoding followed by decoding returns exactly the original text.',
      ],
    },
    {
      h: 'What a production vocabulary looks like',
      p: [
        'GPT-2 has 50,257 tokens: 256 bytes, 50,000 merges and one special end-of-text token. Special tokens are not learned from text; they are reserved ids that mark boundaries such as the end of a document or the start of a chat turn.',
        'Production tokenisers usually split text into word-like chunks first and never merge across a chunk boundary. In GPT-2 the space is attached to the word that follows it, so " cat" and "cat" are different tokens.',
      ],
    },
  ],

  toolsNote: 'All of these run the same idea: a fixed table learned once, then applied to every piece of text going in and out of the model.',
  tools: [
    { name: 'tiktoken', kind: 'library', note: 'OpenAI\'s BPE encoder. It loads the published merge tables for OpenAI models (for example cl100k_base and o200k_base) and applies them with a fast Rust core; it encodes and decodes but does not train.' },
    { name: 'Hugging Face tokenizers', kind: 'library', note: 'Trains and runs BPE, WordPiece and Unigram tokenisers in Rust, including the normalisation and pre-splitting steps. The tokenizer.json file next to a model is its saved table.' },
    { name: 'SentencePiece', kind: 'library', note: 'Trains BPE or Unigram models directly on raw text and treats the space as an ordinary symbol, so no language-specific word splitting is needed. Used by T5 and the original Llama models.' },
    { name: 'minbpe', kind: 'teaching code', note: 'Andrej Karpathy\'s short, readable implementation of exactly the train, encode and decode loop shown in this animation.' },
    { name: 'Provider token counters', kind: 'API', note: 'Hosted APIs expose an endpoint or usage field that runs the model\'s own tokeniser and returns the count, which is what billing and context limits are measured in.' },
  ],

  pipeline: {
    stages: ['Text', 'Tokenise', 'Token ids', 'Embed', 'Transformer layers', 'Next-token id', 'Detokenise'],
    active: 1,
    note: 'Tokenisation brackets the model: text is cut into ids on the way in, and every id the model produces is mapped back to bytes on the way out.',
  },

  pitfalls: [
    'Tokens are neither words nor characters. A model sees "strawberry" as a few opaque ids, which is why counting letters or reversing strings is hard for it.',
    'The rule of thumb "one token is about four characters, or three quarters of a word" holds for English prose only. Code, numbers and many other languages use more tokens per character.',
    'Token counts are not comparable across models. Each model family has its own tokeniser, so the same prompt has a different length, and a different cost, on each.',
    'Not every tokeniser is BPE. BERT uses WordPiece and T5 uses a Unigram model from SentencePiece; the sub-word idea is shared but the training rule differs.',
    'A tokeniser and its model are a matched pair. Feeding ids from one tokeniser into a model trained with another produces nonsense.',
  ],

  takeaways: [
    'BPE training repeats one step: count adjacent pairs, merge the most frequent, give it a new id.',
    'Encoding replays those merges in order on new text; decoding is a table lookup that loses nothing.',
    'Starting from bytes means any text can be encoded; unfamiliar text just takes more tokens.',
    'Context limits, latency and price are all measured in tokens, not characters or words.',
  ],

  sources: [
    { title: 'Sennrich, Haddow, Birch, "Neural Machine Translation of Rare Words with Subword Units" (2016)', url: 'https://arxiv.org/abs/1508.07909' },
    { title: 'Andrej Karpathy, "Let\'s build the GPT Tokenizer" (Neural Networks: Zero to Hero)', url: 'https://karpathy.ai/zero-to-hero.html' },
    { title: 'karpathy/minbpe: minimal BPE implementation', url: 'https://github.com/karpathy/minbpe' },
    { title: 'Hugging Face LLM Course: Byte-Pair Encoding tokenization', url: 'https://huggingface.co/learn/llm-course/chapter6/5' },
    { title: 'openai/tiktoken', url: 'https://github.com/openai/tiktoken' },
  ],

  build(s) {
    const M = s.slider('merges', { label: 'Merges to learn', min: 3, max: 6, step: 1, value: 3 });
    const word = s.select('word', { label: 'Text to encode', options: WORDS, value: 'that' });

    // ---- run the real algorithm
    const { merges, states } = train(CORPUS, M);
    const idOf = (sym) => (sym.length === 1 ? sym.charCodeAt(0) : merges.find((m) => m.tok === sym).id);
    const count = (st) => st.reduce((n, sq) => n + sq.length, 0);
    const nChars = count(states[0]);

    let enc = word.split('');
    const used = [];
    merges.forEach((m, i) => { const next = mergePair(enc, m.a, m.b); if (next.length !== enc.length) used.push(i); enc = next; });
    const encIds = enc.map(idOf);

    // ---- layout helpers: one pill per character; a merged symbol is shown by its first character's pill
    const symW = (len, big) => (big ? 34 + 13 * len : 30 + 13 * len);
    const layout = (seqs, cx, wordGap, big = false) => {
      const total = seqs.reduce((n, sq) => n + sq.reduce((a, t) => a + symW(t.length, big), 0) + 4 * (sq.length - 1), 0) + wordGap * (seqs.length - 1);
      let x = cx - total / 2;
      const out = [];
      seqs.forEach((sq) => {
        sq.forEach((sym) => {
          const w = symW(sym.length, big), c = x + w / 2;
          sym.split('').forEach((_, k) => out.push({ x: c, w, label: sym, id: idOf(sym), head: k === 0 }));
          x += w + 4;
        });
        x += wordGap - 4;
      });
      return out;
    };

    const CY = 78;
    const L0 = layout(states[0], 500, 26);
    const title = s.text({ x: 500, y: 26, text: 'training text:  the cat sat on the mat', size: 16, tone: 'muted' });
    const pills = L0.map((c) => s.token({ text: c.label, x: c.x, y: CY, w: c.w, h: 46, radius: 23, size: 19, tone: 'blue' }));
    const pillIds = L0.map((c) => s.text({ x: c.x, y: CY + 40, text: String(c.id), size: 14, mono: true, tone: 'muted', opacity: 0 }));
    const big = s.text({ x: 500, y: 320, text: 'A model cannot read letters.\nText has to become a list of integers first.', size: 24, tone: 'muted' });

    const pairBars = (i) => {
      const top = merges[i].ranked.slice(0, 5);
      return { values: top.map((p) => p.c), labels: top.map((p) => `${p.a} + ${p.b}`) };
    };
    const bars = s.bars({ x: 258, y: 350, w: 450, h: 320, horizontal: true, ...pairBars(0), max: merges[0].count, digits: 0, labelW: 96, tone: 'blue', title: 'adjacent pairs · how often each occurs', opacity: 0 });

    const vocabLines = (learned) => [
      '0-255  one id for each byte value',
      ...merges.map((m, i) => (i < learned ? `${m.id}    ${`${m.a} + ${m.b}`.padEnd(9)} →  ${m.tok.padEnd(4)} seen ${m.count}×` : `${m.id}    not learned yet`)),
    ];
    const vocab = s.code({ x: 748, y: 350, w: 450, size: 17, title: `vocabulary · target size ${256 + merges.length}`, lines: vocabLines(0), opacity: 0 });

    // encoding area (takes the place of the pair counts)
    const WX = 262;
    const W0 = layout([word.split('')], WX, 0, true);
    const encTitle = s.text({ x: WX, y: 190, text: `new text to encode:  "${word}"`, size: 16, tone: 'muted', opacity: 0 });
    const wp = s.u.range(5, (i) => s.token({ text: W0[i]?.label ?? '', x: W0[i]?.x ?? WX, y: 244, w: W0[i]?.w ?? 47, h: 50, radius: 25, size: 21, tone: 'amber', opacity: 0 }));
    const wi = s.u.range(5, (i) => s.text({ x: W0[i]?.x ?? WX, y: 288, text: String(W0[i]?.id ?? ''), size: 15, mono: true, tone: 'muted', opacity: 0 }));
    const idsLine = s.text({ x: WX, y: 356, text: `[ ${encIds.join(', ')} ]`, size: 30, mono: true, weight: 700, tone: 'green', opacity: 0 });
    const countLine = s.text({ x: WX, y: 404, text: `${word.length} characters  →  ${enc.length} token${enc.length > 1 ? 's' : ''}`, size: 17, tone: 'ink', opacity: 0 });
    const decodeLine = s.text({ x: WX, y: 470, text: `${enc.map((t, i) => `${encIds[i]} → "${t}"`).join('\u00a0\u00a0\u00a0\u00a0')}\njoin the bytes → "${enc.join('')}"`, size: 16, mono: true, tone: 'teal', opacity: 0 });

    const sizeText = s.text({ x: WX, y: 350, text: [`256 byte tokens`, `+ ${merges.length} learned merges`, `= ${256 + merges.length} token ids`].join(String.fromCharCode(10)), size: 26, tone: 'ink', opacity: 0 });

    const place = (els, idEls, lay, showIds) => {
      els.forEach((el, i) => {
        const c = lay[i];
        if (!c) { el.hide(); idEls[i].hide(); return; }
        el.set({ x: c.x, w: c.w, label: c.label, opacity: c.head ? 1 : 0 });
        idEls[i].set({ x: c.x, text: String(c.id), opacity: c.head && showIds ? 1 : 0 });
      });
    };
    const corpus = (k) => place(pills, pillIds, layout(states[k], 500, 26), true);
    const m0 = merges[0], m1 = merges[1], mL = merges[merges.length - 1];
    const tie = m1.ranked.length > 1 && m1.ranked[1].c === m1.count;
    const q = (t) => `"${t}"`;

    s.step('Models read numbers', `A model works on integers, not letters. This tiny training text has ${nChars} characters. A tokeniser has to turn any text into ids from a fixed vocabulary, and back again.`, () => {});

    big.hide();

    s.step('Start from bytes', 'Every character is stored as bytes, and a byte is a number from 0 to 255: t is 116, h is 104. Those 256 values are the starting vocabulary, so any text can already be encoded, one token per byte.', () => {
      pillIds.forEach((t) => t.show());
      vocab.set({ opacity: 1, hl: [0] });
    });

    s.step('Count adjacent pairs', `Count how often each pair of neighbouring symbols occurs. Here pairs are counted inside words. ${q(m0.a)} followed by ${q(m0.b)} is the most frequent: ${m0.count} times.`, () => {
      bars.set({ opacity: 1, hl: 0 });
      vocab.set({ hl: [] });
    });

    s.step('Merge the top pair', `Every ${q(m0.a)} + ${q(m0.b)} is replaced by one new symbol, ${q(m0.tok)}, which gets the next free id: ${m0.id}. The text is now ${count(states[1])} symbols long instead of ${nChars}.`, () => {
      corpus(1);
      vocab.set({ lines: vocabLines(1), hl: [1] });
    });

    s.step('Count again, merge again', `Recount on the shorter text. ${q(m1.a)} + ${q(m1.b)} now leads with ${m1.count}${tie ? ' (a tie goes to the pair seen first)' : ''} and becomes token ${m1.id}. The text shrinks to ${count(states[2])} symbols.`, () => {
      corpus(2);
      bars.set({ ...pairBars(1) });
      vocab.set({ lines: vocabLines(2), hl: [2] });
    });

    s.step('Repeat to the target size', `Training stops after a chosen number of merges, here ${merges.length}. Merge ${merges.length} joined ${q(mL.a)} + ${q(mL.b)} into ${q(mL.tok)}${mL.a.length + mL.b.length > 2 ? ', built on an earlier merge' : ''}. The vocabulary has 256 + ${merges.length} = ${256 + merges.length} tokens.`, () => {
      corpus(merges.length);
      bars.set({ ...pairBars(merges.length - 1) });
      vocab.set({ lines: vocabLines(merges.length), hl: s.u.range(merges.length - 2, (i) => i + 3) });
    });

    s.step('The result is a table', 'A trained tokeniser is just this ordered list of merges. GPT-2 uses the same recipe at scale: 256 bytes + 50,000 merges + 1 special end-of-text token = 50,257 ids.', () => {
      bars.hide();
      sizeText.show();
      [title, ...pills, ...pillIds].forEach((e) => e.dim());
      vocab.set({ hl: s.u.range(merges.length, (i) => i + 1) });
    });

    s.step('Encode new text', `To encode ${q(word)}, start from its bytes: ${word.split('').map((c) => c.charCodeAt(0)).join(', ')}. ${CORPUS.includes(word) ? 'It was in the training text.' : 'It never appeared in the training text, and that does not matter.'}`, () => {
      sizeText.hide();
      encTitle.show();
      place(wp, wi, W0, true);
      vocab.set({ hl: [0] });
    });

    s.step('Replay the merges in order', used.length
      ? `Apply each learned merge in the order it was learned. ${used.length > 1 ? 'Merges' : 'Merge'} ${used.map((i) => merges[i].id).join(' and ')} appl${used.length > 1 ? 'y' : 'ies'} here, leaving ${enc.map(q).join(' ')}.`
      : `Apply each learned merge in the order it was learned. None of them matches, so ${q(word)} stays as single bytes.`, () => {
      place(wp, wi, layout([enc], WX, 0, true), true);
      vocab.set({ hl: used.length ? used.map((i) => i + 1) : [0] });
    });

    s.step('Ids go to the model', `The model receives [${encIds.join(', ')}]: ${enc.length} token${enc.length > 1 ? 's' : ''} for ${word.length} characters. It never sees the letters inside a token, which is one reason language models are poor at spelling tasks.`, () => {
      idsLine.show().pulse();
      countLine.show();
    });

    s.step('Decoding reverses it', 'To turn model output back into text, look up the bytes behind each id and join them. Nothing is lost: decoding the encoded ids always returns the original text.', () => {
      decodeLine.show();
    });

    s.step('Tokens are not words', 'Frequent strings become single tokens; rare ones are spelled from pieces. Every model family has its own table, so the same text costs a different number of tokens on each.', () => {
      [title, ...pills, ...pillIds].forEach((e) => e.dim(false));
      vocab.set({ hl: [] });
    });
  },
};
