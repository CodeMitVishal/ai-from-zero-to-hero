// app.js — router and views. No framework, no build step: plain ES modules.
import { PATHS, TRACKS, ALL, byId, pathLessons } from './curriculum.js';
import READY from './ready.js';
import { createScene } from './engine/scene.js';
import { Stage } from './engine/render.js';
import { Player } from './engine/player.js';
import { motion } from './engine/motion.js';
import { startPresence } from './presence.js';
import { SITE } from './site.js';
import { BUILD } from './version.js';
import { SHOWCASE, REEL } from './showcase.js';
import { UPDATES } from './updates.js';
import { LANG_NOTE, RTL, noteLanguage } from './langnote.js';
import { PUBLISHED, PUBLISHED_TRACKS } from './published.js';
import { LEGAL, legalHtml } from './legal.js';
import * as prefs from './prefs.js';
import { updatesMeta, newsMeta, reviewMeta } from './seo.js';
import { loadNews, NEWS_HOSTS } from './news.js';
import * as quiz from './quiz.js';
import { homeMeta, curriculumMeta, pathMeta, lessonMeta, notFoundMeta, legalMeta, routeOf, roadmapName, FAQ } from './seo.js';

const ready = new Set(READY);
const app = document.getElementById('app');
const menuBtn = document.getElementById('menu');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const word = (n) => NUM[n] || String(n);
const Word = (n) => word(n).replace(/^./, (c) => c.toUpperCase());
const lessonModule = (id) => import(new URL(`../../lessons/${id}.js`, import.meta.url).href).then((m) => m.default);

// The site may live under a sub-path (a GitHub Pages project site), so every link is built from BASE.
const BASE = new URL('../../', import.meta.url).pathname;
const href = (route = '', query = '') => `${BASE}${route}${query}`;
// The static shell's links are relative to whichever page was loaded first. Pin them to BASE
// so they still point at the right place after in-app navigation changes the URL.
document.querySelector('.brand').href = href();
document.querySelector('.nav a[data-nav="path"]').href = `${href()}#paths`;
document.querySelector('.nav a[data-nav="curriculum"]').href = href('curriculum/');
document.querySelector('.nav a[data-nav="news"]')?.setAttribute('href', href('news/'));

const ICON = {
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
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
  down: '<path d="M6 9l6 6 6-6"/>',
  // path glyphs
  braces: '<path d="M9 4c-2.2 0-3 1-3 3v2.5c0 1.400-.8 2.500-2.200 2.500C5.200 12 6 13.100 6 14.500V17c0 2 .8 3 3 3"/><path d="M15 4c2.200 0 3 1 3 3v2.500c0 1.400.8 2.500 2.200 2.500-1.400 0-2.200 1.100-2.200 2.500V17c0 2-.8 3-3 3"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 12.5l9 5 9-5"/><path d="M3 17l9 5 9-5"/>',
  chart: '<path d="M4 20V4"/><path d="M4 20h16"/><path d="M8 16l3.5-5 3 2.5L19 7"/>',
};
const PATH_ICON = { spark: 'braces' };
const ic = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[PATH_ICON[name] || name]}</svg>`;

// ---- progress ------------------------------------------------------------------
const store = {
  get done() { try { return new Set(JSON.parse(localStorage.getItem('azh:done') || '[]')); } catch { return new Set(); } },
  mark(id) { const d = this.done; if (!d.has(id)) { d.add(id); try { localStorage.setItem('azh:done', JSON.stringify([...d])); } catch { /* private mode */ } } },
};
const readyAll = () => ALL.filter((l) => ready.has(l.id));
/** First lesson in a sequence that is published and not yet finished (else the first published). */
const nextUp = (seq) => { const done = store.done; const r = seq.filter((l) => ready.has(l.id)); return r.find((l) => !done.has(l.id)) || r[0]; };

// ---- display settings + the privacy choice ------------------------------------------
prefs.mountDisplay(document.getElementById('display-btn'), href(routeOf.privacy()));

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

// ---- shared fragments ----------------------------------------------------------
const lessonHref = (id) => href(routeOf.learn(id));
function chip(l, done) {
  if (!ready.has(l.id)) return `<span class="chip soon" title="In production">${esc(l.title)}</span>`;
  return `<a class="chip${done.has(l.id) ? ' done' : ''}" href="${lessonHref(l.id)}" title="${esc(l.blurb)}"><span class="tick">${ic('check')}</span>${esc(l.title)}</a>`;
}
function trackMap() {
  const done = store.done;
  return TRACKS.map((t) => `
    <section class="track" id="track-${t.id}">
      <div><span class="track-no">${t.no} · ${t.lessons.length} lessons</span><h3>${esc(t.title)}</h3><p>${esc(t.blurb)}</p></div>
      <div class="chips">${t.lessons.map((l) => chip(l, done)).join('')}</div>
    </section>`).join('');
}
const footer = (cls = 'footer wrap') => `
  <footer class="${cls}" data-nosnippet>
    <p><b>${SITE.name}</b> is free to use: no fee, no sign-up, no ads. ${SITE.copyright}. The code and lessons may not be copied or reused without permission.</p>
    <nav aria-label="Site"><a href="${href(routeOf.review())}">Quiz review</a><a href="${href(routeOf.updates())}">What's new</a><a href="${href(routeOf.privacy())}">Privacy</a><a href="${href(routeOf.terms())}">Terms &amp; licence</a>${SITE.support ? `<a href="${SITE.support}" target="_blank" rel="noopener noreferrer">Buy me a coffee</a>` : ''}<a href="${SITE.repo}" target="_blank" rel="noopener noreferrer">GitHub</a></nav>
    <p class="version"><a href="${SITE.repo}/commits/main" target="_blank" rel="noopener noreferrer" title="The code changes behind each version">${BUILD.text}</a> · <a href="${href('version.json')}">version.json</a></p>
  </footer>`;
const anyComing = () => ALL.some((l) => !ready.has(l.id));

let cleanup = null;
let navToken = 0;
/** Keep <title>, description, canonical and social tags in step with the current view. */
function setMeta({ title, description }, route) {
  document.title = title;
  const set = (sel, attr, v) => { const el = document.head.querySelector(sel); if (el && v != null) el.setAttribute(attr, v); };
  set('meta[name="description"]', 'content', description);
  set('meta[property="og:title"]', 'content', title);
  set('meta[property="og:description"]', 'content', description);
  if (route != null) { set('link[rel="canonical"]', 'href', SITE.url + route); set('meta[property="og:url"]', 'content', SITE.url + route); }
}

// ---- home ------------------------------------------------------------------------
function home() {
  setMeta(homeMeta(), routeOf.home());
  const done = store.done;
  const first = nextUp(ALL);
  const started = readyAll().some((l) => done.has(l.id));
  const reel = REEL.map(byId).filter((l) => l && ready.has(l.id));
  app.innerHTML = `
  <main class="view">
    <section class="hero wrap">
      <div>
        <span class="eyebrow">Learn AI from scratch · free for everyone</span>
        <h1 style="margin-top:18px">Every AI concept,<br><em>animated.</em></h1>
        <p class="lede">Learn AI by watching it work, from your first line of Python to a deployed, secured agent. Each lesson plays one idea step by step, explains the technology underneath, then names the tools that implement it.</p>
        <div class="cta">
          ${first ? `<a class="btn primary" href="${lessonHref(first.id)}">${started ? 'Continue where you stopped' : 'Start with lesson one'} ${ic('arrow')}</a>` : ''}
          <a class="btn" href="#paths">Choose a path</a>
        </div>
        <p class="scope">${PUBLISHED.length} lessons · ${PUBLISHED_TRACKS.length} tracks · ${PATHS.length} paths · free, no sign-up</p>
        <p class="qz-home" id="qz-home" hidden></p>
        ${UPDATES[0] ? `<p class="latest"><span>New ${fmtDate(UPDATES[0].date)}</span> <a href="${href(routeOf.updates())}">${esc(UPDATES[0].title)}</a></p>` : ''}
        <p class="comfort">Prefer larger text, more contrast or slower animation? <button type="button" class="text-btn" id="open-display">Open Display settings</button></p>
      </div>
      <section class="showcase" id="showcase" aria-roledescription="carousel" aria-label="Lessons in motion">
        <div class="show-head">
          <div><span class="eyebrow" id="show-track">&nbsp;</span><h2 id="show-title">&nbsp;</h2></div>
          <a class="show-open" id="show-open" href="${href(routeOf.curriculum())}">Open this lesson ${ic('arrow')}</a>
        </div>
        <div class="well" id="show-well"></div>
        <div class="show-cap"><b id="show-step"></b><span id="show-cap"></span></div>
        <div class="show-nav">
          <button type="button" class="pbtn" id="show-prev" aria-label="Previous lesson">${ic('prev')}</button>
          <div class="show-dots" id="show-dots" role="group" aria-label="Choose a lesson to preview"></div>
          <button type="button" class="pbtn" id="show-play" aria-label="Pause the slideshow">${ic('pause')}</button>
          <button type="button" class="pbtn" id="show-next" aria-label="Next lesson">${ic('next')}</button>
        </div>
      </section>
    </section>

    ${reel.length ? `<section class="section wrap" id="inside">
      <div class="section-head">
        <div><span class="eyebrow">A look inside</span><h2>Every idea is a picture you can play.</h2></div>
        <p>One picture from each track. It turns by itself; point at it or tap to stop, or use the arrows.</p>
      </div>
      <div class="cf" id="cf" aria-roledescription="carousel" aria-label="Sample lessons">
      <div class="cf-stage"><ul class="cf-ring" id="reel-row">
        ${reel.map((l, i) => `<li class="cf-item" data-i="${i}"><a class="reel-card" href="${lessonHref(l.id)}" tabindex="-1">
          <div class="well"><svg data-lesson="${l.id}" aria-hidden="true"></svg></div>
          <span class="track-no">${l.track.no} · ${esc(l.track.title)}</span>
          <h3>${esc(l.title)}</h3>
          <p>${esc(l.blurb)}</p>
        </a></li>`).join('')}
      </ul></div>
      <div class="cf-nav">
        <button type="button" class="pbtn" id="reel-prev" aria-label="Previous picture">${ic('prev')}</button>
        <div class="cf-dots" id="cf-dots" role="group" aria-label="Choose a picture">${reel.map((l, i) => `<button type="button" data-i="${i}" aria-label="${esc(l.title)}"><i></i></button>`).join('')}</div>
        <button type="button" class="pbtn" id="cf-play" aria-label="Pause">${ic('pause')}</button>
        <button type="button" class="pbtn" id="reel-next" aria-label="Next picture">${ic('next')}</button>
      </div>
      </div>
    </section>` : ''}

    <section class="section wrap" id="paths">
      <div class="section-head">
        <div><span class="eyebrow">${Word(PATHS.length)} ways through</span><h2>Pick where you are heading.</h2></div>
        <p>The lessons are shared; a path is the order and the subset that goal needs. Your progress is saved in your browser.</p>
      </div>
      <div class="paths">
        ${PATHS.map((p) => {
          const ls = pathLessons(p.id).filter((l) => ready.has(l.id));
          const n = ls.filter((l) => done.has(l.id)).length;
          return `<a class="path-card" href="${href(routeOf.path(p.id))}" style="--pc:${p.color}">
            <span class="path-glyph">${ic(p.icon)}</span>
            <h3>${esc(p.title)}</h3>
            <p>${esc(p.blurb)}</p>
            <div class="path-meta"><span>${ls.length} lessons</span><span>${n} done</span></div>
            <div class="meter"><i style="width:${ls.length ? (n / ls.length) * 100 : 0}%"></i></div>
          </a>`;
        }).join('')}
      </div>
    </section>

    <section class="section wrap">
      <div class="section-head">
        <div><span class="eyebrow">How a lesson works</span><h2>Mechanism first, tools second.</h2></div>
        <p>Tools change every year. The mechanism underneath does not. Learn that, and any tool is a weekend.</p>
      </div>
      <ol class="anatomy">
        <li><span class="n">01</span><h3>Watch it run</h3><p>A step-by-step animation with real numbers. Press Play, or go one step at a time. Drag a slider and watch the result change.</p></li>
        <li><span class="n">02</span><h3>Under the hood</h3><p>The underlying technology in plain language: the algorithm, the maths, and why it was designed that way.</p></li>
        <li><span class="n">03</span><h3>The tools</h3><p>Which libraries and services implement it, and what each one is actually doing for you.</p></li>
        <li><span class="n">04</span><h3>The pipeline</h3><p>Where the concept sits end to end, so every piece connects to the system it belongs to.</p></li>
      </ol>
    </section>

    <section class="section wrap" id="map">
      <div class="section-head">
        <div><span class="eyebrow">The whole map</span><h2>${Word(TRACKS.length)} tracks, in order.</h2></div>
        <p>Start anywhere; each track builds on the ones before it.${anyComing() ? ' Dashed lessons are still being written.' : ''}</p>
      </div>
      ${trackMap()}
    </section>

    <section class="section wrap" id="faq">
      <div class="section-head">
        <div><span class="eyebrow">Questions people ask</span><h2>Learning AI, answered plainly.</h2></div>
      </div>
      <div class="faq">${FAQ.map((x) => `<details><summary>${esc(x.q)}</summary><p>${esc(x.a)}</p></details>`).join('')}</div>
    </section>
    ${footer()}
  </main>`;

  document.getElementById('open-display').addEventListener('click', () => prefs.open('size'));
  const stopShow = mountShowcase();
  const stopReel = mountReel();
  { // quiz progress: questions due, streak, points
    const qs = quiz.summary(), el = document.getElementById('qz-home');
    if (el && qs.played) {
      el.hidden = false;
      el.innerHTML = `${qs.due ? `<a class="btn sm primary" href="${href(routeOf.review())}">Review ${qs.due} question${qs.due === 1 ? '' : 's'}</a>` : '<span>All reviews done for today</span>'}${qs.streak ? `<span>${qs.streak}-day streak</span>` : ''}<span>${qs.xp} points</span>`;
    }
  }
  cleanup = () => { stopShow(); stopReel(); };
}

/** The hero carousel: plays the first few steps of several real lessons, one after another.
 *  It pauses on hover, on keyboard focus, when off screen, and for good when the visitor presses pause.
 *  With animation set to Still it does not move at all: it shows one finished picture per lesson. */
function mountShowcase() {
  const $ = (x) => document.getElementById(x);
  const slides = SHOWCASE.filter((x) => ready.has(x.id)).map((x) => ({ ...x, meta: byId(x.id) }));
  const root = $('showcase'), well = $('show-well');
  if (!slides.length) { root.hidden = true; return () => {}; }
  let cur = 0, token = 0, stage = null, alive = true;
  let userPaused = motion.off, hover = false, visible = true;
  const paused = () => userPaused || hover || root.matches(':focus-within') || !visible || document.hidden;
  $('show-dots').innerHTML = slides.map((x, i) => `<button type="button" data-i="${i}" aria-label="${esc(x.meta.title)}"><i></i></button>`).join('');
  const dots = [...$('show-dots').children];
  const paintPlay = () => { $('show-play').innerHTML = ic(userPaused ? 'play' : 'pause'); $('show-play').setAttribute('aria-label', userPaused ? 'Play the slideshow' : 'Pause the slideshow'); };
  // Wait for ms of un-paused time; resolves false if the slide changed or the page went away.
  const sleep = (ms, tk) => new Promise((res) => {
    let left = ms;
    const t = setInterval(() => {
      if (tk !== token || !alive) { clearInterval(t); res(false); } else if (!paused() && (left -= 100) <= 0) { clearInterval(t); res(true); }
    }, 100);
  });
  async function show(i) {
    const tk = ++token;
    cur = (i + slides.length) % slides.length;
    const x = slides[cur];
    dots.forEach((b, k) => { if (k === cur) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    $('show-track').textContent = `${x.meta.track.no} · ${x.meta.track.title}`;
    $('show-title').textContent = x.meta.title;
    $('show-open').href = lessonHref(x.id);
    let lesson;
    try { lesson = await lessonModule(x.id); } catch (err) { console.error(err); return; }
    if (tk !== token || !alive) return;
    stage?.destroy();
    well.innerHTML = '<svg aria-hidden="true"></svg>';
    stage = new Stage(well.firstElementChild);
    const scene = createScene(lesson.build, {});
    stage.setScene(scene);
    const last = Math.min(scene.steps.length, x.steps || 6) - 1;
    const caption = (k) => { $('show-step').textContent = scene.steps[k].title; $('show-cap').textContent = scene.steps[k].caption; };
    if (userPaused) { caption(last); stage.goto(last, { animate: false }); return; }
    for (let k = 0; k <= last; k++) {
      caption(k);
      await stage.goto(k, { duration: 720 * motion.tween });
      if (tk !== token || !alive) return;
      const st = scene.steps[k];
      if (!(await sleep(Math.min(5200, 1300 + (st.title.length + st.caption.length) * 40) * motion.dwell, tk))) return;
    }
    lessonModule(slides[(cur + 1) % slides.length].id).catch(() => {}); // warm the next one
    show(cur + 1);
  }
  $('show-prev').addEventListener('click', () => show(cur - 1));
  $('show-next').addEventListener('click', () => show(cur + 1));
  $('show-dots').addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (b) show(+b.dataset.i); });
  $('show-play').addEventListener('click', () => { userPaused = !userPaused; paintPlay(); show(cur); });
  root.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hover = true; });
  root.addEventListener('pointerleave', () => { hover = false; });
  let downX = null;
  well.addEventListener('pointerdown', (e) => { downX = e.clientX; });
  well.addEventListener('pointerup', (e) => { if (downX != null && Math.abs(e.clientX - downX) > 44) show(cur + (e.clientX < downX ? 1 : -1)); downX = null; });
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
  io.observe(root);
  const off = prefs.onChange((k, v) => { if (k === 'motion') { userPaused = v === 'off'; paintPlay(); show(cur); } });
  paintPlay();
  show(0);
  return () => { alive = false; token++; io.disconnect(); off(); stage?.destroy(); };
}

/** The picture reel: one still frame per sample lesson, drawn only when its card scrolls near the screen. */
/** The picture reel as a 3D coverflow: the middle card faces you, its neighbours turn away in depth.
 *  It advances by itself every few seconds and stops on hover, focus, tap, when off screen, and for good
 *  when the visitor presses pause or chooses a card. With animation set to Still it never moves by itself. */
function mountReel() {
  const root = document.getElementById('cf');
  if (!root) return () => {};
  const items = [...root.querySelectorAll('.cf-item')], dots = [...root.querySelectorAll('#cf-dots button')];
  const n = items.length, stages = new Map();
  let cur = 0, stopped = motion.off, hover = false, visible = true, timer = 0;
  const draw = async (i) => {
    const li = items[(i + n) % n], svg = li.querySelector('svg');
    if (stages.has(li)) return;
    stages.set(li, null);
    try {
      const lesson = await lessonModule(svg.dataset.lesson);
      if (!svg.isConnected) return;
      const scene = createScene(lesson.build, {});
      let best = 0, max = -1;
      scene.steps.forEach((st, k) => { const c = st.snap.filter((p) => p.opacity > 0.05 && !p.dim).length; if (c >= max) { max = c; best = k; } });
      const stage = new Stage(svg);
      stage.setScene(scene); stage.goto(best, { animate: false });
      stages.set(li, stage);
    } catch (err) { console.error(err); }
  };
  const place = () => {
    const narrow = root.clientWidth < 700;
    items.forEach((li, i) => {
      let d = i - cur; if (d > n / 2) d -= n; if (d < -n / 2) d += n;
      const a = Math.abs(d), show = a <= (narrow ? 1 : 2);
      li.style.transform = `translateX(calc(-50% + ${d * (narrow ? 78 : 58)}%)) translateZ(${-a * 160}px) rotateY(${d === 0 ? 0 : d < 0 ? 38 : -38}deg) scale(${1 - a * 0.06})`;
      li.style.opacity = show ? '1' : '0';
      li.style.setProperty('--dim', String(Math.min(0.7, a * 0.3))); // faded by an overlay, so the text itself keeps full contrast
      li.style.zIndex = String(10 - a);
      li.style.pointerEvents = show ? 'auto' : 'none';
      li.classList.toggle('on', d === 0);
      li.setAttribute('aria-hidden', String(d !== 0));
      li.querySelector('a').tabIndex = d === 0 ? 0 : -1;
    });
    dots.forEach((b, i) => { if (i === cur) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    for (let k = -2; k <= 2; k++) draw(cur + k);
  };
  const go = (i) => { cur = (i + n) % n; place(); };
  const paused = () => stopped || hover || !visible || document.hidden || root.matches(':focus-within');
  const tick = () => { clearTimeout(timer); timer = setTimeout(() => { if (!paused()) go(cur + 1); tick(); }, 3800 * motion.dwell); };
  const paintPlay = () => { const b = document.getElementById('cf-play'); b.innerHTML = ic(stopped ? 'play' : 'pause'); b.setAttribute('aria-label', stopped ? 'Play' : 'Pause'); };
  const stopForGood = () => { stopped = true; paintPlay(); };
  document.getElementById('reel-prev').addEventListener('click', () => { stopForGood(); go(cur - 1); });
  document.getElementById('reel-next').addEventListener('click', () => { stopForGood(); go(cur + 1); });
  document.getElementById('cf-play').addEventListener('click', () => { stopped = !stopped; paintPlay(); });
  root.querySelector('#cf-dots').addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (b) { stopForGood(); go(+b.dataset.i); } });
  // a side card turns to the front first; the front card opens its lesson
  items.forEach((li, i) => li.addEventListener('click', (e) => { if (i !== cur) { e.preventDefault(); stopForGood(); go(i); } }));
  root.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { stopForGood(); go(cur + 1); } if (e.key === 'ArrowLeft') { stopForGood(); go(cur - 1); } });
  root.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hover = true; });
  root.addEventListener('pointerleave', () => { hover = false; });
  let sx = null;
  root.addEventListener('pointerdown', (e) => { sx = e.clientX; });
  root.addEventListener('pointerup', (e) => { if (sx != null && Math.abs(e.clientX - sx) > 50) { stopForGood(); go(cur + (e.clientX < sx ? 1 : -1)); } sx = null; });
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(root);
  const onResize = () => place(); addEventListener('resize', onResize);
  const off = prefs.onChange((k, v) => { if (k === 'motion') { stopped = v === 'off'; paintPlay(); } });
  paintPlay(); place(); tick();
  return () => { clearTimeout(timer); io.disconnect(); off(); removeEventListener('resize', onResize); stages.forEach((st) => st?.destroy()); };
}

// ---- curriculum ------------------------------------------------------------------
function curriculum() {
  setMeta(curriculumMeta(), routeOf.curriculum());
  app.innerHTML = `<main class="view">
    <header class="page-head wrap"><span class="eyebrow">The whole map</span><h1>AI &amp; machine learning curriculum</h1>
    <p>${PUBLISHED.length} concepts across ${PUBLISHED_TRACKS.length} tracks. Each one is a single animated lesson; tracks build on the ones before them.${anyComing() ? ' Dashed lessons are still being written.' : ''}</p></header>
    <div class="wrap">${trackMap()}</div>${footer()}</main>`;
}

// ---- path --------------------------------------------------------------------------
function pathView(id) {
  const p = PATHS.find((x) => x.id === id);
  if (!p) return notFound();
  setMeta(pathMeta(id), routeOf.path(id));
  const done = store.done;
  const seq = pathLessons(id);
  const up = nextUp(seq);
  const nDone = seq.filter((l) => ready.has(l.id) && done.has(l.id)).length;
  let n = 0;
  const groups = TRACKS.map((t) => ({ t, ls: t.lessons.filter((l) => l.paths.includes(id)) })).filter((g) => g.ls.length);
  app.innerHTML = `<main class="view">
    <header class="page-head wrap" style="--pc:${p.color}">
      <span class="eyebrow">Learning path · in this order</span><h1>${esc(roadmapName(id))}</h1><p>${esc(p.long)}</p>
      <div class="cta">
        ${up ? `<a class="btn primary" href="${lessonHref(up.id)}?path=${id}">${nDone ? 'Continue' : 'Start here'}: ${esc(up.title)} ${ic('arrow')}</a>` : ''}
        <span>${seq.length} lessons · ${nDone} done</span>
      </div>
      ${id !== 'python' ? `<p class="prereq">New to coding? Most of these tools are used from Python. Take the <a href="${href(routeOf.path('python'))}">Python for AI path</a> first, then come back.</p>` : ''}
      ${p.sources?.length ? `<p class="based-on">Based on: ${p.sources.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a>`).join(' · ')}</p>` : ''}
    </header>
    <div class="wrap"><div class="route">
      ${groups.map((g) => `
        <div class="route-track"><span class="track-no">${g.t.no}</span><h2>${esc(g.t.title)}</h2></div>
        ${g.ls.map((l) => {
          n++;
          const ok = ready.has(l.id);
          return `<${ok ? 'a' : 'div'} class="stop${done.has(l.id) ? ' done' : ''}${ok ? '' : ' soon'}" ${ok ? `href="${lessonHref(l.id)}?path=${id}"` : ''}>
            <span class="num">${ok && done.has(l.id) ? ic('check') : String(n).padStart(2, '0')}</span>
            <div><h3>${esc(l.title)}</h3><p>${esc(l.blurb)}</p></div>
            <span class="go">${ok ? ic('arrow') : 'in production'}</span>
          </${ok ? 'a' : 'div'}>`;
        }).join('')}`).join('')}
    </div></div>${footer()}</main>`;
}

// ---- lesson ------------------------------------------------------------------------
async function lessonView(id, query, tk) {
  const meta = byId(id);
  if (!meta || !ready.has(id)) return notFound();
  setMeta(lessonMeta(meta), routeOf.learn(id));
  let lesson;
  try { lesson = (await import(new URL(`../../lessons/${id}.js`, import.meta.url).href)).default; }
  catch (err) { console.error(err); if (tk === navToken) notFound('This lesson failed to load.'); return; }
  if (tk !== navToken) return; // the user navigated away while the module was loading
  setMeta(lessonMeta(meta, lesson), routeOf.learn(id));

  const pathId = PATHS.some((p) => p.id === query.get('path')) ? query.get('path') : null;
  const seq = (pathId ? pathLessons(pathId) : ALL).filter((l) => ready.has(l.id));
  const pos = seq.findIndex((l) => l.id === id);
  const prev = seq[pos - 1], next = seq[pos + 1];
  const q = pathId ? `?path=${pathId}` : '';
  const done = store.done;

  const params = {};
  let scene = createScene(lesson.build, params);
  const pl = lesson.pipeline || { stages: [], active: -1, note: '' };
  const para = (p) => (Array.isArray(p) ? p : [p]).map((x) => `<p>${esc(x)}</p>`).join('');
  // the reading part of a lesson: one article, every section visible, in the order a learner needs it
  const sections = [
    lesson.takeaways?.length && ['short', 'In short'],
    ['how', 'How it works'],
    pl.stages.length && ['fits', 'Where it fits'],
    ['tools', 'Tools that do this'],
    lesson.pitfalls?.length && ['mistakes', 'Common mistakes'],
    ['quiz', 'Quiz'],
    ['sources', 'Sources'],
  ].filter(Boolean);
  const related = meta.track.lessons.filter((l) => l.id !== id && ready.has(l.id)).slice(0, 4);

  app.innerHTML = `
  <div class="scrim" id="scrim"></div>
  <aside class="side" id="side" aria-label="Lesson list">
    <div class="side-links"><a href="${href()}">Home</a><a href="${href()}#paths">Paths</a><a href="${href(routeOf.curriculum())}">Curriculum</a></div>
    <p class="eyebrow side-title">${pathId ? esc(PATHS.find((p) => p.id === pathId).title) + ' path' : 'All lessons'}</p>
    ${TRACKS.map((t) => {
      const ls = t.lessons.filter((l) => !pathId || l.paths.includes(pathId));
      if (!ls.length) return '';
      return `<div class="side-track${t.id === meta.track.id ? ' open' : ''}">
        <button type="button" aria-expanded="${t.id === meta.track.id}">${esc(t.title)}<span>${t.no}</span></button>
        <ul>${ls.map((l) => (ready.has(l.id)
          ? `<li><a href="${lessonHref(l.id)}${q}" class="${done.has(l.id) ? 'done' : ''}" ${l.id === id ? 'aria-current="page"' : ''}><i></i>${esc(l.title)}</a></li>`
          : `<li><span aria-disabled="true"><i></i>${esc(l.title)}</span></li>`)).join('')}</ul>
      </div>`;
    }).join('')}
  </aside>

  <main class="lesson view">
    <div class="lesson-top">
      <nav class="crumbs" aria-label="Breadcrumb">
        <a href="${href()}">Home</a><span>/</span><a href="${href(routeOf.curriculum())}">${esc(meta.track.no)} ${esc(meta.track.title)}</a><span>/</span><span>${pos + 1} of ${seq.length}</span>
      </nav>
      <div class="badges">${meta.paths.map((pid) => `<a class="badge" href="${href(routeOf.path(pid))}">${esc(PATHS.find((p) => p.id === pid).title)}</a>`).join('')}</div>
    </div>
    <header class="lesson-head"><h1>${esc(lesson.title || meta.title)}</h1><p>${esc(lesson.tagline || meta.blurb)}</p></header>

    <div class="layout-bar"><button type="button" class="icon-btn layout-btn" id="layout-btn" aria-pressed="false" title="Move and resize the picture, explanation and panels">${ic('layout')}<span>Layout</span></button>
      <div class="layout-actions" id="layout-actions" hidden><span>Drag a block by its title bar, resize it from its blue corner, or use its arrows. Saved in this browser only.</span><button type="button" class="text-btn" id="layout-reset">Reset layout</button><button type="button" class="btn sm primary" id="layout-done">Done</button></div></div>
    <div class="bench board" id="board">
      <section class="stage-card blk" id="stage-card" data-blk="picture" aria-label="Animation">
        <div class="well"><svg id="stage" role="img" aria-label="Animated diagram explaining ${esc((lesson.title || meta.title).toLowerCase())}, step by step. The current step is described in the caption below."></svg></div>
        <div class="dock">
          <button class="pbtn" id="b-restart" title="Restart (R)" aria-label="Restart">${ic('restart')}</button>
          <button class="pbtn wide" id="b-prev" title="Previous step (←)" aria-label="Back">${ic('prev')}<span>Back</span></button>
          <button class="pbtn play wide" id="b-play" title="Play / pause (Space)" aria-label="Play">${ic('play')}<span>Play</span></button>
          <button class="pbtn wide" id="b-next" title="Next step (→)" aria-label="Next">${ic('next')}<span>Next</span></button>
          <div class="scrub" id="scrub" role="group" aria-label="Steps"></div>
          <button class="speed" id="b-speed" title="Playback speed" aria-label="Playback speed">1×</button>
          <button class="pbtn" id="b-full" title="Fullscreen (F)" aria-label="Fullscreen">${ic('expand')}</button>
        </div>
        <p class="hint">Press <b>Play</b> to watch, or <b>Next</b> to go one step at a time.${scene.controls.length ? ' Change the inputs next to or below the picture and the numbers update.' : ''}<span class="swipe-hint"> On a small screen, swipe the picture sideways or turn your phone.</span></p>
      </section>
      <section class="blk blk-caption" data-blk="caption" aria-label="Explanation"><div class="caption" id="caption" aria-live="polite"><span class="count" id="count"></span><h2 id="cap-title"></h2><p id="cap-text"></p></div></section>
      <section class="panel blk" id="controls" data-blk="controls" hidden><h2 class="eyebrow">Try it: change the inputs</h2><div id="ctrl-body"></div></section>
      <section class="panel blk" data-blk="steps"><h2 class="eyebrow">Steps</h2><div class="outline" id="outline"></div></section>
    </div>

    <article class="read" aria-label="About this concept">
      <nav class="toc" aria-label="On this page">${sections.map(([k, t]) => `<a href="#s-${k}">${t}</a>`).join('')}</nav>

      ${lesson.takeaways?.length ? `<section class="r-sec short" id="s-short"><h2>In short</h2>
        <ul class="ticks">${lesson.takeaways.map((t) => `<li>${ic('check')}<span>${esc(t)}</span></li>`).join('')}</ul></section>` : ''}

      <section class="r-sec" id="s-how"><h2>How it works</h2>
        ${(lesson.mechanism || []).map((m) => `<div class="mech"><h3>${esc(m.h)}</h3>${para(m.p)}${m.formula ? `<div class="formula">${esc(m.formula)}</div>` : ''}</div>`).join('')}
      </section>

      ${pl.stages.length ? `<section class="r-sec" id="s-fits"><h2>Where it fits</h2>
        <div class="pipe-row">${pl.stages.map((st, i) => `${i ? ic('next') : ''}<span class="${i === pl.active ? 'on' : ''}">${esc(st)}</span>`).join('')}</div>
        ${pl.note ? `<p>${esc(pl.note)}</p>` : ''}</section>` : ''}

      <section class="r-sec" id="s-tools"><h2>Tools that do this</h2>
        ${lesson.toolsNote ? `<p class="lead">${esc(lesson.toolsNote)}</p>` : ''}
        <div class="tools">${(lesson.tools || []).map((t) => `<div class="tool"><h3>${esc(t.name)} <span>${esc(t.kind || '')}</span></h3><p>${esc(t.note)}</p></div>`).join('')}</div>
      </section>

      ${lesson.pitfalls?.length ? `<section class="r-sec" id="s-mistakes"><h2>Common mistakes</h2>
        <ul class="warns">${lesson.pitfalls.map((t) => `<li><span aria-hidden="true">!</span><p>${esc(t)}</p></li>`).join('')}</ul></section>` : ''}

      <section class="r-sec quiz-sec" id="s-quiz"><h2>Test yourself</h2>
        <p class="lead">Five quick questions. Answering from memory is what makes it stick: you see at once whether you were right and why, missed questions come back at the end, and every question returns for a short review over the next days.</p>
        <div class="qz" id="qz"><button type="button" class="btn primary" id="qz-start">Start the quiz</button><span class="qz-best" id="qz-best"></span></div></section>

      <section class="r-sec" id="s-sources"><h2>Sources</h2>
        <ol class="srcs">${(lesson.sources || []).map((x) => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.title)}</a></li>`).join('')}</ol></section>

      ${related.length ? `<section class="r-sec" id="s-related"><h2>More in ${esc(meta.track.title)}</h2>
        <div class="related">${related.map((l) => `<a href="${lessonHref(l.id)}${q}"><b>${esc(l.title)}</b><span>${esc(l.blurb)}</span></a>`).join('')}</div></section>` : ''}
    </article>

    ${SITE.support ? `<aside class="support">
      <div><b>Did this lesson help?</b><span>The course is free, with no ads and no sign-up. If it saved you time, you can buy me a coffee.</span></div>
      <a class="btn coffee" href="${SITE.support}" target="_blank" rel="noopener noreferrer">${ic('coffee')} Buy me a coffee</a>
    </aside>` : ''}

    <nav class="pager" aria-label="Lesson navigation">
      ${prev ? `<a href="${lessonHref(prev.id)}${q}"><span>Previous</span><b>${esc(prev.title)}</b></a>` : '<span></span>'}
      ${next ? `<a class="next" href="${lessonHref(next.id)}${q}"><span>Next</span><b>${esc(next.title)}</b></a>` : '<span></span>'}
    </nav>
    ${footer('footer')}
  </main>`;
  focusHeading();

  const $ = (x) => document.getElementById(x);

  // ---- drawer
  const side = $('side'), scrim = $('scrim');
  const setDrawer = (open) => {
    side.classList.toggle('open', open); scrim.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', open);
    if (open) {
      const cur = side.querySelector('[aria-current="page"]') || side.querySelector('a, button');
      cur?.scrollIntoView({ block: 'center' });
      cur?.focus({ preventScroll: true });
    }
  };
  // keep keyboard focus inside the open drawer; leaving it closes it and returns focus to the button
  side.addEventListener('focusout', (e) => {
    if (side.classList.contains('open') && e.relatedTarget && !side.contains(e.relatedTarget) && e.relatedTarget !== menuBtn) { setDrawer(false); menuBtn.focus(); }
  });
  const onMenu = () => { const open = !side.classList.contains('open'); setDrawer(open); if (!open) menuBtn.focus(); };
  menuBtn.addEventListener('click', onMenu);
  scrim.addEventListener('click', () => setDrawer(false));
  side.querySelectorAll('.side-track > button').forEach((b) => b.addEventListener('click', () => {
    const open = b.parentElement.classList.toggle('open');
    b.setAttribute('aria-expanded', open);
  }));

  // ---- layout: the visitor can reorder the four blocks, make each full or half width, and enlarge the
  // picture and the explanation. Kept in this browser only (localStorage "azh:layout"); Reset restores it.
  const board = $('board');
  const NAMES = { picture: 'Picture', caption: 'Explanation', controls: 'Try it', steps: 'Steps' };
  const DEF = { order: ['picture', 'caption', 'controls', 'steps'], span: { picture: 12, caption: 12, controls: 6, steps: 6 }, pic: 1, cap: 1 };
  const loadLayout = () => {
    try {
      const x = JSON.parse(localStorage.getItem('azh:layout'));
      if (!x || !Array.isArray(x.order)) return structuredClone(DEF);
      const span = { ...DEF.span, ...(x.span || {}) };
      for (const [k, v] of Object.entries(x.half || {})) if (!x.span) span[k] = v ? 6 : 12; // layouts saved before widths were free
      return { ...DEF, ...x, span };
    } catch { return structuredClone(DEF); }
  };
  const WIDTHS = [4, 6, 8, 12];
  const widthName = (n) => (n >= 12 ? 'Full' : n >= 8 ? '⅔' : n >= 6 ? '½' : n >= 4 ? '⅓' : '¼');
  let lay = loadLayout();
  const saveLayout = () => { try { localStorage.setItem('azh:layout', JSON.stringify(lay)); } catch { /* private mode */ } };
  const blocks = [...board.querySelectorAll('.blk')];
  blocks.forEach((b) => {
    const k = b.dataset.blk, sizable = k === 'picture' || k === 'caption';
    const t = document.createElement('div');
    t.className = 'blk-tools';
    t.innerHTML = `<span class="grip" aria-hidden="true">⠿</span><b>${NAMES[k]}</b>
      <button type="button" class="icon-btn" data-act="up" aria-label="Move ${NAMES[k]} up">${ic('up')}</button>
      <button type="button" class="icon-btn" data-act="down" aria-label="Move ${NAMES[k]} down">${ic('down')}</button>
      <button type="button" class="icon-btn" data-act="width" aria-label="Change the width of ${NAMES[k]}"></button>
      ${sizable ? `<button type="button" class="icon-btn" data-act="smaller" aria-label="Make ${NAMES[k]} smaller">A−</button><button type="button" class="icon-btn" data-act="bigger" aria-label="Make ${NAMES[k]} bigger">A+</button>` : ''}`;
    b.prepend(t);
    // a corner handle: drag sideways for width (snaps to 12 columns), down for size where that makes sense
    const h = document.createElement('div');
    h.className = 'blk-resize';
    h.setAttribute('aria-hidden', 'true');
    h.title = sizable ? 'Drag sideways to change the width, down to make it bigger' : 'Drag sideways to change the width, down to make it taller';
    b.append(h);
    h.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      h.setPointerCapture(e.pointerId);
      const k2 = b.dataset.blk, key = k2 === 'picture' ? 'pic' : 'cap';
      const start = { x: e.clientX, y: e.clientY, span: lay.span[k2], size: lay[key], h: lay.h?.[k2] || b.getBoundingClientRect().height };
      const col = (board.getBoundingClientRect().width + 18) / 12;
      b.classList.add('resizing');
      const onMove = (ev) => {
        lay.span[k2] = Math.max(3, Math.min(12, Math.round(start.span + (ev.clientX - start.x) / col)));
        if (sizable) lay[key] = Math.round(Math.max(0.6, Math.min(2, start.size + (ev.clientY - start.y) / 400)) * 100) / 100;
        else { lay.h = lay.h || {}; lay.h[k2] = Math.max(0, Math.round(start.h + ev.clientY - start.y)); }
        applyLayout();
      };
      const onUp = () => { h.removeEventListener('pointermove', onMove); h.removeEventListener('pointerup', onUp); h.removeEventListener('pointercancel', onUp); b.classList.remove('resizing'); saveLayout(); };
      h.addEventListener('pointermove', onMove); h.addEventListener('pointerup', onUp); h.addEventListener('pointercancel', onUp);
    });
  });
  const GAP = 18, ROW = 2;
  const fit = (b) => { b.style.gridRowEnd = 'span ' + Math.max(1, Math.ceil((b.getBoundingClientRect().height + GAP) / ROW)); };
  const ro = new ResizeObserver((entries) => entries.forEach((en) => fit(en.target)));
  blocks.forEach((b) => ro.observe(b));
  const applyLayout = () => {
    lay.order.forEach((k, i) => { const b = board.querySelector(`[data-blk="${k}"]`); if (b) b.style.order = i; });
    blocks.forEach((b) => {
      const n = lay.span[b.dataset.blk] || 12;
      b.style.setProperty('--span', n);
      b.style.minHeight = lay.h?.[b.dataset.blk] ? lay.h[b.dataset.blk] + 'px' : '';
      const w = b.querySelector('[data-act="width"]'); if (w) w.textContent = `Width: ${widthName(n)}`;
    });
    board.style.setProperty('--pic', lay.pic);
    board.style.setProperty('--cap', lay.cap);
  };
  const move = (k, d) => { const i = lay.order.indexOf(k), j = i + d; if (j < 0 || j >= lay.order.length) return; [lay.order[i], lay.order[j]] = [lay.order[j], lay.order[i]]; };
  board.addEventListener('click', (e) => {
    const btn = e.target.closest('.blk-tools button'); if (!btn) return;
    const k = btn.closest('.blk').dataset.blk, act = btn.dataset.act;
    if (act === 'up') move(k, -1);
    if (act === 'down') move(k, 1);
    if (act === 'width') { const cur = lay.span[k] || 12; lay.span[k] = WIDTHS.find((w) => w > cur) || WIDTHS[0]; }
    const key = k === 'picture' ? 'pic' : 'cap', step = act === 'bigger' ? 0.15 : act === 'smaller' ? -0.15 : 0;
    if (step) lay[key] = Math.round(Math.min(2, Math.max(0.6, lay[key] + step)) * 100) / 100;
    applyLayout(); saveLayout();
    if (act === 'up' || act === 'down') btn.focus();
  });
  // drag by the block's title bar, with mouse, pen or finger. The layout changes live under the pointer:
  // the block goes before or after the one nearest the pointer, and when it lands beside a narrower block it
  // narrows itself to fill the rest of that row. The grid fills gaps on its own (grid-auto-flow: dense).
  let drag = null;
  const ghost = document.createElement('div');
  ghost.className = 'blk-ghost'; ghost.hidden = true; document.body.append(ghost);
  const place = (px, py) => {
    const me = board.querySelector('[data-blk="' + drag.k + '"]').getBoundingClientRect();
    if (px >= me.left && px <= me.right && py >= me.top && py <= me.bottom) return; // still over itself
    let best = null, bd = Infinity;
    for (const el of blocks) {
      if (el.dataset.blk === drag.k) continue;
      const r = el.getBoundingClientRect();
      const dx = Math.max(r.left - px, 0, px - r.right), dy = Math.max(r.top - py, 0, py - r.bottom);
      const d = Math.hypot(dx, dy);
      if (d < bd) { bd = d; best = { el, r }; }
    }
    if (!best) return;
    const { el, r } = best, tk = el.dataset.blk;
    const beside = py >= r.top && py <= r.bottom && (px < r.left || px > r.right || (lay.span[tk] || 12) < 12);
    const after = beside ? px > r.left + r.width / 2 : py > r.top + r.height / 2;
    const order = lay.order.filter((k) => k !== drag.k);
    order.splice(order.indexOf(tk) + (after ? 1 : 0), 0, drag.k);
    const span = { ...lay.span };
    const room = 12 - (lay.span[tk] || 12), tspan = lay.span[tk] || 12;
    // beside a narrower block: fill the rest of its row; above or below a narrower block: take its column
    span[drag.k] = beside ? (room >= 3 ? Math.min(drag.span, room) : drag.span) : (tspan < 12 && px >= r.left && px <= r.right ? tspan : drag.span);
    if (order.join() === lay.order.join() && span[drag.k] === lay.span[drag.k]) return;
    lay.order = order; lay.span = span;
    applyLayout();
  };
  blocks.forEach((b) => {
    const bar = b.querySelector('.blk-tools');
    bar.addEventListener('pointerdown', (e) => {
      if (!board.classList.contains('editing') || e.button > 0 || e.target.closest('button')) return;
      e.preventDefault();
      bar.setPointerCapture(e.pointerId);
      drag = { k: b.dataset.blk, span: lay.span[b.dataset.blk] || 12, id: e.pointerId };
      b.classList.add('dragging'); board.classList.add('is-dragging');
      ghost.textContent = NAMES[drag.k]; ghost.hidden = false;
      ghost.style.transform = 'translate(' + (e.clientX + 14) + 'px,' + (e.clientY + 14) + 'px)';
    });
    bar.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      ghost.style.transform = 'translate(' + (e.clientX + 14) + 'px,' + (e.clientY + 14) + 'px)';
      place(e.clientX, e.clientY);
      // scroll the page when dragging near the top or bottom edge
      if (e.clientY < 60) scrollBy(0, -14); else if (e.clientY > innerHeight - 60) scrollBy(0, 14);
    });
    const end = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      b.classList.remove('dragging'); board.classList.remove('is-dragging');
      ghost.hidden = true; drag = null; saveLayout();
    };
    bar.addEventListener('pointerup', end);
    bar.addEventListener('pointercancel', end);
  });
  const setEditing = (on) => {
    board.classList.toggle('editing', on);
    $('layout-actions').hidden = !on;
    $('layout-btn').setAttribute('aria-pressed', on);
  };
  $('layout-btn').addEventListener('click', () => setEditing(!board.classList.contains('editing')));
  $('layout-done').addEventListener('click', () => { setEditing(false); $('layout-btn').focus(); });
  $('layout-reset').addEventListener('click', () => { lay = structuredClone(DEF); try { localStorage.removeItem('azh:layout'); } catch { /* ignore */ } applyLayout(); });
  applyLayout();

  // ---- the quiz at the end of the article (feature 004); the section goes away if this lesson has none yet
  quiz.loadQuiz(id).then((qs) => {
    const sec = $('s-quiz'); if (!sec) return;
    if (!qs.length) { sec.remove(); document.querySelector('.toc a[href="#s-quiz"]')?.remove(); return; }
    const stars = quiz.load().stars[id] || 0;
    $('qz-best').textContent = stars ? `Your best: ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}` : `${qs.length} questions · about 2 minutes`;
    $('qz-start').addEventListener('click', () => quiz.playRound($('qz'), qs.map((q) => ({ lessonId: id, q })), {
      lessonId: id, reviewHref: href(routeOf.review()),
      // pictures use the default inputs, which the questions are written against
      picture: (svg, _id, k) => quizPicture(svg, createScene(lesson.build, {}), k),
      stepTitle: (_id, k) => scene.steps[k]?.title,
      // wrong answer: bring the animation into view at that step and play it, so the idea is seen again
      watch: (_id, k) => {
        $('board').scrollIntoView({ behavior: motion.off ? 'auto' : 'smooth', block: 'start' });
        player.pause(); player.seek(Math.max(0, k - 1), { animate: false }).then(() => setTimeout(() => player.seek(k, { animate: true }), motion.off ? 0 : 600));
        $('board').classList.remove('replay'); void $('board').offsetWidth; $('board').classList.add('replay');
      },
    }));
  });

  // ---- stage + player
  const stage = new Stage($('stage'));
  stage.setScene(scene);
  const cap = $('caption'), scrub = $('scrub'), outline = $('outline');
  let dwellAnim = null;

  const buildNav = () => {
    scrub.innerHTML = scene.steps.map((s, i) => `<button type="button" tabindex="-1" title="${i + 1}. ${esc(s.title)}" aria-label="Step ${i + 1}: ${esc(s.title)}" data-i="${i}"><i></i></button>`).join('');
    outline.innerHTML = scene.steps.map((s, i) => `<button type="button" data-i="${i}"><span>${String(i + 1).padStart(2, '0')}</span>${esc(s.title)}</button>`).join('');
  };
  const showStep = (i, swap = true) => {
    const s = scene.steps[i];
    $('count').textContent = `Step ${i + 1} of ${scene.steps.length}`;
    $('cap-title').textContent = s.title;
    $('cap-text').textContent = s.caption;
    if (swap) { cap.classList.remove('swap'); void cap.offsetWidth; cap.classList.add('swap'); }
    scrub.querySelectorAll('button').forEach((b, k) => { b.className = k < i ? 'past' : k === i ? 'now' : ''; });
    outline.querySelectorAll('button').forEach((b, k) => {
      b.classList.toggle('now', k === i);
      if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      if (k === i) { const top = b.offsetTop - outline.offsetTop; if (top < outline.scrollTop || top + b.offsetHeight > outline.scrollTop + outline.clientHeight) outline.scrollTop = top - 40; }
    });
    $('b-prev').disabled = i === 0;
    $('b-next').disabled = i === scene.steps.length - 1;
    if (i === scene.steps.length - 1) store.mark(id);
  };
  const player = new Player(stage, {
    onStep: (i) => showStep(i),
    onState: (playing) => { $('b-play').innerHTML = `${ic(playing ? 'pause' : 'play')}<span>${playing ? 'Pause' : 'Play'}</span>`; $('b-play').setAttribute('aria-label', playing ? 'Pause' : 'Play'); },
    onDwell: (ms) => {
      dwellAnim?.cancel(); dwellAnim = null;
      const bar = scrub.querySelector('button.now i');
      if (bar && ms > 0) dwellAnim = bar.animate([{ width: '0%' }, { width: '100%' }], { duration: ms, fill: 'forwards' });
    },
  });
  buildNav();
  const startAt = Math.max(1, Math.min(scene.steps.length, parseInt(query.get('step'), 10) || 1)) - 1;
  player.seek(startAt, { animate: startAt === 0 });

  $('b-play').addEventListener('click', () => player.toggle());
  $('b-next').addEventListener('click', () => player.next());
  $('b-prev').addEventListener('click', () => player.prev());
  $('b-restart').addEventListener('click', () => player.restart());
  const speeds = [1, 1.25, 1.5, 2, 0.5, 0.75];
  $('b-speed').addEventListener('click', (e) => { const s = speeds[(speeds.indexOf(player.speed) + 1) % speeds.length]; player.setSpeed(s); e.currentTarget.textContent = `${s}×`; });
  const card = $('board');
  const canFull = !!(document.fullscreenEnabled && card.requestFullscreen);
  if (!canFull) $('b-full').hidden = true;
  const full = () => {
    if (!canFull) return;
    if (document.fullscreenElement) { document.exitFullscreen(); return; }
    // On a phone, full screen is most useful sideways. Not every browser allows locking; that is fine.
    card.requestFullscreen().then(() => { if (matchMedia('(pointer: coarse)').matches) screen.orientation?.lock?.('landscape').catch(() => {}); }).catch(() => {});
  };
  $('b-full').addEventListener('click', full);
  const jump = (e) => { const b = e.target.closest('button[data-i]'); if (b) { player.pause(); player.seek(+b.dataset.i); b.blur(); } };
  scrub.addEventListener('click', jump);
  outline.addEventListener('click', jump);

  // ---- live controls
  const renderControls = () => {
    if (!scene.controls.length) return;
    $('controls').hidden = false;
    $('ctrl-body').innerHTML = scene.controls.map((c) => {
      if (c.kind === 'slider') return `<div class="ctrl"><label for="c-${c.id}">${esc(c.label)}<output id="o-${c.id}">${c.value}</output></label><input type="range" id="c-${c.id}" data-id="${c.id}" min="${c.min}" max="${c.max}" step="${c.step}" value="${c.value}"></div>`;
      const opts = c.kind === 'select' ? c.options : [{ value: false, label: 'Off' }, { value: true, label: 'On' }];
      return `<div class="ctrl"><span class="lbl" id="l-${c.id}">${esc(c.label)}</span><div class="seg" role="group" aria-labelledby="l-${c.id}" data-id="${c.id}">${opts.map((o) => `<button type="button" data-v="${esc(o.value)}" aria-pressed="${String(o.value) === String(c.value)}">${esc(o.label)}</button>`).join('')}</div></div>`;
    }).join('');
  };
  const rebuild = () => {
    const i = player.index;
    scene = createScene(lesson.build, params);
    const same = stage.setScene(scene);
    buildNav();
    const k = Math.min(i, scene.steps.length - 1);
    showStep(k, false);
    stage.goto(k, { animate: same, duration: 320 });
  };
  renderControls();
  $('ctrl-body').addEventListener('input', (e) => {
    const el = e.target;
    if (el.type !== 'range') return;
    params[el.dataset.id] = Number(el.value);
    $(`o-${el.dataset.id}`).textContent = el.value;
    player.pause();
    rebuild();
  });
  $('ctrl-body').addEventListener('click', (e) => {
    const b = e.target.closest('.seg button');
    if (!b) return;
    const seg = b.parentElement, c = scene.controls.find((x) => x.id === seg.dataset.id);
    const raw = b.dataset.v;
    params[c.id] = c.kind === 'toggle' ? raw === 'true' : (c.options.find((o) => String(o.value) === raw)?.value ?? raw);
    seg.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    player.pause();
    rebuild();
  });

  const onKey = (e) => {
    if (e.key === 'Escape' && side.classList.contains('open')) { setDrawer(false); menuBtn.focus(); return; }
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input, textarea, select, [role="tablist"], .side')) return;
    if (e.key === ' ') { if (e.target.closest('button, a')) return; e.preventDefault(); player.toggle(); }
    else if (e.key === 'ArrowRight') player.next();
    else if (e.key === 'ArrowLeft') player.prev();
    else if (e.key === 'r' || e.key === 'R') player.restart();
    else if (e.key === 'f' || e.key === 'F') full();
  };
  document.addEventListener('keydown', onKey);
  cleanup = () => {
    document.removeEventListener('keydown', onKey);
    menuBtn.removeEventListener('click', onMenu);
    menuBtn.setAttribute('aria-expanded', 'false');
    dwellAnim?.cancel(); player.destroy(); stage.destroy();
  };
}

// ---- updates (changelog) ------------------------------------------------------------
const fmtDate = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
// ---- AI news (loaded by the visitor's browser, only after they agree) -------------------
function newsView() {
  setMeta(newsMeta(), routeOf.news());
  app.innerHTML = `<main class="view">
    <header class="page-head wrap"><span class="eyebrow">Updated every time you open it</span><h1>Latest AI news</h1>
      <p>The ten most discussed announcements from official AI sources in the last two weeks, and the newest versions of the official AI developer kits. Headlines link to the original.</p></header>
    <div class="wrap news" id="news">
      <section class="news-consent" id="news-consent">
        <h2>Load the news in your browser?</h2>
        <p>To fetch the list, your browser connects to <b>${NEWS_HOSTS.join('</b>, <b>')}</b>. Those services see your IP address, as any website you visit does. Nothing is sent from this site, and nothing is stored about you. <a href="${href(routeOf.privacy())}">Privacy notice</a></p>
        <div class="cta"><button type="button" class="btn primary" id="news-once">Load the news</button><button type="button" class="btn" id="news-always">Always load it on this device</button></div>
      </section>
      <div id="news-body" hidden></div>
    </div>${footer()}</main>`;
  const body = document.getElementById('news-body'), consent = document.getElementById('news-consent');
  const show = async () => {
    consent.hidden = true; body.hidden = false;
    body.innerHTML = '<p class="news-status" role="status">Loading the latest AI news…</p>';
    let d;
    try { d = await loadNews(); } catch { d = { top: [], releases: [], failed: 3 }; }
    if (!document.body.contains(body)) return;
    const day = (s) => (s ? fmtDate(s) : '');
    body.innerHTML = `
      <section class="r-sec"><h2>Top 10 in the last two weeks</h2>
        ${d.top.length ? `<ol class="news-list">${d.top.map((n) => `<li>
          <a class="n-title" href="${esc(n.url)}" target="_blank" rel="noopener noreferrer">${esc(n.title)}</a>
          <span class="n-meta"><b>${esc(n.source)}</b>${n.date ? ` · ${day(n.date)}` : ''}${n.points ? ` · ${n.points} votes · <a href="${esc(n.discussion)}" target="_blank" rel="noopener noreferrer">${n.comments} comments</a>` : ''}</span>
        </li>`).join('')}</ol>` : '<p>The news could not be loaded right now. Please try again later.</p>'}
      </section>
      ${d.releases.length ? `<section class="r-sec"><h2>New versions of the official AI developer kits</h2>
        <ul class="news-rel">${d.releases.map((r) => `<li><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.name)} ${esc(r.version)}</a><span>${day(r.date)}</span></li>`).join('')}</ul></section>` : ''}
      <p class="news-foot">How this list is made: stories on Hacker News from the last 14 days that link to an official site of Anthropic, OpenAI, Google, Google DeepMind, OWASP, NIST, Hugging Face, GitHub, Microsoft, Meta, Mistral AI, AWS or xAI, ranked by votes; if there are fewer than ten, the newest posts from Google's AI blog fill the list. Votes show what people discussed, not an editorial judgement.${d.failed ? ' Some sources did not answer, so the list may be shorter than usual.' : ''} Loaded ${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}. ${prefs.get('news') ? `<button type="button" class="text-btn" id="news-off">Stop loading it automatically</button>` : ''}</p>`;
    document.getElementById('news-off')?.addEventListener('click', (e) => { prefs.set('news', false); e.target.remove(); });
  };
  document.getElementById('news-once').addEventListener('click', show);
  document.getElementById('news-always').addEventListener('click', () => { prefs.set('news', true); show(); });
  if (prefs.get('news') === true) show();
}

/** Plays one step of a lesson animation in a quiz card: from the step before into this one, repeating. */
function quizPicture(svg, sc, k) {
  const stage = new Stage(svg);
  stage.setScene(sc);
  const play = () => { stage.goto(Math.max(0, k - 1), { animate: false }); stage.goto(k, { animate: !motion.off }); };
  play();
  const t = motion.off ? 0 : setInterval(play, 4200);
  return () => { clearInterval(t); stage.destroy(); };
}

// ---- quiz review: questions due today from every lesson, mixed (feature 004) ---------------
async function reviewView() {
  setMeta(reviewMeta(), routeOf.review());
  app.innerHTML = `<main class="view">
    <header class="page-head wrap"><span class="eyebrow">Spaced review</span><h1>Review</h1>
      <p>Questions from lessons you played, due today. Answering them again at growing gaps (1, 3, 7, 16 and 35 days) is the most reliable way to keep what you learnt. Saved in this browser only.</p></header>
    <div class="wrap"><section class="r-sec quiz-sec"><div class="qz" id="qz"><p role="status">Loading your questions…</p></div></section></div>${footer()}</main>`;
  const root = document.getElementById('qz');
  const dueCards = quiz.due().slice(0, 10);
  const byLesson = new Map();
  for (const c of dueCards) if (!byLesson.has(c.lessonId)) byLesson.set(c.lessonId, await quiz.loadQuiz(c.lessonId));
  const items = dueCards.map((c) => {
    const q = (byLesson.get(c.lessonId) || []).find((x) => quiz.cardKey(c.lessonId, x) === c.key);
    const meta = byId(c.lessonId);
    return q && { lessonId: c.lessonId, q, lessonTitle: meta?.title };
  }).filter(Boolean);
  if (!root.isConnected) return;
  if (!items.length) {
    const s = quiz.summary(), nd = quiz.nextDue();
    root.innerHTML = `<div class="qz-end"><h3>${s.played ? 'All caught up!' : 'Nothing to review yet'}</h3><p>${s.played ? `Your next review is due on ${fmtDate(nd)}. ${s.streak ? `You are on a ${s.streak}-day streak.` : ''}` : 'Play the quiz at the end of any lesson. Its questions come back here when they are due.'}</p><div class="cta"><a class="btn primary" href="${lessonHref(nextUp(readyAll()).id)}">Go to a lesson</a></div></div>`;
    return;
  }
  const scenes = new Map();
  const sceneOf = async (lid) => { if (!scenes.has(lid)) scenes.set(lid, createScene((await lessonModule(lid)).build, {})); return scenes.get(lid); };
  for (const lid of new Set(items.map((x) => x.lessonId))) { try { await sceneOf(lid); } catch { /* picture questions fall back to text */ } }
  quiz.playRound(root, items, {
    reviewHref: href(routeOf.review()),
    picture: async (svg, lid, k) => quizPicture(svg, await sceneOf(lid), k),
    stepTitle: (lid, k) => scenes.get(lid)?.steps[k]?.title,
    watch: (lid, k) => { location.href = `${lessonHref(lid)}?step=${k + 1}#board`; },
  });
}

function updatesView() {
  setMeta(updatesMeta(), routeOf.updates());
  app.innerHTML = `<main class="view">
    <header class="page-head wrap"><span class="eyebrow">${esc(SITE.name)}</span><h1>What's new</h1>
      <p>New lessons, paths and improvements, newest first. The course is updated regularly; follow along with the <a href="${href('feed.xml')}">RSS feed</a> or by watching the <a href="${SITE.repo}" target="_blank" rel="noopener noreferrer">project on GitHub</a>.</p></header>
    <div class="wrap"><div class="doc updates">
      ${UPDATES.map((u, i) => `<section id="u-${u.date}-${UPDATES.length - i}"><p class="u-date"><time datetime="${u.date}">${fmtDate(u.date)}</time></p><h2>${esc(u.title)}</h2><ul>${u.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>`).join('')}
    </div></div>${footer()}</main>`;
}

// ---- privacy notice / terms ----------------------------------------------------------
function legalView(key) {
  const doc = LEGAL[key];
  setMeta(legalMeta(doc), doc.route);
  app.innerHTML = `<main class="view">
    <header class="page-head wrap"><span class="eyebrow">${esc(SITE.name)}</span><h1>${esc(doc.title)}</h1><p>${esc(doc.lede)}</p></header>
    <div class="wrap"><div class="doc">
      ${legalHtml(doc, (r) => href(r))}
      ${key === 'privacy' ? `<section><h2>Delete what this site saved on your device</h2>
        <p>This removes your lesson progress and your display settings from this browser, and switches the live counter off.</p>
        <p><button type="button" class="btn" id="clear-data">Delete my saved data</button> <span id="clear-done" role="status"></span></p></section>` : ''}
    </div></div>${footer()}</main>`;
  document.getElementById('clear-data')?.addEventListener('click', () => {
    prefs.clearAll();
    syncLive();
    document.getElementById('clear-done').textContent = 'Done. Nothing from this site is stored on this device now.';
  });
}

function notFound(msg = 'That page is not on the map.') {
  setMeta(notFoundMeta());
  app.innerHTML = `<main class="empty wrap view"><h1>Off the map</h1><p>${esc(msg)}</p><p style="margin-top:24px"><a class="btn" href="${href()}">Back to the start</a></p></main>`;
}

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
  const tk = ++navToken;
  navCount++;
  lastKey = location.pathname + location.search;
  const rest = location.pathname.startsWith(BASE) ? location.pathname.slice(BASE.length).replace(/index\.html$/, '') : '';
  const parts = rest.split('/').filter(Boolean);
  const query = new URLSearchParams(location.search);
  const anchor = location.hash.slice(1);
  cleanup?.(); cleanup = null;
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
