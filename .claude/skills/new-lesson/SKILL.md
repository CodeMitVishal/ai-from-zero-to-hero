---
name: new-lesson
description: Add a new animated lesson or track to the course. Use when asked to add, write or plan a lesson, track or learning path.
---

# Add a lesson

1. **Spec.** Add the lesson's line to `assets/js/curriculum.js` in the right track and order. Write a brief that covers:
   - the mechanism to show;
   - the numbers to compute;
   - the controls;
   - the primary sources.

   Planning a whole track? `docs/curriculum-research.md` has the research. It is 160 KB, so read only the section you need.
2. **Build.** Write `lessons/<id>.js` following `lessons/AGENTS.md`. Run `node tools/check.mjs <id>` and look at `node tools/shot.mjs <id>`.
3. **Fact-check.** A different agent, briefed as a senior specialist, checks every claim and number against the cited primary sources (`specs/content.md`, "Review").
4. **Quiz.** Use the `new-quiz` skill. Every lesson ships with its quiz.
5. **Ship.** Run `npm run build` and `node tools/og.mjs <id>`. Add an entry to `assets/js/updates.js`. Then the owner runs /publish.
