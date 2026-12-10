# Architecture

A static site. No server code, no dependencies, no bundler. GitHub Pages serves the repository root of
`main` as files (`.nojekyll` is present).

## Layout

```
assets/js/site.js          facts about the site: name, URL, repo, support link, legal contact
assets/js/curriculum.js    PATHS and TRACKS: every lesson id, title, blurb and the paths it belongs to
assets/js/seo.js           routes, page titles, descriptions, FAQ
assets/js/legal.js         privacy notice and terms, as data
assets/js/showcase.js      which lessons the home page carousel and picture reel show
assets/js/quiz.js          the lesson quiz game and spaced review (feature 004); progress in localStorage azh:quiz
quizzes/<id>.js            five questions per lesson, written only from that lesson; validated by tools/check.mjs
assets/js/updates.js       the public changelog: /updates/, the home page "New" line and feed.xml (RSS)
assets/js/langnote.js      the one-line "lessons are in English" note, per browser language
assets/js/boot.js          classic script in <head>: applies saved display settings before first paint
assets/js/prefs.js         Display panel + the privacy choice; one JSON object in localStorage
assets/js/presence.js      optional live counter (minimal MQTT over WebSocket)
assets/js/app.js           the shell: header links, language note, live counter, router, newer-version check
assets/js/search.js        "Find a lesson": the search dialog in the top bar (feature 006)
assets/js/ui.js            what every view shares: links, icons, progress, footer, page meta, nav state
assets/js/views/home.js    the home page (hero, showcase, coverflow of lessons, paths)
assets/js/views/lesson.js  a lesson: one-screen studio (steps, animation, explanation, inputs), article, quiz
assets/js/views/pages.js   curriculum, a path, AI news, quiz review, what's new, privacy, terms
assets/js/engine/scene.js  pure scene builder; runs in Node and the browser
assets/js/engine/render.js SVG renderer (class Stage)
assets/js/engine/player.js playback (class Player)
assets/js/engine/motion.js the visitor's motion setting, read by renderer and player
assets/js/ready.js         GENERATED list of published lesson ids (have a file, build, not draft: true)
assets/js/published.js     counts and lists of published lessons: use these for anything a visitor reads
assets/css/site.css        design system and page layout
assets/css/stage.css       styles for elements inside a lesson's SVG stage
assets/css/fonts.css       GENERATED @font-face rules for the self-hosted fonts
assets/fonts/              self-hosted woff2 files
assets/og/                 1200x630 social cards, one per lesson
lessons/<id>.js            one lesson each
tools/                     Node scripts: check, shot, pageshot, manifest, build-pages, og, fetch-fonts, video, soundtrack
promo.html                 the product video as a page that can draw any instant (tools/video.mjs renders it)
docs/AUTHORING.md          how to write a lesson (the engine API and the quality bar)
specs/                     this folder
AGENTS.md, */AGENTS.md     agent instructions: root (always loaded) and per folder (lessons, quizzes, assets/js, tools), D17
.claude/skills/            agent workflows loaded on demand: new-lesson, new-quiz, publish
.ignore                    keeps build output out of agent and ripgrep searches
```

Generated and never edited by hand: `index.html`, `curriculum/`, `path/`, `learn/`, `privacy/`, `terms/`,
`review/`, `updates/`, `news/`, `404.html`, `sitemap.xml`, `robots.txt`, `llms.txt`, `feed.xml`, `manifest.webmanifest`,
`version.json`, `assets/js/ready.js`, `assets/js/version.js`, `assets/css/fonts.css`. All are listed in `.ignore`.

## Routes

| URL | View | Source of content |
|---|---|---|
| `/` | home | `views/home.js`, `showcase.js`, `seo.js` FAQ |
| `curriculum/` | all tracks | `curriculum.js` |
| `path/<pathId>/` | one path, in order | `curriculum.js` |
| `learn/<lessonId>/` | a lesson. `?path=<id>` keeps the path's order, `?step=<n>` opens a step | `lessons/<id>.js` |
| `privacy/`, `terms/` | legal pages | `legal.js` |

Every route exists twice, on purpose: as a pre-rendered HTML file with the page's full text (for search
engines, AI assistants and visitors without JavaScript), and as a view in `views/` (routed by `app.js`), which replaces that
text with the interactive version on load and then navigates with the History API. Both render from the
same data modules, so they cannot drift. All links are built from `BASE` so the site works under a sub-path.

## The animation engine

A lesson's `build(s)` creates elements once and declares steps. After each step the engine snapshots every
element, so playback can tween between any two steps, jump, go backwards, and rebuild when a control
changes. The stage is 1000 x 560; `x, y` is an element's centre.

- `scene.js` is pure: `createScene(build, params)` returns `{ types, pre, steps[{title, caption, snap}], controls }`.
  It has no DOM access, which is why `tools/check.mjs` and the page builder can run every lesson in Node.
- `render.js` `Stage` draws a scene into an `<svg>`: `setScene`, `goto(index, {animate, duration})`,
  `frame(a, b, k)` (one exact in-between frame, no timers; used for video), `destroy`.
- `player.js` `Player` owns timing: `play, pause, toggle, next, prev, seek, restart, setSpeed`.
- `motion.js` scales transition and reading time (`calm`) or disables tweening (`off`).

New element types are added in `scene.js` (factory + size function) and `render.js` (drawer), documented in
`docs/AUTHORING.md`, and measured by `tools/check.mjs`. Do not add lesson-specific drawing code elsewhere.

## Settings

Display settings are attributes on `<html>`: `data-theme`, `data-accent`, `data-font`, `data-motion`, and the
custom property `--fzu` (text size). `boot.js` applies them before paint; `prefs.js` changes and saves them.
CSS reads them; JavaScript reads only `data-motion` (through `motion.js`). To add an option, extend
`OPTIONS` in `prefs.js` and add CSS for the new attribute value. Nothing else changes.

## Build

`npm run build` = `tools/manifest.mjs` (writes `ready.js`) then `tools/build-pages.mjs` (every static page,
sitemap, robots.txt, llms.txt, web manifest). Run it after changing a lesson, the curriculum, `site.js`,
`seo.js`, `legal.js` or the page shell. The page shell (head, top bar) lives only in `build-pages.mjs`.

## Adding things

| To add | Change |
|---|---|
| a lesson | one `L(...)` line in `curriculum.js`; `lessons/<id>.js`; optional `SEARCH_NAME` entry in `seo.js`; build; `node tools/og.mjs <id>` |
| a track | a new object in `TRACKS` (give it the next `no`), then its lessons |
| a path | a new entry in `PATHS` with a unique one-letter `code`, add that letter to its lessons, add its name to `ROADMAP` in `seo.js`, add an icon to `ICON` in `ui.js` if needed |
| a page | a route in `seo.js`, a view in `views/pages.js` and its line in the router in `app.js`, a body and an `out(...)` call in `build-pages.mjs` |
| a theme, colour, font or motion mode | `OPTIONS` in `prefs.js` + a CSS block in `site.css` (see design-system.md) |
