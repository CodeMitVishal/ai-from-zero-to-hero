# Instructions for coding agents

AI from Zero to Hero: a free, static, animated AI course on GitHub Pages. Built **spec first**.

## Read only what your change needs

1. `specs/constitution.md` always. These are rules that never bend: if a request conflicts with one, say so and stop.
2. Then only the specs that `specs/README.md` maps to your change. Don't read all of them.
3. Each code folder has its own short `AGENTS.md`, which loads when you work there: `lessons/`, `quizzes/`, `assets/js/`, `tools/`.
4. Workflows are skills: `new-lesson`, `new-quiz`, and `/publish` (the owner starts it).

- **New feature or design change:** write `specs/features/<nnn>-<name>.md` from `specs/templates/feature.md` first. Then plan, build, and check every acceptance criterion (`specs/workflow.md`).
- **Change to architecture, design system, privacy or licence:** add an entry to `specs/decisions.md` and update that spec in the same commit.
- **Anything unclear:** ask one question, then carry on with what doesn't depend on the answer.

## Always

- **Never edit generated files by hand.** Change the source and run `npm run build`. They are listed in the root `.ignore`, so search skips them; to check one, read it by its path. They are:
  - `index.html`, `404.html`;
  - `learn/`, `path/`, `curriculum/`, `privacy/`, `terms/`, `review/`, `updates/`, `news/`;
  - `sitemap.xml`, `robots.txt`, `llms.txt`, `feed.xml`, `manifest.webmanifest`, `version.json`;
  - `assets/js/ready.js`, `assets/js/version.js`, `assets/css/fonts.css`.
- No dependencies, no bundler, no framework, no third-party requests.
- Commits: one short subject line, no body, no co-author or tool attribution, authored as the repository owner with the no-reply address (see the publish skill).
- In big files, read the section you need, not the whole file. For example, `grep -n "^// ----" assets/js/app.js` lists app.js's sections.

## Commands

```
npm run check            validate every lesson and quiz (must print no ERROR)
npm run build            regenerate every page, sitemap, llms.txt, version stamp
npm run serve            local server on port 8123
node tools/check.mjs <id>   node tools/steps.mjs <id>   node tools/shot.mjs <id>
```
Video, thumbnails, social cards and IndexNow: see `tools/AGENTS.md`.
