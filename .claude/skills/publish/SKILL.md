---
name: publish
description: Check, build, commit, push and verify the live site, then notify IndexNow. Use when the owner asks to publish, push or deploy.
disable-model-invocation: true
---

# Publish the site

Run from the repo root. Stop and report at the first failure.

1. `npm run check` must end with `N/N lessons pass` and print no ERROR.
2. `npm run build`. It regenerates every page and stamps the version.
3. Look at `git status --short`. Make sure there are no secrets, no `media/`, no `.shots/`, and no `.claude/settings.local.json`.
4. Commit. Use one short subject line, no body, and no co-author or tool attribution. The identity is the owner's no-reply address:
   ```
   GIT_AUTHOR_NAME="Vishal Singh" GIT_AUTHOR_EMAIL="37198555+CodeMitVishal@users.noreply.github.com" \
   GIT_COMMITTER_NAME="Vishal Singh" GIT_COMMITTER_EMAIL="37198555+CodeMitVishal@users.noreply.github.com" \
   git commit -m "<subject>"
   ```
5. `git push origin main`.
6. Poll `https://codemitvishal.github.io/ai-from-zero-to-hero/version.json` every 15 s, with a cache-busting query, until `version` equals the one in the local `version.json`. That usually takes 1–3 minutes.
7. `node tools/indexnow.mjs`.
8. Report the commit hash, the live version, and anything that was skipped.
