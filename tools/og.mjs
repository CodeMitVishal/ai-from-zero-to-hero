// og.mjs — render the 1200x630 social-card image for every lesson (and the home page) into assets/og/.
//   node tools/og.mjs            all lessons + home
//   node tools/og.mjs rag-pipeline home
// Needs the dev server (python -m http.server 8123). Run tools/build-pages.mjs afterwards so pages point at the images.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import READY from '../assets/js/ready.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const browser = [process.env.BROWSER_BIN, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find((p) => p && existsSync(p));
if (!browser) { console.error('No Edge/Chrome found. Set BROWSER_BIN.'); process.exit(1); }
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['home', ...READY];
mkdirSync(resolve(root, 'assets/og'), { recursive: true });
let ok = 0;
for (const id of ids) {
  const out = resolve(root, 'assets/og', `${id}.png`);
  const r = spawnSync(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1200,630', '--virtual-time-budget=6000', `--screenshot=${out}`, `http://localhost:${process.env.PORT || 8123}/og.html?lesson=${id}`], { encoding: 'utf8' });
  if (r.status === 0 && existsSync(out)) ok++; else console.error(`failed: ${id}`);
}
console.log(`${ok}/${ids.length} social cards written to assets/og/`);
