// Quiz for lessons/ai-coding-assistants.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'The first fix is in place. Why do the tests in this step still fail?',
    show: 7, step: 7,
    a: 'Multiplying by 0.1 gives the discount, not the price after it',
    wrong: ['The agent forgot to save the edited file', 'The tests expect the wrong total', 'The discount should be subtracted instead'],
    why: 'With "return sum * discount;" 120 × 0.1 gives 12, the discount itself. With no discount the total becomes 0. The tests caught the wrong fix.',
  },
  {
    q: 'With the return line shown in this step, what total does the code give for items 50 and 70 with a 10% discount?',
    show: 9, step: 10,
    num: 108, tol: 0,
    why: '50 + 70 = 120, and 120 × (1 − 0.1) = 108. All 3 tests now pass.',
  },
  {
    q: 'You want help that reads files across the project, edits them and runs the tests until they pass. Which level of help is that?',
    step: 2,
    a: 'An agent',
    wrong: ['Autocomplete', 'Chat'],
    why: 'Autocomplete suggests lines as you type and chat explains and drafts code for you to paste. An agent reads, edits, runs and repeats in a loop.',
  },
  {
    q: 'If all the tests pass after an agent\'s change, the whole change is right and you can skip reading it.',
    step: 11,
    a: false,
    why: 'Passing tests show the checked behaviour works, not that the rest of the change is right. Read every change before you keep it.',
  },
  {
    q: 'Why keep a project instruction file such as AGENTS.md in your repository?',
    step: 3,
    a: 'It tells the agent how to build and run the tests',
    wrong: ['It stores the API key the agent uses', 'It lists the passwords the agent may use', 'It makes every test pass on the first try'],
    why: 'An agent starts every session knowing nothing about your project. AGENTS.md says how to build, how to run the tests and which conventions to follow.',
  },
];
