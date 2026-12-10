// Quiz for lessons/owasp-llm-top-10.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'In this step, what should the app do with model output before a browser, database or shell gets it?',
    show: 7, step: 7,
    a: 'Validate it and encode it for where it is going',
    wrong: ['Pass it on as is, since the model wrote it', 'Ask the model to check its own output', 'Hide it from the user until it is logged'],
    why: 'Output passed on unchecked can run as a script or a query. Treat it like any other untrusted input. OWASP lists this as LLM10:2026 Improper Output Handling.',
  },
  {
    q: 'Why should you always cite the edition year with an OWASP LLM Top 10 ID, as in LLM01:2026?',
    step: 11,
    a: 'Entries are renumbered between editions',
    wrong: ['Entries from older editions no longer apply', 'The list is a certification that expires yearly', 'Each edition replaces all ten risks with new ones'],
    why: 'The same risk can have different numbers in different editions. Excessive Agency was LLM06:2025 and is LLM03:2026.',
  },
  {
    q: 'To stop an app revealing other users\' private data in its answers, where should the permission check happen?',
    step: 6,
    a: 'Before retrieval, so the model never sees the data',
    wrong: ['After the answer is written, by filtering it', 'In the system prompt, as a rule for the model', 'In the model, by fine-tuning it to refuse'],
    why: 'Once the model has seen private data, it can leak, so filtering after the answer is a pitfall. Check permissions before data enters the prompt.',
  },
  {
    q: 'A user\'s request contains instructions that steer the model. Which 2026 entry is this?',
    step: 3,
    a: 'LLM01:2026 Prompt Injection',
    wrong: ['LLM10:2026 Improper Output Handling', 'LLM03:2026 Excessive Agency'],
    why: 'Direct injection comes in the request; indirect injection in text the app fetches. No filter stops all of it, so limit what a steered model can reach.',
  },
  {
    q: 'On this map, how many of the ten 2026 risks sit in the model\'s answer itself?',
    show: 11, step: 11,
    num: 2,
    why: 'Only LLM02:2026 and LLM07:2026 sit in the answer. The other 8 sit in the data, code and connections around the model, so most controls are ordinary code, not a better prompt.',
  },
];
