// Quiz for lessons/sampling-strategies.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Lowering the temperature makes a model\'s answers more correct.',
    step: 10,
    a: false,
    why: 'Temperature only rescales the logits. Lower values make the output more predictable, not more correct. Sampling settings change how the model\'s beliefs are used, never the beliefs.',
  },
  {
    q: 'Why does "mat" gain probability in this step?',
    show: 3, step: 3,
    a: 'Dividing by a T below 1 widens the gaps between logits',
    wrong: ['Temperature raised the logit of the top token only', 'The tail tokens were cut and their share handed out', 'A penalty lowered the logits of the other tokens'],
    why: 'Every logit is divided by T = 0.7 before softmax. The gaps grow, so the distribution sharpens: "mat" goes from 45% to 58% and "piano" falls from 0.8% to 0.2%.',
  },
  {
    q: 'With p = 0.9, how many tokens survive top-p in this example?',
    show: 6, step: 6,
    num: 3, tol: 0,
    why: 'Top-p sorts tokens by probability and keeps the smallest set whose total reaches p = 0.9. Here that takes 3 tokens, which are then rescaled to sum to 1.',
  },
  {
    q: 'How does top-p behave differently from top-k?',
    step: 6,
    a: 'It keeps few tokens when confident and many when unsure',
    wrong: ['It keeps the same number of tokens at every step', 'It changes the ranking of the tokens it keeps', 'It skips rescaling the tokens that survive'],
    why: 'Top-k always keeps a fixed number. Top-p keeps the smallest set reaching probability p, so its size adapts to the model\'s confidence. Both rescale the survivors to sum to 1.',
  },
  {
    q: 'You use the same temperature and top-p in Hugging Face and in llama.cpp. Why can the distributions differ?',
    step: 10,
    a: 'The two apply temperature and truncation in a different order',
    wrong: ['llama.cpp ignores temperature whenever top-p is set', 'Hugging Face changes the model weights while sampling', 'llama.cpp divides the probabilities, not the logits'],
    why: 'Hugging Face applies temperature, then top-k, then top-p. llama.cpp\'s default chain applies temperature after truncation, so the same numbers can give different distributions.',
  },
];
