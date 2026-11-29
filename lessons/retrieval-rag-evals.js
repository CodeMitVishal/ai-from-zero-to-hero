// Retrieval metrics (recall@k, precision@k, reciprocal rank, nDCG@k) and faithfulness,
// all computed from one ranked list of 8 chunks with 3 labelled relevant.
const DOCS = {
  timing: { label: 'refund timing', rel: true },
  policy: { label: 'refund policy', rel: true },
  window: { label: 'returns window', rel: true },
  delivery: { label: 'delivery times', rel: false },
  zones: { label: 'shipping zones', rel: false },
  privacy: { label: 'privacy notice', rel: false },
  careers: { label: 'careers page', rel: false },
  press: { label: 'press release', rel: false },
};
const RANKINGS = {
  'Embedding search only': ['delivery', 'policy', 'zones', 'privacy', 'timing', 'careers', 'window', 'press'],
  'Hybrid search + reranker': ['timing', 'policy', 'delivery', 'window', 'zones', 'privacy', 'careers', 'press'],
};
// The generated answer, split into claims. `needs` is the chunk that would support the claim.
const CLAIMS = [
  { text: 'Refunds arrive within 5 to 7 days.', needs: 'timing' },
  { text: 'Items can be returned for 30 days.', needs: 'window' },
  { text: 'Refunds are paid as store credit.', needs: null },
];
const N = 8;

export default {
  id: 'retrieval-rag-evals',
  title: 'Retrieval and RAG metrics',
  tagline: 'Score the search and the answer separately: recall@k, precision@k, MRR and nDCG for one, faithfulness for the other.',

  mechanism: [
    {
      h: 'Two halves, two kinds of failure',
      p: [
        'A RAG system first retrieves chunks, then generates an answer from them. A bad answer can come from either half: the right text never reached the prompt, or it did and the model ignored or distorted it. One end-to-end score cannot tell you which.',
        'So each half gets its own metrics. Retrieval is scored against human labels of which chunks are relevant to each query. Generation is scored against the context it was actually given.',
      ],
    },
    {
      h: 'Counting what made the cut',
      p: [
        'Only the top k results are passed on, so the basic metrics count relevant items inside that cut. Recall@k asks how much of the relevant material was found. Precision@k asks how much of what was passed on is relevant.',
        'Recall is the one to check first. If the chunk holding the answer is not in the top k, no prompt can recover it. Raising k raises recall and usually lowers precision, and every extra chunk costs tokens.',
      ],
      formula: 'recall@k = relevant in top k ÷ all relevant          precision@k = relevant in top k ÷ k',
    },
    {
      h: 'Rewarding the right order',
      p: [
        'Recall and precision ignore order inside the top k. Two rank-aware metrics fix that. The reciprocal rank is 1 divided by the position of the first relevant result; its mean over many queries is MRR.',
        'nDCG gives every relevant result a gain that shrinks with its position, 1 ÷ log₂(rank + 1), and adds them up (DCG). Dividing by the DCG of a perfect ordering gives a value between 0 and 1 that can be compared across queries. With graded labels the 1 is replaced by the relevance grade.',
        'That is the variant shown here and the one most tools compute: linear gain with a log₂(rank + 1) discount. The original 2002 definition divides by log₂(rank) and leaves the first ranks undiscounted, and another common variant uses a gain of 2^grade − 1. With pass or fail labels both gain choices give the same number.',
      ],
      formula: 'DCG@k = Σᵢ relᵢ ÷ log₂(i + 1)          nDCG@k = DCG@k ÷ ideal DCG@k',
    },
    {
      h: 'Grading the answer against its context',
      p: [
        'Faithfulness, also called groundedness, splits the answer into individual claims and checks whether each one is supported by the retrieved context. The score is supported claims divided by all claims.',
        'Two companions complete the picture: answer relevance (does the answer address the question?) and correctness against a reference answer. All three are usually computed by an LLM judge, so they inherit the judge\'s error and need the same calibration against human labels as any other model-graded metric.',
      ],
      formula: 'faithfulness = claims supported by the context ÷ all claims',
    },
  ],

  toolsNote: 'Ranking metrics are plain arithmetic over labels. The generation metrics are prompts to a judge model wrapped in a library.',
  tools: [
    { name: 'ranx · pytrec_eval', kind: 'library', note: 'Take relevance labels (qrels) and ranked results (a run) and compute recall@k, MRR, nDCG and the rest. pytrec_eval wraps the standard trec_eval program.' },
    { name: 'Ragas', kind: 'library', note: 'Faithfulness is computed by having an LLM break the answer into statements and judge each against the retrieved context. Also offers context precision and context recall.' },
    { name: 'TruLens', kind: 'library', note: 'Scores a "RAG triad" with judge prompts: context relevance, groundedness and answer relevance, attached to each trace.' },
    { name: 'DeepEval', kind: 'library', note: 'Pytest-style test cases with LLM-judged RAG metrics such as faithfulness and contextual recall, each with a pass threshold.' },
    { name: 'Arize Phoenix', kind: 'observability', note: 'Open-source tracing that records the retrieved chunks for every request and runs relevance and hallucination evaluators over them.' },
    { name: 'MTEB · BEIR', kind: 'benchmark', note: 'Public retrieval benchmarks, reported mainly as nDCG@10. Useful for shortlisting an embedding model, not for predicting results on your corpus.' },
  ],

  pipeline: {
    stages: ['Labelled queries', 'Retrieve top-k', 'Score ranking', 'Generate answer', 'Score answer', 'Diagnose'],
    active: 2,
    note: 'Retrieval metrics need only the retriever and the labels, so they are cheap to run on every index or chunking change. Generation metrics run afterwards on the full pipeline.',
  },

  pitfalls: [
    'Tuning prompts when recall@k is low. If the right chunk is not retrieved, nothing downstream can fix the answer.',
    'Treating faithfulness as correctness. An answer can follow the context exactly and still be wrong because the retrieved document was wrong or out of date.',
    'Forgetting that faithfulness and answer relevance are LLM-judge metrics. Check the judge against human labels before reading small differences.',
    'Choosing an embedding model by leaderboard rank alone. Benchmark results do not transfer automatically to your documents and queries.',
  ],

  takeaways: [
    'Evaluate retrieval and generation separately so you know which half to fix.',
    'Recall@k and precision@k count relevant chunks in the cut; MRR and nDCG also reward putting them near the top.',
    'Faithfulness is supported claims over all claims, measured against the retrieved context.',
    'Check recall first: an answer cannot use a chunk that was never retrieved.',
  ],

  sources: [
    { title: 'Es et al., "RAGAS: Automated Evaluation of Retrieval Augmented Generation" (2023)', url: 'https://arxiv.org/abs/2309.15217' },
    { title: 'Järvelin & Kekäläinen, "Cumulated gain-based evaluation of IR techniques" (2002)', url: 'https://doi.org/10.1145/582415.582418' },
    { title: 'Manning, Raghavan, Schütze, "Introduction to Information Retrieval" (2008), ch. 8: Evaluation in information retrieval', url: 'https://www.cambridge.org/highereducation/books/introduction-to-information-retrieval/669D108D20F556C5C30957D63B5AB65C' },
    { title: 'Thakur et al., "BEIR: A Heterogenous Benchmark for Zero-shot Evaluation of Information Retrieval Models" (2021)', url: 'https://arxiv.org/abs/2104.08663' },
    { title: 'Anthropic: Contextual Retrieval (reports retrieval failure rate at top 20)', url: 'https://www.anthropic.com/news/contextual-retrieval' },
  ],

  build(s) {
    const { u } = s;
    const which = s.select('retriever', { label: 'Retriever', options: Object.keys(RANKINGS), value: 'Embedding search only' });
    const k = s.slider('k', { label: 'Chunks passed on (k)', min: 1, max: N, step: 1, value: 5 });

    // ---- the real arithmetic
    const ranked = RANKINGS[which];
    const rel = ranked.map((id) => (DOCS[id].rel ? 1 : 0));
    const totalRel = u.sum(rel);
    const relIn = u.sum(rel.slice(0, k));
    const recall = relIn / totalRel;
    const precision = relIn / k;
    const first = rel.indexOf(1) + 1;
    const rr = 1 / first;
    const disc = u.range(N, (i) => 1 / Math.log2(i + 2));
    const gains = rel.map((r, i) => r * disc[i]);
    const dcgTerms = gains.slice(0, k).filter((g) => g > 0);
    const idealTerms = disc.slice(0, Math.min(k, totalRel));
    const dcg = u.sum(dcgTerms);
    const idcg = u.sum(idealTerms);
    const ndcg = dcg / idcg;
    const supported = CLAIMS.map((c) => c.needs != null && ranked.indexOf(c.needs) < k);
    const nSup = supported.filter(Boolean).length;
    const faith = nSup / CLAIMS.length;
    const f2 = (v) => v.toFixed(2);

    // ---- left: the ranked list
    const ys = u.range(N, (i) => 108 + 48 * i);
    s.box({ x: 180, y: 38, w: 320, h: 36, label: 'Query: “How long do refunds take?”', size: 14, tone: 'amber' });
    const cut = s.frame({ x: 170, y: (64 + ys[k - 1] + 27) / 2, w: 280, h: ys[k - 1] + 27 - 64, label: `top k = ${k} · sent to the model`, tone: 'amber', opacity: 0 });
    ys.forEach((y, i) => s.text({ x: 52, y, text: String(i + 1), size: 15, mono: true, tone: 'muted' }));
    const chunks = ranked.map((id, i) => s.box({ x: 190, y: ys[i], w: 220, h: 38, label: DOCS[id].label, size: 15, tone: 'ink' }));
    const gainM = s.matrix({ x: 345, y: 276, cell: 38, gap: 10, values: gains.map((g) => [g]), range: [0, 1], showValues: true, digits: 2, tone: 'green', title: 'gain', opacity: 0 });
    const legend = s.text({ x: 170, y: 506, text: 'green = labelled relevant by a person', size: 13.5, tone: 'green', opacity: 0 });

    // ---- right: one bar per metric, a line of arithmetic, then the answer's claims
    const RX = 695;
    const intro = s.text({ x: RX, y: 270, text: 'Retrieval and generation fail differently.\nScore each half on its own.', size: 22, tone: 'muted' });
    const metric = (y, title, tone) => s.bars({ x: RX, y, w: 560, h: 58, horizontal: true, labelW: 6, labels: [''], values: [0], max: 1, tone, title, opacity: 0 });
    const bRecall = metric(104, `recall@${k} · how much of the relevant text was found`, 'blue');
    const bPrec = metric(174, `precision@${k} · how much of the context is relevant`, 'blue');
    const bRR = metric(244, 'reciprocal rank · first relevant chunk, over the full ranking', 'violet');
    const bNdcg = metric(314, `nDCG@${k} · relevant chunks, weighted by position`, 'violet');
    const bFaith = metric(376, 'faithfulness · claims supported by the retrieved context', 'teal');
    const calc = s.text({ x: RX, y: 430, text: '', size: 19, mono: true, tone: 'ink', opacity: 0 });
    const ansLabel = s.text({ x: RX, y: 76, text: 'The generated answer, split into claims', size: 15, tone: 'muted', opacity: 0 });
    const claims = CLAIMS.map((c, i) => s.box({
      x: 740, y: 136 + 76 * i, w: 440, h: 60, label: c.text, tone: supported[i] ? 'green' : 'rose',
      sub: supported[i] ? `supported by “${DOCS[c.needs].label}”` : c.needs ? `“${DOCS[c.needs].label}” was not in the top ${k}` : 'no chunk says this', opacity: 0,
    }));
    const links = CLAIMS.map((c, i) => s.arrow({
      from: chunks[Math.max(0, ranked.indexOf(c.needs))], to: claims[i], fromSide: 'right', toSide: 'left', tone: 'green', width: 2.5, opacity: 0, progress: 0,
    }));
    const retrievalBars = [bRecall, bPrec, bRR, bNdcg];

    s.step('Two halves to score', 'A RAG answer can fail because retrieval missed the right text, or because the model misused it. Score the halves separately. Retrieval first: one query and the 8 chunks the retriever ranked highest.', () => {});

    s.step('Label what is relevant', `A person marks which chunks really help answer this query: ${totalRel} of the 8. These labels are the ground truth that every retrieval metric compares the ranking against.`, () => {
      chunks.forEach((c, i) => { if (rel[i]) c.tone('green'); });
      legend.show();
    });

    s.step('Cut at k', `Only the top k = ${k} chunk${k > 1 ? 's go' : ' goes'} into the prompt. ${relIn} of the ${totalRel} relevant chunks made the cut. For the model, anything below the line does not exist.`, () => {
      cut.show();
      chunks.forEach((c, i) => { if (i >= k) c.set({ opacity: 0.4 }); });
      intro.hide();
    });

    s.step('Recall@k', `Recall@${k} = relevant chunks in the top ${k} ÷ all relevant chunks = ${relIn} ÷ ${totalRel} = ${f2(recall)}. Check this number first: a chunk that was not retrieved cannot be used.`, () => {
      bRecall.set({ opacity: 1, values: [recall] });
      calc.set({ opacity: 1, text: `recall@${k} = ${relIn} / ${totalRel} = ${f2(recall)}` });
    });

    s.step('Precision@k', `Precision@${k} = relevant chunks in the top ${k} ÷ ${k} = ${relIn} ÷ ${k} = ${f2(precision)}. Low precision means the prompt is padded with off-topic text that costs tokens and can distract the model.`, () => {
      bPrec.set({ opacity: 1, values: [precision] });
      calc.set({ text: `precision@${k} = ${relIn} / ${k} = ${f2(precision)}` });
    });

    s.step('Reciprocal rank', `Over the full ranking, not only the top ${k}, the first relevant chunk sits at rank ${first}, so the reciprocal rank is 1 ÷ ${first} = ${f2(rr)}. Averaged over many queries this becomes MRR: how far down the list the first useful hit usually is.`, () => {
      bRR.set({ opacity: 1, values: [rr] });
      chunks[first - 1].glow();
      calc.set({ text: `reciprocal rank = 1 / ${first} = ${f2(rr)}` });
    });

    s.step('nDCG@k', `Each relevant chunk earns 1 ÷ log₂(rank + 1), so higher ranks earn more. Add up the top ${k} to get DCG, then divide by the DCG of a perfect ordering: ${f2(dcg)} ÷ ${f2(idcg)} = ${f2(ndcg)}.`, () => {
      chunks[first - 1].glow(false);
      gainM.set({ opacity: 1, hl: u.range(k, (i) => [i, 0]) });
      bNdcg.set({ opacity: 1, values: [ndcg] });
      calc.set({ y: 440, text: `DCG@${k}   = ${dcgTerms.length ? dcgTerms.map(f2).join(' + ') : '0'}${dcgTerms.length > 1 ? ` = ${f2(dcg)}` : ''}\nideal   = ${idealTerms.map(f2).join(' + ')}${idealTerms.length > 1 ? ` = ${f2(idcg)}` : ''}\nnDCG@${k}  = ${f2(dcg)} / ${f2(idcg)} = ${f2(ndcg)}` });
    });

    s.step('Now grade the answer', `The generator saw only the top ${k} chunk${k > 1 ? 's' : ''}. Split its answer into claims and check each one against that context: ${nSup} of ${CLAIMS.length} ${nSup === 1 ? 'is' : 'are'} supported by a retrieved chunk.`, () => {
      s.hide(retrievalBars, gainM, calc);
      s.show(ansLabel, claims);
      links.forEach((l, i) => { if (supported[i]) l.set({ opacity: 1, progress: 1 }); });
    });

    s.step('Faithfulness', `Faithfulness = supported claims ÷ all claims = ${nSup} ÷ ${CLAIMS.length} = ${f2(faith)}. It measures whether the answer sticks to its context, not whether it is true: a faithful answer built on a wrong document is still wrong.`, () => {
      bFaith.set({ opacity: 1, values: [faith] });
      calc.set({ opacity: 1, y: 440, text: `faithfulness = ${nSup} / ${CLAIMS.length} = ${f2(faith)}` });
    });

    s.step('Diagnose by halves', 'Low recall: work on chunking, embeddings or search. Good recall but low faithfulness: work on the prompt or the model. With both sets of numbers you know which half to fix.', () => {
      s.hide(ansLabel, claims, links);
      s.show(retrievalBars);
      bFaith.set({ y: 400 });
      calc.set({ y: 478, size: 15.5, text: `retrieval: recall ${f2(recall)} · precision ${f2(precision)} · RR ${f2(rr)} · nDCG ${f2(ndcg)}\ngeneration: faithfulness ${f2(faith)}` });
    });
  },
};
