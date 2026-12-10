// Quiz for lessons/agent-loop.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Why does the harness send all of these messages again on this call?',
    show: 4, step: 4,
    a: 'The model keeps nothing between calls; the list is its memory',
    wrong: ['The first call failed and is being retried', 'Tools need the full list in order to run', 'The step budget requires a full resend'],
    why: 'Every pass through the loop is a fresh model call. The model knows the customer id only because that tool result is still in the message list, which is why the context grows each turn.',
  },
  {
    q: 'The model has the total, 430. Its next reply is text with no tool call. What does the harness do?',
    show: 7, step: 8,
    a: 'Ends the loop and returns the answer',
    wrong: ['Calls the model again to confirm the answer', 'Runs the add tool a second time to check', 'Keeps looping until the step budget is used'],
    why: 'A reply without a tool call is the exit condition. Here that makes four model calls, three tool calls and 9 messages in total.',
  },
  {
    q: 'Each step of a task is right 95% of the time, and one bad step ruins the task. What is the chance a 20-step task succeeds, in percent?',
    step: 11,
    num: 36, tol: 0.5,
    why: 'Success needs every step right: 0.95 to the power 20 ≈ 0.36, so about 36%. Long tasks need very reliable steps, short paths, or checks along the way.',
  },
  {
    q: 'An agent keeps calling the same failing tool again and again. What in the harness should stop it?',
    step: 9,
    a: 'A maximum number of steps, plus time and cost limits',
    wrong: ['The model stops on its own after an error', 'The tool schema rejects repeated calls', 'The context window empties itself when full'],
    why: 'Nothing forces a model to stop asking for tools. The harness caps the loop, here at 10 steps, and should also cap time and cost and report clearly when a cap is hit.',
  },
  {
    q: 'Which library lets agents write their actions as Python code that is then executed, instead of one JSON tool call at a time?',
    step: 10,
    a: 'smolagents',
    wrong: ['Pydantic AI', 'LangGraph', 'Google ADK'],
    why: 'smolagents agents can act by writing Python code. Pydantic AI validates typed tool arguments, LangGraph expresses the loop as a graph, and Google ADK adds session state and deployment tools.',
  },
];
