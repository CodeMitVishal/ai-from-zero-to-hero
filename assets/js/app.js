// app.js — router and views. No framework, no build step: plain ES modules.
import { PATHS, TRACKS, ALL, byId, pathLessons } from './curriculum.js';
import READY from './ready.js';
import { createScene } from './engine/scene.js';
import { Stage } from './engine/render.js';
import { Player } from './engine/player.js';
import { startPresence } from './presence.js';
import heroBuild from './hero-scene.js';
import { SITE } from './site.js';
import { homeMeta, curriculumMeta, pathMeta, lessonMeta, notFoundMeta, routeOf, roadmapName, FAQ } from './seo.js';

const ready = new Set(READY);
const app = document.getElementById('app');
const menuBtn = document.getElementById('menu');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// The site may live under a sub-path (a GitHub Pages project site), so every link is built from BASE.
const BASE = new URL('../../', import.meta.url).pathname;
const href = (route = '', query = '') => `${BASE}${route}${query}`;
// The static shell's links are relative to whichever page was loaded first. Pin them to BASE
// so they still point at the right place after in-app navigation changes the URL.
document.querySelector('.brand').href = href();
document.querySelector('.nav a[data-nav="path"]').href = `${href()}#paths`;
document.querySelector('.nav a[data-nav="curriculum"]').href = href('curriculum/');

const ICON = {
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

// ---- theme ---------------------------------------------------------------------
const themeBtn = document.getElementById('theme');
function setTheme(t, save) {
  document.documentElement.dataset.theme = t;
  themeBtn.innerHTML = ic(t === 'dark' ? 'sun' : 'moon');
  themeBtn.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  if (save) try { localStorage.setItem('azh:theme', t); } catch { /* private mode */ }
}
setTheme(document.documentElement.dataset.theme || 'light');
themeBtn.addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark', true));

// ---- live counter ----------------------------------------------------------------
const liveEl = document.getElementById('live');
startPresence(({ state, count }) => {
  liveEl.dataset.state = state;
  liveEl.querySelector('b').textContent = state === 'on' ? count.toLocaleString('en') : '–';
  liveEl.querySelector('span').textContent = state === 'on' ? 'online now' : state === 'off' ? 'live count offline' : 'connecting';
  const tip = state === 'on'
    ? `${count} open ${count === 1 ? 'tab' : 'tabs'} on this site right now, including yours. Counted through a public MQTT relay; only a random tab id is sent. No cookies.`
    : 'The live counter could not reach its relay.';
  liveEl.title = tip;
  liveEl.setAttribute('aria-label', state === 'on' ? `${count} online now` : 'Live count unavailable');
});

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
  <footer class="${cls}">
    <span>${SITE.name} · free and open source · every animation is plain SVG you can read.</span>
    <span>${SITE.support ? `<a href="${SITE.support}" target="_blank" rel="noopener">Buy me a coffee</a> · ` : ''}<a href="${SITE.repo}" rel="noopener">Source on GitHub</a></span>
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
  app.innerHTML = `
  <main class="view">
    <section class="hero wrap">
      <div>
        <span class="eyebrow">Learn AI from scratch, for free</span>
        <h1 style="margin-top:18px">Every AI concept,<br><em>animated.</em></h1>
        <p class="lede">Learn AI visually, from a dot product to a deployed agent. Each lesson plays the mechanism step by step, explains the technology underneath, then names the tools that implement it and where it sits in the pipeline.</p>
        <div class="cta">
          ${first ? `<a class="btn primary" href="${lessonHref(first.id)}">${started ? 'Continue' : 'Start with lesson one'} ${ic('arrow')}</a>` : ''}
          <a class="btn" href="#paths">Choose a path</a>
        </div>
        <p class="scope">${ALL.length} concepts · ${TRACKS.length} tracks · ${PATHS.length} career paths · free, no sign-up</p>
      </div>
      <div class="showcase" aria-hidden="true">
        <div class="well"><svg id="hero-stage"></svg></div>
        <div class="cap"><b id="hero-title"></b><span id="hero-cap"></span></div>
      </div>
    </section>

    <section class="section wrap" id="paths">
      <div class="section-head">
        <div><span class="eyebrow">Four ways through</span><h2>Pick the job you are aiming at.</h2></div>
        <p>The lessons are shared; a path is the order and the subset that role needs. Progress is saved in your browser.</p>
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
        <li><span class="n">01</span><h4>Watch it run</h4><p>A step-by-step animation with real numbers. Pause, scrub, slow it down, or drag a slider and watch the result change.</p></li>
        <li><span class="n">02</span><h4>Under the hood</h4><p>The underlying technology in plain language: the algorithm, the maths, and why it was designed that way.</p></li>
        <li><span class="n">03</span><h4>The tools</h4><p>Which libraries and services implement it, and what each one is actually doing for you.</p></li>
        <li><span class="n">04</span><h4>The pipeline</h4><p>Where the concept sits end to end, so every piece connects to the system it belongs to.</p></li>
      </ol>
    </section>

    <section class="section wrap" id="map">
      <div class="section-head">
        <div><span class="eyebrow">The whole map</span><h2>Eight tracks, in order.</h2></div>
        <p>Start anywhere; each track builds on the ones before it.${anyComing() ? ' Dashed lessons are still in production.' : ''}</p>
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

  // looping showcase
  const stage = new Stage(document.getElementById('hero-stage'));
  const scene = createScene(heroBuild);
  stage.setScene(scene);
  const tEl = document.getElementById('hero-title'), cEl = document.getElementById('hero-cap');
  let timer = 0;
  const player = new Player(stage, {
    onStep: (i) => { tEl.textContent = scene.steps[i].title; cEl.textContent = scene.steps[i].caption; },
    onEnd: () => { timer = setTimeout(() => { player.seek(0); player.play(); }, 2600); },
  });
  let io = null;
  if (reducedMotion) player.seek(scene.steps.length - 1, { animate: false }); // no autoplay: show the finished picture
  else {
    player.seek(0).then(() => player.play());
    io = new IntersectionObserver(([e]) => (e.isIntersecting ? player.play() : player.pause()));
    io.observe(stage.svg);
  }
  cleanup = () => { clearTimeout(timer); io?.disconnect(); player.destroy(); stage.destroy(); };
}

// ---- curriculum ------------------------------------------------------------------
function curriculum() {
  setMeta(curriculumMeta(), routeOf.curriculum());
  app.innerHTML = `<main class="view">
    <header class="page-head wrap"><span class="eyebrow">The whole map</span><h1>AI &amp; machine learning curriculum</h1>
    <p>${ALL.length} concepts across ${TRACKS.length} tracks. Each one is a single animated lesson; tracks build on the ones before them.</p></header>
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
      <span class="eyebrow">Career path · learn in this order</span><h1>${esc(roadmapName(id))}</h1><p>${esc(p.long)}</p>
      <div class="cta">
        ${up ? `<a class="btn primary" href="${lessonHref(up.id)}?path=${id}">${nDone ? 'Continue' : 'Start here'}: ${esc(up.title)} ${ic('arrow')}</a>` : ''}
        <span>${seq.length} lessons · ${nDone} done</span>
      </div>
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
  const tabs = [
    ['hood', 'Under the hood'], ['tools', 'Tools that do this'],
    ...(lesson.pitfalls?.length ? [['pitfalls', 'Pitfalls']] : []),
    ...(lesson.takeaways?.length ? [['takeaways', 'Takeaways']] : []),
    ['sources', 'Sources'],
  ];

  app.innerHTML = `
  <div class="scrim" id="scrim"></div>
  <aside class="side" id="side" aria-label="Lesson list">
    <div class="side-links"><a href="${href()}">Home</a><a href="${href()}#paths">Paths</a><a href="${href(routeOf.curriculum())}">Curriculum</a></div>
    <h4 class="eyebrow">${pathId ? esc(PATHS.find((p) => p.id === pathId).title) + ' path' : 'All lessons'}</h4>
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

    <div class="bench">
      <section class="stage-card" id="stage-card" aria-label="Animation">
        <div class="well"><svg id="stage" role="img" aria-label="${esc(meta.title)} animation"></svg></div>
        <div class="caption" id="caption" aria-live="polite"><span class="count" id="count"></span><h3 id="cap-title"></h3><p id="cap-text"></p></div>
        <div class="dock">
          <button class="pbtn" id="b-restart" title="Restart (R)" aria-label="Restart">${ic('restart')}</button>
          <button class="pbtn" id="b-prev" title="Previous step (←)" aria-label="Previous step">${ic('prev')}</button>
          <button class="pbtn play" id="b-play" title="Play / pause (Space)" aria-label="Play">${ic('play')}</button>
          <button class="pbtn" id="b-next" title="Next step (→)" aria-label="Next step">${ic('next')}</button>
          <div class="scrub" id="scrub" role="group" aria-label="Steps"></div>
          <button class="speed" id="b-speed" title="Playback speed" aria-label="Playback speed">1×</button>
          <button class="pbtn" id="b-full" title="Fullscreen (F)" aria-label="Fullscreen">${ic('expand')}</button>
        </div>
      </section>

      <div class="rail">
        <section class="panel" id="controls" hidden><h4 class="eyebrow">Try it: change the inputs</h4><div id="ctrl-body"></div></section>
        <section class="panel"><h4 class="eyebrow">Steps</h4><div class="outline" id="outline"></div></section>
      </div>
    </div>

    ${pl.stages.length ? `<section class="pipe" aria-label="Pipeline">
      <h4 class="eyebrow">Where this sits in the pipeline</h4>
      <div class="pipe-row">${pl.stages.map((s, i) => `${i ? ic('next') : ''}<span class="${i === pl.active ? 'on' : ''}">${esc(s)}</span>`).join('')}</div>
      ${pl.note ? `<p>${esc(pl.note)}</p>` : ''}
    </section>` : ''}

    <section class="tabs">
      <div class="tablist" role="tablist" aria-label="About this concept">${tabs.map(([k, t], i) => `<button role="tab" id="tab-${k}" data-tab="${k}" aria-controls="tabpanel" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${t}</button>`).join('')}</div>
      <div class="tabpanel" id="tabpanel" role="tabpanel" tabindex="0" aria-labelledby="tab-hood"></div>
    </section>

    ${SITE.support ? `<aside class="support">
      <div><b>Did this lesson help?</b><span>The course is free, with no ads and no sign-up. If it saved you time, you can buy me a coffee.</span></div>
      <a class="btn coffee" href="${SITE.support}" target="_blank" rel="noopener">${ic('coffee')} Buy me a coffee</a>
    </aside>` : ''}

    <nav class="pager" aria-label="Lesson navigation">
      ${prev ? `<a href="${lessonHref(prev.id)}${q}"><span>Previous</span><b>${esc(prev.title)}</b></a>` : '<span></span>'}
      ${next ? `<a class="next" href="${lessonHref(next.id)}${q}"><span>Next</span><b>${esc(next.title)}</b></a>` : '<span></span>'}
    </nav>
    ${footer('footer')}
  </main>`;

  const $ = (x) => document.getElementById(x);

  // ---- tabs
  const panel = $('tabpanel');
  const para = (p) => (Array.isArray(p) ? p : [p]).map((x) => `<p>${esc(x)}</p>`).join('');
  const renderTab = (k) => {
    panel.setAttribute('aria-labelledby', `tab-${k}`);
    if (k === 'hood') panel.innerHTML = `<div class="prose">${(lesson.mechanism || []).map((m) => `<article><h3>${esc(m.h)}</h3>${para(m.p)}${m.formula ? `<div class="formula">${esc(m.formula)}</div>` : ''}</article>`).join('')}</div>`;
    if (k === 'tools') panel.innerHTML = `${lesson.toolsNote ? `<p class="tools-note">${esc(lesson.toolsNote)}</p>` : ''}<div class="tools">${(lesson.tools || []).map((t) => `<article class="tool"><header><h3>${esc(t.name)}</h3><span>${esc(t.kind || '')}</span></header><p>${esc(t.note)}</p></article>`).join('')}</div>`;
    if (k === 'pitfalls') panel.innerHTML = `<ol class="list warn">${lesson.pitfalls.map((t) => `<li><span aria-hidden="true">!</span><div>${esc(t)}</div></li>`).join('')}</ol>`;
    if (k === 'takeaways') panel.innerHTML = `<ol class="list">${lesson.takeaways.map((t, i) => `<li><span>${i + 1}</span><div>${esc(t)}</div></li>`).join('')}</ol>`;
    if (k === 'sources') panel.innerHTML = `<ol class="list sources">${(lesson.sources || []).map((s, i) => `<li><span>${i + 1}</span><div><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a><small>${esc(s.url)}</small></div></li>`).join('')}</ol>`;
  };
  const tabBtns = [...document.querySelectorAll('.tablist button')];
  const selectTab = (b, focus) => {
    tabBtns.forEach((x) => { x.setAttribute('aria-selected', x === b); x.tabIndex = x === b ? 0 : -1; });
    renderTab(b.dataset.tab);
    if (focus) b.focus();
  };
  tabBtns.forEach((b, i) => {
    b.addEventListener('click', () => selectTab(b));
    b.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); e.stopPropagation(); selectTab(tabBtns[(i + d + tabBtns.length) % tabBtns.length], true); }
    });
  });
  renderTab('hood');

  // ---- drawer
  const side = $('side'), scrim = $('scrim');
  const setDrawer = (open) => {
    side.classList.toggle('open', open); scrim.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', open);
    if (open) side.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'center' });
  };
  const onMenu = () => setDrawer(!side.classList.contains('open'));
  menuBtn.addEventListener('click', onMenu);
  scrim.addEventListener('click', () => setDrawer(false));
  side.querySelectorAll('.side-track > button').forEach((b) => b.addEventListener('click', () => {
    const open = b.parentElement.classList.toggle('open');
    b.setAttribute('aria-expanded', open);
  }));

  // ---- stage + player
  const stage = new Stage($('stage'));
  stage.setScene(scene);
  const cap = $('caption'), scrub = $('scrub'), outline = $('outline');
  let dwellAnim = null;

  const buildNav = () => {
    scrub.innerHTML = scene.steps.map((s, i) => `<button type="button" title="${i + 1}. ${esc(s.title)}" aria-label="Step ${i + 1}: ${esc(s.title)}" data-i="${i}"><i></i></button>`).join('');
    outline.innerHTML = scene.steps.map((s, i) => `<button type="button" data-i="${i}"><span>${String(i + 1).padStart(2, '0')}</span>${esc(s.title)}</button>`).join('');
  };
  const showStep = (i, swap = true) => {
    const s = scene.steps[i];
    $('count').textContent = `${i + 1} / ${scene.steps.length}`;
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
    onState: (playing) => { $('b-play').innerHTML = ic(playing ? 'pause' : 'play'); $('b-play').setAttribute('aria-label', playing ? 'Pause' : 'Play'); },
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
  const speeds = [1, 1.5, 2, 0.5];
  $('b-speed').addEventListener('click', (e) => { const s = speeds[(speeds.indexOf(player.speed) + 1) % speeds.length]; player.setSpeed(s); e.currentTarget.textContent = `${s}×`; });
  const card = $('stage-card');
  const canFull = !!(document.fullscreenEnabled && card.requestFullscreen);
  if (!canFull) $('b-full').hidden = true;
  const full = () => { if (!canFull) return; if (document.fullscreenElement) document.exitFullscreen(); else card.requestFullscreen(); };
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

function notFound(msg = 'That page is not on the map.') {
  setMeta(notFoundMeta());
  app.innerHTML = `<main class="empty wrap view"><h1>Off the map</h1><p>${esc(msg)}</p><p style="margin-top:24px"><a class="btn" href="${href()}">Back to the start</a></p></main>`;
}

// ---- router ------------------------------------------------------------------------
// Real URLs (learn/<id>/, path/<id>/, curriculum/) so every page can be indexed and shared.
// Each one also exists as a static, pre-rendered HTML file (tools/build-pages.mjs); the app
// takes over on load and handles later navigation with the History API.
const scrollToId = (id) => document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
let lastKey = null;

function route() {
  // Links from before the site had real URLs looked like #/learn/<id>.
  if (location.hash.startsWith('#/')) {
    const [p, qs = ''] = location.hash.slice(2).split('?');
    const clean = p.split('/').filter(Boolean).join('/');
    history.replaceState(null, '', href(clean ? `${clean}/` : '', qs ? `?${qs}` : ''));
  }
  const tk = ++navToken;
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
  else notFound();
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
    else window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    return;
  }
  route();
});
addEventListener('popstate', () => {
  if (location.pathname + location.search === lastKey && !location.hash.startsWith('#/')) { if (location.hash) scrollToId(location.hash.slice(1)); return; }
  route();
});
route();
