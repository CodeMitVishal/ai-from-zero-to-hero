// ui.js — what every view shares: links, icons, progress, the footer, page meta, and navigation state.
import { TRACKS, ALL } from './curriculum.js';
import READY from './ready.js';
import { SITE } from './site.js';
import { BUILD } from './version.js';
import { routeOf, notFoundMeta } from './seo.js';

export const ready = new Set(READY);
export const app = document.getElementById('app');
export const menuBtn = document.getElementById('menu');
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
export const word = (n) => NUM[n] || String(n);
export const Word = (n) => word(n).replace(/^./, (c) => c.toUpperCase());
export const lessonModule = (id) => import(new URL(`../../lessons/${id}.js`, import.meta.url).href).then((m) => m.default);

// The site may live under a sub-path (a GitHub Pages project site), so every link is built from BASE.
export const BASE = new URL('../../', import.meta.url).pathname;
export const href = (route = '', query = '') => `${BASE}${route}${query}`;

export const ICON = {
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 20 20"/>',
  play: '<path d="M7 4.5v15l12-7.5z"/>',
  pause: '<path d="M7 4.5h3.6v15H7zM13.4 4.5H17v15h-3.6z"/>',
  prev: '<path d="M15 6l-6 6 6 6"/>',
  next: '<path d="M9 6l6 6-6 6"/>',
  restart: '<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v4.5h4.5"/>',
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  coffee: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10.5h1.2a2.3 2.3 0 0 1 0 4.6H16"/><path d="M8.500 3.200v2.600M12 3.200v2.600"/>',
  shield: '<path d="M12 3l8 3v6c0 4.500-3.200 7.700-8 9-4.800-1.300-8-4.500-8-9V6z"/><path d="M9 12l2.200 2.200L15 10"/>',
  terminal: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 9l3 3-3 3M12.500 15H17"/>',
  pipeline: '<circle cx="5" cy="12" r="2.5"/><circle cx="19" cy="6" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M7.5 12h4l5-5M11.5 12l5 5"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
  robot: '<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01M9.5 16.5h5"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
  table: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M3.5 10h17M3.5 14.5h17M9.5 5v14"/>',
  layout: '<rect x="3.5" y="4" width="17" height="16" rx="2.5"/><path d="M3.5 11h17M12 11v9"/>',
  up: '<path d="M6 15l6-6 6 6"/>',
  zoom: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 20 20M10.5 8v5M8 10.5h5"/>',
  unzoom: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 20 20M8 10.5h5"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  // path glyphs
  braces: '<path d="M9 4c-2.2 0-3 1-3 3v2.5c0 1.400-.8 2.500-2.200 2.500C5.200 12 6 13.100 6 14.500V17c0 2 .8 3 3 3"/><path d="M15 4c2.200 0 3 1 3 3v2.500c0 1.400.8 2.500 2.200 2.500-1.400 0-2.200 1.100-2.200 2.500V17c0 2-.8 3-3 3"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 12.5l9 5 9-5"/><path d="M3 17l9 5 9-5"/>',
  chart: '<path d="M4 20V4"/><path d="M4 20h16"/><path d="M8 16l3.5-5 3 2.5L19 7"/>',
};
export const PATH_ICON = { spark: 'braces' };
export const ic = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[PATH_ICON[name] || name]}</svg>`;

// ---- progress ------------------------------------------------------------------
export const store = {
  get done() { try { return new Set(JSON.parse(localStorage.getItem('azh:done') || '[]')); } catch { return new Set(); } },
  mark(id) { const d = this.done; if (!d.has(id)) { d.add(id); try { localStorage.setItem('azh:done', JSON.stringify([...d])); } catch { /* private mode */ } } },
};
export const readyAll = () => ALL.filter((l) => ready.has(l.id));
/** First lesson in a sequence that is published and not yet finished (else the first published). */
export const nextUp = (seq) => { const done = store.done; const r = seq.filter((l) => ready.has(l.id)); return r.find((l) => !done.has(l.id)) || r[0]; };

// ---- shared fragments ----------------------------------------------------------
export const lessonHref = (id) => href(routeOf.learn(id));
export function chip(l, done) {
  if (!ready.has(l.id)) return `<span class="chip soon" title="In production">${esc(l.title)}</span>`;
  return `<a class="chip${done.has(l.id) ? ' done' : ''}" href="${lessonHref(l.id)}" title="${esc(l.blurb)}"><span class="tick">${ic('check')}</span>${esc(l.title)}</a>`;
}
export function trackMap() {
  const done = store.done;
  return TRACKS.map((t) => `
    <section class="track" id="track-${t.id}">
      <div><span class="track-no">${t.no} · ${t.lessons.length} lessons</span><h3>${esc(t.title)}</h3><p>${esc(t.blurb)}</p></div>
      <div class="chips">${t.lessons.map((l) => chip(l, done)).join('')}</div>
    </section>`).join('');
}
export const footer = (cls = 'footer wrap') => `
  <footer class="${cls}" data-nosnippet>
    <p><b>${SITE.name}</b> is free to use: no fee, no sign-up, no ads. ${SITE.copyright}. The code and lessons may not be copied or reused without permission.</p>
    <nav aria-label="Site"><a href="${href(routeOf.review())}">Quiz review</a><a href="${href(routeOf.updates())}">What's new</a><a href="${href(routeOf.privacy())}">Privacy</a><a href="${href(routeOf.terms())}">Terms &amp; licence</a>${SITE.support ? `<a href="${SITE.support}" target="_blank" rel="noopener noreferrer">Buy me a coffee</a>` : ''}<a href="${SITE.repo}" target="_blank" rel="noopener noreferrer">GitHub</a></nav>
    <p class="version"><a href="${SITE.repo}/commits/main" target="_blank" rel="noopener noreferrer" title="The code changes behind each version">${BUILD.text}</a> · <a href="${href('version.json')}">version.json</a></p>
  </footer>`;
export const anyComing = () => ALL.some((l) => !ready.has(l.id));

/** Navigation state shared by the router and the views: the current view's cleanup, and a token that
    changes on every navigation so a slow view can tell it is no longer wanted. */
export const nav = { cleanup: null, token: 0 };
/** Set by app.js: things only the shell owns (the live counter, focus after navigation) that a view may call. */
export const hooks = {};
/** Keep <title>, description, canonical and social tags in step with the current view. */
export function setMeta({ title, description }, route) {
  document.title = title;
  const set = (sel, attr, v) => { const el = document.head.querySelector(sel); if (el && v != null) el.setAttribute(attr, v); };
  set('meta[name="description"]', 'content', description);
  set('meta[property="og:title"]', 'content', title);
  set('meta[property="og:description"]', 'content', description);
  if (route != null) { set('link[rel="canonical"]', 'href', SITE.url + route); set('meta[property="og:url"]', 'content', SITE.url + route); }
}
export const fmtDate = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

export function notFound(msg = 'That page is not on the map.') {
  setMeta(notFoundMeta());
  app.innerHTML = `<main class="empty wrap view"><h1>Off the map</h1><p>${esc(msg)}</p><p style="margin-top:24px"><a class="btn" href="${href()}">Back to the start</a></p></main>`;
}
