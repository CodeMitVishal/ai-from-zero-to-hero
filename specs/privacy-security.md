# Privacy, security and compliance

This is an engineering record of what the site does and which rules were considered. It is not legal
advice. The public wording lives in `assets/js/legal.js` (the privacy notice and the terms) and must
always match this file and the code.

## Data inventory

| What | Where | Leaves the device? | Basis |
|---|---|---|---|
| Lesson progress (`azh:done`) | localStorage | no | needed for a feature the visitor uses |
| Display settings and the live-counter choice (`azh:prefs`) | localStorage | no | needed for a feature the visitor uses |
| Page requests (IP address, user agent) | GitHub Pages server logs | to the host, as with any website | legitimate interest in serving the site |
| Live counter: a random per-tab id | WebSocket to a public MQTT relay | yes, and the relay sees the IP address | consent: off until turned on, can be turned off at any time |

| AI news: requests to hn.algolia.com, blog.google, api.github.com | the visitor's browser, after they press Load | yes, those services see the IP address | consent: nothing loads before the click; "Always load" is an opt-in stored in azh:prefs |
| Lesson layout (azh:layout) | localStorage | no | no longer written since 2026-12-10 (feature 005); an old value is ignored and removed by "Delete my saved data" |
| Quiz progress (azh:quiz): answered questions, review dates, stars, points, streak | localStorage | no | needed for a feature the visitor uses |

Nothing else. No cookies, no analytics, no ads, no accounts, no forms, no third-party scripts, fonts or images.

## Rules for any change

1. **No new third-party request without consent.** If a feature needs another server, it is off by
   default, switched on by the visitor, listed in the privacy notice, and added to `connect-src` in the
   content security policy in `tools/build-pages.mjs`. Prefer not adding one.
2. **No new stored data without a line in the inventory above and in `legal.js`.** Only localStorage,
   only what a feature needs, never anything that identifies a person.
3. **Self-host every asset.** Fonts come from `assets/fonts/` (see `tools/fetch-fonts.mjs`).
4. **No inline scripts.** The policy is `script-src 'self'`. `boot.js` is an external file for this reason.
5. **Escape everything that reaches `innerHTML`.** Use `esc()`. URL parameters are validated against known
   ids before use. Never build HTML from storage or the URL.
6. **External links** use `rel="noopener noreferrer"`. No secrets or keys exist in the repo, and none may be added.
7. **No dependencies.** Nothing to audit, nothing to hijack. If one is ever proposed, record why in `decisions.md`.
8. **The "Delete my saved data" button** on the privacy page must remove every key the site writes. Add new keys to `clearAll()` in `prefs.js`.

## Which rules were considered (as of November 2026)

| Rule | Applies? | What was done |
|---|---|---|
| GDPR and the German TDDDG (device storage and consent) | Yes | No cookies; only functional local storage; fonts self-hosted; the one third-party connection is opt-in; privacy notice with legal bases and rights; delete button. |
| Provider identification (GDPR Art. 13; § 5 DDG imprint in Germany) | Likely yes for a site run from Germany that links to a donation page | The pages read name, postal address and email from `SITE.legal` in `assets/js/site.js`. **Open item for the owner:** these are empty; fill them in, or decide with advice that an imprint is not needed. |
| EU AI Act (Regulation (EU) 2024/1689) | No obligations as provider or deployer: the site runs no AI system for visitors (no chatbot, profiling or automated decisions) | Stated in the privacy notice. Art. 50(4) concerns AI-generated text published to inform the public and has an exception where a person reviews the text and holds editorial responsibility: whether to add a disclosure line is the owner's decision. Check the current application dates before relying on this. |
| DORA (Regulation (EU) 2022/2554) | No: it covers financial entities and their ICT third-party providers | Taught as a lesson only. |
| NIS2 (Directive (EU) 2022/2555) | No: the site is not an essential or important entity | Taught as a lesson only. |
| Cyber Resilience Act (Regulation (EU) 2024/2847) | No: a free website is not a product with digital elements placed on the market | The practices it promotes are followed anyway: no known-vulnerable components (no components at all), a way to report problems (the GitHub issue link). |
| European Accessibility Act | Not in scope (it covers listed consumer products and services) | WCAG 2.2 AA is followed voluntarily; an accessibility statement is on the terms page. |
| Copyright | Yes | All rights reserved; licence terms in `LICENSE` and on the terms page; fonts under the SIL Open Font License 1.1. |

## Security practice

- Content security policy (meta tag): `default-src 'self'`, `script-src 'self'`, `font-src 'self'`,
  `img-src 'self' data:`, `connect-src 'self'` plus the two relay hosts, `object-src 'none'`,
  `base-uri 'self'`, `form-action 'none'`. Inline styles are allowed because a few values are computed.
  GitHub Pages cannot send response headers, so header-only protections (such as `frame-ancestors`) are not available.
- `referrer` policy: `strict-origin-when-cross-origin`.
- The live counter accepts only ids that match `/^[0-9a-z]{12}$/` and caps the number of peers, so a
  hostile message on the shared relay cannot inject markup or exhaust memory.
- The dev pages `storyboard.html` and `og.html` are `noindex` and carry no data.
