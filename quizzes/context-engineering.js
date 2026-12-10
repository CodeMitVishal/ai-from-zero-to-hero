// Quiz for lessons/context-engineering.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'After turn 10 the window holds 92.5k tokens, and 55k of them are tool output from more than 3 turns ago. What share is that stale output, in whole percent?',
    step: 4,
    num: 59, tol: 0.5,
    why: '55 ÷ 92.5 = 0.59, so 59% of the window is tool output the model has already acted on. That clutter makes earlier content harder to recall well before the hard limit.',
  },
  {
    q: 'Most of this window is stale tool output. Which cheap change lets the same 16 turns finish?',
    show: 4, step: 5,
    a: 'Replace older tool results with a short placeholder',
    wrong: ['Send the system prompt only on the first turn', 'Drop the tool definitions after turn 5', 'Merge every turn into one long message'],
    why: 'Keeping the last 3 tool results in full and clearing older ones loses little, because the model already acted on them. The run then peaks at 51.7k and the task finishes.',
  },
  {
    q: 'After compaction, the history is replaced by a summary of about 3k. How does the agent make sure decisions and exact names survive?',
    show: 6, step: 7,
    a: 'It writes them to a notes file outside the window and reads it back',
    wrong: ['It compacts more often so less is lost', 'It keeps the full history in a second window', 'It asks the user to repeat them each turn'],
    why: 'A summary is lossy. Decisions, open problems and exact names are written to a notes file outside the window and read back after each compaction.',
  },
  {
    q: 'Why should an agent clear or compact its context in batches rather than editing early text on every turn?',
    step: 5,
    a: 'Changing early text invalidates the prompt cache after it',
    wrong: ['Editing early text resets the context window size', 'The model cannot read edited text until the next session', 'Placeholders cost more tokens than the original output'],
    why: 'Changing text near the start of the prompt invalidates the prompt cache for everything after it, so frequent small edits throw away cached work on every turn.',
  },
  {
    q: 'Which framework splits memory into blocks that stay in the window and storage outside it, with tools to move information between them?',
    step: 8,
    a: 'Letta',
    wrong: ['LangGraph', 'LlamaIndex', 'OpenAI Agents SDK'],
    why: 'Letta gives the agent memory blocks plus outside storage. LangGraph makes state explicit with checkpoints, LlamaIndex supplies retrieval, and the OpenAI Agents SDK stores history in sessions.',
  },
];
