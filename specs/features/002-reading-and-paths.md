# 002 Readable lessons and focused paths

Status: shipped (2026-12-10)

## Why

The owner found the text on lesson pages hard going: diagram labels too small, captions cramped, the
explanation hidden in tabs, and the type felt inconsistent. Paths also mixed in lessons from other paths:
the AI Engineer path opened with fourteen Python lessons.

## What

- As a learner, I can read every label in the animation on a laptop without zooming.
- As a learner, I read one article under the animation, in the order I need it: In short, How it works,
  Where it fits, Tools, Common mistakes, Sources, More in this track.
- As a learner on a path, I see only that path's lessons, with a pointer to Python for AI if I am new to coding,
  and the public roadmap the path is based on.

## Acceptance criteria

- [x] Stage drawn at least 20% larger than before on a 1366x768 laptop and about 1.0x or more on 1920x1080.
- [x] Picture and caption fit on a 1366x768 screen at normal text size.
- [x] No tabs: every section of a lesson is visible text, with an "On this page" link row.
- [x] Python lessons belong only to the Python for AI path.
- [x] New paths (MLOps Engineer, Prompt & Context Engineer, AI Agents Developer, AI Red Teamer, Data Analyst)
      each cite a public roadmap that was checked to exist.

## Notes

The diagram labels themselves keep their sizes inside the SVG (the checker measures them); the gain comes
from drawing the stage larger. Raising label sizes inside lessons is a later, per-lesson job.
