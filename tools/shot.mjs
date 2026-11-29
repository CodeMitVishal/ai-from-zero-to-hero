// shot.mjs — render a lesson's storyboard (every step, static) to a PNG with headless Edge/Chrome.
//   node tools/shot.mjs <lesson-id> [--theme dark] [--cols 3] [--step N] [--p '{"lr":0.9}'] [--out file.png]
// Needs the local server running:  python -m http.server 8123
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createScene } from '../assets/js/engine/scene.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const id = args.find((a) => !a.startsWith('--') && args[args.indexOf(a) - 1]?.startsWith('--') !== true) || args[0];
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
if (!id) { console.error('usage: node tools/shot.mjs <lesson-id> [--theme dark] [--cols 3] [--step N] [--p json] [--out file]'); process.exit(1); }

const browser = [
  process.env.BROWSER_BIN,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find((p) => p && existsSync(p));
if (!browser) { console.error('No Edge/Chrome found. Set BROWSER_BIN.'); process.exit(1); }

const lesson = (await import(pathToFileURL(resolve(root, 'lessons', `${id}.js`)).href)).default;
const params = opt('p') ? JSON.parse(opt('p')) : {};
const steps = createScene(lesson.build, params).steps.length;
const cols = Number(opt('cols', 3));
const step = opt('step');
const shown = step ? 1 : steps;
const useCols = step ? 1 : cols;
const width = step ? 1100 : 1500;
const cellW = (width - 52 - 16 * (useCols - 1)) / useCols;
const height = Math.ceil(90 + Math.ceil(shown / useCols) * (cellW * 0.56 + 82 + 16) + 30);
const out = resolve(opt('out', resolve(root, '.shots', `${id}${opt('theme') === 'dark' ? '-dark' : ''}${step ? `-s${step}` : ''}.png`)));
mkdirSync(dirname(out), { recursive: true });
const port = process.env.PORT || 8123;
const qs = new URLSearchParams({ lesson: id, cols: String(useCols), theme: opt('theme', 'light') });
if (step) qs.set('step', step);
if (opt('p')) qs.set('p', opt('p'));
const url = `http://localhost:${port}/storyboard.html?${qs}`;
const r = spawnSync(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${width},${height}`, '--virtual-time-budget=8000', `--screenshot=${out}`, url], { encoding: 'utf8' });
if (r.status !== 0 || !existsSync(out)) { console.error('screenshot failed', r.stderr?.slice(0, 600)); process.exit(1); }
console.log(out);
