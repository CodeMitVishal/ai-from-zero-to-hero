// Quiz for lessons/agentic-workflow-patterns.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'What is the first call in this pattern doing?',
    show: 3, step: 3,
    a: 'Only classifying the input, so code can send it on',
    wrong: ['Splitting the task into subtasks at run time', 'Judging a draft against stated criteria', 'Answering while a second call checks the answer'],
    why: 'This is routing. The first call classifies the input and code sends it to the prompt or model built for that kind, so a bug ticket never touches the refund prompt: 2 calls per input.',
  },
  {
    q: 'These 3 calls run at the same time. Compared with a single call, what do they cost and how long do they take?',
    show: 4, step: 4,
    a: 'The cost of 3 calls, the wait of about one',
    wrong: ['The cost and the wait of one call', 'The cost of one call, the wait of three', 'The cost and the wait of three calls'],
    why: 'Independent calls can run together, so n parallel calls finish in about the time of one while still costing n calls. Calls that depend on each other add up their latencies.',
  },
  {
    q: 'An orchestrator splits a task into 3 pieces, workers handle them, and a final call combines the results. How many model calls is that?',
    step: 5,
    num: 5,
    why: 'One lead call, 3 workers and one combining call: 1 + 3 + 1 = 5, the n + 2 of the formula. The orchestrator waits 3 calls long, since the workers run in parallel.',
  },
  {
    q: 'What is the difference between a workflow and an agent?',
    step: 9,
    a: 'In a workflow code fixes the path; in an agent the model chooses it',
    wrong: ['A workflow uses one model call; an agent uses several', 'A workflow has no tools; an agent always has tools', 'A workflow runs in parallel; an agent runs in sequence'],
    why: 'In a workflow the calls, their order and the checks between them are written in code. An agent runs in a loop and picks its next action from what it has seen, capped by a step budget.',
  },
  {
    q: 'A team designs a new feature as a multi-agent system from day one. What does the lesson advise instead?',
    step: 10,
    a: 'Start with one call and add structure only when evaluations show the need',
    wrong: ['Start with an agent and remove calls once it works', 'Use a framework so the prompts are hidden', 'Run several agents in parallel and vote on them'],
    why: 'Multi-agent systems multiply token cost and add failure modes. Start with a single call, add a workflow when one call demonstrably fails, and use an agent only when the path cannot be fixed.',
  },
];
