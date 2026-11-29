// Model serving: a small discrete simulation of one GPU answering 20 requests,
// first one at a time, then with dynamic batching (max batch size + max wait).
const ARRIVALS = [0, 1, 3, 4, 8, 9, 10, 15, 16, 18, 22, 23, 24, 25, 31, 33, 34, 40, 41, 47]; // ms
const N = ARRIVALS.length;
const FIXED = 4, PER_ITEM = 1; // illustrative cost of one forward pass: 4 ms + 1 ms per request in the batch
const pass = (b) => FIXED + PER_ITEM * b;

// A batch closes when it is full or when its oldest request has waited `wait` ms,
// and it starts as soon as the GPU is free. Requests that arrive meanwhile join it.
function simulate(maxBatch, wait) {
  const batches = [];
  let free = 0, i = 0;
  while (i < N) {
    let start = Math.max(ARRIVALS[i] + wait, free);
    let j = i;
    while (j < N && j - i < maxBatch && ARRIVALS[j] <= start) j++;
    const full = j - i === maxBatch;
    if (full) start = Math.max(ARRIVALS[j - 1], free);
    const end = start + pass(j - i);
    batches.push({ i, j, size: j - i, start, end, full, queued: start === free && free > ARRIVALS[i] + (full ? 0 : wait) });
    free = end;
    i = j;
  }
  const latency = ARRIVALS.map((a, k) => batches.find((b) => k >= b.i && k < b.j).end - a);
  const sorted = [...latency].sort((x, y) => x - y);
  const pct = (q) => sorted[Math.ceil(q * N) - 1]; // nearest-rank percentile
  const done = batches[batches.length - 1].end;
  const busy = batches.reduce((t, b) => t + (b.end - b.start), 0); // GPU time actually used
  return { batches, latency, p50: pct(0.5), p95: pct(0.95), done, busy, capacity: (N / busy) * 1000 };
}

export default {
  id: 'model-serving-batching',
  title: 'Model serving and batching',
  tagline: 'A model server keeps the model in memory, queues requests and groups them, trading a few milliseconds of waiting for much more throughput.',

  mechanism: [
    {
      h: 'Batch prediction and online prediction',
      p: [
        'There are two ways to turn a trained model into predictions. Batch prediction runs the model over a whole table on a schedule and stores the results, to be looked up later. It suits anything that can be computed ahead of time, such as nightly scores for every customer.',
        'Online prediction answers requests as they arrive. A model server loads the model into memory once, listens on a network port (usually REST or gRPC), and must respond within a latency budget. It is needed whenever the input is not known in advance. Any features the model needs must also be available at request time.',
      ],
    },
    {
      h: 'Why batches are cheap',
      p: [
        'A GPU is a parallel machine. Running one input through the model leaves most of it idle, and a large part of the cost of a forward pass is fixed overhead. Stacking 8 inputs into one tensor and running a single pass takes little longer than running one.',
        'This lesson uses a simple cost model, 4 ms fixed plus 1 ms per request, so a batch of 8 takes 12 ms where eight separate passes would take 40 ms. Real numbers depend on the model and hardware, but the shape is the same until the batch no longer fits in memory.',
      ],
      formula: 'pass time(b) = fixed + per-item × b     →     time per request = fixed ÷ b + per-item',
    },
    {
      h: 'Dynamic batching',
      p: [
        'Clients send single requests at unpredictable times, so the server forms batches itself. It holds incoming requests in a queue and closes a batch when one of two limits is reached: the maximum batch size, or a maximum wait measured from the oldest request in the batch. The batch is stacked, run in one forward pass, and the outputs are split and returned to their callers.',
        'The two limits are a trade-off. A longer wait gives fuller batches and higher throughput, but adds latency to every request when traffic is light. Under heavy traffic batches fill before the timer expires and the wait costs nothing.',
      ],
    },
    {
      h: 'Measuring and scaling',
      p: [
        'Latency is a distribution, so it is reported as percentiles: p50 is the median, p95 and p99 describe the slow tail that users notice. A mean hides the tail. Throughput is completed requests per second.',
        'When one copy of the server cannot keep up, more replicas run behind a load balancer and an autoscaler adds or removes them with demand. The server is shipped as a container image so every replica is identical. Starting a replica means loading the weights, which for large models takes long enough that scaling from zero has a noticeable cold start.',
      ],
    },
  ],

  toolsNote: 'A model server is a web server with a model loaded in memory, a request queue and, in most of these, a batcher in front of the forward pass.',
  tools: [
    { name: 'NVIDIA Triton Inference Server', kind: 'model server', note: 'Its dynamic batcher is configured per model with a maximum batch size and a maximum queue delay, and it runs models from several frameworks side by side.' },
    { name: 'Ray Serve', kind: 'framework', note: 'A Python decorator turns a function that takes a list into a batched endpoint, with a maximum batch size and a wait timeout. Replicas scale across a cluster.' },
    { name: 'BentoML', kind: 'framework', note: 'Packages model and serving code into one deployable unit and offers adaptive batching, which keeps adjusting batch size and wait window to the traffic within a maximum batch size and latency you set.' },
    { name: 'KServe', kind: 'Kubernetes platform', note: 'Describes a served model as a Kubernetes resource and handles replicas, autoscaling (including to zero) and traffic splitting between versions.' },
    { name: 'TorchServe · TensorFlow Serving', kind: 'model server', note: 'Framework-specific servers that load saved models, expose REST and gRPC endpoints, and batch requests using a batch size and a maximum delay. TorchServe was archived in 2025 and is no longer maintained.' },
    { name: 'FastAPI', kind: 'web framework', note: 'A general Python web framework. You load the model at start-up and write the endpoint yourself; simple and common, with no batching unless you build it.' },
    { name: 'Docker + Kubernetes', kind: 'infrastructure', note: 'The container image fixes the server, model and dependencies; Kubernetes runs the replicas and restarts or scales them.' },
  ],

  pipeline: {
    stages: ['Model registry', 'Container image', 'Model server', 'Request queue', 'Dynamic batcher', 'Forward pass', 'Split outputs', 'Autoscale replicas'],
    active: 4,
    note: 'Serving starts where the registry ends: a named model version is loaded into a server. The batcher sits between the queue and the GPU and decides how many requests share each pass.',
  },

  pitfalls: [
    'Reporting mean latency. A service with a fine average can still be slow for one user in twenty; look at p95 and p99.',
    'Setting a long batching wait on a low-traffic service. Batches never fill, and every request pays the full wait for nothing.',
    'Serving online what could be precomputed. If inputs are known ahead of time, batch prediction is cheaper and has no latency problem.',
    'Forgetting cold starts. A new replica is useless until its weights are loaded, so scaling from zero cannot absorb a sudden spike.',
  ],

  takeaways: [
    'Batch prediction precomputes on a schedule; online prediction answers within a latency budget.',
    'One forward pass over a stacked batch costs little more than a pass over one input.',
    'Dynamic batching closes a batch at a maximum size or a maximum wait, whichever comes first.',
    'Judge serving by latency percentiles and throughput together; batch size moves both.',
  ],

  sources: [
    { title: 'NVIDIA Triton Inference Server docs: Batchers (dynamic batcher)', url: 'https://docs.nvidia.com/deeplearning/triton-inference-server/user-guide/docs/user_guide/batcher.html' },
    { title: 'Ray Serve docs: Dynamic request batching', url: 'https://docs.ray.io/en/latest/serve/advanced-guides/dyn-req-batch.html' },
    { title: 'Chip Huyen, "Designing Machine Learning Systems" (2022), ch. 7: model deployment and prediction service', url: 'https://github.com/chiphuyen/dmls-book' },
    { title: 'roadmap.sh: MLOps roadmap (model serving, containerisation)', url: 'https://roadmap.sh/mlops' },
  ],

  build(s) {
    const { u } = s;
    const maxBatch = s.slider('batch', { label: 'Maximum batch size', min: 1, max: 8, step: 1, value: 4 });
    const wait = s.slider('wait', { label: 'Maximum wait (ms)', min: 0, max: 10, step: 1, value: 4 });

    // ---- run both policies
    const solo = simulate(1, 0);
    const dyn = simulate(maxBatch, wait);
    const b0 = dyn.batches[0];
    const sizes = [1, 2, 4, 8];
    const moved = (a, b) => (a === b ? `stays at ${a} ms` : `went from ${a} to ${b} ms`);

    // ---- step 1: the two kinds of prediction
    const kinds = [
      s.box({ x: 260, y: 230, w: 440, h: 110, label: 'Batch prediction', sub: 'score a whole table on a schedule, store the results', size: 22, tone: 'teal' }),
      s.box({ x: 740, y: 230, w: 440, h: 110, label: 'Online prediction', sub: 'answer each request as it arrives, within a latency budget', size: 22, tone: 'blue' }),
      s.text({ x: 260, y: 330, text: 'nightly scores for every customer,\nrecommendations computed ahead of time', size: 16, tone: 'muted' }),
      s.text({ x: 740, y: 330, text: 'fraud checks, search ranking,\nanything whose input is not known in advance', size: 16, tone: 'muted' }),
    ];

    // ---- the timeline: one row per request
    const view = (sim, { run = true, mark = -1 } = {}) => ({
      points: ARRIVALS.map((a, k) => ({ x: a, y: k + 0.5, tone: 'blue', r: 3.5 })),
      lines: ARRIVALS.flatMap((a, k) => {
        const b = sim.batches.find((q) => k >= q.i && k < q.j);
        const hot = sim.batches.indexOf(b) === mark;
        return [
          { x1: a, y1: k + 0.5, x2: run ? b.start : a, y2: k + 0.5, tone: 'amber', width: 2, opacity: run ? 1 : 0 },
          { x1: run ? b.start : a, y1: k + 0.5, x2: run ? b.end : a, y2: k + 0.5, tone: hot ? 'rose' : 'violet', width: 5, opacity: run ? 1 : 0 },
        ];
      }),
      regions: u.range(N, (n) => {
        const b = sim.batches[n];
        return b && run ? { x0: b.start, x1: b.end, y0: b.i, y1: b.j, tone: n === mark ? 'rose' : 'violet', opacity: 1 } : { x0: 0, x1: 0, y0: 0, y1: 0, tone: 'violet', opacity: 0 };
      }),
    });
    const tl = s.plot({
      x: 330, y: 292, w: 620, h: 436, xRange: [0, 120], yRange: [0, N], xLabel: 'time (ms)', yLabel: 'request number',
      title: 'one row per request · thin line = waiting · thick = in the forward pass', ...view(solo, { run: false }), opacity: 0,
    });

    // ---- right column
    const hint = s.text({ x: 820, y: 280, text: `${N} requests in ${ARRIVALS[N - 1]} ms.\nOne model on one GPU.`, size: 20, tone: 'muted', opacity: 0 });
    const perReq = s.bars({ x: 820, y: 168, w: 310, h: 188, labels: sizes.map((b) => `batch ${b}`), values: sizes.map((b) => pass(b) / b), max: 6, digits: 1, tone: 'violet', hl: 3, hlTone: 'green', title: 'GPU ms per request', opacity: 0 });
    const lat = s.bars({
      x: 820, y: 384, w: 310, h: 200, horizontal: true, labelW: 138, digits: 0, max: Math.max(solo.p95, dyn.p95) * 1.05, tone: 'muted', hl: [2, 3], hlTone: 'green',
      labels: ['p50 · one by one', 'p95 · one by one', 'p50 · batched', 'p95 · batched'], values: [solo.p50, solo.p95, dyn.p50, dyn.p95], title: 'latency (ms)', opacity: 0,
    });
    const thr = s.text({ x: 820, y: 512, text: `GPU time for ${N} requests:\n${solo.busy} ms one by one → ${dyn.busy} ms batched`, size: 15, mono: true, tone: 'ink', opacity: 0 });
    const foot = s.text({ x: 330, y: 537, text: 'queue → batch → one forward pass → split outputs · more load: add replicas', size: 16, weight: 600, tone: 'ink', opacity: 0 });

    s.step('Two ways to predict', 'Batch prediction scores everything ahead of time and stores the answers. Online prediction answers each request as it arrives, so a model server must keep the model loaded and respond in milliseconds. This lesson follows the online path.', () => {
      kinds[1].glow();
    });

    s.step('Requests arrive when they like', `${N} requests reach the server within ${ARRIVALS[N - 1]} ms, some in bursts, some alone. Each dot is one arrival. The server has one GPU and cannot choose when clients call.`, () => {
      s.hide(kinds);
      kinds[1].glow(false);
      s.show(tl, hint);
    });

    s.step('One at a time', `Served one by one, every request gets its own ${pass(1)} ms forward pass. They arrive faster than that, so a queue builds and the wait grows. The last request finishes at ${solo.done} ms; the median latency is ${solo.p50} ms.`, () => {
      tl.set(view(solo));
    });

    s.step('A batch costs little more', `A GPU works on a stacked batch in parallel. In this model a pass costs ${FIXED} ms plus ${PER_ITEM} ms per request: ${pass(1)} ms for one, ${pass(8)} ms for eight. Per request that is ${pass(1)} ms against ${(pass(8) / 8).toFixed(1)} ms.`, () => {
      hint.hide();
      perReq.show();
    });

    s.step('Hold, stack, run once', maxBatch === 1
      ? 'With a maximum batch size of 1 nothing can be stacked, so the picture barely changes from serving one by one. Raise the batch size to let requests share a forward pass.'
      : `Dynamic batching holds requests briefly, stacks them into one tensor and runs a single pass. With batches of up to ${maxBatch} and a wait of up to ${wait} ms, the ${N} requests need ${dyn.batches.length} passes instead of ${N}.`, () => {
      tl.set(view(dyn));
    });

    s.step('When a batch closes', `A batch closes when it is full or when its oldest request has waited ${wait} ms, whichever comes first. The first batch ${b0.full ? `filled up with ${b0.size} request${b0.size > 1 ? 's' : ''}` : `hit the ${wait} ms limit with ${b0.size} request${b0.size > 1 ? 's' : ''}`} and started at ${b0.start} ms.`, () => {
      tl.set(view(dyn, { mark: 0 }));
    });

    s.step('Percentiles, not the mean', `Latency is reported as percentiles. The median (p50) ${moved(solo.p50, dyn.p50)} and p95, which only one request in twenty exceeds, ${moved(solo.p95, dyn.p95)}. A mean would hide the tail that users notice.`, () => {
      tl.set(view(dyn));
      lat.show();
    });

    s.step('Throughput and the trade-off', `${dyn.busy === solo.busy ? `The GPU was busy for ${solo.busy} ms either way, so capacity stays at about ${Math.round(solo.capacity)} requests per second.` : `The GPU was busy for ${dyn.busy} ms instead of ${solo.busy}, so it could sustain about ${Math.round(dyn.capacity)} requests per second against ${Math.round(solo.capacity)}.`} A longer wait fills batches further, but adds latency, and in light traffic buys nothing.`, () => {
      thr.show();
    });

    s.step('The serving picture', 'A model server loads the model once, queues requests, batches them and splits the outputs. When one copy cannot keep up, replicas are added behind a load balancer; each new one must load the weights before it can help.', () => {
      foot.show();
      perReq.set({ hl: -1 });
    });
  },
};
