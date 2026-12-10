---
name: new-quiz
description: Write or fix the end-of-lesson quiz for one or more lessons. Use when asked to add, write, review or fix quiz questions.
---

# Write a quiz

1. Read `quizzes/AGENTS.md` and `docs/AUTHORING.md`, section "The quiz". `quizzes/self-attention.js` is the reference.
2. For each id, read `lessons/<id>.js` and the output of `node tools/steps.mjs <id>`. Write `quizzes/<id>.js`: 5 questions, each with a `step`, and at least 2 with `show`.
3. Run `node tools/check.mjs <id>`. It must show no ERROR.
4. **Fact-check with a different agent.** It reads only the lesson, the steps and the quiz. It checks that:
   - every answer is correct;
   - every wrong option is wrong;
   - each `step` and `show` fits;
   - no outside facts are used.

   It fixes the problems in place.
5. For many lessons, split the ids across several writer agents and then several reviewer agents, about 20 ids each. Give each agent this skill's steps as its brief.
