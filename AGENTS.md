# Instructions for coding agents

This project is built **spec first**. Before you change anything, read the specs. They are short.

1. `specs/constitution.md` — rules that never bend. If a request conflicts with one, say so and stop.
2. `specs/README.md` — which spec covers which kind of change.
3. The spec for the area you are touching (`architecture`, `design-system`, `content`, `accessibility`, `privacy-security`, `seo`).
4. `specs/workflow.md` — how a change goes from prompt to published, and the definition of done.

## How to handle a request

- **A new lesson or track:** follow `specs/content.md` and `docs/AUTHORING.md`. Add the lesson to `assets/js/curriculum.js`, write `lessons/<id>.js`, have it fact-checked against primary sources, then build.
- **A new feature or a design change:** write `specs/features/<nnn>-<name>.md` from `specs/templates/feature.md` first (what, why, acceptance criteria), then plan, then build, then check every acceptance criterion.
- **A decision that changes the architecture, the design system, privacy or the licence:** add an entry to `specs/decisions.md` and update the spec it changes in the same commit.
- **Anything unclear:** ask one question, then carry on with what does not depend on the answer.

## Commands

```
npm run check                 validate every lesson (must print no ERROR)
node tools/check.mjs <id>     validate one lesson
node tools/shot.mjs <id>      storyboard image of one lesson into .shots/ (needs npm run serve)
npm run build                 regenerate ready.js, every static page, sitemap, robots.txt, llms.txt
node tools/og.mjs <id>        social card for a lesson (needs npm run serve; one at a time)
npm run serve                 local server on port 8123
node tools/video.mjs          render the product video from promo.html into media/ (needs npm run serve and ffmpeg)
node tools/video.mjs --info   scene timings, and media/promo-timing.json for the soundtrack
node tools/soundtrack.mjs     compose the original music for the video and add it (media/ is not committed)
node tools/thumb.mjs          YouTube thumbnails from thumb.html presets into media/ (needs npm run serve)
node tools/indexnow.mjs       tell Bing and other IndexNow engines about every page (after Pages has published)
```

## Always

- Generated files (`index.html`, `learn/`, `path/`, `curriculum/`, `privacy/`, `terms/`, `404.html`, `sitemap.xml`, `robots.txt`, `llms.txt`, `manifest.webmanifest`, `assets/js/ready.js`, `assets/js/version.js`, `version.json`, `assets/css/fonts.css`) are never edited by hand. Change the source and run the build.
- No dependencies, no bundler, no framework, no third-party requests.
- Commits: one short subject line, no body, no co-author or tool attribution, authored as the repository owner.
