// pageshot.mjs — screenshot any route of the real site with headless Edge/Chrome.
//   node tools/pageshot.mjs learn/self-attention [--w 1440] [--h 900] [--theme dark] [--out file.png]
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const route = (args[0] && !args[0].startsWith('--') && args[0] !== 'home' ? args[0].replace(/^[#/]+/, '') : ''); // pass e.g. learn/self-attention, path/fde, curriculum, home
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const browser = [process.env.BROWSER_BIN, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find((p) => p && existsSync(p));
if (!browser) { console.error('No Edge/Chrome found. Set BROWSER_BIN.'); process.exit(1); }
const w = opt('w', '1440'), h = opt('h', '900'), theme = opt('theme', 'light');
const name = `page-${route.replace(/[^a-z0-9]+/gi, '_')}-${w}x${h}-${theme}.png`;
const out = resolve(opt('out', resolve(root, '.shots', name)));
mkdirSync(dirname(out), { recursive: true });
const [routePath, routeQuery = ''] = route.split('?');
const url = `http://localhost:${process.env.PORT || 8123}/${routePath ? `${routePath.replace(/[/]+$/, '')}/` : ''}?theme=${theme}&static=1${routeQuery ? `&${routeQuery}` : ''}`;
const r = spawnSync(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${w},${h}`, '--virtual-time-budget=9000', `--screenshot=${out}`, url], { encoding: 'utf8' });
if (r.status !== 0 || !existsSync(out)) { console.error('screenshot failed', r.stderr?.slice(0, 600)); process.exit(1); }
console.log(out);
