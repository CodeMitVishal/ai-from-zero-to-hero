// views/pages.js — the smaller pages: curriculum, a path, AI news, quiz review, what's new, privacy, terms.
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
import { quizPicture } from './lesson.js';

// ---- curriculum ------------------------------------------------------------------
export function curriculum() {
  setMeta(curriculumMeta(), routeOf.curriculum());
  app.innerHTML = `<main class="view">
    <header class="page-head wrap"><span class="eyebrow">The whole map</span><h1>AI &amp; machine learning curriculum</h1>
    <p>${PUBLISHED.length} concepts across ${PUBLISHED_TRACKS.length} tracks. Each one is a single animated lesson; tracks build on the ones before them.${anyComing() ? ' Dashed lessons are still being written.' : ''}</p></header>
    <div class="wrap">${trackMap()}</div>${footer()}</main>`;
}

// ---- path --------------------------------------------------------------------------
export function pathView(id) {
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

// ---- updates (changelog) ------------------------------------------------------------
// ---- AI news (loaded by the visitor's browser, only after they agree) -------------------
export function newsView() {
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

// ---- quiz review: questions due today from every lesson, mixed (feature 004) ---------------
export async function reviewView() {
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
    // opens in a new tab, so the review round is not lost
    watch: (lid, k) => { window.open(`${lessonHref(lid)}?step=${k + 1}`, '_blank', 'noopener'); },
  });
}

export function updatesView() {
  setMeta(updatesMeta(), routeOf.updates());
  app.innerHTML = `<main class="view">
    <header class="page-head wrap"><span class="eyebrow">${esc(SITE.name)}</span><h1>What's new</h1>
      <p>New lessons, paths and improvements, newest first. The course is updated regularly; follow along with the <a href="${href('feed.xml')}">RSS feed</a> or by watching the <a href="${SITE.repo}" target="_blank" rel="noopener noreferrer">project on GitHub</a>.</p></header>
    <div class="wrap"><div class="doc updates">
      ${UPDATES.map((u, i) => `<section id="u-${u.date}-${UPDATES.length - i}"><p class="u-date"><time datetime="${u.date}">${fmtDate(u.date)}</time></p><h2>${esc(u.title)}</h2><ul>${u.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>`).join('')}
    </div></div>${footer()}</main>`;
}

// ---- privacy notice / terms ----------------------------------------------------------
export function legalView(key) {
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
    hooks.syncLive?.();
    document.getElementById('clear-done').textContent = 'Done. Nothing from this site is stored on this device now.';
  });
}

