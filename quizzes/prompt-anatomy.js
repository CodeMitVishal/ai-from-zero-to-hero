// Quiz for lessons/prompt-anatomy.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'The chart shows three requests in one chat. Why does each request send more characters than the one before?',
    show: 9, step: 9,
    a: 'The whole history is sent to the model again on every turn',
    wrong: ['The model stores each conversation in its weights', 'The chat template adds a hidden memory of past turns', 'Special tokens point back to the earlier requests'],
    why: 'The model is stateless and keeps nothing between requests. The application, or an API that stores the history, replays everything each turn, so the input and its cost grow.',
  },
  {
    q: 'In ChatML, the zero-shot prompt (system, user, open assistant turn) has 5 special tokens. Add 2 example pairs as 4 more messages. How many special tokens now?',
    step: 3,
    num: 13,
    why: 'Each message is wrapped in a start and an end token, and the open assistant turn adds one. Zero-shot: 2 + 2 + 1 = 5. Four example messages add 4 × 2 = 8, so 5 + 8 = 13.',
  },
  {
    q: 'The highlighted ticket tells the model to ignore the rules. Why can the system prompt not be relied on to stop it?',
    show: 10, step: 10,
    a: 'System and user text end up in one token stream',
    wrong: ['System prompts are dropped after the first turn', 'The rule must be repeated in every user message', 'Only few-shot examples are followed reliably'],
    why: 'A ticket that says "ignore the rules" is just more tokens, and the model may follow it. The system prompt is guidance, not a security control; enforce permissions in code.',
  },
  {
    q: 'You run an open-weight model yourself. Which tool turns your message list into exactly the string the model was trained on?',
    step: 2,
    a: 'Hugging Face tokenizer.apply_chat_template',
    wrong: ['promptfoo', 'DSPy', 'LangChain prompt templates'],
    why: 'apply_chat_template runs the Jinja template stored with the model. promptfoo tests prompt variants, DSPy searches for the best instructions and examples, and LangChain fills in named variables.',
  },
  {
    q: 'Why does few-shot prompting fix an output format better than describing the format?',
    step: 7,
    a: 'The model continues the pattern it sees in the example turns',
    wrong: ['Examples are given priority over the system message', 'Examples switch the model into reasoning mode', 'Examples are removed before the model reads the prompt'],
    why: 'Worked examples are earlier turns in the same string, and the model continues the pattern. It copies accidental patterns too, such as all examples sharing the same label.',
  },
];
