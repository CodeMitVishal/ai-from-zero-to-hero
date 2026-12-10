// Quiz for lessons/spec-driven-development.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'A criterion has just failed its test. What does the process do next?',
    show: 8, step: 9,
    a: 'Makes the failure a new task, then re-runs every test',
    wrong: ['Fixes it, then re-runs only the failed test', 'Removes the failing criterion from the spec', 'Patches the code by hand and skips the tests'],
    why: 'The failure becomes task T7. After it every test runs again, not just C5, and 6 of 6 pass. Re-running all of them stops a fix from breaking something else.',
  },
  {
    q: 'Users now also want the category in each row. What gets edited first?',
    show: 10, step: 10,
    a: 'The spec, then plan and tasks are regenerated from it',
    wrong: ['The code, with a quick patch for the new column', 'The tasks list, edited by hand', 'The constitution, so it names the new column'],
    why: 'When a requirement changes you change the spec first: C7 is added. The plan and tasks are regenerated from it, and all 7 tests run again, old and new.',
  },
  {
    q: 'Where does the choice of library or data format belong in spec-driven development?',
    step: 5,
    a: 'In the plan, which records how to build',
    wrong: ['In the spec, beside the user story', 'In the acceptance criteria', 'In the constitution'],
    why: 'The spec says what and why and names no language or library. Technical choices go in the plan, each pointing back to a criterion or principle. A spec that names them is harder to change.',
  },
  {
    q: 'At the end, prompt-and-patch met 4 of the 7 criteria. How many criteria did it miss?',
    step: 12,
    num: 3,
    why: '7 − 4 = 3 criteria missed, and one of the misses is a data leak. Prompting and patching only fixes what someone notices; the criteria nobody wrote down are the ones that fail.',
  },
  {
    q: 'Which tool is built for existing codebases, giving each change its own folder whose spec changes are merged into the main specs on archiving?',
    step: 3,
    a: 'OpenSpec',
    wrong: ['Kiro', 'GitHub Spec Kit', 'AGENTS.md'],
    why: 'OpenSpec keeps each change in its own folder and merges it into the main specs when archived. Kiro writes requirements, design and tasks files, Spec Kit runs commands in your agent, AGENTS.md is a file format.',
  },
];
