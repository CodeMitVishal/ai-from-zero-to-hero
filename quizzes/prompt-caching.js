// Quiz for lessons/prompt-caching.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'A second request arrives, identical to request 1 up to the question. Which part of it has to be processed as usual?',
    show: 4, step: 6,
    a: 'Only the 200 tokens after the matching prefix',
    wrong: ['All 2,000 tokens, since it is a new request', 'Only the tool definitions at the top', 'None of it: the stored answer is returned'],
    why: 'The longest exactly matching prefix, 1,800 tokens, is loaded from the cache. Only the other 200 are processed, so the first token of the answer also arrives sooner.',
  },
  {
    q: 'Request 2 reads 1,800 cached tokens at 0.1× the input price and processes 200 new tokens at 1×. What does it cost, in units?',
    step: 7,
    num: 380,
    why: '1,800 × 0.1 + 200 × 1 = 180 + 200 = 380 units, against 2,000 without caching. Request 1 paid 2,450 because it wrote the prefix at 1.25×.',
  },
  {
    q: 'Suppose a timestamp were added at the very top of this prompt. What would happen to caching?',
    show: 9, step: 9,
    a: 'The prefix changes every time, so nothing after it is read from the cache',
    wrong: ['Only the timestamp itself would be recomputed', 'The cached answer would come back with a new time', 'Everything except the system prompt would still match'],
    why: 'A token\'s state depends on every token before it, so matching stops at the first difference. Put per-request content such as the time at the end of the prompt.',
  },
  {
    q: 'How does prompt caching differ from a response cache such as GPTCache?',
    step: 9,
    a: 'It reuses computed prompt state; the answer is still generated fresh',
    wrong: ['It returns a stored answer when a question is similar', 'It caches answers but only for identical questions', 'It skips the model call when the prefix matches'],
    why: 'Prompt caching never returns a stored answer and never changes the output, only how much of the prompt must be processed. A response cache returns a whole stored answer without a model call.',
  },
  {
    q: 'Which inference server hashes KV-cache blocks by the tokens leading up to them, so any request sharing a prefix reuses them?',
    step: 5,
    a: 'vLLM',
    wrong: ['llama.cpp', 'GPTCache · Redis', 'Gemini context caching'],
    why: 'vLLM does automatic prefix caching with hashed blocks. llama.cpp keeps the previous prompt\'s KV cache in a slot, GPTCache stores whole answers, and Gemini is a hosted API feature.',
  },
];
