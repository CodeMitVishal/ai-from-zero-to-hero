// Rollout, adoption and ROI for a reply-drafting assistant in a 40-agent support team.
// All money and time figures are illustrative; every number on screen is computed from them.
const AGENTS = 40;
const TICKETS_PER_AGENT = 100;         // per week
const STAGES = [
  { name: 'pilot · 5 agents', short: 'Pilot', agents: 5 },
  { name: '20 agents', short: '20 agents', agents: 20 },
  { name: 'all 40 agents', short: 'Everyone', agents: 40 },
];
const WEEKS_PER_STAGE = 4;
const RAMP = [0.4, 0.7, 0.9, 1];       // how adoption climbs inside a stage, as a share of its steady level
const BEFORE = 12;                     // minutes per ticket, measured before launch
const CONTROL = 11;                    // minutes per ticket, control group during the pilot weeks
const MINUTE = 0.5;                    // £ per agent minute (about £30 an hour, fully loaded)
const USAGE = 0.05;                    // £ model usage per assisted ticket
const QA_SHARE = 0.1, QA_MIN = 4;      // a lead reviews 10% of assisted replies, 4 minutes each
const INFRA = 300;                     // £ per week
const ENGINEERING = 1500;              // £ per week: build cost spread out, plus support

const gbp = (v) => `${v < 0 ? '−' : ''}£${Math.abs(Math.round(v)).toLocaleString('en-GB')}`;
const signed = (v) => `${v < 0 ? '−' : '+'}${Math.abs(Math.round(v))}%`;

/** Weekly economics for a group of `agents` at adoption `a` (0..1) and `saved` minutes per assisted ticket. */
function economics(agents, a, saved) {
  const eligible = agents * TICKETS_PER_AGENT;
  const assisted = eligible * a;
  const benefit = assisted * saved * MINUTE;
  const review = assisted * QA_SHARE * QA_MIN * MINUTE;
  const usage = assisted * USAGE;
  const cost = review + usage + INFRA + ENGINEERING;
  return { eligible, assisted, benefit, review, usage, cost, roi: (100 * (benefit - cost)) / cost };
}

export default {
  id: 'rollout-adoption-roi',
  title: 'Rollout, adoption and ROI',
  tagline: 'Measure a baseline, roll out in stages against a control group, and count value only for the work that actually goes through the tool.',

  mechanism: [
    {
      h: 'Baseline first',
      p: [
        'Before anything ships, measure how the work is done today: time per task, volume handled, error rate, cost per case. Without that number, every later claim of improvement is a guess, and it cannot be measured after the fact because launch changes the thing being measured.',
        'Choose the measure the customer already uses to run the team. A saving expressed in their own metric is one they will accept.',
      ],
    },
    {
      h: 'Stages and a control group',
      p: [
        'Roll out in stages: a pilot group, then more teams, then everyone. Each stage limits the damage if something is wrong and gives a comparison. Feature flags make this practical, because the same build can be switched on for one group and off for another.',
        'Compare the pilot group with a similar group that did not get the tool in the same weeks, not with last quarter. Before-and-after comparisons are confounded: ticket mix changes with the season, and people get faster at anything they are being measured on. The control group absorbs those effects.',
      ],
      formula: 'effect = control group (same weeks) − pilot group        not        before launch − after launch',
    },
    {
      h: 'Adoption multiplies everything',
      p: [
        'A tool only produces value for the tasks that go through it. Track adoption directly: active users, the share of eligible tasks done with the tool, and how often its output is accepted, edited or overridden.',
        'Usage is not value. Message counts and logins show activity. The outcome is the change in the business measure: minutes per ticket, cases closed, errors avoided. Report both, and never present the first as if it were the second.',
      ],
      formula: 'benefit = eligible tasks × adoption × saving per task × value of the saving',
    },
    {
      h: 'ROI with every cost counted',
      p: [
        'Return on investment divides the net gain by the total cost. The cost side is easy to undercount: model usage and infrastructure are visible on an invoice, but engineering time and the time people spend reviewing the output usually dominate.',
        'Fixed costs are paid whether or not anyone uses the tool, which is why a pilot rarely shows a positive ROI and why low adoption sinks one. Training and a feedback channel are part of the rollout, because they are what move adoption.',
      ],
      formula: 'ROI = (value of benefit − total cost) / total cost',
    },
  ],

  toolsNote: 'Rollout and measurement need three things: switching the feature on for a chosen group, counting who uses it, and joining that to the business outcome.',
  tools: [
    { name: 'LaunchDarkly (feature flags)', kind: 'staged exposure', note: 'A flag is checked at run time and returns on or off depending on targeting rules such as team, user list or percentage. That is how a pilot group and a control group can run the same build.' },
    { name: 'PostHog · Amplitude · Mixpanel', kind: 'product analytics', note: 'The application sends an event for each action. The tool counts active users, the share of tasks that used the feature and how those change week by week.' },
    { name: 'Looker · Tableau · Metabase', kind: 'BI dashboards', note: 'Query the customer\'s operational data, such as ticket records and handle times, and join it to tool usage. This is where the business outcome is read, next to the baseline.' },
    { name: 'In-product feedback', kind: 'feedback capture', note: 'Thumbs, edits and comments recorded as events next to each output. They give the acceptance and override rates, and tell you why adoption stalls.' },
    { name: 'LLM observability cost reports', kind: 'cost tracking', note: 'Tracing tools record tokens and price for every model call and sum them by feature, team or customer, which supplies the model-usage line of the cost.' },
  ],

  pipeline: {
    stages: ['Measure baseline', 'Pilot + control group', 'Expand to more teams', 'Everyone', 'Track adoption & outcome', 'Compute ROI', 'Feed back'],
    active: 4,
    note: 'Rollout is where a working system either becomes part of how the team works or is quietly ignored. The measurements taken here are what the customer uses to decide whether to renew and expand.',
  },

  pitfalls: [
    'Reporting usage as if it were value. Message counts and logins are activity. Measure the business outcome the customer cares about.',
    'Comparing before with after. Seasonality and learning effects move the number on their own. Use a control group in the same period where you can.',
    'Counting only tokens as cost. Engineering time and human review time are usually larger than the model bill.',
    'Launching without a baseline. The number you need can only be measured before the tool changes how the work is done.',
    'Treating adoption as someone else\'s job. An accurate system that nobody uses returns nothing, so training and a feedback channel belong in the plan.',
  ],

  takeaways: [
    'Measure the baseline before launch, in the customer\'s own metric.',
    'Roll out in stages and compare each with a control group, not with the past.',
    'Value scales with adoption: only tasks that go through the tool are improved.',
    'ROI = (benefit − total cost) / total cost, with engineering and review time included in the cost.',
  ],

  sources: [
    { title: 'Kohavi, Tang, Xu, "Trustworthy Online Controlled Experiments" (2020)', url: 'https://experimentguide.com/' },
    { title: 'Chip Huyen, "Designing Machine Learning Systems": chapter summaries (ch. 11, the human side)', url: 'https://raw.githubusercontent.com/chiphuyen/dmls-book/main/summary.md' },
    { title: 'Joe Schmidt, Andreessen Horowitz, "Trading Margin for Moat: Why the Forward Deployed Engineer Is the Hottest Job in Startups" (2025)', url: 'https://a16z.com/services-led-growth/' },
    { title: 'PostHog documentation', url: 'https://posthog.com/docs' },
  ],

  build(s) {
    const { u } = s;
    const adoptPct = s.slider('adopt', { label: 'Adoption: % of eligible tickets using the assistant', min: 0, max: 100, step: 5, value: 60 });
    const saved = s.slider('saved', { label: 'Minutes saved per assisted ticket (vs control)', min: 0, max: 6, step: 0.5, value: 4 });
    const a = adoptPct / 100;

    // ---- the real numbers
    const pilotTime = CONTROL - saved;
    const naive = BEFORE - pilotTime;                // what a before/after comparison would claim
    const full = economics(AGENTS, a, saved);
    const stageEco = STAGES.map((st) => economics(st.agents, a, saved));
    const perTicketGain = saved * MINUTE - (QA_SHARE * QA_MIN * MINUTE + USAGE);
    const breakEven = perTicketGain > 0 ? (INFRA + ENGINEERING) / (AGENTS * TICKETS_PER_AGENT * perTicketGain) : Infinity;
    const canBreakEven = breakEven <= 1;
    const weeks = STAGES.length * WEEKS_PER_STAGE;
    const eligibleAt = (w) => STAGES[Math.floor(w / WEEKS_PER_STAGE)].agents * TICKETS_PER_AGENT;  // w = 0..11
    const assistedAt = (w) => eligibleAt(w) * a * RAMP[w % WEEKS_PER_STAGE];
    const eligibleSteps = STAGES.flatMap((st, i) => [[i * WEEKS_PER_STAGE, st.agents * TICKETS_PER_AGENT], [(i + 1) * WEEKS_PER_STAGE, st.agents * TICKETS_PER_AGENT]]);
    const assistedSeries = u.range(weeks, (w) => [w + 0.5, assistedAt(w)]);
    const roiCurve = u.range(21, (i) => [i * 5, economics(AGENTS, i / 20, saved).roi]);
    const roiTop = Math.max(200, Math.ceil((roiCurve[20][1] + 40) / 100) * 100);
    const labelX = u.clamp(adoptPct, 16, 82); // keep the mark's label inside the plot
    const labelY = full.roi + 0.045 * (roiTop + 100); // lift the label clear of the dot it describes
    const zero = economics(AGENTS, 0, saved);

    // ---- phase 1: handle time (left) and staged adoption (right)
    const timeBars = s.bars({ x: 200, y: 205, w: 360, h: 330, labels: ['before launch', 'control group', 'pilot group'], values: [BEFORE, 0, 0], max: 14, digits: 1, title: 'minutes per ticket', tone: 'blue', hlTone: 'teal' });
    const weekly = AGENTS * TICKETS_PER_AGENT;
    const note1 = s.code({ x: 700, y: 132, w: 520, size: 16, title: 'baseline · measured before launch', lines: [
      `time per ticket     ${BEFORE.toFixed(1)} min`,
      `tickets per week    ${weekly.toLocaleString('en-GB')}`,
      `cost per ticket     £${(BEFORE * MINUTE).toFixed(2)}   (${BEFORE} min × £${MINUTE.toFixed(2)})`,
      `agent time per week ${gbp(weekly * BEFORE * MINUTE)}`,
    ] });
    const pilotCard = s.code({ x: 700, y: 318, w: 520, size: 16, title: 'pilot · weeks 1 to 4 · same weeks, same ticket mix', lines: [
      `control group, 5 agents   ${CONTROL.toFixed(1)} min`,
      `pilot group, 5 agents     ${pilotTime.toFixed(1)} min`,
      `difference                ${saved.toFixed(1)} min`,
    ], opacity: 0 });
    const note2 = s.text({ x: 24, y: 420, anchor: 'start', size: 16, weight: 600, tone: 'rose', text: `before vs after: ${BEFORE} − ${pilotTime.toFixed(1)} = ${naive.toFixed(1)} min saved`, opacity: 0 });
    const note3 = s.text({ x: 24, y: 456, anchor: 'start', size: 16, weight: 600, tone: 'green', text: `control vs pilot: ${CONTROL} − ${pilotTime.toFixed(1)} = ${saved.toFixed(1)} min saved`, opacity: 0 });
    const stageLabels = (on) => STAGES.map((st, i) => ({ x: i * WEEKS_PER_STAGE + 2, y: 4780, tone: 'muted', r: 0.1, label: st.name, opacity: on }));
    const adoptPlot = s.plot({
      x: 700, y: 225, w: 560, h: 370, xRange: [0, weeks], yRange: [0, 5200], xLabel: 'week of rollout', title: 'tickets per week: eligible, and handled with the assistant',
      regions: STAGES.map((st, i) => ({ x0: i * WEEKS_PER_STAGE, x1: (i + 1) * WEEKS_PER_STAGE, y0: 0, y1: 5200, tone: i % 2 ? 'teal' : 'blue', opacity: 0.7 })),
      series: [
        { points: eligibleSteps, tone: 'blue', width: 3 },
        { points: assistedSeries.map(([x]) => [x, 0]), tone: 'teal', width: 3.5, opacity: 0 },
      ],
      marks: [...stageLabels(1), { x: weeks - 0.5, y: 0, tone: 'teal', r: 7, label: '', opacity: 0 }],
      opacity: 0,
    });
    const adoptNote = s.text({ x: 700, y: 446, size: 17, weight: 600, tone: 'teal', text: `week ${weeks}: ${Math.round(full.assisted).toLocaleString('en-GB')} of ${full.eligible.toLocaleString('en-GB')} eligible tickets = ${adoptPct}% adoption`, opacity: 0 });

    // ---- phase 2: money per week at full rollout
    const moneyLabels = ['time saved', 'QA review', 'model usage', 'infrastructure', 'engineering'];
    const moneyValues = [full.benefit, full.review, full.usage, INFRA, ENGINEERING];
    const moneyBars = s.bars({ x: 250, y: 200, w: 460, h: 310, horizontal: true, labels: moneyLabels, values: moneyValues.map(() => 0), max: Math.max(5000, full.benefit), digits: 0, labelW: 130, title: '£ per week with all 40 agents · benefit, then costs', tone: 'rose', hl: 0, hlTone: 'green', opacity: 0 });
    const formula = s.text({ x: 250, y: 408, size: 18, mono: true, text: `benefit ${gbp(full.benefit)} · cost ${gbp(full.cost)}`, opacity: 0 });
    const roiText = s.text({ x: 250, y: 466, size: 34, weight: 700, tone: full.roi >= 0 ? 'green' : 'rose', text: `ROI = ${signed(full.roi)}`, opacity: 0 });
    const stageBoxes = STAGES.map((st, i) => s.box({ x: 580 + i * 160, y: 400, w: 150, h: 70, size: 20, label: signed(stageEco[i].roi), sub: st.name, tone: stageEco[i].roi >= 0 ? 'green' : 'rose', opacity: 0 }));
    const stageHead = s.text({ x: 740, y: 346, size: 14, tone: 'muted', text: `ROI at each stage, at ${adoptPct}% adoption`, opacity: 0 });
    const roiPlot = s.plot({
      x: 740, y: 250, w: 480, h: 410, xRange: [0, 100], yRange: [-100, roiTop], xLabel: 'adoption, % of eligible tickets', yLabel: 'ROI %', title: 'ROI against adoption · all 40 agents',
      series: [{ points: roiCurve, tone: 'violet', width: 3 }],
      lines: [
        { x1: 0, y1: 0, x2: 100, y2: 0, tone: 'muted', width: 1.5, dashed: true },
        { x1: canBreakEven ? breakEven * 100 : 0, y1: -100, x2: canBreakEven ? breakEven * 100 : 0, y2: 0, tone: 'amber', width: 2, dashed: true, opacity: canBreakEven ? 1 : 0 },
      ],
      regions: [{ x0: 0, x1: 100, y0: -100, y1: 0, tone: 'rose', opacity: 0.6 }],
      marks: [
        { x: adoptPct, y: full.roi, tone: full.roi >= 0 ? 'green' : 'rose', r: 9, label: '' },
        { x: 0, y: -100, tone: 'rose', r: 9, label: '', opacity: 0 },
        { x: labelX, y: labelY, tone: full.roi >= 0 ? 'green' : 'rose', r: 0.1, label: `${adoptPct}% → ${signed(full.roi)}` },
      ],
      opacity: 0,
    });

    s.step('Measure before you ship', `A support team of ${AGENTS} handles ${(AGENTS * TICKETS_PER_AGENT).toLocaleString('en-GB')} tickets a week. Before the assistant exists, measure today's work: ${BEFORE} minutes per ticket, about ${gbp(BEFORE * MINUTE)} of agent time each. This baseline cannot be measured later.`, () => {});

    s.step('Pilot with a control group', `Five agents get the assistant for four weeks. Five similar agents do not. In those same weeks the control group averages ${CONTROL} minutes and the pilot group ${pilotTime.toFixed(1)}.`, () => {
      timeBars.set({ values: [BEFORE, CONTROL, pilotTime], hl: 2 });
      pilotCard.show();
    });

    s.step('Before and after overstates', `Compared with the old baseline the saving looks like ${naive.toFixed(1)} minutes. But the control group also got faster, by ${BEFORE - CONTROL} minute with no tool at all: easier tickets that month. The effect of the assistant is ${saved.toFixed(1)} minutes.`, () => {
      note2.show();
      note3.show().pulse();
      pilotCard.set({ hl: [2] });
    });

    s.step('Roll out in stages', 'Next, widen the group step by step: 5 agents, then 20, then all 40. The blue line is how many tickets a week are eligible at each stage. A problem found at 5 agents is cheap to fix.', () => {
      s.hide(note1, pilotCard);
      adoptPlot.show();
    });

    s.step('Adoption is the multiplier', `Eligible is not the same as used. Agents take up the tool gradually and settle at ${adoptPct}% of eligible tickets. By week ${weeks} that is ${Math.round(full.assisted).toLocaleString('en-GB')} assisted tickets a week. Only those get faster.`, () => {
      adoptPlot.set({
        series: [{ points: eligibleSteps, tone: 'blue', width: 3 }, { points: assistedSeries, tone: 'teal', width: 3.5, opacity: 1 }],
        marks: [...stageLabels(1), { x: weeks - 0.5, y: Math.min(assistedAt(weeks - 1), 4500), tone: 'teal', r: 7, label: `${Math.round(full.assisted).toLocaleString('en-GB')}`, opacity: 1 }],
      });
      adoptNote.show();
    });

    s.step('Price the benefit', `Benefit per week = assisted tickets × minutes saved × value of a minute: ${Math.round(full.assisted).toLocaleString('en-GB')} × ${saved} × £${MINUTE.toFixed(2)} = ${gbp(full.benefit)}. It is counted in the customer's own measure, agent time, not in messages sent.`, () => {
      s.hide(timeBars, note2, note3, adoptNote);
      adoptPlot.set({ x: 740, y: 180, w: 480, h: 280, title: 'eligible vs assisted tickets per week' });
      moneyBars.set({ opacity: 1, values: [full.benefit, 0, 0, 0, 0] });
    });

    s.step('Count every cost', `Costs per week: ${gbp(full.review)} for a lead to check 10% of assisted replies, ${gbp(full.usage)} of model usage, ${gbp(INFRA)} infrastructure, ${gbp(ENGINEERING)} engineering and support. Total ${gbp(full.cost)}. The model bill is the smallest line.`, () => {
      moneyBars.set({ values: moneyValues });
      formula.show();
    });

    s.step('Return on investment', `ROI = (${gbp(full.benefit)} − ${gbp(full.cost)}) ÷ ${gbp(full.cost)} = ${signed(full.roi)}. The same sum at pilot scale gives ${signed(stageEco[0].roi)}: fixed costs spread over few tickets. A pilot is for learning, not for return.`, () => {
      roiText.show().pulse();
      stageHead.show();
      stageBoxes.forEach((b) => b.show());
    });

    s.step('ROI follows adoption', canBreakEven
      ? `Hold everything else fixed and vary adoption. ROI rises with every extra ticket that goes through the tool and crosses zero at ${Math.round(breakEven * 100)}% adoption. At ${adoptPct}% it is ${signed(full.roi)}.`
      : `Hold everything else fixed and vary adoption. With only ${saved} minute${saved === 1 ? '' : 's'} saved per ticket the curve never reaches zero: even at 100% adoption the saving does not cover the costs. At ${adoptPct}% ROI is ${signed(full.roi)}.`, () => {
      adoptPlot.hide();
      stageHead.hide();
      s.hide(stageBoxes);
      roiPlot.show();
    });

    s.step('Accurate but unused', `At 0% adoption the benefit is ${gbp(zero.benefit)} and the cost is still ${gbp(zero.cost)} a week, so ROI is ${signed(zero.roi)}. A system that works and that nobody uses loses its whole cost. Training and a feedback channel are part of the rollout.`, () => {
      roiPlot.set({ marks: [
        { x: adoptPct, y: full.roi, tone: full.roi >= 0 ? 'green' : 'rose', r: 9, label: '' },
        { x: 0, y: -100, tone: 'rose', r: 11, label: '', opacity: 1 },
        { x: 16, y: -100, tone: 'rose', r: 0.1, label: `unused: ${signed(zero.roi)}` },
      ] });
    });

    s.step('Outcome, not usage', `Baseline, control group, staged rollout, adoption, full costs. At ${adoptPct}% adoption and ${saved} minute${saved === 1 ? '' : 's'} saved, a week brings ${gbp(full.benefit)} of benefit against ${gbp(full.cost)} of cost: ROI ${signed(full.roi)}. Move the sliders to see what drives it.`, () => {
      roiText.pulse();
      roiPlot.set({ marks: [
        { x: adoptPct, y: full.roi, tone: full.roi >= 0 ? 'green' : 'rose', r: 11, label: '' },
        { x: 0, y: -100, tone: 'rose', r: 7, label: '', opacity: 0.6 },
        { x: labelX, y: labelY, tone: full.roi >= 0 ? 'green' : 'rose', r: 0.1, label: `${adoptPct}% → ${signed(full.roi)}` },
      ] });
      formula.set({ text: `(${gbp(full.benefit)} − ${gbp(full.cost)}) ÷ ${gbp(full.cost)}` });
      roiPlot.set({ y: 185, h: 280 });
      stageHead.show();
      stageBoxes.forEach((b) => b.show());
    });
  },
};
