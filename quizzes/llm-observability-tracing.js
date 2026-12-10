// Quiz for lessons/llm-observability-tracing.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Why does the longest span in this waterfall take so long?',
    show: 3, step: 3,
    a: 'The answer is generated token by token',
    wrong: ['The vector search scans the whole index', 'The two guardrail checks run one after another', 'The trace store is written before the answer'],
    why: 'The span "llm: write answer" takes 2619 ms, 62% of the request, because the model generates its answer one token at a time.',
  },
  {
    q: 'The two model calls in a request cost $0.0051 and $0.0074. What does the root span report as the cost of the request, in $?',
    step: 5,
    num: 0.0125, tol: 0.00005,
    why: 'Costs roll up the tree: the root span sums its children, 0.0051 + 0.0074 = $0.0125.',
  },
  {
    q: 'Requests got slower after a prompt change. What do the traces grouped here say caused it?',
    show: 7, step: 7,
    a: 'The new prompt makes the model write far more output tokens',
    wrong: ['The new prompt sends the request to a slower model', 'The new prompt retrieves twice as many chunks', 'The new prompt adds an extra guardrail check'],
    why: 'v8 asks for step-by-step explanations, so it writes 420 output tokens where v7 wrote 160, and takes 7.9 s instead of 4.2 s. The version on each trace makes this visible.',
  },
  {
    q: 'Latency and error rate dashboards are all green. Why can users still be getting wrong answers?',
    step: 8,
    a: 'A confident wrong answer still returns HTTP 200',
    wrong: ['Error rates are only measured once a day', 'Latency is averaged over every prompt version', 'Spans are only recorded for the final model call'],
    why: 'Classic monitoring stays green for a wrong answer. Quality needs its own scores, from automatic graders, user feedback or reviewers on a sample of traces.',
  },
  {
    q: 'What happens to a production trace that a grader flags as wrong?',
    step: 9,
    a: 'It becomes a new case in the offline eval set',
    wrong: ['It is deleted under the retention policy', 'It is used to retrain the model overnight', 'It is hidden from the dashboards'],
    why: 'The flagged trace, with its exact inputs, joins the offline eval set, so the next prompt or model change has to pass it before shipping.',
  },
];
