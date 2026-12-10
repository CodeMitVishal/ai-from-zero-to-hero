# lessons/ — one animated lesson per file

Loaded only when you work in this folder. The root AGENTS.md rules still apply.

- Before writing, read `specs/content.md` (what every lesson must have, truth, review) and `docs/AUTHORING.md`
  from "File shape" to "Check your work". The stage API and "Things that bite" are there; don't guess them.
- A lesson is `export default { id, …text fields…, build(s) }`. Its id must also be in `assets/js/curriculum.js`.
- Facts come from primary sources listed in the lesson's `sources`. A reviewer, not the writer, checks them.
- Changing a lesson's text or steps? Update `quizzes/<id>.js` too: its `step`/`show` numbers and numeric answers
  point into this file.

```
node tools/check.mjs <id>     must print no ERROR (also checks the quiz)
node tools/steps.mjs <id>     the animation steps, numbered, with captions
node tools/shot.mjs <id>      storyboard image in .shots/ (needs npm run serve)
```
