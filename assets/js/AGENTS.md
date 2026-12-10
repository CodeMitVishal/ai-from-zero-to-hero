# assets/js/ — the site's ES modules (no framework, no bundler, no dependencies)

Loaded only when you work in this folder. Architecture: `specs/architecture.md`. Visuals: `specs/design-system.md`.
Anything stored or fetched: `specs/privacy-security.md` (every localStorage key is listed there and in legal.js).

| File | What it is |
|---|---|
| app.js | the shell only: header links, language note, live counter, router, newer-version check (about 170 lines) |
| ui.js | shared by every view: `href`, `esc`, `ic`/`ICON`, progress `store`, `footer`, `setMeta`, `notFound`, `nav` (cleanup + token), `hooks` |
| views/lesson.js | a lesson page: the one-screen studio (steps, animation, explanation, inputs), the article, the quiz. Open this for anything on a lesson |
| views/home.js | the home page: hero, showcase, coverflow, paths |
| views/pages.js | curriculum, path, AI news, quiz review, what's new, privacy, terms |
| search.js | "Find a lesson": the top-bar search dialog over the lesson list (feature 006) |
| quiz.js | quiz game, spaced review (Leitner boxes), progress in `azh:quiz` |
| engine/ | scene.js (build → steps), render.js (Stage, SVG), player.js (play/seek), motion.js |
| curriculum.js | tracks, lessons, paths: the course map. seo.js: titles, routes, structured data |
| prefs.js | theme, motion, text size, `clearAll()`. legal.js: privacy and terms text |
| updates.js | the public changelog: add a dated entry for anything a learner notices |
| site.js | site constants (base URL, repo). boot.js, langnote.js, presence.js, news.js, showcase.js, hero-scene.js: small single-purpose modules |

Generated, never edit: `ready.js`, `version.js` (run `npm run build`).
A view sets `nav.cleanup` to undo its listeners and timers; an async view checks `tk === nav.token` before writing to the page.
After a change: `node --check <file>`, `npm run build`, then check it in the browser (`npm run serve`, port 8123).
