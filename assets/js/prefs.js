// prefs.js — the Display panel (theme, colour, font, text size, motion) and the switch for the
// one optional feature that contacts another server (the live visitor counter, off by default).
//
// Every setting is a data attribute or custom property on <html> (see the top of site.css), saved
// as one JSON object in localStorage under "azh:prefs". boot.js applies it before first paint.
// To add an option, add it to OPTIONS and give it CSS; nothing else needs to change.
const KEY = 'azh:prefs';
const d = document.documentElement;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const OPTIONS = {
  size: { label: 'Text size', hint: 'Make every word on the site bigger.', items: [[1, 'Normal'], [1.15, 'Large'], [1.3, 'Larger'], [1.5, 'Largest']] },
  theme: { label: 'Theme', hint: 'Paper is gentle on tired eyes. High contrast is the easiest to read.', items: [['light', 'Daylight'], ['paper', 'Paper'], ['dark', 'Midnight'], ['contrast', 'High contrast']] },
  accent: { label: 'Colour', items: [['indigo', 'Indigo'], ['teal', 'Teal'], ['violet', 'Violet'], ['rose', 'Rose'], ['orange', 'Orange'], ['green', 'Green']] },
  font: { label: 'Font', items: [['editorial', 'Editorial'], ['modern', 'Modern'], ['easy', 'Easy read'], ['system', 'Device font']] },
  motion: { label: 'Animation', hint: 'Calm moves slowly and gives you more time to read. Still shows each step without movement.', items: [['full', 'Lively'], ['calm', 'Calm'], ['off', 'Still']] },
};

function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } }
let saved = load();
const listeners = new Set();
/** Call fn(key, value) whenever a setting changes. Returns a function that stops listening. */
export const onChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

const nearestSize = () => { const v = Number(d.style.getPropertyValue('--fzu')) || 1; return OPTIONS.size.items.map(([x]) => x).reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a)); };
export const get = (key) => (key === 'size' ? nearestSize() : key === 'live' || key === 'langnote' || key === 'news' ? saved[key] : d.dataset[key]);

function apply(key, value) {
  if (key === 'size') { d.style.setProperty('--fzu', String(value)); d.dataset.size = value > 1.1 ? 'large' : 'normal'; }
  else if (key !== 'live') d.dataset[key] = value;
  if (key === 'theme') syncThemeColor();
}
export function set(key, value) {
  saved[key] = value;
  try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* private mode: the setting lasts for this visit */ }
  apply(key, value);
  listeners.forEach((fn) => fn(key, value));
  paint();
}
function syncThemeColor() {
  const meta = document.head.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', getComputedStyle(d).getPropertyValue('--bg').trim());
}

// ---- the panel ---------------------------------------------------------------------
let sheet, button, privacyHref = '#';
const sample = { editorial: 'Fraunces, Georgia, serif', modern: "'IBM Plex Sans', sans-serif", easy: "'Atkinson Hyperlegible Next', Verdana, sans-serif", system: 'system-ui, sans-serif' };

function optionButton(key, [value, label], i) {
  let inner = `<span>${esc(label)}</span>`;
  if (key === 'size') inner = `<b aria-hidden="true" style="font-size:${14 + i * 4}px">A</b>${inner}`;
  if (key === 'theme') inner = `<i class="sw sw-${value}" aria-hidden="true"></i>${inner}`;
  if (key === 'accent') inner = `<i class="dot dot-${value}" aria-hidden="true"></i><span class="sr-only">${esc(label)}</span>`;
  if (key === 'font') inner = `<b aria-hidden="true" style="font-family:${sample[value]}">Ag</b>${inner}`;
  return `<button type="button" data-key="${key}" data-value="${value}" ${key === 'accent' ? `title="${esc(label)}"` : ''}>${inner}</button>`;
}
function build() {
  sheet = document.createElement('div');
  sheet.className = 'sheet';
  sheet.id = 'display';
  sheet.hidden = true;
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-label', 'Display settings');
  sheet.innerHTML = `
    <header><h2>Display</h2><button type="button" class="icon-btn" data-close aria-label="Close display settings"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>
    <p class="sheet-note">Set the site up so it is comfortable for you. Your choices are saved on this device only.</p>
    ${Object.entries(OPTIONS).map(([key, o]) => `
    <section class="opt opt-${key}">
      <h3 id="opt-${key}">${esc(o.label)}</h3>
      <div class="opt-row" role="group" aria-labelledby="opt-${key}">${o.items.map((it, i) => optionButton(key, it, i)).join('')}</div>
      ${o.hint ? `<p>${esc(o.hint)}</p>` : ''}
    </section>`).join('')}
    <section class="opt opt-live">
      <h3 id="opt-live">Live visitor counter</h3>
      <div class="opt-row" role="group" aria-labelledby="opt-live"><button type="button" data-key="live" data-value="true"><span>On</span></button><button type="button" data-key="live" data-value="false"><span>Off</span></button></div>
      <p>Off unless you turn it on. When on, your browser connects to a public message relay to be counted; the relay can see your IP address. <a href="${privacyHref}" data-privacy>Privacy notice</a></p>
    </section>
    <section class="opt opt-live">
      <h3 id="opt-news">Load AI news automatically</h3>
      <div class="opt-row" role="group" aria-labelledby="opt-news"><button type="button" data-key="news" data-value="true"><span>On</span></button><button type="button" data-key="news" data-value="false"><span>Off</span></button></div>
      <p>Off unless you choose. When on, the AI news page loads its list from Hacker News, Google's blog and GitHub as soon as you open it.</p>
    </section>
    <footer><button type="button" class="text-btn" data-reset>Reset everything to the defaults</button></footer>`;
  document.body.append(sheet);
  sheet.addEventListener('click', (e) => {
    if (e.target.closest('[data-close], [data-privacy]')) { close(); return; }
    if (e.target.closest('[data-reset]')) { reset(); return; }
    const b = e.target.closest('button[data-key]');
    if (!b) return;
    const key = b.dataset.key, raw = b.dataset.value;
    set(key, key === 'size' ? Number(raw) : key === 'live' || key === 'news' ? raw === 'true' : raw);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) { e.stopPropagation(); close(); button?.focus(); } }, true);
  document.addEventListener('pointerdown', (e) => { if (!sheet.hidden && !e.target.closest('#display, #display-btn, #live')) close(); });
  sheet.addEventListener('focusout', (e) => { if (e.relatedTarget && !sheet.contains(e.relatedTarget) && e.relatedTarget !== button) close(); });
}
function paint() {
  if (!sheet) return;
  sheet.querySelectorAll('button[data-key]').forEach((b) => {
    const cur = get(b.dataset.key);
    b.setAttribute('aria-pressed', String(cur) === b.dataset.value);
  });
}
function reset() {
  const live = saved.live;
  saved = live === undefined ? {} : { live };
  try { localStorage.setItem(KEY, JSON.stringify(saved)); localStorage.removeItem('azh:theme'); } catch { /* ignore */ }
  const mq = (s) => matchMedia(s).matches;
  const defaults = { theme: mq('(prefers-contrast: more)') ? 'contrast' : mq('(prefers-color-scheme: dark)') ? 'dark' : 'light', accent: 'indigo', font: 'editorial', motion: mq('(prefers-reduced-motion: reduce)') ? 'off' : 'full', size: 1 };
  for (const [k, v] of Object.entries(defaults)) { apply(k, v); listeners.forEach((fn) => fn(k, v)); }
  paint();
}
export function open(focusKey) {
  if (!sheet) build();
  paint();
  sheet.hidden = false;
  button?.setAttribute('aria-expanded', 'true');
  (sheet.querySelector(focusKey ? `.opt-${focusKey} button` : '[data-close]') || sheet).focus();
}
export function close() {
  if (!sheet || sheet.hidden) return;
  sheet.hidden = true;
  button?.setAttribute('aria-expanded', 'false');
}
/** Wire the top-bar button. `privacy` is the link to the privacy notice. */
export function mountDisplay(btn, privacy) {
  button = btn; privacyHref = privacy;
  btn.addEventListener('click', () => (sheet && !sheet.hidden ? close() : open()));
  syncThemeColor();
}

/** Remove everything this site has stored on the device. */
export function clearAll() {
  try { ['azh:prefs', 'azh:theme', 'azh:done', 'azh:layout', 'azh:quiz'].forEach((k) => localStorage.removeItem(k)); } catch { /* ignore */ }
  saved = {};
}
