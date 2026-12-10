// Quiz for lessons/structured-output.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Your app uses JSON mode and gets back a valid JSON object with a required field missing. Why did that get through?',
    step: 12,
    a: 'JSON mode enforces JSON syntax, not your schema',
    wrong: ['The schema was compiled too slowly to apply', 'The model ignored the grammar on that step', 'JSON mode only checks the first token'],
    why: 'JSON mode constrains the output to valid JSON in general. Keys, types and values are not checked against your schema, so a missing field or a wrong type still gets through.',
  },
  {
    q: 'In this step, most candidates for the first token drop to 0. What did the decoder do to them?',
    show: 4, step: 4,
    a: 'Set their logits to −∞ before softmax',
    wrong: ['Lowered their logits by a fixed penalty', 'Sampled them, then deleted the broken output', 'Asked the model to regenerate the reply'],
    why: 'Tokens the grammar forbids get logit −∞, so softmax gives them exactly zero probability and spreads the rest over the legal tokens. The model still chooses among those.',
  },
  {
    q: 'These are the model\'s preferences for the sentiment value. Strict mode then masks every option outside the enum. What probability does "positive" get?',
    show: 6, step: 7,
    num: 0.84, tol: 0.005,
    why: '"very positive" and good are not enum values, so they drop to 0. The remaining probability is spread over the three allowed labels, and "positive" rises from 0.35 to 0.84.',
  },
  {
    q: 'This reply was stopped partway through. What should your code check before it tries to parse a reply?',
    show: 11, step: 11,
    a: 'The stop reason, such as max_tokens',
    wrong: ['Whether the schema has an enum field', 'The probability of the last token', 'Whether the first token was a brace'],
    why: 'A reply cut off by the token limit, or a refusal, can be incomplete and fail to match the schema even in strict mode. Strict mode guarantees shape, not that values like 9 are right.',
  },
  {
    q: 'You want a validate-and-retry layer that sends the validation error back to the model and asks again. Which tool does that?',
    step: 10,
    a: 'Instructor + Pydantic',
    wrong: ['XGrammar', 'Outlines', 'llama.cpp GBNF grammars'],
    why: 'Instructor parses the reply into a Pydantic model and retries on failure. XGrammar, Outlines and GBNF grammars mask tokens during decoding instead.',
  },
];
