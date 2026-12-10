// Quiz for lessons/chunking.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Why does neither of these two chunks answer "how long does my refund take"?',
    show: 3, step: 3,
    a: 'The fixed-size cut split the answering sentence in two',
    wrong: ['The chunks are too large to embed', 'The overlap duplicated the sentence', 'The heading was stored as metadata only'],
    why: 'A fixed-size splitter is blind to the text. The cut at token 80 left "refund" in one chunk and "5 to 7 days" in the next, so neither half carries the full answer.',
  },
  {
    q: 'A 240-token page is split with chunk size N = 80 and overlap M = 20. How many chunks does it give?',
    step: 4,
    num: 4,
    why: 'chunks = ⌈(L − M) / (N − M)⌉ = ⌈(240 − 20) / (80 − 20)⌉ = ⌈220 / 60⌉ = ⌈3.67⌉ = 4. That is why 300 tokens are stored for a 240-token page.',
  },
  {
    q: 'The line shows the similarity of each sentence with the next. Where does a semantic splitter start a new chunk?',
    show: 7, step: 8,
    a: 'Where similarity dips below the threshold, a change of topic',
    wrong: ['At every heading, whatever the similarity', 'Every 80 tokens, whatever the topic', 'Where similarity is highest, to keep pairs apart'],
    why: 'Similarity stays near 1 inside a topic. With a threshold of 0.8 the dips at 0.56 and 0.45 become cuts, giving 3 chunks. Size is not controlled, so real splitters add a maximum.',
  },
  {
    q: 'A team stores only the chunk text and its vector. What do they lose?',
    step: 9,
    a: 'The ability to cite, filter by section and enforce access',
    wrong: ['The ability to embed the chunks at all', 'The overlap between neighbouring chunks', 'The cosine similarity between neighbours'],
    why: 'Source, section, position and access rights travel with each chunk. Without them the system cannot cite a chunk, filter by section or hide it from users who may not read it.',
  },
  {
    q: 'Your PDFs have tables and a complex reading order. Which tool converts them into structure, using layout models, before any splitting?',
    step: 1,
    a: 'Docling',
    wrong: ['Chonkie', 'LangChain text splitters', 'LlamaIndex node parsers'],
    why: 'Docling uses layout and table-structure models so headings, reading order and tables survive. Chonkie, LangChain splitters and LlamaIndex node parsers are splitters: they cut text into chunks, without layout models.',
  },
];
