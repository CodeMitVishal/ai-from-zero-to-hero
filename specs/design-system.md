# Design system

The look is soft neumorphism for surfaces and glass for things that float. It must read as designed by a
person with a point of view. Everything is a token in `assets/css/site.css`; do not hard-code colours,
shadows, radii or font families in components.

## Depth has meaning

| Level | Looks like | Means | Used for |
|---|---|---|---|
| raised | soft shadow out | you can press it | buttons, chips, cards that are links |
| pressed | soft shadow in | selected, or a trough | active tab, selected option, slider track, the stage well |
| flat | quiet card with a hairline | information | panels, prose, badges |
| glass | translucent with blur | floats above the page | top bar, lesson drawer |

Never use raised for something that cannot be pressed. Never stack glass on glass. Panels people read
settings from (the Display panel, the privacy choice) are nearly opaque: legibility beats the effect.

## Tokens

- Surfaces and ink: `--bg --card --ink --ink-2 --ink-3 --line --line-strong --track`
- Shadows: `--raise --raise-sm --raise-xs --press --press-sm` (built from `--sh-d` and `--sh-l`)
- Glass: `--glass --glass-strong --glass-line --glass-shadow`
- Accent: `--accent` (from `--accent-l` on light surfaces, `--accent-d` on dark), `--accent-ink`, `--accent-soft`
- Diagram palette: `--c-ink --c-muted --c-blue --c-teal --c-green --c-amber --c-rose --c-violet`, plus `--stage-*`
- Radii: `--r-lg 26px`, `--r-md 18px`, `--r-sm 12px`. Page width: `--maxw`.
- Type: `--font-display` (headings), `--font-ui` (text), `--font-mono` (numbers, code), `--font-stage`
  (diagrams; fixed, because label widths are measured for it).
- Text size: every font size is written `calc(<px> * var(--fz))`. Headings that use `clamp()` use `--fzh`,
  which grows about half as fast. A new rule that sets a font size must follow this pattern.

## What a visitor can change (Display panel)

| Setting | Attribute | Values |
|---|---|---|
| Theme | `data-theme` | `light` Daylight, `paper` warm low-glare, `dark` Midnight, `contrast` black on white with outlines instead of shadows |
| Colour | `data-accent` | `indigo` (default), `teal`, `violet`, `rose`, `orange`, `green` |
| Font | `data-font` | `editorial` Fraunces + IBM Plex Sans (default), `modern` Plex Sans throughout, `easy` Atkinson Hyperlegible Next, `system` the device font |
| Text size | `--fzu` | 1, 1.15, 1.3, 1.5 |
| Animation | `data-motion` | `full`, `calm` (slower, more reading time), `off` (no movement) |

Defaults follow the device: dark mode, "more contrast", "reduce motion" and the browser's default font size
are respected until the visitor chooses otherwise.

### Adding a theme

1. Add `['<id>', '<Name>']` to `OPTIONS.theme.items` in `assets/js/prefs.js`.
2. Add a `[data-theme='<id>'] { … }` block in `site.css` that sets the surface, ink, shadow, glass and
   `--stage-*` tokens (copy the `paper` block). Dark themes also set `--accent: var(--accent-d)` and
   `color-scheme: dark`, and the lighter diagram palette.
3. Add a `.sw-<id>` swatch rule for the Display panel.
4. Check contrast: body text at least 4.5:1, large text and control outlines at least 3:1, in a lesson page
   and on the home page. Check a lesson's diagram: every tone must be readable on `--stage-surface`.

Adding an accent colour, a font or a motion mode follows the same shape: one line in `OPTIONS`, one CSS block.
Fonts are self-hosted: add the family to `tools/fetch-fonts.mjs`, run it, and name the licence in `legal.js`.

## Colour in diagrams

Colour carries meaning and stays consistent inside a lesson: blue = data, violet = model or learned weights,
amber = the thing in focus, green = correct, output or defence, rose = error, loss or attack, teal =
secondary data, ink and muted = neutral structure. Never rely on colour alone: label it too.

## Type

Headings: display font, weight 500, tight tracking. Eyebrows: 11.5px uppercase with wide tracking. Body:
16px/1.6. Captions under the animation: 17px, because they are read at a glance. Nothing a learner must
read is smaller than 13px at normal size.

## Motion

Motion explains; it never decorates. Transitions are 150 to 450 ms with a cubic ease. Lesson steps tween in
720 ms and then wait for a reading time proportional to the caption length. Anything that moves by itself
(the home carousel) has a visible pause button, pauses on hover and focus, and does not move at all when
animation is set to Still.

## Components

Top bar (glass): brand, Paths, Curriculum, AI news, Search, support, live counter, Display. Search opens the
"Find a lesson" dialog (feature 006, also `/` and Ctrl+K): an opaque panel over a dimmed page, because
people read results from it. Lesson page: the studio, one
screen that fills the window under the top bar (feature 005): header (breadcrumb, title, tagline), Steps rail
on the left (progress, step list, the quiz as last step), stage card in the middle (well, or the quiz in its
place, and the dock), explanation and inputs on the right. Lists and long texts scroll inside their column,
never the page. Landscape tablets use two columns; phones and portrait tablets stack the blocks, with Steps
and inputs folded on phones. Below the studio: one article (In short, How it works, Where it fits, Tools,
Common mistakes, Quiz, Sources, More in this track), support card, pager.
Home: hero with carousel, picture reel, paths, anatomy strip, track map, FAQ. Reuse these before inventing
a new component, and keep one way of doing each thing (one button style per level, one card style).

## Do not

- Add gradients on text, emoji as icons, glow effects, or more than one accent colour on a screen.
- Add a shadow style, radius or colour that is not a token.
- Shrink text to make something fit. Change the layout instead.
