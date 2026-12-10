// views/lesson.js — one lesson: the one-screen studio (animation, steps, explanation, inputs), the article and the quiz.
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
    <div class="studio" id="board">
      <div class="st-head">
        <div class="lesson-top">
          <nav class="crumbs" aria-label="Breadcrumb">
            <a href="${href()}">Home</a><span>/</span><a href="${href(routeOf.curriculum())}">${esc(meta.track.no)} ${esc(meta.track.title)}</a><span>/</span><span>${pos + 1} of ${seq.length}</span>
          </nav>
          <div class="badges">${meta.paths.map((pid) => `<a class="badge" href="${href(routeOf.path(pid))}">${esc(PATHS.find((p) => p.id === pid).title)}</a>`).join('')}</div>
        </div>
        <header class="lesson-head"><h1>${esc(lesson.title || meta.title)}</h1><p>${esc(lesson.tagline || meta.blurb)}</p></header>
      </div>
      <aside class="st-steps" aria-label="Lesson steps">
        <div class="st-prog"><span class="eyebrow">Your progress</span><b id="prog-n"></b><div class="prog-bar" aria-hidden="true"><i id="prog-bar"></i></div></div>
        <details class="st-fold" id="steps-fold" open><summary><span class="eyebrow">Steps</span></summary><div class="outline" id="outline"></div></details>
      </aside>
      <section class="stage-card" id="stage-card" aria-label="Animation">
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
        <p class="hint">Press <b>Play</b> to watch, or <b>Next</b> to go one step at a time.${scene.controls.length ? ' Change the inputs beside the picture and the numbers update.' : ''}<span class="swipe-hint"> To read small labels, zoom in with the magnifier and swipe, or turn your phone sideways.</span></p>
      </section>
      <div class="st-side">
        <section class="st-caption" aria-label="Explanation"><div class="caption" id="caption" aria-live="polite"><span class="count" id="count"></span><h2 id="cap-title"></h2><p id="cap-text"></p><button type="button" class="cap-quiz" id="cap-quiz" hidden></button></div>
          <a class="st-read" href="#s-how">Read the full explanation below ${ic('down')}</a></section>
        <details class="st-fold st-ctrl" id="controls" open hidden><summary><span class="eyebrow">Try it: change the inputs</span></summary><div id="ctrl-body"></div></details>
      </div>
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

  // ---- the studio (feature 005): one screen holds the title, steps, picture, explanation and inputs.
  // It fills the window below the top bar; phones and portrait tablets stack it, with steps and inputs folded.
  const board = $('board');
  const fitStudio = () => {
    const top = board.getBoundingClientRect().top + scrollY;
    board.style.setProperty('--studio-top', `${Math.round(top)}px`);
  };
  const phone = matchMedia('(max-width: 699px)');
  const foldForPhone = () => { $('steps-fold').open = !phone.matches; $('controls').open = !phone.matches; };
  fitStudio(); foldForPhone();
  addEventListener('resize', fitStudio);
  phone.addEventListener('change', foldForPhone);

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
      // only when the learner asks ("Open step N in the lesson"): the picture comes back at that step and
      // plays; the round waits in the hidden quiz panel, and the caption offers the way back to it
      watch: (_id, k) => {
        leaveQuiz();
        const sc = $('stage-card'), top = sc.getBoundingClientRect().top;
        if (top < 0 || top > innerHeight * 0.6) sc.scrollIntoView({ behavior: motion.off ? 'auto' : 'smooth', block: 'start' });
        player.pause(); player.seek(Math.max(0, k - 1), { animate: false }).then(() => setTimeout(() => player.seek(k, { animate: true }), motion.off ? 0 : 600));
        sc.classList.remove('replay'); void sc.offsetWidth; sc.classList.add('replay');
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
    const n = total();
    $('prog-n').textContent = `Step ${k + 1} of ${n}`;
    $('prog-bar').style.width = `${Math.round(((k + 1) / n) * 100)}%`;
    scrub.querySelectorAll('button').forEach((b, j) => { b.className = j < k ? 'past' : j === k ? 'now' : ''; });
    outline.querySelectorAll('button').forEach((b, j) => {
      b.classList.toggle('now', j === k);
      if (j === k) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      // keep the current step in view inside the Steps rail (its list scrolls, the page does not)
      const box = $('steps-fold');
      if (j === k && box.scrollHeight > box.clientHeight) { const top = b.offsetTop; if (top < box.scrollTop || top + b.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = top - 60; }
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
    const sc = $('stage-card'), sq = $('stage-quiz');
    // the quiz has a fixed height and scrolls inside, so nothing around it moves between questions
    if (!sc.classList.contains('quizzing')) { sc.classList.add('quizzing'); sq.hidden = false; }
    const n = total();
    $('count').textContent = `Step ${n} of ${n}`;
    $('cap-title').textContent = 'Test your knowledge';
    $('cap-text').textContent = `${quizN} quick questions, in place of the picture. After a wrong answer you can replay the step that explains it, right inside the quiz. Back returns to the animation.`;
    $('cap-quiz').hidden = true;
    markNow(n - 1);
    $('b-prev').disabled = false;
    setNext('off');
    const top = sc.getBoundingClientRect().top;
    if (top < 0 || top > innerHeight * 0.6) sc.scrollIntoView({ behavior: motion.off ? 'auto' : 'smooth', block: 'start' });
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
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input, textarea, select, [role="tablist"], .side, dialog')) return;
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
    removeEventListener('resize', fitStudio); phone.removeEventListener('change', foldForPhone);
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

