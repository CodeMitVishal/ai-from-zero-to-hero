// Spec-driven development versus prompting and patching, on one example feature request.
// Each workflow is simulated as a list of events that set the state of every acceptance criterion,
// so the checklist, the counters, the comparison bars and the captions all come from the same data.
const REQUEST = '"Let users export their expenses as CSV"';
const CRIT = [
  'Export button on the expenses page',
  'Only the user\'s own expenses',
  'Filter by a date range',
  'Amounts with two decimals',
  'Empty range gives a header row',
  'Dates written as YYYY-MM-DD',
  'Category column in every row',
];
const C3_CLARIFIED = 'Filter by purchase-date range';
const STAGES = {
  spec: [['Constitution', 'principles'], ['Specify', 'what and why'], ['Clarify', 'open questions'], ['Plan', 'how'], ['Tasks', 'small steps'], ['Implement', 'agent codes'], ['Verify', 'run the tests']],
  vibe: [['Prompt', 'one sentence'], ['Generate', 'agent codes'], ['Try it', 'click around'], ['Patch', 'fix what shows'], ['Try again', 'click again'], ['Patch', 'fix again'], ['Ship', 'hope it holds']],
};
const STATUS = {
  head: { tone: 'muted', text: 'unwritten' },
  written: { tone: 'blue', text: 'written down' },
  met: { tone: 'green', text: 'met' },
  missed: { tone: 'rose', text: 'missed' },
  broken: { tone: 'rose', text: 'broken' },
  noticed: { tone: 'amber', text: 'noticed' },
};

// ---- the two workflows, as states of C1..C7 after each event (null = not part of the request yet)
function runSpec(change) {
  const st = {};
  const six = (v) => [v, v, v, v, v, v, null];
  st.start = six('head');
  st.written = six('written');
  st.verify1 = ['met', 'met', 'met', 'met', 'missed', 'met', null];
  st.fixed = six('met');
  st.change = ['met', 'met', 'met', 'met', 'met', 'met', 'written'];
  st.regen = ['met', 'met', 'met', 'met', 'met', 'met', 'met'];
  st.final = change ? st.regen : st.fixed;
  return st;
}
function runVibe(change) {
  const st = {};
  st.start = ['head', 'head', 'head', 'head', 'head', 'head', null];
  st.generate = ['met', 'missed', 'missed', 'met', 'missed', 'met', null];
  st.tryit = ['met', 'missed', 'noticed', 'met', 'missed', 'met', null];
  st.patch1 = ['met', 'missed', 'met', 'broken', 'missed', 'met', null];
  st.tryagain = ['met', 'missed', 'met', 'noticed', 'missed', 'met', null];
  st.patch2 = ['met', 'missed', 'met', 'met', 'missed', 'met', null];
  st.change = ['met', 'missed', 'met', 'met', 'missed', 'met', 'head'];
  st.patch3 = ['met', 'missed', 'met', 'met', 'missed', 'broken', 'met'];
  st.final = change ? st.patch3 : st.patch2;
  return st;
}
const met = (arr) => arr.filter((v) => v === 'met').length;
const total = (arr) => arr.filter((v) => v !== null).length;

export default {
  id: 'spec-driven-development',
  title: 'Spec-driven development',
  tagline: 'Write down what to build and why, then let a coding agent plan, build and check its work against that written spec.',

  mechanism: [
    {
      h: 'The spec is the source of truth',
      p: [
        'A coding agent is a language model that can read and edit files and run commands, so it can write software from a request in plain English. A short request leaves most decisions unsaid, and the agent fills every gap with a guess.',
        'Spec-driven development moves those decisions into writing first. A specification (spec) is a document that says what to build and why, and lists acceptance criteria: short, testable statements that must be true when the work is done. The spec, not the chat history or the code, is treated as the source of truth.',
      ],
    },
    {
      h: 'From principles to tasks',
      p: [
        'The usual order is: a constitution (standing principles for every feature, such as "every criterion gets a test"), then the spec (user stories and acceptance criteria, with no languages or libraries named), then clarification (the open questions are asked and the answers written into the spec).',
        'Only then comes the plan, which records the technical choices: architecture, libraries, data formats. The plan is broken into tasks, small ordered steps that each point back to the criteria they serve, so that every line of work can be traced to a reason.',
      ],
      formula: 'principles → spec (what, why) → clarify → plan (how) → tasks → implement → verify',
    },
    {
      h: 'Build, then check against the criteria',
      p: [
        'The agent implements one task at a time. Verification turns each acceptance criterion into an automated test, so "done" is a test result rather than an impression. A failing criterion becomes a new task.',
        'When a requirement changes, you change the spec first, then regenerate the plan and tasks from it, rather than patching the code by hand. Because every earlier criterion is still a test, a change that breaks old behaviour shows up straight away.',
      ],
    },
    {
      h: 'Prompting and patching',
      p: [
        'The common alternative, often called vibe coding, is to type a request, accept what the agent produces, try it, and patch what looks wrong. It is fast and it is fine for prototypes and throwaway experiments.',
        'Its weakness is that the requirements never leave the person\'s head. You can only fix what you happen to notice, so problems you never look for, such as one user seeing another user\'s data, stay hidden. Each patch can also quietly undo an earlier fix, because nothing records what the earlier fix was for.',
      ],
    },
  ],

  toolsNote: 'All of these write the same few documents as Markdown files in the repository, where both people and the agent can read and review them. Status as of November 2026.',
  tools: [
    { name: 'GitHub Spec Kit', kind: 'open-source toolkit', note: 'A CLI, specify, sets up the project; commands then run inside your coding agent: constitution, specify, clarify, plan, checklist, tasks, analyze, implement and converge. Converge compares the code with spec, plan and tasks and adds tasks for gaps. How a command is typed varies by agent, for example /speckit-plan or $speckit-plan.' },
    { name: 'Kiro', kind: 'agentic IDE (AWS)', note: 'A feature spec produces requirements.md (user stories in EARS notation: WHEN a condition THE SYSTEM SHALL a behaviour), design.md (architecture) and tasks.md. Bugfix specs record current, expected and unchanged behaviour instead.' },
    { name: 'OpenSpec', kind: 'open-source framework', note: 'Built for existing codebases. Each change gets its own folder with a proposal, spec changes, a design and tasks; archiving the change merges its spec changes into the main specs.' },
    { name: 'AGENTS.md', kind: 'open format', note: 'A plain Markdown file in the repository that coding agents read for build steps, test commands and conventions, much like a standing constitution. The nearest file in the folder tree applies. Stewarded by the Agentic AI Foundation under the Linux Foundation.' },
    { name: 'pytest · Jest', kind: 'test runner', note: 'Run the acceptance tests. When each criterion is a test, verification is a command that passes or fails, and it reruns every old criterion after each change.' },
  ],

  pipeline: {
    stages: ['Principles', 'Spec', 'Clarify', 'Plan', 'Tasks', 'Implement', 'Verify', 'Review and merge'],
    active: 1,
    note: 'The spec sits at the start and is the thing you edit when requirements change. Plan, tasks and code are regenerated from it, and verification checks the result against it.',
  },

  pitfalls: [
    'Specs go stale. If people fix bugs in the code and never update the spec, it stops being the source of truth, and the next regeneration can quietly undo their fixes.',
    'Over-specifying small changes. A one-line fix or a quick experiment does not need four documents; prompting directly is fine there, and the process costs more than it saves.',
    'Trusting the spec instead of checking. A good spec does not make generated code correct. The agent still needs tests for every criterion and a person reviewing the changes.',
    'Writing implementation detail into the spec. Libraries and data structures belong in the plan; a spec that names them is harder to review and harder to change.',
  ],

  takeaways: [
    'Decide what "done" means in writing, as testable acceptance criteria, before any code is generated.',
    'Keep what and why in the spec, and how in the plan; break the plan into small tasks that point back to the criteria.',
    'When requirements change, change the spec and regenerate, so every old criterion is checked again.',
    'Prompting and patching only fixes what someone notices; the criteria nobody wrote down are the ones that fail.',
  ],

  sources: [
    { title: 'GitHub, Spec Kit repository (README)', url: 'https://github.com/github/spec-kit' },
    { title: 'GitHub Spec Kit documentation: Quick start', url: 'https://github.github.com/spec-kit/quickstart.html' },
    { title: 'Kiro documentation: Feature specs', url: 'https://kiro.dev/docs/specs/feature-specs/' },
    { title: 'Fission AI, OpenSpec repository', url: 'https://github.com/Fission-AI/OpenSpec' },
    { title: 'AGENTS.md: a simple, open format for guiding coding agents', url: 'https://agents.md/' },
  ],

  build(s) {
    const mode = s.select('mode', {
      label: 'Workflow',
      options: [{ value: 'spec', label: 'Spec-driven' }, { value: 'vibe', label: 'Vibe coding (prompt and patch)' }],
      value: 'spec',
    });
    const change = s.toggle('change', { label: 'Requirement changes midway', value: true });

    const SP = runSpec(change);
    const VB = runVibe(change);
    const specMet = met(SP.final), vibeMet = met(VB.final), N = total(SP.final);
    const spec = mode === 'spec';

    // ---- layout
    const req = s.box({ x: 500, y: 40, w: 520, h: 46, label: REQUEST, tone: 'amber', size: 17 });
    const xs = s.u.spread(7, 500, 136);
    const stageY = 150;
    const stages = STAGES[mode].map(([l, sub], i) => s.box({ x: xs[i], y: stageY, w: 122, h: 64, label: l, sub, size: 15, tone: 'ink', opacity: 0.35 }));
    stages.slice(1).forEach((b, i) => s.arrow({ from: stages[i], to: b, tone: 'muted', gap: 3 }));
    const loop = spec
      ? s.arrow({ from: stages[6], to: stages[1], fromSide: 'bottom', toSide: 'bottom', bend: -96, tone: 'amber', width: 2.5, label: 'edit the spec, regenerate', dashed: true, opacity: 0, progress: 0 })
      : s.arrow({ from: stages[5], to: stages[3], fromSide: 'bottom', toSide: 'bottom', bend: -80, tone: 'amber', width: 2.5, label: 'patch again', dashed: true, opacity: 0, progress: 0 });

    const BLANK = ['', '', '', '', '', '', '', ''];
    const doc = s.code({ x: 262, y: 392, w: 452, size: 14, title: '', lines: BLANK, opacity: 0 });
    const compare = s.bars({ x: 262, y: 400, w: 400, h: 200, values: [0, 0], labels: ['spec-driven', 'vibe coding'], max: 7, digits: 0, tone: 'teal', hl: spec ? 0 : 1, title: 'criteria met: same request', opacity: 0 });

    const counter = s.text({ x: 560, y: 260, anchor: 'start', text: '', size: 16, weight: 600, tone: 'ink', opacity: 0 });
    const rowY = (i) => 296 + i * 38;
    const rows = CRIT.map((c, i) => s.box({ x: 718, y: rowY(i), w: 316, h: 32, radius: 8, label: `C${i + 1}  ${c}`, size: 14, tone: 'muted', opacity: 0 }));
    const marks = CRIT.map((c, i) => s.text({ x: 888, y: rowY(i), anchor: 'start', text: '', size: 14, weight: 600, tone: 'muted', opacity: 0 }));

    // ---- helpers that draw one state
    const stageAt = (active, reached = active) => stages.forEach((b, i) => b.set({
      opacity: i <= reached ? 1 : 0.35, tone: i === active ? 'amber' : 'ink', glow: i === active,
    }));
    const showRows = (arr, { counterText } = {}) => {
      arr.forEach((v, i) => {
        if (v === null) { rows[i].hide(); marks[i].hide(); return; }
        const t = STATUS[v];
        rows[i].set({ opacity: 1, tone: t.tone });
        marks[i].set({ opacity: 1, tone: t.tone, text: t.text });
      });
      counter.set({ opacity: 1, text: counterText ?? `criteria met: ${met(arr)} of ${total(arr)}` });
    };
    const pad = (lines) => [...lines, ...BLANK].slice(0, 8);
    const showDoc = (title, lines, hl = []) => doc.set({ opacity: 1, title, lines: pad(lines), hl });

    // ---- step 1 is shared
    s.step('One request, two ways', `The same example request goes to the same coding agent twice. The person expects the six things on the right, but only the first is in the sentence they type. Here you follow the ${spec ? 'spec-driven' : 'prompt-and-patch'} route.`, () => {
      req.glow();
      showRows(SP.start, { counterText: 'what the person expects' });
    });

    if (spec) {
      const tasks = [
        'T1 route + login check        C1 C2',
        'T2 date-range query           C3',
        'T3 row formatter              C4 C6',
        'T4 empty-range case           C5',
        'T5 export button              C1',
        'T6 one test per criterion     all',
      ];
      const qa = ['Q: filter on purchase date or entry date?', 'A: purchase date.', 'Q: show a currency symbol?', 'A: no, plain numbers with two decimals.'];
      const questions = qa.filter((l) => l.startsWith('Q:')).length;
      const tests = (arr) => arr.map((v, i) => (v === null ? null : `C${i + 1}  ${v === 'met' ? 'pass' : 'FAIL'}`)).filter(Boolean);
      const failing = SP.verify1.map((v, i) => (v === 'missed' ? i : -1)).filter((i) => i >= 0);

      s.step('Constitution', 'First, standing principles that apply to every feature in this project. They are written once and checked on every change. An AGENTS.md file in the repository can play the same role.', () => {
        req.glow(false);
        stageAt(0);
        showDoc('constitution.md', ['# Principles for every feature', '1. Every acceptance criterion gets a test.', '2. Never show one user another user\'s data.', '3. Reuse existing libraries first.', '4. Small tasks, each one reviewed.']);
      });

      s.step('Specify: what and why', `The spec states who wants what, and why, as a user story. Then it lists ${total(SP.written)} acceptance criteria: testable statements of done. It names no language, library or code. Those are decisions for later.`, () => {
        stageAt(1);
        showDoc('spec.md', ['## Story', 'As a user I export my expenses as CSV', 'so that I can do my tax return.', '## Acceptance criteria', `C1 to C${total(SP.written)}, each one testable (right)`, '## Not here: languages, libraries, code']);
        showRows(SP.written, { counterText: 'criteria written down: 6' });
      });

      s.step('Clarify', `Before any planning, the agent lists what the spec leaves open and asks. ${questions} questions are answered and written into the spec. C3 now says which date it means, so nobody has to guess.`, () => {
        stageAt(2);
        showDoc('spec.md: clarifications', qa, [0, 2]);
        rows[2].set({ label: `C3  ${C3_CLARIFIED}` }).pulse();
      });

      s.step('Plan: how', 'Now the technical choices are made and written down: the route, the library, the formats. Each choice points back to a criterion or a principle, so a reviewer can see why it is there.', () => {
        stageAt(3);
        showDoc('plan.md', ['Route GET /expenses/export.csv', 'Reuse the existing login check     C2', 'Python csv module, streamed        rule 3', 'ISO dates, two-decimal amounts     C4 C6', 'One automated test per criterion   rule 1']);
      });

      s.step('Tasks: small steps', `The plan is cut into ${tasks.length} small, ordered tasks. Each one names the criteria it serves, so every piece of work can be traced to a reason and reviewed on its own.`, () => {
        stageAt(4);
        showDoc('tasks.md', tasks);
      });

      s.step('Implement', `The agent builds the tasks one at a time, in order. The tasks are done, but no criterion counts as met yet: all ${total(SP.written)} are still only written down until a test shows them true.`, () => {
        stageAt(5);
        showDoc('tasks.md: agent working', tasks.map((t) => `${t}  done`), [0, 1, 2, 3, 4, 5]);
      });

      s.step('Verify', `Each criterion runs as a test. ${met(SP.verify1)} of ${total(SP.verify1)} pass. C${failing[0] + 1} fails: an empty date range raises an error. The agent made a mistake even with a good spec, and the test caught it.`, () => {
        stageAt(6);
        showDoc('acceptance tests', tests(SP.verify1), failing);
        showRows(SP.verify1);
      });

      s.step('Fix, then re-run all', `The failure becomes a new task, T7. After it, every test runs again, not just the one that failed: ${met(SP.fixed)} of ${total(SP.fixed)} pass. Re-running all of them is what stops a fix from breaking something else.`, () => {
        stageAt(6);
        showDoc('acceptance tests (after T7)', tests(SP.fixed));
        showRows(SP.fixed);
      });

      if (change) {
        s.step('A requirement changes', 'Users now also want the category in each row. Instead of asking for a quick patch, you edit the spec: C7 is added. The plan and tasks will be regenerated from the spec, not edited by hand.', () => {
          stageAt(1, 6);
          loop.set({ opacity: 1, progress: 1 });
          showDoc('spec.md: change', ['+ C7 Category column in every row', '', 'Edited in the spec first.', 'Plan and tasks are regenerated from it.']);
          showRows(SP.change);
        });

        s.step('Regenerate and verify', `One new task, T8, adds the category to the query and the formatter. All ${total(SP.regen)} tests run again, old and new: ${met(SP.regen)} of ${total(SP.regen)} pass. The spec still describes exactly what the code does.`, () => {
          stageAt(6);
          showDoc('tasks.md (regenerated) + tests', ['T8 category in query and formatter  C7  done', ...tests(SP.regen)]);
          showRows(SP.regen);
        });
      }
    } else {
      // a chat log that scrolls: the panel always shows the last 8 lines
      const chat = [];
      const say = (...lines) => { chat.push(...lines); return chat.slice(-8); };

      s.step('One prompt', 'The request goes straight to the agent as one sentence. Nothing else is written down. The six expectations on the right still exist, but only in the person\'s head.', () => {
        req.glow(false);
        stageAt(0);
        showDoc('chat with the agent', say('> add CSV export to the expenses page'), [0]);
      });

      s.step('Generate', `The agent fills every gap with a guess and builds it in one go. Measured against the criteria, ${met(VB.generate)} of ${total(VB.generate)} are met. The person cannot see this table; they only see a working button.`, () => {
        stageAt(1);
        showDoc('chat with the agent', say('  agent: done, added a button and a route'));
        showRows(VB.generate);
      });

      s.step('Try it', 'The person clicks the button and opens the file. It has every date, with no way to choose a range, so C3 is noticed. C2 is not: they only have their own test data, so the leak of other users\' expenses is invisible.', () => {
        stageAt(2);
        showDoc('chat with the agent', say('  (you open the file: it has every date)'));
        showRows(VB.tryit);
      });

      s.step('Patch', `"Add a date range filter." The agent adds it, and while there it rewrites the formatter. C3 is now met, but C4 breaks: amounts lose their second decimal. Still ${met(VB.patch1)} of ${total(VB.patch1)}.`, () => {
        stageAt(3);
        showDoc('chat with the agent', say('> add a date range filter', '  agent: done, also tidied the formatter'));
        showRows(VB.patch1);
      });

      s.step('Try again', 'Clicking around again, the person sees 12.5 where 12.50 should be. They can only fix what they happen to look at, and nothing records why the old formatter was the way it was.', () => {
        stageAt(4);
        showDoc('chat with the agent', say('  (amounts now show 12.5, not 12.50)'));
        showRows(VB.tryagain);
      });

      s.step('Patch again', `"Amounts need two decimals." Fixed. ${met(VB.patch2)} of ${total(VB.patch2)} criteria are met, and from the outside the feature looks finished.`, () => {
        stageAt(5);
        showDoc('chat with the agent', say('> amounts need two decimals', '  agent: fixed'));
        showRows(VB.patch2);
      });

      if (change) {
        s.step('A requirement changes', 'Users now also want the category in each row. With no spec to edit, the only route is another patch on top of the last one.', () => {
          stageAt(3, 5);
          loop.set({ opacity: 1, progress: 1 });
          showDoc('chat with the agent', say('> also add the category to each row'));
          showRows(VB.change, { counterText: 'C7 exists only as a chat message' });
        });

        s.step('Patch on patch', `The agent rewrites the row builder to add the column. C7 is met, but dates fall back to the local format, so C6 breaks. Nobody looks at dates this time, so nobody notices. ${met(VB.patch3)} of ${total(VB.patch3)} are met.`, () => {
          stageAt(3, 5);
          showDoc('chat with the agent', say('  agent: done, rewrote the row builder'));
          showRows(VB.patch3);
        });
      }

      const silent = VB.final.map((v, i) => (v === 'missed' || v === 'broken' ? `C${i + 1}` : null)).filter(Boolean);
      s.step('Ship, then test', `It ships. Writing the acceptance tests afterwards shows ${silent.length} silent failures: ${silent.join(', ')}. C2 is the serious one: anyone can download other users' expenses. No patch fixed it, because nobody looked.`, () => {
        stageAt(6);
        loop.set({ opacity: 0.3 });
        showDoc('acceptance tests, written afterwards', VB.final.map((v, i) => (v === null ? null : `C${i + 1}  ${v === 'met' ? 'pass' : 'FAIL'}`)).filter(Boolean), VB.final.map((v, i) => (v === 'missed' || v === 'broken' ? i : -1)).filter((i) => i >= 0));
        showRows(VB.final);
        rows[1].glow();
      });
    }

    // ---- last step: both runs side by side, computed regardless of the selected mode
    const specDocs = 4; // constitution, spec, plan, tasks
    s.step('Where each one drifts', `Same request, same agent. Spec-driven met ${specMet} of ${N}, after ${specDocs} documents written up front. Prompt and patch met ${vibeMet} of ${N}, and its misses include a data leak. What is written down gets tested.`, () => {
      stages.forEach((b) => b.glow(false));
      rows[1].glow(false);
      doc.hide();
      compare.set({ opacity: 1, values: [specMet, vibeMet], max: N });
      showRows(spec ? SP.final : VB.final, { counterText: `${spec ? 'spec-driven' : 'vibe coding'}: ${met(spec ? SP.final : VB.final)} of ${N} met` });
    });
  },
};
