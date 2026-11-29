// Prompt caching: the computed state of a prompt prefix is stored and reused when a later
// request starts with exactly the same tokens. Costs are in units of one normal input token.
const SEGS = [
  { name: 'Tools', tok: 300 },
  { name: 'System', tok: 200 },
  { name: 'Examples', tok: 300 },
  { name: 'Document', tok: 1000 },
  { name: 'Question', tok: 200 },
];
const LAST = SEGS.length - 1; // the question is never cached: it is new on every request
const TOTAL = SEGS.reduce((a, g) => a + g.tok, 0);
const PREFIX = TOTAL - SEGS[LAST].tok;
const CHANGES = {
  question: { label: 'Only the question', first: LAST },
  timestamp: { label: 'A timestamp in the system prompt', first: 1 },
  document: { label: 'A different document', first: 3 },
};
const REQUESTS = 10;

export default {
  id: 'prompt-caching',
  title: 'Prompt caching',
  tagline: 'The work done on a repeated prompt prefix is stored once and reused, so later requests pay less and start answering sooner.',

  mechanism: [
    {
      h: 'What is being cached',
      p: [
        'Before a model can generate anything it has to process every token of the prompt. For each token it computes internal state, layer by layer, that all later tokens will attend to. In open-source runtimes this is the KV cache: the attention keys and values for every position.',
        'That state depends only on the tokens so far. If two requests begin with the same 1,800 tokens, the state for those 1,800 positions is identical. Prompt caching keeps it after the first request and loads it for the second, skipping the computation.',
        'This is not a cache of answers. The model still generates a fresh response; caching does not change the output, only how much of the prompt must be processed.',
      ],
    },
    {
      h: 'Exact prefix matching',
      p: [
        'A token\'s state depends on every token before it, so a cached entry is only valid for a request that starts with exactly the same token sequence. The lookup finds the longest stored prefix that matches; everything after the first difference is processed as normal.',
        'A change early in the prompt therefore invalidates everything after it, even text that is itself unchanged. One character of difference in the system prompt and a long identical document behind it gets no benefit.',
        'Implementations differ in how finely they match. Some reuse the longest common run of tokens. Others store entries only at marked breakpoints and reuse up to the last breakpoint that still matches.',
      ],
    },
    {
      h: 'Write cost, read cost',
      p: [
        'Storing state takes memory on the provider\'s side, so entries expire when they are not used for a while, and very short prompts may not be cached at all. Some providers charge a premium for the tokens written to the cache; others do not. Reading from the cache is billed at a fraction of the normal input price.',
        'The arithmetic for one request: cached tokens times the read rate, plus newly cached tokens times the write rate, plus the rest at the normal rate. With a stable prefix the write is paid once and every later request reads. With a prefix that keeps changing, every request writes and nothing is ever read.',
        'The multipliers in this lesson are sliders, not quotes. Rates, lifetimes and minimum lengths differ by provider and model and change over time: check the current documentation. As an example, in late 2026 the published read rates of the large providers ran from about 0.025 to 0.5 times the input price and write rates from 1 to 2 times, which is the range the sliders cover.',
        'The block sizes are illustrative too. Providers cache a prefix only above a minimum length, at that time between roughly five hundred and four thousand tokens depending on the model, so a real 300-token block would not be cached alone. The arithmetic is the same at any size.',
      ],
      formula: 'cost = hit tokens × read rate + newly cached tokens × write rate + remaining tokens × 1',
    },
    {
      h: 'Designing the prompt for it',
      p: [
        'Order the prompt from most stable to least: tool definitions and system prompt, then long shared documents and examples, then conversation history, then the newest message. Anything that changes per request, such as the time, a request id or the user\'s name, belongs at the end or outside the cached part.',
        'In a long conversation or an agent loop the whole history so far is a prefix of the next request, which is why caching matters most there: each turn reads everything before it and writes only the new part.',
      ],
    },
  ],

  toolsNote: 'All of these store per-token model state keyed by the exact token prefix. They differ in whether you mark the boundaries or the server finds them.',
  tools: [
    { name: 'Anthropic prompt caching', kind: 'API feature', note: 'cache_control markers on content blocks say where a cacheable prefix ends, or a single top-level cache_control lets the server place the breakpoint. The response usage reports tokens written to and read from the cache separately.' },
    { name: 'OpenAI prompt caching', kind: 'API feature', note: 'Applied automatically to long enough prompts: the server matches the longest prefix it has seen recently and reports cached_tokens in the usage.' },
    { name: 'Gemini context caching', kind: 'API feature', note: 'Repeated prefixes are cached implicitly, with nothing to configure. Some models and endpoints also support explicit caching: you create a cached-content object from a large shared context and reference it in later requests.' },
    { name: 'vLLM', kind: 'inference server', note: 'Automatic prefix caching: KV-cache blocks are hashed by the tokens that lead up to them, so any request sharing a prefix reuses those blocks.' },
    { name: 'llama.cpp', kind: 'runtime', note: 'The server keeps the KV cache of the previous prompt in a slot and reprocesses only the tokens after the common prefix.' },
    { name: 'GPTCache · Redis', kind: 'different idea', note: 'Semantic or response caches store whole answers and return one when a new question is similar enough. No model call happens, and the answer may not fit the new question.' },
  ],

  pipeline: {
    stages: ['Assemble prompt, stable parts first', 'Find longest cached prefix', 'Load its state', 'Process the remaining tokens', 'Generate', 'Store the new prefix'],
    active: 1,
    note: 'Caching sits inside the model call, between receiving the prompt and generating. The application\'s only lever is the order and stability of what it sends.',
  },

  pitfalls: [
    'Putting a timestamp, a random id or the user\'s name near the top of the prompt. It changes the prefix on every request, so nothing after it is ever read from the cache.',
    'Hard-coding a provider\'s rates, cache lifetime or minimum length into your design. They vary by model and change; read them from the current documentation.',
    'Reordering or reformatting stable content between requests, for example serialising tool definitions in a different key order. Matching is exact.',
    'Confusing prompt caching with a response cache. Prompt caching never returns a stored answer and never changes the output.',
    'Assuming it works without checking. The usage fields in each response say how many tokens were read from the cache; monitor the hit rate.',
  ],

  takeaways: [
    'Prompt caching stores the model\'s computed state for a prompt prefix and reuses it for requests that start with exactly the same tokens.',
    'Matching stops at the first difference, so one early change invalidates everything after it.',
    'Reads are cheap and writes may cost extra: a stable prefix pays off from the second request, an unstable one can cost more than no caching.',
    'Put stable content first and volatile content last.',
  ],

  sources: [
    { title: 'Anthropic docs: Prompt caching', url: 'https://platform.claude.com/docs/en/build-with-claude/prompt-caching' },
    { title: 'OpenAI docs: Prompt caching', url: 'https://developers.openai.com/api/docs/guides/prompt-caching' },
    { title: 'Google Gemini API docs: Context caching', url: 'https://aistudio.google.com/docs/caching' },
  ],

  build(s) {
    const { u } = s;
    const change = s.select('change', {
      label: 'What differs in request 2',
      options: Object.entries(CHANGES).map(([value, c]) => ({ value, label: c.label })),
      value: 'question',
    });
    const r = s.slider('read', { label: 'Read rate (× normal input price)', min: 0.025, max: 0.5, step: 0.025, value: 0.1 });
    const w = s.slider('write', { label: 'Write rate (× normal input price)', min: 1, max: 2, step: 0.25, value: 1.25 });

    // ---- the real arithmetic
    const first = CHANGES[change].first; // index of the first block that differs
    const changed = (i) => i === first || i === LAST;
    const hit = (i) => i < first;
    const H = u.sum(SEGS.filter((_, i) => hit(i)).map((g) => g.tok));
    const rewritten = PREFIX - H; // prefix tokens that must be computed and stored again
    const fresh = SEGS[LAST].tok;
    const cost1 = PREFIX * w + fresh;
    const cost2 = H * r + rewritten * w + fresh;
    const cumNo = (n) => TOTAL * n;
    const cumYes = (n) => cost1 + (n - 1) * cost2;
    const breakEven = u.range(REQUESTS, (i) => i + 1).find((n) => cumYes(n) < cumNo(n));
    const num = (v) => Math.round(v).toLocaleString('en-GB');

    // ---- layout: two requests as proportional blocks, the cache between them
    const PX = 0.42, X0 = 110;
    let acc = X0;
    const geo = SEGS.map((g) => { const wd = g.tok * PX; const o = { x: acc + wd / 2, w: wd - 4 }; acc += wd; return o; });
    const Y = { seg1: 62, st1: 104, cache: 158, seg2: 220, st2: 262 };
    const rowLabel = (y, text) => s.text({ x: 24, y, text, size: 13.5, anchor: 'start', tone: 'muted' });
    rowLabel(Y.seg1, 'request 1');
    const lSt1 = rowLabel(Y.st1, 'state').hide();
    const lCache = rowLabel(Y.cache, 'cache').hide();
    const lSeg2 = rowLabel(Y.seg2, 'request 2').hide();
    const lSt2 = rowLabel(Y.st2, 'state').hide();
    const seg1 = SEGS.map((g, i) => s.box({ x: geo[i].x, y: Y.seg1, w: geo[i].w, h: 52, label: g.name, sub: `${num(g.tok)} tok`, size: 15, radius: 10, tone: 'blue' }));
    const st1 = SEGS.map((g, i) => s.box({ x: geo[i].x, y: Y.st1, w: geo[i].w, h: 22, radius: 7, variant: 'solid', tone: 'violet', opacity: 0 }));
    const cache = SEGS.slice(0, LAST).map((g, i) => s.box({ x: geo[i].x, y: Y.st1, w: geo[i].w, h: 22, radius: 7, variant: 'solid', tone: 'violet', opacity: 0 }));
    const seg2 = SEGS.map((g, i) => s.box({ x: geo[i].x, y: Y.seg2, w: geo[i].w, h: 52, label: g.name, sub: `${num(g.tok)} tok`, size: 15, radius: 10, tone: changed(i) ? 'amber' : 'blue', opacity: 0 }));
    const st2 = SEGS.map((g, i) => s.box({ x: geo[i].x, y: hit(i) ? Y.cache : Y.st2, w: geo[i].w, h: 22, radius: 7, variant: 'solid', tone: hit(i) ? 'green' : 'violet', opacity: 0 }));

    // ---- bottom: cost per request and cumulative cost
    const costBars = s.bars({
      x: 250, y: 420, w: 440, h: 220, horizontal: true, labelW: 152, digits: 0, max: Math.max(cost1, cost2, TOTAL) * 1.05,
      labels: ['req 1 · no cache', 'req 1 · writes', 'req 2 · no cache', 'req 2 · cached'], values: [TOTAL, cost1, TOTAL, cost2],
      hl: [1, 3], hlTone: 'green', tone: 'muted', title: 'input cost · 1 unit = one normal input token', opacity: 0,
    });
    const top = Math.ceil((Math.max(cumNo(REQUESTS), cumYes(REQUESTS)) * 1.1) / 4000) * 4000; // a round axis maximum
    const cum = s.plot({
      x: 745, y: 420, w: 450, h: 230, xRange: [0, REQUESTS], yRange: [0, top], xLabel: 'requests sent', title: `cumulative input cost over ${REQUESTS} requests`,
      series: [
        { points: u.range(REQUESTS, (i) => [i + 1, cumNo(i + 1)]), tone: 'rose', width: 3, dashed: true },
        { points: u.range(REQUESTS, (i) => [i + 1, cumYes(i + 1)]), tone: 'green', width: 3 },
      ],
      marks: [
        { x: 5, y: cumNo(5), tone: 'rose', r: 5, label: 'no cache' },
        { x: 8.5, y: u.lerp(cumYes(8), cumYes(9), 0.5), tone: 'green', r: 5, label: 'cached' },
      ],
      opacity: 0,
    });
    const hint = s.text({ x: 500, y: 420, text: 'Same tokens in the same order\nmean the same work for the model.\nDo it once.', size: 22, tone: 'muted' });

    s.step('Most of a prompt repeats', `A request to a document assistant: tool definitions, system prompt, examples, a long document, then the question. Of ${num(TOTAL)} tokens only the last ${fresh} are new each time.`, () => {
      seg1[LAST].tone('amber');
    });

    s.step('Request 1: compute everything', `The model processes all ${num(TOTAL)} tokens. For each one it builds internal state that every later token attends to. The same tokens in the same order always produce the same state.`, () => {
      s.show(st1, lSt1);
    });

    s.step('Write the prefix to the cache', `The state for the first ${num(PREFIX)} tokens is kept, keyed by exactly those tokens. Writing can carry an extra charge, and an entry expires if it is not used for a while.`, () => {
      cache.forEach((c) => c.set({ opacity: 1, y: Y.cache }));
      lCache.show();
    });

    s.step('Request 2 arrives', change === 'question'
      ? 'A second user asks a different question about the same document. Everything before the question is byte for byte the same as in request 1.'
      : change === 'timestamp'
        ? 'The next request is the same, except that the system prompt includes the current time, so its text now differs. Tools, examples and document are unchanged.'
        : 'The next request has the same tools, system prompt and examples, but a different document and a different question.', () => {
      s.show(seg2, lSeg2);
    });

    s.step('Match from the first token', change === 'question'
      ? `The cache is searched for the longest prefix that matches exactly. All four leading blocks match, so ${num(H)} of ${num(TOTAL)} tokens are a cache hit.`
      : change === 'timestamp'
        ? `Matching stops at the first difference, so only Tools (${H} tokens) is a hit. Examples and Document are identical text, but their state was computed after the old system prompt and cannot be reused.`
        : `Tools, System and Examples match: ${H} tokens are a hit. The document differs, so everything from there on is a miss, however similar it looks.`, () => {
      seg2.forEach((b, i) => b.set({
        tone: hit(i) ? 'green' : changed(i) ? 'amber' : 'rose',
        sub: hit(i) ? 'match' : changed(i) ? 'changed' : 'after change',
      }));
      cache.forEach((c, i) => { if (!hit(i)) c.set({ opacity: 0.3 }); });
    });

    s.step('Reuse, then compute the rest', `${num(H)} tokens of state are loaded from the cache instead of being computed. The other ${num(TOTAL - H)} are processed as usual. Less prompt to process also means the first token of the answer arrives sooner.`, () => {
      st2.forEach((b) => b.set({ opacity: 1, y: Y.st2 }));
      lSt2.show();
    });

    s.step('What each request costs', `Request 1 pays ${w}× on the ${num(PREFIX)} tokens it writes: ${num(cost1)} units against ${num(TOTAL)}. Request 2 pays ${r}× on its ${num(H)} hits${rewritten ? ` and ${w}× on ${num(rewritten)} rewritten tokens` : ''}: ${num(cost2)} against ${num(TOTAL)}.`, () => {
      costBars.show();
      hint.hide();
    });

    s.step(breakEven ? 'Break-even' : 'Caching that never pays', breakEven
      ? `If every later request looks like request 2, caching is ahead ${breakEven === 1 ? 'from the first request' : `from request ${breakEven}`}: ${num(cumYes(REQUESTS))} units after ${REQUESTS} requests against ${num(cumNo(REQUESTS))} without.`
      : `If every request changes the prefix like this, each one rewrites most of it at the write rate and reads little. After ${REQUESTS} requests: ${num(cumYes(REQUESTS))} units against ${num(cumNo(REQUESTS))} without caching.`, () => {
      cum.show();
    });

    s.step('Stable first, volatile last', 'Order the prompt by how often each part changes: fixed content at the front, per-request content at the end. One changing character near the top wastes the cache for everything behind it. The answers themselves are unchanged.', () => {
      seg1.slice(0, LAST).forEach((b) => b.glow());
      cache.forEach((c) => c.set({ opacity: 1 }));
    });
  },
};
