// Quiz for lessons/checking-ai-answers.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Asking the same assistant "are you sure?" and getting "yes" counts as checking a claim.',
    step: 10,
    a: false,
    why: 'A model can be confidently wrong about its own certainty too. Check the claim against something outside the conversation, such as a source you open yourself.',
  },
  {
    q: 'What do the bars in this step show about how the year 1932 got into the answer?',
    show: 2, step: 2,
    a: 'It was the likeliest next word, not a looked-up record',
    wrong: ['It was copied from a database of bridges', 'It was the only year the model considered', 'It was checked against two sources first'],
    why: 'The model chose a likely next word: "1932" scored 43% and "1931" 25%. Nothing checked a record, so a wrong year could read just as smoothly.',
  },
  {
    q: 'The assistant names the claims it is least sure about. How many of the wrong claims does it name?',
    show: 10, step: 10,
    num: 0, tol: 0,
    why: 'It names claims 3 and 5, but the wrong ones are claims 2 and 6. Asking where it is unsure is a useful hint, not a check.',
  },
  {
    q: 'An assistant cites a research paper to back up its answer. What is a quick way to check the citation?',
    step: 4,
    a: 'Search the title in Google Scholar',
    wrong: ['Ask the assistant whether the paper is real', 'Check that the link looks like a real address', 'Trust it if the title sounds specific'],
    why: 'Search the paper\'s title in Google Scholar. If no such paper exists, or it says something different, the citation was invented or wrong.',
  },
  {
    q: 'An assistant tells you how much of a medicine to take. What should you do before acting on it?',
    step: 9,
    a: 'Check official sources and ask a qualified professional',
    wrong: ['Accept it if the assistant used web search', 'Accept it if one link supports it', 'Ask the assistant where it is least sure'],
    why: 'For health, legal or money questions, treat the answer as a starting point, check official sources, want two independent sources, and ask a professional.',
  },
];
