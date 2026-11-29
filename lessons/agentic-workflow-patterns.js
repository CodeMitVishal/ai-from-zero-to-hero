// Workflows vs agents: one pool of nodes rearranged into each orchestration pattern,
// with the number of model calls and the waiting time counted for every shape.
const SHAPES = ['single', 'chain', 'route', 'parallel', 'orch.', 'eval'];

export default {
  id: 'agentic-workflow-patterns',
  title: 'Workflows vs agents',
  tagline: 'Five ways to wire model calls together in code, and the point at which you let the model choose the path.',

  mechanism: [
    {
      h: 'Who decides the next step',
      p: [
        'Any system that makes more than one model call has to decide what happens after each call. In a workflow that decision is written in code: the calls, their order and the checks between them are fixed before the input arrives. In an agent the model decides: it runs in a loop, choosing its next action from what it has seen so far.',
        'Workflows are predictable, cheap to test and easy to debug. Agents handle tasks whose steps cannot be listed in advance, and pay for that with more calls, more latency and more ways to fail.',
      ],
    },
    {
      h: 'Five workflow patterns',
      p: [
        'Prompt chaining splits a task into a fixed sequence, each call working on the previous output, with ordinary code checking the result between steps. Routing classifies the input first and sends it to a prompt or model specialised for that kind. Parallelisation runs calls at the same time, either on independent sections of the task or on the same task several times to vote on the answer.',
        'Orchestrator-workers lets a lead model split the task at run time, hand the pieces to worker calls and combine what they return. Evaluator-optimiser pairs a generator with a critic: one call drafts, another judges against stated criteria, and the loop repeats until the draft is accepted.',
      ],
      formula: 'calls:  chain = steps    route = 2    parallel = n    orchestrator = n + 2    evaluator = 2 × rounds',
    },
    {
      h: 'Cost and waiting time',
      p: [
        'The shape of the graph fixes what you pay. Calls that depend on each other run in sequence and their latencies add up. Independent calls can run together, so n parallel calls finish in about the time of one, while still costing n calls.',
        'In chaining, routing and parallelisation the number of calls is fixed by the code. With an orchestrator, an evaluator loop or an agent it depends on the input, so each needs a cap: a maximum number of workers, rounds or steps.',
      ],
    },
    {
      h: 'Agents and multi-agent systems',
      p: [
        'An agent removes the fixed path altogether: one model, a set of tools and a loop. The most common multi-agent system is the orchestrator-workers pattern in which each worker is itself an agent with its own context window and tools, so that long explorations do not fill the lead agent\'s context.',
        'The practical advice is to start with a single call, add a workflow when one call demonstrably fails, and use an agent only when the path truly cannot be fixed in advance. Each step up must be justified by your evaluations.',
      ],
    },
  ],

  toolsNote: 'These patterns need no framework: each is a few lines of code around model calls. Frameworks add state, retries and tracing on top.',
  tools: [
    { name: 'LangGraph', kind: 'framework', note: 'You draw the pattern as a graph: nodes are functions or model calls, edges (including conditional ones) decide what runs next, and shared state is checkpointed between nodes.' },
    { name: 'OpenAI Agents SDK', kind: 'framework', note: 'Agents can hand a conversation off to another agent, which implements routing and orchestrator patterns; a runner executes the loop and records a trace.' },
    { name: 'CrewAI', kind: 'framework', note: 'Describes a system as a crew of role-playing agents with tasks, run in sequence or under a manager agent that delegates.' },
    { name: 'Microsoft AutoGen · Agent Framework', kind: 'framework', note: 'Models a system as agents that exchange messages, with built-in conversation patterns for group chat and orchestration.' },
    { name: 'LlamaIndex Workflows', kind: 'framework', note: 'Steps are functions triggered by events; emitting an event starts the next step, which expresses chains, branches and loops.' },
    { name: 'Temporal', kind: 'durable execution', note: 'Not an LLM tool: it persists the result of every step of a long-running workflow, so a process that crashes or waits for hours resumes where it stopped.' },
  ],

  pipeline: {
    stages: ['Task', 'Choose a shape', 'Model calls + code', 'Checks between steps', 'Combine results', 'Evaluate'],
    active: 1,
    note: 'Choosing the orchestration pattern is a design decision made before any prompt is tuned. It fixes cost, latency and how the system can fail.',
  },

  pitfalls: [
    'Starting with an agent. Begin with the simplest design that passes your evaluations and add structure only when it demonstrably helps.',
    'Ignoring the multiplier. Multi-agent systems multiply token cost and add failure modes: every extra model call is another chance to be wrong.',
    'Letting a framework hide the prompts. If you cannot see exactly what is sent to the model at each step, you cannot debug the system.',
    'Unbounded loops. Evaluator loops and agents need a maximum number of rounds or steps, or one hard input will run up the bill.',
  ],

  takeaways: [
    'A workflow follows a path fixed in code; an agent lets the model choose the path at run time.',
    'The five workflow patterns are chaining, routing, parallelisation, orchestrator-workers and evaluator-optimiser.',
    'The shape decides the cost: sequential calls add latency, parallel calls add cost but not waiting.',
    'Use the simplest shape that passes your evaluations.',
  ],

  sources: [
    { title: 'Anthropic: Building effective agents (2024)', url: 'https://www.anthropic.com/engineering/building-effective-agents' },
    { title: 'roadmap.sh: AI Agents roadmap', url: 'https://roadmap.sh/ai-agents' },
    { title: 'LangGraph (source and documentation)', url: 'https://github.com/langchain-ai/langgraph' },
    { title: 'OpenAI Agents SDK (source and documentation)', url: 'https://github.com/openai/openai-agents-python' },
  ],

  build(s) {
    const { u } = s;
    const N = s.slider('workers', { label: 'Parallel calls / workers (n)', min: 2, max: 4, step: 1, value: 3 });
    const R = s.slider('rounds', { label: 'Evaluator rounds', min: 1, max: 3, step: 1, value: 2 });

    // ---- what each shape costs, in model calls and in call-lengths of waiting
    const calls = [1, 3, 2, N, N + 2, 2 * R];
    const wait = [1, 3, 2, 1, 3, 2 * R];

    // ---- one pool of nodes
    const Y = 190;
    const input = s.box({ x: 120, y: Y, w: 130, h: 60, label: 'Input', tone: 'blue' });
    const output = s.box({ x: 880, y: Y, w: 130, h: 60, label: 'Output', tone: 'green' });
    const gate = s.box({ x: 430, y: Y, w: 150, h: 64, label: 'check', sub: 'plain code', tone: 'ink', opacity: 0 });
    const L = u.range(6, () => s.circle({ x: 500, y: Y, r: 38, label: 'LLM', sub: '', size: 14, tone: 'violet', opacity: 0 }));
    const kind = s.text({ x: 30, y: 30, anchor: 'start', text: '', size: 16, weight: 600, tone: 'teal' });
    const arrows = [];
    const arrow = (from, to, props = {}) => { const a = s.arrow({ from, to, opacity: 0, progress: 0, width: 2.5, ...props }); arrows.push(a); return a; };

    const A = {
      single: [arrow(input, L[0]), arrow(L[0], output)],
      chain: [arrow(input, L[0]), arrow(L[0], gate), arrow(gate, L[1]), arrow(L[1], L[2]), arrow(L[2], output)],
      route: [arrow(input, L[0]), arrow(L[0], L[1], { dashed: true }), arrow(L[0], L[2], { tone: 'amber', width: 3.5 }), arrow(L[0], L[3], { dashed: true }), arrow(L[2], output, { tone: 'amber', width: 3.5 })],
      fanOut: u.range(4, (i) => arrow(input, L[i])),
      fanIn: u.range(4, (i) => arrow(L[i], gate)),
      merged: [arrow(gate, output)],
      plan: [arrow(input, L[4])],
      delegate: u.range(4, (i) => arrow(L[4], L[i], { dashed: true })),
      report: u.range(4, (i) => arrow(L[i], L[5])),
      synth: [arrow(L[5], output)],
      evalLoop: [arrow(input, L[0]), arrow(L[0], L[1], { fromSide: 'right', toSide: 'left', bend: -46, label: 'draft' }), arrow(L[1], L[0], { fromSide: 'left', toSide: 'right', bend: -46, label: 'feedback', tone: 'rose' }), arrow(L[1], output, { label: 'accepted' })],
      agent: [arrow(input, L[0]), arrow(L[0], gate, { fromSide: 'top', toSide: 'bottom', bend: 60, label: 'tool call' }), arrow(gate, L[0], { fromSide: 'bottom', toSide: 'top', bend: 60 }), arrow(L[0], output, { label: 'done' })],
    };

    const cost = s.bars({ x: 255, y: 462, w: 450, h: 170, labels: SHAPES, values: SHAPES.map(() => 0), max: 6, digits: 0, tone: 'violet', title: 'model calls', opacity: 0 });
    const time = s.bars({ x: 745, y: 462, w: 450, h: 170, labels: SHAPES, values: SHAPES.map(() => 0), max: 6, digits: 0, tone: 'teal', title: 'waiting time, in call-lengths', opacity: 0 });

    const ladder = [
      s.box({ x: 150, y: Y, w: 220, h: 110, label: 'One model call', sub: 'try this first', size: 19, tone: 'violet', opacity: 0 }),
      s.box({ x: 500, y: Y, w: 220, h: 110, label: 'Workflow', sub: 'code fixes the path', size: 19, tone: 'teal', opacity: 0 }),
      s.box({ x: 850, y: Y, w: 220, h: 110, label: 'Agent', sub: 'the model picks the path', size: 19, tone: 'amber', opacity: 0 }),
    ];
    const step1 = s.arrow({ from: ladder[0], to: ladder[1], label: 'if it fails', opacity: 0, progress: 0, width: 2.5 });
    const step2 = s.arrow({ from: ladder[1], to: ladder[2], label: 'if no fixed path', opacity: 0, progress: 0, width: 2.5 });

    // ---- helpers
    const reset = () => {
      s.spotlight();
      s.hide(L, gate, arrows);
      arrows.forEach((a) => a.set({ progress: 0 }));
      L.forEach((c) => c.set({ tone: 'violet', glow: false, r: 38 }));
      gate.set({ w: 150, h: 64, tone: 'ink' });
      input.set({ x: 120, y: Y, opacity: 1 });
      output.set({ x: 880, y: Y, opacity: 1 });
    };
    const node = (c, x, y, label, sub, extra = {}) => c.set({ x, y, label, sub, opacity: 1, ...extra });
    const draw = (...list) => list.flat().forEach((a) => a.set({ opacity: 1, progress: 1 }));
    const reveal = (k) => {
      cost.set({ opacity: 1, values: calls.map((v, i) => (i <= k ? v : 0)), hl: k });
      time.set({ opacity: 1, values: wait.map((v, i) => (i <= k ? v : 0)), hl: k });
    };
    const workerY = u.spread(N, Y, 82);
    const workflow = () => kind.set({ text: 'WORKFLOW · the path is fixed in code', tone: 'teal' });

    // ---- steps
    s.step('One call is the baseline', 'Many tasks need only one well-prompted model call. Every pattern that follows adds calls, cost and waiting time, so each one has to earn its place.', () => {
      node(L[0], 500, Y, 'LLM', 'one prompt');
      draw(A.single);
      kind.set({ text: 'BASELINE · a single model call', tone: 'violet' });
      reveal(0);
    });

    s.step('Prompt chaining', 'Split the task into fixed steps, each call working on the previous output, with plain code checking the result in between. Three calls in a row: 3 calls, and the wait is 3 calls long.', () => {
      reset(); workflow();
      input.set({ x: 90 }); output.set({ x: 910 });
      node(L[0], 255, Y, 'LLM 1', 'outline');
      node(gate, 425, Y, 'check', 'code: all sections?');
      node(L[1], 595, Y, 'LLM 2', 'draft');
      node(L[2], 755, Y, 'LLM 3', 'translate');
      draw(A.chain);
      reveal(1);
    });

    s.step('Routing', 'A first call only classifies the input. Code then sends it to the prompt, or the model, built for that kind. A support ticket about a bug never touches the refund prompt: 2 calls per input.', () => {
      reset(); workflow();
      node(L[0], 330, Y, 'router', 'classify the ticket');
      node(L[1], 610, 80, 'LLM', 'refunds', { tone: 'muted' });
      node(L[2], 610, Y, 'LLM', 'technical', { tone: 'amber' });
      node(L[3], 610, 300, 'LLM', 'general', { tone: 'muted' });
      draw(A.route);
      reveal(2);
    });

    s.step('Parallelisation', `Run ${N} calls at the same time: on independent sections of the task, or on the same task ${N} times to vote on the answer. Code merges the results. It costs ${N} calls but takes about as long as one.`, () => {
      reset(); workflow();
      workerY.forEach((y, i) => node(L[i], 440, y, 'LLM', `section ${i + 1}`, { r: 26 }));
      node(gate, 690, Y, 'aggregate', 'code: merge or vote');
      draw(A.fanOut.slice(0, N), A.fanIn.slice(0, N), A.merged);
      reveal(3);
    });

    s.step('Orchestrator and workers', `A lead call reads the task and decides, at run time, how to split it. Workers handle the pieces in parallel and a final call combines them: 1 + ${N} + 1 = ${N + 2} calls. The subtasks are not known in advance.`, () => {
      reset(); workflow();
      input.set({ x: 90 }); output.set({ x: 910 });
      node(L[4], 255, Y, 'lead', 'plans the subtasks');
      workerY.forEach((y, i) => node(L[i], 500, y, 'worker', `subtask ${i + 1}`, { r: 26 }));
      node(L[5], 745, Y, 'lead', 'synthesises');
      draw(A.plan, A.delegate.slice(0, N), A.report.slice(0, N), A.synth);
      reveal(4);
    });

    s.step('Workers as agents', 'Give each worker its own context window and tools and this becomes a multi-agent system. Long explorations stay out of the lead\'s context, but token cost multiplies and there are more ways to fail.', () => {
      workerY.forEach((y, i) => L[i].set({ sub: 'own context + tools', tone: 'amber', glow: true }));
      kind.set({ text: 'MULTI-AGENT · orchestrator with agent workers', tone: 'amber' });
    });

    s.step('Evaluator and optimiser', `One call writes, another judges the draft against stated criteria and sends feedback until it accepts. With ${R} round${R > 1 ? 's' : ''} that is ${2 * R} calls in sequence. The loop needs a maximum number of rounds.`, () => {
      reset(); workflow();
      node(L[0], 380, Y, 'writer', 'generates');
      node(L[1], 630, Y, 'judge', 'evaluates');
      draw(A.evalLoop);
      A.evalLoop[2].set({ label: R > 1 ? `feedback × ${R - 1}` : 'feedback', opacity: R > 1 ? 1 : 0.35 });
      reveal(5);
    });

    s.step('What each shape costs', `Same model, different shapes. Parallel calls cost ${N} and wait 1; the orchestrator costs ${N + 2} and waits 3; the evaluator loop costs and waits ${2 * R}. In a workflow the code sets these numbers, or at least caps them.`, () => {
      cost.set({ hl: -1 }); time.set({ hl: -1 });
      s.spotlight(cost, time, kind);
      cost.pulse(); time.pulse();
    });

    s.step('An agent', 'Remove the fixed path. One model runs in a loop, choosing a tool, reading the result and deciding again until it is done. The number of calls is unknown in advance and is capped only by a step budget.', () => {
      reset();
      kind.set({ text: 'AGENT · the model chooses the path', tone: 'amber' });
      node(L[0], 500, 250, 'LLM', 'decides each step', { tone: 'amber' });
      node(gate, 500, 78, 'tools', 'results come back as observations', { w: 290, h: 64, tone: 'teal' });
      input.set({ y: 250 }); output.set({ y: 250 });
      draw(A.agent);
      cost.set({ hl: -1 }); time.set({ hl: -1 });
    });

    s.step('Choose the simplest that works', 'Start with one call. Move to a workflow when your evaluations show one call is not enough, and to an agent only when the steps cannot be fixed in advance. More autonomy means more cost and less predictability.', () => {
      reset();
      s.hide(input, output);
      kind.set({ text: 'Add structure only when your evaluations demand it', tone: 'ink' });
      s.show(ladder);
      step1.set({ opacity: 1, progress: 1 });
      step2.set({ opacity: 1, progress: 1 });
    });
  },
};
