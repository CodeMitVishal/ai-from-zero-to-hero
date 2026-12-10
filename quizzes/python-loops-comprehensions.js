// Quiz for lessons/python-loops-comprehensions.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'You put total = 0 inside the for loop, just above total = total + s. What goes wrong?',
    step: 3,
    a: 'total is reset on every pass, so it never builds up',
    wrong: ['Python raises an error because total is set twice', 'The loop skips the first item of the list', 'Nothing, Python moves the line before the loop for you'],
    why: 'An accumulator must be set before the loop and updated inside it. Set inside the loop, it starts again from 0 on every pass.',
  },
  {
    q: 'scores = [30, 80, 50, 90, 60] and total starts at 0. What does the loop that adds each s to total print?',
    step: 5,
    num: 310, tol: 0,
    why: 'The running total goes 30, 110, 160, 250, 310. When there is no next item the loop ends and print(total) runs once, after the loop.',
  },
  {
    q: 'Which number is never handed out by the range call in this picture?',
    show: 6, step: 6,
    a: '5, the stop value',
    wrong: ['0, the first value', '4, the last index', '1, the first position'],
    why: 'range(5) hands out 0, 1, 2, 3 and 4, one per pass. The stop value is never included, the same rule as slicing.',
  },
  {
    q: 'This comprehension has just built keep. What is scores now?',
    show: 12, step: 12,
    a: 'Unchanged: [30, 80, 50, 90, 60]',
    wrong: ['[80, 90, 60], the kept items only', '[30, 50], the items that failed the test', '[0, 80, 0, 90, 60], with failing items set to 0'],
    why: 'A list comprehension runs the same passes as the written-out loop and always builds a new list. The original is not touched.',
  },
  {
    q: 'You need each item and its position in the loop. Which does the lesson recommend?',
    step: 7,
    a: 'for i, s in enumerate(scores)',
    wrong: ['for i in range(len(scores)) with scores[i]', 'for s in scores with scores.index(s)', 'for i in scores with a counter set inside the loop'],
    why: 'Looping over range(len(items)) with items[i] works but is easy to get wrong. enumerate hands out pairs: the index and the item.',
  },
];
