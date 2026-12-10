// Quiz for lessons/python-lists-slicing.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Which items does the slice in this picture take, and why?',
    show: 4, step: 4,
    a: "'cat', 'sat', 'on': index 1 up to, not including, index 4",
    wrong: ["'cat', 'sat', 'on', 'a': index 1 up to and including 4", "'the', 'cat', 'sat', 'on': the first 4 items", "'the', 'cat', 'sat': index 0 up to, not including, 3"],
    why: 'Indexes start at 0 and a slice includes start but stops before stop, so words[1:4] takes items 1, 2 and 3. Its length is 4 - 1 = 3.',
  },
  {
    q: 'In the lesson\'s example, a full row of 6 slots gets a 7th item and is moved to a block of 12. How many spare slots are left?',
    step: 7,
    num: 5, tol: 0,
    why: '12 slots minus the 7 items now stored leaves 5 spare slots, so the next 5 appends are each a single write with no move.',
  },
  {
    q: 'Why can Python jump straight to any of these slots, whatever the length of the list?',
    show: 1, step: 1,
    a: 'Slots are equal size and side by side, so finding slot i is arithmetic',
    wrong: ['Python keeps a separate index table that it searches quickly', 'The list is a chain of linked items followed from the front', 'Python caches the last item it looked up in every list'],
    why: 'A list is one block of memory holding a row of same-size slots. Item i is at the start of the row plus i slots, so words[3] takes the same time on any length.',
  },
  {
    q: 'In this step, why does insert(1, \'big\') need 7 writes when append needed only 1?',
    show: 9, step: 9,
    a: 'The 6 references from slot 1 on must each move one slot right first',
    wrong: ['insert copies the whole list into a new block every time', 'insert writes \'big\' into every slot, then clears the rest', 'insert must also update the 6 index numbers stored in each item'],
    why: 'Every reference after position i moves one slot along before \'big\' is written: 6 + 1 = 7 writes. The cost grows with the number of items after i.',
  },
  {
    q: 'You need to add items at the front of a long list in a loop. Which tool does the lesson suggest?',
    step: 9,
    a: 'collections.deque, which adds at either end in constant time',
    wrong: ['A NumPy array, whose slices are views of the same memory', 'A slice like words[::-1] after every insert', 'del s[0] before each insert to make room'],
    why: 'Each list.insert(0, x) shifts every item already there. A deque adds or removes at either end in constant time; or append and reverse once at the end.',
  },
];
