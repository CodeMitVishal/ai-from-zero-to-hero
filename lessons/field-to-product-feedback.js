// Feeding field learnings back into the product: six deployments in a row, each needing some
// of the same things the product lacks. A policy decides when a repeated bespoke build is
// turned into a reusable product piece. Day counts are illustrative; all totals are computed.
const CUSTOMERS = ['bank', 'insurer', 'retailer', 'airline', 'hospital', 'utility'];
const GAPS = ['ERP', 'PDF', 'SSO', 'flow', 'evals', 'one-off'];
const GAP_NAMES = ['ERP connector', 'PDF table parser', 'SSO adapter', 'approval flow', 'eval suite', 'one-off request'];
const ONE_OFF = 5; // a different special request at every customer: never the same thing twice
// 1 = this customer needs something the product does not have yet
const NEEDS = [
  [1, 1, 1, 0, 1, 1],
  [1, 0, 1, 1, 1, 1],
  [0, 1, 1, 1, 1, 1],
  [1, 1, 1, 0, 1, 1],
  [1, 0, 1, 1, 1, 1],
  [0, 1, 1, 1, 1, 1],
];
const BASE = 5;       // days every deployment takes regardless: scoping, install, training
const BESPOKE = 8;    // days to build one missing piece for one customer
const EXTRA = 8;      // extra days to make that piece general: configurable, documented, tested
const REUSE = 1;      // days to configure a piece the product already has
const POLICIES = [
  { value: '1', label: 'Generalise at first sight', k: 1 },
  { value: '2', label: 'Generalise at the 2nd customer', k: 2 },
  { value: '3', label: 'Generalise at the 3rd customer', k: 3 },
  { value: 'never', label: 'Never: stay bespoke', k: Infinity },
];

/** Days of gap work for every customer and gap under "generalise at the k-th customer that needs it". */
function simulate(k) {
  const seen = GAPS.map(() => 0);
  return NEEDS.map((row) => row.map((need, j) => {
    if (!need) return 0;
    const nth = j === ONE_OFF ? 1 : ++seen[j]; // a one-off is always a first occurrence
    if (nth < k) return BESPOKE;
    if (nth === k) return BESPOKE + EXTRA;
    return REUSE;
  }));
}

export default {
  id: 'field-to-product-feedback',
  title: 'Feeding field learnings back into product',
  tagline: 'Record what each deployment had to build by hand, and turn the repeats into product so the next one is faster.',

  mechanism: [
    {
      h: 'What the field learns',
      p: [
        'Every customer deployment runs into things the product cannot do yet: a system it has no connector for, a document format it cannot parse, an approval step the customer insists on. A forward deployed engineer builds what is missing so the customer can go live.',
        'That bespoke work is also information. It is a list, written by real use, of where the product ends. If the list stays in one engineer\'s head or one customer\'s repository, the next deployment pays for the same discoveries again.',
      ],
    },
    {
      h: 'The loop after each deployment',
      p: [
        'After each deployment, record what was built bespoke and why the product could not do it. Tag each item so the same gap at a second and third customer is counted as one recurring gap and not as three separate stories.',
        'Then decide per item. Keep it custom when it is specific to one customer. Generalise it when it recurs. Decline it when it pulls the product somewhere it should not go. The count of customers who needed it is the main evidence.',
      ],
    },
    {
      h: 'What generalising produces',
      p: [
        'A repeated solution becomes a reusable artefact: a connector, a template, a packaged MCP server, an agent skill, an evaluation suite, a written playbook. Building it properly costs more than the bespoke version, because it has to be configurable, documented and tested beyond one customer\'s data.',
        'Model failures travel the same way. A complaint that "it gets dates wrong" changes nothing. A set of concrete failing cases, with inputs and expected outputs, can be added to the shared evaluation suite and handed to the product or research team.',
      ],
      formula: 'days(deployment) = base + Σ gaps { bespoke  |  bespoke + generalise  |  reuse }',
    },
    {
      h: 'Flywheel or services trap',
      p: [
        'When the loop runs, each deployment makes the next one faster and work shifts from services to product. When it does not, every deployment stays as slow as the first, and the company is in practice a custom-services business: bespoke builds that are hard to maintain, sold at services margins.',
        'The loop is easy to describe and hard to keep going. The deployment that generalises a piece is slower than one that only patches the customer in front of it, and the deadline belongs to that customer. In many field teams this step does not happen by default. It needs time set aside and someone who owns it.',
      ],
    },
  ],

  toolsNote: 'Nothing here is specialised software. The work is making bespoke builds visible and countable, and giving reusable pieces a home.',
  tools: [
    { name: 'Linear · Jira', kind: 'issue tracker', note: 'One issue per product gap, linked to every customer who hit it. The link count is the evidence for the keep, generalise or decline decision.' },
    { name: 'Post-deployment review', kind: 'written practice', note: 'A short document after each go-live: what was built bespoke, why the product could not do it, what should move into the product. It is the input to everything else.' },
    { name: 'Template and component repositories', kind: 'internal code', note: 'A shared, versioned place for connectors, prompt templates and pipeline pieces, so the second deployment installs a package instead of copying code from the first customer.' },
    { name: 'Packaged MCP servers', kind: 'reusable connector', note: 'A connector written once as a Model Context Protocol server exposes a system\'s data and actions to any compatible agent, so it can be installed at the next customer and only configured.' },
    { name: 'Agent skills', kind: 'reusable know-how', note: 'A folder of instructions, scripts and reference files that an agent loads when a task calls for it. A procedure worked out at one customer becomes something every deployment can load.' },
    { name: 'Shared eval suites', kind: 'evaluation', note: 'Failing cases found in the field are added as test cases that every later model, prompt and product change is run against.' },
  ],

  pipeline: {
    stages: ['Scope', 'Build & deploy', 'Operate', 'Review what was bespoke', 'Tag recurring gaps', 'Generalise into product', 'Next deployment starts ahead'],
    active: 4,
    note: 'This is the stage that closes the loop: what was learned at the end of one deployment changes where the next one begins.',
  },

  pitfalls: [
    'Skipping the write-up because the customer is live and the next one is waiting. The gap is then rediscovered, and rebuilt, at full cost.',
    'Generalising from a single customer. One example does not show which parts vary, so the abstraction is often wrong and the extra effort is wasted if the need never recurs.',
    'Putting every request into the product. Some requests are specific to one customer and should stay custom or be declined.',
    'Reporting model problems as anecdotes. Without concrete failing cases nobody can reproduce, measure or fix them.',
    'Assuming the loop runs by itself. Unless someone owns it and has time for it, deployments stay bespoke and margins stay those of a services business.',
  ],

  takeaways: [
    'After every deployment, record what was built bespoke and why the product could not do it.',
    'Count how many customers hit each gap, then decide per item: keep custom, generalise or decline.',
    'Generalising costs more once and pays back at every later customer who has the same need.',
    'Without this loop a deployment business becomes custom services. With it, each deployment makes the next one faster.',
  ],

  sources: [
    { title: 'Gergely Orosz, The Pragmatic Engineer, "What are Forward Deployed Engineers, and why are they so in demand?" (2025)', url: 'https://newsletter.pragmaticengineer.com/p/forward-deployed-engineers' },
    { title: 'Marc Andrusko, Andreessen Horowitz, "The Palantirization of everything" (2026)', url: 'https://a16z.com/the-palantirization-of-everything/' },
    { title: 'Joe Schmidt, Andreessen Horowitz, "Trading Margin for Moat: Why the Forward Deployed Engineer Is the Hottest Job in Startups" (2025)', url: 'https://a16z.com/services-led-growth/' },
    { title: 'Model Context Protocol: Architecture overview', url: 'https://modelcontextprotocol.io/docs/learn/architecture' },
  ],

  build(s) {
    const { u } = s;
    const polKey = s.select('policy', { label: 'When to generalise a repeated gap', options: POLICIES.map((p) => ({ value: p.value, label: p.label })), value: '2' });
    const policy = POLICIES.find((p) => p.value === polKey) || POLICIES[1];
    const k = policy.k;
    const never = k === Infinity;
    const N = CUSTOMERS.length;

    // ---- the real numbers
    const effort = simulate(k);
    const flat = simulate(Infinity);
    const days = effort.map((row) => BASE + u.sum(row));
    const flatDays = flat.map((row) => BASE + u.sum(row));
    const tally = (n) => GAPS.map((g, j) => (j === ONE_OFF ? Math.min(n, 1) : u.sum(NEEDS.slice(0, n).map((row) => row[j]))));
    const genCells = (n) => { const out = []; effort.slice(0, n).forEach((row, r) => row.forEach((v, c) => { if (v === BESPOKE + EXTRA) out.push([r, c]); })); return out; };
    const inProduct = (n) => [...new Set(genCells(n).filter(([, c]) => c !== ONE_OFF).map(([, c]) => c))].sort((a, b) => a - b);
    const reused = (n) => u.sum(effort.slice(0, n).map((row) => row.filter((v) => v === REUSE).length));
    const needed = (n) => u.sum(NEEDS.slice(0, n).map((row) => u.sum(row)));
    const total = (n) => u.sum(days.slice(0, n));
    const flatTotal = (n) => u.sum(flatDays.slice(0, n));
    const peak = days.indexOf(Math.max(...days));
    const slower = days.map((d, i) => d > flatDays[i]);
    const nSlower = slower.filter(Boolean).length;
    const wasted = effort.filter((row) => row[ONE_OFF] === BESPOKE + EXTRA).length * EXTRA;
    const saved = flatTotal(N) - total(N);
    const firstFast = days.findIndex((d, i) => d < flatDays[i]);
    const reuse3 = effort[2].filter((v) => v === REUSE).length;
    const oneOffs2 = genCells(2).filter(([, c]) => c === ONE_OFF).length; // one-off requests made reusable in the first two deployments

    // ---- layout: effort grid on the left, days per deployment on the right
    const legend = s.text({ x: 500, y: 24, size: 15, tone: 'muted', text: `days per gap:  ${BESPOKE} = built bespoke  ·  ${BESPOKE + EXTRA} = built and made reusable  ·  ${REUSE} = reused from the product  ·  plus ${BASE} days base` });
    const MX = 269, MY = 255;
    const grid = s.matrix({ x: MX, y: MY, cell: 50, gap: 6, values: NEEDS.map(() => GAPS.map(() => 0)), range: [0, BESPOKE + EXTRA], showValues: true, digits: 0, tone: 'amber', rowLabels: CUSTOMERS, colLabels: GAPS, title: 'six deployments, in order' });
    const tallyRow = s.matrix({ x: MX, y: 459, cell: 50, gap: 6, values: [tally(0)], range: [0, N], showValues: true, digits: 0, tone: 'blue', rowLabels: ['seen at'], opacity: 0 });
    const decHead = s.text({ x: 92, y: 507, anchor: 'end', size: 13.5, mono: true, tone: 'muted', text: 'decision', opacity: 0 });
    const colX = (c) => MX - 165 + 25 + c * 56;
    const decisions = GAPS.map((g, c) => s.text({ x: colX(c), y: 507, size: 13.5, weight: 600, text: 'custom', tone: 'muted', opacity: 0 }));
    const setDecisions = (n) => { const t = tally(n); decisions.forEach((d, c) => { const prod = t[c] >= k; d.set({ text: prod ? 'product' : 'custom', tone: prod ? 'green' : 'muted' }); }); };

    const marksAt = (n, { callout = false, flatLabel = 0 } = {}) => [
      ...days.map((d, i) => ({ x: i + 1, y: d, tone: callout && i === peak && slower[i] ? 'amber' : 'green', r: callout && i === peak && slower[i] ? 10 : 6, label: i < n ? (callout && i === peak && slower[i] ? `${d} vs ${flatDays[i]} bespoke` : `${d}`) : '', opacity: i < n ? 1 : 0 })),
      { x: 5.6, y: flatDays[N - 1], tone: 'rose', r: 0.1, label: never ? '' : `bespoke: ${flatDays[N - 1]} each`, opacity: flatLabel },
    ];
    const line = (arr, n) => arr.map((d, i) => [Math.min(i, Math.max(n - 1, 0)) + 1, arr[Math.min(i, Math.max(n - 1, 0))]]);
    const plot = s.plot({
      x: 725, y: 215, w: 510, h: 290, xRange: [0.5, 6.5], yRange: [0, 100], ticks: false, xLabel: 'deployment 1 to 6, in order', yLabel: 'days', title: 'days per deployment',
      series: [{ points: line(flatDays, 1), tone: 'rose', width: 2.5, dashed: true, opacity: 0 }, { points: line(days, 1), tone: 'green', width: 3.5 }],
      marks: marksAt(0),
    });
    const boxA = s.box({ x: 597, y: 412, w: 245, h: 66, label: '', sub: 'with this policy', tone: 'green', opacity: 0 });
    const boxB = s.box({ x: 853, y: 412, w: 245, h: 66, label: '', sub: 'if every gap stays bespoke', tone: 'rose', opacity: 0 });
    const prodText = s.text({ x: 725, y: 474, size: 16, weight: 600, tone: 'green', text: '', opacity: 0 });
    const reuseText = s.text({ x: 725, y: 508, size: 16, tone: 'ink', text: '', opacity: 0 });

    const reveal = (n, opts = {}) => {
      grid.set({ values: effort.map((row, r) => (r < n ? row : GAPS.map(() => 0))) });
      tallyRow.set({ values: [tally(n)] });
      plot.set({ series: [{ points: line(flatDays, n), tone: 'rose', width: 2.5, dashed: true, opacity: opts.flat ? 1 : 0 }, { points: line(days, n), tone: 'green', width: 3.5 }], marks: marksAt(n, { callout: opts.callout, flatLabel: opts.flat ? 1 : 0 }) });
      const p = inProduct(n);
      prodText.set({ text: p.length ? `in the product now: ${p.map((c) => GAPS[c]).join(', ')}` : 'in the product now: nothing yet' });
      reuseText.set({ text: `needs met by reuse so far: ${reused(n)} of ${needed(n)}` });
      boxA.set({ label: `${total(n)} days` });
      boxB.set({ label: `${flatTotal(n)} days` });
    };
    const list = (cols) => cols.map((c) => GAP_NAMES[c]).join(', ');

    s.step('Customer 1: build what is missing', `The first deployment is at a bank. The product lacks ${u.sum(NEEDS[0])} things this customer needs, so the field engineer builds each one: ${effort[0].filter((v) => v).join(' + ')} days, plus ${BASE} days base. ${days[0]} days in all.${k === 1 ? ' Under this policy each is made reusable at once, which doubles the work.' : ''}`, () => {
      reveal(1);
    });

    s.step('Write down what was bespoke', 'Before moving on, record each bespoke build and why the product could not do it. The blue row counts how many customers have needed each gap so far. After one deployment every count is 1.', () => {
      tallyRow.show().pulse();
    });

    s.step('Customer 2: the same gaps again', `The insurer needs ${u.sum(NEEDS[1])} things, and ${NEEDS[1].filter((v, j) => v && NEEDS[0][j] && j !== ONE_OFF).length} of them are the same as at the bank. Because the first build was recorded and tagged, the tally shows the repeat. This deployment takes ${days[1]} days.`, () => {
      reveal(2);
    });

    s.step('Decide per item', never
      ? 'For each gap there are three choices: keep it custom, generalise it into the product, or decline it. Under this policy nothing is ever generalised, so every column stays custom however often it repeats.'
      : `For each gap there are three choices: keep it custom, generalise it, or decline it. The rule here: once ${k === 1 ? 'one customer has' : `${k} customers have`} needed it, it goes into the product. So far that means ${tally(2).filter((t) => t >= k).length} of ${GAPS.length} columns${tally(2)[ONE_OFF] >= k ? ', the one-off requests included' : ''}.`, () => {
      decHead.show();
      setDecisions(2);
      decisions.forEach((d) => d.show());
    });

    s.step('Turn the repeat into product', never
      ? 'Generalising would mean rebuilding a piece as a connector, template, MCP server, skill or eval suite that any deployment can install. Here that never happens. Each customer keeps a private copy that someone has to maintain.'
      : `Ringed cells are where a piece was rebuilt to be reusable: configurable, documented, tested. That costs ${BESPOKE + EXTRA} days instead of ${BESPOKE}. ${inProduct(2).length ? `Now in the product: ${list(inProduct(2))}${oneOffs2 ? `, plus ${oneOffs2} one-offs nobody else needs` : ''}.` : 'Nothing has reached the threshold yet.'}`, () => {
      grid.set({ hl: genCells(2) });
      prodText.show();
    });

    s.step(never ? 'Customer 3: built again' : reuse3 ? (reused(2) ? 'Customer 3: more reuse' : 'Customer 3: first reuse') : 'Customer 3: still building', `The retailer needs ${u.sum(NEEDS[2])} things. ${reuse3 ? `${reuse3} of them now exist in the product and take ${REUSE} day each to configure.` : 'None of them exists in the product yet, so each is built by hand again.'} The deployment takes ${days[2]} days, against ${flatDays[2]} with no reuse at all.${days[2] > flatDays[2] ? ' The extra days went into making pieces reusable.' : ''}`, () => {
      reveal(3);
      grid.set({ hl: genCells(3) });
      setDecisions(3);
      reuseText.show();
    });

    s.step('Customers 4 to 6', `The pattern continues. The last three deployments take ${days[3]}, ${days[4]} and ${days[5]} days. ${reused(N)} of ${needed(N)} needs across all six customers were met by reuse.`, () => {
      reveal(N);
      grid.set({ hl: genCells(N) });
      setDecisions(N);
    });

    s.step('Against staying bespoke', never
      ? `With no feedback into the product, every deployment after the first costs ${flatDays[N - 1]} days, for ever. Six deployments take ${total(N)} days and the seventh will cost the same as the second. This is the services trap.`
      : `The dashed line is the same six customers with nothing generalised: about ${flatDays[N - 1]} days each, ${flatTotal(N)} in total. With this policy the total is ${total(N)}, ${saved >= 0 ? `${saved} days less` : `${-saved} days more`}, and the gap widens with every further customer.`, () => {
      reveal(N, { flat: true });
      boxA.show(); boxB.show();
    });

    s.step('The upfront cost is real', nSlower
      ? `${nSlower} deployment${nSlower > 1 ? 's were' : ' was'} slower than a purely bespoke one, the worst at ${days[peak]} days against ${flatDays[peak]}. That is when the deadline says "just patch this customer". The first deployment that beats bespoke is number ${firstFast + 1}.`
      : 'No deployment was slower than bespoke, because nothing extra was ever built. No deployment was faster either. Skipping the investment feels free on every single project.', () => {
      reveal(N, { flat: true, callout: true });
      reuseText.set({ text: `deployments slower than bespoke: ${nSlower} of ${N}`, tone: 'amber', weight: 600 });
    });

    s.step('Not everything belongs in product', `The last column is a different special request at every customer. ${k === 1 ? `Generalising at first sight spent ${wasted} extra days making six one-offs reusable for nobody.` : 'It never repeats, so it stays custom.'} One example cannot show which parts of a solution vary.`, () => {
      grid.set({ hlCol: ONE_OFF });
    });

    s.step('Failures go back too', 'The eval column is the other half of the loop. Model failures found on site return as concrete failing cases added to a shared suite, so product and research teams can reproduce them and every later change is tested against them.', () => {
      grid.set({ hlCol: 4 });
    });

    s.step(never ? 'The services trap' : 'The flywheel', never
      ? `Six deployments, ${total(N)} days, nothing reusable left behind. Switch the policy to see what recording, counting and generalising would change.`
      : `Record what was bespoke, count the repeats, generalise what recurs. Here that turned ${flatTotal(N)} days into ${total(N)} and left ${inProduct(N).length} reusable pieces. In practice this step is often skipped, so it has to be owned and scheduled.`, () => {
      grid.set({ hlCol: -1 });
      reveal(N, { flat: true });
      reuseText.set({ tone: 'ink', weight: 500 });
      (never ? boxB : boxA).glow();
    });
  },
};
