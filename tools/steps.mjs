// steps.mjs — print a lesson's animation steps, numbered from 1, with title and caption.
//   node tools/steps.mjs <id> [<id> …]     (used to write quizzes: "step" and "show" refer to these numbers)
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createScene } from '../assets/js/engine/scene.js';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
for (const id of process.argv.slice(2)) {
  const lesson = (await import(pathToFileURL(resolve(root, 'lessons', `${id}.js`)).href)).default;
  const scene = createScene(lesson.build, {});
  console.log(`\n${id}: ${scene.steps.length} steps`);
  scene.steps.forEach((s, i) => console.log(`  ${i + 1}. ${s.title} — ${s.caption}`));
}
