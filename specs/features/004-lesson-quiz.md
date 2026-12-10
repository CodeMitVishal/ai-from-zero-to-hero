# 004 Lesson quiz and spaced review

Status: accepted (2026-12-10)

## Why

Watching and reading feel like learning, but most of it is forgotten within days. The two study methods with
the strongest evidence are practice testing and spreading practice over time (Dunlosky et al. 2013). Taking a
test improves recall days later more than rereading does (Roediger & Karpicke 2006), and feedback after each
answer raises later recall and stops wrong options from being learnt (Butler & Roediger 2008). Explanation
feedback, not just "correct", helps learners apply the idea to new questions (Butler, Godbole & Marsh 2013).

## What

- As a learner, at the end of every lesson I play a short quiz round of 5 questions and see at once whether I
  was right and why, so I find out what I actually understood.
- As a learner, the questions I missed come back at the end of the round until I get them right.
- As a learner, every question I answered comes back for review after 1, 3, 7, 16 and 35 days (sooner if I
  miss it), mixed across lessons, on a Review page, so I keep what I learnt.
- As a learner, I earn points, a combo for answers in a row, 1–3 stars per lesson and a daily streak, so it
  feels like a game. Nothing is ever locked or lost for a wrong answer.

## Acceptance criteria

- [ ] Every published lesson has `quizzes/<id>.js` with 5 questions; `npm run check` validates them
      (answer among options, 2–4 unique options, length limits, numeric answers appear in the lesson).
- [ ] Questions are written only from the lesson's own fact-checked text and checked by a second reviewer.
- [ ] Options are shuffled when shown; the right answer is stored as text, not as a position.
- [ ] Feedback states right or wrong in text and with an icon, not colour alone, in an aria-live region.
- [ ] Fully keyboard usable (1–4 picks an option, Enter continues); works at 375–1920 px and every theme.
- [ ] With animation set to Still there is no celebration animation.
- [ ] Review page `/review/` shows questions due today from all lessons, mixed; it is noindex and not in the
      sitemap. The home page says how many are due.
- [ ] Progress is stored only in this browser (`azh:quiz`), listed in privacy-security.md and the privacy
      notice, and removed by "Delete my saved data".
- [ ] Quiz answers are not pre-rendered into lesson HTML.

## Out of scope

Accounts, leaderboards, sharing scores, sounds, adaptive difficulty.

## Plan

- `quizzes/<id>.js`: one file per lesson (array of questions). Format in docs/AUTHORING.md.
- `assets/js/quiz.js`: storage, Leitner scheduling, the round player (used by the lesson page and /review/).
- `assets/js/app.js`: "Quiz" section in the lesson article, home "Review" line, review view.
- `assets/js/seo.js`, `tools/build-pages.mjs`: the `review/` route (noindex, not in the sitemap).
- `tools/check.mjs`: question validation.
- `prefs.js`, `legal.js`, `specs/privacy-security.md`: the `azh:quiz` key.
- `specs/decisions.md` D16, `specs/architecture.md`, `docs/AUTHORING.md`, `assets/js/updates.js`.

## Sources

- Dunlosky et al., "Improving Students' Learning With Effective Learning Techniques" (2013), https://doi.org/10.1177/1529100612453266
- Roediger & Karpicke, "Test-Enhanced Learning" (2006), https://pubmed.ncbi.nlm.nih.gov/16507066/
- Butler & Roediger, "Feedback enhances the positive effects and reduces the negative effects of multiple-choice testing" (2008), https://pubmed.ncbi.nlm.nih.gov/18491500/

## Addendum: the animation is part of the quiz (owner request, 2026-12-10)

The site teaches through animation, so the quiz uses it too.

- [ ] Each lesson has at least 2 picture questions (`show: N`). The card plays that step of the lesson's animation, from the step before into it, repeating. The picture uses the lesson's default inputs, which the questions are written against. With motion off, it shows the step's end state.
- [ ] Every question names the step that teaches it (`step: N`). After a wrong answer, "Watch step N again: <step title>" scrolls to the animation and replays that step with a highlight. On the Review page, it opens the lesson at that step.
- [ ] `npm run check` rejects a quiz where a step is out of range or where there are fewer than 2 picture questions.

## Addendum 2: the quiz is the lesson's last step, and lessons work on every screen (owner request, 2026-12-10)

- [x] A lesson with N animation steps counts N + 1 steps: "Step 3 of 12". Step N + 1 is "Test your knowledge". It appears in the Steps list, as a striped last segment of the progress bar, and in the counter.
- [x] On step N, Next reads "Quiz", and the explanation offers "Next, step N + 1: test your knowledge". Next, →, the list entry or the progress bar all go to the quiz and start a round. Back or ← returns to step N.
- [x] The quiz plays inside the animation card, in place of the picture, at the picture's size, so the learner never leaves the lesson's spot. The player controls stay below it. "Watch step N again" brings the picture back at that step. The round waits, and the explanation offers "Back to your quiz, where you left off". The "Test yourself" section further down the page only explains the quiz and has a "Take the quiz" button that opens step N + 1.
- [x] The layout editor's actions (Reset layout, Save layout) show only while editing. The button that closes editing says "Save layout", not "Done", so it cannot be read as "lesson done".
- [x] Phones (≤ 640 px): the whole animation fits the screen width. A magnifier button makes it wider than the screen, so labels can be read by swiping. The layout editor is hidden, because the blocks stack. The player controls form two even rows. The home carousel shows "4 / 14" instead of dots that would wrap.
- [x] No page is wider than the screen at 320 px. Long code names in lesson text wrap.
- [x] Phones held sideways (landscape, ≤ 520 px tall): the picture shrinks so it and the player controls fit on one screen. Long input choices wrap on phones.
- [x] Checked at 320, 375, 768, 812 × 375 (landscape) and 1280 px. All 137 lessons were scanned at 320 px, and none is wider than the screen.
