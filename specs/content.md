# Content

`docs/AUTHORING.md` is the detailed guide to writing a lesson (file shape, the engine API, the quality bar,
how to check your work). This spec says what content exists and the rules it must meet.

## Structure

- **Track:** a subject, taught in order. Tracks are numbered `01`, `02`, … in the order a beginner meets them.
- **Lesson:** one concept. Id is kebab-case and never changes once published (it is the URL).
- **Path:** a goal. It is the subset of lessons that goal needs, in track order. A lesson can be in many paths.

Current tracks: 01 Python for AI, 02 Maths you can see, 03 Working with data, 04 Classical machine learning,
05 Deep learning, 06 Transformers & LLM internals, 07 AI engineering, 08 MLOps & LLMOps, 09 Forward deployed
engineering, 10 AI security & governance.

## Every lesson must

1. Teach one mechanism with an animation of 8 to 14 steps on small real numbers, computed in code.
2. Have one or two live controls, with captions and pictures that stay true at every control value.
3. Explain the technology in "Under the hood" (3 to 4 sections) before naming any tool.
4. List 4 to 7 real, maintained tools and say what each does underneath.
5. Place the concept in an end-to-end pipeline.
6. Give 3 to 5 pitfalls and 3 to 4 takeaways.
7. Cite 2 to 5 sources, primary where possible, each one checked to exist.
8. Be written for someone meeting the idea for the first time: plain words, short sentences, each term
   defined when it first appears, British spelling, no hype, no em dashes.
9. Pass `node tools/check.mjs <id>` with no ERROR and look right in `node tools/shot.mjs <id>`.

## Truth

- A number in a caption is produced by the same code that draws the picture.
- Do not state a fact from memory if it can be checked. Fetch the paper, the standard or the documentation.
- Avoid numbers that go stale (prices, a named model's limits, benchmark scores). If one is essential, say
  it is an example and when it applied.
- Laws and standards: give article numbers and dates only from the official text, say "as of <month year>",
  separate what is adopted from what is proposed, and say that the lesson is not legal advice.
- Security lessons are defensive: explain attacks at the level of public papers and standards, always with
  the controls. No working exploit payloads against real products.

## Review (required before a lesson ships)

A second agent, briefed as a senior specialist in the subject (data scientist, AI scientist, security
engineer, or lawyer-level regulatory reviewer), independently:

1. dumps every caption at default and extreme control values and recomputes every number;
2. looks at the storyboard image and confirms the picture shows what the caption says;
3. checks every claim against a primary source and every tool statement against current documentation;
4. checks every citation (URL resolves; title, authors and year are right);
5. fixes what is unambiguously wrong, and reports judgement calls instead of editing them.

## Adding a lesson (checklist)

- [ ] `L('<id>', '<Title>', '<one-sentence blurb>', '<path letters>')` in the right track in `curriculum.js`
- [ ] `lessons/<id>.js` written to `docs/AUTHORING.md`
- [ ] `node tools/check.mjs <id>` clean; storyboard looked at
- [ ] independent review done and corrections applied
- [ ] `SEARCH_NAME` entry in `seo.js` if people search by an abbreviation or another name
- [ ] `npm run build`, then `node tools/og.mjs <id>`
- [ ] consider adding it to `showcase.js`
