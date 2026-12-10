// Quiz for lessons/tool-calling.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'The model has just replied with this call. What has happened in the outside world at this point?',
    show: 5, step: 5,
    a: 'Nothing yet: the call is only text the model wrote',
    wrong: ['The weather service has already been queried', 'The provider ran the function on its servers', 'The function ran and the result is in the reply'],
    why: 'The model never executes anything. Your application looks up the function, validates the arguments, checks permissions and only then runs it, with your credentials.',
  },
  {
    q: 'The model asks for the weather in Paris and in Tokyo in one turn. How many tool results must the next request carry?',
    step: 7,
    num: 2,
    why: 'With parallel tool calls each call gets its own id and its own result. Two calls means two results, each tagged with the id of the call it answers.',
  },
  {
    q: 'A tool keeps being skipped even when it would help. What is the most likely cause, according to the lesson?',
    step: 2,
    a: 'Its description is too vague for the model to see it fits',
    wrong: ['Its JSON Schema has too many fields', 'It was defined after the user message', 'Its result has no stop reason'],
    why: 'The model picks tools by reading their descriptions as text. A one-word description leads to wrong or missing calls, so write it with the care you give documentation.',
  },
  {
    q: 'Why does adding dozens of unused tools make every request slower and dearer?',
    step: 10,
    a: 'Every definition is sent as input tokens on every request',
    wrong: ['The model runs each tool once to test it', 'Each tool adds a round trip before the answer', 'Unused tools are retried until they return a result'],
    why: 'Tool definitions are part of the prompt, so they cost input tokens on every request, including the follow-up requests that carry results back.',
  },
  {
    q: 'Look at the reply the model sends here. What tells your code that the model wants a tool rather than giving its answer?',
    show: 4, step: 4,
    a: 'The stop reason is "tool_use"',
    wrong: ['The stop reason is "end_turn"', 'The reply contains a tool_result block', 'The reply has an empty text block'],
    why: 'A reply with stop_reason "tool_use" and a tool_use block means the turn is unfinished. You send back a tool_result with the same id; "end_turn" means the loop is over.',
  },
];
