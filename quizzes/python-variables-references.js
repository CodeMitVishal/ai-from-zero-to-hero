// Quiz for lessons/python-variables-references.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'In this step only b.append(4) ran. Why does a now show the new item too?',
    show: 5, step: 5,
    a: 'a and b are two names for the same list object',
    wrong: ['b = a copied the list, then copied it back', 'append changes every list that holds equal values', 'Python rebinds a to the newest list in memory'],
    why: 'Assignment never copies. b = a tied a second name to the object a already referred to, so there is one list with two labels and a change shows through both.',
  },
  {
    q: 'The program runs a = [1, 2, 3], b = a, b.append(4), c = a.copy(), c.append(5). How many items does a hold at the end?',
    step: 8,
    num: 4, tol: 0,
    why: 'append(4) through b changed the one shared list to [1, 2, 3, 4]. a.copy() built a separate list for c, so c.append(5) changed only c, which became [1, 2, 3, 4, 5].',
  },
  {
    q: 'Here n and m both lead to one int object. What happens when the next line, m = m + 1, runs?',
    show: 9, step: 10,
    a: 'm moves to a new object 11, and n still leads to 10',
    wrong: ['The object changes to 11, so n shows 11 as well', 'The object is copied first, and the copy becomes 11', 'n moves to 11 too, because n and m are linked'],
    why: 'Ints are immutable and can never change. m + 1 builds a different object, 11, and the label m moves to it. n still leads to 10. This is called rebinding the name.',
  },
  {
    q: 'You have a list of lists and call a.copy(). Changing an inner list through the copy will not affect a.',
    step: 7,
    a: false,
    why: 'a.copy() is shallow: it builds a new outer list, but the inner lists are still shared. Use copy.deepcopy to copy nested data as well.',
  },
  {
    q: 'Which comparison should you normally use to check whether two numbers are equal?',
    step: 6,
    a: '== because it compares values',
    wrong: ['is because it compares values', 'is because it is faster for small numbers', 'id() because it reads the stored value'],
    why: 'is tests identity, not value, and its answer can depend on interpreter details such as CPython reusing small whole numbers. Keep is for None, True and False.',
  },
];
