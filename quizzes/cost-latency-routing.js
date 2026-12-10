// Quiz for lessons/cost-latency-routing.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Why can this part of the prompt be billed at a reduced rate?',
    show: 3, step: 3,
    a: 'It is identical on every request, so its processed form is reused',
    wrong: ['It is shorter than the retrieved context', 'It is sent through the asynchronous batch interface', 'It is written by the model as output tokens'],
    why: 'The system prompt never changes, so with prompt caching the provider reuses its processed form and bills it at a fraction, here one tenth.',
  },
  {
    q: 'At 50 tokens per second, an answer of 300 tokens follows a 0.4 s wait for the first token. What is the total time, in seconds?',
    step: 4,
    num: 6.4, tol: 0.05,
    why: '300 ÷ 50 = 6.0 s of generation, plus 0.4 s to the first token, gives 6.4 s. Output length drives the wait.',
  },
  {
    q: 'Before switching to a cheaper model to cut the bill, what should you do first?',
    step: 2,
    a: 'Compute the cost of each step of the application',
    wrong: ['Turn on streaming for every response', 'Move every request to the batch interface', 'Route all requests to the small model'],
    why: 'Optimising before measuring is a pitfall. The largest item is often a repeated system prompt or an agent loop that resends its history, not the model choice.',
  },
  {
    q: 'One kind of routing mistake here shows up on the bill. What happens with the other kind?',
    show: 7, step: 7,
    a: 'Hard requests sent to the small model get wrong answers, with no error',
    wrong: ['Hard requests raise an error and fall back to the large model', 'Hard requests sent to the small model cost more than planned', 'Hard requests wait until the router is retrained'],
    why: 'Easy requests sent to the large model are overpaid. Hard requests sent to the small model are answered wrongly with no error raised, so only evaluating the routed system reveals them.',
  },
  {
    q: 'How does a cascade differ from a router?',
    step: 6,
    a: 'It tries the small model first and escalates if a check on the answer fails',
    wrong: ['It sends every request to both models and keeps the faster answer', 'It scores each request before any model answers it', 'It retries the same request on another provider after an error'],
    why: 'A router is a cheap classifier that picks the model before answering. A cascade tries the small model first. Retrying on another provider is a gateway fallback.',
  },
];
