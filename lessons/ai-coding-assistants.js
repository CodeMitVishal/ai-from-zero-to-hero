// AI coding assistants at three levels, traced on one small bug: a discount applied the wrong way.
// The three versions of the function are run on the three tests, so every pass or fail is computed.
const TESTS = [
  { items: [10], discount: 0, want: 10 },
  { items: [50, 70], discount: 0.1, want: 108 },
  { items: [], discount: 0.2, want: 0 },
];
const VERSIONS = [
  { line: 'return sum - discount;', f: (sum, d) => sum - d },
  { line: 'return sum * discount;', f: (sum, d) => sum * d },
  { line: 'return sum * (1 - discount);', f: (sum, d) => sum * (1 - d) },
];
const STAGES = ['Read', 'Plan', 'Edit', 'Run tests', 'Read failure', 'Edit again', 'Run tests', 'Review'];
// Who does each stage at each level: 'ai' = the assistant, 'you' = you, 'ok' = the assistant, after you approve.
const WHO = {
  autocomplete: ['you', 'you', 'ai', 'you', 'you', 'ai', 'you', 'you'],
  chat: ['you', 'ai', 'ai', 'you', 'ai', 'ai', 'you', 'you'],
  agent: ['ai', 'ai', 'ok', 'ok', 'ai', 'ok', 'ok', 'you'],
};
const LEVELS = [
  { value: 'autocomplete', label: 'Autocomplete', sub: 'suggests the next lines' },
  { value: 'chat', label: 'Chat', sub: 'explains, writes code to paste' },
  { value: 'agent', label: 'Agent', sub: 'reads, edits, runs, repeats' },
];

export default {
  id: 'ai-coding-assistants',
  title: 'AI coding assistants',
  tagline: 'From suggestions as you type to agents that read a project, edit files and run the tests in a loop, with you approving and reviewing.',

  mechanism: [
    {
      h: 'Three levels of help',
      p: [
        'Autocomplete is the lightest: as you type in your editor, the assistant suggests the next line or block, shown greyed out, and you accept it with a key press. It sees the file you are working in and some nearby code.',
        'Chat is a conversation about code. You paste an error or point at a file, and it explains, suggests a fix and writes code for you to copy in. You still run everything yourself.',
        'An agent works towards a goal over several steps. It can read files across the project, edit them, run commands such as the tests, read the result and try again, until the task is done or it needs you.',
      ],
    },
    {
      h: 'How an agent works',
      p: [
        'An agent is a language model inside a loop with tools: read a file, search the code, edit a file, run a command. After each action the result goes back to the model, which picks the next action. Tests are what make this work: a failing test is a clear signal the model can read and react to.',
        'Because an agent can change files and run commands, it asks permission. In its manual mode, Claude Code asks before it edits a file or runs a shell command that is not read-only. GitHub describes its agentic features the same way: Copilot does the work, and you still approve the results.',
      ],
    },
    {
      h: 'Project instructions',
      p: [
        'An agent starts every session knowing nothing about your project. A project instruction file fixes that: a plain text file in the repository that says how to build, how to run the tests and which conventions to follow.',
        'AGENTS.md is an open format for this, described as a README for agents, and many tools read it. Some tools also have their own file, such as CLAUDE.md for Claude Code.',
      ],
    },
    {
      h: 'Working well with one',
      p: [
        'Give small, clear tasks with a way to check them, ideally a test that fails now and should pass after. Read every change before you accept it, as you would a colleague\'s. Never paste passwords, API keys or customer data into a prompt, and keep them out of files an agent can read.',
      ],
    },
  ],

  toolsNote: 'All of these are a language model plus an editor or terminal integration. Descriptions are from each product\'s own pages as of December 2026; products in this area change quickly.',
  tools: [
    { name: 'GitHub Copilot', kind: 'GitHub', note: 'Inline suggestions and answers in your editor, plus agentic features that research a repository, edit files and review pull requests. The Copilot cloud agent works in the background: it plans, edits, and runs tests and linters in its own cloud environment, and can open a pull request for you to review.' },
    { name: 'Claude Code', kind: 'Anthropic', note: 'An agentic coding tool that reads a codebase, edits files and runs commands, in the terminal, editor extensions, a desktop app and the browser. It reads a CLAUDE.md file at the start of each session, or an existing AGENTS.md.' },
    { name: 'OpenAI Codex', kind: 'OpenAI', note: 'OpenAI\'s coding agent, offered alongside ChatGPT as the Codex CLI, an IDE extension and Codex Cloud. It can be configured with an AGENTS.md file.' },
    { name: 'Cursor', kind: 'coding agent', note: 'Its website describes a coding agent that takes on tasks by itself and runs several in parallel, including from the terminal, Slack and GitHub. In December 2026 the site says Cursor is now Grok Build.' },
    { name: 'Gemini Code Assist', kind: 'Google', note: 'Code completion and generation, a chat assistant that uses your open files, and an agent mode for multi-step tasks, in VS Code, JetBrains IDEs and Android Studio. Google\'s documentation says new subscriptions are no longer on sale.' },
    { name: 'AGENTS.md', kind: 'open format', note: 'A Markdown file at the root of a project with build steps, test commands and conventions for coding agents. Codex, Cursor, Gemini CLI, the GitHub Copilot coding agent and many others list support.' },
  ],

  pipeline: {
    stages: ['Describe a small task', 'Agent reads the code', 'Plan', 'Edit and run tests', 'Repeat until green', 'You review the diff', 'Merge'],
    active: 3,
    note: 'The assistant does the loop of edit and test; you set the task at the start and review the result at the end. The tests are what lets it check its own work.',
  },

  pitfalls: [
    'Giving a vague, large task. An agent does better with one small change and a clear way to know it worked.',
    'Accepting a change without reading it. Passing tests show the checked behaviour works, not that the rest of the change is right.',
    'Pasting secrets. Passwords, API keys and customer data in a prompt or a file the agent can read may end up in logs or in a commit.',
    'Approving every command without reading it. A command can delete files or send data; read what you allow.',
    'No project instructions. Without them the agent guesses how to build and test, and often guesses wrong.',
  ],

  takeaways: [
    'Autocomplete suggests, chat explains and drafts, an agent reads, edits, runs and repeats.',
    'An agent is a model in a loop with tools, and tests give it the feedback it needs.',
    'Keep tasks small, keep tests, review every diff and never paste secrets.',
    'A project instruction file such as AGENTS.md tells the agent how your project works.',
  ],

  sources: [
    { title: 'GitHub Docs, "What is GitHub Copilot?"', url: 'https://docs.github.com/en/copilot/get-started/what-is-github-copilot' },
    { title: 'Claude Code documentation: Overview', url: 'https://code.claude.com/docs/en/overview' },
    { title: 'OpenAI, ChatGPT Learn: Overview (ChatGPT and Codex surfaces)', url: 'https://learn.chatgpt.com/docs' },
    { title: 'Google Cloud, "Gemini Code Assist overview"', url: 'https://docs.cloud.google.com/gemini/docs/codeassist/overview' },
    { title: 'AGENTS.md, an open format for guiding coding agents', url: 'https://agents.md/' },
  ],

  build(s) {
    const { u } = s;
    const level = s.select('level', { label: 'Level of help', options: LEVELS.map(({ value, label }) => ({ value, label })), value: 'agent' });
    const who = WHO[level] || WHO.agent;
    const isAgent = level === 'agent';

    // ---- run every version of the function on every test
    const fmt = (v) => String(u.round(v, 2));
    const call = (t) => `total([${t.items.join(', ')}], ${t.discount})`;
    const results = VERSIONS.map((v) => TESTS.map((t) => {
      const got = u.round(v.f(u.sum(t.items), t.discount), 2);
      return { ok: got === t.want, got, t };
    }));
    const passes = results.map((r) => r.filter((x) => x.ok).length);
    const outLines = (k) => ['$ npm test', ...results[k].map((r) => (r.ok ? `✓ ${call(r.t)} is ${fmt(r.t.want)}` : `✗ ${call(r.t)}: expected ${fmt(r.t.want)}, got ${fmt(r.got)}`)), `${passes[k]} of ${TESTS.length} passed`];
    const failIdx = (k) => results[k].map((r, i) => (r.ok ? -1 : i + 1)).filter((i) => i >= 0);
    const fileLines = (k) => ['export function total(items, discount) {', '  const sum = items.reduce((a, b) => a + b, 0);', `  ${VERSIONS[k].line}`, '}'];
    const diffLines = (from, to) => ['export function total(items, discount) {', '  const sum = items.reduce((a, b) => a + b, 0);', `- ${VERSIONS[from].line}`, `+ ${VERSIONS[to].line}`, '}'];
    const nAi = who.filter((w) => w === 'ai').length;
    const nOk = who.filter((w) => w === 'ok').length;
    const nYou = who.filter((w) => w === 'you').length;
    const actor = (i) => (who[i] === 'you' ? 'you' : who[i] === 'ok' ? 'you approve' : 'assistant');
    const toneOf = (i) => (who[i] === 'you' ? 'teal' : 'violet');
    const lv = LEVELS.find((l) => l.value === level) || LEVELS[2];
    const sayWho = (i, ai, ok, you) => (who[i] === 'ai' ? ai : who[i] === 'ok' ? ok : you);

    // ---- layout: the loop on top, the project on the left, the file and test output on the right
    const xs = u.spread(STAGES.length, 500, 118);
    const stage = STAGES.map((name, i) => s.box({ x: xs[i], y: 52, w: 110, h: 56, label: name, sub: actor(i), tone: 'ink', size: 14, variant: 'outline' }));
    const f0 = s.box({ x: 165, y: 140, w: 270, h: 44, label: 'AGENTS.md', tone: 'ink', mono: true, size: 15 });
    const f1 = s.box({ x: 165, y: 192, w: 270, h: 44, label: 'src/cart.js', tone: 'blue', mono: true, size: 15 });
    const f2 = s.box({ x: 165, y: 244, w: 270, h: 44, label: 'test/cart.test.js', tone: 'blue', mono: true, size: 15 });
    const projLabel = s.text({ x: 165, y: 104, text: 'the project', size: 14, tone: 'muted' });
    const lvBox = LEVELS.map((l, i) => s.box({ x: 165, y: 316 + 58 * i, w: 270, h: 52, label: l.label, sub: l.sub, tone: l.value === level ? 'violet' : 'ink', variant: l.value === level ? 'soft' : 'ghost', opacity: 0, size: 15 }));
    const tally = s.box({ x: 165, y: 512, w: 270, h: 56, label: '', sub: '', tone: 'ink', opacity: 0, size: 15 });
    const file = s.code({ x: 650, y: 196, w: 640, size: 14, title: 'src/cart.js', lines: fileLines(0) });
    const out = s.code({ x: 650, y: 390, w: 640, size: 14, title: 'test output', lines: outLines(0), hl: [2, 3] });
    const ask = s.box({ x: 650, y: 520, w: 640, h: 52, label: '', sub: '', tone: 'amber', opacity: 0, size: 15 });

    const at = (i) => stage.forEach((b, j) => b.set({ tone: j === i ? toneOf(j) : j < i ? (who[j] === 'you' ? 'teal' : 'violet') : 'ink', variant: j === i ? 'solid' : j < i ? 'soft' : 'outline' }));

    s.step('A failing test', `A small shop function adds up prices and applies a discount. The tests say 50 + 70 with a 10% discount should be ${TESTS[1].want}, but the code returns ${fmt(results[0][1].got)}. ${passes[0]} of ${TESTS.length} tests pass.`, () => {
      f2.glow();
    });

    s.step('Three levels of help', `Coding assistants come at three levels: autocomplete suggests lines as you type, chat explains and drafts code, an agent does the work in a loop. You chose ${lv.label.toLowerCase()}: it ${lv.sub}.`, () => {
      f2.glow(false);
      lvBox.forEach((b) => b.show());
      lvBox[LEVELS.indexOf(lv)].pulse();
    });

    s.step('Read the code', sayWho(0,
      'The agent opens the project instruction file, the code and the test by itself. AGENTS.md tells it how to run the tests, so it does not have to guess.',
      '',
      level === 'chat'
        ? 'You paste the function and the failing test into the chat. The assistant only sees what you give it.'
        : 'You read the test and the function yourself. Autocomplete sees the file you have open and some nearby code, but it does not go looking for more.'), () => {
      at(0);
      [f0, f1, f2].forEach((b) => b.glow(isAgent));
      if (level === 'chat') f1.glow();
    });

    s.step('Make a plan', sayWho(1,
      `The ${isAgent ? 'agent' : 'assistant'} spots the problem: the discount is a share of the price, so it should multiply, not subtract. It writes that down as a short plan before touching the code.`,
      '',
      'You work out that the discount is a share of the price, so it should multiply, not subtract. Autocomplete does not plan; it only continues what you start typing.'), () => {
      at(1);
      [f0, f1, f2].forEach((b) => b.glow(false));
      out.set({ title: 'plan', lines: ['1. discount is a fraction: 0.1 means 10%', '2. change the return line in src/cart.js', '3. run npm test'], hl: [0] });
    });

    s.step('First edit', `${sayWho(2, '', 'The agent proposes an edit and you approve it.', '')}${who[2] === 'ai' ? (level === 'chat' ? 'The assistant writes a new return line and you paste it in.' : 'You type "return sum *" and autocomplete offers the rest of the line. You accept it.') : ''} The old line (-) is replaced by the new one (+): "${VERSIONS[1].line}"`, () => {
      at(2);
      file.set({ title: 'src/cart.js: change 1', lines: diffLines(0, 1), hl: [2, 3] });
      out.set({ title: 'test output', lines: ['$ npm test', '', '', '', ''], hl: [] });
    });

    s.step('Ask before running', isAgent
      ? 'To run the tests the agent needs a shell command. It shows you the exact command and waits. Read what you approve: a command can delete files or send data.'
      : 'At this level the assistant cannot run anything on your computer. You run the tests yourself in a terminal and see the result.', () => {
      ask.set({ opacity: 1, label: isAgent ? 'Run "npm test"?   allow · deny' : 'you run: npm test', sub: isAgent ? 'the agent waits for your answer' : 'the assistant does not touch your computer', tone: isAgent ? 'amber' : 'teal' });
      ask.pulse();
    });

    s.step('Run the tests', `The tests run against the change: ${passes[1]} of ${TESTS.length} pass. Multiplying by 0.1 gives the discount itself, ${fmt(results[1][1].got)}, not the price after it. The first fix was wrong, and the tests caught it.`, () => {
      at(3);
      ask.hide();
      file.set({ title: 'src/cart.js', lines: fileLines(1), hl: [2] });
      out.set({ lines: outLines(1), hl: failIdx(1) });
    });

    s.step('Read the failure', sayWho(4,
      `${isAgent ? 'The agent reads' : 'You paste the error back and the assistant reads'} the output: ${failIdx(1).length} tests fail, and with no discount the total is now 0. It concludes the price should be multiplied by 1 minus the discount.`,
      '',
      `You read the output: ${failIdx(1).length} tests fail, and with no discount the total is now 0. You work out it should be multiplied by 1 minus the discount.`), () => {
      at(4);
      out.set({ hl: failIdx(1) });
      out.pulse();
    });

    s.step('Edit again', `${sayWho(5, level === 'chat' ? 'The assistant writes the corrected line and you paste it in.' : 'You start the line again and accept the suggestion that follows.', 'The agent proposes a second edit, and you approve it.', '')} The return line becomes "${VERSIONS[2].line}"`, () => {
      at(5);
      file.set({ title: 'src/cart.js: change 2', lines: diffLines(1, 2), hl: [2, 3] });
      out.set({ lines: ['$ npm test', '', '', '', ''], hl: [] });
    });

    s.step('All tests pass', `${isAgent ? 'The agent runs the tests again, with your approval' : 'You run the tests again'}: ${passes[2]} of ${TESTS.length} pass. 50 + 70 = 120, and 120 × (1 − 0.1) = ${fmt(results[2][1].got)}. This edit, test, read, edit loop is what an agent repeats for you.`, () => {
      at(6);
      file.set({ title: 'src/cart.js', lines: fileLines(2), hl: [2] });
      out.set({ lines: outLines(2), hl: [4] });
    });

    s.step('You review the change', `Last, you read the whole change before it is kept. At the ${lv.label.toLowerCase()} level the assistant did ${nAi + nOk} of ${STAGES.length} steps${nOk ? `, ${nOk} of them after your approval` : ''}, and you did ${nYou}. Passing tests do not prove the rest of the change is right.`, () => {
      at(7);
      file.set({ title: 'the full change for review', lines: diffLines(0, 2), hl: [2, 3] });
      tally.set({ opacity: 1, label: `assistant ${nAi + nOk} · you ${nYou}`, sub: nOk ? `${nOk} steps needed your approval` : 'you ran every command', tone: 'violet' });
      tally.pulse();
    });

    s.step('Habits that work', 'Give small tasks with a test that shows when they are done. Keep a project instruction file such as AGENTS.md. Review every diff and every command. Never paste passwords, keys or customer data.', () => {
      stage.forEach((b, j) => b.set({ variant: 'soft', tone: toneOf(j) }));
      out.set({ title: 'habits', lines: ['small task + a test that defines "done"', 'project instructions in AGENTS.md', 'read every command before you allow it', 'review every diff before you keep it', 'no passwords, keys or customer data'], hl: [] });
      f0.glow();
      projLabel.set({ text: 'violet = assistant · teal = you' });
    });
  },
};
