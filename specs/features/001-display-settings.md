# 001 Display settings

Status: shipped (2026-11-29)

## Why

The site is for every age and every device. A reader with tired eyes, a phone user in sunlight and a
person who dislikes motion all need the same lesson to look different. One light and one dark theme were
not enough.

## What

- As a visitor, I can open **Display** in the top bar and change theme, accent colour, font, text size
  and animation speed, so the site is comfortable for me.
- As a returning visitor, I find my choices kept on this device.
- As a first-time visitor, I get sensible defaults from my device (dark mode, more contrast, reduced
  motion, larger default font).

## Acceptance criteria

- [x] Four themes: Daylight, Paper, Midnight, High contrast. Six accent colours. Four fonts. Four text
      sizes. Three animation modes.
- [x] A change applies at once, without a reload, and survives a reload with no flash of the old look.
- [x] At the largest text size nothing is cut off on a 375 px phone.
- [x] With animation set to Still, lessons and the home carousel do not move.
- [x] The panel is reachable and usable by keyboard, closes with Escape, and returns focus to its button.
- [x] "Reset everything to the defaults" restores the device defaults.
- [x] Settings are stored only in localStorage and are removed by "Delete my saved data".

## Out of scope

Custom colours, per-lesson settings, syncing between devices.

## Plan

`assets/js/boot.js` (apply before paint), `assets/js/prefs.js` (panel and storage), tokens and attribute
blocks in `assets/css/site.css`, `assets/js/engine/motion.js` read by the renderer and player, the Display
button in the page shell in `tools/build-pages.mjs`. Decisions D7, D8, D9. Specs: design-system, accessibility.
