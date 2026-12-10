# Authoring a lesson

One lesson = one file, `lessons/<id>.js`, whose id is listed in `assets/js/curriculum.js`.
Read `lessons/self-attention.js` (matrices, bars, a select control), `lessons/gradient-descent.js`
(plots, code panel, sliders, a loop of steps) and `lessons/rag-pipeline.js` (boxes, arrows, frames,
a pipeline) before writing one. They are the reference for tone, depth and layout.

This guide is the detailed half of `specs/content.md`, which lists the rules every lesson must meet and the
independent review each one gets before it ships.

## What a lesson is for

Each lesson teaches **the underlying mechanism** of one concept, then names the tools that implement it.
Tools change every year; the mechanism does not. So:

1. The animation shows the mechanism running on small, real numbers a viewer can check by hand.
2. "Under the hood" explains the technology in plain language: the algorithm, the maths, why it is built that way.
3. "Tools" says which libraries or services do this and **what each one is doing underneath**.
4. "Pipeline" places the concept in the end-to-end system it belongs to.

## File shape

```js
export default {
  id: 'my-concept',                 // must equal the file name and the id in curriculum.js
  title: 'My concept',
  tagline: 'One sentence, under 150 characters, that says what it is and why it matters.',

  mechanism: [                      // "Under the hood": 3–4 sections
    { h: 'Short heading', p: ['Paragraph.', 'Second paragraph.'], formula: 'optional, plain Unicode' },
  ],
  toolsNote: 'Optional one-line framing shown above the tools.',
  tools: [                          // 4–7 real tools
    { name: 'PyTorch', kind: 'framework', note: 'What it does for this concept, mechanically.' },
  ],
  pipeline: { stages: ['A', 'B', 'C', 'D'], active: 2, note: 'Where this sits and why.' },
  pitfalls: ['3–5 real mistakes or misconceptions, each one or two sentences.'],
  takeaways: ['3–4 sentences a learner should remember.'],
  sources: [{ title: 'Author, "Title" (year)', url: 'https://…' }],   // 2–5, primary where possible

  build(s) { /* the animation, see below */ },
};
```

## The stage

The stage is a **1000 × 560** canvas. `x, y` is always the **centre** of an element.
You create elements once, then describe steps. After each step the engine snapshots every element,
so it can tween between any two steps, play backwards, and jump.

```js
build(s) {
  const a = s.box({ x: 200, y: 280, label: 'Input', tone: 'blue' });
  const b = s.box({ x: 500, y: 280, label: 'Model', opacity: 0 });   // hidden until a step shows it
  const ab = s.arrow({ from: a, to: b, opacity: 0, progress: 0 });

  s.step('Short title', 'One or two sentences of narration, max 260 characters.', () => {
    b.show();
    ab.set({ opacity: 1, progress: 1 });     // the arrow draws itself
  });
}
```

Props persist until changed. Anything numeric tweens (position, size, opacity, bar values, matrix
values, plot points). Strings and tones switch.

### Elements

| Call | Draws | Key props |
|---|---|---|
| `s.box({...})` | rounded rectangle | `x y w h label sub tone variant('soft'\|'solid'\|'outline'\|'ghost') size mono radius` |
| `s.circle({...})` | circle (neuron, node) | `x y r label sub tone variant size` |
| `s.text({...})` | free text, `\n` for lines | `x y text size weight anchor('start'\|'middle'\|'end') tone mono italic` |
| `s.number({...})` | text whose number tweens | `x y value digits prefix suffix size tone anchor` |
| `s.token({...})` / `s.tokens(words, {x,y,gap,size,tone})` | monospace pill(s); `tokens` lays out a centred row and returns handles | `text` |
| `s.arrow({...})` | arrow between elements or points | `from to` (element handle or `{x,y}`), `fromSide toSide('left'\|'right'\|'top'\|'bottom')`, `bend label tone width dashed flow head progress(0–1) gap` |
| `s.frame({...})` | dashed labelled container | `x y w h label tone` |
| `s.matrix({...})` | heat-map grid | `x y cell gap values(2-D array) range[lo,hi] diverging showValues digits rowLabels colLabels title tone hl([[r,c],…]) hlRow hlCol` |
| `s.bars({...})` | bar chart | `x y w h values labels max tone hl(index or array) hlTone showValues digits horizontal labelW title` |
| `s.plot({...})` | 2-D chart | `x y w h xRange yRange xLabel yLabel title grid ticks` plus `series:[{points:[[x,y],…],tone,width,dashed,opacity}]`, `points:[{x,y,tone,r,hollow,opacity}]`, `marks:[{x,y,tone,r,label,labelAt,opacity}]` (labelAt: above, below, left or right), `lines:[{x1,y1,x2,y2,tone,width,dashed,opacity}]`, `regions:[{x0,y0,x1,y1,tone,opacity}]` (all in data coordinates) |
| `s.code({...})` | code / pseudo-code panel | `x y w lines hl([lineIndex,…]) title size` |
| `s.packet({...})` | small solid dot, drawn on top (a unit of data moving) | `x y r tone` |

Common to all: `opacity scale dim glow` (glow only draws on boxes and circles).
Tones: `ink muted blue teal green amber rose violet`.

### Handle methods

`el.set({...})`, `el.show()`, `el.hide()`, `el.moveTo(x, y)`, `el.moveBy(dx, dy)`, `el.at(other, dx, dy)`,
`el.tone('green')`, `el.glow()`, `el.glow(false)`, `el.dim()`, `el.pulse()` (one-shot emphasis on entering the step).

Scene helpers: `s.show(a, b, [c, d])`, `s.hide(...)`, `s.spotlight(a, b)` (dim everything else; call with no
arguments to clear), `s.all()`.

### Live controls

```js
const lr = s.slider('lr', { label: 'Learning rate', min: 0.05, max: 1, step: 0.05, value: 0.2 });
const which = s.select('token', { label: 'Query token', options: ['the', 'cat'], value: 'cat' });
const masked = s.toggle('mask', { label: 'Causal mask', value: false });
```

Call them at the top of `build`. When the viewer changes one, `build` runs again with the new value and the
stage tweens to the new state. **Compute everything from the control values** so numbers, captions and
visuals all stay true. Keep the number and order of elements independent of control values where you can
(array lengths inside one element may change). Most lessons should have one or two controls; a lesson with
none needs a reason.

### Maths helpers: `s.u`

`range(n, fn)`, `clamp`, `lerp`, `dot`, `norm`, `cosine`, `sigmoid`, `relu`, `softmax(v, temperature)`,
`sum`, `mean`, `round(v, d)`, `rng(seed)` (always seed: builds must be deterministic, never use
`Math.random`), `gauss(rand)`, `spread(n, cx, spacing)`, `sample(fn, a, b, n)` for plot series.

### Things that bite

- Plot `marks` are not clipped to the axes; clamp their coordinates yourself. `series`, `points`, `lines`
  and `regions` are clipped.
- To morph a plot line between steps keep the same number of points in the series.
- An element created inside a step is invisible in earlier steps. Prefer creating everything up front, hidden.
- Text does not wrap. Break lines with `\n`, and make boxes wide enough: the checker measures labels.
- An arrow to a hidden element still draws. Hide the arrow too.
- `matrix` values are a 2-D array, even for a single row: `[[1, 2, 3]]`.

## Quality bar

**Animation**

- 8 to 14 steps. Every step must change something visible. Step 1 sets the scene; the last step shows the
  whole picture and says the one thing to remember.
- Use real numbers and compute them in code. If the caption says `0.62`, the code computed `0.62`.
  Small enough to check by hand: 3–6 tokens, 2–4 dimensions, 6–12 data points.
- Fill the stage. Nothing important smaller than 13 px text; primary elements should be big. Leave 20 px
  margin at the edges. Do not put two things on top of each other.
- Colour carries meaning and stays consistent inside a lesson (for example: blue = data, violet = model /
  learned weights, amber = the thing in focus, green = correct / output, rose = error / loss, teal = secondary
  data, ink and muted = neutral structure).
- Step titles are 2–5 words. Captions are one or two plain sentences, at most 260 characters, written for
  someone hearing the idea for the first time. Say what is happening and why, not what colour it is.

**Writing**

- Plain, direct, British spelling (tokenise, normalise, optimiser). No hype, no filler, no rhetorical
  questions. No em dashes; use commas, colons or full stops.
- Write for every age and background. Short sentences. Define a term the first time it appears. A reader
  with no technical training should be able to follow the captions on their own.
- Explain the mechanism before naming any tool. Never say "use X" without saying what X does.
- Every factual claim must be one you can stand behind. Read your concept's entry in
  `docs/curriculum-research.md`, including its "Watch out" line, and follow it. Prefer the original paper
  or official documentation as a source. Only cite URLs you are confident exist; take them from the
  research file when unsure.
- Avoid numbers that go stale (prices, a named model's context size, benchmark scores). If one is
  essential, say it is an example and when it applied.

## Check your work

```bash
node tools/check.mjs my-concept              # must pass with no ERROR; fix warnings that are real
node tools/shot.mjs my-concept               # writes .shots/my-concept.png: every step as a contact sheet
node tools/shot.mjs my-concept --cols 2      # larger frames
node tools/shot.mjs my-concept --step 5      # one step, large
node tools/shot.mjs my-concept --p '{"lr":0.9}' --theme dark
```

The screenshot tool needs the dev server running (`python -m http.server 8123` from the repo root).
**Look at the image.** The checker catches off-stage elements and overflowing labels; only your eyes catch
an ugly layout, a crossing arrow, or a step where nothing seems to happen.

The viewer can change theme, text size and animation speed (the Display panel). You do not need to do
anything for that: use tones, never hard-coded colours, and the diagram follows the theme. Text inside the
diagram keeps one font and does not grow with the text-size setting, which is why 13 px is the minimum.

To publish a new or changed lesson run `npm run build` (the manifest, then the static pages and sitemap) and
`node tools/og.mjs <id>` for its social card. The lesson's page title for search comes from
`assets/js/seo.js`; add an entry to `SEARCH_NAME` there if people search for the concept by an abbreviation.

To keep a lesson in the repo without publishing it (for example while it waits for review), add
`draft: true` to its default export. The manifest skips it, so it gets no page, no sitemap entry and is
not counted anywhere on the site.

## The quiz (quizzes/<id>.js)

Every lesson ends with a 5-question quiz, played as a small game and brought back for spaced review
(feature 004). One file per lesson, `quizzes/<id>.js`; `quizzes/self-attention.js` is the reference.

```js
export default [
  { q: 'Question?', a: 'The correct option', wrong: ['Wrong 1', 'Wrong 2', 'Wrong 3'], why: 'Why the answer is right.' },
  { q: 'A statement that is true or false.', a: false, why: 'What is actually true.' },
  { q: 'Compute something from the numbers on screen?', num: 2.96, tol: 0.005, why: 'The working: 1.8 × 1.6 + 0.2 × 0.4 = 2.96.' },
];
```

Rules (`npm run check` enforces the mechanical ones):

- **The animation is the lesson, so the quiz uses it.** Every question has `step: N`, the animation step (1-based,
  list them with `node tools/steps.mjs <id>`) that teaches it: a wrong answer offers "Watch step N again", which
  replays that step. At least 2 questions are picture questions with `show: N`: that step plays inside the card and
  the question is about what it shows ("what is happening here", "why this value", "what happens next").

- **Source: this lesson only.** Every fact must be stated in the lesson file (mechanism, tools, pipeline,
  pitfalls, takeaways, step captions or its numbers). No outside knowledge, nothing the lesson does not say.
- **Five questions, mixed:** at least one on the mechanism, one built on a common mistake (from `pitfalls`),
  one on where it fits or which tool does what, and where the lesson shows numbers, one `num` question whose
  answer appears literally in the lesson text or captions. At most one true/false.
- **Test understanding, not recall of wording.** Ask why, what happens if, which one; avoid copying a sentence
  and blanking a word.
- **Wrong options are plausible** misconceptions of the same length and style as the answer. No "all/none of
  the above", no jokes, no trick wording, no negatives like "which is NOT" unless unavoidable.
- `a` is the correct option's text (options are shuffled on screen). 2–4 options in total, unique.
- `why` (20–320 chars) explains the answer, and for a misconception says what is actually true.
- Plain English, short sentences, no em dashes. Question ≤ 200 chars, options ≤ 110.
