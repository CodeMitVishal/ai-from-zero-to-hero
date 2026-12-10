// quiz.js — the lesson quiz as a small game, and spaced review (feature 004).
// Questions live in quizzes/<lesson-id>.js. Progress is stored only in this browser: localStorage "azh:quiz".
// Why it works: retrieval practice + immediate explanatory feedback + spaced review (see specs/features/004).
import { motion } from './engine/motion.js';

const KEY = 'azh:quiz';
const BOXES = [1, 3, 7, 16, 35]; // days until the next review, by Leitner box
const DAY = 864e5;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (n) => today(new Date(Date.now() + n * DAY));
const hash = (s) => { let h = 5381; for (const c of s) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0; return h.toString(36); };
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

// ---- storage
export const load = () => { try { return { xp: 0, cards: {}, stars: {}, streak: { last: '', days: 0 }, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { xp: 0, cards: {}, stars: {}, streak: { last: '', days: 0 } }; } };
const save = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode */ } };
export const cardKey = (lessonId, q) => `${lessonId}#${hash(q.q)}`;

/** Questions of one lesson, or [] when it has none yet. */
export async function loadQuiz(id) {
  try { return (await import(new URL(`../../quizzes/${id}.js`, import.meta.url).href)).default || []; } catch { return []; }
}

/** Cards due today or earlier, oldest first: [{ lessonId, key }]. */
export function due(s = load()) {
  const t = today();
  return Object.entries(s.cards).filter(([, c]) => c.due <= t).sort((a, b) => (a[1].due < b[1].due ? -1 : 1)).map(([key]) => ({ key, lessonId: key.split('#')[0] }));
}
export const nextDue = (s = load()) => Object.values(s.cards).map((c) => c.due).sort()[0] || '';

function schedule(s, key, rightFirstTime) {
  const c = s.cards[key] || { box: 0 };
  c.box = rightFirstTime ? Math.min(BOXES.length - 1, s.cards[key] ? c.box + 1 : 1) : 0; // new and right: 3 days
  c.due = addDays(BOXES[c.box]);
  s.cards[key] = c;
}
function touchStreak(s) {
  const t = today();
  if (s.streak.last === t) return;
  s.streak.days = s.streak.last === addDays(-1) ? s.streak.days + 1 : 1;
  s.streak.last = t;
}

// ---- the round player
/**
 * Plays a round in `root`. items: [{ lessonId, q, lessonTitle? }].
 * opts: { lessonId (for stars), onDone(result), reviewHref,
 *         picture(svg, lessonId, stepIndex) -> cleanup   plays a step of the lesson's animation inside the card,
 *         watch(lessonId, stepIndex)                     "Open step N in the lesson" after a wrong answer (only on click;
 *                                                        "Replay step N" plays the step inside the quiz first),
 *         stepTitle(lessonId, stepIndex) -> string }
 */
export function playRound(root, items, opts = {}) {
  let queue = shuffle(items).map((it) => ({ ...it, first: true }));
  const total = queue.length, results = new Map();
  let i = 0, combo = 0, gained = 0, answered = false, retry = false, stopPic = null, stopReplay = null;
  const clearPic = () => {
    try { stopPic?.(); } catch { /* ignore */ } stopPic = null;
    try { stopReplay?.(); } catch { /* ignore */ } stopReplay = null;
  };
  // the quiz scrolls inside its own box (the lesson's picture area), never the page
  const box = () => root.parentElement;
  const toTop = () => { const b = box(); if (b && b.scrollHeight > b.clientHeight) b.scrollTop = 0; };
  const toEnd = () => { const b = box(); if (b && b.scrollHeight > b.clientHeight) b.scrollTo({ top: b.scrollHeight, behavior: motion.off ? 'auto' : 'smooth' }); };
  const st = load();

  const head = () => `<div class="qz-head">
      <div class="qz-dots" aria-hidden="true">${items.map((_, k) => `<i class="${k < results.size ? ([...results.values()][k] ? 'ok' : 'no') : k === results.size && !retry ? 'now' : ''}"></i>`).join('')}</div>
      <span class="qz-count">${retry ? 'Second chance' : `Question ${Math.min(results.size + 1, total)} of ${total}`}</span>
      <span class="qz-xp" title="Points">${gained} pts</span>${combo >= 2 ? `<span class="qz-combo">${combo} in a row</span>` : ''}</div>`;

  const ask = () => {
    answered = false;
    clearPic();
    const it = queue[i], q = it.q;
    const opts2 = q.num !== undefined ? null : typeof q.a === 'boolean' ? ['True', 'False'] : shuffle([q.a, ...q.wrong]);
    root.innerHTML = `${head()}
      <div class="qz-card" ${it.lessonTitle ? `data-from="${esc(it.lessonTitle)}"` : ''}>
        ${it.lessonTitle ? `<p class="qz-from">${esc(it.lessonTitle)}</p>` : ''}
        ${q.show && opts.picture ? `<div class="qz-pic"><svg role="img" aria-label="Step ${q.show} of the lesson animation"></svg><span class="qz-pic-tag">Step ${q.show}</span></div>` : ''}
        <h3 class="qz-q" id="qz-q" tabindex="-1">${esc(q.q)}</h3>
        ${opts2 ? `<div class="qz-opts" role="group" aria-labelledby="qz-q">${opts2.map((o, k) => `<button type="button" class="qz-opt" data-v="${esc(String(o))}"><kbd>${k + 1}</kbd><span>${esc(String(o))}</span></button>`).join('')}</div>`
          : `<form class="qz-num"><label><span class="sr">Your answer</span><input type="text" inputmode="decimal" autocomplete="off" required placeholder="Type a number">${q.unit ? `<span>${esc(q.unit)}</span>` : ''}</label><button class="btn primary" type="submit">Check</button></form>`}
        <div class="qz-fb" aria-live="polite"></div>
      </div>`;
    toTop();
    root.querySelector('#qz-q').focus({ preventScroll: true });
    const svg = root.querySelector('.qz-pic svg');
    if (svg) Promise.resolve(opts.picture(svg, it.lessonId, q.show - 1)).then((stop) => { if (svg.isConnected) stopPic = stop; else stop?.(); }).catch(() => root.querySelector('.qz-pic')?.remove());
    root.querySelectorAll('.qz-opt').forEach((b) => b.addEventListener('click', () => judge(b.dataset.v, b)));
    root.querySelector('.qz-num')?.addEventListener('submit', (e) => { e.preventDefault(); judge(e.target.querySelector('input').value); });
  };

  const judge = (v, btn) => {
    if (answered) return;
    answered = true;
    const it = queue[i], q = it.q;
    let ok, shown;
    if (q.num !== undefined) { const t = String(v).trim().replace(/[\s%$€£]/g, '');
      // "50,257" is thousands, "2,96" is a decimal comma
      const x = parseFloat(/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t) ? t.replace(/,/g, '') : t.replace(',', '.')); ok = Number.isFinite(x) && Math.abs(x - q.num) <= (q.tol ?? 0); shown = `${q.num}${q.unit ? ' ' + q.unit : ''}`; }
    else if (typeof q.a === 'boolean') { ok = (v === 'True') === q.a; shown = q.a ? 'True' : 'False'; }
    else { ok = v === q.a; shown = q.a; }
    root.querySelectorAll('.qz-opt').forEach((b) => { b.disabled = true; if (b.dataset.v === shown) b.classList.add('right'); });
    if (btn && !ok) btn.classList.add('wrong');
    root.querySelector('.qz-num input')?.setAttribute('disabled', '');
    if (it.first) {
      results.set(cardKey(it.lessonId, q), ok);
      schedule(st, cardKey(it.lessonId, q), ok);
      if (ok) { combo++; gained += 10 + Math.min(combo - 1, 2) * 5; } else combo = 0;
    } else if (ok) gained += 5;
    if (!ok) queue.push({ ...it, first: false }); // the mastery loop: missed questions come back
    const fb = root.querySelector('.qz-fb');
    fb.className = `qz-fb ${ok ? 'ok' : 'no'}`;
    fb.innerHTML = `<p class="qz-verdict"><span aria-hidden="true">${ok ? '✓' : '✗'}</span> ${ok ? (combo >= 3 && it.first ? `Right, ${combo} in a row!` : 'Right!') : `Not quite. The answer is <b>${esc(shown)}</b>.`}</p>
      <p class="qz-why">${esc(q.why)}</p>
      ${!ok && q.step ? `<div class="qz-help">
        <p class="qz-help-t">Explained in step ${q.step}${opts.stepTitle ? `: <b>${esc(opts.stepTitle(it.lessonId, q.step - 1) || '')}</b>` : ''}</p>
        <div class="qz-help-b">${opts.picture ? `<button type="button" class="btn sm qz-replay-btn" aria-expanded="false"><span aria-hidden="true">▶</span> Replay step ${q.step} here</button>` : ''}${opts.watch ? `<button type="button" class="text-btn qz-watch">Open step ${q.step} in the lesson</button>` : ''}</div>
        <div class="qz-replay" hidden><svg role="img" aria-label="Step ${q.step} of the lesson animation"></svg></div></div>` : ''}
      <button type="button" class="btn primary qz-next">${i + 1 < queue.length ? 'Next question' : 'See your result'} <kbd>Enter</kbd></button>`;
    if (ok && !motion.off) root.querySelector('.qz-card').classList.add('pop');
    root.querySelector('.qz-head').outerHTML = head();
    fb.querySelector('.qz-next').addEventListener('click', next);
    fb.querySelector('.qz-watch')?.addEventListener('click', () => opts.watch(it.lessonId, q.step - 1));
    // replay the step that explains this question inside the feedback; the round stays where it is
    fb.querySelector('.qz-replay-btn')?.addEventListener('click', (e) => {
      const btn = e.currentTarget, rp = fb.querySelector('.qz-replay'), open = rp.hidden;
      try { stopReplay?.(); } catch { /* ignore */ } stopReplay = null;
      rp.hidden = !open; btn.setAttribute('aria-expanded', open);
      btn.innerHTML = open ? '<span aria-hidden="true">■</span> Hide the replay' : `<span aria-hidden="true">▶</span> Replay step ${q.step} here`;
      if (open) {
        const svg = rp.querySelector('svg');
        Promise.resolve(opts.picture(svg, it.lessonId, q.step - 1)).then((stop) => { if (svg.isConnected && !rp.hidden) stopReplay = stop; else stop?.(); }).catch(() => rp.remove());
        toEnd();
      }
    });
    fb.querySelector('.qz-next').focus({ preventScroll: true });
    toEnd();
  };

  const next = () => {
    i++;
    if (i < queue.length) { retry = !queue[i].first; ask(); return; }
    finish();
  };

  const finish = () => {
    clearPic();
    const right = [...results.values()].filter(Boolean).length;
    const stars = right === total ? 3 : right >= Math.ceil(total * 0.6) ? 2 : 1;
    st.xp += gained;
    touchStreak(st);
    if (opts.lessonId) st.stars[opts.lessonId] = Math.max(st.stars[opts.lessonId] || 0, stars);
    save(st);
    const left = due(st).length;
    root.innerHTML = `<div class="qz-end${motion.off ? '' : ' cheer'}">
      <div class="qz-stars" aria-label="${stars} of 3 stars">${[1, 2, 3].map((k) => `<span class="${k <= stars ? 'on' : ''}" aria-hidden="true">★</span>`).join('')}</div>
      <h3>${right === total ? 'Perfect round!' : right >= total / 2 ? 'Well done!' : 'Good start. Every miss is now easier to remember.'}</h3>
      <p><b>${right} of ${total}</b> right first time · <b>+${gained}</b> points · ${st.streak.days}-day streak · ${st.xp} points in total</p>
      <p class="qz-sched">${right === total ? 'These questions come back for a quick review in 3 days' : 'The ones you missed come back for a quick review tomorrow, the others in 3 days'}, then at longer gaps: the best way to keep what you learnt.</p>
      <div class="cta"><button type="button" class="btn" id="qz-again">Play again</button>${left && opts.reviewHref ? `<a class="btn primary" href="${opts.reviewHref}">Review ${left} due question${left === 1 ? '' : 's'}</a>` : ''}</div></div>`;
    toTop();
    root.querySelector('#qz-again').addEventListener('click', () => playRound(root, items, opts));
    opts.onDone?.({ right, total, stars, gained });
  };

  root.onkeydown = (e) => {
    if (e.target.closest('input')) return;
    if (/^[1-4]$/.test(e.key)) root.querySelectorAll('.qz-opt')[+e.key - 1]?.click();
    else if (e.key === 'Enter' && answered) { e.preventDefault(); root.querySelector('.qz-next')?.click(); }
  };
  ask();
}

/** A summary line for the home page: { due, streak, xp }. */
export function summary() { const s = load(); const live = s.streak.last === today() || s.streak.last === addDays(-1); return { due: due(s).length, streak: live ? s.streak.days : 0, xp: s.xp, played: Object.keys(s.cards).length }; }
