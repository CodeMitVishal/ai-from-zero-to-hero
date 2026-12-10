// legal.js — the privacy notice and the terms of use, as data. The browser app and
// tools/build-pages.mjs both render it, so the two never drift apart.
//
// Keep every statement here true to what the code does. If you add anything that stores data
// on the device or contacts another server, update this file in the same change
// (specs/privacy-security.md lists what to check).
//
// Text may contain links written as [label](https://…) or [label](route:privacy/).
import { SITE } from './site.js';

const who = SITE.legal.name
  ? [`${SITE.legal.name}${SITE.legal.address ? `, ${SITE.legal.address}` : ''}.${SITE.legal.email ? ` Email: ${SITE.legal.email}.` : ''}`]
  : [`This site is run by ${SITE.author}. You can reach the author through the [project page on GitHub](${SITE.contact}).`];

export const LEGAL = {
  privacy: {
    route: 'privacy/',
    title: 'Privacy notice',
    lede: 'The short version: no accounts, no cookies, no ads, no tracking. This page says exactly what happens when you visit.',
    sections: [
      { h: 'Who is responsible', p: who },
      {
        h: 'What this site does not do',
        list: [
          'It has no sign-up and no login, so it never asks for your name or email.',
          'It sets no cookies.',
          'It has no analytics, no advertising and no tracking pixels.',
          'It loads no fonts, scripts or images from other companies. Everything comes from this site.',
          'It runs no AI system on you: no chatbot, no profiling and no automated decisions.',
        ],
      },
      {
        h: 'What is stored on your device',
        p: [
          'Two small items are kept in your browser\'s local storage, on your device only. They are never sent anywhere.',
        ],
        list: [
          'Your progress: which lessons you have finished, so the site can show ticks and a Continue button.',
          'Your display settings: theme, colour, font, text size, animation speed, your choice about the live counter, and whether you closed the note about the lessons being in English.',
          'Your lesson layout, if you change it: the order, width and size of the picture, explanation and panels.',
          'Your quiz progress, if you play a quiz: which questions you answered, when each is due for review, your stars, points and streak.',
        ],
        after: ['These exist only to provide features you use, so no consent banner is needed for them. You can delete them at any time with the button at the bottom of this page, or by clearing site data in your browser.'],
      },
      {
        h: 'Hosting',
        p: [
          'The site is hosted on GitHub Pages, a service of GitHub, Inc. (part of Microsoft). As with every website, when your browser asks for a page the hosting server receives your IP address and basic technical details, and GitHub may keep them in logs for security. The author has no access to those logs. See the [GitHub privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement). Legal basis: legitimate interest in delivering the site securely (GDPR Art. 6(1)(f)).',
        ],
      },
      {
        h: 'AI news (optional, only when you ask)',
        p: [
          'The AI news page shows nothing until you press Load the news. Then your browser itself connects to three public services to fetch headlines: hn.algolia.com (Hacker News search, run by Algolia for Y Combinator), blog.google (Google) and api.github.com (GitHub). Like any website, they see your IP address and browser details. This site sends them nothing about you, and nothing you read there is recorded here.',
          'If you choose Always load it on this device, that choice is stored in your browser so the page loads the list straight away next time. You can switch it off under Display, or on the news page. Legal basis: your consent (GDPR Art. 6(1)(a)).',
        ],
      },
      {
        h: 'The live visitor counter (optional, off by default)',
        p: [
          'The counter in the top bar is switched off until you turn it on. If you turn it on, your browser opens a connection to a public message relay (an MQTT broker): broker.emqx.io, run by EMQ Technologies, or as a fallback broker.hivemq.com, run by HiveMQ GmbH. Your browser sends a random number that identifies the open tab, and nothing else: no name, no account, no page history. The number changes every time you open the site.',
          'Like any server you connect to, the relay can see your IP address, and it may be located outside the European Union. Other visitors with the counter on receive only the random tab numbers, which is how each browser counts how many are online.',
          'Legal basis: your consent (GDPR Art. 6(1)(a)). You can withdraw it at any time under Display in the top bar; the connection closes immediately.',
        ],
      },
      {
        h: 'Links to other sites',
        p: [
          'Lessons link to their sources, and the site links to GitHub and to a Buy Me a Coffee page. Those sites have their own privacy rules, which apply once you click through. Nothing is sent to them before you click.',
        ],
      },
      {
        h: 'Your rights',
        p: [
          'Under the GDPR you have the right to ask what personal data is held about you, to have it corrected or deleted, to restrict or object to its use, and to complain to a data protection authority. Because this site holds no personal data of its own, there is normally nothing to hand over or delete; the data described under Hosting is held by GitHub.',
        ],
      },
      { h: 'Changes', p: [`This notice was last updated on ${SITE.legalUpdated}. If the site starts to store or send anything new, this page changes first.`] },
    ],
  },

  terms: {
    route: 'terms/',
    title: 'Terms of use and licence',
    lede: 'Free to use, for everyone. The code and the lessons belong to the author, so copying or reusing them needs permission.',
    sections: [
      {
        h: 'Free to use',
        p: ['Every lesson on this site is free. There is no fee, no sign-up, no advertising and no paid tier. If the course helped you, you can support it with a coffee, but nothing is locked behind that.'],
      },
      {
        h: 'Who owns it',
        p: [`${SITE.copyright}. All rights reserved. The author owns the source code, the animations, the lesson text, the curriculum and the design of this site. The source code is published so that people can read it and learn from it. That does not make it free to copy.`],
      },
      {
        h: 'What you may do without asking',
        list: [
          'Use the site to learn, as often as you like, on any device.',
          'Show it in a class, a meetup, a talk or a video, as long as you say where it comes from.',
          'Link to any page and share links.',
          'Quote a short passage with the site name and a link.',
          'Read the source code on GitHub to see how it works.',
        ],
      },
      {
        h: 'What needs the author\'s permission',
        list: [
          'Copying the code, the animations or the lesson text into another website, course, book, app or product.',
          'Re-hosting, mirroring or republishing the site or a large part of it.',
          'Selling it, or putting it behind a paywall or advertising.',
          'Removing the author\'s name or passing the work off as your own.',
        ],
        after: [`To ask for permission, [open an issue on the project page](${SITE.contact}) and say what you would like to use and where. Most reasonable requests, especially for teaching, will get a yes.`],
      },
      {
        h: 'Search engines and AI assistants',
        p: ['Search engines and AI assistants may index the pages, show short excerpts and summarise them with a link back to the site.'],
      },
      {
        h: 'Things that belong to others',
        p: [
          'The fonts (Fraunces, IBM Plex Sans, IBM Plex Mono and Atkinson Hyperlegible Next) are used under the SIL Open Font License 1.1. Papers, documentation and standards cited as sources belong to their authors. Product and company names are trademarks of their owners and are named only to explain what the tools do.',
          'The code is hosted in a public GitHub repository. GitHub\'s terms let other GitHub users view and fork public repositories inside GitHub; that does not grant any right beyond these terms.',
        ],
      },
      {
        h: 'No warranty, and not professional advice',
        p: [
          'The lessons are written and checked with care against the sources they cite, but they are provided as they are, for education. They may contain mistakes or fall out of date. Nothing here is legal, financial, medical or security advice. The lessons about laws and standards are overviews for learning: for a real decision, read the official text and ask a qualified professional.',
          `If you find an error, please [report it](${SITE.contact}) so it can be fixed.`,
        ],
      },
      {
        h: 'Accessibility',
        p: [
          'The site aims to meet the Web Content Accessibility Guidelines (WCAG) 2.2 at level AA. Under Display you can enlarge the text, switch to a high-contrast or low-glare theme, choose an easy-to-read font and slow down or stop the animations. Everything works with a keyboard, and every animation has its steps written out as text on the same page for screen readers.',
          `Known limit: on a small phone the diagrams are detailed, so you may need to scroll them sideways, turn the phone, or open them full screen. If something is hard to use, please [say so](${SITE.contact}).`,
        ],
      },
      ...(SITE.legal.name ? [{ h: 'Imprint', p: [`${SITE.legal.name}${SITE.legal.address ? `, ${SITE.legal.address}` : ''}.${SITE.legal.email ? ` Email: ${SITE.legal.email}.` : ''}`] }] : []),
      { h: 'Changes', p: [`These terms were last updated on ${SITE.legalUpdated}.`] },
    ],
  },
};

const escHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** Escape text and turn [label](target) into links. `resolve(route)` maps "route:xyz/" targets to an href. */
export function rich(text, resolve = (r) => r) {
  return escHtml(text).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label, target) => {
    const internal = target.startsWith('route:');
    return `<a href="${internal ? resolve(target.slice(6)) : target}"${internal ? '' : ' target="_blank" rel="noopener noreferrer"'}>${label}</a>`;
  });
}
/** The sections of a legal page as HTML (shared by the app and the static build). */
export function legalHtml(doc, resolve) {
  return doc.sections.map((s) => `<section><h2>${escHtml(s.h)}</h2>${(s.p || []).map((x) => `<p>${rich(x, resolve)}</p>`).join('')}${s.list ? `<ul>${s.list.map((x) => `<li>${rich(x, resolve)}</li>`).join('')}</ul>` : ''}${(s.after || []).map((x) => `<p>${rich(x, resolve)}</p>`).join('')}</section>`).join('\n');
}
