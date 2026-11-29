// Classes and objects: a tiny Linear layer class, two instances, and the attribute look-up chain
// object -> class -> parent class. forward() is computed for real from the live controls.
const LAYERS = { a: { w: 2.0, b: 1.0 }, c: { w: -1.0, b: 0.5 } };
// Print a number the way Python prints a float: 7 -> 7.0, 0.5 -> 0.5
const pf = (v) => (Number.isInteger(v) ? v.toFixed(1) : String(v));

export default {
  id: 'python-classes-objects',
  title: 'Classes & objects',
  tagline: 'Bundling data with the functions that act on it: the shape every model and layer is written in.',

  mechanism: [
    {
      h: 'A class is a blueprint, an object is one thing built from it',
      p: [
        'A class describes a kind of thing: what data each one holds and what it can do. An object, also called an instance, is one actual thing built from that description. One class can produce any number of objects.',
        'A name attached to an object with a dot, such as a.w, is called an attribute. A function defined inside a class, such as forward, is called a method. Bundling the two means the data and the code that understands it travel together.',
      ],
    },
    {
      h: 'How an object is made',
      p: [
        'You make an object by calling the class as if it were a function: Linear(2.0, 1.0). Python first creates a new, empty object that remembers which class it came from. Then it calls the class\'s __init__ method, passing the new object as the first argument and your values after it.',
        'By convention that first parameter is named self. Inside __init__, the line self.w = w stores a value on the new object. Attributes created this way are instance attributes: each object has its own copy, kept in the object\'s own small dictionary.',
      ],
      formula: 'a = Linear(2.0, 1.0)   ≈   a = new empty Linear;  Linear.__init__(a, 2.0, 1.0)',
    },
    {
      h: 'Methods and self',
      p: [
        'Methods are stored once, on the class, not on each object. When you write a.forward(3.0), Python finds forward on the class and calls it with the object slipped in as the first argument. The two spellings below mean the same thing.',
        'That is all self is: the object the method was called on. It is how one shared function can work with each object\'s own data. Forgetting to write self in the parameter list, or writing w instead of self.w, are the most common beginner errors.',
      ],
      formula: 'a.forward(3.0)   ≡   Linear.forward(a, 3.0)',
    },
    {
      h: 'Where an attribute is looked up',
      p: [
        'For a.name Python searches in a fixed order: the object itself, then its class, then the parent class, then that class\'s parent, and so on. The first match wins. If nothing matches you get AttributeError.',
        'Anything defined directly in the class body, outside the methods, is a class attribute: one value shared by every object. Writing class Linear(Layer) makes Layer the parent of Linear. This is inheritance: Linear objects can use everything Layer defines, and Linear can add or replace methods. A child\'s __init__ usually begins with super().__init__() so that the parent can set up its part.',
      ],
      formula: 'a.name  →  object a  →  class Linear  →  parent class Layer',
    },
  ],

  toolsNote: 'Nearly every AI library is used through classes: you create an object, it holds state such as weights, and you call its methods.',
  tools: [
    { name: 'CPython', kind: 'interpreter', note: 'Stores instance attributes in a per-object dictionary (a.__dict__) and methods in the class. A dotted look-up walks the object, then the classes listed in Linear.__mro__, the method resolution order.' },
    { name: 'Python Tutor', kind: 'visualiser', note: 'Draws each class and each instance as a separate box of attributes, with an arrow from every instance to its class, so you can see what is shared and what is not.' },
    { name: 'PyTorch nn.Module', kind: 'framework', note: 'The parent class of every layer and model. You subclass it, create weights and sub-layers in __init__ and write the computation in forward. The parent tracks all weights so that parameters() and to(device) work.' },
    { name: 'scikit-learn', kind: 'library', note: 'Every model is a class. model = LinearRegression() makes an object, model.fit(X, y) stores what was learned as attributes ending in an underscore, such as coef_, and model.predict uses them.' },
    { name: 'dataclasses', kind: 'standard library', note: 'The @dataclass decorator writes __init__ and a readable printout for you from a list of typed fields. Handy for plain records such as a training configuration.' },
    { name: 'Pydantic', kind: 'library', note: 'Classes whose fields are checked and converted when an object is created. Widely used to validate the JSON that goes into and comes out of language models.' },
  ],

  pipeline: {
    stages: ['Write code', 'Interpreter runs it', 'Classes define layers', 'Objects hold the weights', 'Libraries (PyTorch, scikit-learn)', 'Model'],
    active: 2,
    note: 'A neural network in code is a tree of objects. Each layer is an instance holding its own weights, built from a class that says how to compute forward. Training changes the data in the objects, never the classes.',
  },

  pitfalls: [
    'Leaving out self. A method needs self as its first parameter, and data must be read and written as self.w. A bare w = 2.0 inside a method is a local name that vanishes when the method returns.',
    'Putting a list or dict in the class body, for example items = []. It is one object shared by every instance, so appending through one instance changes them all. Create it in __init__ as self.items = [].',
    'Assigning a class attribute through an instance. a.trainable = False does not change the class; it creates a new attribute on a that hides the shared one. Other objects are unaffected.',
    'Forgetting super().__init__() in a child class. The parent never sets itself up. In PyTorch this fails as soon as you assign a layer in __init__.',
    'Calling the class when you mean the object. Linear.forward(3.0) fails: 3.0 is taken as self, and Python reports that the argument x is missing.',
  ],

  takeaways: [
    'A class is the blueprint; each object built from it holds its own data in instance attributes.',
    'Calling the class creates an empty object and runs __init__ on it. self is simply that object.',
    'Methods live once on the class. a.forward(x) means Linear.forward(a, x).',
    'Attribute look-up goes object, then class, then parent classes. That chain is what inheritance means.',
  ],

  sources: [
    { title: 'Python Tutorial: Classes (class objects, instance objects, class and instance variables, inheritance)', url: 'https://docs.python.org/3/tutorial/classes.html' },
    { title: 'Python Language Reference: Data model', url: 'https://docs.python.org/3/reference/datamodel.html' },
    { title: 'Python Glossary: method resolution order', url: 'https://docs.python.org/3/glossary.html' },
    { title: 'PyTorch documentation: torch.nn.Module', url: 'https://docs.pytorch.org/docs/stable/generated/torch.nn.Module.html' },
  ],

  build(s) {
    const who = s.select('who', { label: 'Layer that runs forward', options: ['a', 'c'], value: 'a' });
    const x = s.slider('x', { label: 'Input x', min: -3, max: 3, step: 0.5, value: 3 });

    // ---- the real computation
    const L = LAYERS[who];
    const y = L.w * x + L.b;
    const call = `${who}.forward(${pf(x)})`;

    // ---- left: code and a small read-out
    const code = s.code({
      x: 175, y: 20 + (15 * 13 * 1.7 + 42) / 2, w: 310, size: 13, title: 'the program', hl: [0, 1, 3, 4, 5, 6, 7, 8, 9],
      lines: [
        'class Layer:', '    trainable = True', '',
        'class Linear(Layer):', '    def __init__(self, w, b):', '        self.w = w', '        self.b = b', '',
        '    def forward(self, x):', '        return self.w * x + self.b', '',
        `a = Linear(${pf(LAYERS.a.w)}, ${pf(LAYERS.a.b)})`, `c = Linear(${pf(LAYERS.c.w)}, ${pf(LAYERS.c.b)})`, `y = ${call}`, 'a.trainable',
      ],
    });
    const read = s.box({ x: 175, y: 472, w: 310, h: 84, label: '', sub: '', mono: true, size: 17, tone: 'green', opacity: 0 });
    const say = (label, sub, tone = 'green') => read.set({ opacity: 1, label, sub, tone });

    // ---- right: parent class, class, two objects
    const layerF = s.frame({ x: 665, y: 85, w: 330, h: 110, label: 'class Layer', tone: 'teal' });
    const trainable = s.box({ x: 665, y: 98, w: 280, h: 44, label: 'trainable = True', mono: true, size: 16, tone: 'teal', radius: 9 });
    const linF = s.frame({ x: 665, y: 250, w: 520, h: 110, label: 'class Linear(Layer)', tone: 'violet' });
    const initM = s.box({ x: 540, y: 263, w: 230, h: 44, label: '__init__(self, w, b)', mono: true, size: 15, tone: 'violet', radius: 9 });
    const fwdM = s.box({ x: 795, y: 263, w: 220, h: 44, label: 'forward(self, x)', mono: true, size: 15, tone: 'violet', radius: 9 });
    const aF = s.frame({ x: 520, y: 440, w: 250, h: 160, label: 'object a', tone: 'blue', opacity: 0 });
    const cF = s.frame({ x: 810, y: 440, w: 250, h: 160, label: 'object c', tone: 'blue', opacity: 0 });
    const attr = (cx, yy, label) => s.box({ x: cx, y: yy, w: 190, h: 42, label, mono: true, size: 16, tone: 'blue', radius: 9, opacity: 0 });
    const aW = attr(520, 420, `w = ${pf(LAYERS.a.w)}`), aB = attr(520, 472, `b = ${pf(LAYERS.a.b)}`);
    const cW = attr(810, 420, `w = ${pf(LAYERS.c.w)}`), cB = attr(810, 472, `b = ${pf(LAYERS.c.b)}`);
    const parentUp = s.arrow({ from: linF, to: layerF, fromSide: 'top', toSide: 'bottom', label: 'parent class', tone: 'muted', width: 2.5 });
    const aUp = s.arrow({ from: aF, to: { x: 520, y: 311 }, fromSide: 'top', tone: 'muted', width: 2.5, opacity: 0, progress: 0 });
    const cUp = s.arrow({ from: cF, to: { x: 810, y: 311 }, fromSide: 'top', tone: 'muted', width: 2.5, opacity: 0, progress: 0 });

    const obj = { a: { W: aW, B: aB, up: aUp }, c: { W: cW, B: cB, up: cUp } };
    const calm = () => {
      [trainable, initM, fwdM, aW, aB, cW, cB].forEach((b) => b.glow(false));
      [parentUp, aUp, cUp].forEach((a) => a.set({ tone: 'muted', label: '' }));
      parentUp.set({ label: 'parent class' });
    };

    s.step('A class is a blueprint', 'A class describes a kind of object: the data each one will hold and the functions that work on it. Running these lines builds two classes. Linear(Layer) makes Layer the parent of Linear. No layer object exists yet.', () => {});

    s.step('Calling the class makes an object', `Linear(${pf(LAYERS.a.w)}, ${pf(LAYERS.a.b)}) calls the class. Python first makes a new, empty object that remembers its class. Then it calls __init__ and passes that new object in as the first argument, named self.`, () => {
      code.set({ hl: [11, 4] });
      aF.show().pulse();
      aUp.set({ opacity: 1, progress: 1 });
      initM.glow();
    });

    s.step('__init__ fills it in', `Inside __init__, self is the new object. self.w = w stores ${pf(LAYERS.a.w)} on it under the name w, and self.b = b stores ${pf(LAYERS.a.b)}. These are instance attributes: data that belongs to this one object. Then the name a is tied to it.`, () => {
      code.set({ hl: [5, 6] });
      aW.show().pulse(); aB.show().pulse();
    });

    s.step('Same blueprint, other data', `A second call makes a second object and runs __init__ again with other values. Both objects come from the same class, so they can do the same things, but each holds its own w and b.`, () => {
      code.set({ hl: [12] });
      calm();
      cF.show().pulse();
      cUp.set({ opacity: 1, progress: 1 });
      cW.show(); cB.show();
    });

    s.step('Look on the object first', `a.w asks object a for the name w. Python looks on the object itself first and finds it: ${pf(LAYERS.a.w)}. c.w gives ${pf(LAYERS.c.w)}, because c carries its own w.`, () => {
      code.set({ hl: [] });
      aW.glow(); cW.glow();
      say(`a.w  →  ${pf(LAYERS.a.w)}`, `found on the object itself     c.w  →  ${pf(LAYERS.c.w)}`);
    });

    s.step('Then on its class', `${call}: object ${who} has no forward of its own, so Python looks on its class and finds it there. Python then passes the object in as self, so the call means Linear.forward(${who}, ${pf(x)}).`, () => {
      code.set({ hl: [13, 8] });
      calm();
      obj[who].up.set({ tone: 'amber', label: `not on ${who}` });
      fwdM.glow().pulse();
      say(call, `means   Linear.forward(${who}, ${pf(x)})`, 'amber');
    });

    s.step('One method, each object\'s data', `Inside forward, self is ${who}, so self.w is ${pf(L.w)} and self.b is ${pf(L.b)}. The result is ${pf(L.w)} × ${pf(x)} + ${pf(L.b)} = ${pf(y)}. One function serves every Linear object, each with its own numbers.`, () => {
      code.set({ hl: [9] });
      obj[who].W.glow(); obj[who].B.glow();
      say(`y  →  ${pf(y)}`, `self.w * x + self.b  =  ${pf(L.w)} * ${pf(x)} + ${pf(L.b)}`);
      read.pulse();
    });

    s.step('Then on the parent class', 'a.trainable is not on the object and not on Linear. Linear was declared as Linear(Layer), so Python tries the parent class next and finds True. This is inheritance: a child class can use everything its parent defines.', () => {
      code.set({ hl: [14, 1] });
      calm();
      aUp.set({ tone: 'amber', label: 'not on a' });
      parentUp.set({ tone: 'amber', label: 'not on Linear' });
      trainable.glow().pulse();
      say('a.trainable  →  True', 'found on the parent class, Layer');
    });

    s.step('Class attributes are shared', 'trainable lives in one place, on the class, so every object sees the same value. Set Layer.trainable = False and both a and c report False. w and b live on each object, so changing a.w leaves c alone.', () => {
      code.set({ hl: [1] });
      trainable.set({ label: 'trainable = False' }).pulse();
      cUp.set({ tone: 'amber' });
      say('Layer.trainable = False', 'a.trainable → False     c.trainable → False', 'teal');
    });

    s.step('This is how models are written', 'PyTorch layers have exactly this shape. Your layer is a class whose parent is nn.Module. __init__ creates the weights, forward computes the output, and the parent supplies shared tools such as parameters() and to().', () => {
      code.set({ hl: [3, 4, 8] });
      calm();
      layerF.set({ label: 'class nn.Module · from PyTorch' });
      trainable.set({ label: 'parameters()  to()  train()', size: 15 });
      linF.set({ label: 'class Linear(nn.Module)' });
      aF.set({ label: 'a layer object' }); cF.set({ label: 'another layer object' });
      aW.set({ label: 'weight' }); aB.set({ label: 'bias' }); cW.set({ label: 'weight' }); cB.set({ label: 'bias' });
      initM.glow(); fwdM.glow();
      say('model = Linear(…)', 'an object that holds its own weights', 'violet');
    });

    s.step('What to remember', 'A class is the blueprint; objects hold the data. A dotted name is looked up on the object, then its class, then the parent classes. Methods live once on the class and receive the object as self.', () => {
      code.set({ hl: [] });
      calm();
      layerF.set({ label: 'class Layer' });
      trainable.set({ label: 'trainable = True', size: 16 });
      linF.set({ label: 'class Linear(Layer)' });
      aF.set({ label: 'object a' }); cF.set({ label: 'object c' });
      aW.set({ label: `w = ${pf(LAYERS.a.w)}` }); aB.set({ label: `b = ${pf(LAYERS.a.b)}` });
      cW.set({ label: `w = ${pf(LAYERS.c.w)}` }); cB.set({ label: `b = ${pf(LAYERS.c.b)}` });
      obj[who].up.set({ tone: 'amber' });
      parentUp.set({ tone: 'amber' });
      say(`${call}  →  ${pf(y)}`, 'object  →  class  →  parent class');
    });
  },
};
