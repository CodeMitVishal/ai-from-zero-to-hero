# Decisions

Newest first. One entry per decision that someone might later want to undo: what, why, and what it costs.

## 2026-12-10

**D19. A lesson is one screen (the studio); the movable layout editor is gone.** On a 1366 × 768 laptop the old page showed only the picture: explanation, steps and inputs were below it, and the quiz moved the page as its height changed. The studio fixes the arrangement (steps left, picture middle, explanation and inputs right), fills the window, and scrolls inside columns. The quiz scrolls inside the picture's area, and leaving it is always the learner's click. Why not keep the editor: a free arrangement cannot promise that everything fits one screen, and a fixed layout is easier to learn. Cost: learners lose drag-and-drop arrangement (feature 003); text size still comes from the Display panel.

**D18. app.js is split by page.** The shell and router stay in app.js; each page is a module in views/ (home, lesson, pages) and what they share is in ui.js. Shared navigation state is one object (`nav`), and the few things only the shell owns reach views through `hooks`. Why: app.js had grown to 1,100 lines, and any change to one page meant reading all of them. Cost: four more files; a new shared helper must be exported from ui.js.

**D17. Agent context is loaded by area, not all at once.** The root AGENTS.md (read by every agent session) holds only what applies everywhere; each code folder has a short AGENTS.md that loads when an agent works there; workflows are skills that load when used; build output and the 160 KB research notes are in `.ignore`, so searches return source only. Why: a session used to start by reading every spec (about 40 KB) and a search for a common term returned all 155 built pages. Cost: rules now live in more places, so a rule that changes must be changed where it lives (folder AGENTS.md files link to AUTHORING.md instead of copying it).

**D16. Every lesson ends with a quiz, and answered questions come back for spaced review.** Practice testing and spaced practice are the two study methods with the strongest evidence (feature 004). Questions live in quizzes/<id>.js, are written only from the lesson and checked by a second reviewer; progress stays in the browser. Cost: 5 more things to keep true per lesson; a lesson change must update its quiz.

**D14. Lessons are one article, not tabs; the stage spans the full width.** Tabs hid most of the text from readers and from search engines, and the side rail shrank the diagram. Cost: a longer page; the controls and step list now sit under the picture.

**D15. A path holds only the lessons its role needs; Python lives only in Python for AI.** Each path names the public roadmap it is based on. Cost: learners new to coding must follow a pointer to the Python path.

## 2026-11-29

**D13. Counts shown to visitors are counts of published lessons; a lesson can be held back as a draft.**
The curriculum lists lessons that are still being written, so "129 lessons" would overstate the site.
`assets/js/published.js` derives every visitor-facing count from `ready.js`; `draft: true` in a lesson
keeps it out of `ready.js`. Cost: titles and descriptions change as lessons ship, so rebuild after each one.

**D12. All rights reserved; free to use, permission to copy.** The owner wants the course free for learners
but not free to republish. `LICENSE` and the terms page say so. Cost: no outside contributions under an
open licence; GitHub users can still view and fork inside GitHub under GitHub's terms.

**D11. The live counter is opt-in, switched on in the Display panel.** It connects to a third-party relay
that sees the visitor's IP address, so it needs consent under GDPR. There is no first-visit pop-up: the
review found it covered the main buttons and keyboard focus, and since nothing is on by default there is
nothing to ask about. Cost: few visitors will find the switch, so the number counts only those who did.

**D10. Fonts are self-hosted.** Loading them from a font CDN sends every visitor's IP address to a third
party. Cost: about 700 KB of font files in the repo; `tools/fetch-fonts.mjs` must be re-run to change fonts.

**D9. No inline scripts; a content security policy in a meta tag.** GitHub Pages cannot send headers, so
the policy lives in the page shell. Cost: the pre-paint script is a separate blocking file (`boot.js`).

**D8. Display settings are data attributes on `<html>`, text size is a multiplier on every font size.**
Keeps theming in CSS and avoids layout zoom, which breaks on phones. Cost: every font size must be written
`calc(px * var(--fz))`.

**D7. Diagrams keep one font (`--font-stage`).** Label widths are measured for it by the checker. Cost:
the Font setting does not change text inside diagrams.

**D6. Python is track 01 and part of every path.** Almost all AI work is done in Python and the course
promises "from zero". Cost: a visitor who can already code sees Python first; paths let them skip ahead.

**D5. Security and governance lessons state dates "as of" and are reviewed against official texts.**
Laws change; a wrong date is worse than no date.

## 2026-11-28 (first release)

**D4. Real URLs with pre-rendered pages, not hash routes.** Search engines and AI assistants index real
pages with real text. Cost: a build step and generated files in the repo.

**D3. A declarative animation engine with a snapshot per step.** Lets playback tween between any two steps,
go backwards and rebuild on a control change, and lets every lesson be validated in Node without a browser.
Cost: lessons can only use the engine's element types.

**D2. No backend. The live counter uses a public MQTT relay with a hand-written minimal client.** Keeps the
site static and free to host. Cost: depends on a public relay being up.

**D1. No framework, no bundler, no dependencies.** Nothing to update, nothing to break, readable source.
Cost: more code written by hand.
