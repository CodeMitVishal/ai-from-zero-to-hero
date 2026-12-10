// views/lesson.js — one lesson: the animation, its controls, the text, layout editing and the quiz.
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

// ---- lesson ------------------------------------------------------------------------
export async function lessonView(id, query, tk) {
  const meta = byId(id);
  if (!meta || !ready.has(id)) return notFound();
  setMeta(lessonMeta(meta), routeOf.learn(id));
  let lesson;
  try { lesson = await lessonModule(id); }
  catch (err) { console.error(err); if (tk === nav.token) notFound('This lesson failed to load.'); return; }
  if (tk !== nav.token) return; // the user navigated away while the module was loading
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
      <div class="layout-actions" id="layout-actions" hidden><span>Drag a block by its title bar, resize it from its blue corner, or use its arrows. Saved in this browser only.</span><button type="button" class="text-btn" id="layout-reset">Reset layout</button><button type="button" class="btn sm primary" id="layout-done">Save layout</button></div></div>
    <div class="bench board" id="board">
      <section class="stage-card blk" id="stage-card" data-blk="picture" aria-label="Animation">
        <div class="well"><svg id="stage" role="img" aria-label="Animated diagram explaining ${esc((lesson.title || meta.title).toLowerCase())}, step by step. The current step is described in the caption below."></svg></div>
        <div class="stage-quiz" id="stage-quiz" role="region" aria-label="Quiz" hidden><div class="qz" id="qz"><button type="button" class="btn primary" id="qz-start">Start the quiz</button><span class="qz-best" id="qz-best"></span></div></div>
        <div class="dock">
          <button class="pbtn" id="b-restart" title="Restart (R)" aria-label="Restart">${ic('restart')}</button>
          <button class="pbtn wide" id="b-prev" title="Previous step (←)" aria-label="Back">${ic('prev')}<span>Back</span></button>
          <button class="pbtn play wide" id="b-play" title="Play / pause (Space)" aria-label="Play">${ic('play')}<span>Play</span></button>
          <button class="pbtn wide" id="b-next" title="Next step (→)" aria-label="Next">${ic('next')}<span>Next</span></button>
          <div class="scrub" id="scrub" role="group" aria-label="Steps"></div>
          <button class="speed" id="b-speed" title="Playback speed" aria-label="Playback speed">1×</button>
          <button class="pbtn zoom-btn" id="b-zoom" title="Zoom the picture" aria-label="Zoom in on the picture" aria-pressed="false">${ic('zoom')}</button>
          <button class="pbtn" id="b-full" title="Fullscreen (F)" aria-label="Fullscreen">${ic('expand')}</button>
        </div>
        <p class="hint">Press <b>Play</b> to watch, or <b>Next</b> to go one step at a time.${scene.controls.length ? ' Change the inputs next to or below the picture and the numbers update.' : ''}<span class="swipe-hint"> To read small labels, zoom in with the magnifier and swipe, or turn your phone sideways.</span></p>
      </section>
      <section class="blk blk-caption" data-blk="caption" aria-label="Explanation"><div class="caption" id="caption" aria-live="polite"><span class="count" id="count"></span><h2 id="cap-title"></h2><p id="cap-text"></p><button type="button" class="cap-quiz" id="cap-quiz" hidden></button></div></section>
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
        <p class="lead">The quiz is the last step of the lesson above: a few quick questions in place of the picture. Answering from memory is what makes it stick: you see at once whether you were right and why, missed questions come back at the end, and every question returns for a short review over the next days.</p>
        <button type="button" class="btn primary" id="qz-go">${ic('arrow')}<span>Take the quiz</span></button></section>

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
  hooks.focusHeading?.();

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
    if (!qs.length) { sec.remove(); $('stage-quiz')?.remove(); document.querySelector('.toc a[href="#s-quiz"]')?.remove(); return; }
    quizN = qs.length; buildNav(); showStep(player.index, false);
    $('qz-go').addEventListener('click', goQuiz);
    const stars = quiz.load().stars[id] || 0;
    $('qz-best').textContent = stars ? `Your best: ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}` : `${qs.length} questions · about 2 minutes`;
    $('qz-start').addEventListener('click', () => quiz.playRound($('qz'), qs.map((q) => ({ lessonId: id, q })), {
      lessonId: id, reviewHref: href(routeOf.review()),
      // pictures use the default inputs, which the questions are written against
      picture: (svg, _id, k) => quizPicture(svg, createScene(lesson.build, {}), k),
      stepTitle: (_id, k) => scene.steps[k]?.title,
      // wrong answer: the picture comes back at that step and plays, so the idea is seen again;
      // the round waits in the hidden quiz panel, and the caption offers the way back to it
      watch: (_id, k) => {
        leaveQuiz();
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
  let quizN = 0; // questions in this lesson's quiz, once loaded; 0 = no quiz
  let inQuiz = false; // the learner is on the last step: the quiz
  /** Steps in the lesson, counting the quiz as the final one. */
  const total = () => scene.steps.length + (quizN ? 1 : 0);
  const quizLabel = () => `Test your knowledge: ${quizN} questions`;
  const markNow = (k) => {
    scrub.querySelectorAll('button').forEach((b, j) => { b.className = j < k ? 'past' : j === k ? 'now' : ''; });
    outline.querySelectorAll('button').forEach((b, j) => {
      b.classList.toggle('now', j === k);
      if (j === k) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      if (j === k) { const top = b.offsetTop - outline.offsetTop; if (top < outline.scrollTop || top + b.offsetHeight > outline.scrollTop + outline.clientHeight) outline.scrollTop = top - 40; }
    });
  };
  const setNext = (mode) => { // 'next' | 'quiz' | 'off'
    const nb = $('b-next');
    nb.disabled = mode === 'off';
    nb.classList.toggle('to-quiz', mode === 'quiz');
    nb.innerHTML = `${ic('next')}<span>${mode === 'quiz' ? 'Quiz' : 'Next'}</span>`;
    nb.setAttribute('aria-label', mode === 'quiz' ? 'Next: test your knowledge' : 'Next');
    nb.title = mode === 'quiz' ? 'Test your knowledge (→)' : 'Next step (→)';
  };
  /** A round is under way (a question is on screen, not the result). */
  const midRound = () => !!$('qz-q');
  /** The picture comes back in place of the quiz. A round in progress stays where it was. */
  const leaveQuiz = () => {
    const sc = $('stage-card'); if (!sc.classList.contains('quizzing')) return;
    sc.classList.remove('quizzing'); $('stage-quiz').hidden = true;
  };
  /** The final step: the quiz takes the picture's place in the same card, so the lesson stays in one spot. */
  const goQuiz = () => {
    player.pause();
    if (!quizN || !$('stage-quiz')) return;
    inQuiz = true;
    const sc = $('stage-card'), well = sc.querySelector('.well'), sq = $('stage-quiz');
    if (!sc.classList.contains('quizzing')) {
      sq.style.minHeight = `${well.offsetHeight}px`; // the card keeps its size, so the buttons below stay put
      sc.classList.add('quizzing'); sq.hidden = false;
    }
    const n = total();
    $('count').textContent = `Step ${n} of ${n}`;
    $('cap-title').textContent = 'Test your knowledge';
    $('cap-text').textContent = `${quizN} quick questions, in place of the picture. Questions about the picture replay the step they ask about, and a wrong answer shows which step to watch again. Back returns to the animation.`;
    $('cap-quiz').hidden = true;
    markNow(n - 1);
    $('b-prev').disabled = false;
    setNext('off');
    const top = sc.getBoundingClientRect().top;
    if (top < 0 || top > innerHeight * 0.5) sc.scrollIntoView({ behavior: motion.off ? 'auto' : 'smooth', block: 'start' });
    if ($('qz-start')) $('qz-start').click(); else ($('qz-q') || $('qz-again'))?.focus({ preventScroll: true });
  };
  let dwellAnim = null;

  const buildNav = () => {
    const n = scene.steps.length;
    scrub.innerHTML = scene.steps.map((s, i) => `<button type="button" tabindex="-1" title="${i + 1}. ${esc(s.title)}" aria-label="Step ${i + 1}: ${esc(s.title)}" data-i="${i}"><i></i></button>`).join('')
      + (quizN ? `<button type="button" tabindex="-1" class="scrub-quiz" title="${n + 1}. ${quizLabel()}" aria-label="Step ${n + 1}: ${quizLabel()}" data-quiz><i></i></button>` : '');
    outline.innerHTML = scene.steps.map((s, i) => `<button type="button" data-i="${i}"><span>${String(i + 1).padStart(2, '0')}</span>${esc(s.title)}</button>`).join('')
      + (quizN ? `<button type="button" class="quiz-step" data-quiz><span>${String(n + 1).padStart(2, '0')}</span>★ ${quizLabel()}</button>` : '');
  };
  const showStep = (i, swap = true) => {
    inQuiz = false; leaveQuiz();
    const s = scene.steps[i];
    $('count').textContent = `Step ${i + 1} of ${total()}`;
    $('cap-title').textContent = s.title;
    $('cap-text').textContent = s.caption;
    if (swap) { cap.classList.remove('swap'); void cap.offsetWidth; cap.classList.add('swap'); }
    markNow(i);
    $('b-prev').disabled = i === 0;
    const last = i === scene.steps.length - 1, toQuiz = last && quizN > 0;
    setNext(toQuiz ? 'quiz' : last ? 'off' : 'next');
    const cq = $('cap-quiz');
    const resume = quizN > 0 && midRound(); // came here from "Watch step N again"
    cq.hidden = !toQuiz && !resume;
    if (resume) cq.innerHTML = `Back to your quiz, where you left off ${ic('arrow')}`;
    else if (toQuiz) cq.innerHTML = `Next, step ${total()}: test your knowledge with ${quizN} quick questions ${ic('arrow')}`;
    if (last) store.mark(id);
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
  const atEnd = () => quizN > 0 && player.index === scene.steps.length - 1;
  $('b-next').addEventListener('click', () => (atEnd() ? goQuiz() : player.next()));
  $('cap-quiz').addEventListener('click', goQuiz);
  const backFromQuiz = () => { leaveQuiz(); player.seek(scene.steps.length - 1); showStep(scene.steps.length - 1, false); };
  $('b-prev').addEventListener('click', () => (inQuiz ? backFromQuiz() : player.prev()));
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
  // phones: the whole picture fits the screen; zoom makes it wider than the screen so labels can be read by swiping
  $('b-zoom').addEventListener('click', (e) => {
    const on = $('stage-card').classList.toggle('zoomed');
    const b = e.currentTarget;
    b.setAttribute('aria-pressed', on); b.innerHTML = ic(on ? 'unzoom' : 'zoom');
    b.setAttribute('aria-label', on ? 'Fit the picture to the screen' : 'Zoom in on the picture');
  });
  outline.addEventListener('click', (e) => { if (e.target.closest('[data-quiz]')) goQuiz(); });
  const jump = (e) => { const b = e.target.closest('button[data-i]'); if (b) { player.pause(); player.seek(+b.dataset.i); b.blur(); } };
  scrub.addEventListener('click', (e) => { if (e.target.closest('[data-quiz]')) goQuiz(); });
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
    if (e.key === ' ') { if (inQuiz || e.target.closest('button, a')) return; e.preventDefault(); player.toggle(); }
    else if (e.key === 'ArrowRight') (atEnd() ? goQuiz() : player.next());
    else if (e.key === 'ArrowLeft') (inQuiz ? backFromQuiz() : player.prev());
    else if (e.key === 'r' || e.key === 'R') player.restart();
    else if (e.key === 'f' || e.key === 'F') full();
  };
  document.addEventListener('keydown', onKey);
  nav.cleanup = () => {
    document.removeEventListener('keydown', onKey);
    menuBtn.removeEventListener('click', onMenu);
    menuBtn.setAttribute('aria-expanded', 'false');
    dwellAnim?.cancel(); player.destroy(); stage.destroy();
  };
}

/** Plays one step of a lesson animation in a quiz card: from the step before into this one, repeating. */
export function quizPicture(svg, sc, k) {
  const stage = new Stage(svg);
  stage.setScene(sc);
  const play = () => { stage.goto(Math.max(0, k - 1), { animate: false }); stage.goto(k, { animate: !motion.off }); };
  play();
  const t = motion.off ? 0 : setInterval(play, 4200);
  return () => { clearInterval(t); stage.destroy(); };
}

