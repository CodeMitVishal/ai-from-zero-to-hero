// views/home.js — the home page: hero, showcase, the coverflow of lessons, the paths.
import { PATHS, TRACKS, ALL, byId, pathLessons } from '../curriculum.js';
import { createScene } from '../engine/scene.js';
import { Stage } from '../engine/render.js';
import { Player } from '../engine/player.js';
import { motion } from '../engine/motion.js';
import { SITE } from '../site.js';
import { BUILD } from '../version.js';
import { SHOWCASE, REEL } from '../showcase.js';
import { UPDATES } from '../updates.js';
import { PUBLISHED, PUBLISHED_TRACKS } from '../published.js';
import { LEGAL, legalHtml } from '../legal.js';
import * as prefs from '../prefs.js';
import { loadNews, NEWS_HOSTS } from '../news.js';
import * as quiz from '../quiz.js';
import { homeMeta, curriculumMeta, pathMeta, lessonMeta, notFoundMeta, legalMeta, updatesMeta, newsMeta, reviewMeta, routeOf, roadmapName, FAQ } from '../seo.js';
import { ready, app, menuBtn, esc, NUM, word, Word, lessonModule, BASE, href, ICON, PATH_ICON, ic, store, readyAll, nextUp, lessonHref, chip, trackMap, footer, anyComing, setMeta, fmtDate, notFound, nav, hooks } from '../ui.js';

// ---- home ------------------------------------------------------------------------
export function home() {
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
        <span class="cf-count" id="cf-count" aria-hidden="true">1 / ${reel.length}</span>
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
  nav.cleanup = () => { stopShow(); stopReel(); };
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
    const cc = root.querySelector('#cf-count'); if (cc) cc.textContent = `${cur + 1} / ${items.length}`;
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

