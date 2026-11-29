// Async, threads and the GIL on one timeline. Slow network calls done one after another,
// then concurrently with asyncio; then CPU-bound work with threads versus processes.
const DUR = [2.0, 1.5, 2.5, 1.0, 3.0];   // seconds each call spends waiting for its reply (example values)
const MAXN = DUR.length;
const JOB = 2.0;                         // seconds of pure computing in each CPU-bound job
const SLICES = 4;                        // how many turns each job is drawn in (real turns last about 5 ms)

const SYNC = ['def ask(q):', '    return client.chat(q)   # waits', '', 'answers = [ask(q) for q in qs]', '', '', ''];
const ASYNC = ['async def ask(q):', '    return await client.chat(q)', '', 'async def main():', '    return await asyncio.gather(', '        *(ask(q) for q in qs))', 'answers = asyncio.run(main())'];
const THREADS = ['def ask(q):', '    return client.chat(q)   # waits', '', 'with ThreadPoolExecutor() as pool:', '    answers = list(pool.map(ask, qs))', '', ''];
const cpu = (pool) => ['def crunch(n):          # pure maths', '    return sum(i * i for i in range(n))', '', `with ${pool}() as pool:`, '    out = list(pool.map(crunch, jobs))', '', ''];

export default {
  id: 'python-async-concurrency',
  title: 'Async, threads & the GIL',
  tagline: 'Waiting on many model calls at once instead of one after another, and why that trick does not speed up computing.',

  mechanism: [
    {
      h: 'Waiting is not working',
      p: [
        'A program spends its time in two very different ways. Some work is computing: the processor is busy the whole time. This is called CPU-bound. Other work is waiting: a request has gone to a server, a file is being read, and the processor has nothing to do until the answer arrives. This is called I/O-bound, for input and output.',
        'Calling a language model over the network is almost pure waiting. If you make the calls one after another, the waits add up. If you start them all and wait for them together, the total is roughly the longest single wait. Doing several things in overlapping periods like this is called concurrency.',
      ],
      formula: 'one after another:  d₁ + d₂ + … + dₙ          together:  about max(d₁, …, dₙ)',
    },
    {
      h: 'asyncio: one thread, an event loop, tasks that pause',
      p: [
        'async def defines a coroutine: a function that can stop part-way and carry on later. The word await marks the stopping places. It means "this will take a while; let something else run until it is ready".',
        'The event loop is a scheduler that lives inside one ordinary thread. It keeps a list of tasks, runs one until it reaches an await, then picks another that is ready. When every task is waiting, the loop asks the operating system to wake it as soon as any network reply arrives. asyncio.gather starts several coroutines as tasks and collects their results in the order you listed them. A TaskGroup, in newer code, also starts a group of tasks and waits until all of them have finished.',
        'Only one piece of your code runs at any instant, so there is no true parallelism here, and none is needed: the time being saved is waiting time.',
      ],
    },
    {
      h: 'Threads and the GIL',
      p: [
        'A thread is a separate line of execution inside one program, scheduled by the operating system. Threads can also overlap waits, and they work with libraries that have no async version.',
        'In the standard build of CPython there is one lock for the whole interpreter, the global interpreter lock or GIL. Only the thread holding it may run Python bytecode (the simple instructions Python turns your code into), and threads hand it over every few milliseconds. The GIL is released while a thread waits on I/O, which is why threads help with network calls. It is not released while a thread computes in pure Python, so two threads doing arithmetic take turns on one core and finish no sooner than a simple loop.',
      ],
    },
    {
      h: 'Processes, and the free-threaded build',
      p: [
        'For CPU-bound work the standard answer is several processes. Each process is a separate running copy of Python with its own memory and its own GIL, so the operating system can run them on different cores at the same time. The price is start-up time and the cost of copying data between them.',
        'Since Python 3.13 there is also a separate free-threaded build of CPython with the GIL removed (PEP 703). It was experimental in 3.13 and has been officially supported since 3.14 (PEP 779), but it remains optional: the standard build still has the GIL, and whether the free-threaded build will ever become the default has not been decided.',
        'Much numerical code already escapes the limit, because compiled libraries can release the GIL while they work, as NumPy does for many operations.',
      ],
    },
  ],

  toolsNote: 'Pick by what the program is waiting for. These are the standard pieces and what each one does underneath.',
  tools: [
    { name: 'asyncio', kind: 'standard library', note: 'Provides the event loop, tasks, gather and TaskGroup. Underneath, the loop asks the operating system which network connections have data ready and resumes the tasks waiting on them.' },
    { name: 'httpx / aiohttp', kind: 'HTTP clients', note: 'Send web requests without blocking: the request goes out, the coroutine pauses at await, and the event loop resumes it when the response arrives. A blocking client such as requests would freeze the whole loop.' },
    { name: 'Async SDK clients', kind: 'model APIs', note: 'Most model-provider libraries ship an async client alongside the ordinary one. Its methods are coroutines built on an async HTTP client, so many requests can be awaited together.' },
    { name: 'concurrent.futures', kind: 'standard library', note: 'ThreadPoolExecutor runs a function on a pool of threads, ProcessPoolExecutor on a pool of processes, behind the same interface. Arguments and results for processes are copied between them by pickling.' },
    { name: 'asyncio.to_thread', kind: 'standard library', note: 'Runs one blocking function in a worker thread and lets you await the result, so a library with no async version does not stall the event loop.' },
    { name: 'asyncio.Semaphore', kind: 'standard library', note: 'A counter that lets only a fixed number of tasks through at once. It is the usual way to stay under an API\'s rate limit while still overlapping calls.' },
    { name: 'FastAPI + Uvicorn', kind: 'web server', note: 'Uvicorn runs an event loop and FastAPI turns each incoming request into a coroutine on it, so one process can hold many requests that are each waiting on a model.' },
  ],

  pipeline: {
    stages: ['Batch of prompts', 'Start requests together', 'Wait on the network', 'Collect replies in order', 'Validate each reply', 'Store results'],
    active: 1,
    note: 'Evaluating a model on a few hundred prompts, embedding a pile of documents through an API, or an agent calling several tools at once are all dominated by waiting. Overlapping those waits is usually the cheapest speed-up in an AI application.',
  },

  pitfalls: [
    'Calling a blocking function inside async def, such as time.sleep or requests.get. It never reaches an await, so the event loop and every other task freeze until it returns.',
    'Forgetting await. Calling a coroutine function only creates a coroutine object; nothing runs until it is awaited or wrapped in a task.',
    'Starting a thousand requests at once. The server will answer with rate-limit errors. Limit how many are in flight with a semaphore.',
    'Using threads to speed up pure-Python number crunching on the standard build. The GIL makes them take turns. Use processes, or move the work into a compiled library.',
    'Expecting processes to be free. Each one must start an interpreter and receive a copy of its data, so for small jobs they can be slower than a plain loop.',
  ],

  takeaways: [
    'Slow network calls are mostly waiting. Made in sequence the waits add up; made concurrently the total is about the slowest one.',
    'asyncio overlaps waits in a single thread: tasks pause at await and an event loop runs whichever is ready.',
    'In the standard build the GIL lets one thread run Python code at a time, so threads help with waiting but not with computing.',
    'For CPU-bound work use processes or compiled libraries. A free-threaded build without the GIL exists and is supported, but it is optional, not the default.',
  ],

  sources: [
    { title: 'Python Standard Library: Coroutines and Tasks (asyncio)', url: 'https://docs.python.org/3/library/asyncio-task.html' },
    { title: 'Python Glossary: global interpreter lock', url: 'https://docs.python.org/3/glossary.html#term-global-interpreter-lock' },
    { title: 'Python HOWTO: Python support for free threading', url: 'https://docs.python.org/3/howto/free-threading-python.html' },
    { title: 'What\'s New in Python 3.14: Free-threaded Python is officially supported', url: 'https://docs.python.org/3/whatsnew/3.14.html#whatsnew314-free-threaded-now-supported' },
    { title: 'PEP 779: Criteria for supported status for free-threaded Python', url: 'https://peps.python.org/pep-0779/' },
  ],

  build(s) {
    const { u } = s;
    const N = s.slider('n', { label: 'Number of calls', min: 2, max: MAXN, step: 1, value: 3 });
    const durs = DUR.slice(0, N);
    const seq = u.sum(durs);                       // one after another
    const conc = Math.max(...durs);                // all together
    const first = durs.indexOf(Math.min(...durs)); // the call whose reply arrives first
    const f1 = (v) => v.toFixed(1);
    const starts = durs.map((_, i) => u.sum(durs.slice(0, i)));
    const cpuTurns = 2 * JOB, cpuPar = JOB;

    // ---- geometry: a timeline on the right
    const X0 = 450, TW = 510;
    const k1 = TW / seq;                           // pixels per second, network part
    const k2 = TW / cpuTurns;                      // pixels per second, computing part
    const laneY = (i) => 84 + 56 * i;
    const axisY = laneY(N - 1) + 44;
    const BH = 38;

    // ---- left: code, who is running it, legend, totals
    const code = s.code({ x: 185, y: 128, w: 340, size: 13, title: 'ask.py', lines: SYNC, hl: [0, 1] });
    const worker = s.box({ x: 185, y: 290, w: 340, h: 70, label: 'one thread', sub: 'runs your code, one line at a time', tone: 'ink' });
    s.box({ x: 38, y: 356, w: 22, h: 22, radius: 5, tone: 'amber', variant: 'solid' });
    s.text({ x: 58, y: 356, text: 'Python code running', size: 14, anchor: 'start', tone: 'muted' });
    s.box({ x: 38, y: 388, w: 22, h: 22, radius: 5, tone: 'blue' });
    s.text({ x: 58, y: 388, text: 'waiting for a reply (nothing to compute)', size: 14, anchor: 'start', tone: 'muted' });
    const totA = s.text({ x: 24, y: 448, text: `one after another  ${f1(seq)} s`, size: 18, mono: true, anchor: 'start', tone: 'ink', opacity: 0 });
    const totB = s.text({ x: 24, y: 486, text: `all together       ${f1(conc)} s`, size: 18, mono: true, anchor: 'start', tone: 'green', opacity: 0 });

    // ---- right: lanes, bars, axis
    const lanes = u.range(MAXN, (i) => s.text({ x: X0 - 20, y: laneY(Math.min(i, N - 1)), text: `call ${i + 1}`, size: 14, anchor: 'end', tone: 'ink', opacity: i === 0 ? 1 : 0 }));
    const bars = u.range(MAXN, (i) => {
      const d = DUR[i], st = i < N ? starts[i] : 0;
      return s.box({ x: X0 + (st + d / 2) * k1, y: laneY(Math.min(i, N - 1)), w: d * k1, h: BH, radius: 8, label: `${f1(d)} s`, size: 14, tone: 'blue', opacity: i === 0 ? 1 : 0 });
    });
    const runs = u.range(MAXN, (i) => s.box({ x: X0 + (i < N ? starts[i] : 0) * k1 - 7, y: laneY(Math.min(i, N - 1)), w: 12, h: BH, radius: 3, tone: 'amber', variant: 'solid', opacity: i === 0 ? 1 : 0 }));
    const chunks = [0, 1].map((lane) => u.range(SLICES, (c) => s.box({ x: X0 + (2 * c + lane + 0.5) * (JOB / SLICES) * k2, y: laneY(lane), w: (JOB / SLICES) * k2 - 3, h: BH, radius: 6, tone: 'amber', variant: 'solid', opacity: 0 })));
    s.arrow({ from: { x: X0, y: axisY }, to: { x: X0 + TW + 14, y: axisY }, tone: 'muted', width: 1.5 });
    const ticks = u.range(11, (j) => s.text({ x: X0 + Math.min(j, seq) * k1, y: axisY + 17, text: String(j), size: 13, tone: 'muted', opacity: j <= seq ? 1 : 0 }));
    s.text({ x: X0 + TW, y: axisY + 40, text: 'seconds', size: 13, anchor: 'end', tone: 'muted' });
    const markA = s.arrow({ from: { x: X0 + seq * k1, y: 52 }, to: { x: X0 + seq * k1, y: axisY }, head: false, dashed: true, tone: 'muted', opacity: 0 });
    const markALbl = s.text({ x: X0 + seq * k1, y: 36, text: `in sequence: ${f1(seq)} s`, size: 14, anchor: 'end', tone: 'ink', opacity: 0 });
    const markB = s.arrow({ from: { x: X0 + conc * k1, y: 52 }, to: { x: X0 + conc * k1, y: axisY }, head: false, tone: 'green', width: 2.5, opacity: 0 });
    const markBLbl = s.text({ x: X0 + conc * k1, y: 36, text: `together: ${f1(conc)} s`, size: 14, anchor: 'end', tone: 'green', opacity: 0 });

    // ---- the closing advice
    const adviceY = Math.max(axisY + 96, 400);
    const advIO = s.box({ x: 700, y: adviceY, w: 520, h: 60, label: 'Mostly waiting (network, disk): asyncio or threads', sub: 'the waits overlap, so the total is about the slowest one', tone: 'blue', opacity: 0 });
    const advCPU = s.box({ x: 700, y: adviceY + 72, w: 520, h: 60, label: 'Mostly computing in Python: processes', sub: 'or a compiled library that releases the GIL, as NumPy often does', tone: 'amber', opacity: 0 });

    const seqLayout = () => bars.forEach((b, i) => {
      if (i >= N) return;
      b.set({ x: X0 + (starts[i] + durs[i] / 2) * k1, opacity: 1 });
      runs[i].set({ x: X0 + starts[i] * k1 - 7, opacity: 1 });
      lanes[i].show();
    });
    const concLayout = (tone) => bars.forEach((b, i) => {
      if (i >= N) return;
      b.set({ x: X0 + (durs[i] / 2) * k1, opacity: 1, tone });
      runs[i].set({ x: X0 - 7, opacity: 1 });
    });
    const laneNames = (word, count) => lanes.forEach((l, i) => l.set({ text: `${word} ${i + 1}`, opacity: i < count ? 1 : 0 }));
    const cpuLayout = (parallel) => chunks.forEach((row, lane) => row.forEach((c, j) => c.set({ opacity: 1, x: X0 + ((parallel ? j : 2 * j + lane) + 0.5) * (JOB / SLICES) * k2 })));

    s.step('One slow call', `Asking a model a question takes a sliver of Python work, then a long wait while the request travels and the server thinks: ${f1(durs[0])} seconds here. During that wait your own computer has nothing to do.`, () => {
      bars[0].pulse();
    });

    s.step('One after another', `A plain loop sends call 1, waits for its reply, and only then sends call 2. The waits add up: ${durs.map(f1).join(' + ')} = ${f1(seq)} seconds for ${N} calls.`, () => {
      code.set({ hl: [3] });
      seqLayout();
      markA.show(); markALbl.show();
      totA.show();
    });

    s.step('The thread is blocked', `For those ${f1(seq)} seconds the one thread running your program, the worker that carries out its lines one at a time, is blocked: parked inside a call, yet almost never busy. That idle time is what concurrency wins back.`, () => {
      code.set({ hl: [1] });
      worker.set({ label: 'one thread, blocked', sub: `idle for nearly all of the ${f1(seq)} s`, tone: 'rose' }).glow();
    });

    s.step('async and await', 'async def makes a function that can pause. await marks the spot: "I am waiting here, run something else meanwhile". An event loop, a scheduler inside the same single thread, decides what runs next.', () => {
      code.set({ title: 'ask.py · asyncio', lines: ASYNC, hl: [0, 1] });
      worker.set({ label: 'one thread + an event loop', sub: 'the loop runs whichever task is ready', tone: 'violet' }).glow(false);
      bars.forEach((b, i) => i < N && b.set({ opacity: 0.3 }));
      runs.forEach((r, i) => i < N && r.set({ opacity: 0.3 }));
    });

    s.step('Start every call', `gather starts ${N === 2 ? 'both calls' : `all ${N}`} as tasks. Each runs its sliver of code, sends its request and pauses at await. Within moments ${N === 2 ? 'both' : `all ${N}`} requests are in flight, and the single thread is free again.`, () => {
      code.set({ hl: [4, 5] });
      concLayout('blue');
      laneNames('task', N);
    });

    s.step('Replies wake the tasks', `The loop sleeps until a reply arrives. Call ${first + 1} answers first, after ${f1(durs[first])} s, and its task carries on from where it paused. The rest resume as their replies come in, in whatever order that is.`, () => {
      code.set({ hl: [1] });
      bars[first].set({ tone: 'green' }).glow();
      worker.set({ sub: `woken by the reply to call ${first + 1}` }).pulse();
    });

    s.step('Total: the slowest call', `${N === 2 ? 'Both' : `All ${N}`} are finished after ${f1(conc)} s: the length of the slowest call, not the sum of ${f1(seq)} s. gather hands back the answers in the order you listed the calls, not the order they finished.`, () => {
      code.set({ hl: [6] });
      concLayout('green');
      bars[first].glow(false);
      markB.show(); markBLbl.show();
      totB.show();
      worker.set({ sub: 'the loop runs whichever task is ready' });
    });

    s.step('Threads can wait too', `The older way is one thread per call, each blocked on its own reply. The timeline is the same ${f1(conc)} s, because threads that are only waiting do not hold each other up. Threads suit libraries that have no async version.`, () => {
      code.set({ title: 'ask.py · threads', lines: THREADS, hl: [3, 4] });
      concLayout('blue');
      laneNames('thread', N);
      worker.set({ label: `${N} threads`, sub: 'each one waits on its own call', tone: 'ink' });
    });

    s.step('Computing: threads take turns', `Now two jobs that compute for ${f1(JOB)} s each and never wait. In standard CPython a lock called the GIL lets only one thread run Python code at a time, so they take turns: about ${f1(cpuTurns)} s, no faster than a loop.`, () => {
      code.set({ title: 'crunch.py · threads', lines: cpu('ThreadPoolExecutor'), hl: [1] });
      s.hide(bars, runs, markB, markBLbl);
      laneNames('thread', 2);
      cpuLayout(false);
      ticks.forEach((t, j) => t.set({ x: X0 + Math.min(j, cpuTurns) * k2, opacity: j <= cpuTurns ? 1 : 0 }));
      markA.set({ from: { x: X0 + cpuTurns * k2, y: 52 }, to: { x: X0 + cpuTurns * k2, y: axisY }, opacity: 1 });
      markALbl.set({ x: X0 + cpuTurns * k2, text: `taking turns: ${f1(cpuTurns)} s` });
      worker.set({ label: 'the GIL: one lock', sub: 'only the thread holding it runs Python code', tone: 'rose' }).glow();
      totA.set({ text: `threads, turns     ${f1(cpuTurns)} s` });
      totB.hide();
    });

    s.step('Processes run in parallel', `A process is a separate running copy of Python with its own memory and its own GIL. Two processes on two processor cores really do compute at the same time: about ${f1(cpuPar)} s, plus the cost of starting them and copying data across.`, () => {
      code.set({ title: 'crunch.py · processes', lines: cpu('ProcessPoolExecutor'), hl: [3] });
      laneNames('process', 2);
      cpuLayout(true);
      markB.set({ from: { x: X0 + cpuPar * k2, y: 52 }, to: { x: X0 + cpuPar * k2, y: axisY }, opacity: 1 });
      markBLbl.set({ x: X0 + cpuPar * k2, text: `in parallel: ${f1(cpuPar)} s`, opacity: 1 });
      worker.set({ label: '2 processes', sub: 'each has its own Python and its own GIL', tone: 'green' }).glow(false);
      totB.set({ opacity: 1, text: `processes          ${f1(cpuPar)} s` });
    });

    s.step('A build without the GIL', 'Python 3.13 added a separate free-threaded build with no GIL (PEP 703), experimental at first. Since 3.14 it is officially supported but still optional: the standard build keeps the GIL. On the free-threaded build, threads can compute in parallel.', () => {
      code.set({ title: 'crunch.py · threads', lines: cpu('ThreadPoolExecutor'), hl: [3] });
      laneNames('thread', 2);
      worker.set({ label: 'free-threaded build', sub: 'optional: not what a standard install gives you', tone: 'teal' }).pulse();
      totB.set({ text: `free-threaded      ${f1(cpuPar)} s` });
    });

    s.step('Match the tool to the wait', 'If the time goes on waiting, use asyncio or threads so the waits overlap. If it goes on computing in Python, use processes or a compiled library. Drag the slider: the sequential total grows with every call, the concurrent one barely moves.', () => {
      code.set({ title: 'ask.py · asyncio', lines: ASYNC, hl: [] });
      worker.set({ label: 'What is the program waiting for?', sub: 'a reply from elsewhere, or its own arithmetic', tone: 'ink' });
      advIO.show(); advCPU.show();
      // back to the network timeline, so the picture matches the totals and the slider
      chunks.forEach((row) => row.forEach((c) => c.hide()));
      concLayout('green');
      laneNames('call', N);
      ticks.forEach((t, j) => t.set({ x: X0 + Math.min(j, seq) * k1, opacity: j <= seq ? 1 : 0 }));
      markA.set({ from: { x: X0 + seq * k1, y: 52 }, to: { x: X0 + seq * k1, y: axisY }, opacity: 1 });
      markALbl.set({ x: X0 + seq * k1, text: `in sequence: ${f1(seq)} s`, opacity: 1 });
      markB.set({ from: { x: X0 + conc * k1, y: 52 }, to: { x: X0 + conc * k1, y: axisY }, opacity: 1 });
      markBLbl.set({ x: X0 + conc * k1, text: `together: ${f1(conc)} s`, opacity: 1 });
      totA.set({ text: `one after another  ${f1(seq)} s` });
      totB.set({ text: `all together       ${f1(conc)} s` });
    });
  },
};
