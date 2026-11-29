// thumb.mjs — render YouTube thumbnails (1280x720 PNG) from thumb.html into media/.
//   node tools/thumb.mjs            every preset in thumb.html (a, b, c)
//   node tools/thumb.mjs a c        only these presets
// Needs the dev server (npm run serve). Run one at a time: parallel headless runs can come out blank.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const browser = [process.env.BROWSER_BIN, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find((p) => p && existsSync(p));
if (!browser) { console.error('No Edge/Chrome found. Set BROWSER_BIN.'); process.exit(1); }
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['a', 'b', 'c'];
mkdirSync(resolve(root, 'media'), { recursive: true });
for (const v of ids) {
  const out = resolve(root, 'media', `thumbnail-${v}.png`);
  for (let attempt = 0; attempt < 3; attempt++) {
    spawnSync(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1280,720', '--virtual-time-budget=8000', `--screenshot=${out}`, `http://localhost:${process.env.PORT || 8123}/thumb.html?v=${v}`]);
    if (existsSync(out) && statSync(out).size > 60000) break; // a blank frame is far smaller
  }
  console.log(existsSync(out) ? `media/thumbnail-${v}.png (${Math.round(statSync(out).size / 1024)} KB)` : `failed: ${v}`);
}
