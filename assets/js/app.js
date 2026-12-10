// app.js — the shell: header links, language note, live counter, router, newer-version check.
// Views live in views/ (home, lesson, pages); what they share is in ui.js. See assets/js/AGENTS.md.
import { SITE } from './site.js';
import { BUILD } from './version.js';
import { motion } from './engine/motion.js';
import { startPresence } from './presence.js';
import { LANG_NOTE, RTL, noteLanguage } from './langnote.js';
import * as prefs from './prefs.js';
import { routeOf } from './seo.js';
import { mountSearch } from './search.js';
import { app, esc, ic, BASE, href, nav, hooks, notFound } from './ui.js';
import { home } from './views/home.js';
import { lessonView } from './views/lesson.js';
import { curriculum, pathView, newsView, reviewView, updatesView, legalView } from './views/pages.js';

// The static shell's links are relative to whichever page was loaded first. Pin them to BASE
// so they still point at the right place after in-app navigation changes the URL.
document.querySelector('.brand').href = href();
document.querySelector('.nav a[data-nav="path"]').href = `${href()}#paths`;
document.querySelector('.nav a[data-nav="curriculum"]').href = href('curriculum/');
document.querySelector('.nav a[data-nav="news"]')?.setAttribute('href', href('news/'));

// ---- display settings + the privacy choice ------------------------------------------
prefs.mountDisplay(document.getElementById('display-btn'), href(routeOf.privacy()));

// ---- find a lesson (feature 006) ----------------------------------------------------
mountSearch(document.getElementById('search-btn'));

// ---- the lessons are in English: tell visitors who read another language, in theirs ----------
{
  const lang = noteLanguage();
  if (lang && !prefs.get('langnote')) {
    const n = document.createElement('div');
    n.className = 'langnote wrap';
    n.setAttribute('role', 'note');
    n.innerHTML = `<p lang="${lang}" dir="${RTL.has(lang) ? 'rtl' : 'ltr'}">${esc(LANG_NOTE[lang])}</p><p lang="en">The lessons are in English only. Your browser can translate the page.</p><button type="button" class="icon-btn" aria-label="Close this note"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
    document.querySelector('.topbar').after(n);
    n.querySelector('button').addEventListener('click', () => { prefs.set('langnote', true); n.remove(); });
  }
}

// ---- live counter ----------------------------------------------------------------
// Off until the visitor turns it on: it connects to a third-party relay (see legal.js).
const liveEl = document.getElementById('live');
let stopPresence = null;
function showLive({ state, count }) {
  liveEl.dataset.state = state;
  liveEl.querySelector('b').textContent = state === 'on' ? count.toLocaleString('en') : '–';
  liveEl.querySelector('span').textContent = state === 'on' ? 'online now' : state === 'off' ? 'live count offline' : 'connecting';
  liveEl.title = state === 'on'
    ? `${count} open ${count === 1 ? 'tab' : 'tabs'} with the counter on right now, including yours. Select to change the setting.`
    : 'The live counter could not reach its relay.';
  liveEl.setAttribute('aria-label', state === 'on' ? `${count} online now. Live counter settings` : 'Live count offline. Live counter settings');
}
function syncLive() {
  const on = prefs.get('live') === true;
  if (on && !stopPresence) stopPresence = startPresence(showLive);
  if (!on) {
    stopPresence?.(); stopPresence = null;
    liveEl.dataset.state = 'idle';
    liveEl.querySelector('b').textContent = '';
    liveEl.querySelector('span').textContent = 'Live count off';
    liveEl.title = 'The live visitor counter is off. Select to turn it on.';
    liveEl.setAttribute('aria-label', 'Live count off. Turn on the visitor counter');
  }
}
liveEl.addEventListener('click', () => prefs.open('live'));
prefs.onChange((k) => { if (k === 'live') syncLive(); });
syncLive();
hooks.syncLive = syncLive;
hooks.focusHeading = () => focusHeading(); // a lesson moves focus once its async load has finished

// ---- router ------------------------------------------------------------------------
// Real URLs (learn/<id>/, path/<id>/, curriculum/) so every page can be indexed and shared.
// Each one also exists as a static, pre-rendered HTML file (tools/build-pages.mjs); the app
// takes over on load and handles later navigation with the History API.
const scrollToId = (id) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: motion.off ? 'auto' : 'smooth', block: 'start' });
  if (el.tabIndex === -1) el.focus({ preventScroll: true }); // the skip link lands keyboard focus in the content
};
let lastKey = null;
let navCount = 0;
/** After in-app navigation, move keyboard and screen-reader focus to the new page's heading. */
function focusHeading() {
  if (navCount < 2) return; // first load: leave focus where the browser put it
  const h = app.querySelector('h1');
  if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
}

function route() {
  // Links from before the site had real URLs looked like #/learn/<id>.
  if (location.hash.startsWith('#/')) {
    const [p, qs = ''] = location.hash.slice(2).split('?');
    const clean = p.split('/').filter(Boolean).join('/');
    history.replaceState(null, '', href(clean ? `${clean}/` : '', qs ? `?${qs}` : ''));
  }
  const tk = ++nav.token;
  navCount++;
  lastKey = location.pathname + location.search;
  const rest = location.pathname.startsWith(BASE) ? location.pathname.slice(BASE.length).replace(/index\.html$/, '') : '';
  const parts = rest.split('/').filter(Boolean);
  const query = new URLSearchParams(location.search);
  const anchor = location.hash.slice(1);
  nav.cleanup?.(); nav.cleanup = null;
  document.body.classList.toggle('is-lesson', parts[0] === 'learn');
  if (!parts.length) home();
  else if (parts[0] === 'curriculum' && parts.length === 1) curriculum();
  else if (parts[0] === 'path' && parts.length === 2) pathView(parts[1]);
  else if (parts[0] === 'learn' && parts.length === 2) lessonView(parts[1], query, tk);
  else if (parts[0] === 'updates' && parts.length === 1) updatesView();
  else if (parts[0] === 'news' && parts.length === 1) newsView();
  else if (parts[0] === 'review' && parts.length === 1) reviewView();
  else if (parts[0] === 'privacy' && parts.length === 1) legalView('privacy');
  else if (parts[0] === 'terms' && parts.length === 1) legalView('terms');
  else notFound();
  if (parts[0] !== 'learn') focusHeading();
  setNav(parts[0] || (anchor === 'paths' ? 'path' : ''));
  if (anchor && !parts.length) requestAnimationFrame(() => scrollToId(anchor));
  else window.scrollTo({ top: 0, behavior: 'instant' });
}
function setNav(section) {
  document.querySelectorAll('.nav a').forEach((a) => {
    if (a.dataset.nav === section) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

// In-app navigation: same-origin links to app routes are handled without a page load.
document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest('a[href]');
  if (!a || a.target || a.hasAttribute('download')) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || !url.pathname.startsWith(BASE)) return;
  const rest = url.pathname.slice(BASE.length);
  if (/\.[a-z0-9]+$/i.test(rest) && !/(^|\/)index\.html$/.test(rest)) return; // a real file (storyboard.html, an image)
  e.preventDefault();
  const samePage = url.pathname === location.pathname && url.search === location.search;
  if (url.href !== location.href) history.pushState(null, '', url.href);
  if (samePage) {
    if (url.hash) { scrollToId(url.hash.slice(1)); setNav(url.hash === '#paths' ? 'path' : ''); }
    else window.scrollTo({ top: 0, behavior: motion.off ? 'auto' : 'smooth' });
    return;
  }
  route();
});
addEventListener('popstate', () => {
  if (location.pathname + location.search === lastKey && !location.hash.startsWith('#/')) { if (location.hash) scrollToId(location.hash.slice(1)); return; }
  route();
});
route();

/* Newer version check: browsers may keep the site's files for up to 10 minutes. If the server already has a
   newer build, offer a reload that fetches every file again (a plain reload would reuse the cached ones). */
async function checkVersion() {
  try {
    const live = await (await fetch(href('version.json'), { cache: 'no-store' })).json();
    if (!live?.built || live.built <= BUILD.built || document.getElementById('newver')) return;
    const bar = document.createElement('div');
    bar.id = 'newver'; bar.className = 'newver'; bar.setAttribute('role', 'status');
    bar.innerHTML = `<span>A newer version of the site is available (${esc(live.version)}).</span><button type="button" class="btn primary">Reload</button><button type="button" class="icon-btn" aria-label="Not now">${ic('close')}</button>`;
    bar.querySelector('.btn').addEventListener('click', async (e) => {
      e.currentTarget.disabled = true; e.currentTarget.textContent = 'Updating…';
      const urls = new Set(performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.startsWith(location.origin) && /\.(js|css|woff2)(\?|$)/.test(u)));
      await Promise.allSettled([...urls, location.href].map((u) => fetch(u, { cache: 'reload' })));
      location.reload();
    });
    bar.querySelector('.icon-btn').addEventListener('click', () => bar.remove());
    document.body.append(bar);
  } catch { /* offline or blocked: nothing to say */ }
}
setTimeout(checkVersion, 2500);
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkVersion(); });
