// boot.js — runs before first paint (a classic, blocking script in <head>) and applies the
// visitor's saved display settings, so a page never flashes the wrong theme or text size.
// Keep it tiny and dependency-free. The settings themselves are changed in prefs.js.
(function () {
  var d = document.documentElement, p = {};
  try {
    p = JSON.parse(localStorage.getItem('azh:prefs') || '{}') || {};
    if (!p.theme) { var old = localStorage.getItem('azh:theme'); if (old) p.theme = old; } // setting from the first version of the site
  } catch (e) { /* storage blocked: defaults apply */ }
  var q = new URLSearchParams(location.search);
  var mq = function (s) { try { return matchMedia(s).matches; } catch (e) { return false; } };

  // No saved choice: follow what the device asks for.
  d.dataset.theme = q.get('theme') || p.theme || (mq('(prefers-contrast: more)') ? 'contrast' : mq('(prefers-color-scheme: dark)') ? 'dark' : 'light');
  d.dataset.accent = q.get('accent') || p.accent || 'indigo';
  d.dataset.font = q.get('font') || p.font || 'editorial';
  d.dataset.motion = q.get('motion') || p.motion || (mq('(prefers-reduced-motion: reduce)') ? 'off' : 'full');

  // Text size: the visitor's choice, else the browser's own default font size, so people who set
  // their browser to large text get large text here too.
  var fz = Number(q.get('size')) || p.size;
  if (!fz) { var base = parseFloat(getComputedStyle(d).fontSize) || 16; fz = Math.min(1.5, Math.max(1, base / 16)); }
  d.style.setProperty('--fzu', String(fz));
  d.dataset.size = fz > 1.1 ? 'large' : 'normal';
})();
