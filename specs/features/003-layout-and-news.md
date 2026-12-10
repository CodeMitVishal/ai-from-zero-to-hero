# 003 Movable lesson layout and in-browser AI news

Status: shipped (2026-12-10). The movable layout is superseded by feature 005 (one-screen lesson); the AI news part stands.

## Why

Learners want to arrange a lesson their own way (picture beside the explanation, bigger text), and the owner
wants the site to show what is new in AI without running a server or a scheduled job.

## What

- As a learner, I press Layout on a lesson, drag the Picture, Explanation, Try it and Steps blocks into any
  order (or use the arrow buttons), make each full or half width, and enlarge the picture and the text.
  It is saved in my browser only, and Reset layout restores the default.
- As a visitor, I open AI news, agree, and my own browser loads the ten most discussed announcements from
  official AI sites in the last two weeks plus the newest releases of the official AI developer kits.

## Acceptance criteria

- [x] Layout: drag and drop with a mouse; arrow buttons for keyboard and touch; half width falls back to
      full width below 900 px; stored in localStorage "azh:layout"; removed by "Delete my saved data".
- [x] News: nothing is requested before the visitor agrees; only hn.algolia.com, blog.google and
      api.github.com are contacted (listed in the CSP and the privacy notice); "Always load" is optional and
      can be switched off under Display or on the page.
- [x] News items show headline, source, date and link only; every item links to the original.

## Notes

Official sites such as openai.com and anthropic.com do not let other sites read their feeds from a browser
(no CORS), so their announcements arrive through Hacker News stories that link to them. Large company
domains (microsoft.com, aws.amazon.com) count only in their AI sections.
