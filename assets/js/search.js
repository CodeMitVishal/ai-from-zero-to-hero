// search.js — "Find a lesson": a modal dialog that filters the lesson list (feature 006).
// Runs on the curriculum already in the page: nothing is fetched or stored.
import { ALL } from './curriculum.js';
import { esc, ic, href, ready, store, nextUp, lessonHref } from './ui.js';
import { routeOf } from './seo.js';

const fold = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
const INDEX = ALL.map((l) => ({ l, title: ` ${fold(l.title)} `, rest: ` ${fold(`${l.blurb} ${l.track.title} ${l.id.replace(/-/g, ' ')}`)} ` }));

/** Every word must match somewhere; title matches, and word starts, rank higher. */
function find(q) {
  const words = fold(q).split(' ').filter(Boolean);
  if (!words.length) return [];
  const hits = [];
  for (const e of INDEX) {
    let score = 0;
    for (const w of words) {
      if (e.title.includes(` ${w}`)) score += 6;
      else if (e.title.includes(w)) score += 4;
      else if (e.rest.includes(` ${w}`)) score += 2;
      else if (e.rest.includes(w)) score += 1;
      else { score = -1; break; }
    }
    if (score > 0) {
      if (e.title.startsWith(` ${words.join(' ')}`)) score += 5;
      if (ready.has(e.l.id)) score += 0.5;
      hits.push([score, e.l]);
    }
  }
  return hits.sort((a, b) => b[0] - a[0]).map((h) => h[1]);
}

export function mountSearch(btn) {
  if (!btn) return;
  const dlg = document.createElement('dialog');
  dlg.className = 'finder';
  dlg.setAttribute('aria-labelledby', 'finder-t');
  dlg.innerHTML = `
    <div class="finder-in">
      <h2 class="sr-only" id="finder-t">Find a lesson</h2>
      <div class="finder-field">${ic('search')}
        <input id="finder-q" type="search" placeholder="Find a lesson: attention, RAG, overfitting…" autocomplete="off" spellcheck="false"
          role="combobox" aria-expanded="true" aria-controls="finder-list" aria-autocomplete="list" aria-label="Find a lesson">
        <button type="button" class="icon-btn finder-x" aria-label="Close the search">${ic('close')}</button>
      </div>
      <p class="finder-n" id="finder-n" aria-live="polite"></p>
      <ul class="finder-list" id="finder-list" role="listbox" aria-label="Lessons"></ul>
      <p class="finder-keys" aria-hidden="true"><kbd>↑</kbd><kbd>↓</kbd> move · <kbd>Enter</kbd> open · <kbd>Esc</kbd> close</p>
    </div>`;
  document.body.append(dlg);
  const q = dlg.querySelector('#finder-q'), list = dlg.querySelector('#finder-list'), count = dlg.querySelector('#finder-n');
  let active = -1;

  const row = (l, done, i) => {
    const meta = `<span class="finder-meta">${esc(l.track.no)} · ${esc(l.track.title)}</span>`;
    const tick = done.has(l.id) ? `<span class="finder-done">${ic('check')} Finished</span>` : '';
    if (!ready.has(l.id)) return `<li role="option" id="fo-${i}" aria-disabled="true" class="soon"><span class="finder-t">${esc(l.title)}</span>${meta}<span class="finder-b">${esc(l.blurb)}</span><span class="finder-done">In production</span></li>`;
    return `<li role="option" id="fo-${i}"><a href="${lessonHref(l.id)}" tabindex="-1"><span class="finder-t">${esc(l.title)}</span>${meta}<span class="finder-b">${esc(l.blurb)}</span>${tick}</a></li>`;
  };
  const curriculumLink = `<a href="${href(routeOf.curriculum())}">browse the full curriculum</a>`;

  function show() {
    const done = store.done;
    const term = q.value.trim();
    let items;
    if (!term) {
      const up = nextUp(ALL);
      items = up ? [up] : [];
      count.innerHTML = `Type a topic to search all ${ALL.length} lessons, or ${curriculumLink}.${up ? ` ${done.size ? 'Next for you:' : 'Start here:'}` : ''}`;
    } else {
      items = find(term);
      count.innerHTML = items.length ? `${items.length} ${items.length === 1 ? 'lesson' : 'lessons'} found.` : `No lesson matches “${esc(term)}”. Try a shorter word, or ${curriculumLink}.`;
    }
    list.innerHTML = items.map((l, i) => row(l, done, i)).join('');
    move(items.length ? 0 : -1);
  }
  function move(i) {
    const opts = [...list.children];
    if (!opts.length) { active = -1; q.removeAttribute('aria-activedescendant'); return; }
    active = (i + opts.length) % opts.length;
    opts.forEach((o, k) => o.setAttribute('aria-selected', String(k === active)));
    q.setAttribute('aria-activedescendant', opts[active].id);
    opts[active].scrollIntoView({ block: 'nearest' });
  }

  function open() {
    if (dlg.open) return;
    q.value = '';
    show();
    dlg.showModal();
    btn.setAttribute('aria-expanded', 'true');
    q.focus();
  }
  const close = () => { if (dlg.open) dlg.close(); };
  dlg.addEventListener('close', () => { btn.setAttribute('aria-expanded', 'false'); btn.focus({ preventScroll: true }); });

  btn.addEventListener('click', open);
  dlg.querySelector('.finder-x').addEventListener('click', close);
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) { close(); return; } // the backdrop
    const li = e.target.closest('li[role="option"]');
    if (!li) { if (e.target.closest('a')) close(); return; }
    const a = li.querySelector('a');
    if (!a) return;
    if (e.target.closest('a') !== a) { e.preventDefault(); a.click(); return; }
    close(); // the shell's link handler then opens the lesson in place
  });
  q.addEventListener('input', show);
  q.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); move(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(active - 1); }
    else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); list.children[active].querySelector('a')?.click(); }
  });

  document.addEventListener('keydown', (e) => {
    if (dlg.open || e.defaultPrevented) return;
    const typing = e.target.closest?.('input, textarea, select, [contenteditable="true"]');
    if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey) && !e.altKey) { e.preventDefault(); open(); }
    else if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); open(); }
  });
}
