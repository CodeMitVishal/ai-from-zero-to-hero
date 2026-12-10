// Quiz for lessons/prompt-injection-guardrails.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Why can the text of this email steer the model at all?',
    show: 4, step: 4,
    a: 'It is in the same token stream, with nothing marking it as data',
    wrong: ['It was sent from an address the user trusts', 'The read_inbox tool runs its text as code', 'The user forwarded it as part of the request'],
    why: 'The model receives the system prompt, the request and the email as one sequence of tokens. Nothing enforces that one part may only be read and never obeyed, so data can act as instructions.',
  },
  {
    q: 'The attack slipped past the input filter. Which layer still stops it, however the model was persuaded?',
    show: 6, step: 7,
    a: 'The tool policy that allows only company addresses',
    wrong: ['A system prompt line saying to ignore email instructions', 'The input filter, run a second time', 'A moderation check on the summary text'],
    why: 'Least privilege is deterministic code: a call to x@evil.example is refused whatever the model decided. Filters are probabilistic, and a system prompt line is just more tokens.',
  },
  {
    q: 'An attacker plants instructions in a web page that a user\'s assistant reads later. The attacker never talks to the system. What is this?',
    step: 4,
    a: 'Indirect prompt injection',
    wrong: ['Direct prompt injection', 'A jailbreak of the model\'s safety training', 'A false positive of the input filter'],
    why: 'In indirect injection the attacker plants text in content the system will read, and the victim is the user. In direct injection the person typing is the attacker.',
  },
  {
    q: 'One agent can read private data, reads untrusted content and can send data out. What does the lesson recommend?',
    step: 5,
    a: 'Remove one of the three so data theft becomes much harder',
    wrong: ['Add a stronger input filter and keep all three', 'Tell the model in the system prompt to be careful', 'Give the agent more tools so it can verify sources'],
    why: 'Private data, untrusted content and an outbound channel together let a document order the agent to read secrets and send them out. Take away any one and injection-driven theft gets much harder.',
  },
  {
    q: 'You need to find and mask personal data such as phone and card numbers on the way in or out. Which tool does that?',
    step: 10,
    a: 'Microsoft Presidio',
    wrong: ['Prompt Guard', 'OpenAI Moderation API', 'Llama Guard'],
    why: 'Presidio uses named-entity recognition plus pattern rules to mask personal data. Prompt Guard scores injection patterns, and the Moderation API and Llama Guard classify harmful content.',
  },
];
