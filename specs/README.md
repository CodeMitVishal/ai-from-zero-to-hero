# Specs

Read `constitution.md`, then only the rows below that match your change. Each spec stands alone.

The specs are the source of truth for this project. Code follows them. When the two disagree, either the
code is wrong or the spec is out of date: fix whichever it is in the same change.

| Spec | Read it when you |
|---|---|
| [constitution.md](constitution.md) | start any work. Ten rules that never bend. |
| [product.md](product.md) | need to know who the site is for and what is out of scope. |
| [architecture.md](architecture.md) | touch code: files, routes, the animation engine, the build. |
| [design-system.md](design-system.md) | touch anything visual: depth, themes, colour, fonts, motion, components. |
| [content.md](content.md) | add or change a lesson, a track or a path. |
| [accessibility.md](accessibility.md) | touch layout, controls, text or motion. |
| [privacy-security.md](privacy-security.md) | store anything, load anything, or connect to anything. |
| [seo.md](seo.md) | add a page, a lesson title or anything search engines read. |
| [workflow.md](workflow.md) | want to know how a change is built, reviewed and shipped. |
| [decisions.md](decisions.md) | wonder why something is the way it is. |
| [templates/feature.md](templates/feature.md) | start a new feature. |
| [features/](features/) | want the spec of a shipped feature. |

## How to ask for a change

A one-line prompt is enough. The agent expands it into a spec, shows the acceptance criteria, then builds.

- "Add a lesson on `<concept>` to the `<track>` track."
- "Add a track on `<topic>` with these lessons: …"
- "Add a new learning path for `<role>`."
- "Add a theme called `<name>`: `<mood, colours>`."
- "Change `<component>` so that `<behaviour>`."

Each of these maps to a section in a spec that says exactly which files change and how to check the result.
