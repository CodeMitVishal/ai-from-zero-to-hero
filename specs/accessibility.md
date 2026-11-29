# Accessibility, devices and audiences

Target: WCAG 2.2 level AA, on every device, for every age.

## Audiences to design for

- A first-time learner in their fifties or sixties on a tablet, with reading glasses.
- Someone on a small phone with one hand.
- A keyboard-only user, and a screen-reader user.
- Someone who is distracted or made unwell by motion.
- Someone presenting the site on a large screen or recording it.

## Rules

**Text**
- Body text is 16px or more; nothing a learner must read is under 13px at normal size.
- All text scales with the Text size setting (`--fz`), and the first visit follows the browser's own
  default font size. At the largest size nothing may be cut off or overlap; layouts wrap instead.
- Plain language. Explain a term the first time it appears. Buttons say what they do in words
  ("Play", "Back", "Next"), not only with an icon.

**Contrast and colour**
- Text contrast at least 4.5:1 (3:1 for large text and for the outline of controls) in every theme.
- A High contrast theme exists and is chosen automatically when the device asks for more contrast.
- Meaning is never carried by colour alone.
- Windows forced-colours mode is supported (controls get outlines).

**Pointer and touch**
- Touch targets are at least 44 x 44 px on touch devices.
- Nothing needs hover, drag or a precise gesture. Every swipe has a button that does the same.

**Keyboard and screen readers**
- Everything works with the keyboard; focus is always visible; a "Skip to the content" link comes first.
- After in-app navigation, focus moves to the new page's heading.
- Icon buttons have accessible names. Tabs, the step list and option groups expose their state
  (`aria-selected`, `aria-current`, `aria-pressed`).
- Every animation has a text alternative on the same page: the step list with captions, and the
  pre-rendered lesson text.
- The lesson caption is a live region; the home carousel is not (it changes by itself).

**Motion**
- Three modes: Lively, Calm (slower transitions, 35% more reading time), Still (no movement).
  "Reduce motion" on the device selects Still by default.
- Anything that moves on its own can be paused with a visible button and pauses on hover and focus.
- Nothing flashes.

**Devices**
- Layout breakpoints: 1240, 1020, 980, 900, 760 and 640 px wide; a landscape-phone rule for heights
  under 520 px; a large-screen rule from 2000 px.
- No horizontal page scroll at any width from 320 px. On phones the diagram itself may scroll sideways
  (it keeps a minimum width so its text stays legible), with a hint that says so; full screen turns the
  phone sideways where the browser allows it.
- Works without JavaScript as readable text (the pre-rendered page), and prints as text.
- Installable to a home screen (web manifest and icons).

## Check before shipping a visual change

- [ ] 375 px, 768 px, 1280 px and 1920 px wide: no overflow, nothing cut off
- [ ] Text size "Largest" on a phone and on a laptop
- [ ] Each theme: readable, controls distinguishable
- [ ] Keyboard only: reach and operate everything, focus visible
- [ ] Animation "Still": nothing moves, nothing is lost
