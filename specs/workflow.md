# Workflow

Spec-driven: decide what and why in writing, then how, then build, then check against what was written.

## The six steps

1. **Specify.** Turn the request into a short spec: the user it is for, what they can do afterwards, and
   acceptance criteria that can be checked. For a feature, copy `specs/templates/feature.md` to
   `specs/features/<nnn>-<name>.md`. For a lesson, the spec is its `curriculum.js` line plus a brief:
   mechanism to show, numbers to compute, controls, sources to verify against.
2. **Clarify.** List open questions. Ask the owner only what cannot be decided from the specs.
3. **Plan.** Name the files that change, and check the plan against `constitution.md`, `architecture.md`,
   `design-system.md`, `accessibility.md` and `privacy-security.md`. If the plan needs a rule to change,
   record it in `decisions.md` first.
4. **Tasks.** Split into small, ordered steps. Independent lessons can be built in parallel.
5. **Build.** Builder agents write; they touch only their own files.
6. **Verify.** A separate reviewer checks the result against the acceptance criteria and the facts
   against primary sources. Then test on real sizes, build, and publish.

## Roles

| Role | Does | Must not |
|---|---|---|
| Builder | writes lessons or code to the spec, runs the checker, looks at the storyboard | edit files outside its task, run git or the build |
| Reviewer | independent fact-check and UX review, briefed as a senior specialist in the subject (see content.md) | rewrite style it merely dislikes |
| Lead | writes the spec, splits the work, integrates, tests, publishes | skip the review |

Builder and reviewer are always different agents.

## Context for agents

Agents read the root AGENTS.md, the constitution, and only the specs and folder AGENTS.md files for the area they change (D17). Briefs for helper agents point at those files and the matching skill instead of restating rules.

## Definition of done

- [ ] Acceptance criteria in the spec are each demonstrated
- [ ] `npm run check` prints no ERROR
- [ ] New or changed lessons have been independently reviewed and corrections applied
- [ ] Checked at 375, 768, 1280 and 1920 px; at the largest text size; in every theme; with animation off
- [ ] No console errors; no request to another host (other than the opt-in live counter)
- [ ] Specs updated if behaviour, design, privacy or structure changed
- [ ] A dated entry added at the top of `assets/js/updates.js` for anything a learner would notice
- [ ] `npm run build` run; social cards made for new lessons
- [ ] Committed and pushed; the live site checked

## Publishing

`main` is the live site (GitHub Pages serves the repository root). Commit with one short subject line, no
body and no co-author or tool attribution, authored as the repository owner. After pushing, wait for the
Pages build and open the live URL to confirm.

## Honest reporting

Say what was checked and what was not. If a source could not be reached, say which. If something is a
judgement call, list it for the owner instead of deciding silently.
