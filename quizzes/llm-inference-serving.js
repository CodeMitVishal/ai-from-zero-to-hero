// Quiz for lessons/llm-inference-serving.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'What makes up time to first token (TTFT)?',
    step: 3,
    a: 'Queueing plus prefill of the prompt',
    wrong: ['Prefill plus every decode step', 'Only the decode steps after prefill', 'Output tokens divided by tokens per second'],
    why: 'TTFT is the queue wait plus prefill, and grows with prompt length. Total latency is roughly TTFT plus output tokens divided by tokens per second.',
  },
  {
    q: 'In this step, what happens the moment one of the sequences ends?',
    show: 6, step: 6,
    a: 'The next waiting request takes its slot and prefills',
    wrong: ['The slot idles until the longest sequence ends', 'All sequences restart with a fresh prefill', 'Its KV cache is handed to the next request'],
    why: 'Continuous batching decides at every decode step. The waiting request prefills in the freed slot while the other sequences carry on decoding in the same pass.',
  },
  {
    q: 'In the six-request example, static batching gave a mean wait for a first token of 5 steps. What did continuous batching bring it down to, in steps?',
    step: 7,
    num: 3.2, tol: 0.05,
    why: 'Same model, same GPU, only the scheduling changed: the mean wait fell from 5 to 3.2 steps, and everything finished at step 11 instead of 14.',
  },
  {
    q: 'Streaming tokens to the client makes the last token of the answer arrive sooner.',
    step: 8,
    a: false,
    why: 'Generation takes just as long. Streaming only changes when the user can start reading, after the first token instead of after the last.',
  },
  {
    q: 'What limits this GPU to the number of slots shown here?',
    show: 9, step: 9,
    a: 'Memory for the weights plus every active sequence\'s KV cache',
    wrong: ['The size of the model weights alone', 'The number of clients that stream tokens', 'The speed of tokenising each prompt'],
    why: 'Each active sequence keeps a KV cache of keys and values for every token so far. The GPU must hold the weights plus all 3 caches at once, so memory sets the slots.',
  },
];
