// Filling a context window. All sizes are illustrative round numbers, chosen so
// the arithmetic can be checked by hand; real limits vary by product and model.
const WINDOW = 100000;        // example context window, in tokens
const PER_PAGE = 500;         // rough tokens per page of English text
const INSTR = 1500;           // app and custom instructions
const MEMORY = 400;           // saved memory notes added to a new chat
const CONVO = 8000;           // the conversation so far
const MSG = 300;              // the new message
const ANSWER = 4000;          // room kept free for the answer
const CHUNK = 1000;           // retrieval chunk size, about two pages
const TOPK = 8;               // chunks retrieved per question
const OLD = 6000, SUMMARY = 600; // oldest turns, and the summary that replaces them
const fmt = (n) => Math.round(n).toLocaleString('en-GB');

export default {
  id: 'assistant-files-projects',
  title: 'Files, projects and custom instructions',
  tagline: 'Uploads, project files, saved instructions and memory all become text the model reads, and it all has to fit in one context window.',

  mechanism: [
    {
      h: 'The model reads one long text',
      p: [
        'A model does not open your files or remember your settings. On every message, the app assembles one long input: its own instructions, your custom instructions, any saved memory, project files, the conversation so far and your new message. The model reads that input as tokens, small pieces of words.',
        'The most it can read at once is its context window, measured in tokens. A rough rule for English is half to three quarters of a word per token, depending on the model, so a page of text is a few hundred tokens. Room must also be left for the answer, because the answer is written into the same window.',
      ],
      formula: 'instructions + memory + files + conversation + new message + room for the answer ≤ context window',
    },
    {
      h: 'Files become text or image tokens',
      p: [
        'When you upload a document, the app extracts its text. A PDF, a Word file or a slide deck turns into plain text, and pictures or scanned pages are turned into image tokens that a model able to see images can read. A spreadsheet is often handled differently: the assistant may load it into a program and analyse it with code instead of reading every cell.',
        'Project files, a Gem\'s knowledge files and custom instructions are the same idea, saved so you do not upload or type them again. They are placed in front of each new chat in that project.',
      ],
    },
    {
      h: 'When it does not fit: retrieval',
      p: [
        'If the files are bigger than the free space, the app cannot put them all in. It can instead use retrieval: split the files into chunks of a page or two, find the chunks most related to your question, and put only those into the window. This is called RAG, retrieval-augmented generation.',
        'Retrieval lets an assistant work with far more material than fits at once, but the model only sees what was retrieved. A question that needs the whole document, such as "list every date in this file", can miss parts.',
      ],
    },
    {
      h: 'Memory and long chats',
      p: [
        '"Memory" features save short notes about you, or let the assistant look back at past chats, and add the relevant parts to the context of a new chat. They are more text in the window, not a change to the model. You can usually view, edit or turn them off, and temporary or incognito chats skip them.',
        'A very long chat can outgrow the window by itself. Apps handle this differently: some drop the oldest turns, some replace them with a short summary, and some suggest starting a new chat. Either way, details from early in the chat can be lost.',
      ],
    },
  ],

  toolsNote: 'How the products describe these features in their own help pages, as of December 2026. Plans and limits change; check the linked pages.',
  tools: [
    { name: 'ChatGPT Projects', kind: 'OpenAI', note: 'A project holds files (PDFs, spreadsheets, documents, images), its own instructions and its chats. Project instructions override your general custom instructions inside that project, and a project can be set to project-only memory.' },
    { name: 'ChatGPT memory', kind: 'OpenAI', note: 'Saved memories are details ChatGPT keeps across chats; reference chat history lets it draw on past conversations. Both can be turned off, and temporary chats do not create or update memories.' },
    { name: 'Claude Projects', kind: 'Anthropic', note: 'Self-contained workspaces with their own knowledge files and instructions. For classic projects, Anthropic says that when project knowledge approaches the context limit, Claude switches to a retrieval (RAG) mode on paid plans.' },
    { name: 'Claude memory', kind: 'Anthropic', note: 'Claude saves memory as topics during chats; you can view, edit or delete them in settings. Incognito chats are not saved to history or memory.' },
    { name: 'Gemini Gems', kind: 'Google', note: 'Custom versions of Gemini with your own instructions and knowledge files, including Google Drive files. Google says that from November 2026, Gems on personal accounts move to a feature called skills.' },
    { name: 'Gemini personalisation', kind: 'Google', note: 'Google describes memory of past Gemini chats and saved instructions for how Gemini responds, available with personal Google accounts and not with work, school or supervised accounts.' },
  ],

  pipeline: {
    stages: ['Upload or save', 'Extract text and images', 'Fit or retrieve', 'Assemble the context', 'Model answers'],
    active: 2,
    note: 'Every feature in this lesson ends the same way: as tokens in the context window. What does not get in, the model does not see.',
  },

  pitfalls: [
    'Thinking the assistant has "read" a huge upload. If retrieval was used, the model saw only the chunks that matched your question.',
    'Expecting it to see what is only in a picture. Images inside saved project or knowledge files may not be passed to the model; attach the document to the chat, or the page as an image, if a chart matters.',
    'Forgetting saved instructions and memory. They shape every answer; if replies feel oddly set in their ways, check what is saved.',
    'Very long chats. Early details can be dropped or summarised; restate what matters, or start a new chat with the key facts.',
    'Uploading private documents without checking the plan\'s data settings. Uploads are stored by the provider like the rest of the chat.',
  ],

  takeaways: [
    'Files, project knowledge, custom instructions and memory all become text (or image tokens) in the model\'s context window.',
    'The window has a fixed size, and room must be left for the answer.',
    'When material does not fit, the app retrieves only the most relevant chunks, so the model may miss the rest.',
    'Long chats lose or compress their oldest parts; restating key facts keeps them in view.',
  ],

  sources: [
    { title: 'Anthropic Help Center: What are projects?', url: 'https://support.claude.com/en/articles/9517075-what-are-projects' },
    { title: 'OpenAI Help Center: Projects in ChatGPT', url: 'https://help.openai.com/en/articles/10169521-projects-in-chatgpt' },
    { title: 'OpenAI Help Center: Memory in ChatGPT', url: 'https://help.openai.com/en/articles/8590148-memory-in-chatgpt' },
    { title: 'Anthropic Help Center: Using Claude\'s chat search and memory', url: 'https://support.claude.com/en/articles/11817273-using-claude-s-chat-search-and-memory-to-build-on-previous-context' },
    { title: 'Gemini Apps Help: Use Gems in Gemini Apps', url: 'https://support.google.com/gemini/answer/15146780' },
  ],

  build(s) {
    const pages = s.slider('pages', { label: 'Pages uploaded', min: 10, max: 400, step: 10, value: 60 });
    const files = pages * PER_PAGE;
    const fixed = INSTR + CONVO + MSG + ANSWER;
    const room = WINDOW - fixed;
    const fits = files <= room;
    const maxPages = Math.floor(room / PER_PAGE);
    const total = fixed + files;
    const nChunks = Math.ceil(files / CHUNK);
    const k = Math.min(TOPK, nChunks);
    const retrieved = k * CHUNK;
    const filesIn = fits ? files : retrieved;
    const totalIn = fixed + filesIn;
    // relevance of ten sample chunks to the question (seeded, so every build is the same)
    const rand = s.u.rng(7);
    const rel = s.u.range(10, () => s.u.round(0.15 + 0.5 * rand(), 2));
    [2, 5, 8].forEach((i, j) => { rel[i] = [0.91, 0.86, 0.82][j]; });
    const topIdx = rel.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, 3).map((p) => p[1]);

    // ---- layout
    const X0 = 50, BW = 900, SC = BW / WINDOW, BY = 300, BH = 70;
    const src = [
      s.box({ x: 130, y: 70, w: 190, h: 62, label: 'Instructions', sub: 'app + your custom ones', tone: 'violet', opacity: 0 }),
      s.box({ x: 370, y: 70, w: 190, h: 62, label: 'Uploaded files', sub: `${pages} pages`, tone: 'blue', opacity: 0 }),
      s.box({ x: 610, y: 70, w: 190, h: 62, label: 'Conversation', sub: 'every earlier turn', tone: 'teal', opacity: 0 }),
      s.box({ x: 850, y: 70, w: 190, h: 62, label: 'New message', sub: 'what you just typed', tone: 'amber', opacity: 0 }),
    ];
    const extract = s.box({ x: 370, y: 180, w: 190, h: 56, label: 'Extract text', sub: 'PDF, Word, images', tone: 'blue', variant: 'outline', opacity: 0 });
    const win = s.frame({ x: X0 + BW / 2, y: BY, w: BW + 16, h: BH + 46, label: `context window · example size ${fmt(WINDOW)} tokens`, tone: 'ink', opacity: 0 });
    const seg = (tone, label) => s.box({ x: X0, y: BY + 12, w: 12, h: BH, label, tone, variant: 'solid', size: 14, radius: 4, opacity: 0 });
    const sInstr = seg('violet', ''), sFiles = seg('blue', ''), sSum = seg('rose', ''), sConvo = seg('teal', ''), sMsg = seg('amber', ''), sAns = seg('green', '');
    const order = [sInstr, sFiles, sSum, sConvo, sMsg, sAns];
    const widths = { instr: 0, files: 0, sum: 0, convo: 0, msg: 0, ans: 0 };
    const layout = () => {
      // tiny parts are drawn at least 12 px wide so they stay visible; the bars below give exact values
      const w = [widths.instr, widths.files, widths.sum, widths.convo, widths.msg, widths.ans].map((t) => (t > 0 ? Math.max(12, t * SC) : 0));
      let x = X0;
      order.forEach((b, i) => {
        const ww = Math.max(w[i], 12);
        b.set({ x: x + ww / 2, w: ww, opacity: w[i] > 0 ? 1 : 0 });
        x += w[i];
      });
    };
    const arrows = [0, 2, 3].map((i) => s.arrow({ from: src[i], to: { x: src[i].p.x, y: BY - 50 }, tone: src[i].p.tone, opacity: 0, progress: 0 }));
    const aExtract = s.arrow({ from: src[1], to: extract, tone: 'blue', opacity: 0, progress: 0 });
    const aFiles = s.arrow({ from: extract, to: { x: 370, y: BY - 50 }, tone: 'blue', opacity: 0, progress: 0 });
    const readout = s.text({ x: 500, y: 395, size: 18, weight: 700, text: '', opacity: 0 });
    const legend = s.bars({
      x: 500, y: 478, w: 640, h: 120, horizontal: true, labelW: 170, digits: 0, showValues: true, max: WINDOW,
      labels: ['instructions', 'files in window', 'conversation', 'new message', 'answer room'], values: [0, 0, 0, 0, 0], tone: 'ink', opacity: 0,
    });
    const chunks = s.bars({ x: 500, y: 478, w: 640, h: 120, values: rel, labels: rel.map((_, i) => `c${i + 1}`), digits: 2, showValues: true, max: 1, tone: 'blue', hl: topIdx, hlTone: 'amber', title: 'relevance of sample chunks to the question', opacity: 0 });
    const runTotal = (n) => readout.set({ text: n <= WINDOW ? `${fmt(n)} of ${fmt(WINDOW)} tokens used` : `${fmt(n)} tokens needed so far, ${fmt(WINDOW)} available` });
    const legendVals = () => legend.set({ values: [widths.instr, widths.files, widths.convo + widths.sum, widths.msg, widths.ans] });

    s.step('What the model reads', `On every message the app builds one long text for the model. It must fit in the context window, shown here at an example size of ${fmt(WINDOW)} tokens. A token is a small piece of a word.`, () => {
      win.show();
      readout.set({ opacity: 1, text: `0 of ${fmt(WINDOW)} tokens used` });
    });

    s.step('Instructions go first', `First come the app's own instructions and your custom instructions, about ${fmt(INSTR)} tokens here. They are sent again with every message, which is how the assistant "remembers" your preferences.`, () => {
      src[0].show(); arrows[0].set({ opacity: 1, progress: 1 });
      widths.instr = INSTR; layout();
      legend.show(); legendVals();
      readout.set({ text: `${fmt(INSTR)} of ${fmt(WINDOW)} tokens used` });
    });

    s.step('Files become text', `Your ${pages} uploaded pages are turned into text, and any pictures into image tokens. At about ${PER_PAGE} tokens a page, a rough rule for English, that is ${fmt(files)} tokens.`, () => {
      src[1].show(); extract.show();
      aExtract.set({ opacity: 1, progress: 1 });
      src[1].pulse();
    });

    s.step('Project files go in', fits
      ? `The files go into the window: ${fmt(files)} tokens. Project files and a Gem's knowledge work the same way, saved once and added to every chat in that project.`
      : `The files alone need ${fmt(files)} tokens, but only ${fmt(room)} are free once everything else has its place. They cannot all go in.`, () => {
      aFiles.set({ opacity: 1, progress: 1 });
      widths.files = fits ? files : room; layout();
      sFiles.set({ tone: fits ? 'blue' : 'rose', label: fits ? (files * SC > 120 ? `${pages} pages` : '') : 'does not fit' });
      legendVals();
      readout.set({ text: fits ? `${fmt(INSTR + files)} of ${fmt(WINDOW)} tokens used` : `${fmt(INSTR + files)} tokens needed so far, ${fmt(WINDOW)} available` });
    });

    s.step('The conversation', `Next comes the whole chat so far, ${fmt(CONVO)} tokens in this example. The model keeps nothing between messages, so every earlier turn is sent again each time.`, () => {
      src[2].show(); arrows[1].set({ opacity: 1, progress: 1 });
      widths.convo = CONVO; layout();
      sConvo.set({ label: 'chat' });
      legendVals();
      runTotal(INSTR + files + CONVO);
    });

    s.step('New message and answer room', `Your new message adds ${fmt(MSG)} tokens, and ${fmt(ANSWER)} are kept free, because the answer is written into the same window.`, () => {
      src[3].show(); arrows[2].set({ opacity: 1, progress: 1 });
      widths.msg = MSG; widths.ans = ANSWER;
      if (!fits) widths.files = room;
      layout();
      legendVals();
      runTotal(total);
    });

    s.step('Does it fit?', fits
      ? `Total: ${fmt(total)} of ${fmt(WINDOW)} tokens, so everything fits and the model reads every page. Up to ${maxPages} pages would fit in this example; try more with the slider.`
      : `Total needed: ${fmt(total)} tokens, ${fmt(total - WINDOW)} more than the window holds. Only ${maxPages} pages would fit in this example, so the app has to choose what goes in.`, () => {
      readout.set({ text: fits ? `${fmt(total)} of ${fmt(WINDOW)} tokens: it fits` : `${fmt(total)} needed, ${fmt(WINDOW)} available`, tone: fits ? 'green' : 'rose' });
      win.set({ tone: fits ? 'green' : 'rose' });
    });

    s.step('Retrieval: only what matters', fits
      ? `Had the files been too big, the app would split them into chunks of about ${fmt(CHUNK)} tokens, score each against your question, and send only the best few. Here all ${nChunks} chunks fit, so none are left out.`
      : `So the app splits the files into ${nChunks} chunks of about ${fmt(CHUNK)} tokens, scores each against your question, and puts in only the top ${k}: ${fmt(retrieved)} tokens. The model never sees the other ${nChunks - k}.`, () => {
      legend.hide(); chunks.show();
      if (!fits) { widths.files = retrieved; layout(); sFiles.set({ tone: 'blue', label: `top ${k}` }); }
      readout.set({ text: `${fmt(totalIn)} of ${fmt(WINDOW)} tokens used`, tone: 'ink' });
      win.set({ tone: 'ink' });
    });

    s.step('Long chats get trimmed', `A long chat can outgrow the window by itself. Apps then drop the oldest turns or squeeze them into a summary: here the oldest ${fmt(OLD)} tokens become a ${fmt(SUMMARY)}-token summary, and their details are gone.`, () => {
      chunks.hide(); legend.show();
      widths.convo = CONVO - OLD; widths.sum = SUMMARY; layout();
      sConvo.set({ label: '' });
      legendVals();
      readout.set({ text: `${fmt(totalIn - OLD + SUMMARY)} of ${fmt(WINDOW)} tokens used` });
    });

    s.step('Memory is more text', `Memory features save short notes about you, or look back at past chats, and add the relevant ones to a new chat: ${fmt(MEMORY)} tokens here, next to the instructions. It is text in the window, not a change to the model.`, () => {
      widths.instr = INSTR + MEMORY; layout();
      src[0].set({ sub: 'instructions + memory' });
      sInstr.pulse();
      legendVals();
      readout.set({ text: `${fmt(totalIn - OLD + SUMMARY + MEMORY)} of ${fmt(WINDOW)} tokens used` });
    });

    s.step('Same idea, different names', 'ChatGPT has custom instructions, memory and Projects; Claude has Projects and memory; Gemini has Gems (moving to skills on personal accounts) and memory of past chats. As of December 2026, each one adds text to this window.', () => {
      src.forEach((b) => b.glow());
    });

    s.step('The whole picture', `Everything the assistant "knows" about you and your files is in this one window on each message. ${fits ? 'Here every page fitted.' : `Here only ${k} chunks of your files made it in.`} What is not in the window, the model does not see.`, () => {
      src.forEach((b) => b.glow(false));
      readout.pulse();
    });
  },
};
