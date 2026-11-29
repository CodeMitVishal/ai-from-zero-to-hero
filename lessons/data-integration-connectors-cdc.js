// Data integration: one source table, one copy, four changes, three ways to sync.
// The source and target states are computed by actually applying each sync mode.
const IDS = [101, 102, 103, 104, 105, 106, 107];
const INITIAL = [
  { id: 101, qty: 40, at: '08:05' }, { id: 102, qty: 12, at: '08:12' }, { id: 103, qty: 7, at: '08:20' },
  { id: 104, qty: 55, at: '08:31' }, { id: 105, qty: 18, at: '08:44' }, { id: 106, qty: 26, at: '08:50' },
];
const CURSOR = '08:50';            // newest updated_at seen by the first sync
const LOG_START = 40;              // position in the database log after the first sync
// what happens in the source between two syncs, in commit order
const CHANGES = [
  { lsn: 41, time: '09:05', op: 'UPDATE', id: 102, qty: 9, touch: true },
  { lsn: 42, time: '09:10', op: 'INSERT', id: 107, qty: 30, touch: true },
  { lsn: 43, time: '09:20', op: 'DELETE', id: 103 },
  { lsn: 44, time: '09:30', op: 'UPDATE', id: 104, qty: 50, touch: false }, // a legacy script: updated_at not set
];
const MODES = {
  full: 'Full refresh',
  incremental: 'Incremental (cursor column)',
  cdc: 'Log-based change data capture',
};

const copy = (rows) => rows.map((r) => ({ ...r }));
function applyChange(rows, c) {
  if (c.op === 'DELETE') return rows.filter((r) => r.id !== c.id);
  const old = rows.find((r) => r.id === c.id);
  const row = { id: c.id, qty: c.qty, at: c.touch ? c.time : old ? old.at : c.time };
  return old ? rows.map((r) => (r.id === c.id ? row : r)) : [...rows, row];
}
const upsert = (rows, row) => (rows.some((r) => r.id === row.id) ? rows.map((r) => (r.id === row.id ? { ...row } : r)) : [...rows, { ...row }]);
function sync(mode, target, source) {
  if (mode === 'full') return { target: copy(source), moved: source.map((r) => r.id) };
  if (mode === 'incremental') {
    const rows = source.filter((r) => r.at > CURSOR);
    return { target: rows.reduce(upsert, copy(target)), moved: rows.map((r) => r.id) };
  }
  // cdc: replay the log; inserts and updates carry the full new row
  let t = copy(target), live = copy(target);
  for (const c of CHANGES) {
    live = applyChange(live, c);
    t = c.op === 'DELETE' ? t.filter((r) => r.id !== c.id) : upsert(t, live.find((r) => r.id === c.id));
  }
  return { target: t, moved: CHANGES.map((c) => c.id) };
}
const same = (a, b) => a && b && a.qty === b.qty && a.at === b.at;
const wrongIds = (target, source) => IDS.filter((id) => {
  const a = target.find((r) => r.id === id), b = source.find((r) => r.id === id);
  return (a || b) && !same(a, b);
});

export default {
  id: 'data-integration-connectors-cdc',
  title: 'Data integration: connectors, incremental sync, change data capture',
  tagline: 'Getting data out of systems you do not own, and keeping the copy correct as the source keeps changing.',

  mechanism: [
    {
      h: 'Connectors',
      p: [
        'Useful data lives in systems built for something else: the database behind an ERP, a CRM with an API, a shared drive of documents. A connector is the piece of software that authenticates to one such source, reads data out, maps the source fields to a target schema and writes the result somewhere you can use it.',
        'The first run copies everything. The hard part is every run after that, because the source keeps changing and the copy has to follow. There are three ways to do it.',
      ],
    },
    {
      h: 'Full refresh and incremental sync',
      p: [
        'Full refresh reads the whole source again and replaces the copy. It is always correct and needs no state, but it moves every row every time, which is slow and puts load on the source system.',
        'Incremental sync remembers a cursor, usually the largest updated_at value it has seen, called the high-water mark. Each run asks only for rows beyond that mark. It is cheap, but it sees only what the cursor column reveals. A row that was deleted cannot be returned by any query, and a row changed by code that did not set the timestamp looks unchanged.',
      ],
      formula: 'SELECT * FROM stock WHERE updated_at > :saved_cursor',
    },
    {
      h: 'Change data capture',
      p: [
        'A database already records every committed change in a log of its own, for crash recovery and replication: the write-ahead log in PostgreSQL, the binlog in MySQL. Log-based change data capture reads that log and turns each insert, update and delete into an event, in commit order.',
        'Because the log is the database\'s own record, nothing is missed: deletes are events, and it does not matter whether the application set a timestamp. The cost is operational. The source must be configured to expose its log, the connector needs replication privileges, and an initial snapshot is still required before streaming starts.',
      ],
    },
    {
      h: 'Applying changes safely',
      p: [
        'Networks fail mid-batch and connectors retry, so the same row or event can arrive more than once: delivery is at least once. Writes are therefore made idempotent, as upserts keyed on the primary key, so applying a change twice gives the same result as applying it once.',
        'Two more things travel with the data. Source schemas change, a column is added or renamed, and the pipeline has to notice. And when records feed a retrieval system, each record\'s access-control metadata is synchronised too, so the assistant can only show a user what that user may see in the source.',
      ],
      formula: 'INSERT … ON CONFLICT (id) DO UPDATE …      -- an upsert: safe to repeat',
    },
  ],

  toolsNote: 'Each tool is a library of connectors plus a place to keep sync state. They differ mainly in whether they poll with queries or read the log.',
  tools: [
    { name: 'Debezium', kind: 'log-based CDC', note: 'Reads the PostgreSQL write-ahead log through logical decoding, or the MySQL binlog, and emits one event per row change with the new row values and, where the source is set to log them (in PostgreSQL, the table\'s replica identity), the old ones. By default it takes an initial snapshot first.' },
    { name: 'Kafka Connect', kind: 'connector runtime', note: 'Runs source and sink connectors as managed workers and stores each connector\'s offset, the position it has reached, so it resumes where it stopped.' },
    { name: 'Airbyte', kind: 'open-source ELT', note: 'A catalogue of connectors where each stream is given a sync mode: full refresh, incremental on a cursor field, or CDC for databases that support it.' },
    { name: 'Fivetran', kind: 'managed ELT', note: 'Hosted connectors that maintain the cursor or log position for you and adapt the destination tables when the source schema changes.' },
    { name: 'AWS Database Migration Service', kind: 'managed replication', note: 'Performs a full load of a database and then ongoing replication by reading the source\'s transaction log.' },
    { name: 'dlt', kind: 'Python library', note: 'Lets you write a source as a Python generator; it tracks incremental cursors in pipeline state and merges rows into the destination by primary key.' },
  ],

  pipeline: {
    stages: ['Source system', 'Connector', 'Sync: full / incremental / CDC', 'Map to target schema', 'Upsert', 'Warehouse, index or ontology'],
    active: 2,
    note: 'This is the ingest stage. Everything built on the copy, dashboards, retrieval indexes, agents, is only as correct as the sync that feeds it.',
  },

  pitfalls: [
    'Trusting a cursor column to show every change. Incremental sync misses hard deletes and any row whose timestamp was not updated.',
    'Writing with plain inserts. Delivery is usually at least once; without idempotent upserts a retry creates duplicates.',
    'Ignoring schema changes at the source. A renamed or retyped column should fail loudly, not load nulls silently.',
    'Copying documents into a search index without their permissions. The copy then leaks what the source system protects.',
    'Leaving a log reader stopped. The database keeps the unread log for it, and the disk on the source system fills up.',
  ],

  takeaways: [
    'A connector authenticates, reads, maps and writes; the difficulty is keeping the copy in step with a changing source.',
    'Full refresh is simple and correct but moves everything; incremental is cheap but blind to deletes and untouched timestamps.',
    'Log-based CDC reads the database\'s own change log, so it captures every insert, update and delete in order.',
    'Make writes idempotent, because the same change will sometimes be delivered twice.',
  ],

  sources: [
    { title: 'Debezium documentation: connector for PostgreSQL', url: 'https://debezium.io/documentation/reference/stable/connectors/postgresql.html' },
    { title: 'PostgreSQL documentation: logical decoding', url: 'https://www.postgresql.org/docs/current/logicaldecoding.html' },
    { title: 'Joe Schmidt, Andreessen Horowitz, "Trading Margin for Moat: Why the Forward Deployed Engineer Is the Hottest Job in Startups" (2025)', url: 'https://a16z.com/services-led-growth/' },
    { title: 'roadmap.sh: MLOps roadmap (data ingestion)', url: 'https://roadmap.sh/mlops' },
  ],

  build(s) {
    const mode = s.select('mode', { label: 'How the second sync works', options: Object.entries(MODES).map(([value, label]) => ({ value, label })), value: 'incremental' });

    // ---- run it for real
    const src1 = CHANGES.slice(0, 2).reduce(applyChange, copy(INITIAL));
    const src2 = CHANGES.reduce(applyChange, copy(INITIAL));
    const runs = Object.fromEntries(Object.keys(MODES).map((m) => { const r = sync(m, INITIAL, src2); return [m, { ...r, wrong: wrongIds(r.target, src2) }]; }));
    const run = runs[mode];
    const order = Object.keys(MODES);
    const unit = mode === 'cdc' ? 'events' : 'rows';
    const text = (r) => `${r.id} · qty ${r.qty} · ${r.at}`;

    // ---- layout: source on the left, target on the right, the connector between
    const rowY = (i) => 150 + i * 38;
    s.frame({ x: 165, y: 243, w: 290, h: 330, label: 'source · ERP database', tone: 'blue' });
    s.frame({ x: 835, y: 243, w: 290, h: 330, label: 'target · copy for the assistant', tone: 'teal' });
    s.text({ x: 165, y: 118, text: 'id · quantity · updated_at', size: 13, mono: true, tone: 'muted' });
    s.text({ x: 835, y: 118, text: 'id · quantity · updated_at', size: 13, mono: true, tone: 'muted' });
    const srcRows = IDS.map((id, i) => s.box({ x: 165, y: rowY(i), w: 250, h: 32, radius: 8, mono: true, size: 14, label: '', tone: 'ink', opacity: 0 }));
    const tgtRows = IDS.map((id, i) => s.box({ x: 835, y: rowY(i), w: 250, h: 32, radius: 8, mono: true, size: 14, label: '', tone: 'ink', opacity: 0 }));
    const lead = s.text({ x: 500, y: 243, text: 'someone else’s system:\nread access only,\nno changes to the ERP', size: 20, tone: 'muted' });
    const connector = s.box({ x: 500, y: 106, w: 250, h: 62, label: 'Connector', sub: 'authenticate · read · map · write', tone: 'violet', opacity: 0 });
    const state = s.text({ x: 500, y: 170, text: '', size: 13, mono: true, tone: 'ink', opacity: 0 });
    const query = s.code({
      x: 500, y: 262, w: 340, size: 13, opacity: 0,
      title: mode === 'cdc' ? 'read from the write-ahead log' : 'query sent to the source',
      lines: mode === 'full'
        ? ['SELECT *', 'FROM stock;', '', '-- then replace the whole copy']
        : mode === 'incremental'
          ? ['SELECT * FROM stock', `WHERE updated_at > '${CURSOR}'`, 'ORDER BY updated_at;', '-- then upsert each row by id']
          : CHANGES.map((c) => `LSN ${c.lsn}  ${c.op} ${c.id}${c.op === 'DELETE' ? '' : `  qty=${c.qty}`}`),
    });
    const flow = s.arrow({ from: { x: 314, y: 372 }, to: { x: 686, y: 372 }, label: '', tone: 'amber', width: 3, opacity: 0, progress: 0 });
    const history = s.code({
      x: 262, y: 482, w: 484, size: 13, opacity: 0,
      lines: CHANGES.map((c) => `${c.time}  ${c.op} ${c.id}  ${c.op === 'DELETE' ? 'row removed' : c.op === 'INSERT' ? `qty ${c.qty}` : `qty ${INITIAL.find((r) => r.id === c.id).qty} → ${c.qty}`}${c.touch === false ? '  (updated_at not set)' : ''}`),
    });
    const result = s.text({ x: 750, y: 482, text: '', size: 18, weight: 600, tone: 'ink', opacity: 0 });
    const movedBars = s.bars({ x: 500, y: 166, w: 340, h: 156, horizontal: true, labels: ['full refresh', 'incremental', 'log CDC'], values: [0, 0, 0], max: 7, digits: 0, labelW: 104, tone: 'blue', hl: order.indexOf(mode), hlTone: 'amber', title: 'rows or events moved', opacity: 0 });
    const wrongBars = s.bars({ x: 500, y: 328, w: 340, h: 156, horizontal: true, labels: ['full refresh', 'incremental', 'log CDC'], values: [0, 0, 0], max: 7, digits: 0, labelW: 104, tone: 'rose', hl: order.indexOf(mode), hlTone: 'amber', title: 'target rows wrong afterwards', opacity: 0 });

    const drawSource = (rows, marks = {}) => IDS.forEach((id, i) => {
      const r = rows.find((x) => x.id === id);
      const gone = !r && INITIAL.some((x) => x.id === id) && rows !== INITIAL;
      if (r) srcRows[i].set({ opacity: 1, label: text(r), tone: marks[id] || 'ink', variant: 'soft', glow: false });
      else if (gone) srcRows[i].set({ opacity: 0.55, label: `${id} · deleted`, tone: 'rose', variant: 'ghost', glow: false });
      else srcRows[i].set({ opacity: 0 });
    });
    const drawTarget = (rows, tone = () => 'ink') => IDS.forEach((id, i) => {
      const r = rows.find((x) => x.id === id);
      if (r) tgtRows[i].set({ opacity: 1, label: text(r), tone: tone(id), variant: 'soft', glow: false });
      else tgtRows[i].set({ opacity: 0, glow: false });
    });
    const changed = { 102: 'amber', 107: 'green', 104: 'amber' };

    s.step('A source you do not own', 'A parts distributor keeps its stock levels in the database behind its ERP system. An assistant that answers stock questions needs its own copy to query. You cannot change the ERP. You can only read from it.', () => {
      drawSource(INITIAL);
    });

    s.step('First sync: copy everything', `A connector authenticates to the source, reads every row and writes it to the target. It also records where it stopped: the newest updated_at it saw, ${CURSOR}, and its position in the database log. That saved state is the cursor.`, () => {
      lead.hide();
      connector.show();
      flow.set({ opacity: 1, progress: 1, label: `${INITIAL.length} rows`, flow: true });
      drawTarget(INITIAL);
      state.set({ opacity: 1, text: `saved cursor\nupdated_at ${CURSOR} · log position ${LOG_START}` });
    });

    s.step('The source keeps changing', `Business carries on. At ${CHANGES[0].time} an order takes part 102 from 12 down to 9, and at ${CHANGES[1].time} a new part, 107, is added. Both writes set updated_at, as a well-behaved application does.`, () => {
      flow.set({ opacity: 0, flow: false });
      drawSource(src1, { 102: 'amber', 107: 'green' });
      history.set({ opacity: 1, hl: [0, 1] });
    });

    s.step('Two awkward changes', `At ${CHANGES[2].time} part 103 is deleted outright. At ${CHANGES[3].time} a legacy script corrects part 104 from 55 to 50 without setting updated_at. Neither change leaves any trace in the timestamp column.`, () => {
      drawSource(src2, changed);
      history.set({ hl: [2, 3] });
    });

    s.step(`Sync again: ${mode === 'cdc' ? 'read the log' : mode === 'full' ? 'full refresh' : 'incremental'}`, {
      full: 'Full refresh keeps no state. It reads the entire table again on every run and replaces the copy with what it finds. Simple and always right, at the cost of moving every row to pick up a handful of changes.',
      incremental: `Incremental sync asks only for rows whose cursor column has moved past the saved mark: updated_at later than ${CURSOR}. The database does the filtering, so only changed rows should travel.`,
      cdc: 'Change data capture does not query the table at all. It reads the database\'s own write-ahead log from the saved position. Every committed insert, update and delete is recorded there, in order.',
    }[mode], () => {
      history.set({ hl: [] });
      query.show().pulse();
    });

    s.step('What travels', {
      full: `All ${src2.length} rows now in the table are read and sent, changed or not. On this toy table that is ${src2.length}. On a table of ten million rows it is ten million, on every run.`,
      incremental: 'Two rows match: 102 and 107. The deleted row 103 no longer exists, so no query can return it. Row 104 did change, but its timestamp did not, so the filter passes over it.',
      cdc: 'Four events arrive in commit order: the update to 102, the insert of 107, the delete of 103 and the update to 104. The log records what happened, whatever the timestamp column says.',
    }[mode], () => {
      IDS.forEach((id, i) => { if (run.moved.includes(id)) srcRows[i].glow(); });
      flow.set({ opacity: 1, progress: 1, label: `${run.moved.length} ${unit}`, flow: true });
      result.set({ opacity: 1, text: `moved in this sync: ${run.moved.length} ${unit}` });
    });

    s.step('Apply to the target', {
      full: 'The old copy is thrown away and replaced with the fresh one. Rows that vanished from the source vanish from the target too, because nothing of the old copy survives.',
      incremental: 'Each row is written as an upsert keyed on id: update the row if the id exists, insert it if not. 102 is updated and 107 is inserted. Nothing tells the target to remove 103 or to change 104.',
      cdc: `Each event is applied by primary key: an upsert for inserts and updates, a delete for deletes. After the four events the saved log position moves from ${LOG_START} to ${CHANGES[3].lsn}.`,
    }[mode], () => {
      srcRows.forEach((r) => r.glow(false));
      flow.set({ flow: false });
      drawTarget(run.target, (id) => (run.moved.includes(id) ? 'amber' : 'ink'));
      state.set({ text: mode === 'full' ? 'saved cursor\nnone: full refresh keeps no state' : mode === 'incremental' ? 'saved cursor\nupdated_at 09:10' : `saved cursor\nlog position ${CHANGES[3].lsn}` });
    });

    s.step('Compare with the source', {
      full: 'Row for row, the copy now equals the source. Correctness was never the weakness of full refresh. Its cost and the load it puts on the source system are.',
      incremental: 'Two rows are wrong. 103 is a ghost: deleted at the source, still in the copy. 104 still says 55. The assistant will now quote stock that does not exist, and no error was raised anywhere.',
      cdc: 'Row for row, the copy now equals the source. The delete and the silent update were both captured, because the log, not a timestamp column, is the record of what changed.',
    }[mode], () => {
      drawTarget(run.target, (id) => (run.wrong.includes(id) ? 'rose' : 'green'));
      IDS.forEach((id, i) => { if (run.wrong.includes(id)) tgtRows[i].glow(); });
      result.set({ text: `moved in this sync: ${run.moved.length} ${unit}\n${run.wrong.length ? `${run.wrong.length} rows in the copy are wrong` : 'the copy matches the source'}`, tone: run.wrong.length ? 'rose' : 'green' });
    });

    s.step('A delivery repeats', mode === 'full'
      ? 'Connections drop mid-batch, so connectors retry and the same rows can arrive twice: delivery is at least once. Replacing the copy twice gives the same copy, just as an upsert keyed on id can be repeated safely. That property is idempotence.'
      : 'Connections drop mid-batch, so connectors retry and the same row or event can arrive twice: delivery is at least once. Because every write is an upsert keyed on id, applying a change twice leaves the same result. That property is idempotence.', () => {
      flow.set({ label: `retry: the same ${run.moved.length} ${unit} again`, flow: true, tone: 'violet' });
      IDS.forEach((id, i) => { if (run.moved.includes(id) && run.target.some((r) => r.id === id)) tgtRows[i].pulse(); });
      result.set({ text: `delivered twice, applied by id\nduplicates created: 0`, tone: 'ink' });
    });

    s.step('Three modes, same four changes', `Full refresh moved ${runs.full.moved.length} rows and is right. Incremental moved ${runs.incremental.moved.length} and left ${runs.incremental.wrong.length} rows wrong. Log-based CDC moved ${runs.cdc.moved.length} events and is right. Without access to the log, a common compromise is incremental sync plus a periodic full refresh.`, () => {
      s.hide(connector, state, query, flow);
      movedBars.set({ opacity: 1, values: order.map((m) => runs[m].moved.length) });
      wrongBars.set({ opacity: 1, values: order.map((m) => runs[m].wrong.length) });
      result.set({ text: `${MODES[mode]}:\n${run.wrong.length ? `${run.wrong.length} rows in the copy are wrong` : 'the copy matches the source'}`, tone: run.wrong.length ? 'rose' : 'green' });
    });
  },
};
