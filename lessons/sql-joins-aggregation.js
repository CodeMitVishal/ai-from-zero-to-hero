// SQL joins, GROUP BY and window functions on two tiny tables, computed by a small relational engine.
const CUSTOMERS = [{ id: 1, name: 'Ana' }, { id: 2, name: 'Ben' }, { id: 3, name: 'Cy' }];
const ORDERS = [
  { id: 101, cust: 1, amount: 30 },
  { id: 102, cust: 1, amount: 20 },
  { id: 103, cust: 2, amount: 50 },
  { id: 104, cust: null, amount: 40 },   // customer unknown
];
const nul = (v) => (v == null ? 'NULL' : String(v));

// ---- a tiny relational engine --------------------------------------------------
function join(type, customers, orders) {
  const rows = [];
  for (const c of customers) {
    const hits = orders.filter((o) => o.cust != null && o.cust === c.id);   // NULL = anything is never true
    if (hits.length) hits.forEach((o) => rows.push({ c, o }));
    else if (type !== 'INNER') rows.push({ c, o: null });
  }
  if (type === 'FULL') for (const o of orders) if (!customers.some((c) => o.cust != null && c.id === o.cust)) rows.push({ c: null, o });
  return rows;
}
function groupByName(rows) {
  const m = new Map();
  for (const r of rows) {
    const k = r.c ? r.c.name : null;
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(r);
  }
  return [...m].map(([name, rs]) => {
    const amounts = rs.filter((r) => r.o).map((r) => r.o.amount);
    return { name, rows: rs.length, orders: amounts.length, revenue: amounts.length ? amounts.reduce((a, b) => a + b, 0) : null };
  });
}
function windowed(rows, fn) {
  const seen = new Map();
  return rows.map((r) => {
    const k = r.c ? r.c.id : null;
    const st = seen.get(k) || { n: 0, sum: null, prev: null };
    const amt = r.o ? r.o.amount : null;
    const prev = st.prev;
    st.n += 1;
    if (amt != null) st.sum = (st.sum || 0) + amt;
    st.prev = amt;
    seen.set(k, st);
    return fn === 'running total' ? st.sum : fn === 'row number' ? st.n : prev;
  });
}
const WIN = {
  'running total': { col: 'running', sql: 'SUM(o.amount)', say: 'SUM(amount) OVER (PARTITION BY customer ORDER BY order id) adds up the amounts so far within each customer' },
  'row number': { col: 'nth', sql: 'ROW_NUMBER()', say: 'ROW_NUMBER() OVER (PARTITION BY customer ORDER BY order id) numbers each customer\'s rows 1, 2, 3' },
  'previous amount': { col: 'prev', sql: 'LAG(o.amount)', say: 'LAG(amount) OVER (PARTITION BY customer ORDER BY order id) fetches the amount from the same customer\'s previous row' },
};

// ---- table formatting -----------------------------------------------------------
const SIZE = 18, LH = SIZE * 1.7, TOP = 52;
const panelY = (n) => TOP + (n * LH + 42) / 2;
const rowY = (i) => TOP + 32 + (i + 0.5) * LH;
const custLines = (cs) => ['id  name', ...cs.map((c) => `${String(c.id).padEnd(4)}${c.name}`)];
const orderLines = ['id   cust_id  amount', ...ORDERS.map((o) => `${String(o.id).padEnd(5)}${nul(o.cust).padEnd(9)}${o.amount}`)];
const joinLines = (rows, extra, col) => [
  `name  order_id  amount${extra ? `  ${col}` : ''}`,
  ...rows.map((r, i) => `${nul(r.c && r.c.name).padEnd(6)}${nul(r.o && r.o.id).padEnd(10)}${nul(r.o && r.o.amount).padEnd(extra ? 8 : 0)}${extra ? nul(extra[i]) : ''}`),
];
const groupLines = (gs) => ['name  orders  revenue', ...gs.map((x) => `${nul(x.name).padEnd(6)}${String(x.orders).padEnd(8)}${nul(x.revenue)}`)];

export default {
  id: 'sql-joins-aggregation',
  title: 'SQL: joins, GROUP BY and window functions',
  tagline: 'Match rows across tables, collapse them into groups, or look across a group while keeping every row. Most data questions are these three moves.',

  mechanism: [
    {
      h: 'Joins match rows on a key',
      p: [
        'Relational data is split across tables so that each fact is stored once. A join puts it back together: for every pair of rows, one from each table, it checks a condition, almost always that a key column in one equals a key column in the other, and keeps the pairs that pass.',
        'The join type decides what happens to rows that find no partner. INNER drops them. LEFT keeps every row of the left table and fills the right-hand columns with NULL. FULL keeps unmatched rows from both sides. A row that matches several partners appears once per match.',
      ],
      formula: 'A JOIN B ON A.key = B.key   →   one output row per matching pair',
    },
    {
      h: 'How the database finds the matches',
      p: [
        'Comparing every pair would cost rows-in-A times rows-in-B. Engines avoid that. A hash join builds a hash table of one side\'s keys and probes it with each row of the other. A merge join sorts both sides by key and walks them together. A nested-loop join takes each row of one side and scans the other for matches, or looks them up in an index. The query planner picks one from table sizes and available indexes; the result is the same.',
        'NULL means unknown, and unknown is never equal to anything, including another NULL. So a row whose key is NULL matches nothing in a join.',
      ],
    },
    {
      h: 'GROUP BY: one row per bucket',
      p: [
        'GROUP BY sorts rows into buckets that share a value, then an aggregate function reduces each bucket to a single number: COUNT, SUM, AVG, MIN, MAX. The output has one row per bucket and the original rows are gone.',
        'Aggregates skip NULLs. COUNT(column) counts non-NULL values, COUNT(*) counts rows, and SUM over no values is NULL rather than 0. After a LEFT JOIN that difference decides whether a customer with no orders shows 0 or 1.',
      ],
      formula: 'SELECT key, SUM(x) FROM t GROUP BY key',
    },
    {
      h: 'Window functions: look across, keep the rows',
      p: [
        'A window function computes over a set of rows related to the current row, defined by OVER (PARTITION BY … ORDER BY …), but returns a value for every row instead of collapsing them. PARTITION BY makes the buckets, ORDER BY arranges rows inside each, and the function reads the window: a running total, a rank, the previous row\'s value.',
        'This is how you compute "each order\'s share of its customer\'s total", "the latest record per user" or "change since the previous event" without a self-join.',
      ],
      formula: 'SUM(x) OVER (PARTITION BY key ORDER BY t)',
    },
  ],

  toolsNote: 'The same three operations exist in every SQL engine and in dataframe libraries. What differs is where the data lives and how the work is spread out.',
  tools: [
    { name: 'PostgreSQL', kind: 'database', note: 'Its planner estimates the cost of nested-loop, hash and merge joins from table statistics and picks the cheapest. EXPLAIN shows which one it chose.' },
    { name: 'DuckDB', kind: 'in-process engine', note: 'A columnar engine that runs inside your Python process and executes joins and aggregations on batches of column values at a time. It can query Parquet and CSV files and pandas dataframes directly.' },
    { name: 'BigQuery / Snowflake', kind: 'cloud warehouse', note: 'Distribute the work: rows are redistributed across many workers by join or group key so that matching keys meet on the same machine, then results are combined.' },
    { name: 'SQLite', kind: 'embedded database', note: 'A whole database in one file, linked into the application. Joins are executed as nested loops, using indexes to look up matching rows.' },
    { name: 'pandas', kind: 'dataframe library', note: 'merge() is a join, groupby().agg() is GROUP BY, and groupby().cumsum(), rank() or shift() are window functions. Everything is held in memory.' },
    { name: 'Polars', kind: 'dataframe library', note: 'The same operations with a query optimiser and multi-threaded execution: join, group_by().agg(), and over() for windows.' },
  ],

  pipeline: {
    stages: ['Raw tables', 'Join', 'Filter', 'Group and aggregate', 'Window features', 'Model table or report'],
    active: 1,
    note: 'Most training tables and most dashboards are built by exactly this sequence. Errors made here, especially duplicated rows, flow into every number downstream.',
  },

  pitfalls: [
    'Fan-out: joining on a key that is not unique multiplies rows, and every SUM and COUNT after it is silently inflated. Check row counts before and after a join.',
    'NULL keys never match, not even other NULLs. Rows with a missing key vanish from an inner join.',
    'Filtering the right-hand table in WHERE after a LEFT JOIN removes the NULL-filled rows and turns it back into an inner join. Put that condition in the ON clause.',
    'COUNT(*) after a LEFT JOIN counts the placeholder row, so a customer with no orders appears to have one. Count a column from the right-hand table instead.',
    'Selecting a column that is neither grouped nor aggregated. Strict engines reject it; lenient ones return an arbitrary value.',
  ],

  takeaways: [
    'A join returns one row per matching pair; the join type decides the fate of rows without a match.',
    'GROUP BY collapses each bucket to one row; a window function computes over the bucket and keeps every row.',
    'NULL never equals anything, and aggregates skip it.',
    'Know whether your join key is unique. If it is not, expect rows to multiply.',
  ],

  sources: [
    { title: 'PostgreSQL documentation: Joins between tables', url: 'https://www.postgresql.org/docs/current/tutorial-join.html' },
    { title: 'PostgreSQL documentation: Window functions', url: 'https://www.postgresql.org/docs/current/tutorial-window.html' },
    { title: 'PostgreSQL documentation: Planner/optimizer (join strategies)', url: 'https://www.postgresql.org/docs/current/planner-optimizer.html' },
    { title: 'pandas user guide: Merge, join, concatenate and compare', url: 'https://pandas.pydata.org/docs/user_guide/merging.html' },
    { title: 'roadmap.sh: SQL roadmap', url: 'https://roadmap.sh/sql' },
  ],

  build(s) {
    const { u } = s;
    const type = s.select('join', { label: 'Join used for grouping and windows', options: ['INNER', 'LEFT', 'FULL'], value: 'LEFT' });
    const fn = s.select('win', { label: 'Window function', options: Object.keys(WIN), value: 'running total' });

    // ---- run the queries
    const J = { INNER: join('INNER', CUSTOMERS, ORDERS), LEFT: join('LEFT', CUSTOMERS, ORDERS), FULL: join('FULL', CUSTOMERS, ORDERS) };
    const rows = J[type];
    const groups = groupByName(rows);
    const win = windowed(rows, fn);
    const DUP = [CUSTOMERS[0], { ...CUSTOMERS[0] }, CUSTOMERS[1], CUSTOMERS[2]];    // Ana stored twice
    const rowsDup = join(type, DUP, ORDERS);
    const groupsDup = groupByName(rowsDup);
    const ana = groups.find((x) => x.name === 'Ana'), anaDup = groupsDup.find((x) => x.name === 'Ana');
    const bucketText = groups.map((x) => `${nul(x.name)} (${x.rows})`).join(', ');

    // ---- layout
    const CX = 110, OX = 410, RX = 785;
    const tC = s.code({ x: CX, y: panelY(4), w: 180, size: SIZE, title: 'customers', lines: custLines(CUSTOMERS) });
    const tO = s.code({ x: OX, y: panelY(5), w: 260, size: SIZE, title: 'orders', lines: orderLines });
    const tR = s.code({ x: RX, y: panelY(4), w: 390, size: SIZE, title: 'result', lines: joinLines(J.INNER), opacity: 0 });
    const links = u.range(5, () => s.arrow({ from: { x: CX + 94, y: rowY(1) }, to: { x: OX - 134, y: rowY(1) }, tone: 'amber', width: 2.5, head: false, opacity: 0, progress: 0 }));
    const setLinks = (pairs) => links.forEach((a, i) => {
      if (i < pairs.length) a.set({ from: { x: CX + 94, y: rowY(pairs[i][0]) }, to: { x: OX - 134, y: rowY(pairs[i][1]) }, opacity: 1, progress: 1 });
      else a.set({ opacity: 0, progress: 0 });
    });
    const NORMAL = [[1, 1], [1, 2], [2, 3]];
    const FAN = [[1, 1], [1, 2], [2, 1], [2, 2], [3, 3]];
    const noC = s.text({ x: CX, y: 234, text: 'Cy: no order', size: 15, tone: 'rose', opacity: 0 });
    const noO = s.text({ x: OX, y: 265, text: 'order 104: NULL key, no match', size: 15, tone: 'rose', opacity: 0 });
    const toRes = s.arrow({ from: { x: OX + 134, y: rowY(2) }, to: { x: RX - 199, y: rowY(2) }, width: 2.5, opacity: 0, progress: 0 });
    const sql = s.code({ x: 320, y: 442, w: 600, size: 16, title: 'query', lines: ['SELECT c.name, o.id AS order_id, o.amount', 'FROM   customers AS c', 'JOIN   orders AS o', '       ON o.cust_id = c.id', ''], opacity: 0 });
    const note = s.text({ x: 805, y: 442, text: '', size: 20, opacity: 0 });
    const ask = s.text({ x: 500, y: 420, text: 'How much has each customer spent?', size: 26, tone: 'muted' });
    const cond = s.text({ x: 500, y: 468, text: 'match rows where  orders.cust_id = customers.id', mono: true, size: 18, tone: 'amber', opacity: 0 });
    const joinSql = (t, hl = [2]) => sql.set({ opacity: 1, hl, lines: ['SELECT c.name, o.id AS order_id, o.amount', 'FROM   customers AS c', `${t} JOIN orders AS o`, '       ON o.cust_id = c.id', 'ORDER BY c.id, o.id'] });
    const showJoin = (t, hl = []) => tR.set({ opacity: 1, y: panelY(J[t].length + 1), title: `${t} JOIN: ${J[t].length} rows`, lines: joinLines(J[t]), hl });

    s.step('Two tables', 'Data is stored in separate tables so each fact lives in one place. customers has one row per customer. orders has one row per order, with a cust_id column saying whose it is. To ask what each customer spent, the two must be combined.', () => {});

    s.step('Match on the key', 'A join pairs rows whose keys are equal: orders.cust_id = customers.id. Ana matches two orders and Ben one. Cy has no order. Order 104 has a NULL customer, and NULL never equals anything, so it matches nobody.', () => {
      setLinks(NORMAL);
      s.show(noC, noO, cond);
      tC.set({ hl: [3] });
      tO.set({ hl: [4] });
    });

    s.step('INNER JOIN', `INNER JOIN keeps only the pairs that matched: ${J.INNER.length} rows. Ana appears twice because she has two orders. Cy and order 104 have dropped out of the result, and nothing warns you.`, () => {
      toRes.set({ opacity: 1, progress: 1 });
      s.hide(ask, cond);
      showJoin('INNER');
      joinSql('INNER');
      note.set({ opacity: 1, text: 'INNER\nonly rows with a partner' });
    });

    s.step('LEFT JOIN', `LEFT JOIN keeps every row of the left table, customers, matched or not. Cy now appears with NULL in the order columns: ${J.LEFT.length} rows. Use it when "no orders" is an answer you need to see.`, () => {
      showJoin('LEFT', [J.LEFT.length]);
      joinSql('LEFT');
      note.set({ text: 'LEFT\nall customers,\nNULL where no order' });
    });

    s.step('FULL JOIN', `FULL JOIN keeps unmatched rows from both sides. Order 104 is back, with NULL for the customer: ${J.FULL.length} rows. It is the join for finding what fails to match in either table.`, () => {
      showJoin('FULL', [J.FULL.length - 1, J.FULL.length]);
      joinSql('FULL');
      note.set({ text: 'FULL\nnothing is lost\nfrom either side' });
    });

    s.step('GROUP BY: make buckets', `Take the ${type} JOIN result and put rows with the same name into one bucket: ${bucketText}. Nothing is computed yet. The rows are only sorted into groups, and Ana's bucket is highlighted.`, () => {
      showJoin(type, rows.map((r, i) => (r.c && r.c.name === 'Ana' ? i + 1 : -1)).filter((i) => i > 0));
      joinSql(type, []);
      sql.set({ lines: ['SELECT c.name, o.id AS order_id, o.amount', 'FROM   customers AS c', `${type} JOIN orders AS o ON o.cust_id = c.id`, 'ORDER BY c.name', '-- next: GROUP BY c.name'], hl: [4] });
      note.set({ text: `${groups.length} buckets\nfrom ${rows.length} rows` });
    });

    s.step('Aggregate each bucket', `Each bucket collapses to one row: Ana's ${ana.rows} rows become ${ana.orders} orders, revenue ${ana.revenue}. ${type === 'INNER' ? 'Cy is missing: an inner join cannot report a customer with zero orders.' : 'Cy shows 0 orders and a NULL sum, because aggregates skip NULLs. COUNT(*) would have said 1.'}`, () => {
      tR.set({ y: panelY(groups.length + 1), title: `GROUP BY name: ${groups.length} rows`, lines: groupLines(groups), hl: [1] });
      sql.set({ lines: ['SELECT c.name, COUNT(o.id) AS orders,', '       SUM(o.amount) AS revenue', 'FROM   customers AS c', `${type} JOIN orders AS o ON o.cust_id = c.id`, 'GROUP BY c.name'], hl: [0, 1, 4] });
      note.set({ text: `${rows.length} rows in\n${groups.length} rows out\none per bucket` });
    });

    s.step('Window function', `A window function also looks across a bucket but keeps every row. ${WIN[fn].say}. Rows in: ${rows.length}. Rows out: ${rows.length}, with one new column.`, () => {
      tR.set({ y: panelY(rows.length + 1), title: `window function: still ${rows.length} rows`, lines: joinLines(rows, win, WIN[fn].col), hl: [] });
      sql.set({ lines: ['SELECT c.name, o.id AS order_id, o.amount,', `       ${WIN[fn].sql} OVER (PARTITION BY c.id`, `           ORDER BY o.id) AS ${WIN[fn].col}`, 'FROM   customers AS c', `${type} JOIN orders AS o ON o.cust_id = c.id`], hl: [1, 2] });
      note.set({ text: `PARTITION BY: the buckets\nORDER BY: order inside\nrows are kept` });
    });

    s.step('Fan-out: rows multiply', `Suppose customers holds Ana twice. Each of her orders now matches two rows, so the join returns ${rowsDup.length} rows instead of ${rows.length} and her revenue reads ${anaDup.revenue}, not ${ana.revenue}. No error is raised. Check that a join key is unique before you sum.`, () => {
      tC.set({ y: panelY(5), lines: custLines(DUP), hl: [1, 2], title: 'customers (Ana duplicated)' });
      tO.set({ hl: [] });
      setLinks(FAN);
      noC.set({ y: 265 });
      noO.hide();
      tR.set({ y: panelY(groupsDup.length + 1), title: 'GROUP BY name, after the bad join', lines: groupLines(groupsDup), hl: [1] });
      sql.set({ lines: ['SELECT c.name, COUNT(o.id) AS orders,', '       SUM(o.amount) AS revenue', 'FROM   customers AS c', `${type} JOIN orders AS o ON o.cust_id = c.id`, 'GROUP BY c.name'], hl: [3] });
      note.set({ text: `Ana: ${anaDup.orders} orders, ${anaDup.revenue}\ntruth: ${ana.orders} orders, ${ana.revenue}`, tone: 'rose' });
    });

    s.step('Join, group, look across', `With clean keys the ${type} JOIN gives ${rows.length} rows and GROUP BY gives ${groups.length}. Joins match rows, GROUP BY collapses buckets, windows look across a bucket and keep the rows. Count rows at each stage and you will catch most mistakes.`, () => {
      tC.set({ y: panelY(4), lines: custLines(CUSTOMERS), hl: [], title: 'customers' });
      setLinks(NORMAL);
      noC.set({ y: 234, opacity: 1 });
      noO.show();
      tR.set({ y: panelY(groups.length + 1), title: `GROUP BY name: ${groups.length} rows`, lines: groupLines(groups), hl: [] });
      sql.set({ hl: [] });
      note.set({ text: `${CUSTOMERS.length} customers, ${ORDERS.length} orders\n→ ${rows.length} joined rows\n→ ${groups.length} groups`, tone: 'ink' });
    });
  },
};
