// Quiz for lessons/python-classes-objects.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Here trainable is not on object a and not on class Linear. Why does a.trainable still give True?',
    show: 8, step: 8,
    a: 'Python tries the parent class Layer next and finds it there',
    wrong: ['Python creates it on a with a default value of True', 'Every attribute that is missing is treated as True', '__init__ copied it onto a when the object was made'],
    why: 'For a.name Python searches the object, then its class, then the parent class. Linear(Layer) makes Layer the parent, so trainable is found on Layer. This is inheritance.',
  },
  {
    q: 'a = Linear(2.0, 1.0) and forward returns self.w * x + self.b. What does a.forward(3.0) return?',
    step: 7,
    num: 7, tol: 0,
    why: 'Inside forward, self is a, so self.w is 2.0 and self.b is 1.0. The result is 2.0 × 3.0 + 1.0 = 7.0.',
  },
  {
    q: 'Object a has no forward of its own, so Python finds it on the class. Which call does a.forward(3.0) then make?',
    show: 6, step: 6,
    a: 'Linear.forward(a, 3.0)',
    wrong: ['Linear.forward(3.0)', 'a.__init__(3.0)', 'Linear(a).forward(3.0)'],
    why: 'Methods are stored once, on the class. Python finds forward on the class and slips the object in as the first argument, self.',
  },
  {
    q: 'A class body says items = [] and each instance appends to self.items. Why do all instances see each other\'s items?',
    step: 9,
    a: 'items is a class attribute, one list shared by every instance',
    wrong: ['append always writes to the parent class first', 'Each instance gets a copy, but the copies are kept in sync', 'self.items creates a new list on every method call'],
    why: 'Anything in the class body outside the methods is one value shared by every object. Create the list in __init__ as self.items = [] so each object has its own.',
  },
  {
    q: 'a.trainable = False changes the shared class attribute, so c.trainable becomes False too.',
    step: 9,
    a: false,
    why: 'Assigning through an instance creates a new attribute on a that hides the shared one. Other objects are unaffected. Setting Layer.trainable = False would change it for all.',
  },
];
