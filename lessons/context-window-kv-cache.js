// Context window and KV cache: an 8-token window, a grid of query-key comparisons,
// and a count of the work with and without caching. All counts are computed.
const TOK = ['the', 'cat', 'sat', 'on', 'the', 'mat', 'and', 'slept'];
const N = TOK.length; // the toy model's context window
// Example configuration for the memory arithmetic, similar to a 7-billion-parameter model.
const CFG = { layers: 32, kvHeads: 32, headDim: 128, bytes: 2 };
const LENGTHS = [4096, 8192, 32768, 131072];

export default {
  id: 'context-window-kv-cache',
  title: 'Context window and the KV cache',
  tagline: 'The window is everything the model can see at once. The cache is why each new token does not cost a full re-read of it.',

  mechanism: [
    {
      h: 'The context window',
      p: [
        'A model attends over a bounded number of tokens: its context window. The limit covers everything in the sequence, so the system prompt, the conversation, retrieved documents and the answer being generated all share one budget. Whatever does not fit is simply not visible to the model.',
        'The limit comes from how the model was trained and from cost: attention compares every token with every earlier token, so compute and memory rise steeply with length.',
      ],
      formula: 'prompt tokens + output tokens ≤ context window',
    },
    {
      h: 'Why past work can be reused',
      p: [
        'Generation runs the model once per output token. Done naively, every step would process the whole sequence again. But a decoder uses a causal mask: a token can only attend to tokens before it. Adding a new token at the end therefore cannot change anything computed for the earlier ones.',
        'In particular the key and value vectors of every earlier token, in every layer, stay exactly the same. The KV cache stores them. At each step only the newest token is run through the model: it computes its own query, key and value, attends to the cached keys and values, and appends its own to the cache.',
      ],
      formula: 'per new token:  one row of attention against the cache,  not a full n × n recomputation',
    },
    {
      h: 'Prefill and decode',
      p: [
        'This splits inference into two phases with different speeds. Prefill processes all prompt tokens together in one parallel pass and fills the cache; it determines the time to first token. Decode then emits one token per step, each a small pass against the cache; it determines tokens per second.',
        'That is why a long prompt costs relatively little time per token while a long answer costs a lot.',
      ],
    },
    {
      h: 'The price is memory',
      p: [
        'The cache holds two vectors per token for every layer and every key/value head, so it grows linearly with sequence length. On a serving GPU this memory, multiplied by the number of concurrent users, is often what limits how many requests can run at once.',
        'Providers apply the same idea across requests as prompt caching: the computed state for an identical prompt prefix is kept for a short time, so a later request that starts with the same tokens skips most of its prefill.',
      ],
      formula: 'cache bytes ≈ 2 × layers × KV heads × head dim × tokens × bytes per number',
    },
  ],

  toolsNote: 'Every serious inference stack keeps a KV cache. Where they differ is how they allocate, share and evict it.',
  tools: [
    { name: 'Hugging Face Transformers', kind: 'library', note: 'generate() keeps a KV cache by default (use_cache=True): each step returns a cache object holding the per-layer key and value tensors and feeds it back in, so only the new token is computed.' },
    { name: 'llama.cpp', kind: 'runtime', note: 'Keeps the KV cache in a fixed context buffer sized by the context-length setting, can shift old tokens out when it fills, and can save a prompt\'s cache to disk for reuse.' },
    { name: 'vLLM', kind: 'server', note: 'PagedAttention stores the cache in fixed-size blocks handed out on demand, like virtual memory pages, so many sequences of different lengths share GPU memory with little waste.' },
    { name: 'TensorRT-LLM', kind: 'runtime', note: 'NVIDIA\'s optimised runtime: compiled attention kernels with KV-cache management and reuse across requests that share a prefix.' },
    { name: 'Provider prompt caching', kind: 'API', note: 'Hosted APIs let a long, stable prefix (system prompt, tools, documents) be cached between calls. Cached input tokens are billed at a reduced rate and processed faster.' },
  ],

  pipeline: {
    stages: ['Assemble prompt', 'Fit the window', 'Prefill (fills cache)', 'Decode step (reads cache)', 'Append token', 'Stop or window full'],
    active: 3,
    note: 'The window constrains what can be assembled into a request; the cache is what makes the decode loop affordable. The window size is fixed when the model is trained; the cache exists only at inference.',
  },

  pitfalls: [
    'The window is shared by input and output. A prompt that nearly fills it leaves almost no room for the answer.',
    'A bigger window is not better recall. Models use information in a long context less reliably, especially material buried in the middle, so more context can lower answer quality.',
    'The KV cache is not free: its memory grows with every token kept, per sequence. Long contexts reduce how many requests a GPU can serve at once.',
    'Prompt caching only helps when the prefix is identical from the first token. A timestamp or user name at the top of the prompt defeats it; put stable content first.',
    'The cache changes speed, not results. With or without it, the model computes the same output.',
  ],

  takeaways: [
    'The context window is the maximum number of tokens, prompt plus output, the model can attend over.',
    'Under a causal mask the keys and values of earlier tokens never change, so they are stored and reused: the KV cache.',
    'Prefill handles the prompt in one parallel pass and sets time to first token; decode produces one token per step and sets tokens per second.',
    'Cache memory grows linearly with sequence length and is a main limit on serving capacity.',
  ],

  sources: [
    { title: 'Kwon et al., "Efficient Memory Management for Large Language Model Serving with PagedAttention" (vLLM, 2023)', url: 'https://arxiv.org/abs/2309.06180' },
    { title: 'Stanford CS336: Language Modeling from Scratch (Spring 2025), inference lecture', url: 'https://cs336.stanford.edu/spring2025/' },
    { title: 'Hugging Face Transformers docs: Cache strategies', url: 'https://huggingface.co/docs/transformers/kv_cache' },
    { title: 'Anthropic docs: Prompt caching', url: 'https://platform.claude.com/docs/en/build-with-claude/prompt-caching' },
    { title: 'Liu et al., "Lost in the Middle: How Language Models Use Long Contexts" (2023)', url: 'https://arxiv.org/abs/2307.03172' },
  ],

  build(s) {
    const { u } = s;
    const P = s.slider('prompt', { label: 'Prompt length (tokens)', min: 2, max: 5, step: 1, value: 3 });
    const ctx = Number(s.select('ctx', { label: 'Sequence length for the memory estimate', options: LENGTHS.map((v) => ({ value: String(v), label: `${v.toLocaleString('en-GB')} tokens` })), value: '8192' }));

    // ---- count the work, pass by pass
    const G = N - P;                                   // output tokens that fit
    const len = u.range(G, (k) => P + k);              // tokens fed in pass k
    const tri = (n) => (n * (n + 1)) / 2;
    const naive = len.map(tri);                        // recompute every row
    const cached = len.map((n, k) => (k === 0 ? tri(P) : n)); // prefill once, then one row per pass
    const cum = (a) => { let c = 0; return a.map((v) => (c += v)); };
    const cumNaive = cum(naive), cumCached = cum(cached);
    const totalNaive = cumNaive[G - 1], totalCached = cumCached[G - 1];
    const perTokenBytes = 2 * CFG.layers * CFG.kvHeads * CFG.headDim * CFG.bytes;
    const gib = (t) => (t * perTokenBytes) / 2 ** 30;
    const nf = (v) => v.toLocaleString('en-GB');

    // grid of query-key comparisons: 1 = computed in this pass, 0.32 = reused from the cache
    const grid = (fn) => u.range(N, (i) => u.range(N, (j) => (j <= i ? fn(i) : 0)));
    const gPrefill = grid((i) => (i < P ? 1 : 0));
    const gNaive = (k) => grid((i) => (i < len[k] ? 1 : 0));
    const gCache = (k) => grid((i) => (i < len[k] - 1 ? 0.32 : i === len[k] - 1 ? 1 : 0));

    // ---- layout
    const slotX = (i) => 136 + i * 104;
    const span = (a, b) => ({ x: (slotX(a) + slotX(b)) / 2, w: (b - a) * 104 + 112 });
    const winF = s.frame({ ...span(0, N - 1), y: 61, h: 86, label: `context window · ${N} tokens`, tone: 'muted' });
    const preF = s.frame({ ...span(0, P - 1), y: 61, h: 86, label: 'prefill', tone: 'blue', opacity: 0 });
    const decF = s.frame({ ...span(P, N - 1), y: 61, h: 86, label: 'decode', tone: 'amber', opacity: 0 });
    const slots = TOK.map((t, i) => s.box({ x: slotX(i), y: 72, w: 96, h: 42, label: i < P ? t : '', mono: true, size: 17, radius: 21, tone: i < P ? 'blue' : 'muted', variant: i < P ? 'soft' : 'outline' }));
    const preT = s.text({ x: 84, y: 124, anchor: 'start', text: 'one parallel pass · sets time to first token', size: 15, tone: 'blue', opacity: 0 });
    const decT = s.text({ x: 916, y: 124, anchor: 'end', text: 'one pass per token · sets tokens per second', size: 15, tone: 'amber', opacity: 0 });
    const big = s.text({ x: 500, y: 330, text: `${N} slots.\nThe prompt and the answer both have to fit.`, size: 25, tone: 'muted' });
    const budget = s.text({ x: 500, y: 330, text: `prompt ${P}  +  output up to ${G}  =  ${N}`, size: 30, mono: true, weight: 700, tone: 'ink', opacity: 0 });

    const gridM = s.matrix({ x: 262, y: 352, cell: 38, gap: 4, values: gPrefill, range: [0, 1], tone: 'violet', rowLabels: TOK, title: 'row = token asking · column = token read', opacity: 0 });
    const RX = 735;
    const work = s.bars({ x: RX, y: 262, w: 470, h: 176, horizontal: true, labels: ['recompute all', 'with KV cache'], values: [tri(P), tri(P)], max: tri(N - 1), digits: 0, labelW: 124, tone: 'rose', hl: 1, hlTone: 'green', title: 'query-key comparisons in this pass', opacity: 0 });
    const stored = s.number({ x: RX, y: 400, value: 0, digits: 0, prefix: 'keys and values stored for ', suffix: ' tokens', size: 19, tone: 'violet', opacity: 0 });
    const passT = s.text({ x: RX, y: 440, text: '', size: 17, tone: 'muted', opacity: 0 });
    const plot = s.plot({
      x: RX, y: 312, w: 470, h: 290, xRange: [0, G], yRange: [0, totalNaive * 1.1], xLabel: 'passes through the model', title: 'total query-key comparisons',
      series: [
        { points: [[0, 0], ...cumNaive.map((v, k) => [k + 1, v])], tone: 'rose', width: 3 },
        { points: [[0, 0], ...cumCached.map((v, k) => [k + 1, v])], tone: 'green', width: 3 },
      ],
      points: [...cumNaive.map((v, k) => ({ x: k + 1, y: v, tone: 'rose', r: 5 })), ...cumCached.map((v, k) => ({ x: k + 1, y: v, tone: 'green', r: 5 }))],
      opacity: 0,
    });
    const totN = s.text({ x: RX, y: 484, text: `recompute everything: ${totalNaive} comparisons`, size: 18, mono: true, tone: 'rose', opacity: 0 });
    const totC = s.text({ x: RX, y: 514, text: `with the KV cache: ${totalCached} comparisons`, size: 18, mono: true, tone: 'green', opacity: 0 });
    const mem = s.bars({ x: RX, y: 272, w: 470, h: 230, horizontal: true, labels: LENGTHS.map((v) => `${nf(v)} tok`), values: LENGTHS.map(gib), max: gib(LENGTHS[LENGTHS.length - 1]), digits: 0, labelW: 112, tone: 'violet', hl: LENGTHS.indexOf(ctx), title: 'KV cache for one sequence, in GiB', opacity: 0 });
    const memT = s.text({ x: RX, y: 448, text: `2 × ${CFG.layers} layers × ${CFG.kvHeads} heads × ${CFG.headDim} dims × ${CFG.bytes} bytes\n= ${nf(perTokenBytes)} bytes = ${perTokenBytes / 2 ** 20} MiB per token\n${nf(ctx)} tokens → ${gib(ctx)} GiB`, size: 17, mono: true, tone: 'ink', opacity: 0 });

    // prompt caching view
    const reqA = s.text({ x: 60, y: 226, anchor: 'start', text: 'request 1', size: 17, mono: true, tone: 'muted', opacity: 0 });
    const reqB = s.text({ x: 60, y: 346, anchor: 'start', text: 'request 2', size: 17, mono: true, tone: 'muted', opacity: 0 });
    const a1 = s.box({ x: 410, y: 226, w: 460, h: 64, label: 'system prompt + documents', sub: 'prefilled, state kept', tone: 'blue', size: 18, opacity: 0 });
    const a2 = s.box({ x: 760, y: 226, w: 200, h: 64, label: 'question A', sub: 'prefilled', tone: 'amber', size: 18, opacity: 0 });
    const b1 = s.box({ x: 410, y: 346, w: 460, h: 64, label: 'same prefix, token for token', sub: 'cache hit: not recomputed', tone: 'green', size: 18, opacity: 0 });
    const b2 = s.box({ x: 760, y: 346, w: 200, h: 64, label: 'question B', sub: 'only this is prefilled', tone: 'amber', size: 18, opacity: 0 });
    const pcA = s.arrow({ from: a1, to: b1, tone: 'green', dashed: true, label: 'reused', opacity: 0, progress: 0 });
    const pcT = s.text({ x: 500, y: 456, text: 'The match has to be exact from the very first token.\nChange anything early and everything after it is computed again.', size: 20, tone: 'ink', opacity: 0 });
    const pc = [reqA, reqB, a1, a2, b1, b2, pcT];

    const fill = (count) => slots.forEach((b, i) => { if (i >= P) b.set(i < count ? { label: TOK[i], tone: 'amber', variant: 'soft' } : { label: '', tone: 'amber', variant: 'outline' }); });
    const q = (t) => `“${t}”`;
    const k2 = Math.min(2, G - 1);

    s.step('A fixed-size window', `A model can attend over a fixed maximum number of tokens at once: its context window. This toy model's window is ${N} tokens. Real windows are far larger, but the rule is the same.`, () => {});

    s.step('Input and output share it', `The window has to hold the prompt and everything generated after it. A ${P}-token prompt leaves room for ${G} output tokens. A longer prompt leaves less, and nothing more can be produced once the window is full.`, () => {
      big.hide();
      budget.show();
      fill(P);
    });

    s.step('Prefill: read the prompt', `The prompt is processed in one parallel pass. Each prompt token computes a query, a key and a value and attends to itself and the tokens before it: ${tri(P)} comparisons. The pass ends by producing the first output token, ${q(TOK[P])}.`, () => {
      budget.hide();
      gridM.show();
      fill(P + 1);
      slots[P].pulse();
      work.set({ opacity: 1, values: [tri(P), tri(P)] });
      stored.set({ opacity: 1, value: P });
      passT.set({ opacity: 1, text: `pass 1: all ${P} prompt tokens at once` });
    });

    s.step('The naive next step', `To get the next token the simple way, run the whole sequence again. All ${len[1]} tokens redo all their comparisons, ${naive[1]} in total, although only the last row is new.`, () => {
      gridM.set({ values: gNaive(1), title: 'bright = computed now' });
      fill(P + 2);
      work.set({ values: [naive[1], 0], hl: 0, hlTone: 'rose' });
      stored.set({ value: 0 });
      passT.set({ text: `pass 2, no cache: all ${len[1]} tokens again` });
    });

    s.step('Old keys and values never change', `With a causal mask, earlier tokens cannot see later ones, so their keys and values are exactly what they were. Keep them: that is the KV cache. Only ${q(TOK[P])} is run, attending to the stored rows: ${cached[1]} comparisons instead of ${naive[1]}.`, () => {
      gridM.set({ values: gCache(1), title: 'bright = computed now · pale = from the cache' });
      work.set({ values: [naive[1], cached[1]], hl: 1, hlTone: 'green' });
      stored.set({ value: len[1] });
      passT.set({ text: `pass 2, with cache: only the newest token` });
    });

    s.step('One row per new token', `Every decode step is now the same small job: run the newest token, attend to the cache, add its own key and value to the cache. This pass costs ${cached[k2]} comparisons; recomputing everything would cost ${naive[k2]}.`, () => {
      gridM.set({ values: gCache(k2) });
      fill(P + k2 + 1);
      slots[Math.min(P + k2, N - 1)].pulse();
      work.set({ values: [naive[k2], cached[k2]] });
      stored.set({ value: len[k2] });
      passT.set({ text: `pass ${k2 + 1}, with cache: only the newest token` });
    });

    s.step('Until the window is full', `Filling the window took ${G} passes. Recomputing everything each time costs ${totalNaive} comparisons; with the cache it is ${totalCached}. The gap widens quickly as sequences get longer. Every slot is now used, so generation has to stop.`, () => {
      gridM.set({ values: gCache(G - 1) });
      fill(N);
      s.hide(work, stored, passT);
      s.show(plot, totN, totC);
    });

    s.step('The cache costs memory', `The cache holds a key and a value for every token, in every layer and head. For a model with ${CFG.layers} layers and ${CFG.kvHeads} heads of ${CFG.headDim} dimensions in 16-bit numbers, that is ${perTokenBytes / 2 ** 20} MiB per token: ${gib(ctx)} GiB at ${nf(ctx)} tokens, for each sequence being served.`, () => {
      s.hide(plot, totN, totC);
      s.show(mem, memT);
    });

    s.step('Two phases, two speeds', 'Serving has two phases. Prefill processes the whole prompt in parallel and fills the cache, which sets the time to first token. Decode then produces one token per pass, which sets tokens per second.', () => {
      winF.hide();
      s.show(preF, decF, preT, decT);
    });

    s.step('Prompt caching reuses a prefix', 'Providers offer the same idea across requests as prompt caching. The computed state for an identical prompt prefix is kept for a while, so a later request only pays full price for what comes after it. Put stable content first.', () => {
      s.hide(gridM, mem, memT);
      s.show(pc);
      pcA.set({ opacity: 1, progress: 1 });
    });

    s.step('See the window, reuse the past', 'The context window caps prompt plus output. The KV cache makes each new token cost one row of attention instead of a full re-read, and pays for it with memory that grows with every token kept.', () => {
      s.hide(pc, pcA);
      s.show(gridM, plot, totN, totC);
    });
  },
};
