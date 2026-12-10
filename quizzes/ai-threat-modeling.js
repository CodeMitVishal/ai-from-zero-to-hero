// Quiz for lessons/ai-threat-modeling.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Why is the place where a tool result enters the model\'s context treated as a trust boundary?',
    step: 3,
    a: 'The model may obey instructions written in that text',
    wrong: ['Tool results are always encrypted in transit', 'Tool results are too long for the context window', 'The tool always runs on a different server'],
    why: 'Every place outside text enters the context, whether user messages, retrieved documents or tool results, is a boundary, because the model may obey that text. It is untrusted input like what the user types.',
  },
  {
    q: 'In this step, what lets the order tool act as any customer, and what is the defence?',
    show: 5, step: 5,
    a: 'It trusts a model-written customer ID; take the ID from the signed-in session',
    wrong: ['Its database account can delete; use a read-only credential', 'It returns full records; mask the extra fields', 'It keeps no log of changes; log every tool call'],
    why: 'This is spoofing: the tool trusts a customer ID the model wrote. The other options are the defences for elevation of privilege, information disclosure and repudiation at the same boundary.',
  },
  {
    q: 'What risk score does the top-ranked threat in this picture get?',
    show: 12, step: 12,
    num: 20,
    why: 'Risk is likelihood × impact, each scored 1 to 5. "Model-chosen customer ID" scores 4 × 5 = 20 out of 25. The score is a team\'s written judgement, not a measurement.',
  },
  {
    q: 'Transferring a threat, for example by contract or insurance, makes it less likely to happen.',
    step: 12,
    a: false,
    why: 'Transferring a threat by contract or insurance does not make it any less likely to happen. The other responses are mitigate, eliminate by removing the feature, or accept.',
  },
  {
    q: 'A team built a careful threat model at launch. What should make them redo it?',
    step: 13,
    a: 'Adding a new tool, data source or model provider',
    wrong: ['Only a confirmed security incident in production', 'Any risk score that reaches the maximum of 25', 'A yearly audit date, whatever has changed'],
    why: 'A threat model goes stale when the design changes, because a new tool, data source or model provider adds new crossings. Doing it once is a listed pitfall.',
  },
];
