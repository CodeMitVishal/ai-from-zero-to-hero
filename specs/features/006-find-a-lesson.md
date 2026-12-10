# 006 Find a lesson

Status: shipped (2026-12-10)

## Why

The course has 137 lessons in 11 tracks, and the only way to find one is to scroll the curriculum or a
path and read chip labels. A learner who wants "attention" or "overfitting" has to know which track it is
in. On phones narrower than 400 px the Curriculum link is hidden from the top bar. A UI and UX review on
10 December 2026 found this to be the biggest gap in the site.

## What

- As a learner, I can open a search box from the top bar on any page, type a topic, and jump to the lesson.
- As a keyboard user, I can open it with `/` or Ctrl+K (⌘K on a Mac), move through results with the arrow
  keys, open one with Enter and close the box with Escape.
- As a returning learner, I see which results I have already finished, and with an empty box I am offered
  the next lesson I have not finished.

## Acceptance criteria

- [x] A "Search" button sits in the top bar on every page (home, curriculum, paths, lessons, news, review,
      updates, privacy, terms, 404). On narrow screens it shows only its icon, with an accessible name.
- [x] It opens a dialog with one text field. Typing filters all 137 lessons by title, summary and track,
      ignoring case, accents and "&" vs "and". Every word typed must match. Title matches come first.
- [x] Each result shows the title, the track and the one-line summary, a tick if finished, and "In
      production" without a link if the lesson is not published yet.
- [x] Arrow keys move the highlight, Enter opens the highlighted lesson, Escape closes the dialog and puts
      focus back on the button. `/` and Ctrl+K open it, except while typing in a field.
- [x] No match shows a plain message and a link to the full curriculum.
- [x] Works at 375, 768, 1280 and 1920 px, at the largest text size, in every theme, with animation off.
- [x] Keyboard and screen-reader usable: a modal `<dialog>` with a labelled combobox and listbox, and a
      live count of results.
- [x] No new third-party request or stored data. Search runs on the lesson list already in the page.

## Out of scope

Searching inside lesson text, quizzes or news. Typo tolerance.

## Plan

- `assets/js/search.js` (new): the dialog, the matching and the keyboard handling.
- `assets/js/app.js`: mount it.
- `tools/build-pages.mjs`: the Search button in the top bar template.
- `assets/css/site.css`: button and dialog styles (glass, because it floats).
- `specs/design-system.md` (top bar and components), `specs/architecture.md`, `assets/js/AGENTS.md`,
  `assets/js/updates.js` (changelog).

## Tasks

1. Spec (this file).
2. Module, button, styles.
3. Check every criterion in the browser at four widths.
4. Build, commit, publish.
