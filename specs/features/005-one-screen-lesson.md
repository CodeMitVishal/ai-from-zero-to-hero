# 005 One-screen lesson and a quiz that stays put

Status: shipped (2026-12-10)

## Why

On a common laptop screen (1366 × 768) a lesson showed only the picture. The explanation, the step list,
the progress and the inputs sat below it, so a learner kept scrolling between what they watch and what they
read. In the quiz the card changed height with every question and the page scrolled to follow it. "Watch
step N again" also took the learner out of the quiz and moved the page. The owner asked for the quiz to
stay still, for stepping out of it to be the learner's choice, and for a design where everything a lesson
needs fits on one screen.

## What

- As a learner on a laptop or desktop, I see the lesson title, the step list with my progress, the picture
  with its player, the explanation and the inputs on one screen, without scrolling.
- As a learner on a tablet, I see the picture, the player and the explanation together. The steps and the
  inputs sit beside or just below them.
- As a learner on a phone, I see the picture, the player and the explanation one after another. The steps
  and the inputs are folded away and open when I tap them.
- As a learner in the quiz, the question stays where it is. After a wrong answer I can replay the step that
  explains it inside the quiz, or choose to open that step in the lesson. Nothing moves me away on its own.

## Acceptance criteria

- [x] At 1280 × 720 and larger, the lesson's working area is one screen: a header (breadcrumb, title,
      tagline), the Steps rail on the left, the picture and player in the middle, and the explanation and
      inputs on the right. It fills the window height, and nothing in it needs page scrolling. The article
      (In short, How it works, and so on) follows below for reading.
- [x] The Steps rail shows "Step n of N", a progress bar, every step and the quiz as the last step. A
      lesson with many steps scrolls inside the rail, not the page.
- [x] The picture grows and shrinks with the window and keeps its proportions. The explanation and inputs
      scroll inside their column if a step's text is long.
- [x] From 700 to 1099 px: the picture and player sit on the left and the explanation on the right, with
      the steps and inputs below the explanation. Below 700 px (phones), everything stacks in this order:
      picture, player, explanation, steps (folded), inputs (folded). A phone held sideways shows the
      picture and player on one screen, as before.
- [x] The quiz plays in the picture's place at the picture's size and scrolls inside it. Moving between
      questions does not move the page or the player buttons.
- [x] After a wrong answer, "Replay step N" plays that step inside the feedback, and the quiz stays open.
      A separate "Open step N in the lesson" leaves the quiz only when clicked. The round waits, and "Back
      to your quiz" returns to it. On the Review page, the same link opens the lesson in a new tab.
- [x] The movable layout editor (feature 003) is replaced by this fixed layout. A layout saved earlier
      is ignored, and "Delete my saved data" still removes it.
- [x] Works at 320, 375, 768, 812 × 375, 1024, 1280, 1366 × 768 and 1920 px, at the largest text size, in
      every theme, with animation off.
- [ ] Full screen shows the whole working area (not checked by hand yet: browsers only allow full screen after a real click).
- [x] Keyboard and screen-reader usable: the step list and the quiz keep their labels, and focus does not
      jump during the quiz.
- [x] No new third-party request or stored data.

## Out of scope

Lesson content and the engine's diagrams are unchanged. The reading article keeps its design.

## Plan

- `assets/js/views/lesson.js`: the markup becomes a `studio` grid with the areas head, steps, stage and
  side. The layout editor code is removed. The step list gets a progress header. The quiz no longer
  scrolls the page.
- `assets/js/quiz.js`: inline replay after a wrong answer; a separate, optional link to the lesson step;
  each new question scrolls to the top inside the quiz, not the page.
- `assets/js/views/pages.js`: the Review page opens the lesson step in a new tab.
- `assets/css/site.css`: studio grid and breakpoints. The old board and layout-editor rules are removed.
- `specs/design-system.md` (Components), `specs/decisions.md` (D19), `specs/privacy-security.md`
  (azh:layout no longer written), and the note that 003 is superseded.
