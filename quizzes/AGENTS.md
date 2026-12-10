# quizzes/ — the 5-question game at the end of each lesson (feature 004)

Loaded only when you work in this folder. The format and rules are in `docs/AUTHORING.md`, section "The quiz";
`self-attention.js` is the reference. The rules that matter most:

- Written **only from `lessons/<id>.js`**: its text and its step captions. No outside knowledge.
- Every question has `step: N` (the animation step that teaches it; a wrong answer offers "Watch step N
  again"). At least 2 per lesson are picture questions with `show: N` (that step plays inside the card).
  Step numbers are 1-based: get them from `node tools/steps.mjs <id>`.
- Questions are written against the lesson's **default** control values, the ones `steps.mjs` prints.
- `num` answers must appear in the lesson as numbers. Use `tol` when the screen shows a rounded value. No negative answers.
- `a` is the correct option's text. Wrong options must be wrong per the lesson, not just unlikely.
- Writer and fact-checker are different agents. The fact-checker sees only the lesson and the quiz.
- A question's identity is a hash of its `q` text: rewording resets learners' review schedule for it, so fix wording only when needed.

```
node tools/check.mjs <id>     validates the quiz with the lesson
```
