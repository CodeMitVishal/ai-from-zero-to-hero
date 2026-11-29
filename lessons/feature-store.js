// Feature store: one definition, an offline store with full history, an online store with the
// latest value, and the point-in-time join that keeps the future out of training data.
const UPDATES = [{ day: 0, v: 3 }, { day: 2, v: 5 }, { day: 5, v: 2 }, { day: 8, v: 7 }]; // orders_7d for user 42
const NOW = 10;
const ONLINE = [['user 41', 4], ['user 42', UPDATES[UPDATES.length - 1].v], ['user 43', 0]];

export default {
  id: 'feature-store',
  title: 'Feature stores',
  tagline: 'Define a feature once, keep its history for training and its latest value for serving, and never let the two disagree.',

  mechanism: [
    {
      h: 'One feature, two access patterns',
      p: [
        'A feature such as "orders by this user in the last 7 days" is needed in two places. Training needs its value for thousands of past events, read in bulk, with no hurry. Serving needs its value for one user right now, within a few milliseconds.',
        'No single database does both well, so a feature store keeps two. The offline store holds every value the feature has ever had, each with a timestamp, in a warehouse or data lake. The online store holds only the latest value per entity in a key-value database. Both are filled from one feature definition by a process called materialisation.',
      ],
    },
    {
      h: 'The point-in-time join',
      p: [
        'A training set is built by joining labelled events to feature values. Joining on the entity key alone returns whatever value is in the table, usually the latest. For an event from last month, that value includes things that happened after the event. The model trains on information it will never have at prediction time, looks excellent offline and fails in production.',
        'A point-in-time join prevents this. For each labelled event it takes the most recent feature value whose timestamp is at or before the event\'s timestamp. Every row sees the world as it was at its own moment.',
      ],
      formula: 'value(event) = feature value with the largest timestamp ≤ event timestamp',
    },
    {
      h: 'Training-serving skew',
      p: [
        'Skew means the same feature has different values in training and in serving. Leaky joins are one cause. Another is two implementations: a SQL query written for the training set and separate application code written for the live service, which drift apart in window boundaries, time zones or null handling. A third is staleness, when the online value lags behind the data.',
        'Skew raises no error. The model simply receives inputs unlike those it learned from and its predictions get quietly worse. A single definition that feeds both stores removes the two-implementations cause; point-in-time joins remove the leak.',
      ],
    },
    {
      h: 'When you need one',
      p: [
        'A feature store is shared infrastructure. It pays off when many models reuse the same features, when features must be fresh at request time, or when several teams need a catalogue of what already exists. A single model trained from one table in a notebook does not need one; a careful point-in-time query is enough.',
      ],
    },
  ],

  toolsNote: 'All of these keep a registry of feature definitions, an offline store, an online store, and a point-in-time join for building training sets.',
  tools: [
    { name: 'Feast', kind: 'open source', note: 'Feature views are declared in Python over your existing warehouse tables. get_historical_features runs the point-in-time join; materialize copies the latest values into an online store such as Redis; get_online_features reads them by key.' },
    { name: 'Tecton', kind: 'managed platform', note: 'Also runs the batch and streaming pipelines that compute the features, then writes the results to both stores. Databricks announced it was acquiring Tecton in 2025.' },
    { name: 'Hopsworks', kind: 'platform', note: 'Feature groups are written once and stored twice: a table format with history for training and a key-value database for online reads.' },
    { name: 'Vertex AI Feature Store', kind: 'cloud service', note: 'Uses BigQuery tables as the offline source and serves the latest values from them through a low-latency online endpoint.' },
    { name: 'SageMaker Feature Store', kind: 'cloud service', note: 'Feature groups with an online store for the latest record per key and an offline store in S3 that keeps every record.' },
    { name: 'Databricks Feature Store', kind: 'platform', note: 'Feature tables in the lakehouse. A model logged with its feature lookups fetches the same features automatically when it is served.' },
  ],

  pipeline: {
    stages: ['Raw data', 'Feature definition', 'Materialise', 'Offline store', 'Point-in-time join', 'Train', 'Online store', 'Serve'],
    active: 4,
    note: 'The feature store sits between data and model on both paths. Training reads history through a point-in-time join; serving reads the latest value by key.',
  },

  pitfalls: [
    'Joining labels to features on the entity key alone. The result contains values from after the event, and the model\'s offline score is inflated by leakage.',
    'Computing a feature with one piece of code for training and another for serving. Small differences in windows or null handling become skew.',
    'Ignoring freshness. If the online value is updated nightly, a feature called "last hour" is not what the model was trained on.',
    'Adopting a feature store for one small model. It is infrastructure for many models and real-time features; start with a correct point-in-time query.',
  ],

  takeaways: [
    'A feature store materialises one definition into an offline store with full history and an online store with the latest value per key.',
    'A point-in-time join gives each training row the feature value as it was at that row\'s timestamp.',
    'Training-serving skew, the same feature differing between the two paths, fails silently.',
    'It is worth the overhead when features are shared, real-time, or both.',
  ],

  sources: [
    { title: 'Google Cloud Architecture Center, "MLOps: Continuous delivery and automation pipelines in machine learning" (feature store section)', url: 'https://docs.cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning' },
    { title: 'Feast documentation: Point-in-time joins', url: 'https://docs.feast.dev/getting-started/concepts/point-in-time-joins' },
    { title: 'Chip Huyen, "Designing Machine Learning Systems" (2022), ch. 5 and ch. 10', url: 'https://github.com/chiphuyen/dmls-book' },
  ],

  build(s) {
    const t = s.slider('t', { label: 'Day of the labelled event', min: 1, max: 9, step: 1, value: 4 });

    // ---- the two joins
    const pit = [...UPDATES].reverse().find((uv) => uv.day <= t); // most recent value at or before the event
    const latest = UPDATES[UPDATES.length - 1];
    const leak = latest.day > t;
    const steps = UPDATES.flatMap((uv, i) => [[uv.day, uv.v], [i + 1 < UPDATES.length ? UPDATES[i + 1].day : NOW, uv.v]]);

    // ---- layout
    const def = s.box({ x: 500, y: 48, w: 520, h: 56, label: 'Feature definition', sub: 'orders_7d = number of orders by this user in the last 7 days', tone: 'violet' });
    const intro = s.text({ x: 500, y: 300, text: 'Training needs every past value.\nServing needs the current one, in milliseconds.', size: 22, tone: 'muted' });
    const mk = (o = {}) => ({
      marks: [
        { x: t, y: 0, tone: 'amber', r: 7, label: o.event ? `event · day ${t}` : '', opacity: o.event ? 1 : 0 },
        { x: t, y: latest.v, tone: 'rose', r: 7, label: o.naive ? `latest: ${latest.v}` : '', opacity: o.naive ? (o.pit ? 0.45 : 1) : 0 },
        { x: t, y: pit.v, tone: 'green', r: 8, label: o.pit ? `as of day ${t}: ${pit.v}` : '', opacity: o.pit ? 1 : 0 },
      ],
      lines: [
        { x1: t, y1: 0, x2: t, y2: 8, tone: 'amber', width: 2.5, dashed: true, opacity: o.event ? 1 : 0 },
        { x1: latest.day, y1: latest.v, x2: t, y2: latest.v, tone: 'rose', width: 3, dashed: true, opacity: o.naive ? (o.pit ? 0.35 : 1) : 0 },
        { x1: pit.day, y1: pit.v, x2: t, y2: pit.v, tone: 'green', width: 5, opacity: o.pit ? 1 : 0 },
      ],
      regions: [{ x0: t, y0: 0, x1: NOW, y1: 8, tone: 'rose', opacity: o.event ? 1 : 0 }],
    });
    const hist = s.plot({
      x: 290, y: 312, w: 540, h: 350, xRange: [0, NOW], yRange: [0, 8], xLabel: 'day', yLabel: 'orders_7d', title: 'offline store · user 42 · every value, timestamped',
      series: [{ points: steps, tone: 'blue', width: 3 }],
      points: UPDATES.map((uv) => ({ x: uv.day, y: uv.v, tone: 'blue', r: 6 })),
      ...mk(), opacity: 0,
    });
    const a1 = s.arrow({ from: def, to: hist, fromSide: 'bottom', toSide: 'top', label: 'materialise', opacity: 0, progress: 0 });
    const onHead = s.text({ x: 790, y: 304, text: 'online store · latest value per key', size: 13.5, weight: 600, tone: 'teal', opacity: 0 });
    const online = s.matrix({ x: 800, y: 200, cell: 52, gap: 6, values: ONLINE.map((r) => [r[1]]), range: [0, 8], showValues: true, digits: 0, tone: 'teal', rowLabels: ONLINE.map((r) => r[0]), opacity: 0 });
    const onNote = s.text({ x: 842, y: 200, text: 'one row per user\nread by key', size: 14, anchor: 'start', tone: 'muted', opacity: 0 });
    const a2 = s.arrow({ from: def, to: online, fromSide: 'right', toSide: 'top', bend: -30, opacity: 0, progress: 0 });
    const rowHead = s.text({ x: 775, y: 348, text: 'training row built for this event', size: 13.5, weight: 600, tone: 'muted', opacity: 0 });
    const row = s.tokens([`day ${t}`, 'orders_7d = ?', 'label = 1'], { x: 775, y: 384, gap: 8, size: 14, opacity: 0 });
    const skew = s.bars({
      x: 775, y: 478, w: 400, h: 124, horizontal: true, labelW: 138, digits: 0, max: 8, tone: 'green', hl: leak ? 0 : -1, hlTone: 'rose',
      labels: ['leaky join', 'point-in-time', 'seen when serving'], values: [latest.v, pit.v, pit.v], title: `orders_7d for the event on day ${t}`, opacity: 0,
    });

    s.step('One feature, two consumers', 'A feature is defined once: the number of orders a user placed in the last 7 days. Training needs its value for many past moments. Serving needs its value now, for one user, fast.', () => {
      def.glow();
    });

    s.step('Offline store: full history', 'The offline store keeps every value the feature has had, each with the time it was written. For user 42 it was 3, then 5 from day 2, then 2 from day 5, then 7 from day 8. This is what training reads.', () => {
      def.glow(false);
      intro.hide();
      hist.show();
      a1.set({ opacity: 1, progress: 1 });
    });

    s.step('Online store: latest only', `The same definition also fills an online store: a key-value table holding one row per user with the current value, ${latest.v} for user 42. A lookup by key takes milliseconds. This is what serving reads.`, () => {
      s.show(onHead, online, onNote);
      a2.set({ opacity: 1, progress: 1 });
    });

    s.step('A labelled event', `To train, every labelled event needs a feature value. This event happened on day ${t}: user 42 was shown an offer and bought. At that moment only the values left of the line existed.`, () => {
      hist.set(mk({ event: true }));
      s.show(rowHead, row);
      row[0].tone('amber');
    });

    s.step(leak ? 'The naive join leaks' : 'The naive join', leak
      ? `Joining on user id alone returns the value in the table today: ${latest.v}, written on day ${latest.day}, ${latest.day - t} day${latest.day - t > 1 ? 's' : ''} after the event. The training row now holds information from the future.`
      : `Joining on user id alone returns the value in the table today: ${latest.v}. Here that happens to be correct, because nothing changed after day ${latest.day}. Move the event earlier and the same join leaks the future.`, () => {
      hist.set(mk({ event: true, naive: true }));
      row[1].set({ label: `orders_7d = ${latest.v}`, tone: leak ? 'rose' : 'green' });
    });

    s.step('Point-in-time join', `A point-in-time join walks back from the event to the most recent value at or before day ${t}: ${pit.v}, written on day ${pit.day}. Each training row sees only what was known at its own timestamp.`, () => {
      hist.set(mk({ event: true, naive: true, pit: true }));
      row[1].set({ label: `orders_7d = ${pit.v}`, tone: 'green' }).pulse();
    });

    s.step('Serving reads the online store', `At prediction time the service looks up user 42 by key and gets ${latest.v}. No history is scanned: for a prediction made now, the latest value is the point-in-time value.`, () => {
      online.set({ hlRow: 1 });
      a2.set({ tone: 'teal', flow: true });
    });

    s.step('Training-serving skew', leak
      ? `Skew is one feature having different values in training and serving. The leaky join trained on ${latest.v} where serving would have seen ${pit.v}. Two separate implementations of a feature cause the same damage, and neither raises an error.`
      : `Skew is one feature having different values in training and serving. For this event both joins give ${pit.v}, so there is none. Skew also appears when training and serving compute a feature with different code.`, () => {
      a2.set({ flow: false });
      skew.show();
    });

    s.step('Define once, materialise twice', 'One definition feeds both stores, so training and serving share one implementation, and point-in-time joins keep the future out of training data. That is the core job of a feature store.', () => {
      def.glow();
      online.set({ hlRow: -1 });
      a1.set({ tone: 'violet' });
      a2.set({ tone: 'violet' });
    });
  },
};
