// Problem framing: from "we want a chatbot" to a measured workflow, a baseline and a first slice.
// One running customer (a retailer's support team); every figure is computed from the two sliders.
const WORK = [
  { label: 'Read ticket', sub: 'agent · helpdesk', min: 2, rework: 2 },
  { label: 'Find order', sub: 'agent · ERP screen', min: 6, rework: 3 },
  { label: 'Check policy', sub: 'agent · PDF manual', min: 9, rework: 12 },
  { label: 'Decide', sub: 'agent · judgement', min: 3, rework: 6 },
  { label: 'Reply', sub: 'agent · helpdesk', min: 5, rework: 1 },
];
const COST_PER_MIN = 0.5;   // loaded cost of an agent minute, $ (illustrative)
const WEEK_COST = 8000;     // cost of one engineer-week, $ (illustrative)
const PAYBACK_LIMIT = 6;    // months: slower than this is not worth an embedded engineer

export default {
  id: 'problem-framing-discovery',
  title: 'Problem framing and discovery with the customer',
  tagline: 'Turn a vague request into a mapped workflow, a number to move, and the smallest slice worth building.',

  mechanism: [
    {
      h: 'A request is not a problem',
      p: [
        'Customers usually arrive with a solution in mind: a chatbot, a dashboard, a model that predicts something. The request is a guess about what would help, made by someone who may be far from the work. Building it as stated is the most common way for a project to succeed technically and change nothing.',
        'Discovery replaces the guess with observation. The engineer or data scientist sits with the people who do the work and follows real cases from start to finish.',
      ],
    },
    {
      h: 'Map the workflow, then measure it',
      p: [
        'For each step of the current process, write down who does it, in which system, what goes in, what decision is made, what comes out, how long it takes and how often it goes wrong. The result is a process map with numbers on it.',
        'The numbers show where the cost is. Usually one or two steps hold most of the time or most of the errors, and they are often not the step the request was about.',
      ],
    },
    {
      h: 'From business objective to measurable target',
      p: [
        'A business cares about cost per case, handling time, revenue, risk. A model is scored on accuracy, recall or pass rate. The two are different, and the link between them has to be written down in advance: if the model reaches this score on these cases, this business number should move by that much.',
        'That requires a baseline, the current value of the business metric measured on real data, and an honest check of whether a model is the right tool at all. Many bottlenecks are solved by an integration, a form or a rule.',
      ],
      formula: 'monthly value = cases per month × share covered × minutes saved × cost per minute',
    },
    {
      h: 'The smallest valuable slice',
      p: [
        'Candidate pieces of work are compared by the value they return for the effort they need. The first slice should be narrow enough to ship in weeks, valuable by itself, and have a launch criterion that says when it is ready.',
        'The output of discovery is a one-page scope: problem, users, data sources, success metric with its baseline, constraints, launch criterion, and what is explicitly out of scope. If the value is small, the right conclusion is not to build: embedded engineering pays where the problem is critical and the integration is hard.',
      ],
      formula: 'payback (months) = engineer-weeks × cost per week ÷ monthly value',
    },
  ],

  toolsNote: 'Discovery tools are for seeing and counting work, not for building. The main instrument is a chair next to the person doing the job.',
  tools: [
    { name: 'Process maps (BPMN, Miro, Lucidchart)', kind: 'diagramming', note: 'Draw the workflow as steps, actors, systems and decisions, so the customer can correct it and everyone argues about the same picture.' },
    { name: 'Process mining (for example Celonis)', kind: 'event-log analysis', note: 'Rebuilds the real process from timestamps in system logs: which paths cases take, how long each step waits, where they loop back.' },
    { name: 'SQL and notebooks', kind: 'sizing', note: 'Query the customer\'s own tickets or transactions to measure volumes, durations and error rates, which turns anecdotes into a baseline.' },
    { name: 'A written scope or PRD', kind: 'document', note: 'One page that fixes the problem, the metric, the launch criterion and the exclusions before any code is written.' },
    { name: 'CRISP-DM', kind: 'checklist', note: 'A long-standing process model for data projects. Its first phase, business understanding, is a useful list of questions: objectives, success criteria, resources, risks.' },
  ],

  pipeline: {
    stages: ['Vague goal', 'Observe the work', 'Map + measure', 'Metric + baseline', 'Choose a slice', 'One-page scope', 'Build'],
    active: 2,
    note: 'Framing is the first stage of any ML or LLM project. Everything downstream, the data, the evaluation set, the launch decision, inherits the metric chosen here.',
  },

  pitfalls: [
    'Taking the stated request as the problem. Watch the work; do not rely on a requirements document or a single meeting.',
    'Confusing a model metric with a business metric. High accuracy is worthless if it does not move cost, time or revenue; define the mapping first.',
    'Reaching for a model where an integration or a rule would do. Check each step for the simplest tool that removes the cost.',
    'Skipping the baseline. Without the number before, nobody can show the number after.',
    'Scoping the whole vision as the first delivery. A slice that takes four months has no feedback for four months.',
  ],

  takeaways: [
    'Discovery means observing real work and putting times and error rates on each step.',
    'State the goal as a business number with a baseline, and write down how the model metric maps to it.',
    'Compare candidate slices by value per unit of effort; the first one should ship in weeks.',
    'The deliverable is a one-page scope, and sometimes the right scope is not to use a model, or not to build.',
  ],

  sources: [
    { title: 'Chip Huyen, "Designing Machine Learning Systems" (2022), ch. 1–2: business objectives and ML objectives', url: 'https://raw.githubusercontent.com/chiphuyen/dmls-book/main/summary.md' },
    { title: 'Marc Andrusko, Andreessen Horowitz, "The Palantirization of everything" (2026)', url: 'https://a16z.com/the-palantirization-of-everything/' },
    { title: 'Chapman et al., "CRISP-DM 1.0: Step-by-step data mining guide" (2000), archived copy', url: 'https://web.archive.org/web/20210123011852/https://the-modeling-agency.com/crisp-dm.pdf' },
  ],

  build(s) {
    const { u } = s;
    const volume = s.slider('volume', { label: 'Support tickets per month', min: 500, max: 8000, step: 500, value: 4000 });
    const policyMin = s.slider('policy', { label: 'Measured minutes spent checking the policy manual', min: 3, max: 15, step: 1, value: 9 });

    // ---- the measured workflow
    const mins = WORK.map((w, i) => (i === 2 ? policyMin : w.min));
    const total = u.sum(mins);
    const top = mins.indexOf(Math.max(...mins));
    const baseline = volume * total * COST_PER_MIN;
    const fmt = (v) => `$${Math.round(v).toLocaleString('en-GB')}`;

    // ---- candidate slices
    const slices = [
      { key: 'A', name: 'A  chatbot answers customers', cover: 0.3, saved: total, weeks: 16, launch: 'a correct, policy-compliant reply on 95% of 200 real tickets', out: 'refunds above the agent limit' },
      { key: 'B', name: 'B  policy answer for the agent', cover: 0.7, saved: Math.max(policyMin - 2, 0), weeks: 3, launch: 'the correct policy clause is cited on 90% of 50 real tickets', out: 'customer-facing chatbot, refund decisions' },
      { key: 'C', name: 'C  auto-fill order from ERP', cover: 1, saved: 5, weeks: 4, launch: 'the right order is filled in on 98% of 200 real tickets', out: 'customer-facing chatbot, policy answers' },
    ].map((sl) => {
      const value = volume * sl.cover * sl.saved * COST_PER_MIN;
      return { ...sl, value, perWeek: value / sl.weeks, payback: value > 0 ? (sl.weeks * WEEK_COST) / value : 99 };
    });
    const best = slices.reduce((a, b) => (b.perWeek > a.perWeek ? b : a));
    const bi = slices.indexOf(best);
    const go = best.payback <= PAYBACK_LIMIT;

    // ---- layout: the workflow along the top, measurements underneath
    const xs = [140, 320, 500, 680, 860];
    const quote = s.text({ x: 500, y: 250, text: '“We want an AI chatbot\nfor customer support.”', size: 34, weight: 600, tone: 'ink' });
    const quoteNote = s.text({ x: 500, y: 350, text: 'a solution someone guessed at, not yet a problem', size: 18, tone: 'muted' });
    const ask = s.text({ x: 500, y: 30, text: 'The ask: “We want an AI chatbot for customer support.”', size: 15, tone: 'muted', opacity: 0 });
    const boxes = WORK.map((w, i) => s.box({ x: xs[i], y: 280, w: 160, h: 96, label: w.label, sub: w.sub, size: 18, tone: 'ink', opacity: 0 }));
    const links = u.range(4, (i) => s.arrow({ from: boxes[i], to: boxes[i + 1], opacity: 0, progress: 0, gap: 3 }));
    const mapNote = s.text({ x: 500, y: 400, text: 'one ticket, followed from arrival to reply: who, in which system', size: 18, tone: 'muted', opacity: 0 });
    const timeBars = s.bars({ x: 500, y: 340, w: 900, h: 372, values: mins.map(() => 0), labels: ['read', 'find order', 'check policy', 'decide', 'reply'], max: Math.max(...mins) + 2, digits: 0, tone: 'blue', hlTone: 'amber', title: 'minutes of agent time per ticket, at each step', opacity: 0 });
    const rework = s.matrix({ x: 500, y: 414, cell: 56, gap: 124, values: [WORK.map((w) => w.rework)], range: [0, 15], showValues: true, digits: 0, tone: 'rose', title: 'tickets redone or reopened at this step (%)', opacity: 0 });
    const base = s.text({ x: 500, y: 500, text: `baseline: ${volume.toLocaleString('en-GB')} tickets × ${total} min × $${COST_PER_MIN.toFixed(2)} = ${fmt(baseline)} of agent time a month`, size: 18, mono: true, tone: 'ink', opacity: 0 });

    const valueBars = s.bars({ x: 300, y: 318, w: 560, h: 290, horizontal: true, labels: slices.map((sl) => sl.name), values: slices.map(() => 0), max: Math.max(...slices.map((sl) => sl.value)) * 1.05 || 1, digits: 0, labelW: 252, tone: 'blue', hlTone: 'amber', title: 'value per month ($) = tickets × coverage × minutes saved × $0.50', opacity: 0 });
    const effortBars = s.bars({ x: 790, y: 318, w: 380, h: 290, horizontal: true, labels: slices.map((sl) => sl.key), values: slices.map(() => 0), max: 18, digits: 0, labelW: 36, tone: 'teal', hlTone: 'amber', title: 'engineer-weeks to build', opacity: 0 });
    const verdict = s.text({ x: 500, y: 502, text: '', size: 19, weight: 600, tone: go ? 'green' : 'rose', opacity: 0 });
    const scope = s.code({
      x: 500, y: 326, w: 900, size: 16, title: go ? 'one-page scope' : 'one-page scope · for when the volume justifies it', opacity: 0,
      lines: [
        `problem       agents spend ${mins[top]} of ${total} min per ticket on "${WORK[top].label.toLowerCase()}"`,
        'users         40 support agents, 2 team leads',
        go ? `first slice   ${best.name.slice(3)}  (${best.weeks} weeks)` : `first slice   none yet: payback of ${best.payback.toFixed(1)} months is over the ${PAYBACK_LIMIT}-month limit`,
        'data          policy manual (PDF), helpdesk tickets, ERP orders',
        `metric        handling time ${total} → ${total - best.saved} min on covered tickets; baseline ${fmt(baseline)} a month`,
        `launch when   ${best.launch}`,
        `out of scope  ${best.out}`,
      ],
    });

    s.step('The ask', 'A retailer\'s support director asks for an AI chatbot. That is a solution, not a problem. Before building anything, find out what the support team spends its time on and what a better outcome would be worth.', () => {});

    s.step('Map the work', 'Sit with the agents and follow one ticket from start to finish: who does each step, in which system, with what input. This is the real workflow, which rarely matches the process document.', () => {
      s.hide(quote, quoteNote);
      ask.show();
      s.show(boxes, mapNote);
      links.forEach((a) => a.set({ opacity: 1, progress: 1 }));
    });

    s.step('Time each step', `Time every step over a sample of real tickets. One ticket takes ${total} minutes of agent time on average, and the minutes are far from evenly spread.`, () => {
      mapNote.hide();
      boxes.forEach((b) => b.set({ y: 96, h: 66, size: 16 }));
      timeBars.set({ opacity: 1, values: mins });
    });

    s.step('Find the bottleneck', `The longest step is "${WORK[top].label.toLowerCase()}": ${mins[top]} of ${total} minutes, ${Math.round((mins[top] / total) * 100)}% of the ticket. ${top === 2 ? 'Agents search a long PDF manual for the clause that applies.' : 'Agents copy the order number into a separate ERP screen and wait.'} The brief did not mention it.`, () => {
      timeBars.set({ hl: top });
      boxes[top].tone('amber').glow();
    });

    s.step('Where the errors are', `Count where work has to be redone. ${WORK[2].rework}% of tickets go wrong at the policy check: the wrong clause is applied and the case is reopened. Errors are a second cost on top of the minutes.`, () => {
      timeBars.set({ y: 252, h: 200 });
      rework.set({ opacity: 1, hl: [[0, 2]] });
    });

    s.step('Turn it into a number', `Put it in the customer's terms. ${volume.toLocaleString('en-GB')} tickets a month × ${total} minutes × $${COST_PER_MIN.toFixed(2)} per agent minute is ${fmt(baseline)} a month. That baseline is what any improvement will be measured against.`, () => {
      base.show().pulse();
    });

    s.step('Does it need a model?', 'Ask of each step whether a model is the right tool at all. Finding the order is a plain integration with the ERP: no model needed. Finding the right clause in a long manual is a retrieval task that a language model suits.', () => {
      boxes[top].glow(false);
      boxes[0].set({ tone: 'muted', sub: 'leave as it is' });
      boxes[1].set({ tone: 'teal', sub: 'integration, no model' });
      boxes[2].set({ tone: 'violet', sub: 'retrieval + LLM fits' });
      boxes[3].set({ tone: 'muted', sub: 'stays with the agent' });
      boxes[4].set({ tone: 'muted', sub: 'maybe later' });
      rework.set({ hl: [] });
    });

    s.step('Three candidate slices', `Three things could be built. A, the chatbot from the brief, removes 30% of tickets entirely but takes 16 weeks. B saves ${slices[1].saved} of the policy minutes on 70% of tickets in 3 weeks. C saves 5 minutes on every ticket in 4 weeks.`, () => {
      s.hide(timeBars, rework, base);
      valueBars.set({ opacity: 1, values: slices.map((sl) => sl.value) });
      effortBars.set({ opacity: 1, values: slices.map((sl) => sl.weeks) });
    });

    s.step('Pick the smallest valuable slice', `Per week of engineering, slice ${best.key} returns most: ${fmt(best.value)} a month for ${best.weeks} weeks of work, paid back in ${best.payback.toFixed(1)} months. ${go ? `It goes first${best.key === 'C' ? ', and it needs no model at all' : ''}.` : `That is slower than ${PAYBACK_LIMIT} months: at this volume, do not embed an engineer.`}`, () => {
      valueBars.set({ hl: bi });
      effortBars.set({ hl: bi });
      verdict.set({ opacity: 1, text: `${best.key}: ${fmt(best.perWeek)} a month per engineer-week · payback ${best.payback.toFixed(1)} months · ${go ? 'build it first' : 'not worth building'}` });
    });

    s.step('Define ready to launch', `${go ? 'Agree the finish line before building' : `If slice ${best.key} were built, the finish line would be agreed first`}, and the ${best.key === 'C' ? 'system' : 'model'} metric tied to the business metric: launch when ${best.launch}, so that handling time falls from ${total} to ${total - best.saved} minutes on covered tickets.`, () => {
      s.hide(valueBars, effortBars);
      scope.set({ opacity: 1, hl: [4, 5] });
    });

    s.step('One page before any code', go
      ? 'Discovery ends with one page: problem, users, slice, data, metric with its baseline, launch criterion, and what is out of scope. The chatbot may still come later. It is no longer where the work starts.'
      : 'Discovery ends with one page: problem, users, data, metric with its baseline, and here an honest conclusion that nothing is worth building yet. Finding that out in a week is a good result.', () => {
      scope.set({ hl: [] });
      boxes[best.key === 'C' ? 1 : best.key === 'B' ? 2 : 4].glow();
    });
  },
};
