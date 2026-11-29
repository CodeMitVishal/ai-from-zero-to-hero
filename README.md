# AI from Zero to Hero

Every AI engineering concept, animated. A free, technology-agnostic course for four career paths:
**AI Engineer**, **Forward Deployed Engineer**, **AI / ML Engineer** and **Data Scientist**.

**Live site:** https://codemitvishal.github.io/ai-from-zero-to-hero/

If it helps you, you can [buy me a coffee](https://buymeacoffee.com/codemitvishal).

Each lesson is one concept, taught the same way:

1. **Watch it run.** A step-by-step animation of the mechanism on small, real numbers. Pause, scrub, change the speed, or drag a slider and watch the result recompute.
2. **Under the hood.** The underlying technology in plain language: the algorithm, the maths, and why it is designed that way.
3. **The tools.** Which libraries and services implement it, and what each one is doing underneath.
4. **The pipeline.** Where the concept sits end to end.

The curriculum has 95 concepts in 8 tracks, from a dot product to a deployed agent:

| # | Track | What it covers |
|---|---|---|
| 01 | Maths you can see | vectors, matrices, gradients, the chain rule, probability, entropy |
| 02 | Working with data | pipelines, SQL, EDA, cleaning, splits and leakage, metrics, statistics, A/B tests |
| 03 | Classical machine learning | regression, trees, ensembles, SVM, clustering, PCA |
| 04 | Deep learning | neurons, backpropagation, optimisers, normalisation, CNNs, RNNs, embeddings |
| 05 | Transformers & LLM internals | tokenisation, attention, the transformer block, sampling, KV cache, LoRA, quantisation |
| 06 | AI engineering | prompts, structured output, tools, RAG, agents, MCP, memory, evals, guardrails, caching |
| 07 | MLOps & LLMOps | lifecycle, serving, CI/CD, rollouts, drift, tracing, cost and latency |
| 08 | Forward deployed engineering | discovery, data integration, ontology, deployment, access control, evals, rollout |

The concept list was consolidated from widely used public curricula and primary sources. The reading list,
the per-concept notes and the corrections to commonly mis-stated facts are in
[docs/curriculum-research.md](docs/curriculum-research.md).

## How it is built

A static site with **no dependencies and no bundler**: plain HTML, CSS and ES modules, served as-is by GitHub Pages. One small Node script pre-renders a real HTML page for every lesson so search engines and AI assistants can read it.

```
index.html, learn/<id>/, path/<id>/, curriculum/   generated pages (do not edit by hand)
assets/css/site.css        design system: neumorphic surfaces, glass overlays, light and dark themes
assets/css/stage.css       styles for everything drawn inside an animation
assets/js/app.js           router and views (home, path, curriculum, lesson)
assets/js/curriculum.js    the map: tracks, lessons, which paths need which lesson
assets/js/engine/scene.js  pure scene builder: elements, steps, snapshots (also runs in Node)
assets/js/engine/render.js SVG renderer and tweening
assets/js/engine/player.js play / pause / step / speed
assets/js/presence.js      the live "online now" counter
assets/js/site.js          site address, repo and support link
assets/js/seo.js           page titles, descriptions and the home-page FAQ
lessons/<id>.js            one file per lesson: content plus its animation
tools/                     checker, storyboard screenshots, page generator, social cards
docs/AUTHORING.md          how to write a lesson
```

A lesson describes its animation declaratively: create elements once, then list steps that change them.
The engine snapshots every element after every step, so it can tween between any two steps, play
backwards, jump, and rebuild instantly when a slider moves.

## Run it locally

```bash
python -m http.server 8123
# open http://localhost:8123
```

## Add or edit a lesson

Read [docs/AUTHORING.md](docs/AUTHORING.md), copy an existing file in `lessons/`, then:

```bash
node tools/check.mjs my-lesson     # headless validation: structure, bounds, overflowing labels
node tools/shot.mjs my-lesson      # contact sheet of every step (.shots/my-lesson.png)
node tools/manifest.mjs            # refresh the list of published lessons
node tools/og.mjs my-lesson        # its 1200x630 social card (assets/og/)
node tools/build-pages.mjs         # regenerate the static pages, sitemap.xml and llms.txt
```

`storyboard.html?lesson=<id>` shows every step of a lesson on one page, which is handy when planning a video.

## Search and sharing

Every route is a real URL with its own pre-rendered HTML: `learn/<id>/`, `path/<id>/`, `curriculum/`.
Each page carries a specific title and description, a canonical link, Open Graph and Twitter tags with
its own social card, and schema.org structured data (`Course`, `LearningResource`, `BreadcrumbList`,
`FAQPage`). `sitemap.xml` lists all pages and `llms.txt` gives AI assistants a plain index.

Two things only the site owner can do: verify the site in Google Search Console and Bing Webmaster
Tools, and submit `sitemap.xml` there. Paste the Google verification code into
`assets/js/site.js` (`googleSiteVerification`) and rebuild. If the address changes (a custom domain,
a renamed repo), change `url` in the same file and rebuild.

## The live counter

GitHub Pages cannot run a server, so there is nothing to count visitors with. Instead each open tab joins
one topic on a public MQTT broker over WebSocket and publishes a small heartbeat; every tab counts the
distinct heartbeats it has heard in the last 70 seconds. The only thing sent is a random per-tab id: no
cookies, no personal data. Public brokers are best-effort, so the number can briefly be unavailable; for
guaranteed figures, point `assets/js/presence.js` at your own broker or a hosted realtime service.
