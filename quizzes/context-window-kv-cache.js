// Quiz for lessons/context-window-kv-cache.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Filling this window took 5 passes. With the KV cache, how many comparisons did that take in total?',
    show: 7, step: 7,
    num: 28, tol: 0,
    why: 'With the cache each pass only runs the newest token against the stored rows: 28 comparisons in total, against 80 when everything is recomputed. The gap widens with length.',
  },
  {
    q: 'Why can the keys and values kept in this step be reused safely?',
    show: 5, step: 5,
    a: 'A causal mask stops earlier tokens from seeing later ones',
    wrong: ['Old tokens are compressed into one summary vector', 'Earlier tokens are dropped once the window is full', 'Each new token recomputes and overwrites them'],
    why: 'Under a causal mask, adding a token at the end cannot change anything computed for earlier tokens. Their keys and values stay exactly the same, so they are stored and reused.',
  },
  {
    q: 'Suppose the prompt in this picture filled 7 of the 8 slots. What would happen to the answer?',
    show: 2, step: 2,
    a: 'Almost no room would be left for it',
    wrong: ['It would get its own separate budget', 'The cache would grow the window to fit it', 'It would be generated faster than usual'],
    why: 'Input and output share one window. A 3-token prompt leaves room for 5 output tokens; a longer prompt leaves less, and nothing more can be produced once the window is full.',
  },
  {
    q: 'Which phase of serving sets the time to first token?',
    step: 9,
    a: 'Prefill, which reads the whole prompt in one parallel pass',
    wrong: ['Decode, which produces one token per pass', 'Eviction, which runs once the window is full', 'The stop check at the end of every step'],
    why: 'Prefill processes the prompt in parallel and fills the cache, which sets the time to first token. Decode then produces one token per pass, which sets tokens per second.',
  },
  {
    q: 'Why does putting a timestamp at the top of every prompt defeat prompt caching?',
    step: 10,
    a: 'The cached prefix must be identical from the first token',
    wrong: ['Timestamps take more tokens than the window allows', 'The cache only stores the last tokens of a prompt', 'Cached prompts must stay in the order they arrived'],
    why: 'Prompt caching keeps the computed state for an identical prompt prefix. A change at the very start breaks the match, so put stable content first.',
  },
];
