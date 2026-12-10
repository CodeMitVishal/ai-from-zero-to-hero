// Quiz for lessons/pretraining-to-posttraining.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Asked a question, why does this model mostly continue with another question?',
    show: 4, step: 4,
    a: 'It is a base model that continues text like its corpus',
    wrong: ['Its fine-tuning data was full of curt replies', 'Preference alignment pushed it away from answers', 'Its weights are still random, as at the start'],
    why: 'After pretraining the model writes what usually follows a question on a web page: another question (0.50) or a forum sign-off (0.28). A base model continues documents.',
  },
  {
    q: '40% of the fine-tuning demonstrations were curt. What probability does "curt answer" get after this stage?',
    show: 6, step: 6,
    num: 0.39, tol: 0.005,
    why: 'Supervised fine-tuning rewards copying the demonstrations, flaws included. "Curt answer" gets 0.39, close to the 40% share in the data.',
  },
  {
    q: 'Which training stage turns a document continuer into a model that answers in turns?',
    step: 5,
    a: 'Supervised fine-tuning on templated conversations',
    wrong: ['Pretraining on a larger body of raw text', 'Prompting with a chat template at inference', 'Retrieval of example conversations at inference'],
    why: 'SFT uses the same next-token loss on curated conversations written through a chat template with role markers. Prompting and retrieval change the input, never the weights.',
  },
  {
    q: 'What does DPO leave out compared with RLHF?',
    step: 9,
    a: 'The separate reward model',
    wrong: ['The human preference judgements', 'The frozen reference copy', 'The pair of chosen and rejected replies'],
    why: 'RLHF trains a reward model on human rankings and then uses reinforcement learning. DPO works directly on (prompt, chosen, rejected) triples against a frozen reference copy.',
  },
  {
    q: 'A deployed model learns from your conversations by updating its weights.',
    step: 10,
    a: false,
    why: 'Its weights are fixed at inference time. Only the training stages change the model; apparent memory is the application re-sending earlier text.',
  },
];
