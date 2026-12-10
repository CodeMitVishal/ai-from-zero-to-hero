// Quiz for lessons/python-functions-scope.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'add(\'a\') has just returned [\'a\']. What will the next call, add(\'b\'), return?',
    show: 10, step: 11,
    a: "['a', 'b'], because the default list was built once and is shared",
    wrong: ["['b'], because each call builds a fresh empty list", "['a'], because the stored default list cannot be changed", "['b', 'a'], because append adds new items at the front"],
    why: 'A default is worked out once, when the def line runs, and stored on the function object. Every call that leaves bag out shares that one list. Use bag=None instead.',
  },
  {
    q: 'bonus = 10 is global, marks = [3, 4], and add_bonus sets total = sum(scores) + bonus. What is total?',
    step: 5,
    num: 17, tol: 0,
    why: 'sum(scores) is 3 + 4 = 7, and bonus is found in the global frame, so total = 7 + 10 = 17.',
  },
  {
    q: 'In this picture, where does Python find bonus and sum, and why there?',
    show: 5, step: 5,
    a: 'bonus in the global frame, sum in built-ins: neither is local',
    wrong: ['Both in the local frame, copied in by the call', 'bonus in built-ins, sum in the global frame', 'Both in the global frame, the first place Python looks'],
    why: 'Names are looked up local, enclosing, global, built-in, and the first match wins. scores is local, bonus is not, so the global frame is tried, and sum is a built-in.',
  },
  {
    q: 'Inside the function, scores = [total] runs instead of scores.append(total). What happens to the caller\'s marks?',
    step: 6,
    a: 'Nothing: = only ties the local name to a new list',
    wrong: ['marks grows too, as both names share one list', 'marks is replaced by the new list on return', 'Python raises an error for reassigning a parameter'],
    why: '= rebinds the local name scores to the new list [total] and leaves the caller\'s object alone. Rebinding a parameter never affects the caller; changing the shared object would.',
  },
  {
    q: 'A function reads a global name and later assigns to that same name. Why does the read fail with UnboundLocalError?',
    step: 5,
    a: 'The assignment makes the name local for the whole function',
    wrong: ['Globals can only be read after the function returns', 'The read and the assignment run in two different frames', 'Python forbids reading any global inside a function'],
    why: 'Assigning to a name anywhere inside a function makes it local for the whole function, so the earlier read finds no local value. Declare it with the global statement if needed.',
  },
];
