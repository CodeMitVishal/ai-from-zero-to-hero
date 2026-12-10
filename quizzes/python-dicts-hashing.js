// Quiz for lessons/python-dicts-hashing.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'How does this lookup know which slot to go to first?',
    show: 7, step: 7,
    a: 'It hashes the key and takes the remainder, as when storing',
    wrong: ['It walks the entries list until it meets the key', 'It keeps the keys sorted and does a quick search', 'It starts at slot 0 and checks each slot in turn'],
    why: 'A lookup repeats the arithmetic used for storing: hash the key, take the remainder after dividing by the table size, jump to that slot. Nothing is scanned.',
  },
  {
    q: 'The toy hash of \'the\' is 116 + 104 + 101 = 321. In a table of 8 slots, which slot does it pick?',
    step: 3,
    num: 1, tol: 0,
    why: 'The slot is the remainder after dividing by the table size: 321 % 8 = 1, because 8 × 40 = 320 and 321 - 320 = 1.',
  },
  {
    q: 'The slot this key wants is already taken by another key. What does Python do next?',
    show: 4, step: 5,
    a: 'Tries another slot named by a fixed rule, until one is free',
    wrong: ['Replaces the older key with the newer one', 'Raises a KeyError for the second key', 'Stores both keys as a list inside the one slot'],
    why: 'This is a collision. Python probes another slot, chosen by a fixed rule based on the hash. Here \'sat\' is recorded in slot 3. A lookup follows the same trail.',
  },
  {
    q: 'You write vocab[[\'a\', \'b\']] = 5. What happens, and what is the fix?',
    step: 11,
    a: 'TypeError, since a list is unhashable; use a tuple',
    wrong: ['KeyError, since the key is new; use vocab.get', 'It works, but the list is copied into a tuple', 'TypeError, since keys must be strings; use str()'],
    why: 'A list can change, and its hash would change with it, so Python refuses lists, dicts and sets as keys. Strings, numbers and tuples can be keys.',
  },
  {
    q: 'A dict returns its keys in alphabetical order when you loop over it.',
    step: 10,
    a: false,
    why: 'A dict keeps insertion order, guaranteed since Python 3.7, because a loop walks the entries list that is only appended to. Call sorted(d) when you need sorted keys.',
  },
];
