// Quiz for lessons/retrieval-rag-evals.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Only the top 5 chunks go into the prompt. Using the cut shown here, what is precision@5?',
    show: 3, step: 5,
    num: 0.4, tol: 0.005,
    why: 'Precision@5 = relevant chunks in the top 5 ÷ 5 = 2 ÷ 5 = 0.40. The other 3 chunks are off-topic text that costs tokens and can distract the model.',
  },
  {
    q: 'Recall@5 is low on most queries. Where should the team put its effort?',
    step: 10,
    a: 'Chunking, embeddings or search',
    wrong: ['The prompt that generates the answer', 'A larger model for generation', 'The rubric of the faithfulness judge'],
    why: 'If the chunk holding the answer is not in the top k, no prompt can recover it. Low recall points to the retrieval half; good recall with low faithfulness points to the prompt or model.',
  },
  {
    q: 'What do MRR and nDCG capture that recall@k and precision@k ignore?',
    step: 7,
    a: 'Whether relevant chunks sit near the top of the ranking',
    wrong: ['How many claims in the answer are supported', 'How many tokens the top k chunks cost', 'Whether the answer addresses the question'],
    why: 'Recall and precision only count relevant items inside the cut. Reciprocal rank uses the position of the first relevant hit, and nDCG gives each relevant result a gain that shrinks with rank.',
  },
  {
    q: 'Suppose this answer were fully faithful to its retrieved context. Could it still be wrong?',
    show: 9, step: 9,
    a: 'Yes, if the retrieved document itself was wrong',
    wrong: ['No, faithfulness of 1.0 means the answer is correct', 'No, faithful answers are checked against a reference', 'Yes, but only if recall@5 is above 0.5'],
    why: 'Faithfulness measures whether the answer sticks to its context, not whether it is true. A faithful answer built on a wrong or out-of-date document is still wrong.',
  },
  {
    q: 'Which tool computes recall@k, MRR and nDCG from relevance labels (qrels) and a ranked run, with plain arithmetic?',
    step: 4,
    a: 'ranx · pytrec_eval',
    wrong: ['Ragas', 'TruLens', 'Arize Phoenix'],
    why: 'ranx and pytrec_eval compute ranking metrics from labels and runs. Ragas and TruLens score answers with judge prompts, and Phoenix traces requests and runs evaluators over them.',
  },
];
