// Quiz for lessons/python-async-concurrency.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'During the long bars of this timeline, what is the program\'s one thread doing?',
    show: 2, step: 3,
    a: 'Blocked inside a call, waiting, almost never busy',
    wrong: ['Computing the model\'s answer on your processor', 'Running the other calls in the background', 'Holding the GIL so other programs cannot run'],
    why: 'A model call is almost pure waiting: the request travels and the server thinks. The thread is parked inside the call, and that idle time is what concurrency wins back.',
  },
  {
    q: 'Three model calls take 2.0 s, 1.5 s and 2.5 s. With asyncio.gather starting them together, about how many seconds until all are finished?',
    step: 7,
    num: 2.5, tol: 0.05,
    why: 'The waits overlap, so the total is about the slowest call, 2.5 s, not the sum 2.0 + 1.5 + 2.5 = 6.0 s.',
  },
  {
    q: 'These threads only wait. If two threads instead computed for 2.0 s each in standard CPython, what would happen?',
    show: 8, step: 9,
    a: 'They take turns under the GIL: about 4.0 s, no faster than a loop',
    wrong: ['They run in parallel on two cores: about 2.0 s', 'They overlap like network waits: about 2.5 s', 'The event loop pauses one of them at await'],
    why: 'The GIL lets only one thread run Python code at a time and is not released while computing. For CPU-bound work use processes, each with its own GIL.',
  },
  {
    q: 'You call time.sleep(5) inside an async def instead of awaiting. What happens to the other tasks?',
    step: 4,
    a: 'They all freeze until the sleep returns',
    wrong: ['They keep running, since sleep is only waiting', 'They run on another thread meanwhile', 'Python turns the sleep into an await for you'],
    why: 'A blocking call never reaches an await, so the event loop cannot switch to anything else. The loop and every other task freeze until it returns.',
  },
  {
    q: 'Which tool limits how many requests are in flight at once, to stay under an API\'s rate limit?',
    step: 5,
    a: 'asyncio.Semaphore',
    wrong: ['asyncio.gather', 'asyncio.to_thread', 'ProcessPoolExecutor'],
    why: 'A semaphore is a counter that lets only a fixed number of tasks through at once. gather starts and collects tasks, to_thread runs a blocking function in a thread.',
  },
];
