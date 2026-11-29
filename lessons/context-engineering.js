// Context engineering: a simulated 16-turn agent run, with token counts in thousands (k).
// The window size and the per-turn sizes are example numbers, chosen to be easy to add up.
const WINDOW = 100;          // example context window, k tokens
const FIXED = 6;             // system prompt 2k + tool definitions 4k
const TASK = 0.5;            // the user's request
const MSG = 1.2;             // model reasoning + tool call, per turn
const RESULTS = [8, 3, 12, 5, 9, 4, 14, 6, 10, 3, 11, 7, 9, 5, 12, 6]; // tool result per turn
const TURNS = RESULTS.length;
const STUB = 0.1;            // what a cleared tool result leaves behind
const SUMMARY = 3;           // size of a compaction summary

const sum = (a) => a.reduce((t, v) => t + v, 0);

// Composition of the window after turn t: [system + tools, task + messages, recent results, stale results, summary]
function unmanaged(t, keep) {
  const recent = sum(RESULTS.slice(Math.max(0, t - keep), t));
  return [FIXED, TASK + MSG * t, recent, sum(RESULTS.slice(0, t)) - recent, 0];
}
function cleared(t, keep) {
  const u = unmanaged(t, keep);
  return [u[0], u[1], u[2], STUB * Math.max(0, t - keep), 0];
}
// Compaction: when the window passes the threshold after a turn, replace the history with a summary.
function compacted(threshold, keep) {
  const pre = [[FIXED, TASK, 0, 0, 0]], post = [[FIXED, TASK, 0, 0, 0]];
  const events = [];
  let since = 0, hasSummary = false;
  for (let t = 1; t <= TURNS; t++) {
    since++;
    const mine = RESULTS.slice(t - since, t);
    const recent = sum(mine.slice(-keep));
    const comp = [FIXED, TASK + MSG * since, recent, sum(mine) - recent, hasSummary ? SUMMARY : 0];
    pre.push(comp);
    if (sum(comp) > threshold) {
      events.push(t); since = 0; hasSummary = true;
      post.push([FIXED, TASK, 0, 0, SUMMARY]);
    } else post.push(comp);
  }
  return { pre, post, events };
}

export default {
  id: 'context-engineering',
  title: 'Context engineering',
  tagline: 'The context window is a budget. Decide what goes in, what gets summarised and what stays outside.',

  mechanism: [
    {
      h: 'The window is a budget, not a bucket',
      p: [
        'Everything a model knows about the current task is the text in its context window: system prompt, tool definitions, the conversation, and every tool result so far. The window has a hard limit, but the practical limit arrives earlier. Every token competes with the others for the model\'s attention, and recall of earlier content degrades as the window fills, an effect often called context rot.',
        'Context engineering is the job of choosing, for each model call, the smallest set of high-signal tokens that lets the model do the next step well. Prompt engineering is one part of it: the part you write once.',
      ],
    },
    {
      h: 'Where the tokens go',
      p: [
        'In an agent, the model is called in a loop and the whole history is sent each time. The system prompt and tool definitions are a fixed cost. The model\'s own messages are small. Tool results are large, a file, a search page, a query result, and most of them matter for one or two turns and then sit in the window unused.',
        'Left alone, the window grows roughly linearly with the number of turns until a request no longer fits.',
      ],
      formula: 'tokens(t) = system + tools + task + Σ over turns ( message + tool result )',
    },
    {
      h: 'Shrink what is inside',
      p: [
        'Clearing stale tool results replaces old outputs with a short placeholder once they are several turns behind. It is cheap and loses little, because the model already acted on them.',
        'Compaction goes further: when the window passes a threshold, the history is summarised by a model and the task continues in a fresh window that holds the summary. Summarising is lossy, so the instructions for it matter: decisions made, open problems and exact identifiers should survive; raw output need not.',
      ],
    },
    {
      h: 'Keep things outside until needed',
      p: [
        'Three techniques move information out of the window altogether. Structured notes: the agent writes progress and decisions to a file and reads it back later, so they survive compaction. Just-in-time retrieval: hold a reference such as a file path or a query, and load the content only at the step that needs it. Sub-agents: hand a sub-task to a separate model call with its own clean window, which explores at length and returns a condensed summary. Anthropic reports sub-agents typically returning about 1,000 to 2,000 tokens to the lead agent.',
      ],
    },
  ],

  toolsNote: 'Most agent frameworks now ship some of this. What differs is how much is automatic and how much you control.',
  tools: [
    { name: 'Claude Agent SDK · Claude Code', kind: 'agent harness', note: 'Compacts the conversation automatically as the window fills, and can delegate work to sub-agents that run in their own context and report back a summary.' },
    { name: 'LangGraph', kind: 'framework', note: 'Makes the state explicit: you define what is stored between steps and checkpoint it, so each model call is assembled from chosen fields instead of the full transcript.' },
    { name: 'OpenAI Agents SDK', kind: 'framework', note: 'Sessions store the conversation history outside your code and load it into each run, so your code does not pass the transcript around by hand.' },
    { name: 'Letta', kind: 'agent framework', note: 'Splits memory into blocks that stay in the window and storage outside it, and gives the agent tools to move information between the two.' },
    { name: 'LlamaIndex', kind: 'framework', note: 'Retrieval components for the just-in-time pattern: index content once and fetch only the relevant pieces into the prompt.' },
    { name: 'Provider context-editing and memory tools', kind: 'API feature', note: 'Server-side options that drop old tool results from the request or give the model a file-like store that persists outside the window.' },
  ],

  pipeline: {
    stages: ['Instructions', 'Retrieve / call tools', 'Assemble context', 'Model call', 'Tool results', 'Compact or clear', 'Next turn'],
    active: 2,
    note: 'Context is reassembled before every model call. In a loop that runs for dozens of turns, deciding what to carry forward is as important as the prompt you started with.',
  },

  pitfalls: [
    'Treating a larger window as the fix. Long contexts cost more, respond more slowly and can lower accuracy; a bigger window postpones the problem.',
    'Compacting without saying what must survive. Summaries are lossy: a dropped file path or decision makes the agent redo work or contradict itself.',
    'Editing early context on every turn. Changing text near the start of the prompt invalidates the prompt cache for everything after it, so clear or compact in batches.',
    'Returning raw output from tools and sub-agents. A tool that returns a whole file when three lines were needed spends the budget for every later turn.',
  ],

  takeaways: [
    'The model sees only its context window, and every token in it competes for attention.',
    'Tool results dominate an agent\'s context; clear the stale ones and compact the history before the window fills.',
    'Notes, references and sub-agents keep information outside the window until it is needed.',
    'Aim for the smallest set of high-signal tokens for the next step, not the largest window.',
  ],

  sources: [
    { title: 'Anthropic: Effective context engineering for AI agents (2025)', url: 'https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents' },
    { title: 'Liu et al., "Lost in the Middle: How Language Models Use Long Contexts" (2023)', url: 'https://arxiv.org/abs/2307.03172' },
    { title: 'Chroma Research: Context Rot (2025)', url: 'https://www.trychroma.com/research/context-rot' },
    { title: 'roadmap.sh: Prompt Engineering roadmap (context rot, compaction, isolation)', url: 'https://roadmap.sh/prompt-engineering' },
  ],

  build(s) {
    const { u } = s;
    const threshold = s.slider('threshold', { label: 'Compact when the window is this full (%)', min: 40, max: 90, step: 10, value: 70 });
    const keep = s.slider('keep', { label: 'Tool results kept in full', min: 1, max: 5, step: 1, value: 3 });

    // ---- run the three strategies
    const plain = u.range(TURNS + 1, (t) => unmanaged(t, keep));
    const clear = u.range(TURNS + 1, (t) => cleared(t, keep));
    const comp = compacted(threshold, keep);
    const total = (c) => sum(c);
    const overflow = plain.findIndex((c) => total(c) > WINDOW);          // first turn that does not fit
    const lastFit = overflow - 1;
    const clearPeak = Math.max(...clear.map(total));
    const compPeak = Math.max(...comp.pre.map(total));
    const firstCompact = comp.events[0];
    const k = (v) => `${Number(v.toFixed(1))}k`;
    const stalePct = Math.round((100 * plain[lastFit][3]) / total(plain[lastFit]));

    // ---- series: one point for turn 0, then (before, after) for every turn, so compaction draws a sawtooth
    const line = (pre, post, upTo) => [[0, total(pre[0])], ...u.range(TURNS, (i) => {
      const t = Math.min(i + 1, upTo);
      return [[t, total(pre[t])], [t, total(post[t])]];
    }).flat()];
    const series = (a, b, c) => [
      { points: line(plain, plain, Math.min(a, overflow)), tone: 'rose', width: 3, opacity: 1 },
      { points: line(clear, clear, Math.max(b, 0)), tone: 'teal', width: 3, opacity: b < 0 ? 0 : 1 },
      { points: line(comp.pre, comp.post, Math.max(c, 0)), tone: 'violet', width: 3, opacity: c < 0 ? 0 : 1 },
    ];
    const guides = (showThreshold) => [
      { x1: 0, y1: WINDOW, x2: TURNS, y2: WINDOW, tone: 'rose', width: 2, opacity: 1 },
      { x1: 0, y1: threshold, x2: TURNS, y2: threshold, tone: 'violet', width: 2, dashed: true, opacity: showThreshold ? 1 : 0 },
    ];
    const failMark = (on) => [{ x: overflow, y: Math.min(total(plain[overflow]), 112), tone: 'rose', r: 8, label: 'does not fit', opacity: on ? 1 : 0 }];

    const plot = s.plot({
      x: 285, y: 205, w: 530, h: 370, xRange: [0, TURNS], yRange: [0, 120], xLabel: 'agent turn', yLabel: 'k tokens in the window', title: 'context size over a 16-turn task',
      series: series(0, -1, -1), lines: guides(false), marks: failMark(false),
      regions: [{ x0: 0, y0: WINDOW, x1: TURNS, y1: 120, tone: 'rose', opacity: 0.6 }],
    });
    const LABELS = ['system + tools', 'task + messages', 'recent tool results', 'stale tool results', 'summary'];
    const mixBars = s.bars({ x: 775, y: 205, w: 410, h: 370, horizontal: true, labelW: 168, labels: LABELS, values: plain[0], max: WINDOW, digits: 1, tone: 'blue', title: 'what fills the 100k window (k tokens)' });
    const used = s.number({ x: 285, y: 448, value: total(plain[0]), digits: 1, suffix: 'k tokens in the window', size: 28, tone: 'ink' });
    const usedNote = s.text({ x: 285, y: 488, text: 'example window: 100k tokens · every token competes for attention', size: 15, tone: 'muted' });
    const state = s.text({ x: 775, y: 448, text: 'no context management', size: 22, tone: 'rose', weight: 600 });
    const stateNote = s.text({ x: 775, y: 488, text: 'the whole history is sent on every model call', size: 15, tone: 'muted' });
    const readouts = [used, usedNote, state, stateNote];

    const outside = [
      s.box({ x: 172, y: 478, w: 304, h: 112, label: 'Notes file', sub: 'decisions and open tasks, kept outside', size: 19, tone: 'teal', opacity: 0 }),
      s.box({ x: 500, y: 478, w: 304, h: 112, label: 'References, not content', sub: 'a path costs ~20 tokens; the file costs 6k', size: 19, tone: 'blue', opacity: 0 }),
      s.box({ x: 828, y: 478, w: 304, h: 112, label: 'Sub-agent', sub: 'reads 40k in its own window, returns 1.5k', size: 19, tone: 'violet', opacity: 0 }),
    ];

    const show = (composition, hl = -1, tone = 'blue') => {
      mixBars.set({ values: composition, hl, tone });
      used.set({ value: total(composition) });
    };

    // ---- steps
    s.step('A finite window', `Before the first turn the window already holds ${k(FIXED)} of system prompt and tool definitions plus the task. Everything the model will ever know about this job has to fit in what remains.`, () => {});

    s.step('Every turn adds tokens', `Each turn appends the model's message, about ${k(MSG)}, and a tool result of several thousand tokens. After 5 turns the window holds ${k(total(plain[5]))}, and tool results are ${k(plain[5][2] + plain[5][3])} of it.`, () => {
      plot.set({ series: series(5, -1, -1) });
      show(plain[5]);
    });

    s.step('It fills up', `Nothing is ever removed, so the line only rises. After turn ${lastFit} the window holds ${k(total(plain[lastFit]))}. Turn ${overflow} would need ${k(total(plain[overflow]))}: the request no longer fits and the task stops.`, () => {
      plot.set({ series: series(overflow, -1, -1), marks: failMark(true) });
      show(plain[lastFit]);
    });

    s.step('Most of it is stale', `${k(plain[lastFit][3])} of that, ${stalePct}%, is tool output from more than ${keep} turn${keep > 1 ? 's' : ''} ago that the model has already acted on. Well before the hard limit, this clutter makes earlier content harder to recall: context rot.`, () => {
      show(plain[lastFit], 3, 'blue');
      mixBars.set({ hlTone: 'rose' });
      mixBars.pulse();
      state.set({ text: `${stalePct}% of the window is stale` });
      stateNote.set({ text: 'old tool results the model no longer needs' });
    });

    s.step('Clear stale tool results', `Keep the last ${keep} tool result${keep > 1 ? 's' : ''} in full and replace older ones with a short placeholder. The same 16 turns now peak at ${k(clearPeak)} and the task finishes.`, () => {
      plot.set({ series: series(overflow, TURNS, -1) });
      show(clear[lastFit], 3, 'teal');
      mixBars.set({ hlTone: 'teal' });
      state.set({ text: 'stale results cleared', tone: 'teal' });
      stateNote.set({ text: `window after turn ${lastFit}: ${k(total(clear[lastFit]))} instead of ${k(total(plain[lastFit]))}` });
    });

    s.step('Compaction', `Another approach: when the window passes ${threshold}% full, a model summarises the history into about ${k(SUMMARY)} and the task continues in a fresh window. Here that happens ${comp.events.length} time${comp.events.length > 1 ? 's' : ''}, first after turn ${firstCompact}.`, () => {
      plot.set({ series: series(overflow, TURNS, TURNS), lines: guides(true) });
      show(comp.post[firstCompact], 4, 'violet');
      mixBars.set({ hlTone: 'violet' });
      state.set({ text: 'history compacted', tone: 'violet' });
      stateNote.set({ text: `after turn ${firstCompact}: ${k(total(comp.pre[firstCompact]))} becomes ${k(total(comp.post[firstCompact]))}` });
    });

    s.step('Decide what survives', 'A summary is lossy. Decisions, open problems and exact names must survive it, so the agent also writes them to a notes file outside the window and reads the file back after each compaction.', () => {
      s.hide(readouts);
      outside[0].show().pulse();
    });

    s.step('Load just in time', 'The agent does not need every file in its window, only to know where things are. Holding a path or a query costs a few tokens; the content is loaded at the step that needs it and can be cleared afterwards.', () => {
      outside[1].show().pulse();
    });

    s.step('Isolate in a sub-agent', 'A search through many files would flood the window. A sub-agent does it in a separate, clean window and returns only a condensed summary, so the lead agent pays for the conclusion and not for the exploration.', () => {
      outside[2].show().pulse();
    });

    s.step('Spend the budget on signal', `Unmanaged, the task dies at turn ${overflow}. With clearing it peaks at ${k(clearPeak)}; with compaction at ${threshold}% it peaks at ${k(compPeak)}. The aim is not a bigger window but the smallest set of high-signal tokens for the next step.`, () => {
      show(comp.post[TURNS], -1, 'blue');
      outside.forEach((b) => b.glow());
    });
  },
};
