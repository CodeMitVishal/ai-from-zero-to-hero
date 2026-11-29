# Constitution

Ten rules. A request that breaks one is discussed with the owner before any code is written.

1. **Mechanism first, tools second.** Every lesson teaches how the thing works on small real numbers, then
   names the tools that implement it. The site is technology-agnostic.
2. **Everything shown is true.** Numbers on screen are computed, not typed. Every claim is backed by a
   primary source (paper, standard, official documentation) cited in the lesson. Each new or changed lesson
   is fact-checked by an independent reviewer before it ships.
3. **One concept, one lesson, one file.** `lessons/<id>.js`, placed on the map by `assets/js/curriculum.js`.
4. **For everyone.** Plain words. Works on a phone, a tablet, a laptop and a large screen. Usable by
   keyboard and screen reader, by people who need large text or high contrast, and by people who are not
   young or technical. WCAG 2.2 AA is the bar.
5. **No dependencies, no build framework, no third-party requests.** Plain HTML, CSS and ES modules, served
   as files. One Node script pre-renders pages. Nothing is loaded from another company's server.
6. **Private by default.** No accounts, no cookies, no analytics, no ads. Anything that contacts another
   server is off until the visitor turns it on, and is described in the privacy notice in the same change.
7. **Designed, not generated.** Three depth levels with fixed meanings, glass only for things that float,
   a small set of tokens. No decoration that does not carry meaning.
8. **Free to use, not free to copy.** No paywall, no sign-up. All rights reserved by the owner; reuse of
   code or content needs permission. Do not add an open-source licence.
9. **Findable.** Every page is a real URL with its own pre-rendered text, title, description and
   structured data.
10. **Specs lead.** A change to behaviour, design, privacy or structure updates the relevant spec in the
    same commit. Generated files are never edited by hand.
