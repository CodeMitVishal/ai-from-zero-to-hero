// The looping scene on the home page: one trip from text to the next token.
// Content stays above y≈400 because a glass caption overlays the bottom.
export default function build(s) {
  const words = ['The', 'cat', 'sat', 'on', 'the', 'mat'];
  const ids = [464, 3797, 3332, 319, 262, 2603];
  const rand = s.u.rng(11);

  const toks = s.tokens(words, { x: 500, y: 58, gap: 14, size: 15, opacity: 0 });
  const idText = toks.map((t, i) => s.text({ x: t.x, y: 96, text: String(ids[i]), mono: true, size: 12, tone: 'muted', opacity: 0 }));
  const vecs = toks.map((t) => s.matrix({ x: t.x, y: 166, cell: 15, gap: 3, values: s.u.range(4, () => [rand()]), tone: 'blue', opacity: 0 }));
  const block = s.box({ x: 500, y: 262, w: 560, h: 50, label: 'Transformer layers', sub: 'attention + MLP, repeated', tone: 'violet', opacity: 0 });
  const flows = vecs.slice(0, 5).map((v) => s.arrow({ from: v, to: { x: v.x, y: 232 }, tone: 'violet', width: 1.6, opacity: 0, progress: 0 }));
  const links = [[4, 1], [4, 2], [3, 2]].map(([a, b]) => s.arrow({ from: toks[a], to: toks[b], fromSide: 'top', toSide: 'top', bend: 26, tone: 'amber', width: 1.6, opacity: 0, progress: 0 }));
  const logits = [3.1, 1.9, 1.5, 0.2];
  const probs = s.u.softmax(logits);
  const bars = s.bars({ x: 500, y: 352, w: 440, h: 104, horizontal: true, labels: ['mat', 'floor', 'sofa', 'moon'], values: [0, 0, 0, 0], max: 1, labelW: 70, opacity: 0, tone: 'teal' });
  const down = s.arrow({ from: block, to: bars, tone: 'teal', width: 1.6, opacity: 0, progress: 0 });

  const first5 = toks.slice(0, 5);

  s.step('Text in', 'A prompt arrives as plain text.', () => {
    s.show(first5);
  });
  s.step('Tokens', 'It is cut into tokens, and each token becomes an integer id.', () => {
    s.show(idText.slice(0, 5));
    first5.forEach((t) => t.tone('blue'));
  });
  s.step('Embeddings', 'Each id looks up a learned vector: its embedding.', () => {
    s.show(vecs.slice(0, 5));
  });
  s.step('Attention', 'Layer by layer, every token pulls in context from the others.', () => {
    block.show();
    flows.forEach((f) => f.set({ opacity: 1, progress: 1 }));
    links.forEach((l) => l.set({ opacity: 1, progress: 1 }));
  });
  s.step('Probabilities', 'The last position scores every token in the vocabulary.', () => {
    links.forEach((l) => l.set({ opacity: 0.25 }));
    down.set({ opacity: 1, progress: 1 });
    bars.set({ opacity: 1, values: probs });
  });
  s.step('Next token', 'One token is sampled, appended to the text, and the loop runs again.', () => {
    bars.set({ hl: 0 });
    toks[5].set({ opacity: 1, tone: 'amber' }).pulse();
    idText[5].show();
  });
}
