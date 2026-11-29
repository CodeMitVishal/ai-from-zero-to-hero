// check.mjs — headless validation of lessons. No browser needed.
//   node tools/check.mjs                 check every lesson in /lessons
//   node tools/check.mjs self-attention  check one (or several) by id
// Exits non-zero if any lesson has an ERROR. Warnings are advisory.
import { readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createScene, bbox, textWidth, W, H, TONES } from '../assets/js/engine/scene.js';
import { ALL } from '../assets/js/curriculum.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dir = resolve(root, 'lessons');
const ids = process.argv.slice(2).length ? process.argv.slice(2) : readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => f.slice(0, -3)).sort();
const known = new Set(ALL.map((l) => l.id));
const DASH = /[—]|\s–\s/; // em dash, or spaced en dash, in prose

let failed = 0;
for (const id of ids) {
  const errors = [], warns = [];
  const E = (m) => errors.push(m), Wn = (m) => warns.push(m);
  let lesson;
  try { lesson = (await import(pathToFileURL(resolve(dir, `${id}.js`)).href)).default; }
  catch (e) { console.log(`\n✗ ${id}\n   ERROR  cannot import: ${e.message}`); failed++; continue; }

  // ---- metadata
  if (!lesson || typeof lesson !== 'object') E('default export must be an object');
  else {
    if (lesson.id !== id) E(`id "${lesson.id}" does not match file name`);
    if (!known.has(id)) E('id is not listed in assets/js/curriculum.js');
    for (const k of ['title', 'tagline']) if (!lesson[k] || typeof lesson[k] !== 'string') E(`missing ${k}`);
    if (lesson.tagline && lesson.tagline.length > 150) Wn(`tagline is ${lesson.tagline.length} chars (keep under 150)`);
    if (!Array.isArray(lesson.mechanism) || lesson.mechanism.length < 3) E('mechanism needs at least 3 sections {h, p}');
    else lesson.mechanism.forEach((m, i) => { if (!m.h || !m.p) E(`mechanism[${i}] needs h and p`); });
    if (!Array.isArray(lesson.tools) || lesson.tools.length < 3) E('tools needs at least 3 entries {name, kind, note}');
    else lesson.tools.forEach((t, i) => { if (!t.name || !t.note || !t.kind) E(`tools[${i}] needs name, kind, note`); });
    const pl = lesson.pipeline;
    if (!pl || !Array.isArray(pl.stages) || pl.stages.length < 3 || !(pl.active >= 0 && pl.active < pl.stages.length) || !pl.note) E('pipeline needs stages (3+), a valid active index and a note');
    if (!Array.isArray(lesson.pitfalls) || lesson.pitfalls.length < 2) E('pitfalls needs at least 2 entries');
    if (!Array.isArray(lesson.takeaways) || lesson.takeaways.length < 3) E('takeaways needs at least 3 entries');
    if (!Array.isArray(lesson.sources) || lesson.sources.length < 2) E('sources needs at least 2 entries {title, url}');
    else lesson.sources.forEach((s, i) => { if (!s.title || !/^https:\/\//.test(s.url || '')) E(`sources[${i}] needs title and an https url`); });
    if (typeof lesson.build !== 'function') E('missing build(s) function');
    const prose = JSON.stringify({ a: lesson.tagline, b: lesson.mechanism, c: lesson.tools, d: lesson.pipeline, e: lesson.pitfalls, f: lesson.takeaways, g: lesson.toolsNote });
    if (DASH.test(prose)) Wn('prose contains an em dash or spaced en dash; use commas, colons or full stops');
  }

  // ---- scene
  if (typeof lesson?.build === 'function') {
    const variants = [{}];
    let scene;
    try { scene = createScene(lesson.build, {}); } catch (e) { E(`build() threw: ${e.stack.split('\n').slice(0, 3).join(' | ')}`); }
    if (scene) {
      // also exercise every control at its extremes
      for (const c of scene.controls) {
        if (c.kind === 'slider') variants.push({ [c.id]: c.min }, { [c.id]: c.max });
        else if (c.kind === 'select') c.options.forEach((o) => variants.push({ [c.id]: o.value }));
        else variants.push({ [c.id]: !c.value });
      }
      const n = scene.steps.length;
      if (n < 6) E(`only ${n} steps (need 6–18)`);
      if (n > 18) Wn(`${n} steps is long (aim for 8–14)`);
      for (const params of variants) {
        const tag = Object.keys(params).length ? ` [${JSON.stringify(params)}]` : '';
        let sc;
        try { sc = createScene(lesson.build, params); } catch (e) { E(`build() threw${tag}: ${e.message}`); continue; }
        const seen = new Set();
        sc.steps.forEach((st, si) => {
          const where = `step ${si + 1}${tag}`;
          if (!st.title || !st.caption) E(`${where}: needs a title and a caption`);
          if (st.title && st.title.length > 44) Wn(`${where}: title is ${st.title.length} chars (max 44)`);
          if (st.caption && st.caption.length > 260) E(`${where}: caption is ${st.caption.length} chars (max 260)`);
          if (st.caption && st.caption.length < 40) Wn(`${where}: caption is very short`);
          if (DASH.test(`${st.title} ${st.caption}`)) Wn(`${where}: em dash / spaced en dash in caption`);
          // a leaked JS value, not the English word in a sentence such as "the angle is undefined"
          if (/NaN|Infinity|(?<!(?:is|are|be|stays|becomes|left) )undefined/.test(`${st.title} ${st.caption}`)) E(`${where}: caption contains NaN/undefined/Infinity`);
          const visible = [];
          st.snap.forEach((p, i) => {
            const type = sc.types[i];
            if (p.tone && !TONES.includes(p.tone)) E(`${where}: unknown tone "${p.tone}"`);
            if (JSON.stringify(p).includes('null') && /NaN/.test(String(Object.values(p)))) E(`${where}: NaN in ${type} props`);
            for (const [k, v] of Object.entries(p)) if (typeof v === 'number' && !Number.isFinite(v)) E(`${where}: ${type}.${k} is ${v}`);
            if (!(p.opacity > 0.05)) return;
            if (type === 'arrow') {
              for (const e of [p.from, p.to]) {
                if (!e) { E(`${where}: arrow without from/to`); continue; }
                if (e.ref != null && !(st.snap[e.ref].opacity > 0.05) && !seen.has(`a${i}`)) { seen.add(`a${i}`); Wn(`${where}: visible arrow points at a hidden element`); }
              }
              return;
            }
            const b = bbox(type, p, true);
            const key = `${type}#${i}`;
            if ((b.x0 < -2 || b.y0 < -2 || b.x1 > W + 2 || b.y1 > H + 2) && !seen.has(`o${key}`)) {
              seen.add(`o${key}`);
              E(`${where}: ${type} "${p.label || p.text || p.title || ''}" is off-stage (${Math.round(b.x0)},${Math.round(b.y0)} → ${Math.round(b.x1)},${Math.round(b.y1)}; stage is ${W}×${H})`);
            }
            if (type === 'box') {
              const lw = textWidth(p.label, p.size, p.mono), sw = textWidth(p.sub, 13);
              if (Math.max(lw, sw) > p.w - 10 && !seen.has(`l${key}`)) { seen.add(`l${key}`); E(`${where}: box label "${lw > sw ? p.label : p.sub}" (~${Math.round(Math.max(lw, sw))}px) overflows its width ${p.w}`); }
              if (p.sub && p.h < 52 && !seen.has(`h${key}`)) { seen.add(`h${key}`); Wn(`${where}: box "${p.label}" has a sub-label but is only ${p.h}px tall`); }
            }
            if (type === 'circle' && textWidth(p.label, p.size) > p.r * 2 - 4 && !seen.has(`l${key}`)) { seen.add(`l${key}`); Wn(`${where}: circle label "${p.label}" is wider than the circle`); }
            if (type === 'text' && p.size < 13 && !seen.has(`s${key}`)) { seen.add(`s${key}`); Wn(`${where}: text "${String(p.text).slice(0, 24)}" is ${p.size}px (min 13 for legibility)`); }
            if (type === 'matrix' && p.showValues && p.cell < 30 && !seen.has(`s${key}`)) { seen.add(`s${key}`); Wn(`${where}: matrix shows values in ${p.cell}px cells (min 30)`); }
            if (['box', 'circle', 'text', 'matrix', 'bars', 'plot', 'code'].includes(type)) visible.push({ b, type, key, name: p.label || p.text || p.title || type });
          });
          // overlap between solid things (frames are containers, so they are exempt)
          for (let a = 0; a < visible.length; a++) for (let c = a + 1; c < visible.length; c++) {
            const A = visible[a], B = visible[c];
            const ix = Math.min(A.b.x1, B.b.x1) - Math.max(A.b.x0, B.b.x0), iy = Math.min(A.b.y1, B.b.y1) - Math.max(A.b.y0, B.b.y0);
            if (ix <= 2 || iy <= 2) continue;
            const small = Math.min((A.b.x1 - A.b.x0) * (A.b.y1 - A.b.y0), (B.b.x1 - B.b.x0) * (B.b.y1 - B.b.y0)) || 1;
            const k2 = `${A.key}|${B.key}`;
            if ((ix * iy) / small > 0.18 && !seen.has(k2)) { seen.add(k2); Wn(`${where}: ${A.type} "${String(A.name).slice(0, 22)}" overlaps ${B.type} "${String(B.name).slice(0, 22)}"`); }
          }
          if (!visible.length) Wn(`${where}: nothing visible on stage`);
        });
      }
    }
  }

  const ok = !errors.length;
  if (!ok) failed++;
  console.log(`\n${ok ? '✓' : '✗'} ${id}${errors.length ? `  ${errors.length} error(s)` : ''}${warns.length ? `  ${warns.length} warning(s)` : ''}`);
  errors.forEach((m) => console.log(`   ERROR  ${m}`));
  warns.slice(0, 25).forEach((m) => console.log(`   warn   ${m}`));
  if (warns.length > 25) console.log(`   … ${warns.length - 25} more warnings`);
}
console.log(`\n${ids.length - failed}/${ids.length} lessons pass`);
process.exit(failed ? 1 : 0);
