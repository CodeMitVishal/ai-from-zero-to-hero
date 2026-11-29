// video.mjs — render the product video (promo.html) to an MP4, frame by frame.
//
//   node tools/video.mjs [--out media/ai-from-zero-to-hero.mp4] [--fps 30] [--from 0] [--to seconds] [--still 12.5] [--info]
//
// --info prints the scene timings and writes media/promo-timing.json for tools/soundtrack.mjs.
//
// promo.html can draw any instant of itself (window.promo.setTime(ms)). This script opens it in
// headless Edge/Chrome, steps through time, takes a screenshot of every frame over the DevTools
// protocol and pipes them into ffmpeg. No timers are involved, so the result is identical every run.
// Needs: the dev server (npm run serve), Edge or Chrome, and ffmpeg on the PATH. `--still <seconds>`
// writes one PNG of that moment instead (handy while editing the storyboard).
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const W = 1920, H = 1080, fps = Number(opt('fps', 30)), port = 9333;
const still = opt('still');
const out = resolve(root, opt('out', still ? `.shots/promo-${still}s.png` : 'media/ai-from-zero-to-hero.mp4'));
const browser = [process.env.BROWSER_BIN, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find((p) => p && existsSync(p));
if (!browser) { console.error('No Edge/Chrome found. Set BROWSER_BIN.'); process.exit(1); }
mkdirSync(dirname(out), { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = mkdtempSync(join(tmpdir(), 'promo-'));
const proc = spawn(browser, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' });
let target;
for (let i = 0; i < 60 && !target; i++) {
  try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page'); } catch { await sleep(250); }
}
if (!target) { console.error('could not reach the browser'); proc.kill(); process.exit(1); }

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let seq = 0;
const pending = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); } };
const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true })).result.value;

await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
await send('Page.enable');
await send('Page.navigate', { url: `http://localhost:${process.env.PORT || 8123}/promo.html` });
for (let i = 0; i < 120 && (await evaluate('document.title')) !== 'ready'; i++) await sleep(250);
const duration = await evaluate('window.promo && window.promo.duration');
if (!duration) { console.error('promo.html did not become ready'); proc.kill(); process.exit(1); }

const shot = async (ms, format) => {
  await evaluate(`promo.setTime(${ms})`);
  return Buffer.from((await send('Page.captureScreenshot', { format, ...(format === 'jpeg' ? { quality: 95 } : {}) })).data, 'base64');
};

if (args.includes('--info')) {
  const scenes = await evaluate('JSON.stringify(promo.scenes)');
  console.log(`duration ${(duration / 1000).toFixed(1)} s`);
  JSON.parse(scenes).forEach((s, i) => console.log(`  scene ${i + 1}: starts ${(s.start / 1000).toFixed(1)} s, lasts ${(s.dur / 1000).toFixed(1)} s`));
  // the soundtrack generator reads this to place its transitions and step ticks
  mkdirSync(resolve(root, 'media'), { recursive: true });
  writeFileSync(resolve(root, 'media/promo-timing.json'), JSON.stringify({ duration, scenes: JSON.parse(scenes) }, null, 1));
  console.log('wrote media/promo-timing.json');
} else if (still) {
  writeFileSync(out, await shot(Number(still) * 1000, 'png'));
  console.log(out);
} else {
  const from = Number(opt('from', 0)) * 1000, to = Math.min(duration, Number(opt('to', duration / 1000)) * 1000);
  const frames = Math.floor(((to - from) / 1000) * fps);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res) => ff.on('close', res));
  for (let f = 0; f < frames; f++) {
    const buf = await shot(from + (f * 1000) / fps, 'jpeg');
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (f % (fps * 5) === 0) process.stdout.write(`\r${Math.round((f / frames) * 100)}%  `);
  }
  ff.stdin.end();
  const code = await done;
  console.log(`\r${code === 0 ? 'wrote' : 'ffmpeg failed for'} ${out} (${(frames / fps).toFixed(1)} s, ${frames} frames)`);
}
try { await send('Browser.close'); } catch { /* already gone */ }
ws.close();
await sleep(400);
try { rmSync(profile, { recursive: true, force: true }); } catch { /* the browser may still hold it */ }
