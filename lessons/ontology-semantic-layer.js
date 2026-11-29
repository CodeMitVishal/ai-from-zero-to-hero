// Ontology and semantic layer: two raw tables become objects and links, one metric is
// defined once, and an agent writes through a governed action. All numbers are computed
// from the five order rows below.
const CUSTOMERS = [
  { code: 'C017', name: 'Acme' },
  { code: 'C022', name: 'Bolt' },
  { code: 'C031', name: 'Cree' },
];
const ORDERS = [
  { id: 1, cust: 'C017', amt: 120, stat: 'P', rfnd: 0 },
  { id: 2, cust: 'C017', amt: 80, stat: 'P', rfnd: 20 },
  { id: 3, cust: 'C022', amt: 200, stat: 'X', rfnd: 0 },
  { id: 4, cust: 'C022', amt: 50, stat: 'P', rfnd: 0 },
  { id: 5, cust: 'C031', amt: 150, stat: 'P', rfnd: 50 },
];
const REFUND = 60; // what the agent asks to refund
const sum = (rows, f) => rows.reduce((a, r) => a + f(r), 0);
// three home-made answers to "what was revenue?"
const HOMEMADE = [
  (o) => sum(o, (r) => r.amt),                                  // finance dashboard: forgot cancelled orders and refunds
  (o) => sum(o.filter((r) => r.stat === 'P'), (r) => r.amt),    // sales report: forgot refunds
  (o) => sum(o, (r) => r.amt - r.rfnd),                         // agent's own SQL: forgot cancelled orders
];
// the one shared definition
const netRevenue = (o) => sum(o.filter((r) => r.stat === 'P'), (r) => r.amt - r.rfnd);

export default {
  id: 'ontology-semantic-layer',
  title: 'Ontology and semantic layer',
  tagline: 'A layer that maps raw tables to the things, measures and actions the business talks about, so people and agents share one meaning.',

  mechanism: [
    {
      h: 'The gap between tables and meaning',
      p: [
        'Operational databases are designed for the application that writes to them. Tables and columns have terse names, statuses are single-letter codes, and one business concept is spread over several tables joined by keys. The knowledge needed to read them lives in a few people\'s heads.',
        'Every dashboard, report and script then re-implements that knowledge in its own query, and they drift apart. Two teams report different revenue for the same month and both queries run without error.',
      ],
    },
    {
      h: 'Objects, properties, links',
      p: [
        'An ontology, in the sense used by data platforms, is a mapping from tables to business concepts. An object type represents a kind of real-world thing, such as Customer or Order, and is backed by the rows of a dataset. Properties are its attributes, mapped from columns and given readable names and decoded values. Link types are relationships between objects, mapped from foreign keys.',
        'Nothing is copied or cleaned by this. The layer is a description on top of the data, so the question changes from "which tables do I join" to "which orders did this customer place".',
      ],
    },
    {
      h: 'Metrics defined once',
      p: [
        'A semantic or metrics layer applies the same idea to numbers. Each measure is declared once: its formula, the filters that apply and the joins it needs. Tools then ask for the metric by name and the layer generates the query.',
        'The benefit is consistency. Whoever asks for net revenue gets the same definition. The risk is the mirror image: a wrong join or filter encoded once is wrong everywhere, so definitions need review and tests like any other code.',
      ],
      formula: 'net_revenue = Σ (amount − refund)  over orders where status = paid',
    },
    {
      h: 'Actions, and why agents need them',
      p: [
        'Reading is half of it. An action type is a named, permissioned write operation with its own validation, for example "refund order", which checks who is asking and whether the order is in a state that allows it, applies the change and records it. Functions hold business logic that actions and applications share.',
        'For an LLM agent this is the practical point. It is given a small set of typed tools over objects and actions, not free-form SQL over hundreds of tables. Fewer, well-named, permission-checked operations are easier for the model to use correctly, and they limit what a prompt injection can make it do.',
      ],
    },
  ],

  toolsNote: 'Two families share the idea. Ontology platforms model objects, links and actions; metrics layers model measures and dimensions. Both sit between raw tables and whoever asks.',
  tools: [
    { name: 'Palantir Foundry Ontology', kind: 'ontology platform', note: 'Maps datasets to object types with properties and link types, and adds action types and functions, so applications and agents read and write through the same governed model.' },
    { name: 'dbt Semantic Layer (MetricFlow)', kind: 'metrics layer', note: 'Semantic models, with their entities and dimensions, and the metrics built on them are declared in YAML next to the dbt models; MetricFlow turns a request for a metric into the SQL with the right joins and filters.' },
    { name: 'Cube', kind: 'semantic layer', note: 'A data model of measures and dimensions served through SQL, REST and GraphQL interfaces, with access rules and caching in the same layer.' },
    { name: 'LookML (Looker)', kind: 'modelling language', note: 'Defines dimensions, measures and joins once in version-controlled files; every Looker chart is generated from those definitions.' },
    { name: 'AtScale', kind: 'semantic layer', note: 'Presents warehouse tables to BI tools as a governed model of measures and hierarchies, translating their queries to the warehouse.' },
    { name: 'Knowledge graphs (Neo4j, RDF/OWL)', kind: 'graph model', note: 'Store entities and relationships as nodes and edges. RDF and OWL are the formal standards for ontologies in the academic sense, a narrower meaning than the platform term.' },
  ],

  pipeline: {
    stages: ['Source systems', 'Ingest', 'Raw tables', 'Ontology / semantic layer', 'Dashboards and apps', 'Agent tools'],
    active: 3,
    note: 'The layer sits between ingested data and everything that consumes it. For an agent it is the context-assembly step: it decides what the model can see and do.',
  },

  pitfalls: [
    'Expecting the layer to clean data. It maps and names; duplicates and bad values pass straight through.',
    'Encoding a wrong join or filter in a shared definition. It is then wrong in every report at once, so definitions need tests.',
    'Confusing a platform\'s "ontology" with RDF/OWL ontologies. The platform term covers objects, links and also actions; the academic term is about formal knowledge representation.',
    'Giving an agent raw SQL access "for flexibility". It will reinvent metrics inconsistently, and a prompt injection can then reach every table.',
    'Putting the rules in the prompt. Validation and permissions belong in the action, where they hold whatever the model is told.',
  ],

  takeaways: [
    'An ontology maps tables to objects, properties and links that match how the business talks.',
    'A semantic layer defines each metric once, so every consumer computes it the same way.',
    'Actions are named, validated, permissioned writes; applications and agents change data only through them.',
    'Agents work better and more safely with a few typed tools over this layer than with free-form SQL.',
  ],

  sources: [
    { title: 'Palantir Foundry documentation: Ontology overview', url: 'https://www.palantir.com/docs/foundry/ontology/overview' },
    { title: 'dbt documentation: About MetricFlow', url: 'https://docs.getdbt.com/docs/build/about-metricflow' },
    { title: 'Marc Andrusko, Andreessen Horowitz, "The Palantirization of everything" (2026)', url: 'https://a16z.com/the-palantirization-of-everything/' },
  ],

  build(s) {
    const layer = s.toggle('layer', { label: 'Shared metric definition (semantic layer)', value: true });
    const pick = Number(String(s.select('order', { label: `Order the agent tries to refund ${REFUND} on`, options: ORDERS.map((o) => `#${o.id}`), value: '#1' })).slice(1));

    // ---- the action, evaluated for real
    const target = ORDERS.find((o) => o.id === pick);
    const paid = target.stat === 'P';
    const within = target.rfnd + REFUND <= target.amt;
    const allowed = paid && within;
    const after = ORDERS.map((o) => (allowed && o.id === pick ? { ...o, rfnd: o.rfnd + REFUND } : o));
    const answers = (orders) => (layer ? HOMEMADE.map(() => netRevenue(orders)) : HOMEMADE.map((f) => f(orders)));
    const home = HOMEMADE.map((f) => f(ORDERS));
    const net = netRevenue(ORDERS), netAfter = netRevenue(after);
    const describe = (o) => (o.stat === 'P' ? `paid ${o.amt}${o.rfnd ? `−${o.rfnd}` : ''}` : 'cancelled');

    // ---- left column: raw tables first, later the agent's tools and the action
    const pad = (v, n) => String(v).padEnd(n);
    const custTable = s.code({ x: 186, y: 112, w: 332, title: 'T_CUST_01 · raw table', lines: [`${pad('cust_cd', 9)}nm`, ...CUSTOMERS.map((c) => `${pad(c.code, 9)}${c.name}`)] });
    const orderTable = s.code({ x: 186, y: 312, w: 332, title: 'ORD_HDR · raw table', lines: [`${pad('ord_id', 7)}${pad('cust_cd', 8)}${pad('amt', 5)}${pad('stat', 5)}rfnd`, ...ORDERS.map((o) => `${pad(o.id, 7)}${pad(o.cust, 8)}${pad(o.amt, 5)}${pad(o.stat, 5)}${o.rfnd}`)] });
    const tools = s.code({ x: 186, y: 112, w: 332, title: 'tools the agent is given', opacity: 0, lines: ['getCustomer(name)', 'listOrders(customer)', 'netRevenue(customer?)', 'refundOrder(order, amount)'] });
    const rules = (done) => [
      `${pad('rule', 27)}${done ? 'result' : ''}`,
      `${pad('caller is support_lead', 27)}${done ? 'ok' : ''}`,
      `${pad('order.status = paid', 27)}${done ? (paid ? 'ok' : 'FAIL') : ''}`,
      `${pad(`refund ${target.rfnd}+${REFUND} <= amount ${target.amt}`, 27)}${done ? (within ? 'ok' : 'FAIL') : ''}`,
      '',
      done ? (allowed ? '→ applied and logged' : '→ rejected, nothing written') : '→ checking',
    ];
    const action = s.code({ x: 186, y: 312, w: 332, title: `action · refundOrder(#${pick}, ${REFUND})`, opacity: 0, lines: rules(false) });
    const metric = s.code({ x: 186, y: 478, w: 332, title: 'metric, defined once', opacity: 0, lines: ['net_revenue =', '  sum(amount - refund)', '  where status = paid'] });

    // ---- right: the object graph, then the numbers
    const lead = s.text({ x: 676, y: 250, text: 'two tables, and codes\nonly an insider can read', size: 26, tone: 'muted' });
    const heading = s.text({ x: 676, y: 30, text: 'Customer objects', size: 14, tone: 'muted', opacity: 0 });
    const custX = [500, 705, 890], orderX = [440, 556, 650, 766, 890];
    const custs = CUSTOMERS.map((c, i) => s.circle({ x: custX[i], y: 96, r: 40, label: c.name, size: 17, tone: 'blue', opacity: 0 }));
    const orders = ORDERS.map((o, i) => s.circle({ x: orderX[i], y: 248, r: 36, label: `#${o.id}`, sub: describe(o), size: 17, tone: o.stat === 'P' ? 'green' : 'muted', opacity: 0 }));
    const placed = ORDERS.map((o, i) => s.arrow({ from: custs[CUSTOMERS.findIndex((c) => c.code === o.cust)], to: orders[i], label: i === 0 ? 'placed' : '', tone: 'blue', opacity: 0, progress: 0, gap: 5 }));
    const orderNote = s.text({ x: 676, y: 324, text: 'Order objects · status, amount and refund are properties', size: 14, tone: 'muted', opacity: 0 });
    const bars = s.bars({ x: 676, y: 436, w: 592, h: 190, horizontal: true, labels: ['finance dashboard', 'sales report', 'agent, own SQL'], values: [0, 0, 0], max: 660, digits: 0, labelW: 172, tone: 'rose', title: '“what was revenue?” · three consumers, three queries', opacity: 0 });
    const call = s.token({ x: orderX[pick - 1], y: 325, h: 28, w: 124, size: 14, text: `refund ${REFUND}?`, tone: 'amber', opacity: 0 });

    s.step('Raw tables', 'A distributor\'s order system keeps customers and orders in two tables with cryptic names and codes: stat is P or X, rfnd is a refund, cust_cd points at the other table. To answer anything you have to know how to decode and join them.', () => {});

    s.step('Rows become objects', 'The ontology starts by naming real things. Each row of T_CUST_01 becomes a Customer object with a readable name as a property. The table stays where it is; the object type is a mapping on top of it.', () => {
      lead.hide();
      heading.show();
      s.show(custs);
      custTable.set({ hl: [1, 2, 3] });
    });

    s.step('Orders are objects too', 'Each row of ORD_HDR becomes an Order object. Its properties are business terms mapped from columns: amt becomes amount, stat P becomes status paid and X cancelled, rfnd becomes refund.', () => {
      custTable.set({ hl: [] });
      orderTable.set({ hl: [1, 2, 3, 4, 5] });
      s.show(orders, orderNote);
    });

    s.step('Links replace joins', 'The foreign key cust_cd becomes a link type: Customer placed Order. A person or a program can now walk from Acme to its orders without knowing which columns join which tables.', () => {
      orderTable.set({ hl: [] });
      placed.forEach((a) => a.set({ opacity: 1, progress: 1 }));
    });

    s.step('Three answers to one question', `Ask what revenue was and three consumers each write their own query. The finance dashboard sums every order: ${home[0]}. The sales report leaves out the cancelled one: ${home[1]}. An agent writing SQL subtracts refunds but keeps the cancelled order: ${home[2]}.`, () => {
      bars.set({ opacity: 1, values: home });
    });

    s.step('Define the metric once', layer
      ? `A semantic layer holds one definition: net revenue is amount minus refund, summed over paid orders. The dashboard, the report and the agent all call that definition by name, so all three now return ${net}.`
      : `One definition would settle it: net revenue is amount minus refund over paid orders, which is ${net}. With the shared definition switched off, each consumer keeps its own query and its own number.`, () => {
      metric.show().pulse();
      bars.set({ values: answers(ORDERS), tone: layer ? 'green' : 'rose', title: layer ? 'net_revenue · one definition, three consumers' : '“what was revenue?” · three consumers, three queries' });
    });

    s.step('Typed tools for an agent', 'An agent is not handed every table and free-form SQL. It gets a short list of typed operations over objects: look up a customer, list its orders, read a metric, request a refund. Few, well-named operations are harder to misuse.', () => {
      custTable.hide();
      tools.show();
    });

    s.step('An action is a governed write', `The agent asks to refund ${REFUND} on order #${pick}. It cannot write to the table. It calls an action type, which carries its own rules: who may run it, and which states of the order allow it.`, () => {
      orderTable.hide();
      tools.set({ hl: [3] });
      action.show();
      orderNote.hide();
      call.show().pulse();
      orders[pick - 1].glow();
    });

    s.step(allowed ? 'The rules pass' : 'The rules refuse', allowed
      ? `Order #${pick} is paid and ${target.rfnd} + ${REFUND} does not exceed ${target.amt}, so the refund is applied and logged. ${layer ? `Net revenue is recomputed from the same objects: ${net} becomes ${netAfter} for every consumer at once.` : `The home-made queries now return ${answers(after).slice(0, -1).join(', ')} and ${answers(after).at(-1)}: only the one that subtracts refunds noticed.`}`
      : `${paid ? `Order #${pick} is worth ${target.amt}, so refunding ${target.rfnd ? `${target.rfnd} + ${REFUND}` : REFUND} breaks the amount rule` : `Order #${pick} is cancelled, so the status rule fails`}. Nothing is written and the agent gets a clear refusal. The rule lives in the action, not in the prompt, so it holds whatever the model was told.`, () => {
      action.set({ lines: rules(true), hl: allowed ? [5] : [paid ? 3 : 2, 5] });
      call.set({ label: allowed ? 'applied' : 'rejected', tone: allowed ? 'green' : 'rose' });
      orders[pick - 1].set({ sub: describe(after[pick - 1]), tone: allowed ? 'amber' : 'rose' }).pulse();
      bars.set({ values: answers(after) });
    });

    s.step('One vocabulary for people and agents', 'Raw tables stay raw. Above them sit objects and links that carry meaning, a metric defined once, and actions that are the only way to write. A wrong mapping is now wrong for everyone, so the layer itself needs tests.', () => {
      heading.set({ text: 'the ontology: objects · links · one metric · one action' });
      orders[pick - 1].glow(false).set({ tone: after[pick - 1].stat === 'P' ? 'green' : 'muted' });
      call.hide();
      orderNote.show();
      tools.set({ hl: [] });
      action.set({ hl: [] });
      custs.forEach((c) => c.glow());
    });
  },
};
