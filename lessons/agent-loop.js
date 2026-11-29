// The agent loop, traced on one small task: three tool calls, four model calls.
const LOOP = [
  'messages = [system, user]',
  'for step in range(max_steps):',
  '    reply = model(messages, tools)',
  '    messages.append(reply)',
  '    if not reply.tool_calls:',
  '        return reply.text',
  '    for call in reply.tool_calls:',
  '        result = run(call)',
  '        messages.append(result)',
  'return "stopped: step limit"',
];
// The transcript the loop builds. role: who wrote the message.
const TRANSCRIPT = [
  { role: 'system', tone: 'ink', text: 'system prompt + 3 tool definitions' },
  { role: 'user', tone: 'blue', text: 'What do unpaid ACME invoices add up to?' },
  { role: 'model', tone: 'violet', text: 'tool_call: get_customer_id(name="ACME")' },
  { role: 'tool', tone: 'teal', text: 'result: {"id": 17}' },
  { role: 'model', tone: 'violet', text: 'tool_call: list_invoices(id=17, status="unpaid")' },
  { role: 'tool', tone: 'teal', text: 'result: [{"amount": 120}, {"amount": 310}]' },
  { role: 'model', tone: 'violet', text: 'tool_call: add(a=120, b=310)' },
  { role: 'tool', tone: 'teal', text: `result: ${120 + 310}` },
  { role: 'model', tone: 'green', text: `Unpaid ACME invoices total ${120 + 310}.` },
];
const MAX_STEPS = 10;

export default {
  id: 'agent-loop',
  title: 'The agent loop',
  tagline: 'An agent is a model called in a loop: it asks for a tool, reads the result, and decides what to do next.',

  mechanism: [
    {
      h: 'A while-loop around a model',
      p: [
        'A language model only produces text. It cannot look anything up, run code or change a record. An agent gets around this with a loop run by ordinary software, the harness. The harness sends the model the conversation so far plus a list of tool definitions: each tool\'s name, a description and a schema for its arguments.',
        'The model replies either with an answer or with a tool call: a structured request naming a tool and its arguments. The harness executes the call, appends the result to the conversation as a new message, and calls the model again. The loop ends when the model replies without a tool call.',
      ],
      formula: 'context → model → tool call → run tool → result appended → model → … → answer',
    },
    {
      h: 'The model has no memory between calls',
      p: [
        'Every pass through the loop is a fresh model call that receives the whole transcript again. The model "remembers" an earlier tool result only because that result is still in the list of messages. This is why the context grows on every turn, and why managing it is the main engineering problem in long-running agents.',
        'It also means the path is not scripted. After each observation the model chooses the next action from everything it has seen so far, which is what separates an agent from a fixed pipeline.',
      ],
    },
    {
      h: 'ReAct: thought, action, observation',
      p: [
        'The loop was described in 2022 as ReAct, for reasoning and acting: the model writes a thought, then an action, then reads an observation, and repeats. The original implementation asked the model to write lines such as "Action: search[query]" in plain text and parsed them out of the completion.',
        'Current models support tool calling natively: the tool call comes back as structured data, a tool name plus JSON arguments, so there is no free text to parse. The arguments usually follow the schema, but only a provider\'s strict mode guarantees it, so the harness still validates them. The loop is the same.',
      ],
    },
    {
      h: 'Budgets and compounding errors',
      p: [
        'Nothing guarantees that the loop ends. A model can call the same failing tool again and again, so a harness should set a maximum number of steps, and usually a time and cost limit as well. Some SDKs apply a step limit by default; others leave it unset until you choose one.',
        'Longer tasks are also less reliable. If each step is right with probability p and one bad step ruins the task, a task of n steps succeeds with probability pⁿ. At 95% per step, a 20-step task succeeds about 36% of the time. Better tools, shorter paths and checks along the way matter more than a cleverer loop.',
      ],
      formula: 'P(task succeeds) = pⁿ     0.95²⁰ ≈ 0.36',
    },
  ],

  toolsNote: 'Every agent framework contains this loop. They differ in what the harness adds around it: tools, state, permissions and tracing.',
  tools: [
    { name: 'Claude Agent SDK', kind: 'agent harness', note: 'The loop plus built-in tools for files, shell commands and search, permission checks before each action, and automatic context management.' },
    { name: 'OpenAI Agents SDK', kind: 'framework', note: 'A Runner executes the loop for an Agent object: it calls the model, runs the tools it asks for, handles handoffs to other agents and records a trace.' },
    { name: 'LangGraph', kind: 'framework', note: 'Expresses the loop as a graph: a model node, a tool node and an edge back, with the message list as shared state that can be checkpointed and resumed.' },
    { name: 'smolagents', kind: 'library', note: 'A small Hugging Face library whose agents can write their actions as Python code that is then executed, instead of emitting one JSON tool call at a time.' },
    { name: 'Pydantic AI', kind: 'framework', note: 'Tools are typed Python functions; arguments and final outputs are validated against Pydantic models, and validation errors are sent back to the model to retry.' },
    { name: 'Google ADK', kind: 'framework', note: 'Agent Development Kit: agent and tool abstractions around the same loop, with session state and deployment tooling.' },
  ],

  pipeline: {
    stages: ['Task', 'Assemble context', 'Model call', 'Tool call?', 'Run tool', 'Append result', 'Answer'],
    active: 3,
    note: 'The agent loop is the "act" stage of an LLM application. Stages 2 to 6 repeat until the model answers without asking for a tool, or a budget runs out.',
  },

  pitfalls: [
    'No step limit. A loop with no maximum number of steps, time or cost can run until the bill stops it.',
    'Assuming the model ran something. It only emits a request; your harness executes it, so permissions and validation belong in the harness.',
    'Ignoring compounding error. Per-step reliability that looks fine on a single call makes long tasks fail most of the time.',
    'Parsing "Action:" text out of completions when the model supports native tool calling. Structured tool calls are more reliable and easier to validate.',
    'Polishing the loop instead of the tools. The loop is ten lines; results are decided by tool design, context management and evaluation.',
  ],

  takeaways: [
    'An agent is a model in a loop: call the model, run the tools it asks for, append the results, repeat.',
    'The loop stops when the model answers without a tool call, or when a step, time or cost budget is hit.',
    'The model keeps no state between calls; the growing message list is its only memory of the task.',
    'Reliability falls as pⁿ with the number of steps, so keep paths short and verify along the way.',
  ],

  sources: [
    { title: 'Anthropic: Building effective agents (2024)', url: 'https://www.anthropic.com/engineering/building-effective-agents' },
    { title: 'Yao et al., "ReAct: Synergizing Reasoning and Acting in Language Models" (2022)', url: 'https://arxiv.org/abs/2210.03629' },
    { title: 'roadmap.sh: AI Agents roadmap (Agent loop)', url: 'https://roadmap.sh/ai-agents' },
  ],

  build(s) {
    const { u } = s;
    const p = s.slider('p', { label: 'Chance one step is right', min: 0.8, max: 0.99, step: 0.01, value: 0.95 });
    const n = s.slider('n', { label: 'Steps in the task', min: 1, max: 30, step: 1, value: 20 });
    const success = p ** n;
    const pct = (v) => `${(100 * v).toFixed(0)}%`;

    // ---- layout: the loop on the left, the transcript it builds on the right
    const code = s.code({ x: 195, y: 170, w: 350, lines: LOOP, title: 'the harness', size: 14 });
    const rowY = (i) => 46 + 56 * i;
    const row = TRANSCRIPT.map((m, i) => s.box({ x: 732, y: rowY(i), w: 496, h: 42, label: m.text, mono: true, size: 14, tone: m.tone, radius: 10, opacity: i < 2 ? 1 : 0 }));
    const tag = TRANSCRIPT.map((m, i) => s.text({ x: 476, y: rowY(i), text: m.role, anchor: 'end', size: 13, tone: 'muted', opacity: i < 2 ? 1 : 0 }));
    const tile = (x, sub, tone) => s.box({ x, y: 384, w: 110, h: 88, label: '0', sub, size: 28, tone });
    const tModel = tile(75, 'model calls', 'violet');
    const tTool = tile(195, 'tool calls', 'teal');
    const tMsgs = tile(315, 'messages', 'ink');
    const note = s.text({ x: 195, y: 484, text: 'The message list on the right is\neverything the model knows about the task.', size: 16, tone: 'muted' });
    const budget = s.box({ x: 195, y: 484, w: 350, h: 64, label: '', sub: '', size: 16, tone: 'rose', opacity: 0 });
    const plot = s.plot({
      x: 195, y: 432, w: 350, h: 226, xRange: [0, 30], yRange: [0, 1], xLabel: 'steps in the task', title: `chance every step is right: ${pct(success)}`,
      series: [{ points: u.range(31, (i) => [i, p ** i]), tone: 'rose', width: 3 }],
      lines: [{ x1: n, y1: 0, x2: n, y2: success, tone: 'amber', width: 2, dashed: true }],
      marks: [{ x: n, y: success, tone: 'amber', r: 8 }],
      opacity: 0,
    });

    const state = (rows, hl, calls, tools) => {
      row.forEach((r, i) => r.set({ opacity: i < rows ? 1 : 0 }));
      tag.forEach((t, i) => t.set({ opacity: i < rows ? 1 : 0 }));
      code.set({ hl });
      tModel.set({ label: String(calls) });
      tTool.set({ label: String(tools) });
      tMsgs.set({ label: String(rows) });
    };

    // ---- steps
    s.step('A model, some tools, a goal', 'The harness starts a list of messages: a system prompt with the definitions of three tools, and the user\'s question. The model cannot answer from memory; the numbers live in a billing system.', () => {
      state(2, [0], 0, 0);
    });

    s.step('Call the model', 'The harness sends the messages and the tool definitions. The model cannot run anything. It replies with a structured request: call get_customer_id with name "ACME".', () => {
      state(3, [2, 3], 1, 0);
      row[2].pulse();
    });

    s.step('The harness runs the tool', 'The reply contains a tool call, so the harness executes it. This is ordinary code calling a real system. The result, customer id 17, is appended to the messages as an observation.', () => {
      state(4, [6, 7, 8], 1, 1);
      row[3].pulse();
    });

    s.step('Go round again', 'Back to the top of the loop. All 4 messages are sent again: the model keeps nothing between calls, so the list is its only memory. Knowing the id, it asks for the unpaid invoices.', () => {
      state(5, [1, 2, 3], 2, 1);
      row[4].pulse();
    });

    s.step('Observe', 'The harness runs list_invoices and appends what came back: two unpaid invoices, for 120 and 310. Each observation makes the context longer.', () => {
      state(6, [6, 7, 8], 2, 2);
      row[5].pulse();
    });

    s.step('Act on what it saw', 'The third model call reads the amounts in the last observation and asks a tool to add them. No one scripted this path: after every observation the model chooses the next action itself.', () => {
      state(7, [1, 2, 3], 3, 2);
      row[6].pulse();
    });

    s.step('One more observation', `The harness runs add and appends the result, ${120 + 310}. Three tool calls so far, each one requested by the model and executed by the harness.`, () => {
      state(8, [6, 7, 8], 3, 3);
      row[7].pulse();
    });

    s.step('No tool call: stop', `The fourth reply contains text and no tool call. That is the exit condition: the loop returns the answer. Four model calls, three tool calls, ${TRANSCRIPT.length} messages.`, () => {
      state(9, [4, 5], 4, 3);
      row[8].pulse();
    });

    s.step('Always set a budget', `Nothing forces a model to stop asking for tools. The harness caps the loop: here ${MAX_STEPS} steps, of which this task used 4. A harness should also cap time and cost, and report clearly when a cap is hit.`, () => {
      code.set({ hl: [1, 9] });
      note.hide();
      budget.set({ opacity: 1, label: `step budget: 4 of ${MAX_STEPS} used`, sub: 'when it runs out, stop and say so' });
      budget.pulse();
    });

    s.step('Thought, action, observation', 'This pattern is called ReAct: reason, act, observe, repeat. Early versions parsed "Action:" lines out of plain text. Current models return tool calls as structured data, but the loop is the same.', () => {
      code.set({ hl: [] });
      TRANSCRIPT.forEach((m, i) => {
        if (i < 2) return;
        const last = i === TRANSCRIPT.length - 1;
        tag[i].set({ text: last ? 'Answer' : m.role === 'model' ? 'Thought, Action' : 'Observation', tone: last ? 'green' : m.role === 'model' ? 'violet' : 'teal', weight: 600 });
      });
    });

    s.step('Errors compound', `If each step is right ${pct(p)} of the time and one bad step ruins the task, ${n} step${n > 1 ? 's' : ''} succeed${n > 1 ? '' : 's'} ${p.toFixed(2)}${n > 1 ? ` to the power ${n}` : ''} = ${pct(success)} of the time. Long tasks need very reliable steps, or checks along the way.`, () => {
      s.hide(tModel, tTool, tMsgs, budget);
      plot.show();
      s.spotlight(plot);
    });

    s.step('A model plus a harness', 'An agent is a model plus a harness: the loop, the tools, context management and permissions. The loop is ten lines. The engineering is in the tools, the context and the evaluation.', () => {
      s.spotlight();
      code.set({ hl: [1, 2, 6, 7, 8] });
      code.pulse();
    });
  },
};
