// Cost, latency and routing. Part 1 prices one request; part 2 routes twelve requests
// between a small and a large model and counts what the mix costs and gets right.
// Prices and speeds are round example figures, not any provider's price list.
const LARGE = { inPrice: 3, outPrice: 15, ttft: 0.4, tps: 50 };      // $ per million tokens, seconds, tokens/second
const SMALL = { inPrice: 0.25, outPrice: 1.25, ttft: 0.2, tps: 150 };
const SYSTEM = 1200, CONTEXT = 2400, QUESTION = 60;
const INPUT = SYSTEM + CONTEXT + QUESTION;
const CACHE_RATE = 0.1;          // cached input billed at one tenth (example)
const SMALL_LIMIT = 0.6;         // the small model answers correctly only up to this true difficulty
// twelve requests: d = true difficulty, r = the router's score (its estimate of d)
const REQS = [
  { d: 0.10, r: 0.15 }, { d: 0.20, r: 0.10 }, { d: 0.25, r: 0.35 }, { d: 0.30, r: 0.22 },
  { d: 0.40, r: 0.55 }, { d: 0.45, r: 0.30 }, { d: 0.50, r: 0.45 }, { d: 0.55, r: 0.65 },
  { d: 0.70, r: 0.42 }, { d: 0.75, r: 0.80 }, { d: 0.85, r: 0.70 }, { d: 0.95, r: 0.90 },
];

const perRequest = (m, out) => (INPUT * m.inPrice + out * m.outPrice) / 1e6;   // $
const seconds = (m, out) => m.ttft + out / m.tps;
function mix(thr, out) {
  const routed = REQS.map((q) => ({ ...q, large: q.r >= thr - 1e-9 }));
  const nLarge = routed.filter((q) => q.large).length;
  const wrong = routed.filter((q) => !q.large && q.d > SMALL_LIMIT).length;
  const overpaid = routed.filter((q) => q.large && q.d <= SMALL_LIMIT).length;
  const n = REQS.length;
  return {
    routed, nLarge, nSmall: n - nLarge, wrong, overpaid,
    cost: (1000 * (nLarge * perRequest(LARGE, out) + (n - nLarge) * perRequest(SMALL, out))) / n, // $ per 1,000 requests
    correct: (100 * (n - wrong)) / n,
    latency: (nLarge * seconds(LARGE, out) + (n - nLarge) * seconds(SMALL, out)) / n,
  };
}

export default {
  id: 'cost-latency-routing',
  title: 'Cost and latency optimisation, model routing',
  tagline: 'Tokens decide the bill and the wait. Count them, then send each request to the cheapest model that can handle it.',

  mechanism: [
    {
      h: 'Where the money goes',
      p: [
        'Hosted models are billed per token, with separate prices for what the model reads (input) and what it writes (output). Output is usually priced several times higher than input. Input that the provider has already processed and cached is billed at a reduced rate.',
        'So the cost of a request is a short sum, and the first step of any optimisation is to compute it per step of your application. One long system prompt repeated on every call, or an agent loop that resends its whole history each turn, often dominates the bill. Reasoning tokens that a model produces before its answer are billed as output too.',
      ],
      formula: 'cost = input tokens × input price + cached tokens × cached price + output tokens × output price',
    },
    {
      h: 'Where the time goes',
      p: [
        'Latency has two parts. Time to first token is the wait while the model processes the prompt. After that, tokens arrive one at a time at a roughly steady rate, so total time grows in proportion to the length of the output.',
        'Streaming does not make the request finish sooner, but the user starts reading after the first token, so the perceived wait is the first part only.',
      ],
      formula: 'latency ≈ time to first token + output tokens ÷ tokens per second',
    },
    {
      h: 'The levers',
      p: [
        'Shorten what is sent: trim the system prompt, retrieve fewer and better chunks, summarise long histories. Cap what comes back with an output limit and an instruction to be brief. Put the stable part of the prompt first so it can be cached. Run independent tool calls in parallel.',
        'Work that does not need an immediate answer can go through an asynchronous batch interface, which providers commonly discount to about half price in exchange for returning results later.',
      ],
    },
    {
      h: 'Routing and cascades',
      p: [
        'Most requests are easy and a small model answers them as well as a large one, at a fraction of the price and faster. A router is a cheap classifier that looks at each request and picks the model. A cascade tries the small model first and escalates to the large one only when a check on the answer fails. Gateways add fallbacks: if a provider errors or rate-limits, the same request is retried on another.',
        'The router is itself a model with an error rate. Easy requests sent to the large model waste money, which shows up on the bill. Hard requests sent to the small model lower quality, which shows up nowhere unless you measure it.',
      ],
    },
  ],

  toolsNote: 'A gateway is a proxy that speaks one API to your code and many to providers; routing, fallbacks and budgets are rules inside it.',
  tools: [
    { name: 'LiteLLM', kind: 'gateway / SDK', note: 'Translates one OpenAI-style request format into each provider\'s API, and adds ordered fallbacks, retries and per-key spending limits.' },
    { name: 'OpenRouter', kind: 'hosted gateway', note: 'One endpoint and one account in front of many model providers, with automatic failover between providers of the same model.' },
    { name: 'Portkey', kind: 'gateway', note: 'A proxy configured with routing rules: load balancing by weight, fallbacks on error, conditional routing, plus caching of responses.' },
    { name: 'RouteLLM', kind: 'learned router', note: 'An open-source framework that trains a classifier on preference data to predict whether the strong model is needed for a query, with a threshold that sets the cost and quality trade-off.' },
    { name: 'Provider batch APIs', kind: 'asynchronous interface', note: 'Accept a file of requests, process it when capacity is free and return all results later, at a discount. Suited to evaluation runs, backfills and nightly jobs.' },
    { name: 'Prompt caching', kind: 'provider feature', note: 'The provider stores the processed form of a repeated prompt prefix and bills later reads of it at a reduced rate, which also shortens time to first token.' },
    { name: 'Helicone · Langfuse', kind: 'cost dashboards', note: 'Record tokens and model for every call and multiply by a price table, so cost can be broken down by feature, user or prompt version. Helicone has been in maintenance mode since Mintlify acquired it in March 2026.' },
  ],

  pipeline: {
    stages: ['Request', 'Router / gateway', 'Cache lookup', 'Model call', 'Stream response', 'Log tokens + cost'],
    active: 1,
    note: 'Routing sits in front of generation; the cost and latency figures it optimises come from the observability layer behind it.',
  },

  pitfalls: [
    'Optimising before measuring. Compute cost per step first; the largest item is often a repeated system prompt or an agent loop, not the model choice.',
    'Assuming a router is free quality. It is a model with an error rate: hard queries sent to a weak model lower quality silently, so evaluate the routed system end to end.',
    'Expecting batch discounts in an interactive path. Batch interfaces are asynchronous; results can take hours.',
    'Treating streaming as a speed-up. It improves perceived latency, not total time or cost.',
    'Forgetting that hidden reasoning tokens are billed as output and add to latency.',
  ],

  takeaways: [
    'Cost is tokens times price, with output usually the expensive side; latency is time to first token plus output length over speed.',
    'Shorter prompts, capped outputs, caching and batching cut cost without changing the model.',
    'Routing sends easy requests to a cheap model and hard ones to a strong model; the threshold sets the trade-off.',
    'A router must be evaluated like any model, because its quality errors do not show up on the bill.',
  ],

  sources: [
    { title: 'Chip Huyen, "AI Engineering" (2025), table of contents: ch. 9 inference optimisation, ch. 10 architecture', url: 'https://raw.githubusercontent.com/chiphuyen/aie-book/main/ToC.md' },
    { title: 'Anthropic, "Building effective agents" (2024): the routing workflow', url: 'https://www.anthropic.com/research/building-effective-agents' },
    { title: 'Ong et al., "RouteLLM: Learning to Route LLMs with Preference Data" (2024)', url: 'https://arxiv.org/abs/2406.18665' },
    { title: 'Chen, Zaharia, Zou, "FrugalGPT" (2023)', url: 'https://arxiv.org/abs/2305.05176' },
  ],

  build(s) {
    const { u } = s;
    const out = s.slider('out', { label: 'Output tokens per answer', min: 100, max: 800, step: 50, value: 300 });
    const thr = s.slider('thr', { label: 'Router threshold: large model at or above this score', min: 0, max: 1, step: 0.05, value: 0.5 });

    // ---- part 1: one request on the large model, per 1,000 requests
    const inCost = (INPUT * LARGE.inPrice) / 1000;
    const inCached = ((SYSTEM * CACHE_RATE + CONTEXT + QUESTION) * LARGE.inPrice) / 1000;
    const outCost = (out * LARGE.outPrice) / 1000;
    const gen = out / LARGE.tps;

    // ---- part 2: the routed mix
    const m = mix(thr, out);
    const allLarge = mix(0, out), allSmall = mix(1.01, out);
    const curve = u.range(21, (i) => mix(i * 0.05, out));
    const ratio = Math.round(LARGE.inPrice / SMALL.inPrice);
    const money = (v) => `$${v.toFixed(2)}`;
    const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

    const tokBars = s.bars({ x: 500, y: 270, w: 780, h: 400, horizontal: true, labels: ['system prompt', 'retrieved context', 'question', 'output'], values: [SYSTEM, CONTEXT, QUESTION, out], max: 2600, digits: 0, labelW: 152, tone: 'blue', hl: 3, hlTone: 'amber', title: 'tokens in one request' });
    const costBars = s.bars({ x: 746, y: 240, w: 468, h: 280, horizontal: true, labels: ['input', 'output'], values: [0, 0], max: Math.max(12, outCost * 1.1), digits: 2, labelW: 76, tone: 'blue', hl: 1, hlTone: 'amber', title: '$ per 1,000 requests · large model', opacity: 0 });
    const f1 = s.text({ x: 500, y: 430, text: 'cost = input tokens × input price + output tokens × output price', mono: true, size: 16, tone: 'ink', opacity: 0 });
    const latBars = s.bars({ x: 500, y: 438, w: 760, h: 150, horizontal: true, labels: ['wait for first token', 'generate the output'], values: [0, 0], max: 17, digits: 1, labelW: 184, tone: 'teal', hl: 1, hlTone: 'amber', title: 'seconds for one request · large model', opacity: 0 });
    const f2 = s.text({ x: 500, y: 530, text: 'latency ≈ time to first token + output tokens ÷ tokens per second', mono: true, size: 16, tone: 'ink', opacity: 0 });

    const pts = (fn) => REQS.map((q, i) => ({ x: q.r, y: q.d, r: 9, tone: 'blue', opacity: 1, ...fn(m.routed[i]) }));
    const zone = (o) => [
      { x0: 0, x1: thr, y0: SMALL_LIMIT, y1: 1, tone: 'rose', opacity: 0.16 * o },
      { x0: thr, x1: 1, y0: 0, y1: SMALL_LIMIT, tone: 'amber', opacity: 0.16 * o },
    ];
    const scatter = s.plot({
      x: 256, y: 290, w: 472, h: 480, xRange: [0, 1], yRange: [0, 1], xLabel: 'router score: its guess at difficulty', yLabel: 'true difficulty', title: 'twelve requests', opacity: 0,
      regions: zone(0),
      points: pts(() => ({})),
      lines: [
        { x1: 0, y1: SMALL_LIMIT, x2: 1, y2: SMALL_LIMIT, tone: 'teal', width: 2, dashed: true, opacity: 1 },
        { x1: thr, y1: 0, x2: thr, y2: 1, tone: 'violet', width: 2.5, opacity: 0 },
      ],
    });
    const cards = [
      s.box({ x: 746, y: 150, w: 452, h: 92, label: 'Small model', sub: `in $${SMALL.inPrice} · out $${SMALL.outPrice} per million · ${SMALL.tps} tok/s · right up to ${SMALL_LIMIT}`, size: 19, tone: 'teal', opacity: 0 }),
      s.box({ x: 746, y: 262, w: 452, h: 92, label: 'Large model', sub: `in $${LARGE.inPrice} · out $${LARGE.outPrice} per million · ${LARGE.tps} tok/s · right on all twelve`, size: 19, tone: 'violet', opacity: 0 }),
    ];
    const names = ['all large', 'routed', 'all small'];
    const mixCost = s.bars({ x: 746, y: 150, w: 468, h: 190, horizontal: true, labels: names, values: [0, 0, 0], max: allLarge.cost * 1.05, digits: 2, labelW: 96, tone: 'blue', hl: 1, hlTone: 'amber', title: '$ per 1,000 requests', opacity: 0 });
    const mixQual = s.bars({ x: 746, y: 356, w: 468, h: 190, horizontal: true, labels: names, values: [0, 0, 0], max: 100, digits: 0, labelW: 96, tone: 'green', hl: 1, hlTone: 'amber', title: 'answered correctly (%)', opacity: 0 });
    const tally = s.text({ x: 746, y: 494, text: '', size: 15, tone: 'ink', opacity: 0 });
    const trade = s.plot({
      x: 746, y: 252, w: 468, h: 396, xRange: [0, Math.ceil((allLarge.cost + 0.5) / 4) * 4], yRange: [50, 100], xLabel: '$ per 1,000 requests', yLabel: 'answered correctly (%)', title: 'every threshold from 0 to 1', opacity: 0,
      series: [{ points: curve.map((c) => [c.cost, c.correct]), tone: 'muted', width: 2 }],
      points: curve.map((c) => ({ x: c.cost, y: c.correct, r: 4, tone: 'muted', opacity: 1 })),
      marks: [{ x: m.cost, y: m.correct, tone: 'amber', r: 9, label: '', opacity: 1 }],
    });
    const part1 = [tokBars, costBars, f1, latBars, f2];

    s.step('Count the tokens', `One request to a support assistant: a ${SYSTEM}-token system prompt, ${CONTEXT} tokens of retrieved context, a ${QUESTION}-token question, and an answer of ${out} tokens. Everything the model reads or writes is billed by the token.`, () => {});

    s.step('Price each side', `At example prices of $${LARGE.inPrice} per million input tokens and $${LARGE.outPrice} per million output tokens, 1,000 such requests cost ${money(inCost)} for input and ${money(outCost)} for output. Each output token costs five times an input token.`, () => {
      tokBars.set({ x: 256, y: 240, w: 472, h: 280 });
      costBars.set({ opacity: 1, values: [inCost, outCost] });
      f1.show();
    });

    s.step('Cache the repeated prefix', `The system prompt is identical on every request. With prompt caching the provider reuses its processed form and bills those tokens at a fraction, in this example one tenth. Input cost falls from ${money(inCost)} to ${money(inCached)} per 1,000 requests.`, () => {
      costBars.set({ values: [inCached, outCost], labels: ['in, cached', 'output'] });
      tokBars.set({ hl: [0] });
    });

    s.step('Latency has two parts', `The wait for the first token, then generation. At an example ${LARGE.tps} tokens per second, ${out} output tokens take ${gen.toFixed(1)} s after a ${LARGE.ttft} s wait: ${(LARGE.ttft + gen).toFixed(1)} s in all. Output length drives the wait and much of the bill.`, () => {
      tokBars.set({ hl: [3], y: 176, h: 232 });
      costBars.set({ y: 176, h: 232 });
      f1.moveTo(500, 326);
      latBars.set({ opacity: 1, values: [LARGE.ttft, gen] });
      f2.show();
    });

    s.step('Two models, twelve requests', `A small model costs a ${ratio}th as much here and answers faster, but it only gets the easier requests right: the ${REQS.filter((q) => q.d <= SMALL_LIMIT).length} below the dashed line. Sending everything to the large model is safe and expensive.`, () => {
      s.hide(part1);
      scatter.show();
      s.show(cards);
    });

    s.step('A router guesses', `A router, itself a cheap classifier, scores every request before any model answers. Scores of ${thr} or more go to the large model (${m.nLarge} requests), the rest to the small one (${m.nSmall}). Its score is a guess, so it does not line up with true difficulty.`, () => {
      scatter.set({
        points: pts((q) => ({ tone: q.large ? 'violet' : 'teal' })),
        lines: [
          { x1: 0, y1: SMALL_LIMIT, x2: 1, y2: SMALL_LIMIT, tone: 'teal', width: 2, dashed: true, opacity: 1 },
          { x1: thr, y1: 0, x2: thr, y2: 1, tone: 'violet', width: 2.5, opacity: 1 },
        ],
      });
      tally.set({ opacity: 1, text: `${m.nSmall} to the small model  ·  ${m.nLarge} to the large model` });
      tally.moveTo(746, 372);
    });

    s.step('Two kinds of mistake', `Top left: ${plural(m.wrong, 'hard request', 'hard requests')} sent to the small model, answered wrongly with no error raised. Bottom right: ${plural(m.overpaid, 'easy request', 'easy requests')} sent to the large model, correct but overpaid. Moving the threshold trades one for the other.`, () => {
      scatter.set({
        regions: zone(1),
        points: pts((q) => (!q.large && q.d > SMALL_LIMIT ? { tone: 'rose', r: 11 } : q.large && q.d <= SMALL_LIMIT ? { tone: 'amber', r: 11 } : { tone: q.large ? 'violet' : 'teal' })),
      });
      tally.set({ text: `${m.wrong} wrong and unnoticed  ·  ${m.overpaid} correct but overpaid` });
    });

    s.step('What the mix costs', `Per 1,000 requests the routed mix costs ${money(m.cost)}, against ${money(allLarge.cost)} for the large model alone and ${money(allSmall.cost)} for the small one. ${m.nSmall ? `The average answer takes ${m.latency.toFixed(1)} s, not ${allLarge.latency.toFixed(1)} s.` : `The average answer still takes ${allLarge.latency.toFixed(1)} s.`}`, () => {
      s.hide(cards);
      mixCost.set({ opacity: 1, values: [allLarge.cost, m.cost, allSmall.cost] });
      tally.moveTo(746, 494);
    });

    s.step('What the mix gets right', `Quality: the routed mix answers ${m.correct.toFixed(0)}% correctly, the large model alone ${allLarge.correct.toFixed(0)}%, the small one alone ${allSmall.correct.toFixed(0)}%. The saving is on the bill. The lost answers are not, unless the routed system is evaluated.`, () => {
      mixQual.set({ opacity: 1, values: [allLarge.correct, m.correct, allSmall.correct] });
    });

    s.step('Pick a point on the curve', 'Every threshold gives one point: cost on one axis, quality on the other. The job is to find the cheapest point whose quality is acceptable, and to keep measuring it, because the router is a model too.', () => {
      s.hide(mixCost, mixQual);
      trade.show();
      tally.set({ text: `threshold ${thr}: ${money(m.cost)} per 1,000 requests, ${m.correct.toFixed(0)}% correct` });
    });
  },
};
