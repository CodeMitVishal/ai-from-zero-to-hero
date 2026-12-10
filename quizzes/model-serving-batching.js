// Quiz for lessons/model-serving-batching.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'In this lesson\'s cost model a forward pass costs 4 ms fixed plus 1 ms per request. How many ms does one pass over a batch of 8 take?',
    step: 4,
    num: 12, tol: 0,
    why: '4 + 8 × 1 = 12 ms, against 40 ms for eight separate passes of 5 ms. Per request that is 1.5 ms instead of 5 ms.',
  },
  {
    q: 'Requests here are served one at a time. Why does the wait keep growing?',
    show: 3, step: 3,
    a: 'They arrive faster than one 5 ms pass, so a queue builds',
    wrong: ['Each pass gets slower as the GPU warms up', 'Each request waits for a batch to fill first', 'The server reloads the model for every request'],
    why: 'Every request gets its own 5 ms forward pass, but they arrive faster than that. The queue grows, and the last request finishes at 100 ms.',
  },
  {
    q: 'With dynamic batching, when does the server close a batch and run it?',
    step: 6,
    a: 'When it is full or its oldest request has waited the maximum time',
    wrong: ['Only once the maximum batch size has been reached', 'When the GPU memory has been completely filled', 'At a fixed interval chosen by each client'],
    why: 'A batch closes at a maximum size or a maximum wait measured from the oldest request, whichever comes first.',
  },
  {
    q: 'This step compares latency before and after batching using p50 and p95. Why not just report the mean?',
    show: 7, step: 7,
    a: 'A mean hides the slow tail that users notice',
    wrong: ['A mean cannot be computed for a queue', 'Percentiles also measure throughput', 'A mean always overstates latency'],
    why: 'Latency is a distribution. A fine average can still be slow for one user in twenty, which p95 shows: here it fell from 53 to 12 ms.',
  },
  {
    q: 'A shop needs a score for every customer each night. Which approach fits best?',
    step: 1,
    a: 'Batch prediction on a schedule, stored for later lookup',
    wrong: ['Online prediction with a long dynamic batching wait', 'A model server per customer behind a load balancer', 'Online prediction with replicas scaled up from zero'],
    why: 'If inputs are known ahead of time, batch prediction is cheaper and has no latency problem. Online serving is for inputs that are not known in advance.',
  },
];
