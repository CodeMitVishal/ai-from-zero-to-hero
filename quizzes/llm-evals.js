// Quiz for lessons/llm-evals.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Why should this LLM judge not be trusted yet?',
    show: 5, step: 5,
    a: 'It disagreed with experts and passed 2 they failed',
    wrong: ['It reasoned before giving its verdict', 'It graded against a written rubric', 'It was checked on only 6 tasks'],
    why: 'Compared with 20 expert labels, the judge agrees on 17 (85%) and passes 2 transcripts the experts failed. Tighten the rubric and measure agreement again before relying on it.',
  },
  {
    q: 'You need to check that an agent left a database in the right final state. Which kind of grader fits best?',
    step: 3,
    a: 'A code-based grader',
    wrong: ['An LLM judge with a rubric', 'A human grader on every run', 'A pairwise model comparison'],
    why: 'Code-based graders check outcomes mechanically, including the final state of the environment. They are fast, cheap and consistent. LLM judges are for qualities code cannot check, such as tone.',
  },
  {
    q: 'Each trial succeeds with probability p = 0.75. What is pass^3, the chance that all 3 trials succeed, in whole percent?',
    step: 8,
    num: 42, tol: 0.5,
    why: 'pass^k = pᵏ = 0.75³ ≈ 0.42, so about 42%. At least one success, pass@3 = 1 − 0.25³, is about 98%. A system people rely on is judged by the lower number.',
  },
  {
    q: 'The mean pass rate rose from 0.61 to 0.72. Why is that not enough to ship?',
    show: 9, step: 9,
    a: 'One task got worse, and the average hides it',
    wrong: ['The two versions ran different tasks', 'A higher mean always means more variance', 'The judge was not given a rubric'],
    why: 'T5 got worse even though the mean rose. Look at per-task changes as well as the mean, because an average can rise while one important task breaks.',
  },
  {
    q: 'Why does the lesson advise against asking an LLM judge for a score from 1 to 10?',
    step: 4,
    a: 'The numbers drift between runs; pass or fail is steadier',
    wrong: ['Judges can only output a single token', 'Scores cannot be averaged across tasks', 'A 1 to 10 scale needs human graders'],
    why: 'Pass or fail verdicts against a rubric, or pairwise choices, are more reliable than a 1 to 10 scale. Asking the judge to reason before its verdict also helps.',
  },
];
