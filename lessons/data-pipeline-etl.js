// Data pipelines: six messy order rows travel through extract, transform and load; then DAGs, retries and batch vs stream.
const RAW = [
  { id: 1, day: 'Mon', c: 'de', amt: 20 },
  { id: 2, day: 'Mon', c: 'DE', amt: 35 },
  { id: 2, day: 'Mon', c: 'DE', amt: 35 },   // delivered twice
  { id: 3, day: 'Mon', c: 'fr', amt: null }, // amount missing
  { id: 4, day: 'Tue', c: 'FR', amt: 50 },
  { id: 5, day: 'Tue', c: 'de', amt: 15 },
];
const money = (v) => (v == null ? 'NULL' : v.toFixed(2));
const rawLine = (r) => `${String(r.id).padEnd(4)}${r.day.padEnd(5)}${r.c.padEnd(6)}${money(r.amt)}`;
const aggLine = (r) => `${r.day.padEnd(5)}${r.c.padEnd(6)}${money(r.rev)}`;
const RAW_HEAD = 'id  day  ctry  amount';
const AGG_HEAD = 'day  ctry  revenue';
const g = (v, d = 1) => String(Number(v.toFixed(d)));

// the transform, as real code
function clean(rows) {
  const seen = new Set();
  const out = [];
  for (const r of rows) {
    if (seen.has(r.id)) continue;            // drop duplicates of the same order
    seen.add(r.id);
    if (r.amt == null) continue;             // set aside rows with no amount
    out.push({ ...r, c: r.c.toUpperCase() }); // one spelling per country
  }
  return out;
}
function aggregate(rows) {
  const m = new Map();
  for (const r of rows) {
    const k = `${r.day}|${r.c}`;
    m.set(k, (m.get(k) || 0) + r.amt);
  }
  return [...m].map(([k, rev]) => ({ day: k.split('|')[0], c: k.split('|')[1], rev }));
}

export default {
  id: 'data-pipeline-etl',
  title: 'Data pipelines: ETL and ELT',
  tagline: 'Extract, transform, load: the plumbing that turns raw records in operational systems into tables a model or an analyst can trust.',

  mechanism: [
    {
      h: 'Three jobs: extract, transform, load',
      p: [
        'Data is born in operational systems: an application database, a payment provider, log files. Those systems are designed to run the business, not to be analysed, and their data is spread out, inconsistently formatted and sometimes wrong.',
        'A pipeline moves it somewhere it can be used. Extract copies records out of the source. Transform cleans them (remove duplicates, fix types, handle missing values) and reshapes them (join, aggregate) into the form the consumer needs. Load writes the result into a target store such as a data warehouse.',
      ],
    },
    {
      h: 'ETL or ELT',
      p: [
        'In ETL the transformation happens on the way, in a separate processing engine, and only finished tables reach the warehouse. In ELT the raw data is loaded first and transformed inside the warehouse with SQL.',
        'ELT became common once warehouses could scale storage and compute cheaply. Keeping the raw copy means a transformation can be corrected and re-run without going back to the source, and the logic lives in version-controlled SQL. ETL remains the choice when data must be filtered or masked before it is allowed to land.',
      ],
    },
    {
      h: 'A DAG of idempotent tasks',
      p: [
        'A pipeline is split into tasks, and each task declares which tasks it needs to finish first. The result is a directed acyclic graph (DAG): directed because dependencies have a direction, acyclic because nothing can depend on itself. An orchestrator runs the tasks in dependency order on a schedule or a trigger, records what succeeded, and retries what failed.',
        'Retries are only safe if a task is idempotent: running it twice leaves the same result as running it once. A task that appends rows is not; a task that replaces the data for its time window, or merges on a key, is. Without idempotency every failure risks duplicated or missing data.',
      ],
      formula: 'idempotent:  run(run(state)) = run(state)',
    },
    {
      h: 'Batch and stream',
      p: [
        'Batch processing collects a bounded chunk of data, for example the last hour or the last day, and processes it in one go. It is simple to reason about and to re-run, and the data is at most one interval stale.',
        'Stream processing handles each event as it arrives, which cuts the delay to seconds or less. In exchange the system runs continuously and must cope with events that arrive late or out of order, and must recover its state after a failure. Choose by how fresh the data needs to be, not by fashion.',
      ],
    },
  ],

  toolsNote: 'Each tool owns one part of the picture. Knowing which part stops you from expecting an orchestrator to move data or a warehouse to schedule itself.',
  tools: [
    { name: 'Apache Airflow / Dagster', kind: 'orchestrator', note: 'You define tasks and their dependencies in Python. The scheduler works out the order, starts each task when its upstream tasks have succeeded, stores every run\'s state and retries failures.' },
    { name: 'dbt', kind: 'transformation', note: 'Each model is a SELECT statement in a file. dbt infers the dependency graph from references between models, runs them in order inside the warehouse as tables or views, and runs tests on the results. It is the T in ELT.' },
    { name: 'Apache Spark', kind: 'batch engine', note: 'Splits a large dataset into partitions and runs the same transformation on many machines in parallel, then combines the results.' },
    { name: 'Apache Kafka', kind: 'event log', note: 'A durable, ordered, append-only log of events. Producers append; each consumer keeps its own position (offset), so it can stop, restart and replay.' },
    { name: 'Apache Flink', kind: 'stream engine', note: 'Runs computations continuously over event streams, keeps state such as running counts, and checkpoints that state so it can recover after a crash.' },
    { name: 'Airbyte / Fivetran', kind: 'connectors', note: 'Pre-built extract-and-load connectors for hundreds of sources. They track what has already been synced and copy only new or changed records.' },
    { name: 'DuckDB', kind: 'local analytics', note: 'An in-process columnar SQL engine. It queries CSV and Parquet files directly, which makes it handy for developing and testing transformations on a laptop.' },
  ],

  pipeline: {
    stages: ['Source systems', 'Extract', 'Load raw', 'Transform', 'Serving tables', 'Features, reports, RAG index'],
    active: 3,
    note: 'Every model and every dashboard sits downstream of a pipeline like this. When a model misbehaves in production, the data feeding it is one of the first places to look.',
  },

  pitfalls: [
    'Loads that append. Re-running after a failure duplicates rows and quietly inflates every sum. Replace by partition or merge on a key instead.',
    'Transforming in place with no raw copy. When a rule turns out to be wrong there is nothing to recompute from.',
    'Dropping bad rows silently. Count what was rejected and why; a sudden jump in rejected rows is often the first sign that a source changed.',
    'Choosing streaming for a daily report. It adds operational cost for freshness nobody uses.',
    'Using the run\'s wall-clock time inside a task. A re-run tomorrow then processes different data. Pass the data interval in as a parameter.',
  ],

  takeaways: [
    'Extract copies data out, transform cleans and reshapes it, load writes it where it will be used. ELT swaps the last two and transforms inside the warehouse.',
    'A pipeline is a DAG of tasks run by an orchestrator in dependency order.',
    'Tasks must be idempotent so that retries and backfills are safe.',
    'Batch trades freshness for simplicity; streaming trades simplicity for freshness.',
  ],

  sources: [
    { title: 'Chip Huyen, "Designing Machine Learning Systems", ch. 3: Data Engineering Fundamentals (summary)', url: 'https://github.com/chiphuyen/dmls-book/blob/main/summary.md' },
    { title: 'Apache Airflow documentation: DAGs', url: 'https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/dags.html' },
    { title: 'dbt documentation: What is dbt?', url: 'https://docs.getdbt.com/docs/introduction' },
    { title: 'Apache Kafka documentation: Introduction', url: 'https://kafka.apache.org/documentation/#introduction' },
    { title: 'roadmap.sh: MLOps roadmap', url: 'https://roadmap.sh/mlops' },
  ],

  build(s) {
    const { u } = s;
    const idem = s.toggle('idem', { label: 'Idempotent load (replace, not append)', value: false });
    const every = Number(String(s.select('batch', { label: 'Batch schedule', options: ['every 2 h', 'every 4 h', 'every 6 h', 'every 12 h', 'every 24 h'], value: 'every 6 h' })).replace(/\D/g, ''));

    // ---- run the real transform
    const cleaned = clean(RAW);
    const agg = aggregate(cleaned);
    const total = u.sum(agg.map((r) => r.rev));
    // ---- failure and retry of the load task
    const partial = idem ? [] : agg.slice(0, 2);          // a transaction rolls back; row-by-row autocommit inserts leave rows behind
    const afterRetry = idem ? agg : [...partial, ...agg];
    const totalRetry = u.sum(afterRetry.map((r) => r.rev));
    // ---- batch timeline: 12 events over a day
    const rand = u.rng(3);
    const events = u.range(12, () => rand() * 24).sort((a, b) => a - b);
    const nextRun = (t) => Math.ceil(t / every) * every;
    const waits = events.map((t) => nextRun(t) - t);
    const meanWait = u.mean(waits), maxWait = Math.max(...waits);
    const runs = u.range(12, (i) => (i + 1) * every).filter((t) => t <= 24);

    // ---- phase A: tables moving through the pipeline
    const COLX = [165, 500, 835];
    const frameW = s.frame({ x: 667, y: 224, w: 630, h: 420, label: 'inside the warehouse', tone: 'green', opacity: 0 });
    const bSrc = s.box({ x: COLX[0], y: 88, w: 226, h: 66, size: 17, label: 'Source system', sub: 'application database', tone: 'ink' });
    const bMid = s.box({ x: COLX[1], y: 88, w: 226, h: 66, size: 17, label: 'Staging', sub: 'a private working copy', tone: 'blue', opacity: 0 });
    const bOut = s.box({ x: COLX[2], y: 88, w: 226, h: 66, size: 17, label: 'Warehouse', sub: 'tables for analysis', tone: 'green', opacity: 0 });
    const a1 = s.arrow({ from: bSrc, to: bMid, label: 'extract', opacity: 0, progress: 0 });
    const a2 = s.arrow({ from: bMid, to: bOut, label: 'load', opacity: 0, progress: 0 });
    const rawLines = [RAW_HEAD, ...RAW.map(rawLine)];
    const tSrc = s.code({ x: COLX[0], y: 302, w: 290, size: 16, title: 'orders', lines: rawLines });
    const tMid = s.code({ x: COLX[1], y: 302, w: 290, size: 16, title: 'extracted copy', lines: rawLines, opacity: 0 });
    const tOut = s.code({ x: COLX[2], y: 302, w: 290, size: 16, title: 'daily_revenue', lines: [AGG_HEAD, ...agg.map(aggLine)], opacity: 0 });
    const noteA = s.text({ x: 500, y: 484, text: '', size: 18, opacity: 0 });
    const sql = s.code({
      x: 500, y: 494, w: 560, title: 'the same transform, as SQL run by the warehouse',
      lines: ['SELECT day, UPPER(ctry) AS ctry, SUM(amount) AS revenue', 'FROM   (SELECT DISTINCT * FROM raw_orders) AS o', 'WHERE  amount IS NOT NULL GROUP BY 1, 2'],
      opacity: 0,
    });
    const groupA = [bSrc, bMid, bOut, a1, a2, tSrc, tMid, tOut];

    // ---- phase B: the DAG
    const dag = (x, y, label) => s.box({ x, y, w: 204, h: 64, label, sub: '', mono: true, size: 15, opacity: 0 });
    const d1 = dag(126, 100, 'extract_orders'), d2 = dag(126, 240, 'extract_customers');
    const d3 = dag(374, 100, 'clean_orders'), d4 = dag(374, 240, 'clean_customers');
    const d5 = dag(622, 170, 'daily_revenue'), d6 = dag(870, 170, 'load_warehouse');
    const nodes = [d1, d2, d3, d4, d5, d6];
    const edges = [[d1, d3], [d2, d4], [d3, d5], [d4, d5], [d5, d6]].map(([a, b]) => s.arrow({ from: a, to: b, opacity: 0, progress: 0 }));
    const tLoad = s.code({
      x: 262, y: 440, w: 484, title: idem ? 'load task: replace this batch (idempotent)' : 'load task: plain append, no transaction',
      lines: idem
        ? ['BEGIN;', "DELETE FROM daily_revenue WHERE day IN ('Mon','Tue');", 'INSERT INTO daily_revenue SELECT * FROM staging;', 'COMMIT;']
        : ['for row in staging:      # each insert commits', '    INSERT INTO daily_revenue VALUES (row);'],
      opacity: 0,
    });
    const whTitle = (rows) => `daily_revenue: ${rows.length} rows, total ${money(u.sum(rows.map((r) => r.rev)))}`;
    const tWh = s.code({ x: 780, y: 440, w: 400, title: whTitle(partial), lines: [AGG_HEAD, ...partial.map(aggLine)], opacity: 0 });
    const groupB = [...nodes, ...edges, tLoad, tWh];

    // ---- phase C: batch vs stream timeline
    const timeLines = (stream) => [
      ...events.map((t, i) => ({ x1: t, y1: i + 1, x2: stream ? t : nextRun(t), y2: i + 1, tone: 'amber', width: 4, opacity: stream ? 0 : 0.9 })),
      ...u.range(12, (i) => ({ x1: (runs[i] ?? 24), y1: 0, x2: (runs[i] ?? 24), y2: 14, tone: 'blue', width: 2, dashed: true, opacity: !stream && i < runs.length ? 0.8 : 0 })),
    ];
    const timePoints = (stream) => events.map((t, i) => ({ x: t, y: i + 1, tone: stream ? 'green' : 'ink', r: 6, opacity: 1 }));
    const tl = s.plot({
      x: 500, y: 250, w: 940, h: 400, xRange: [0, 24], yRange: [0, 14], xLabel: 'hour of the day', yLabel: 'event number', title: '12 events arriving during one day',
      lines: timeLines(false), points: timePoints(false), opacity: 0,
    });
    const tlNote = s.text({ x: 500, y: 492, text: '', size: 19, opacity: 0 });

    s.step('Raw data at the source', 'An online shop records orders in its application database. That data is built for taking orders, not for analysis, and it is messy: look for a repeated row, a missing amount and inconsistent country codes.', () => {});

    s.step('Extract', 'Extract copies the rows out of the source without changing them. The copy lands in a staging area, so the heavy work that follows never slows down the live application.', () => {
      bMid.show();
      a1.set({ opacity: 1, progress: 1, flow: true });
      tMid.show();
    });

    s.step('Find the problems', 'Order 2 was delivered twice. Order 3 has no amount. Country codes mix upper and lower case. Feed this to a report or a model and it will count wrongly, with no error to warn you.', () => {
      a1.set({ flow: false });
      tMid.set({ hl: [3, 4] });
      noteA.set({ opacity: 1, text: 'duplicate order · missing amount · "de" and "DE" for the same country' });
    });

    s.step('Transform: clean', `Apply the rules: drop the duplicate, set aside the row with no amount, upper-case the codes. ${RAW.length} rows in, ${cleaned.length} rows out. The rules are code, so every run applies them the same way.`, () => {
      bMid.set({ label: 'Transform', sub: 'clean, then reshape' });
      tMid.set({ title: 'cleaned', lines: [RAW_HEAD, ...cleaned.map(rawLine)], hl: [] });
      noteA.set({ text: `rules: drop duplicates · reject NULL amount · upper-case country      ${RAW.length} rows → ${cleaned.length} rows` });
    });

    s.step('Transform: reshape', `Now shape the data for its use: group by day and country and add up the amounts. Monday, DE: 20 + 35 = 55. ${cleaned.length} order rows become ${agg.length} summary rows.`, () => {
      tMid.set({ title: 'grouped by day and country', lines: [AGG_HEAD, ...agg.map(aggLine)], hl: [1] });
      noteA.set({ text: `group by day, country · sum(amount)      ${cleaned.length} rows → ${agg.length} rows` });
    });

    s.step('Load', `Load writes the finished table into the warehouse, a database built for analytical queries. Total revenue there is ${money(total)}. Extract, transform, load: that order of work is ETL.`, () => {
      tMid.set({ hl: [] });
      bOut.show();
      a2.set({ opacity: 1, progress: 1 });
      tOut.show().pulse();
      noteA.set({ text: 'E → T → L: only finished tables reach the warehouse' });
    });

    s.step('ELT: load first', 'Modern warehouses are fast enough to do the transform themselves. ELT loads the raw rows untouched, then runs the same cleaning and grouping as SQL inside the warehouse. The raw copy stays available when a rule needs to change.', () => {
      frameW.show();
      a1.set({ label: 'extract + load' });
      bMid.set({ label: 'Raw tables', sub: 'loaded untouched', tone: 'green' });
      tMid.set({ title: 'raw_orders', lines: rawLines });
      a2.set({ label: 'transform' });
      bOut.set({ label: 'Modelled tables', sub: 'built with SQL' });
      noteA.hide();
      sql.show();
    });

    s.step('A pipeline is a DAG', 'Real pipelines have many tasks. Each one names the tasks it depends on, which gives a directed acyclic graph. An orchestrator runs them in dependency order, and independent branches in parallel: four waves here.', () => {
      s.hide(groupA, frameW, sql);
      nodes.forEach((n, i) => n.set({ opacity: 1, sub: ['wave 1', 'wave 1', 'wave 2', 'wave 2', 'wave 3', 'wave 4'][i], tone: 'blue' }));
      edges.forEach((e) => e.set({ opacity: 1, progress: 1 }));
    });

    s.step('A task fails halfway', idem
      ? 'Networks drop and disks fill. Here the load task crashed part-way. It ran inside a transaction, so its half-finished write was rolled back and the table is still empty. Upstream results are kept; only this task must run again.'
      : `Networks drop and disks fill. Here the load task wrote ${partial.length} of its ${agg.length} rows and then crashed. The orchestrator marks it failed and keeps the upstream results; only this task must run again.`, () => {
      nodes.slice(0, 5).forEach((n) => n.set({ sub: 'success', tone: 'green' }));
      d6.set({ sub: 'failed mid-write', tone: 'rose' }).pulse();
      s.show(tLoad, tWh);
    });

    s.step('Retry: idempotent or not', idem
      ? `The retry deletes this batch's days and inserts them again, in one transaction. Run it once or five times and the table holds the same ${agg.length} rows, total ${money(total)}. That property is idempotency.`
      : `The retry inserts all ${agg.length} rows on top of the ${partial.length} already there: ${afterRetry.length} rows and revenue of ${money(totalRetry)} instead of ${money(total)}, with no error raised. Switch on the idempotent load to see the fix.`, () => {
      d6.set({ sub: 'success on retry', tone: idem ? 'green' : 'amber' });
      tWh.set({ title: whTitle(afterRetry), lines: [AGG_HEAD, ...afterRetry.map(aggLine)], hl: idem ? [] : partial.map((_, i) => i + 1) });
      tLoad.set({ hl: idem ? [1, 2] : [1] });
    });

    s.step('Batch: run on a schedule', `A batch pipeline wakes every ${every} hours and processes whatever arrived since the last run. Each event waits for the next run: ${g(meanWait)} hours on average here, ${g(maxWait)} at worst. Simple, and easy to re-run.`, () => {
      s.hide(groupB);
      tl.show();
      tlNote.set({ opacity: 1, text: `batch every ${every} h:  mean wait ${g(meanWait)} h,  longest wait ${g(maxWait)} h` });
    });

    s.step('Stream: handle each event', 'A streaming pipeline processes each event as it arrives, so the wait drops to seconds. The price is a system that never stops: late events, ordering and recovery after a crash must all be handled continuously.', () => {
      tl.set({ lines: timeLines(true), points: timePoints(true), title: '12 events, each processed on arrival' });
      tlNote.set({ text: 'stream: wait measured in seconds, but the system must run and recover continuously', tone: 'green' });
    });

    s.step('The whole picture', 'Extract from sources, then load and transform into tables people can trust. Build the work as a DAG of small tasks that are safe to re-run, and pick batch or streaming by how fresh the data really needs to be.', () => {
      s.hide(tl, tlNote);
      s.show(groupA, frameW);
      noteA.set({ opacity: 1, y: 490, text: 'sources → extract → load → transform → tables     ·     DAG of idempotent tasks     ·     batch or stream' });
      tOut.pulse();
    });
  },
};
