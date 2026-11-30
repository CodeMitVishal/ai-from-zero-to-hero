// indexnow.mjs — tell Bing, Yandex, Seznam, Naver and other IndexNow search engines that pages changed.
//   node tools/indexnow.mjs          submit every URL in sitemap.xml
//   node tools/indexnow.mjs <route>  submit only these routes (for example learn/self-attention/)
// Run after pushing a change and once GitHub Pages has published it. Google does not use IndexNow;
// for Google, submit the sitemap in Search Console (see specs/seo.md).
// The key is public by design: search engines fetch <key>.txt from the site to prove we own it.
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE } from '../assets/js/site.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const keyFile = readdirSync(root).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) { console.error('No IndexNow key file (32 hex characters + .txt) in the repo root.'); process.exit(1); }
const key = readFileSync(resolve(root, keyFile), 'utf8').trim();
const host = new URL(SITE.url).host;
const routes = process.argv.slice(2);
const urlList = routes.length
  ? routes.map((r) => SITE.url + r.replace(/^\//, ''))
  : [...readFileSync(resolve(root, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host, key, keyLocation: SITE.url + keyFile, urlList }),
});
console.log(`IndexNow: ${res.status} ${res.statusText} for ${urlList.length} URLs`);
console.log(res.status === 200 || res.status === 202 ? 'Accepted. Bing usually picks the pages up within days.' : await res.text());
