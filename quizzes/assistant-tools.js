// Quiz for lessons/assistant-tools.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'When an assistant uses web search, who actually runs the search?',
    step: 4,
    a: 'The app, after the model writes a tool call',
    wrong: ['The model, inside its own network', 'The search engine, by reading the model\'s memory', 'You, by pasting the query into a browser'],
    why: 'The model only writes a short request, such as a search query. The app runs it and puts the results back into the context. The model never runs anything itself.',
  },
  {
    q: 'Had the model leaned on the result highlighted in this step, why would its answer have been wrong?',
    show: 9, step: 9,
    a: 'It is an older page that gives different hours',
    wrong: ['It has no address the model can cite', 'It is the only page that shows a date', 'It came from the code sandbox, not a search'],
    why: 'Result [2] is from May 2025 and gives 10:00 to 16:00, while the recent pages say 9:00 to 13:00. Search results themselves can be out of date or wrong.',
  },
  {
    q: 'What do the numbers in brackets in this step tell you about the answer?',
    show: 8, step: 8,
    a: 'Where the claim came from, not that it is true',
    wrong: ['That the claim has been checked and is true', 'That the pages were written by the provider', 'That the model answered from its memory'],
    why: 'The numbers are citations: links to the pages used. Open them. A citation shows where a claim came from, not that the claim is true.',
  },
  {
    q: 'You ask: "I save £45 a month for 3 years at 4% a year." Which input line in the code would show the model misread your question?',
    step: 9,
    a: 'months = 3',
    wrong: ['months = 3 * 12', 'monthly = 45', 'rate = 0.04 / 12'],
    why: 'Three years is 3 * 12 months. Code computes exactly what it was given, so with months = 3 it would print a wrong total with the same confidence. Check the inputs.',
  },
  {
    q: 'If an answer about this week\'s opening hours shows no sources, it may come from training data that is out of date.',
    step: 1,
    a: true,
    why: 'Without a search the model answers from training data that stops at a cut-off date. Ask it to search, or check that sources are shown.',
  },
];
