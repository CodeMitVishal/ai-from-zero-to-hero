// Human-in-the-loop routing for a refund agent. Twelve proposed refunds, each with the
// model's confidence, the amount at stake and (known only afterwards) whether it was right.
// A policy in code decides which run alone and which wait for a person.
const ACTIONS = [
  { conf: 0.97, amt: 20, ok: true, cat: 'damaged item' },
  { conf: 0.95, amt: 45, ok: true, cat: 'damaged item' },
  { conf: 0.93, amt: 320, ok: false, fix: 'edit', cat: 'duplicate charge' },
  { conf: 0.91, amt: 80, ok: true, cat: 'damaged item' },
  { conf: 0.88, amt: 240, ok: true, cat: 'late delivery' },
  { conf: 0.86, amt: 30, ok: true, cat: 'damaged item' },
  { conf: 0.82, amt: 110, ok: false, fix: 'reject', cat: 'late delivery' },
  { conf: 0.78, amt: 60, ok: true, cat: 'late delivery' },
  { conf: 0.72, amt: 180, ok: false, fix: 'edit', cat: 'duplicate charge' },
  { conf: 0.68, amt: 35, ok: true, cat: 'late delivery' },
  { conf: 0.61, amt: 90, ok: false, fix: 'reject', cat: 'duplicate charge' },
  { conf: 0.55, amt: 280, ok: true, cat: 'duplicate charge' },
];
const CATS = ['damaged item', 'late delivery', 'duplicate charge'];
const LIMIT = 150;          // refunds above this always go to a person (when the rule is on)
const REVIEW_MIN = 3;       // example: minutes a reviewer spends per held action
const EXAMPLE = 3;          // the action shown on the card
const WIDEN_AT = 95;        // example bar: measured accuracy needed before a category runs alone

export default {
  id: 'human-in-the-loop',
  title: 'Human-in-the-loop design',
  tagline: 'Let low-risk actions run, pause the rest for a person, and turn every review into data that earns more autonomy.',

  mechanism: [
    {
      h: 'Where a person belongs in the flow',
      p: [
        'An agent that only writes text can be wrong cheaply. An agent that issues refunds, sends emails or changes records can be wrong expensively, and some of those actions cannot be undone. Human-in-the-loop design inserts a decision point between "the agent proposes" and "the action happens".',
        'The aim is not to have a person check everything. It is to spend human attention where an error would cost the most or where the system is least sure, and to let the rest flow.',
      ],
    },
    {
      h: 'A policy routes each proposed action',
      p: [
        'For every proposed action the system has two kinds of signal: how risky the action is (amount, reversibility, who is affected) and how confident the system is. A policy written in ordinary code combines them. Low-risk, high-confidence actions execute automatically. Everything else is paused and placed in a review queue together with the evidence the reviewer needs.',
        'Confidence alone is not enough, because models are sometimes confidently wrong. That is why the policy also has hard rules that ignore confidence, such as "any refund above a limit goes to a person".',
      ],
      formula: 'auto-execute  if  confidence ≥ τ  and  amount ≤ limit      otherwise  pause and queue for review',
    },
    {
      h: 'Pausing needs durable state',
      p: [
        'A reviewer may take minutes or days. The agent\'s progress, including the conversation, the tool results so far and the proposed action, has to be written to storage so the process can stop and later resume exactly where it was. A loop held in memory cannot wait that long and loses everything on a restart.',
        'The reviewer then approves, edits or rejects. Approve and edit resume the flow from the saved state with the final action. Reject ends it or sends it back with a reason.',
      ],
    },
    {
      h: 'Reviews are data, and autonomy is earned',
      p: [
        'Every decision is logged in structured form: what was proposed, what the reviewer did, and what they changed. Edits are the most valuable records, because they show the right answer for a case the system got wrong. They feed the evaluation set and later tuning.',
        'The same log measures accuracy per category of action. When a category has been right often enough over enough cases, its threshold is relaxed and it starts to run alone. Autonomy widens one category at a time, on evidence.',
      ],
    },
  ],

  toolsNote: 'The hard part is not the approve button. It is stopping a running agent, keeping its state safe and continuing later. These tools provide that.',
  tools: [
    { name: 'LangGraph interrupts + checkpointers', kind: 'agent framework', note: 'A node can call interrupt to stop the graph and surface a question. A checkpointer has already saved the graph state to a database, so the run can be resumed later with the reviewer\'s answer.' },
    { name: 'Temporal', kind: 'durable workflows', note: 'Workflow code can wait for a signal, such as an approval, for as long as needed. The platform records each step in an event history and rebuilds the workflow from it after a crash or restart.' },
    { name: 'OpenAI Agents SDK · Claude Agent SDK', kind: 'agent SDK', note: 'Both provide a point before a tool call runs where your code, or a person, can allow or deny it. That is the hook to attach a risk policy to.' },
    { name: 'MCP elicitation', kind: 'protocol feature', note: 'Part of the Model Context Protocol: a server can ask the client to collect input or a confirmation from the user in the middle of an operation, instead of guessing.' },
    { name: 'Label Studio · Argilla', kind: 'review queue', note: 'Interfaces for showing items to reviewers and recording their decisions and corrections in a structured form that can be exported as labelled data.' },
  ],

  pipeline: {
    stages: ['Agent proposes action', 'Policy scores risk', 'Auto-execute or pause', 'Review queue', 'Approve · edit · reject', 'Resume from saved state', 'Log decision'],
    active: 2,
    note: 'The routing decision sits between the model\'s proposal and any tool that changes the world. The log at the end feeds evaluation and decides when a category may run alone.',
  },

  pitfalls: [
    'Asking for approval on everything. Reviewers stop reading and click approve, which gives the look of oversight without the effect. Reserve review for irreversible or high-impact actions.',
    'Routing on model confidence alone. A confident wrong answer goes straight through. Add rules that depend on the action itself, such as amount or reversibility.',
    'Pausing without durable state. If the run lives only in memory, a restart or a timeout loses it while the reviewer is still thinking.',
    'Throwing away what reviewers change. An edit is a labelled example of the correct behaviour. Capture it in structured form, not as free text in a chat.',
  ],

  takeaways: [
    'Put the human decision between the proposal and the action, and decide by risk and confidence which actions need it.',
    'The routing policy is code with hard rules, not an instruction in the prompt.',
    'Pausing for a person requires saved state so the flow can resume later.',
    'Log every approval, edit and rejection, and widen autonomy category by category as measured accuracy allows.',
  ],

  sources: [
    { title: 'Anthropic, "Building effective agents" (2024)', url: 'https://www.anthropic.com/research/building-effective-agents' },
    { title: 'Model Context Protocol: Architecture overview (elicitation)', url: 'https://modelcontextprotocol.io/docs/learn/architecture' },
    { title: 'Temporal documentation: Workflows', url: 'https://docs.temporal.io/workflows' },
    { title: 'roadmap.sh: AI Agents roadmap', url: 'https://roadmap.sh/ai-agents' },
  ],

  build(s) {
    const { u } = s;
    const tau = s.slider('tau', { label: 'Confidence threshold τ', min: 0.5, max: 1, step: 0.05, value: 0.85 });
    const limitOn = s.toggle('limit', { label: `Always review refunds over £${LIMIT}`, value: true });

    // ---- the real routing
    const isAuto = (a, t) => Math.round(a.conf * 100) >= Math.round(t * 100) && (!limitOn || a.amt <= LIMIT);
    const route = (t) => {
      const auto = ACTIONS.filter((a) => isAuto(a, t));
      const wrong = auto.filter((a) => !a.ok);
      return { nAuto: auto.length, nRev: ACTIONS.length - auto.length, nWrong: wrong.length, lost: u.sum(wrong.map((a) => a.amt)) };
    };
    const now = route(tau);
    const auto = ACTIONS.map((a) => isAuto(a, tau));
    const held = ACTIONS.filter((a, i) => !auto[i]);
    const approve = held.filter((a) => a.ok).length;
    const edit = held.filter((a) => a.fix === 'edit').length;
    const reject = held.filter((a) => a.fix === 'reject').length;
    const minutes = held.length * REVIEW_MIN;
    const TAUS = u.range(11, (i) => 0.5 + i * 0.05);
    const sweep = TAUS.map(route);
    const catAcc = CATS.map((c) => { const rows = ACTIONS.filter((a) => a.cat === c); return Math.round((100 * rows.filter((a) => a.ok).length) / rows.length); });
    const widen = CATS.filter((c, i) => catAcc[i] >= WIDEN_AT);
    const ex = ACTIONS[EXAMPLE];
    const tauStr = tau.toFixed(2);
    const rule = limitOn ? `confidence ≥ ${tauStr} and amount ≤ £${LIMIT}` : `confidence ≥ ${tauStr}`;

    // ---- left: every proposed action as a point (confidence, amount)
    const YMAX = 360;
    const zoneTop = limitOn ? LIMIT : YMAX;
    const zoneMid = Math.min((tau + 1) / 2, 0.955);
    const waitAt = limitOn ? (tau >= 0.75 ? 0.62 : 0.88) : tau >= 0.65 ? (0.5 + tau) / 2 : 0; // where the "waits" label has room
    const pl = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`;
    const pts = (fn) => ACTIONS.map((a, i) => ({ x: a.conf, y: a.amt, tone: 'blue', r: 7, opacity: 1, ...fn(a, i) }));
    const wrongIdx = ACTIONS.map((a, i) => i).filter((i) => !ACTIONS[i].ok);
    const marksAt = ({ card = 0, zone = 0, errs = 0 }) => [
      { x: ex.conf, y: ex.amt, tone: 'amber', r: 11, label: 'the card', opacity: card },
      { x: zoneMid, y: zoneTop - 16, tone: 'green', r: 0.1, label: now.nAuto ? 'runs alone' : '', opacity: zone },
      { x: waitAt ? waitAt : 0.75, y: 335, tone: 'amber', r: 0.1, label: waitAt ? 'waits for a person' : '', opacity: zone },
      ...wrongIdx.map((i) => ({ x: ACTIONS[i].conf, y: ACTIONS[i].amt, tone: 'rose', r: 10, label: auto[i] ? 'executed in error' : '', opacity: errs && auto[i] ? 1 : 0 })),
    ];
    const scatter = s.plot({
      x: 300, y: 250, w: 560, h: 440, xRange: [0.5, 1], yRange: [0, YMAX], xLabel: 'model confidence', yLabel: 'refund amount, £', title: '12 refunds the agent proposes',
      points: pts(() => ({})),
      regions: [{ x0: tau, x1: 1, y0: 0, y1: zoneTop, tone: 'green', opacity: 0 }],
      lines: [
        { x1: tau, y1: 0, x2: tau, y2: YMAX, tone: 'amber', width: 2.5, opacity: 0 },
        { x1: 0.5, y1: LIMIT, x2: 1, y2: LIMIT, tone: 'amber', width: 2, dashed: true, opacity: 0 },
      ],
      marks: marksAt({ card: 1 }),
    });
    const policyLines = (on) => [{ x1: tau, y1: 0, x2: tau, y2: YMAX, tone: 'amber', width: 2.5, opacity: on }, { x1: 0.5, y1: LIMIT, x2: 1, y2: LIMIT, tone: 'amber', width: 2, dashed: true, opacity: on && limitOn ? 1 : 0 }];
    const zone = (on) => [{ x0: tau, x1: 1, y0: 0, y1: zoneTop, tone: 'green', opacity: on }];

    // ---- right: the flow each action takes
    const RX = 785;
    const card = s.code({ x: RX, y: 110, w: 390, size: 15, title: 'one proposed action', lines: [`action      refund £${ex.amt}`, 'order       1042', `reason      ${ex.cat}`, `confidence  ${ex.conf.toFixed(2)}`] });
    const policy = s.code({ x: RX, y: 100, w: 390, size: 14, title: 'routing policy · code, not a prompt', lines: [limitOn ? `if confidence >= ${tauStr} and amount <= ${LIMIT}:` : `if confidence >= ${tauStr}:`, '    execute()', 'else:', '    save_state(); queue_for_review()'], opacity: 0 });
    const autoBox = s.box({ x: 688, y: 216, w: 190, h: 66, label: `Executed: ${now.nAuto}`, sub: 'no person involved', tone: 'green', opacity: 0 });
    const queueBox = s.box({ x: 882, y: 216, w: 190, h: 66, label: `Held: ${now.nRev}`, sub: 'state saved, run paused', tone: 'amber', opacity: 0 });
    const review = s.bars({ x: RX, y: 362, w: 390, h: 144, horizontal: true, labels: ['approve', 'edit', 'reject'], values: [0, 0, 0], max: Math.max(4, held.length), digits: 0, labelW: 84, title: `review · ${minutes} min`, tone: 'amber', opacity: 0 });
    const toReview = s.arrow({ from: { x: 882, y: 252 }, to: { x: 882, y: 290 }, tone: 'amber', opacity: 0, progress: 0 });
    const resume = s.arrow({ from: { x: 688, y: 290 }, to: { x: 688, y: 252 }, tone: 'green', label: 'resume', opacity: 0, progress: 0 });
    const logBox = s.box({ x: RX, y: 470, w: 390, h: 56, label: `Decision log: ${pl(held.length, 'labelled example')}`, sub: `${pl(edit + reject, 'correction')}, the most useful rows`, tone: 'violet', opacity: 0 });
    const summary = s.text({ x: 300, y: 500, size: 16, weight: 600, text: '', opacity: 0 });
    const flowEls = [policy, autoBox, queueBox, review, logBox];

    const trade = s.plot({
      x: RX, y: 250, w: 390, h: 440, xRange: [0.5, 1], yRange: [0, 13], xLabel: 'confidence threshold τ', title: 'what each threshold would cost',
      series: [
        { points: TAUS.map((t, j) => [t, sweep[j].nRev]), tone: 'amber', width: 3 },
        { points: TAUS.map((t, j) => [t, sweep[j].nWrong]), tone: 'rose', width: 3 },
      ],
      lines: [{ x1: tau, y1: 0, x2: tau, y2: 13, tone: 'muted', width: 1.5, dashed: true }],
      regions: [{ x0: 0.5, x1: 0.6, y0: 0, y1: 13, tone: 'rose', opacity: 0 }, { x0: 0.9, x1: 1, y0: 0, y1: 13, tone: 'amber', opacity: 0 }],
      marks: [
        { x: tau, y: now.nRev, tone: 'amber', r: 8, label: pl(now.nRev, 'review') },
        { x: tau, y: now.nWrong, tone: 'rose', r: 8, label: `${now.nWrong} wrong, executed` },
      ],
      opacity: 0,
    });
    const catBars = s.bars({ x: RX, y: 190, w: 390, h: 220, horizontal: true, labels: CATS, values: catAcc, max: 100, digits: 0, labelW: 150, title: 'agent was right, % of cases, by category', tone: 'violet', hl: CATS.map((c, i) => i).filter((i) => catAcc[i] >= WIDEN_AT), hlTone: 'green', opacity: 0 });
    const catBox = s.box({ x: RX, y: 372, w: 390, h: 70, label: widen.length ? `Run alone next: ${widen.join(', ')}` : 'No category runs alone yet', sub: `bar: right in at least ${WIDEN_AT}% of logged cases`, tone: 'green', opacity: 0 });
    const summarise = () => `ran alone ${now.nAuto} · reviewed ${now.nRev} · wrong and executed ${now.nWrong}${now.nWrong ? ` (£${now.lost})` : ''}`;

    s.step('An agent that acts', `A support agent proposes refunds. Each point is one proposal: how confident the model is, and how much money it would send. The highlighted one is a £${ex.amt} refund at confidence ${ex.conf.toFixed(2)}. Some of the twelve are wrong.`, () => {});

    s.step('Two questions per action', 'Before anything executes, ask two things. How sure is the system? How much is at stake if it is wrong? Bottom right is sure and cheap. Top left is unsure and expensive.', () => {
      scatter.set({ regions: [{ x0: 0.5, x1: 0.75, y0: 180, y1: YMAX, tone: 'rose', opacity: 1 }], marks: marksAt({ card: 1 }) });
      card.set({ hl: [0, 3] });
    });

    s.step('A policy draws the line', `The rule is ordinary code: execute only if ${rule}. ${limitOn ? 'The amount rule ignores confidence on purpose, because models are sometimes confidently wrong.' : 'With no amount rule, a confident proposal of any size goes through.'}`, () => {
      card.hide();
      policy.show();
      scatter.set({ regions: zone(1), lines: policyLines(1), marks: marksAt({ zone: 1 }) });
    });

    s.step('Low risk runs alone', `${now.nAuto} of 12 proposals fall inside the zone and execute at once, with no person involved. ${now.nAuto === 0 ? 'At this threshold nothing runs alone.' : now.nWrong ? 'Not all of them are right, as the next steps show.' : 'These are the cases where a human check would add delay and little else.'}`, () => {
      policy.set({ hl: [0, 1] });
      scatter.set({ points: pts((a, i) => (auto[i] ? { tone: 'green', r: 9 } : {})) });
      autoBox.show().pulse();
    });

    s.step('The rest pause', `The other ${now.nRev} ${now.nRev === 1 ? 'is' : 'are'} held. For each, the run's state is saved to storage and the flow stops. A reviewer may answer in a minute or tomorrow, so the pause must survive a restart.`, () => {
      policy.set({ hl: [2, 3] });
      scatter.set({ points: pts((a, i) => (auto[i] ? { tone: 'green', r: 9 } : { tone: 'amber', r: 9 })) });
      queueBox.show().pulse();
    });

    s.step('A reviewer decides', `A person sees each held proposal with its evidence and approves, edits or rejects it. Here: ${approve} approved, ${edit} edited, ${reject} rejected. At ${REVIEW_MIN} minutes each, that is ${minutes} minutes of review.`, () => {
      policy.set({ hl: [] });
      review.set({ opacity: 1, values: [approve, edit, reject] });
      toReview.set({ opacity: 1, progress: 1 });
      scatter.set({ points: pts((a, i) => (auto[i] ? { tone: 'green', r: 9 } : a.ok ? { tone: 'amber', r: 9 } : { tone: 'rose', r: 9 })) });
    });

    s.step('Resume from saved state', `Approved and edited actions pick up from their saved state and execute: ${approve + edit} more. Rejected ones stop. ${now.nWrong ? `But ${now.nWrong} wrong refund${now.nWrong > 1 ? 's' : ''} worth £${now.lost} had already run alone.` : 'No wrong refund was executed at this setting.'}`, () => {
      resume.set({ opacity: 1, progress: 1 });
      autoBox.set({ label: `Executed: ${now.nAuto} + ${approve + edit}`, sub: now.nWrong ? `${now.nWrong} in error · £${now.lost}` : 'none in error', tone: now.nWrong ? 'rose' : 'green' });
      scatter.set({ marks: marksAt({ zone: 1, errs: 1 }) });
      summary.set({ opacity: 1, text: summarise(), tone: now.nWrong ? 'rose' : 'ink' });
    });

    s.step('Every decision is a label', `Each review is logged in structured form: the proposal, the decision and what was changed. That gives ${pl(held.length, 'labelled example')}. ${edit + reject ? `The ${pl(edit + reject, 'correction')} matter most, because they record the right answer where the agent was wrong.` : 'Corrections would matter most, but at this setting no wrong proposal ever reached a reviewer.'}`, () => {
      logBox.show().pulse();
    });

    s.step('Move the threshold', `Sweep τ and count both costs. At τ = ${tauStr}: ${pl(now.nRev, 'review')} and ${pl(now.nWrong, 'wrong action')} executed. Lowering τ saves reviewer time and lets more errors through. There is no setting that minimises both.`, () => {
      s.hide(flowEls, toReview, resume);
      trade.show();
    });

    s.step('Both extremes fail', `On the left, ${pl(sweep[0].nWrong, 'wrong refund')} run with nobody looking. On the right, people review ${sweep[10].nRev} of 12, most of them fine, and soon approve without reading. Review has to be rare enough to stay careful.`, () => {
      trade.set({ regions: [{ x0: 0.5, x1: 0.6, y0: 0, y1: 13, tone: 'rose', opacity: 1 }, { x0: 0.9, x1: 1, y0: 0, y1: 13, tone: 'amber', opacity: 1 }] });
    });

    s.step('Autonomy is earned', `The log also shows how often the agent was right, per category: ${CATS.map((c, i) => `${c} ${catAcc[i]}%`).join(', ')}. Only ${widen.join(' and ')} clears the bar, so only that category gets a lower threshold. A real decision needs far more than four cases each.`, () => {
      trade.hide();
      catBars.show();
      catBox.show().pulse();
      scatter.set({ points: pts((a, i) => (widen.includes(a.cat) ? { tone: 'green', r: 10 } : { opacity: 0.3 })), regions: zone(0.5), marks: marksAt({}) });
    });

    s.step('The whole loop', `Propose, route by risk and confidence, pause what needs a person, resume from saved state, log the decision. At τ = ${tauStr}: ${now.nAuto} ran alone, ${now.nRev} went to a person, ${pl(now.nWrong, 'wrong action')} slipped through.`, () => {
      s.hide(catBars, catBox);
      s.show(flowEls);
      toReview.set({ opacity: 1, progress: 1 });
      resume.set({ opacity: 1, progress: 1, flow: true });
      scatter.set({ points: pts((a, i) => (auto[i] ? { tone: a.ok ? 'green' : 'rose', r: 9 } : a.ok ? { tone: 'amber', r: 9 } : { tone: 'rose', r: 9 })), regions: zone(1), marks: marksAt({ zone: 1, errs: 1 }) });
    });
  },
};
