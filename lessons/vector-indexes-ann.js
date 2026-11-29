// Approximate nearest-neighbour indexes on 24 two-dimensional vectors:
// exact scan, IVF (k-means cells), a small HNSW-style layered graph, and product quantisation.
const PTS = [
  [0.34, 0.74], [0.33, 0.96], [0.25, 0.70], [0.48, 0.74], [0.15, 0.76], [0.25, 0.86],
  [0.75, 0.85], [0.72, 0.63], [0.66, 0.86], [0.59, 0.85], [0.77, 0.71], [0.79, 0.80],
  [0.22, 0.34], [0.27, 0.21], [0.20, 0.13], [0.48, 0.34], [0.19, 0.06], [0.28, 0.39],
  [0.86, 0.27], [0.82, 0.16], [0.74, 0.36], [0.81, 0.13], [0.75, 0.38], [0.78, 0.16],
];
const QUERY = [0.62, 0.60];
const K = 3;       // neighbours wanted
const NLIST = 4;   // IVF cells
const M = 3;       // graph links per node
// Top layer of each vector, drawn once when it is inserted. With M = 3 about one
// vector in three reaches layer 1 and one in nine reaches layer 2.
const LEVEL = [0, 0, 0, 0, 1, 2, 0, 0, 0, 1, 1, 2, 0, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0];
const CELL_TONES = ['blue', 'teal', 'violet', 'ink'];

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const dq = (i) => dist(PTS[i], QUERY);
const ALL = PTS.map((_, i) => i);
const EXACT = [...ALL].sort((a, b) => dq(a) - dq(b));
const TRUTH = EXACT.slice(0, K);

// ---- IVF: Lloyd's k-means, then probe the nearest cells -------------------------
function kmeans() {
  let cent = [0, 6, 12, 18].map((i) => [...PTS[i]]);
  let assign = [];
  for (let it = 0; it < 25; it++) {
    const next = PTS.map((p) => { let b = 0; cent.forEach((c, j) => { if (dist(p, c) < dist(p, cent[b])) b = j; }); return b; });
    if (next.join() === assign.join()) break;
    assign = next;
    cent = cent.map((c, j) => {
      const m = PTS.filter((_, i) => assign[i] === j);
      return m.length ? [m.reduce((t, p) => t + p[0], 0) / m.length, m.reduce((t, p) => t + p[1], 0) / m.length] : c;
    });
  }
  return { cent, assign };
}
const IVF = kmeans();

// ---- a simplified HNSW: on every layer, link each node to its M nearest ----------
const LAYERS = [0, 1, 2].map((l) => {
  const nodes = ALL.filter((i) => LEVEL[i] >= l);
  const adj = new Map(nodes.map((i) => [i, new Set()]));
  for (const i of nodes) {
    nodes.filter((j) => j !== i).sort((a, b) => dist(PTS[i], PTS[a]) - dist(PTS[i], PTS[b])).slice(0, M)
      .forEach((j) => { adj.get(i).add(j); adj.get(j).add(i); });
  }
  const edges = [];
  for (const [i, set] of adj) for (const j of set) if (i < j) edges.push([i, j]);
  return { nodes, adj, edges };
});
const ENTRY = LAYERS[2].nodes[0];

function graphSearch(ef) {
  let cur = ENTRY;
  let comps = 1; // the entry point
  const upper = {};
  for (let l = 2; l >= 1; l--) {
    const path = [cur];
    const seen = new Set([cur]);
    for (;;) {
      let best = cur;
      for (const j of LAYERS[l].adj.get(cur)) {
        if (!seen.has(j)) { seen.add(j); comps++; }
        if (dq(j) < dq(best)) best = j;
      }
      if (best === cur) break;
      cur = best; path.push(cur);
    }
    upper[l] = path;
  }
  // layer 0: best-first search with a result list of size ef
  const visited = new Set([cur]);
  const cand = [cur];
  let res = [cur];
  const used = [];
  while (cand.length) {
    cand.sort((a, b) => dq(a) - dq(b));
    const c = cand.shift();
    if (res.length >= ef && dq(c) > dq(res[res.length - 1])) break;
    for (const j of LAYERS[0].adj.get(c)) {
      if (visited.has(j)) continue;
      visited.add(j); comps++;
      used.push([c, j]);
      if (res.length < ef || dq(j) < dq(res[res.length - 1])) {
        cand.push(j); res.push(j);
        res.sort((a, b) => dq(a) - dq(b));
        if (res.length > ef) res.pop();
      }
    }
  }
  return { upper, start0: cur, visited: [...visited], used, result: res.slice(0, K), comps };
}

// ---- product quantisation of one 6-dimensional vector ---------------------------
const PQ_VEC = [0.82, 0.10, 0.31, 0.77, 0.55, 0.48];
const CODEBOOKS = [
  [[0.1, 0.1], [0.2, 0.8], [0.8, 0.2], [0.9, 0.9]],
  [[0.3, 0.8], [0.7, 0.3], [0.1, 0.2], [0.9, 0.7]],
  [[0.2, 0.2], [0.5, 0.5], [0.8, 0.1], [0.6, 0.9]],
];
const PQ_CODES = CODEBOOKS.map((cb, j) => {
  const sub = PQ_VEC.slice(2 * j, 2 * j + 2);
  let b = 0; cb.forEach((c, i) => { if (dist(c, sub) < dist(cb[b], sub)) b = i; });
  return b;
});
const PQ_DECODED = PQ_CODES.flatMap((c, j) => CODEBOOKS[j][c]);
const PQ_ERR = Math.max(...PQ_VEC.map((v, i) => Math.abs(v - PQ_DECODED[i])));

export default {
  id: 'vector-indexes-ann',
  title: 'Vector indexes: HNSW, IVF, PQ',
  tagline: 'How a search over millions of vectors avoids comparing the query with all of them, and what it gives up.',

  mechanism: [
    {
      h: 'Exact search and why it stops scaling',
      p: [
        'The honest way to find the nearest vectors is to measure the distance from the query to every stored vector and keep the smallest. With N vectors of d dimensions that is N × d multiplications per query. It is exact, simple and perfectly good for thousands of vectors.',
        'At millions of vectors per query it becomes the bottleneck. Approximate nearest-neighbour (ANN) indexes look at only a small part of the collection. The price is recall: the share of the true nearest neighbours that the index actually returns.',
      ],
      formula: 'recall@k = | returned ∩ true top-k | / k',
    },
    {
      h: 'IVF: search a few cells',
      p: [
        'An inverted-file index clusters the vectors with k-means into nlist cells when the index is built, and files each vector under its nearest centroid. A query is compared with the centroids, then only the vectors in the nprobe nearest cells are scanned.',
        'A true neighbour that sits just across a cell boundary is missed unless that cell is probed too. Raising nprobe buys recall with more comparisons; at nprobe = nlist it is exact search again.',
      ],
      formula: 'cost ≈ nlist + nprobe × N / nlist     distance computations',
    },
    {
      h: 'HNSW: walk a layered graph',
      p: [
        'HNSW (hierarchical navigable small world) stores a graph in which every vector is linked to a bounded number of near neighbours: up to M on each upper layer and, in hnswlib and FAISS, up to 2M on the bottom layer. Each vector is also given a random top layer, drawn so that every layer holds exponentially fewer vectors than the one below. Upper layers are sparse, so their links are long.',
        'Search enters at the top, greedily hops to whichever neighbour is closer to the query, and drops a layer when no neighbour is closer. On layer 0 it runs a best-first search that keeps the ef best candidates found so far. Larger ef means more comparisons and higher recall.',
        'The graph in this animation is simplified: the layers are assigned by hand and each node is linked to its 3 nearest on every layer. Real HNSW inserts vectors one at a time and prunes links with a heuristic that keeps some longer edges, so that clusters stay connected.',
      ],
      formula: 'top layer = ⌊ −ln(u) × 1/ln(M) ⌋     u uniform in (0, 1)',
    },
    {
      h: 'Product quantisation: shrink the vectors',
      p: [
        'IVF and HNSW decide which vectors to look at. Product quantisation (PQ) makes each vector smaller. Split the vector into m sub-vectors; for each position learn a codebook of centroids with k-means, usually 256 of them; store only the id of the nearest centroid, one byte per sub-vector.',
        'A 768-dimensional float32 vector takes 3,072 bytes. With m = 96 it is stored in 96 bytes. Distances are then estimated from small lookup tables instead of the original numbers, so they are approximate, which is why PQ results are often re-scored against the full vectors.',
      ],
    },
  ],

  toolsNote: 'A vector database is an ANN index plus storage, metadata filtering and updates. The index types underneath are a short list.',
  tools: [
    { name: 'FAISS', kind: 'library', note: 'An in-process library of index types: IndexFlat (exact scan), IndexIVFFlat, IndexHNSWFlat, and IVF combined with PQ. Indexes can be composed, for example IVF cells holding PQ codes.' },
    { name: 'hnswlib', kind: 'library', note: 'A compact C++ implementation of HNSW with Python bindings. You set M and ef_construction when building, and ef at query time.' },
    { name: 'pgvector', kind: 'Postgres extension', note: 'Adds a vector column type with two ANN index types: hnsw and ivfflat. The query-time knobs are hnsw.ef_search and ivfflat.probes. Without an index it does an exact scan.' },
    { name: 'Qdrant · Weaviate · Milvus', kind: 'vector database', note: 'Servers built around graph or IVF indexes, adding payload filtering, replication, quantisation options and incremental updates.' },
    { name: 'LanceDB', kind: 'embedded database', note: 'Stores vectors in a columnar file format on disk and searches them with IVF-PQ style indexes, so the index does not have to fit in memory.' },
    { name: 'Pinecone', kind: 'managed service', note: 'A hosted vector index: you send vectors and queries over an API and the service operates the index and its storage.' },
  ],

  pipeline: {
    stages: ['Chunk', 'Embed', 'Build index', 'Embed query', 'ANN search', 'Rerank', 'Prompt'],
    active: 4,
    note: 'The index is built offline from chunk embeddings and queried on every request. Its recall is an upper bound on what the rest of a retrieval pipeline can find.',
  },

  pitfalls: [
    'Treating results as exact. An ANN index can silently miss true neighbours; measure recall@k against an exact scan on a sample of real queries.',
    'Tuning only for speed. nprobe and ef trade latency for recall, and the right point depends on your data, so set them from measurements.',
    'Reaching for a dedicated vector database too early. For a modest corpus, brute force or a Postgres extension is simpler and often fast enough.',
    'Forgetting memory. HNSW keeps the full vectors plus the graph links in memory and is slower to build; IVF with PQ is far smaller but loses recall unless results are re-scored.',
  ],

  takeaways: [
    'Exact search compares the query with every vector; ANN indexes compare it with a small, well-chosen part.',
    'IVF narrows the search to a few k-means cells; HNSW walks a layered neighbour graph; PQ compresses the vectors themselves.',
    'Every ANN index has a knob (nprobe, ef) that trades speed for recall.',
    'Approximate means measurable: always report recall against exact search.',
  ],

  sources: [
    { title: 'Malkov & Yashunin, "Efficient and robust approximate nearest neighbor search using Hierarchical Navigable Small World graphs" (2016)', url: 'https://arxiv.org/abs/1603.09320' },
    { title: 'Douze et al., "The Faiss library" (2024)', url: 'https://arxiv.org/abs/2401.08281' },
    { title: 'Faiss wiki: Faiss indexes', url: 'https://github.com/facebookresearch/faiss/wiki/Faiss-indexes' },
    { title: 'pgvector documentation (HNSW and IVFFlat)', url: 'https://github.com/pgvector/pgvector' },
  ],

  build(s) {
    const { u } = s;
    const nprobe = s.slider('nprobe', { label: 'IVF: cells probed (nprobe)', min: 1, max: 4, step: 1, value: 1 });
    const ef = s.slider('ef', { label: 'HNSW: candidate list (ef)', min: 3, max: 8, step: 1, value: 3 });

    // ---- run the three searches
    const N = PTS.length;
    const cellOrder = [0, 1, 2, 3].sort((a, b) => dist(IVF.cent[a], QUERY) - dist(IVF.cent[b], QUERY));
    const probed = cellOrder.slice(0, nprobe);
    const scanned = ALL.filter((i) => probed.includes(IVF.assign[i]));
    const ivfResult = [...scanned].sort((a, b) => dq(a) - dq(b)).slice(0, K);
    const ivfComps = NLIST + scanned.length;
    const ivfHit = TRUTH.filter((t) => ivfResult.includes(t)).length;
    const g = graphSearch(ef);
    const gHit = TRUTH.filter((t) => g.result.includes(t)).length;
    const missed = (result) => TRUTH.filter((t) => !result.includes(t));

    // ---- phase A: one large plot
    const qMark = (label = 'query') => ({ x: QUERY[0], y: QUERY[1], tone: 'amber', r: 9, label, opacity: 1 });
    const cMarks = (on) => IVF.cent.map((c, j) => ({ x: c[0], y: c[1], tone: CELL_TONES[j], r: 11, label: `cell ${j + 1}`, opacity: on ? (on === true || on.includes(j) ? 1 : 0.3) : 0 }));
    const rays = (toPts, toCent) => [
      ...ALL.map((i) => ({ x1: QUERY[0], y1: QUERY[1], x2: PTS[i][0], y2: PTS[i][1], tone: 'amber', width: 1.4, opacity: toPts.includes(i) ? 0.75 : 0 })),
      ...IVF.cent.map((c, j) => ({ x1: QUERY[0], y1: QUERY[1], x2: c[0], y2: c[1], tone: 'amber', width: 2.5, dashed: true, opacity: toCent.includes(j) ? 1 : 0 })),
    ];
    const dots = (fn) => ALL.map((i) => ({ x: PTS[i][0], y: PTS[i][1], tone: 'blue', r: 6, opacity: 1, ...fn(i) }));
    const main = s.plot({
      x: 295, y: 280, w: 550, h: 520, xRange: [0, 1], yRange: [0, 1], ticks: false, title: '24 stored vectors, drawn in 2-D',
      points: dots(() => ({})), marks: [qMark(), ...cMarks(false)], lines: rays([], []),
    });

    const tComps = s.box({ x: 688, y: 82, w: 184, h: 104, label: String(N), sub: 'distance computations', size: 32, tone: 'amber', opacity: 0 });
    const tRecall = s.box({ x: 884, y: 82, w: 184, h: 104, label: '3 / 3', sub: 'recall@3', size: 32, tone: 'green', opacity: 0 });
    const CODE = {
      exact: ['for v in vectors:          # all 24', '    d = distance(q, v)', 'return the 3 smallest d'],
      ivf: ['# build once', 'cells = kmeans(vectors, nlist=4)', '# every query', `near = ${nprobe} closest centroid${nprobe > 1 ? 's' : ''}`, 'scan only vectors in near'],
      hnsw: ['p = entry point, top layer', 'for layer in 2, 1:', '    hop to a nearer neighbour', '    until none is nearer', `layer 0: best-first, keep ${ef}`],
    };
    const code = s.code({ x: 786, y: 248, w: 380, lines: CODE.exact, title: 'exact search', size: 14 });
    const cost = s.bars({ x: 786, y: 440, w: 380, h: 180, horizontal: true, labelW: 132, labels: ['exact', `IVF nprobe ${nprobe}`, `HNSW ef ${ef}`], values: [0, 0, 0], max: N, digits: 0, tone: 'amber', title: 'distance computations per query', opacity: 0 });
    const recallBars = s.bars({ x: 786, y: 400, w: 380, h: 180, horizontal: true, labelW: 132, labels: ['exact', `IVF nprobe ${nprobe}`, `HNSW ef ${ef}`], values: [1, ivfHit / K, gHit / K], max: 1, digits: 2, tone: 'green', title: 'recall@3', opacity: 0 });

    // ---- phase B: one small plot per graph layer
    const layerLines = (l, on, used = []) => [
      ...LAYERS[l].edges.map(([a, b]) => ({ x1: PTS[a][0], y1: PTS[a][1], x2: PTS[b][0], y2: PTS[b][1], tone: 'muted', width: 1.3, opacity: 0.7 })),
      ...(l ? u.range(3, (i) => {
        const path = g.upper[l];
        const a = path[Math.min(i, path.length - 1)], b = path[Math.min(i + 1, path.length - 1)];
        return { x1: PTS[a][0], y1: PTS[a][1], x2: PTS[b][0], y2: PTS[b][1], tone: 'amber', width: 4, opacity: on && i < path.length - 1 ? 1 : 0 };
      }) : LAYERS[0].edges.map(([a, b]) => {
        const hit = used.some(([c, j]) => (c === a && j === b) || (c === b && j === a));
        return { x1: PTS[a][0], y1: PTS[a][1], x2: PTS[b][0], y2: PTS[b][1], tone: 'amber', width: 3, opacity: hit ? 1 : 0 };
      })),
    ];
    const layerDots = (l, fn = () => ({})) => LAYERS[l].nodes.map((i) => ({ x: PTS[i][0], y: PTS[i][1], tone: 'blue', r: l ? 7 : 5, opacity: 1, ...fn(i) }));
    const LX = { 2: 172, 1: 500, 0: 828 };
    const layer = [0, 1, 2].map((l) => s.plot({
      x: LX[l], y: 182, w: 316, h: 316, xRange: [0, 1], yRange: [0, 1], ticks: false, grid: false,
      title: `layer ${l} · ${LAYERS[l].nodes.length} vectors`,
      points: layerDots(l), lines: layerLines(l, false), marks: [{ ...qMark('q'), r: 7 }], opacity: 0,
    }));
    const drop21 = s.arrow({ from: { x: 322, y: 182 }, to: { x: 350, y: 182 }, tone: 'amber', width: 3, opacity: 0, gap: 0 });
    const drop10 = s.arrow({ from: { x: 650, y: 182 }, to: { x: 678, y: 182 }, tone: 'amber', width: 3, opacity: 0, gap: 0 });

    // ---- phase C: product quantisation
    const pqVec = s.matrix({ x: 250, y: 84, cell: 60, gap: 4, values: [PQ_VEC], showValues: true, digits: 2, tone: 'blue', title: 'one vector · 6 floats · 24 bytes', opacity: 0 });
    const pqBooks = CODEBOOKS.map((cb, j) => s.matrix({ x: 122 + j * 128, y: 290, cell: 44, gap: 4, values: cb, showValues: true, digits: 1, tone: 'violet', rowLabels: ['0', '1', '2', '3'], title: `codebook ${j + 1}`, opacity: 0 }));
    const pqCodes = s.matrix({ x: 250, y: 486, cell: 60, gap: 68, values: [PQ_CODES], range: [0, 6], showValues: true, digits: 0, tone: 'amber', title: 'stored instead · 3 centroid ids', opacity: 0 });
    const pqOut = s.matrix({ x: 760, y: 486, cell: 60, gap: 4, values: [PQ_DECODED], showValues: true, digits: 2, tone: 'teal', title: 'decoded approximation', opacity: 0 });
    const pqNote = s.text({ x: 540, y: 96, anchor: 'start', size: 16, tone: 'muted', text: 'Split into 3 sub-vectors of 2 numbers.\nEach has its own codebook of 4 centroids,\nlearned with k-means over the collection.', opacity: 0 });
    const pqMem = s.text({ x: 540, y: 290, anchor: 'start', size: 16, mono: true, tone: 'ink', text: `here: 24 bytes → 3 codes\nusually: 256 centroids, so 1 byte per code\n768 dims: 3,072 bytes → 96 bytes (m = 96)\nmax error in this vector: ${PQ_ERR.toFixed(2)}`, opacity: 0 });
    const pqArrow = s.arrow({ from: { x: 424, y: 486 }, to: { x: 556, y: 486 }, tone: 'teal', label: 'look up', width: 2.5, opacity: 0, progress: 0 });
    const pq = [pqVec, ...pqBooks, pqCodes, pqOut, pqNote, pqMem, pqArrow];

    const tone3 = (result) => (i) => (result.includes(i) ? { tone: 'green', r: 9 } : missed(result).includes(i) ? { tone: 'rose', r: 9 } : null);
    const say = (hit) => (hit === K ? 'all three true neighbours' : `${hit} of the 3 true neighbours`);

    // ---- steps
    s.step('Compare with everything', `Exact search measures the distance from the query to all ${N} stored vectors and keeps the closest. Simple and always right, but the work grows with every vector added.`, () => {
      main.set({ lines: rays(ALL, []) });
      tComps.show();
    });

    s.step('The true neighbours', 'The three nearest vectors are the ground truth. Every approximate index is judged against them: recall@3 is the share of these three that the index also returns.', () => {
      main.set({ lines: rays(TRUTH, []), points: dots((i) => (TRUTH.includes(i) ? { tone: 'green', r: 9 } : { opacity: 0.45 })) });
      tRecall.show().pulse();
      cost.set({ opacity: 1, values: [N, 0, 0] });
    });

    s.step('IVF: cluster first', `An inverted-file index runs k-means once, when the index is built, and files every vector under its nearest centroid. Here that gives ${NLIST} cells of ${[0, 1, 2, 3].map((j) => IVF.assign.filter((a) => a === j).length).join(', ')} vectors.`, () => {
      main.set({ lines: rays([], []), marks: [qMark(), ...cMarks(true)], points: dots((i) => ({ tone: CELL_TONES[IVF.assign[i]] })) });
      code.set({ lines: CODE.ivf, title: 'inverted file index (IVF)', hl: [0, 1] });
      s.hide(tComps, tRecall);
    });

    s.step('Probe the nearest cells', `The query is compared with the ${NLIST} centroids, then ${nprobe === NLIST ? `all ${NLIST} cells are` : nprobe === 1 ? 'only the nearest cell is' : `only the ${nprobe} nearest cells are`} scanned: ${NLIST} + ${scanned.length} = ${ivfComps} distance computations ${ivfComps < N ? `instead of ${N}` : `against ${N} for exact search`}.`, () => {
      main.set({
        lines: rays(scanned, probed), marks: [qMark(), ...cMarks(probed)],
        points: dots((i) => (scanned.includes(i) ? { tone: CELL_TONES[IVF.assign[i]] } : { tone: CELL_TONES[IVF.assign[i]], opacity: 0.25 })),
      });
      code.set({ hl: [2, 3, 4] });
      tComps.set({ opacity: 1, label: String(ivfComps) });
      cost.set({ values: [N, ivfComps, 0] });
    });

    s.step(ivfHit === K ? 'Enough cells probed' : 'Fast, but approximate', ivfHit === K
      ? `With nprobe = ${nprobe} the scanned cells contain ${say(ivfHit)}, so recall@3 is 3 / 3. ${nprobe === NLIST ? 'Every cell was scanned, so this is exact search with extra steps.' : 'Probing fewer cells is cheaper but can miss one.'}`
      : `The scan returns ${say(ivfHit)}. The third sits just across a cell boundary, in a cell that was not probed, so a slightly farther vector is returned instead. Raise nprobe to trade speed for recall.`, () => {
      main.set({
        lines: rays(ivfResult, []),
        points: dots((i) => tone3(ivfResult)(i) || (scanned.includes(i) ? { tone: CELL_TONES[IVF.assign[i]], opacity: 0.6 } : { tone: CELL_TONES[IVF.assign[i]], opacity: 0.25 })),
      });
      tRecall.set({ opacity: 1, label: `${ivfHit} / 3`, tone: ivfHit === K ? 'green' : 'rose' }).pulse();
    });

    s.step('HNSW: a layered graph', `HNSW links each vector to a few near neighbours, then stacks sparser graphs on top. All ${N} vectors are on layer 0, ${LAYERS[1].nodes.length} of them also on layer 1, and ${LAYERS[2].nodes.length} on layer 2, where links span the whole space.`, () => {
      s.hide(main, tComps, tRecall);
      s.show(layer);
      code.set({ x: 215, y: 446, w: 390, lines: CODE.hnsw, title: 'HNSW search', hl: [] });
      cost.set({ x: 800, y: 446, w: 360, h: 170 });
    });

    s.step('Enter at the top', `Search starts at a fixed entry point on the top layer and hops to whichever neighbour is closer to the query, until none is. Here that takes ${g.upper[2].length - 1} hop${g.upper[2].length === 2 ? '' : 's'} across a graph of ${LAYERS[2].nodes.length} vectors.`, () => {
      const path = g.upper[2];
      layer[2].set({ lines: layerLines(2, true), points: layerDots(2, (i) => (path.includes(i) ? { tone: 'amber', r: 9 } : null)) });
      code.set({ hl: [0, 1, 2, 3] });
      s.spotlight(layer[2], code);
    });

    s.step('Drop a layer, hop again', `The vector it stopped on is the starting point one layer down, where there are more vectors and shorter links. Greedy hops again: ${g.upper[1].length - 1} here. Each layer gets closer in a few cheap steps.`, () => {
      const path = g.upper[1];
      layer[1].set({ lines: layerLines(1, true), points: layerDots(1, (i) => (path.includes(i) ? { tone: 'amber', r: 9 } : null)) });
      drop21.set({ opacity: 1 });
      s.spotlight(layer[1], code, drop21);
    });

    s.step('Search the bottom layer', `On layer 0 the search keeps the ${ef} best candidates found so far and expands the closest until the list stops improving. In total ${g.comps} distance computations, returning ${say(gHit)}.`, () => {
      s.spotlight();
      layer[0].set({
        lines: layerLines(0, true, g.used),
        points: layerDots(0, (i) => tone3(g.result)(i) || (g.visited.includes(i) ? { tone: 'amber', r: 6 } : { opacity: 0.4 })),
      });
      drop10.set({ opacity: 1 });
      code.set({ hl: [4] });
      tComps.set({ opacity: 1, x: 510, y: 408, w: 180, h: 78, size: 26, label: String(g.comps) });
      tRecall.set({ opacity: 1, x: 510, y: 494, w: 180, h: 78, size: 26, label: `${gHit} / 3`, tone: gHit === K ? 'green' : 'rose' });
      cost.set({ values: [N, ivfComps, g.comps] });
    });

    s.step('Compress the vectors too', 'IVF and HNSW choose which vectors to compare. Product quantisation shrinks each vector: split it into sub-vectors, and for each one find the nearest centroid in a small learned codebook.', () => {
      s.hide(layer, drop21, drop10, code, cost, tComps, tRecall);
      s.show(pqVec, pqBooks, pqNote);
      pqBooks.forEach((b, j) => b.set({ hl: [[PQ_CODES[j], 0], [PQ_CODES[j], 1]] }));
    });

    s.step('Store codes, not floats', `Only the centroid ids ${PQ_CODES.join(', ')} are stored. Decoding looks the centroids up again and gives an approximation of the original, off by at most ${PQ_ERR.toFixed(2)} here. Far less memory, slightly blurred distances.`, () => {
      s.show(pqCodes, pqOut, pqMem);
      pqArrow.set({ opacity: 1, progress: 1 });
      pqOut.pulse();
    });

    s.step('Trade recall for speed', `Exact: ${N} comparisons, recall 1. IVF: ${ivfComps}, recall ${(ivfHit / K).toFixed(2)}. HNSW: ${g.comps}, recall ${(gHit / K).toFixed(2)}. With 24 vectors the saving is small; it widens as the collection grows. Always measure recall against exact search.`, () => {
      s.hide(pq);
      main.set({ opacity: 1, lines: rays(TRUTH, []), marks: [qMark(), ...cMarks(false)], points: dots((i) => (TRUTH.includes(i) ? { tone: 'green', r: 9 } : { opacity: 0.45 })) });
      cost.set({ opacity: 1, x: 786, y: 140, w: 380, h: 180 });
      recallBars.show();
    });
  },
};
