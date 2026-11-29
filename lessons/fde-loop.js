// The forward deployed loop, on one running engagement: an insurer's claims team.
// The launch bar slider decides how many prototype/validate loops are needed, when it ships,
// and how much time per claim the shipped tool saves.
const STAGES = ['Discover', 'Scope', 'Prototype', 'Validate', 'Deploy', 'Adopt', 'Generalise'];
const EVAL_N = 40;                         // real claims in the agreed eval set
const PASSES = [22, 29, 33, 35, 37];       // fully correct claims, prototype version 1..5
const DAYS = [4, 7, 10, 13, 16];           // day on site when each version was evaluated
const TEAM = 20;                           // claims handlers
const ADOPTION = [6, 11, 15, 17];          // handlers using the tool in weeks 1..4 after launch
const MANUAL_MIN = 38, ASSISTED_MIN = 21;  // minutes per claim by hand, and when the extraction is correct

export default {
  id: 'fde-loop',
  title: 'The forward deployed engineering loop',
  tagline: 'One engineer embedded with one customer: find the real problem, ship working software into their environment, bring the lessons home.',

  mechanism: [
    {
      h: 'What the role is',
      p: [
        'A forward deployed engineer works inside a customer\'s organisation, on the customer\'s data and systems, and is responsible for an outcome the customer cares about. The job is not to advise and not to demo. It is to get working software into production in an environment the engineer does not control.',
        'That is the difference from neighbouring roles. A solutions or sales engineer explains the product and builds demonstrations. A consultant delivers recommendations. A forward deployed engineer writes and operates production code on site. The role is usually traced to Palantir, which describes the contrast with a product engineer as one customer, many capabilities against one capability, many customers.',
      ],
    },
    {
      h: 'The loop',
      p: [
        'Discover: learn the workflow by watching the people who do it, and find the real problem, which is often not the one in the brief. Scope: choose a narrow slice that is valuable on its own and write down what success means as a number. Prototype: build something that runs on real customer data within days.',
        'Validate: measure it against the agreed criteria and loop back until it passes. Deploy: make it run in the customer\'s environment, with their security, identity and data rules. Adopt: get people to use it, because unused software has no value. Generalise: feed what was learned back into the product so the next customer does not start from zero.',
      ],
    },
    {
      h: 'Why the success criterion comes first',
      p: [
        'The launch bar is agreed before building, as a pass rate on real cases the customer recognises. It turns "is it good enough?" from an argument into a measurement, and it gives every prototype loop a list of concrete failures to work through.',
        'The bar is a trade-off, not a virtue. Set low, the tool ships early and saves less on every case; set high, it ships late and saves more. In this lesson a claim the tool extracts correctly takes 21 minutes, a claim it gets wrong falls back to the manual 38, and the slider moves the bar.',
      ],
      formula: 'minutes per claim = adoption × (pass × 21 + (1 − pass) × 38) + (1 − adoption) × 38',
    },
    {
      h: 'Why the loop closes',
      p: [
        'A single engagement produces one-off code. The company only benefits when the reusable parts, a connector, a parser, an evaluation harness, a pattern that worked, are handed to the product team and turned into features. Without that step each deployment costs as much as the first.',
        'This model fits best where the problem is critical to the customer and integration is hard. For small efficiency gains, an embedded engineer is rarely worth the cost.',
      ],
    },
  ],

  toolsNote: 'There is no dedicated tool for the loop. The toolkit is whatever gets from a messy real problem to measured, running software fastest.',
  tools: [
    { name: 'Notebooks and SQL', kind: 'data spikes', note: 'Load a sample of the customer\'s real data on day one and measure the problem: volumes, error rates, how much of the work a slice would cover.' },
    { name: 'Streamlit · Next.js', kind: 'rapid interfaces', note: 'Put a usable screen on a prototype in hours, so the people who do the work can try it and say what is wrong.' },
    { name: 'Model APIs and agent SDKs', kind: 'building blocks', note: 'Hosted or self-hosted models called from code, with tools and retrieval wired to the customer\'s systems.' },
    { name: 'Eval harness', kind: 'validation', note: 'A script that runs the current version over the agreed set of real cases and reports the pass rate and every failure. It is the scoreboard for the whole engagement.' },
    { name: 'Docker · Kubernetes · Terraform', kind: 'deployment', note: 'Package the system and describe its infrastructure as code so it can be installed and updated inside the customer\'s cloud account or data centre.' },
    { name: 'The vendor\'s own platform', kind: 'product', note: 'For example a data and AI platform such as Palantir Foundry. The engineer configures and extends it on site, and the gaps they hit become product requirements.' },
  ],

  pipeline: {
    stages: ['Customer problem', 'Forward deployed loop', 'System in production', 'Adoption', 'Product improvements'],
    active: 1,
    note: 'Every other lesson in this track is one part of the loop: framing, data integration, evaluation, deployment in the customer\'s environment, rollout, and feedback to the product.',
  },

  pitfalls: [
    'Building what the brief says without watching the work. The stated request is often a guess at a solution, not the problem.',
    'Starting without a written success criterion. Without a number agreed in advance, "done" is decided by whoever is most senior in the room.',
    'Stopping at a demo. A prototype on a laptop has not met the customer\'s security, identity, data and uptime requirements, and that is where much of the work is.',
    'Treating go-live as the finish. Value arrives only when people change how they work.',
    'Keeping the lessons on site. If nothing is generalised into the product, the tenth deployment is as expensive as the first.',
  ],

  takeaways: [
    'A forward deployed engineer ships production software inside a customer\'s environment and owns the outcome.',
    'The loop is discover, scope, prototype, validate, deploy, adopt, generalise.',
    'An agreed, measurable launch bar drives the prototype and validate loop.',
    'Generalising what was learned back into the product is what makes the model scale.',
  ],

  sources: [
    { title: 'Gergely Orosz, The Pragmatic Engineer, "What are Forward Deployed Engineers, and why are they so in demand?" (2025)', url: 'https://newsletter.pragmaticengineer.com/p/forward-deployed-engineers' },
    { title: 'Marc Andrusko, Andreessen Horowitz, "The Palantirization of everything" (2026)', url: 'https://a16z.com/the-palantirization-of-everything/' },
    { title: 'Joe Schmidt, Andreessen Horowitz, "Trading Margin for Moat: Why the Forward Deployed Engineer Is the Hottest Job in Startups" (2025)', url: 'https://a16z.com/services-led-growth/' },
  ],

  build(s) {
    const { u } = s;
    const bar = s.slider('bar', { label: 'Launch bar agreed with the customer: eval pass rate (%)', min: 70, max: 90, step: 5, value: 85 });

    // ---- everything below follows from the bar
    const rates = PASSES.map((p) => (p / EVAL_N) * 100);
    const shipAt = rates.findIndex((r) => r >= bar);           // index of the first version that clears the bar
    const pass = rates[shipAt] / 100;
    const perClaim = (using) => { const a = using / TEAM; return a * (pass * ASSISTED_MIN + (1 - pass) * MANUAL_MIN) + (1 - a) * MANUAL_MIN; };
    const finalMin = perClaim(ADOPTION[3]);

    // ---- the ring
    const C = { x: 250, y: 290 }, R = 178;
    const nodes = STAGES.map((label, i) => {
      const a = (-90 + (i * 360) / STAGES.length) * (Math.PI / 180);
      return s.circle({ x: C.x + R * Math.cos(a), y: C.y + R * Math.sin(a), r: 46, label, size: 14, tone: 'muted', variant: 'outline' });
    });
    const ring = nodes.map((n, i) => s.arrow({ from: n, to: nodes[(i + 1) % nodes.length], bend: -14, tone: 'muted', gap: 5 }));
    const again = s.arrow({ from: nodes[3], to: nodes[2], bend: -52, tone: 'amber', dashed: true, width: 2.5, gap: 5, opacity: 0, progress: 0 });
    s.text({ x: C.x, y: 246, text: 'time per claim', size: 15, tone: 'muted' });
    const mins = s.number({ x: C.x, y: 288, value: MANUAL_MIN, digits: 1, size: 40, weight: 700, tone: 'ink' });
    s.text({ x: C.x, y: 330, text: 'minutes', size: 15, tone: 'muted' });

    // ---- the evidence on the right
    const title = s.text({ x: 742, y: 56, text: 'The engagement', size: 25, weight: 700, tone: 'ink' });
    const note = s.text({ x: 742, y: 108, text: 'An insurer wants claims handled faster.\nOne engineer joins the claims team to make that happen.', size: 16, tone: 'ink' });
    const lead = s.text({ x: 742, y: 300, text: 'seven stages,\none customer,\none measurable outcome', size: 24, tone: 'muted' });
    const pts = (n, shipped) => PASSES.map((p, i) => ({ x: DAYS[i], y: rates[i], r: 8, tone: rates[i] >= bar ? 'green' : 'rose', opacity: i < n ? 1 : 0 }));
    const line = (n) => PASSES.map((p, i) => [DAYS[Math.min(i, Math.max(n - 1, 0))], rates[Math.min(i, Math.max(n - 1, 0))]]);
    const evalPlot = s.plot({
      x: 742, y: 338, w: 472, h: 368, xRange: [0, 20], yRange: [40, 100], xLabel: 'day on site', title: `eval pass rate (%) on ${EVAL_N} real claims`, opacity: 0,
      lines: [{ x1: 0, y1: bar, x2: 20, y2: bar, tone: 'amber', width: 2, dashed: true, opacity: 1 }],
      series: [{ points: line(0), tone: 'violet', width: 2.5, opacity: 0 }],
      points: pts(0),
      marks: [{ x: 18, y: Math.min(bar + 1, 97), tone: 'amber', r: 0.1, label: `bar ${bar}%`, opacity: 1 }],
    });
    const WHERE = [['read the PDF report', 6], ['re-key into system A', 12], ['re-key into system B', 9], ['decide the claim', 7], ['write to the customer', 4]]; // sums to MANUAL_MIN
    const watch = s.bars({ x: 742, y: 330, w: 472, h: 330, horizontal: true, labels: WHERE.map((r) => r[0]), values: WHERE.map(() => 0), max: 14, digits: 0, labelW: 196, tone: 'blue', hl: [1, 2], hlTone: 'amber', title: `where the ${MANUAL_MIN} minutes go (observed)`, opacity: 0 });
    const adopt = s.bars({ x: 742, y: 464, w: 472, h: 148, values: [0, 0, 0, 0], labels: ['week 1', 'week 2', 'week 3', 'week 4'], max: TEAM, digits: 0, tone: 'green', title: `handlers using it, of ${TEAM}`, opacity: 0 });

    const at = (i) => {
      nodes.forEach((n, j) => {
        if (j < i) n.set({ tone: 'green', variant: 'soft', glow: false });
        else if (j === i) n.set({ tone: 'amber', variant: 'soft', glow: true });
        else n.set({ tone: 'muted', variant: 'outline', glow: false });
      });
      ring.forEach((a, j) => a.set({ tone: j < i ? 'green' : 'muted' }));
      title.set({ text: STAGES[i] });
    };

    s.step('One engineer, one customer', `A forward deployed engineer is embedded with one customer and owns the outcome end to end. Here: an insurer whose claims handlers spend ${MANUAL_MIN} minutes on each claim. The work moves round a loop of seven stages.`, () => {});

    s.step('Discover', 'Start on site, with the people doing the work. Two days beside the claims handlers show where the time goes: 21 of the 38 minutes are re-keying data from PDF reports into two systems. That was not in the brief; it was found by watching.', () => {
      at(0);
      lead.hide();
      note.set({ text: 'Two days beside the claims handlers. They re-key data\nfrom PDF reports into two systems, claim after claim.' });
      watch.set({ opacity: 1, values: WHERE.map((r) => r[1]) });
    });

    s.step('Scope', `Pick one narrow slice that matters and write down what done means before building: extract 12 fields from motor claims, with at least ${bar}% of ${EVAL_N} real claims fully correct. That bar becomes the line on the chart.`, () => {
      at(1);
      note.set({ text: `Slice: 12 fields from motor claims only.\nDone means: ${bar}% of ${EVAL_N} real claims fully correct.` });
      watch.hide();
      evalPlot.show();
    });

    s.step('Prototype', `Build working software on the customer's real data within days. By day ${DAYS[0]} a rough extractor runs on real claims. A prototype that can be measured is worth more than a specification that cannot.`, () => {
      at(2);
      note.set({ text: `Day ${DAYS[0]}: a rough extractor runs on real claims.\nIt is ugly, and it can be measured.` });
      evalPlot.set({ lines: [{ x1: 0, y1: bar, x2: 20, y2: bar, tone: 'amber', width: 2, dashed: true, opacity: 1 }, { x1: DAYS[0], y1: 40, x2: DAYS[0], y2: 100, tone: 'muted', width: 1.5, dashed: true, opacity: 1 }] });
    });

    s.step('Validate', `Run it on the agreed eval set: ${PASSES[0]} of ${EVAL_N} claims come out fully correct, ${rates[0].toFixed(0)}%. That is below the ${bar}% bar, and there is now a list of ${EVAL_N - PASSES[0]} concrete failures to read.`, () => {
      at(3);
      note.set({ text: `Version 1: ${PASSES[0]} of ${EVAL_N} correct (${rates[0].toFixed(0)}%). Below the bar.\n${EVAL_N - PASSES[0]} failures, each one a real claim to look at.` });
      evalPlot.set({ points: pts(1), series: [{ points: line(1), tone: 'violet', width: 2.5, opacity: 1 }] });
    });

    s.step('Loop until it passes', `Read the failures, fix the biggest cause, run again. Each loop takes about three days. Version ${shipAt + 1}, on day ${DAYS[shipAt]}, gets ${PASSES[shipAt]} of ${EVAL_N} right (${rates[shipAt].toFixed(1)}%) and clears the bar.`, () => {
      again.set({ opacity: 1, progress: 1 });
      title.set({ text: 'Fix and re-run' });
      note.set({ text: `${shipAt} more ${shipAt === 1 ? 'loop' : 'loops'}: version ${shipAt + 1} on day ${DAYS[shipAt]} gets\n${PASSES[shipAt]} of ${EVAL_N} correct (${rates[shipAt].toFixed(1)}%). The bar is cleared.` });
      evalPlot.set({ points: pts(shipAt + 1), series: [{ points: line(shipAt + 1), tone: 'violet', width: 2.5, opacity: 1 }] });
    });

    s.step('Deploy', 'Now it has to run where the customer\'s data lives: inside their cloud account, connected to their claims system, behind their login, with logs and access rules. This is production code in someone else\'s environment, not a demo.', () => {
      at(4);
      again.set({ opacity: 0.3 });
      note.set({ text: 'Installed in the insurer’s own cloud account, wired to\nthe claims system, behind their login, with audit logs.' });
    });

    s.step('Drive adoption', `Unused software is worth nothing. Training and quick fixes take use from ${ADOPTION[0]} to ${ADOPTION[3]} of ${TEAM} handlers in four weeks, and the average time per claim falls from ${MANUAL_MIN} to ${finalMin.toFixed(1)} minutes.`, () => {
      at(5);
      note.set({ text: `Sat with the team again, fixed what slowed them down.\nWeek 4: ${ADOPTION[3]} of ${TEAM} use it on every claim.` });
      evalPlot.set({ y: 270, h: 232 });
      adopt.set({ opacity: 1, values: ADOPTION });
      mins.set({ value: finalMin, tone: 'green' }).pulse();
    });

    s.step('Generalise', 'What was learned goes back to the product: the PDF table parser and the eval harness become features, so the next customer starts further ahead. Then the loop begins again on the next problem.', () => {
      at(6);
      note.set({ text: 'The PDF table parser and the eval harness go back\nto the product team, ready for the next customer.' });
      ring[6].set({ tone: 'amber', flow: true, width: 3 });
    });

    s.step('The loop, and the trade-off', `Seven stages, one customer, one number that moved: ${MANUAL_MIN} to ${finalMin.toFixed(1)} minutes. Move the launch bar: a lower bar ships sooner and saves less per claim, a higher one ships later and saves more.`, () => {
      nodes.forEach((n) => n.set({ tone: 'green', variant: 'soft', glow: false }));
      ring.forEach((a) => a.set({ tone: 'green', flow: false, width: 2 }));
      title.set({ text: `Shipped on day ${DAYS[shipAt]}` });
      note.set({ text: `Bar ${bar}%: version ${shipAt + 1} cleared it at ${rates[shipAt].toFixed(1)}%.\nTime per claim: ${MANUAL_MIN} → ${finalMin.toFixed(1)} minutes.` });
    });
  },
};
