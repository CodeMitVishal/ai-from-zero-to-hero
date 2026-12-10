// Two questions an assistant answers with a tool. The search results are made
// up for this lesson (on .example addresses); the savings figure is computed here.
const SAVE = { monthly: 45, ratePct: 4, years: 3 };
const fv = (monthly, annualPct, months) => {
  const r = annualPct / 100 / 12;
  return monthly * ((1 + r) ** months - 1) / r;
};
const money = (v) => `£${v.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const RESULTS = [
  { site: 'riverside-library.example', date: 'updated 2 Dec 2026', says: 'Saturday 9:00 to 13:00', hours: '9:00 to 13:00' },
  { site: 'localnews.example', date: 'published May 2025', says: 'Saturdays 10:00 to 16:00', hours: '10:00 to 16:00' },
  { site: 'council.example', date: 'updated 28 Nov 2026', says: 'Sat 9:00 to 13:00', hours: '9:00 to 13:00' },
];
const TYPES = {
  'Fresh information (search)': {
    kind: 'search', tool: 'Web search', toolSub: 'run by the app',
    question: '“Is Riverside Library open this Saturday?”',
    lines: '“Is Riverside Library\nopen this Saturday?”',
  },
  'A calculation (code)': {
    kind: 'code', tool: 'Code sandbox', toolSub: 'runs Python',
    question: `“I save £${SAVE.monthly} a month for ${SAVE.years} years at ${SAVE.ratePct}% a year. How much will I have?”`,
    lines: `“I save £${SAVE.monthly} a month\nfor ${SAVE.years} years at ${SAVE.ratePct}% a year.\nHow much will I have?”`,
  },
};

export default {
  id: 'assistant-tools',
  title: 'Web search, code and tools in assistants',
  tagline: 'The model asks for a search or a calculation, the app runs it, and the results come back as text the model reads before it answers.',

  mechanism: [
    {
      h: 'Why an assistant needs tools',
      p: [
        'A model learned from text up to a cut-off date, so it cannot know this week\'s opening hours, prices or news. It also writes numbers the way it writes words, one token at a time, so long arithmetic can come out slightly wrong. Tools cover both gaps.',
        'A tool is a program the app can run for the model: a web search, a code sandbox (a closed-off computer that runs code), an image generator, or a connector to your email, files or calendar.',
      ],
    },
    {
      h: 'The model asks, the app runs',
      p: [
        'The app tells the model which tools exist. When a question needs one, the model writes a short structured request instead of an answer, such as a search query or a piece of Python code. The app runs it, then puts the results back into the context window, and the model writes the answer with those results in front of it.',
        'The model never runs anything itself. This is the same tool-calling loop developers use through an API, built into the app for you.',
      ],
      formula: 'question → model writes a tool call → app runs the tool → results added to context → model writes the answer',
    },
    {
      h: 'Citations and shown work',
      p: [
        'With search, the answer usually carries citations: links to the pages the model used, so you can open them and check. With code, the app can show the code and its output, so you can see exactly what was calculated and with which numbers.',
        'These are there to be used. A citation shows where a claim came from, not that the claim is true.',
      ],
    },
    {
      h: 'What tools fix and what they do not',
      p: [
        'Tools remove some errors: the model no longer has to guess recent facts from memory or do arithmetic in its head. But search results can themselves be out of date or wrong, and the model may pick the wrong one or misread it. OpenAI\'s own help page warns that search results and citations can be incomplete, outdated or incorrect.',
        'Code gives the right answer to the question it was written for. If the model misread your question, for example months as years, the code will carefully compute the wrong thing. Check the inputs it used.',
      ],
    },
  ],

  toolsNote: 'Tools in today\'s assistants, as their makers describe them (as of December 2026). Availability depends on the plan and settings.',
  tools: [
    { name: 'ChatGPT search', kind: 'web search · OpenAI', note: 'ChatGPT may search automatically when a question needs current information, or you can choose Web search. Answers can include citations; OpenAI says results can be incomplete, outdated or incorrect.' },
    { name: 'ChatGPT data analysis', kind: 'code · OpenAI', note: 'Writes and runs Python in a notebook-style environment on files you provide. The environment cannot reach the internet, and OpenAI advises reviewing the code and assumptions.' },
    { name: 'Gemini with Google Search and code execution', kind: 'search and code · Google', note: 'In the Gemini API the model decides whether to search, writes the queries and returns answers with source citations. Code execution lets it write and run Python and read the result.' },
    { name: 'Gemini image generation', kind: 'images · Google', note: 'The Gemini app can generate and edit images: the request is passed to an image model, and the picture is returned to the chat.' },
    { name: 'Claude connectors', kind: 'connectors · Anthropic', note: 'Let Claude search and act in services such as Google Drive or Slack. Claude inherits each person\'s permissions in the connected service, and custom connectors use MCP.' },
    { name: 'Model Context Protocol (MCP)', kind: 'open standard', note: 'A common way for apps to offer tools and data to a model, so one connector can work with several assistants.' },
  ],

  pipeline: {
    stages: ['Your question', 'Model writes a tool call', 'App runs the tool', 'Results into context', 'Answer with citations', 'You check'],
    active: 2,
    note: 'Tools add fresh facts and exact sums to the context, but the last stage is still yours: open the sources and check the inputs.',
  },

  pitfalls: [
    'Trusting a citation without opening it. The link shows where a claim came from; the page may be old, or say something different.',
    'Assuming the assistant searched. Without a search it answers from training data that may be out of date. Ask it to search, or check that sources are shown.',
    'Not reading the inputs to a calculation. The code may be correct for a misread question: check the amounts, rates and periods it used.',
    'Connecting tools carelessly. A connector can read, and sometimes change, your email or files with your permissions. Connect only what you need.',
  ],

  takeaways: [
    'The model decides to use a tool and writes the request; the app runs it.',
    'Search results and code output come back as text in the context, and the model answers from them.',
    'Tools fix guessing about recent facts and arithmetic, but results can still be wrong or misread.',
    'Open the citations and read the inputs before you rely on an answer.',
  ],

  sources: [
    { title: 'OpenAI Help Center: Searching the web with ChatGPT', url: 'https://help.openai.com/en/articles/9237897-searching-the-web-with-chatgpt' },
    { title: 'OpenAI Help Center: Data analysis with ChatGPT', url: 'https://help.openai.com/en/articles/8437071-data-analysis-with-chatgpt' },
    { title: 'Google AI Studio documentation: Grounding with Google Search', url: 'https://aistudio.google.com/docs/google-search' },
    { title: 'Google AI Studio documentation: Code execution', url: 'https://aistudio.google.com/docs/code-execution' },
    { title: 'Anthropic Help Center: Use connectors to extend Claude\'s capabilities', url: 'https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-s-capabilities' },
  ],

  build(s) {
    const typeKey = s.select('question', { label: 'Question type', options: Object.keys(TYPES), value: 'Fresh information (search)' });
    const T = TYPES[typeKey];
    const search = T.kind === 'search';

    // ---- the tool really "runs": search picks the newest pages; code computes
    const months = SAVE.years * 12;
    const total = fv(SAVE.monthly, SAVE.ratePct, months);
    const paidIn = SAVE.monthly * months;
    const interest = total - paidIn;
    const misread = fv(SAVE.monthly, SAVE.ratePct, SAVE.years); // years read as months
    const newest = RESULTS.filter((r) => r.date.includes('2026'));
    const agree = newest.filter((r) => r.hours === newest[0].hours).length;
    const old = RESULTS.find((r) => !r.date.includes('2026'));
    const cites = RESULTS.map((r, i) => (r.hours === newest[0].hours && r.date.includes('2026') ? `[${i + 1}]` : '')).filter(Boolean).join('');

    const callLines = search
      ? ['# tool call, written by the model', 'web_search(', '  query="Riverside Library', '  Saturday opening hours")']
      : ['# tool call, written by the model', `monthly = ${SAVE.monthly}`, `rate = ${SAVE.ratePct / 100} / 12`, `months = ${SAVE.years} * 12`, 'total = monthly * (', '    (1 + rate)**months - 1', ') / rate', 'print(round(total, 2))'];
    const resultLines = search
      ? RESULTS.flatMap((r, i) => [`[${i + 1}] ${r.site}`, `    ${r.date}`, `    "${r.says}"`, ''])
      : [...callLines.slice(1), '', '>>> output', `${total.toFixed(2)}`];
    const mi = resultLines.findIndex((l) => l.startsWith('months'));
    const answerLines = search
      ? ['Yes. It opens 9:00 to 13:00', `on Saturday ${cites}.`, `An older page [${RESULTS.indexOf(old) + 1}] lists other`, 'hours, so check the library site.']
      : [`After ${months} months you would`, `have about ${money(total)}:`, `${money(paidIn)} paid in plus`, `${money(interest)} interest.`];

    // ---- layout
    const user = s.box({ x: 95, y: 90, w: 150, h: 64, label: 'You', sub: 'ask a question', tone: 'blue', size: 18 });
    const app = s.box({ x: 340, y: 90, w: 200, h: 70, label: 'App', sub: 'runs tools for the model', tone: 'blue', size: 18 });
    const model = s.box({ x: 340, y: 300, w: 200, h: 90, label: 'Model', sub: 'writes text only', tone: 'violet', size: 20 });
    const tool = s.box({ x: 610, y: 90, w: 190, h: 70, label: T.tool, sub: T.toolSub, tone: 'teal', size: 18, opacity: 0 });
    s.text({ x: 22, y: 240, anchor: 'start', size: 15, weight: 600, text: T.lines });
    const uA = s.arrow({ from: user, to: app, tone: 'blue', opacity: 0, progress: 0 });
    const aM = s.arrow({ from: { x: 305, y: 127 }, to: { x: 305, y: 253 }, tone: 'blue', gap: 0, opacity: 0, progress: 0 });
    const mA = s.arrow({ from: { x: 375, y: 253 }, to: { x: 375, y: 127 }, tone: 'violet', gap: 0, label: 'tool call', opacity: 0, progress: 0 });
    const aT = s.arrow({ from: { x: 442, y: 74 }, to: { x: 513, y: 74 }, tone: 'teal', gap: 0, opacity: 0, progress: 0 });
    const tA = s.arrow({ from: { x: 513, y: 106 }, to: { x: 442, y: 106 }, tone: 'teal', gap: 0, opacity: 0, progress: 0 });
    const toolChips = [...s.tokens(['web search', 'code'], { x: 580, y: 200, gap: 8, size: 13, tone: 'teal' }), ...s.tokens(['images', 'connectors'], { x: 580, y: 240, gap: 8, size: 13, tone: 'teal' })];
    toolChips.forEach((c) => c.set({ h: 30, opacity: 0 }));
    const ctxLabel = s.text({ x: 22, y: 448, anchor: 'start', size: 14, weight: 600, tone: 'muted', text: 'WHAT THE MODEL READS (CONTEXT)', opacity: 0 });
    const ctx = s.tokens(['your question', 'tool list', 'tool call', search ? 'search results' : 'code output', 'answer'], { x: 340, y: 495, gap: 10, size: 14 });
    const ctxTone = ['blue', 'teal', 'violet', 'teal', 'green'];
    ctx.forEach((c, i) => c.set({ tone: ctxTone[i], opacity: 0 }));
    const panel = s.code({ x: 840, y: 290, w: 280, size: 13, title: 'tool call', lines: callLines, opacity: 0 });
    const intro = s.text({ x: 840, y: 290, size: 18, tone: 'muted', text: search ? 'The model learned from text\nup to a cut-off date.\n\nIt cannot know\nthis week\'s opening hours.' : 'The model writes numbers\nlike words, one token\nat a time.\n\nLong sums can come out\nslightly wrong.' });

    s.step('A question it cannot answer alone', search
      ? 'You ask about this Saturday. The model\'s knowledge stops at its training cut-off, so from memory it could only guess, and opening hours change.'
      : `You ask how much ${SAVE.years} years of saving at ${SAVE.ratePct}% will give. A model writes digits token by token, so a sum like this, worked in its head, can come out slightly wrong.`, () => {
      uA.set({ opacity: 1, progress: 1 });
      ctxLabel.show(); ctx[0].show();
    });

    s.step('The app offers tools', 'The app tells the model which tools it may use: web search, a code sandbox, image generation, connectors to your apps. The list is placed in the context as text, so the model can read it.', () => {
      toolChips.forEach((c) => c.show());
      ctx[1].show();
      aM.set({ opacity: 1, progress: 1 });
      app.glow();
    });

    s.step('The model asks for a tool', search
      ? 'Instead of answering, the model writes a tool call: a search query. This is still only text. The model decides a search is needed because the question is about now.'
      : `Instead of answering, the model writes ${callLines.length - 1} lines of Python with your numbers in them. This is still only text: the model has not run anything.`, () => {
      app.glow(false);
      intro.hide();
      panel.show();
      mA.set({ opacity: 1, progress: 1 });
      model.glow();
      ctx[2].show();
      toolChips.forEach((c, i) => c.set({ tone: i === (search ? 0 : 1) ? 'amber' : 'teal' }));
    });

    s.step('The app runs it', search
      ? 'The app sends the query to a search engine. The model is not involved in this step; it is waiting for the results.'
      : 'The app runs the code in a sandbox, a closed-off computer that usually has no internet access. The model is not involved in this step.', () => {
      model.glow(false);
      tool.show();
      aT.set({ opacity: 1, progress: 1 });
      tool.glow();
    });

    s.step('Results come back', search
      ? `The search returns ${RESULTS.length} pages. Each has an address and a date. These are made-up pages for this lesson, on .example addresses.`
      : `The code prints ${total.toFixed(2)}. That is £${SAVE.monthly} a month for ${months} months, with interest of ${SAVE.ratePct}% a year added each month.`, () => {
      tool.glow(false);
      tA.set({ opacity: 1, progress: 1 });
      panel.set({ title: search ? 'search results (illustrative)' : 'code and output', lines: resultLines, hl: search ? [] : [resultLines.length - 1] });
    });

    s.step('Into the context', 'The app adds the results to the context, as text after the tool call, and sends everything back to the model. The model now reads the results as if you had pasted them in.', () => {
      ctx[3].show(); ctx[3].pulse();
      aM.set({ tone: 'teal', width: 3 });
    });

    s.step('The model writes the answer', search
      ? `The model answers from the results, not from memory. ${agree} recent pages agree on 9:00 to 13:00, and it marks which ones it used.`
      : `The model answers with the computed figure: ${money(total)}, of which ${money(interest)} is interest. It copies the number from the output instead of working it out token by token.`, () => {
      aM.set({ tone: 'blue', width: 2 });
      panel.set({ title: 'answer', lines: answerLines, hl: [] });
      model.glow();
      ctx[4].show();
    });

    s.step(search ? 'Citations let you check' : 'Shown work lets you check', search
      ? `The numbers in brackets, ${cites}, are citations: links to the pages used. Open them. A citation shows where a claim came from, not that it is true.`
      : `The app can show the code and its output. Read the inputs: £${SAVE.monthly}, ${SAVE.ratePct}% a year, ${SAVE.years} years, and an assumption you never stated: interest added monthly. Check that too.`, () => {
      model.glow(false);
      panel.set({ title: search ? 'search results (illustrative)' : 'code and output', lines: resultLines, hl: search ? resultLines.map((l, i) => (/^\[/.test(l) && !l.includes(old.site) ? i : -1)).filter((i) => i >= 0) : [0, 1, mi] });
    });

    s.step('Results can still be wrong', search
      ? `Result [${RESULTS.indexOf(old) + 1}] is from ${old.date.replace('published ', '')} and gives ${old.hours}. Had the model leaned on it, the answer would be wrong. OpenAI warns that results and citations can be incomplete, outdated or incorrect.`
      : `Code computes exactly what it was given. Had the model misread ${SAVE.years} years as ${SAVE.years} months, it would have printed ${misread.toFixed(2)} with the same confidence. Check the inputs it used.`, () => {
      panel.set({ hl: search ? resultLines.map((l, i) => (l.includes(old.site) || l.includes(old.says) ? i : -1)).filter((i) => i >= 0) : [mi] });
      if (!search) panel.set({ lines: resultLines.map((l, i) => (i === mi ? `months = ${SAVE.years}   # misread!` : i === resultLines.length - 1 ? misread.toFixed(2) : l)) });
      tool.set({ tone: 'rose' });
    });

    s.step('Other tools, same loop', 'Image generation and connectors use the same loop. For an image, the request is passed to an image model and the picture comes back. A connector lets it search your email or files, with your permissions.', () => {
      tool.set({ tone: 'teal' });
      panel.set({ lines: resultLines, hl: [] });
      toolChips.forEach((c, i) => c.set({ tone: i >= 2 ? 'amber' : 'teal' }));
    });

    s.step('Who does what', 'The model decides when a tool is needed and writes the request. The app runs it and returns the results. You open the sources or read the inputs before you rely on the answer.', () => {
      toolChips.forEach((c) => c.set({ tone: 'teal' }));
      [model, app, user].forEach((b) => b.glow());
      panel.set({ title: 'answer', lines: answerLines });
    });
  },
};
