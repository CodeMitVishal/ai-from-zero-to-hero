# tools/ — Node scripts run from the repo root (no dependencies)

Loaded only when you work in this folder.

| Script | Does |
|---|---|
| build-pages.mjs | `npm run build`: every static page, sitemap, robots, llms.txt, ready.js, version stamp |
| check.mjs | `npm run check`: validates lessons and quizzes; must print no ERROR |
| steps.mjs | prints a lesson's numbered animation steps (for quizzes) |
| shot.mjs, og.mjs, pageshot.mjs, thumb.mjs | screenshots and social cards (need `npm run serve`) |
| video.mjs, soundtrack.mjs | the product video from promo.html into media/ (not committed; needs ffmpeg). `video.mjs --info` prints scene timings |
| indexnow.mjs | tells Bing and others about every page, after Pages has published |
| fetch-fonts.mjs, manifest.mjs | self-hosted fonts, web manifest |

A new page type needs: a route in seo.js, a view in assets/js/views/pages.js plus its router line in app.js, a prerender in build-pages.mjs, and its folder in
the root `.ignore` (build output stays out of search).
