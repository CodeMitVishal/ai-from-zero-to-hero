// Quiz for lessons/python-iterators-generators.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'You call count_up(5), a function whose body contains yield. What runs at that moment?',
    step: 5,
    a: 'None of the body; it returns a paused generator object',
    wrong: ['The whole body, and the five values are stored in a list', 'The body up to the first yield, which hands out 0', 'The first line only, to check the argument n'],
    why: 'Calling a generator function runs none of its body. The first next() runs it until a yield. That is also why a mistake inside it shows up later than you expect.',
  },
  {
    q: 'words = [\'the\', \'cat\', \'sat\'] and it = iter(words). On which call of next(it) is StopIteration raised?',
    show: 3, step: 4,
    num: 4, tol: 0,
    why: 'Each next() hands over one item: the first three calls return \'the\', \'cat\' and \'sat\'. The 4th call finds nothing left and raises StopIteration.',
  },
  {
    q: 'You loop over a generator once, then loop over the same generator again. What does the second loop get?',
    step: 9,
    a: 'Nothing, because the generator is already exhausted',
    wrong: ['The same items again, from the start', 'Only the last item, kept from the first loop', 'An error saying the generator has no len()'],
    why: 'A generator is one-way and single-use. Once exhausted it stays empty. Call the generator function again, or store the items in a list if you need them twice.',
  },
  {
    q: 'Why is the generator bar in this chart so much shorter than the list bar?',
    show: 9, step: 9,
    a: 'It stores only its paused state and makes one item at a time',
    wrong: ['It compresses all the items into a smaller format', 'It keeps the items on disk instead of in memory', 'It stores only every second item and fills in the rest'],
    why: 'A list must build every item first: 56 + 8 × N bytes for the list alone. A generator stores about 200 bytes of paused state in CPython 3.12, whatever N is.',
  },
  {
    q: 'Which tool hands a training loop one batch at a time from a dataset?',
    step: 11,
    a: 'PyTorch DataLoader',
    wrong: ['sys.getsizeof', 'itertools.chain', 'A list built with list()'],
    why: 'A DataLoader is an iterable over a dataset. Each pass of "for batch in loader" loads, collates and yields one batch, so memory holds a few dozen rows, not the whole dataset.',
  },
];
