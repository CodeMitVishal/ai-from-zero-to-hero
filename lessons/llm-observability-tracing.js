// LLM tracing: one support request drawn as a waterfall of spans, with tokens and cost per span.
// A small explicit model turns the two controls into every duration, token count and cost on stage.
const PRICE_IN = 3, PRICE_OUT = 15;       // example prices, $ per million tokens
const SPEED = 70;                         // output tokens per second (toy figure)
const TTFT_BASE = 250, TTFT_PER_TOKEN = 0.05; // ms before the first token: fixed part + part that grows with the prompt
const QUESTION = 40, CHUNK = 250, TOOL_CALL = 45, TOOL_RESULT = 160;
const PROMPTS = {
  v7: { system: 420, answer: 160, label: 'v7: answer briefly' },
  v8: { system: 520, answer: 420, label: 'v8: explain step by step' },
};

function trace(version, k) {
  const p = PROMPTS[version];
  const in1 = p.system + QUESTION + k * CHUNK;
  const in2 = in1 + TOOL_CALL + TOOL_RESULT;
  const llm = (tin, tout) => Math.round(TTFT_BASE + TTFT_PER_TOKEN * tin + (tout / SPEED) * 1000);
  const cost = (tin, tout) => (tin * PRICE_IN + tout * PRICE_OUT) / 1e6;
  const kids = [
    { name: ' ├ guardrail.input', tone: 'muted', ms: 40 },
    { name: ' ├ retrieval.search', tone: 'blue', ms: 220 },
    { name: ' ├ llm  pick a tool', tone: 'violet', ms: llm(in1, TOOL_CALL), tin: in1, tout: TOOL_CALL, cost: cost(in1, TOOL_CALL) },
    { name: ' ├ tool  order_lookup', tone: 'teal', ms: 310 },
    { name: ' ├ llm  write answer', tone: 'violet', ms: llm(in2, p.answer), tin: in2, tout: p.answer, cost: cost(in2, p.answer) },
    { name: ' └ guardrail.output', tone: 'muted', ms: 50 },
  ];
  let at = 0;
  kids.forEach((sp) => { sp.start = at; at += sp.ms; });
  const sum = (key) => kids.reduce((a, sp) => a + (sp[key] || 0), 0);
  const root = { name: 'trace  chat request', tone: 'ink', start: 0, ms: at, tin: sum('tin'), tout: sum('tout'), cost: sum('cost') };
  return [root, ...kids];
}

export default {
  id: 'llm-observability-tracing',
  title: 'LLM observability and tracing',
  tagline: 'Record every step of every request as a tree of timed spans, so you can see what happened, what it cost and whether it was right.',

  mechanism: [
    {
      h: 'Why logs are not enough',
      p: [
        'One request to an LLM application is rarely one model call. It is a chain: check the input, search an index, call the model, run a tool, call the model again, check the output. When the answer is slow, expensive or wrong, you need to know which link was responsible.',
        'Classic application monitoring tracks latency and error rate. Those stay green when a model returns a confident wrong answer, because a wrong answer is still an HTTP 200.',
      ],
    },
    {
      h: 'Traces and spans',
      p: [
        'A trace is the record of one request. It is a tree of spans. Each span is one step, with a start time, an end time, a parent, and a set of attributes. For a model call the attributes include the model identifier, the prompt version, the input and output, token counts and any error. For a retrieval step they include the query and the documents returned.',
        'Because every span has a start and a duration, the tree can be drawn as a waterfall on a time axis, and sums roll up the tree: the cost of a request is the sum of the cost of its model spans.',
      ],
      formula: 'span cost = input tokens × input price + output tokens × output price',
    },
    {
      h: 'From traces to answers',
      p: [
        'Spans are sent to a store where they can be filtered and aggregated by any attribute: latency by prompt version, cost by customer, error rate by tool. This is what turns "the app feels slower" into "prompt v8 writes more than twice the output tokens".',
        'That only works if the attributes were recorded. A trace without the prompt version and model identifier cannot be used to attribute a regression to a change.',
      ],
    },
    {
      h: 'Scoring quality and closing the loop',
      p: [
        'To see quality, a sample of production traces is scored: by automatic graders (rules, or a model judging groundedness or relevance), by user feedback, or by human reviewers. This is online evaluation.',
        'Traces that score badly are added, with their exact inputs, to the offline eval set that gates the next release. Traces also contain user text and retrieved documents, so redaction, access control and a retention period are part of the design, not an afterthought.',
      ],
    },
  ],

  toolsNote: 'All of these store the same thing, a tree of spans with attributes. They differ in how the spans are captured and what analysis is built on top.',
  tools: [
    { name: 'OpenTelemetry GenAI conventions', kind: 'open standard', note: 'Standard attribute names for model calls, such as gen_ai.request.model, gen_ai.usage.input_tokens and gen_ai.prompt.version, so spans from any library can be read by any backend. The conventions are still marked as in development, so names can change. OpenLLMetry is a set of instrumentations that emit them.' },
    { name: 'Langfuse', kind: 'tracing platform', note: 'Open-source store and UI for traces. An SDK or decorator wraps your functions and model calls as nested spans, and scores can be attached to any trace.' },
    { name: 'LangSmith', kind: 'tracing platform', note: 'Captures runs from LangChain and LangGraph applications, or any code through its SDK, as a run tree, and lets you turn selected traces into evaluation datasets.' },
    { name: 'Arize Phoenix', kind: 'tracing and evaluation', note: 'Open-source collector and UI built on OpenTelemetry, with built-in model-graded evaluations over the stored spans.' },
    { name: 'Helicone', kind: 'proxy', note: 'Sits between your application and the model provider as an HTTP proxy and logs each request and response, so no instrumentation code is needed for the model calls themselves. In maintenance mode since Mintlify acquired it in March 2026.' },
    { name: 'Braintrust · W&B Weave', kind: 'evaluation platforms', note: 'Log traces and experiments side by side, so production traces and offline eval runs are scored with the same graders.' },
  ],

  pipeline: {
    stages: ['Request', 'Instrumented app', 'Spans emitted', 'Trace store', 'Dashboards + alerts', 'Online scoring', 'Eval set'],
    active: 3,
    note: 'Tracing is the observe stage of an LLM system. It feeds two loops: operations (latency, cost, errors) and quality (scored traces become offline eval cases).',
  },

  pitfalls: [
    'Monitoring only latency and error rate. A wrong answer returns HTTP 200; quality needs its own scores.',
    'Not recording the prompt version and model identifier on every trace. Without them a regression cannot be tied to the change that caused it.',
    'Storing raw prompts and retrieved documents without redaction or a retention policy. Traces are a copy of user data.',
    'Logging only the final model call. The failure is often earlier: a retrieval step that returned the wrong documents or a tool that returned an error the model then ignored.',
    'Scoring every trace with an expensive grader. Sample, and send the uncertain or flagged ones to people.',
  ],

  takeaways: [
    'A trace is one request; a span is one step with timing, inputs, outputs and attributes.',
    'Token counts on model spans turn directly into cost, and both roll up the tree.',
    'Model identifier and prompt version on every trace are what make regressions explainable.',
    'Scored production traces feed the offline eval set, closing the loop between observing and evaluating.',
  ],

  sources: [
    { title: 'OpenTelemetry: Semantic conventions for generative AI systems', url: 'https://github.com/open-telemetry/semantic-conventions-genai' },
    { title: 'roadmap.sh: AI Engineer roadmap (LLM observability, tracing and logging)', url: 'https://roadmap.sh/ai-engineer' },
    { title: 'Hugging Face Agents Course, bonus unit 2: AI agent observability and evaluation', url: 'https://huggingface.co/learn/agents-course/bonus-unit2/introduction' },
    { title: 'Langfuse documentation', url: 'https://langfuse.com/docs' },
  ],

  build(s) {
    const version = s.select('prompt', { label: 'Prompt version in production', options: Object.entries(PROMPTS).map(([value, p]) => ({ value, label: p.label })), value: 'v7' });
    const k = s.slider('k', { label: 'Retrieved chunks pasted into the prompt', min: 2, max: 10, step: 1, value: 4 });

    const spans = trace(version, k);
    const root = spans[0];
    const total7 = trace('v7', k)[0].ms, total8 = trace('v8', k)[0].ms;
    const slow = spans.slice(1).reduce((a, sp, i) => (sp.ms > spans[a].ms ? i + 1 : a), 1);
    const call1 = spans[3], call2 = spans[5];
    const usd = (v) => `$${(Math.round(v * 1e4 + 1e-6) / 1e4).toFixed(4)}`; // round halves up, so the displayed parts add up to the displayed total
    const sec = (ms) => (ms / 1000).toFixed(1);

    // ---- waterfall geometry
    const X0 = 252, X1 = 690, rowY = (i) => 102 + i * 40;
    const px = (ms) => (ms / root.ms) * (X1 - X0);

    const head = [
      s.text({ x: 24, y: 58, anchor: 'start', text: 'span', size: 13, mono: true, tone: 'muted' }),
      s.text({ x: X0, y: 58, anchor: 'start', text: '0 s', size: 13, mono: true, tone: 'muted' }),
      s.text({ x: X1, y: 58, anchor: 'end', text: `${sec(root.ms)} s`, size: 13, mono: true, tone: 'muted' }),
    ];
    s.arrow({ from: { x: X0, y: 76 }, to: { x: X1, y: 76 }, head: false, tone: 'muted', width: 1.5, gap: 0 });
    const tokHead = [
      s.text({ x: 826, y: 58, anchor: 'end', text: 'in tok', size: 13, mono: true, tone: 'muted', opacity: 0 }),
      s.text({ x: 894, y: 58, anchor: 'end', text: 'out tok', size: 13, mono: true, tone: 'muted', opacity: 0 }),
    ];
    const costHead = s.text({ x: 976, y: 58, anchor: 'end', text: 'cost', size: 13, mono: true, tone: 'muted', opacity: 0 });

    const rows = spans.map((sp, i) => {
      const w = Math.max(11, px(sp.ms)); // very short spans are drawn at a minimum visible width
      const hidden = i ? 0 : 1;
      return {
        sp,
        label: s.text({ x: 24, y: rowY(i), anchor: 'start', text: sp.name, size: 14, mono: true, tone: 'ink', weight: i ? 500 : 700, opacity: hidden }),
        bar: s.box({ x: X0 + px(sp.start) + w / 2, y: rowY(i), w, h: 24, radius: 6, tone: sp.tone, variant: i ? 'solid' : 'outline', opacity: hidden }),
        ms: s.number({ x: X0 + px(sp.start) + w + 8, y: rowY(i), anchor: 'start', value: sp.ms, digits: 0, suffix: ' ms', size: 13, tone: 'muted', opacity: hidden }),
        tin: s.text({ x: 826, y: rowY(i), anchor: 'end', text: sp.tin ? String(sp.tin) : '·', size: 14, mono: true, tone: sp.tin ? 'ink' : 'muted', weight: i ? 500 : 700, opacity: 0 }),
        tout: s.text({ x: 894, y: rowY(i), anchor: 'end', text: sp.tout ? String(sp.tout) : '·', size: 14, mono: true, tone: sp.tout ? 'ink' : 'muted', weight: i ? 500 : 700, opacity: 0 }),
        cost: s.text({ x: 976, y: rowY(i), anchor: 'end', text: sp.cost ? usd(sp.cost) : '·', size: 14, mono: true, tone: sp.cost ? 'ink' : 'muted', weight: i ? 500 : 700, opacity: 0 }),
      };
    });

    // ---- lower band: first the conversation itself, later attributes on the left and analysis on the right
    const ask = s.box({ x: 236, y: 466, w: 400, h: 84, label: 'User', sub: '“Where is order 4417?”', size: 18, tone: 'amber' });
    const reply = s.box({ x: 764, y: 466, w: 400, h: 84, label: 'Assistant', sub: '“Order 4417 arrives on Tuesday.”', size: 18, tone: 'green' });
    const took = s.arrow({ from: ask, to: reply, label: `${sec(root.ms)} s`, tone: 'muted', width: 2.5 });
    const attrLines = (redacted) => [
      'gen_ai.request.model       = "large-2025-06-01"',
      `gen_ai.prompt.version      = "${version}"`,
      `gen_ai.usage.input_tokens  = ${call2.tin}`,
      `gen_ai.usage.output_tokens = ${call2.tout}`,
      redacted ? 'input = "Where is order 4417? <EMAIL>"' : 'input = "Where is order 4417? jo@mail.example"',
    ];
    const attrs = s.code({ x: 236, y: 466, w: 432, size: 13, title: 'span attributes · llm write answer', lines: attrLines(false), opacity: 0 });
    const byVersion = s.bars({ x: 728, y: 466, w: 496, h: 132, horizontal: true, labels: ['v7', 'v8'], values: [0, 0], max: Math.ceil(total8 / 1000) + 1, digits: 1, labelW: 44, tone: 'violet', hlTone: 'amber', hl: version === 'v7' ? 0 : 1, title: 'seconds per request, grouped by prompt version', opacity: 0 });
    const grader = s.box({ x: 558, y: 466, w: 164, h: 78, label: 'Online grader', sub: 'scores 1 trace in 10', tone: 'ink', opacity: 0 });
    const flagged = s.box({ x: 746, y: 466, w: 176, h: 78, label: 'Flagged', sub: 'HTTP 200, not grounded', tone: 'rose', opacity: 0 });
    const evalSet = s.box({ x: 918, y: 466, w: 124, h: 78, label: 'Eval set', sub: '+1 test case', tone: 'green', opacity: 0 });
    const g1 = s.arrow({ from: grader, to: flagged, tone: 'rose', opacity: 0, progress: 0, gap: 4 });
    const g2 = s.arrow({ from: flagged, to: evalSet, tone: 'green', opacity: 0, progress: 0, gap: 4 });

    s.step('One request, one trace', `A customer asks a support assistant where order 4417 is. The whole request, from question to answer, is recorded as one trace. It took ${sec(root.ms)} seconds. On its own that says nothing about why.`, () => {
      rows[0].bar.glow();
    });

    s.step('Split it into spans', 'Each step the application takes is recorded as a span with a start and an end, nested under the request: two guardrail checks, a vector search, two model calls and a tool call. Together they form a tree.', () => {
      rows[0].bar.glow(false);
      rows.slice(1).forEach((r) => s.show(r.label, r.bar, r.ms));
    });

    s.step('See where the time goes', `On a time axis the tree becomes a waterfall. The span "${spans[slow].name.replace(/^ . /, '').replace('  ', ': ')}" takes ${spans[slow].ms} ms, ${Math.round((spans[slow].ms / root.ms) * 100)}% of the request, because the answer is generated token by token.`, () => {
      rows[slow].bar.glow();
      rows[slow].label.set({ tone: 'amber', weight: 700 });
      rows[slow].ms.set({ tone: 'amber' });
    });

    s.step('Count the tokens', `Model spans also record token counts. The first call read ${call1.tin} tokens: the system prompt, the question and ${k} retrieved chunks. The second read ${call2.tin}, because the tool call and its result were added, and wrote ${call2.tout}.`, () => {
      rows[slow].bar.glow(false);
      rows[slow].label.set({ tone: 'ink', weight: 500 });
      rows[slow].ms.set({ tone: 'muted' });
      s.show(tokHead);
      rows.forEach((r) => s.show(r.tin, r.tout));
    });

    s.step('Tokens become cost', `At example prices of $${PRICE_IN} per million input tokens and $${PRICE_OUT} per million output tokens, the two model calls cost ${usd(call1.cost)} and ${usd(call2.cost)}. The root span sums its children: ${usd(root.cost)} for this request.`, () => {
      costHead.show();
      rows.forEach((r) => r.cost.show());
      rows[0].cost.set({ tone: 'amber' });
    });

    s.step('Attributes make it searchable', 'Every span carries attributes: which model, which prompt version, how many tokens, what went in. Stored traces can then be filtered and grouped, for example every request on one prompt version that took longer than five seconds.', () => {
      rows[0].cost.set({ tone: 'ink' });
      s.hide(ask, reply, took);
      rows[5].bar.glow();
      attrs.set({ opacity: 1, hl: [0, 1] });
    });

    s.step('Attribute a regression', `Grouping traces by prompt version: v7 takes ${sec(total7)} s per request, v8 takes ${sec(total8)} s. v8 asks for step-by-step explanations, so it writes ${PROMPTS.v8.answer} output tokens where v7 wrote ${PROMPTS.v7.answer}. Without the version on each trace this would be guesswork.`, () => {
      attrs.set({ hl: [1, 3] });
      byVersion.set({ opacity: 1, values: [total7 / 1000, total8 / 1000] });
    });

    s.step('A 200 can still be wrong', 'Latency and error rate look healthy even when the answer is wrong. So a sample of traces is scored for quality by an automatic grader or a reviewer. This answer promised a delivery date that the tool result never gave: flagged.', () => {
      rows[5].bar.glow(false);
      byVersion.hide();
      attrs.set({ hl: [] });
      s.show(grader, flagged);
      g1.set({ opacity: 1, progress: 1 });
      flagged.pulse();
    });

    s.step('Close the loop', 'The flagged trace, with its exact inputs, becomes a new case in the offline eval set. The next prompt or model change has to pass it before shipping. Failures seen in production turn into regression tests.', () => {
      evalSet.show().pulse();
      g2.set({ opacity: 1, progress: 1 });
    });

    s.step('Redact before storing', 'Traces contain what users typed and what was retrieved, including personal data. Sensitive fields are masked before the span is stored, access is restricted, and old traces are deleted after a fixed retention period.', () => {
      attrs.set({ lines: attrLines(true), hl: [4] });
    });

    s.step('What a trace answers', 'One trace per request, one span per step, each with timing, tokens, cost, model and prompt version. Add quality scores and you can say what happened, where, at what cost, and whether it was right.', () => {
      attrs.set({ hl: [] });
      rows[0].bar.glow();
      rows[0].cost.set({ tone: 'amber' });
      evalSet.glow();
    });
  },
};
