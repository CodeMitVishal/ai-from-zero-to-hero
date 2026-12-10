# assets/js/ — the site's ES modules (no framework, no bundler, no dependencies)

Loaded only when you work in this folder. Architecture: `specs/architecture.md`. Visuals: `specs/design-system.md`.
Anything stored or fetched: `specs/privacy-security.md` (every localStorage key is listed there and in legal.js).

| File | What it is |
|---|---|
| app.js | router and every view. List its sections with `grep -n "^// ----" assets/js/app.js`, then read only the one you need |
| quiz.js | quiz game, spaced review (Leitner boxes), progress in `azh:quiz` |
| engine/ | scene.js (build → steps), render.js (Stage, SVG), player.js (play/seek), motion.js |
| curriculum.js | tracks, lessons, paths: the course map. seo.js: titles, routes, structured data |
| prefs.js | theme, motion, text size, `clearAll()`. legal.js: privacy and terms text |
| updates.js | the public changelog: add a dated entry for anything a learner notices |
| site.js | site constants (base URL, repo). boot.js, langnote.js, presence.js, news.js, showcase.js, hero-scene.js: small single-purpose modules |

Generated, never edit: `ready.js`, `version.js` (run `npm run build`).
After a change: `node --check <file>`, `npm run build`, then check it in the browser (`npm run serve`, port 8123).
