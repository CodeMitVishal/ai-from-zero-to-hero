// LLM inference serving: prefill and decode, time to first token, and a step-by-step
// schedule of six requests under static batching and under continuous batching.
const NAMES = ['A', 'B', 'C', 'D', 'E', 'F'];
const TONES = ['blue', 'teal', 'green', 'amber', 'rose', 'violet'];
const WORKLOADS = {
  mixed: { label: 'Mixed: 2 to 8 tokens', lens: [8, 3, 5, 2, 6, 4] },
  equal: { label: 'All equal: 5 tokens', lens: [5, 5, 5, 5, 5, 5] },
};
const MAX_SLOTS = 4;
const STREAM = ['Ref', 'unds', ' take', ' 5', ' to', ' 7', ' days', '.'];
const EX = { ttft: 0.5, tokens: 300, tps: 50 }; // illustrative numbers for the latency formula

// A request occupies a slot for as many steps as it has output tokens:
// the first step is prefill (which yields token 1), the rest are decode steps.
function staticSchedule(lens, slots) {
  const jobs = [];
  let t = 0;
  for (let i = 0; i < lens.length; i += slots) {
    const group = lens.slice(i, i + slots);
    const dur = Math.max(...group); // the batch runs until its longest member ends
    group.forEach((len, k) => jobs.push({ slot: k, start: t, len, idle: dur - len, batchEnd: t + dur }));
    t += dur;
  }
  return { jobs, done: t };
}
function continuousSchedule(lens, slots) {
  const free = Array(slots).fill(0); // the step at which each slot next becomes free
  const jobs = lens.map((len) => {
    const slot = free.indexOf(Math.min(...free)); // the next waiting request takes the first slot to free up
    const job = { slot, start: free[slot], len, idle: 0 };
    free[slot] += len;
    return job;
  });
  return { jobs, done: Math.max(...free) };
}

export default {
  id: 'llm-inference-serving',
  title: 'LLM inference serving',
  tagline: 'Prefill the prompt, decode one token per step, and refill batch slots the moment a sequence ends.',

  mechanism: [
    {
      h: 'Two phases, two latency numbers',
      p: [
        'Generating an answer has two phases. Prefill runs the whole prompt through the model in one parallel pass and produces the first output token. Decode then produces one token per forward pass, each pass attending to everything before it through the KV cache.',
        'This gives two metrics. Time to first token (TTFT) is queueing plus prefill, and grows with prompt length. Output speed, in tokens per second, is set by how fast decode steps run. Total latency is roughly TTFT plus output tokens divided by tokens per second, so for long answers the output length matters most.',
      ],
      formula: 'latency ≈ TTFT + output tokens ÷ tokens per second',
    },
    {
      h: 'Why ordinary batching fits badly',
      p: [
        'A GPU can decode many sequences in one pass, so batching is essential for throughput. But classic batching assumes every item in a batch takes the same time. LLM requests do not: one stops after 20 tokens, another runs for 2,000, and nobody knows which in advance.',
        'With static batching the batch runs until its longest sequence ends. Slots whose sequences ended early sit idle, and requests in the queue cannot start until the whole batch is finished.',
      ],
    },
    {
      h: 'Continuous batching',
      p: [
        'Continuous batching makes the scheduling decision at every decode step instead of once per batch. Each step advances all active sequences by one token. When a sequence emits its end token it leaves the batch, and a waiting request joins in its place straight away, prefills, and continues decoding alongside the others.',
        'The GPU stays full and waiting requests start sooner, so throughput rises and time to first token falls together. NVIDIA calls the same technique in-flight batching.',
      ],
    },
    {
      h: 'Memory, streaming and other levers',
      p: [
        'Every active sequence holds a KV cache that grows by one entry per layer for each token. GPU memory must hold the weights plus the caches of all concurrent sequences, so context length times concurrency is the real capacity limit. vLLM\'s PagedAttention allocates the cache in fixed-size blocks, like pages of virtual memory, so sequences of different lengths share memory without large reserved gaps.',
        'Tokens are sent to the client as they are decoded, usually as server-sent events. Streaming does not shorten the total time; it shortens the time until the user can start reading.',
        'Further levers: quantisation shrinks the weights, prefix caching skips prefill for a prompt prefix seen before, and speculative decoding lets a small draft model propose several tokens that the large model verifies in one pass.',
      ],
    },
  ],

  toolsNote: 'An LLM inference server is a scheduler around the decode loop: it decides which sequences share each forward pass and manages their KV-cache memory.',
  tools: [
    { name: 'vLLM', kind: 'inference server', note: 'Continuous batching with PagedAttention: KV-cache memory is handed out in fixed-size blocks so many sequences of different lengths fit on one GPU. Serves an OpenAI-compatible API.' },
    { name: 'Hugging Face Text Generation Inference', kind: 'inference server', note: 'A server that queues requests, batches them continuously and streams tokens to clients over server-sent events. Put into maintenance mode in late 2025 and archived in March 2026: Hugging Face recommends vLLM or SGLang instead.' },
    { name: 'llama.cpp · Ollama', kind: 'local runtime', note: 'Run quantised models on CPUs and consumer GPUs. The llama.cpp server decodes several request slots in one batch; Ollama wraps inference engines, llama.cpp among them, and adds model management.' },
    { name: 'NVIDIA TensorRT-LLM + Triton', kind: 'optimised runtime', note: 'Compiles a model into an engine tuned for a specific GPU and serves it through Triton with in-flight batching, NVIDIA\'s name for continuous batching.' },
    { name: 'SGLang', kind: 'inference server', note: 'A serving framework that also reuses the KV cache of shared prompt prefixes across requests.' },
    { name: 'LiteLLM', kind: 'gateway', note: 'Runs no model. It exposes one OpenAI-format API in front of many providers and self-hosted servers, with routing and fallbacks. Compatible means the HTTP schema, not identical model behaviour.' },
  ],

  pipeline: {
    stages: ['Request queue', 'Tokenise', 'Prefill prompt', 'Decode step (all active sequences)', 'Stream token', 'Sequence ends, slot refilled', 'Detokenise'],
    active: 3,
    note: 'The decode step is the loop the server spends its life in. Continuous batching is the rule for what happens at the end of each iteration: who leaves, who joins.',
  },

  pitfalls: [
    'Quoting one latency number. Time to first token and tokens per second are different things with different causes; measure both.',
    'Believing streaming makes generation faster. It improves perceived latency only; the last token arrives at the same time.',
    'Sizing a GPU by the weights alone. The KV caches of all concurrent sequences need memory too, and they grow with context length.',
    'Ignoring output length. Asking for a shorter answer is often the cheapest latency optimisation available.',
    'Assuming an OpenAI-compatible endpoint behaves like OpenAI\'s models. Only the request and response format is shared.',
  ],

  takeaways: [
    'Latency ≈ time to first token + output tokens ÷ tokens per second.',
    'Static batching wastes slots because answers have different lengths; continuous batching refills a slot the moment its sequence ends.',
    'GPU memory = weights + KV cache for every active sequence, so context length × concurrency sets capacity.',
    'Streaming changes when the user starts reading, not when generation finishes.',
  ],

  sources: [
    { title: 'Kwon et al., "Efficient Memory Management for Large Language Model Serving with PagedAttention" (2023), the vLLM paper', url: 'https://arxiv.org/abs/2309.06180' },
    { title: 'Stanford CS336: Language Modeling from Scratch (Spring 2025), inference lecture', url: 'https://cs336.stanford.edu/spring2025/' },
    { title: 'vLLM documentation', url: 'https://docs.vllm.ai/en/latest/' },
    { title: 'Chip Huyen, "AI Engineering" (2025), ch. 9: inference optimisation', url: 'https://github.com/chiphuyen/aie-book' },
  ],

  build(s) {
    const { u } = s;
    const slots = s.slider('slots', { label: 'Sequences the GPU can hold (slots)', min: 2, max: MAX_SLOTS, step: 1, value: 3 });
    const kind = s.select('lengths', { label: 'Answer lengths', options: Object.entries(WORKLOADS).map(([value, w]) => ({ value, label: w.label })), value: 'mixed' });

    // ---- both schedules and their metrics
    const lens = WORKLOADS[kind].lens;
    const total = u.sum(lens);
    const st = staticSchedule(lens, slots);
    const ct = continuousSchedule(lens, slots);
    const metrics = (sch) => ({ done: sch.done, ttft: u.mean(sch.jobs.map((j) => j.start + 1)), idle: slots * sch.done - total });
    const mS = metrics(st), mC = metrics(ct);
    const same = mS.done === mC.done && mS.ttft === mC.ttft;
    const f1 = (v) => (Number.isInteger(v) ? String(v) : v.toFixed(1));
    const early = st.jobs.findIndex((j) => j.idle > 0); // a request that finishes before its batch does
    const longest = st.jobs.findIndex((j, i) => i < slots && j.idle === 0);
    const latency = EX.ttft + EX.tokens / EX.tps;

    // ---- the grid: a row per slot, a column per decode step
    const X0 = 110, CW = 28, Y0 = 150, RH = 62, STEPS = 20;
    const gx = (t) => X0 + CW * t;
    const gy = (slot) => Y0 + RH * (slot + 0.5);
    s.text({ x: 362, y: 26, text: 'six waiting requests · answer length in tokens', size: 14, tone: 'muted' });
    const queue = NAMES.map((n, i) => s.box({ x: 122 + 96 * i, y: 64, w: 88, h: 44, label: `${n} · ${lens[i]} tok`, size: 15, tone: TONES[i] }));
    s.frame({ x: 362, y: 263, w: 636, h: 290, label: 'GPU batch · one row per slot · one column per decode step', tone: 'muted' });
    u.range(STEPS / 4 + 1, (i) => {
      s.arrow({ from: { x: gx(4 * i), y: Y0 - 4 }, to: { x: gx(4 * i), y: Y0 + RH * MAX_SLOTS + 4 }, head: false, width: 1, gap: 0, opacity: 0.35 });
      s.text({ x: gx(4 * i), y: 424, text: String(4 * i), size: 13, mono: true, tone: 'muted' });
    });
    s.text({ x: 390, y: 446, text: 'decode step', size: 13.5, tone: 'muted' });
    u.range(MAX_SLOTS, (k) => s.text({ x: 98, y: gy(k), text: `slot ${k + 1}`, size: 13.5, anchor: 'end', tone: 'muted', opacity: k < slots ? 1 : 0.35 }));
    u.range(MAX_SLOTS - 2, (i) => s.box({ x: gx(STEPS / 2), y: gy(i + 2), w: CW * STEPS - 4, h: RH - 12, variant: 'ghost', tone: 'muted', size: 14, label: 'no GPU memory left for another sequence', opacity: i + 2 >= slots ? 0.75 : 0 }));

    const place = (el, t0, t1, slot) => el.set({ x: gx((t0 + t1) / 2), y: gy(slot), w: CW * (t1 - t0) - 4 });
    const idle = st.jobs.map(() => s.box({ x: gx(1), y: gy(0), w: 10, h: RH - 12, radius: 8, variant: 'ghost', tone: 'muted', size: 13, opacity: 0 }));
    const body = st.jobs.map((j, i) => s.box({ x: 0, y: 0, w: 10, h: RH - 12, radius: 8, label: NAMES[i], size: 16, tone: TONES[i], opacity: 0 }));
    const pre = st.jobs.map((j, i) => s.box({ x: 0, y: 0, w: 10, h: RH - 12, radius: 8, variant: 'solid', label: 'P', size: 13, tone: TONES[i], opacity: 0 }));
    const lay = (sch, shown = NAMES.length, withIdle = false) => sch.jobs.forEach((j, i) => {
      place(pre[i], j.start, j.start + 1, j.slot).set({ opacity: i < shown ? 1 : 0 });
      place(body[i], j.start + 1, j.start + j.len, j.slot).set({ opacity: i < shown && j.len > 1 ? 1 : 0 });
      if (j.idle > 0) place(idle[i], j.start + j.len, j.start + j.len + j.idle, j.slot).set({ label: j.idle >= 2 ? 'idle' : '' });
      idle[i].set({ opacity: withIdle && j.idle > 0 ? 1 : 0 });
    });
    lay(st, 0);

    // ---- right: the same three measurements for each policy
    const top = Math.max(mS.done, mS.idle, mC.done, 1) * 1.05;
    const labels = ['done at step', 'mean TTFT', 'idle slots'];
    const bS = s.bars({ x: 838, y: 186, w: 284, h: 150, horizontal: true, labelW: 104, digits: 1, max: top, tone: 'rose', labels, values: [mS.done, mS.ttft, mS.idle], title: 'static batching · in steps', opacity: 0 });
    const bC = s.bars({ x: 838, y: 350, w: 284, h: 150, horizontal: true, labelW: 104, digits: 1, max: top, tone: 'green', labels, values: [mC.done, mC.ttft, mC.idle], title: 'continuous batching · in steps', opacity: 0 });
    const hint = s.text({ x: 838, y: 280, text: 'How should one GPU\nshare itself between\nanswers of unknown length?', size: 19, tone: 'muted' });

    // ---- bottom band: the latency formula, then streaming, then memory
    const formula = s.text({ x: 362, y: 500, text: `latency ≈ TTFT + output tokens ÷ tokens per second\nfor example ${EX.ttft} s + ${EX.tokens} ÷ ${EX.tps} per s = ${latency} s`, size: 16, mono: true, tone: 'ink', opacity: 0 });
    const streamLabel = s.text({ x: 362, y: 476, text: 'request A, streamed to the client token by token', size: 13.5, tone: 'blue', opacity: 0 });
    const stream = s.tokens(STREAM.slice(0, lens[0]), { x: 362, y: 512, gap: 6, size: 14, tone: 'blue', opacity: 0 });
    const memory = s.text({ x: 362, y: 500, text: 'GPU memory = model weights + KV cache of every active sequence\ncontext length × concurrency is the limit', size: 15.5, mono: true, tone: 'ink', opacity: 0 });

    s.step('Six requests, unknown lengths', `Six requests are waiting. ${kind === 'equal' ? 'Here every answer happens to be 5 tokens long, but the server cannot know that' : 'Each answer will be a different number of tokens, and the server cannot know how many'} until the model stops. This GPU has memory for ${slots} sequences at a time.`, () => {});

    s.step('Prefill, then decode', `Request A takes a slot. Prefill (P) processes its whole prompt in one pass and yields the first token. Each decode step after that adds one token: ${lens[0] - 1} more steps for its ${lens[0]}-token answer.`, () => {
      lay(ct, 1);
      queue[0].glow();
    });

    s.step('Two latency numbers', 'Time to first token (TTFT) is the queue wait plus prefill. After it, speed is measured in output tokens per second. Add them up and the length of the answer usually dominates the total.', () => {
      formula.show();
      pre[0].glow();
    });

    s.step('Static batching', early >= 0
      ? `Static batching fills the ${slots} slots and runs until the longest answer in the batch ends. ${NAMES[early]} finishes after ${lens[early]} steps, but its slot sits idle until ${NAMES[longest]} ends at step ${st.jobs[early].batchEnd}. Only then can the next batch start.`
      : `Static batching fills the ${slots} slots and runs until every answer in the batch has ended. With equal lengths they all end together, so no slot is left waiting for a longer neighbour.`, () => {
      pre[0].glow(false);
      queue[0].glow(false);
      lay(st, NAMES.length, true);
    });

    s.step('Count the waste', `All six are done at step ${mS.done}. ${mS.idle} slot-step${mS.idle === 1 ? '' : 's'} did no work, and the mean wait for a first token was ${f1(mS.ttft)} steps, because later requests could not start until a whole batch had finished.`, () => {
      hint.hide();
      bS.show();
    });

    s.step('Continuous batching', 'Continuous batching decides at every decode step. The moment a sequence ends, the next waiting request takes its slot and prefills, while the other sequences carry on decoding in the same pass.', () => {
      lay(ct);
      ct.jobs.forEach((j, i) => { if (j.start > 0) pre[i].glow(); }); // the requests that joined a running batch
    });

    s.step(same ? 'No gain without variety' : 'Same GPU, more done', same
      ? 'With these lengths nothing finishes early, so the two schedules come out identical. The gain from continuous batching comes from variation in answer length, which real traffic always has.'
      : `Everything now finishes at step ${mC.done} instead of ${mS.done}, and the mean wait for a first token falls from ${f1(mS.ttft)} to ${f1(mC.ttft)} steps. The model and the GPU are unchanged; only the scheduling differs.`, () => {
      bC.show();
      pre.forEach((b) => b.glow(false));
    });

    s.step('Stream the tokens', 'Each token is sent to the client as soon as it is decoded, usually as a server-sent event. Generation takes just as long, but the user starts reading after the first token instead of after the last.', () => {
      formula.hide();
      s.show(streamLabel, stream);
      queue[0].glow();
      body[0].glow();
    });

    s.step('Memory sets the slots', `Each active sequence keeps a KV cache: keys and values for every token so far. The GPU must hold the weights plus all ${slots} caches at once, which is why the number of slots, and so the throughput, is limited by memory.`, () => {
      s.hide(streamLabel, stream);
      queue[0].glow(false);
      body[0].glow(false);
      memory.show();
      body.forEach((b) => b.glow());
    });

    s.step('The serving loop', 'An LLM server prefills, then decodes one token per step for every active sequence, streams as it goes and refills each slot the moment it frees up. Latency is TTFT plus output tokens over tokens per second.', () => {
      body.forEach((b) => b.glow(false));
      memory.hide();
      formula.show();
      queue.forEach((q) => q.glow());
    });
  },
};
