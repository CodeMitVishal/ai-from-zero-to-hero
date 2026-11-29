// The chain rule on a tiny computation graph: L = (w·x + b − t)², then a second path through a penalty w².
const BIAS = 1;
const TARGET = 10;
const g = (v, d = 4) => { const n = Number(v.toFixed(d)); return String(n === 0 ? 0 : n); };
const pn = (v) => (v < 0 ? `(${g(v)})` : g(v));

export default {
  id: 'chain-rule',
  title: 'The chain rule',
  tagline: 'When functions are chained, their slopes multiply. That one rule, applied backwards through a model, is backpropagation.',

  mechanism: [
    {
      h: 'Slopes multiply along a chain',
      p: [
        'Suppose z depends on y, and y depends on x. Nudge x and y moves by its slope dy/dx times the nudge. That movement of y then moves z by dz/dy times as much. So the overall effect of x on z is the product of the two local slopes.',
        'A chain of any length works the same way: multiply the local slope of every link between the input and the output. Each link only needs to know its own derivative.',
      ],
      formula: 'z = f(y),  y = g(x)   ⇒   dz/dx = (dz/dy) · (dy/dx)',
    },
    {
      h: 'Local derivatives of the basic operations',
      p: [
        'Every computation in a model is built from a handful of operations whose slopes are simple. Addition passes a gradient through unchanged to both inputs. Multiplication hands each input the value of the other input. Squaring gives twice its input.',
        'Because these are all that is needed, a program can differentiate any expression mechanically: break it into elementary operations, then multiply local derivatives along the way.',
      ],
      formula: 'a + b: 1 and 1      a · b: b and a      a²: 2a',
    },
    {
      h: 'Several paths: add them',
      p: [
        'A value often influences the output along more than one route. A weight can feed the prediction and also a regularisation penalty; a hidden unit feeds every unit in the next layer. The total derivative is the sum, over every path from that value to the output, of the product of slopes along the path.',
        'In code this shows up as accumulation: each time a gradient arrives at a node it is added to what is already there.',
      ],
      formula: '∂J/∂w = Σ over paths ( product of local slopes on the path )',
    },
    {
      h: 'Backwards is the cheap direction',
      p: [
        'You could push a nudge forward from each weight separately, but a model has millions of weights and one loss. Starting from the loss and working backwards computes the slope of the loss with respect to every intermediate value once, and reuses it for everything upstream. One backward sweep, costing a small constant multiple of the forward pass, yields every gradient.',
        'With vectors instead of single numbers each local slope becomes a Jacobian matrix and the chain rule becomes a product of Jacobians. Evaluating that product from the output end is reverse-mode automatic differentiation, which is what backpropagation is.',
      ],
    },
  ],

  toolsNote: 'Autodiff libraries store, for every operation, a small function that applies its local derivative. The chain rule does the rest.',
  tools: [
    { name: 'PyTorch autograd', kind: 'framework', note: 'Each tensor produced by an operation keeps a grad_fn that knows the local derivative. loss.backward() visits these in reverse order, multiplying and accumulating into .grad.' },
    { name: 'micrograd', kind: 'teaching code', note: 'A scalar version small enough to read in one sitting: every Value stores its inputs and a _backward closure holding the local rule, exactly the graph in this animation.' },
    { name: 'JAX', kind: 'framework', note: 'jax.grad transforms a function into its gradient function. jax.jvp and jax.vjp expose the forward and reverse products with Jacobians directly.' },
    { name: 'TensorFlow', kind: 'framework', note: 'tf.GradientTape records operations during the forward pass and replays them backwards, applying each registered gradient function.' },
    { name: 'Graphviz / torchviz', kind: 'visualiser', note: 'Draw the recorded computation graph so you can see the nodes and edges that the backward pass will traverse.' },
  ],

  pipeline: {
    stages: ['Forward pass: compute values', 'Loss', 'Backward pass: chain rule', 'Gradients for every weight', 'Optimiser step'],
    active: 2,
    note: 'The chain rule is the engine of the backward pass. It turns one number, the loss, into a gradient for every parameter that contributed to it.',
  },

  pitfalls: [
    'Forgetting that gradients accumulate. In PyTorch, .grad is added to on every backward call, so you must zero it between optimiser steps.',
    'Overwriting a gradient where two paths meet instead of adding. This is the classic bug in a hand-written backward pass.',
    'Long chains multiply many slopes. If most are below 1 the product vanishes; if most are above 1 it explodes. Much of deep-learning architecture exists to keep that product near 1.',
    'Confusing the local slope with the full one. ∂p/∂w = x is local; ∂L/∂w also needs everything downstream of p.',
  ],

  takeaways: [
    'For a chain of functions, the overall derivative is the product of the local derivatives.',
    'When a value reaches the output by several paths, add the contributions of the paths.',
    'Working backwards from the output reuses shared work, so one sweep gives the gradient for every input.',
    'Backpropagation is this rule applied by software to the graph of operations a model executes.',
  ],

  sources: [
    { title: 'Andrej Karpathy, "Neural Networks: Zero to Hero" (micrograd lecture)', url: 'https://karpathy.ai/zero-to-hero.html' },
    { title: 'Karpathy, micrograd source code', url: 'https://github.com/karpathy/micrograd' },
    { title: 'Rumelhart, Hinton and Williams, "Learning representations by back-propagating errors" (1986)', url: 'https://www.nature.com/articles/323533a0' },
    { title: 'PyTorch documentation: Autograd mechanics', url: 'https://pytorch.org/docs/stable/notes/autograd.html' },
    { title: 'Baydin et al., "Automatic differentiation in machine learning: a survey" (2018)', url: 'https://arxiv.org/abs/1502.05767' },
  ],

  build(s) {
    const w = s.slider('w', { label: 'Weight w', min: -1, max: 5, step: 0.5, value: 2 });
    const x = s.slider('x', { label: 'Input x', min: 1, max: 4, step: 1, value: 3 });

    // ---- forward pass
    const p = w * x, sm = p + BIAS, e = sm - TARGET, L = e * e;
    // ---- backward pass: each line is one application of the chain rule
    const dE = 2 * e;            // ∂L/∂e
    const dS = dE * 1;           // ∂e/∂s = 1
    const dP = dS * 1;           // ∂s/∂p = 1
    const dB = dS * 1;           // ∂s/∂b = 1
    const dW = dP * x;           // ∂p/∂w = x
    const dX = dP * w;           // ∂p/∂x = w
    // ---- second path through a penalty r = w², J = L + r
    const r = w * w, J = L + r, dWr = 2 * w, dWJ = dW + dWr;
    // ---- numerical check
    const delta = 0.01;
    const L2 = ((w + delta) * x + BIAS - TARGET) ** 2;

    // ---- layout
    const head = s.text({ x: 30, y: 36, anchor: 'start', text: 'L = (w · x + b − t)²', size: 22 });
    const nW = s.circle({ x: 80, y: 180, r: 34, label: 'w', sub: `= ${g(w)}`, tone: 'violet', size: 20 });
    const nX = s.circle({ x: 80, y: 344, r: 34, label: 'x', sub: `= ${g(x)}`, tone: 'blue', size: 20 });
    const nP = s.box({ x: 252, y: 262, w: 144, h: 76, label: 'p = w · x', sub: '', mono: true, size: 17 });
    const nB = s.circle({ x: 346, y: 424, r: 34, label: 'b', sub: `= ${BIAS}`, tone: 'violet', size: 20 });
    const nS = s.box({ x: 442, y: 262, w: 144, h: 76, label: 's = p + b', sub: '', mono: true, size: 17 });
    const nT = s.circle({ x: 536, y: 424, r: 34, label: 't', sub: `= ${TARGET}`, tone: 'blue', size: 20 });
    const nE = s.box({ x: 632, y: 262, w: 144, h: 76, label: 'e = s − t', sub: '', mono: true, size: 17 });
    const nL = s.box({ x: 822, y: 262, w: 144, h: 76, label: 'L = e²', sub: '', mono: true, size: 17, tone: 'rose' });
    const nR = s.box({ x: 442, y: 98, w: 144, h: 68, label: 'r = w²', sub: `= ${g(r)}`, mono: true, size: 17, opacity: 0 });
    const nJ = s.box({ x: 822, y: 98, w: 144, h: 68, label: 'J = L + r', sub: `= ${g(J)}`, mono: true, size: 17, tone: 'rose', opacity: 0 });

    const aW = s.arrow({ from: nW, to: nP });
    const aX = s.arrow({ from: nX, to: nP });
    const aPS = s.arrow({ from: nP, to: nS });
    const aB = s.arrow({ from: nB, to: nS });
    const aSE = s.arrow({ from: nS, to: nE });
    const aT = s.arrow({ from: nT, to: nE });
    const aEL = s.arrow({ from: nE, to: nL });
    const fwd = [aW, aX, aPS, aB, aSE, aT, aEL];
    // The same edges drawn the other way for the backward pass: gradients travel from the output towards the inputs.
    const rev = (from, to, sides = {}) => s.arrow({ from, to, ...sides, tone: 'rose', width: 3, opacity: 0, progress: 0 });
    const bW = rev(nP, nW), bX = rev(nP, nX), bPS = rev(nS, nP), bB = rev(nS, nB), bSE = rev(nE, nS), bEL = rev(nL, nE);
    const bWR = rev(nR, nW, { fromSide: 'left' }), bRJ = rev(nJ, nR, { fromSide: 'left' }), bLJ = rev(nJ, nL, { fromSide: 'bottom', toSide: 'top' });

    const gt = (x0, y0, text, anchor = 'middle') => s.text({ x: x0, y: y0, text, anchor, mono: true, size: 16, tone: 'rose', weight: 600, opacity: 0 });
    const gL = gt(822, 324, '∂L/∂L = 1');
    const gE = gt(632, 204, `∂L/∂e = ${g(dE)}`);
    const gS = gt(442, 204, `∂L/∂s = ${g(dS)}`);
    const gP = gt(252, 204, `∂L/∂p = ${g(dP)}`);
    const gB = gt(346, 498, `∂L/∂b = ${g(dB)}`);
    const gW = gt(24, 256, `∂L/∂w = ${g(dW)}`, 'start');
    const gX = gt(24, 420, `∂L/∂x = ${g(dX)}`, 'start');
    const note = s.text({ x: 500, y: 534, text: '', size: 19, opacity: 0 });
    const note2 = s.text({ x: 790, y: 430, text: '', mono: true, size: 19, opacity: 0 });
    const back = (forward, reversed, label) => { if (forward) forward.hide(); reversed.set({ opacity: 1, progress: 1, label }); };

    s.step('A chain of small steps', `A loss is built from simple operations in sequence: multiply, add, subtract, square. Here w and b are weights the model can change; x = ${g(x)} is an input and t = ${TARGET} is the target.`, () => {});

    s.step('Forward pass', `Compute left to right: p = ${g(w)} × ${g(x)} = ${g(p)}, s = ${g(p)} + ${BIAS} = ${g(sm)}, e = ${g(sm)} − ${TARGET} = ${g(e)}, L = ${pn(e)}² = ${g(L)}. Every intermediate value is kept, because the backward pass will need it.`, () => {
      nP.set({ sub: `= ${g(p)}` }); nS.set({ sub: `= ${g(sm)}` }); nE.set({ sub: `= ${g(e)}` }); nL.set({ sub: `= ${g(L)}` });
      fwd.forEach((a) => a.set({ flow: true }));
    });

    s.step('The question', 'How much does L change if w is nudged? w never touches L directly. Its influence travels through p, then s, then e. The chain rule says: multiply the local slopes along that route.', () => {
      fwd.forEach((a) => a.set({ flow: false }));
      s.spotlight(nW, nL, aW, aPS, aSE, aEL, nP, nS, nE);
      nW.glow(); nL.glow();
    });

    s.step('Start at the output', `Work backwards. L changes one-for-one with itself. L = e², whose slope is 2e = ${g(dE)}. So a small increase in e changes L by ${g(dE)} times as much.`, () => {
      s.spotlight();
      nW.glow(false); nL.glow(false);
      s.show(gL, gE);
      back(aEL, bEL, `×${pn(dE)}`);
      nE.pulse();
    });

    s.step('One link back', `e = s − t, so raising s by 1 raises e by 1: the local slope is 1. Multiply by what we already have: ∂L/∂s = ${pn(dE)} × 1 = ${g(dS)}.`, () => {
      gS.show();
      back(aSE, bSE, '×1');
      nS.pulse();
    });

    s.step('Addition passes it on', `s = p + b. Each input of an addition has local slope 1, so both receive the gradient unchanged: ∂L/∂p = ${g(dP)} and ∂L/∂b = ${g(dB)}.`, () => {
      s.show(gP, gB);
      back(aPS, bPS, '×1'); back(aB, bB, '×1');
      nP.pulse();
    });

    s.step('Multiplication swaps inputs', `p = w · x. The slope with respect to w is x = ${g(x)}, and with respect to x it is w = ${g(w)}. So ∂L/∂w = ${pn(dP)} × ${g(x)} = ${g(dW)} and ∂L/∂x = ${pn(dP)} × ${pn(w)} = ${g(dX)}.`, () => {
      s.show(gW, gX);
      back(aW, bW, `×${pn(x)}`); back(aX, bX, `×${pn(w)}`);
      nW.pulse();
    });

    s.step('Multiply along the path', `Read the route from L back to w and multiply every link: ${pn(dE)} × 1 × 1 × ${g(x)} = ${g(dW)}. That product is the chain rule. Each operation only had to know its own local slope.`, () => {
      s.spotlight(nW, nP, nS, nE, nL, bW, bPS, bSE, bEL, gW, gP, gS, gE, gL, note, head);
      note.set({ opacity: 1, text: `∂L/∂w = ∂L/∂e · ∂e/∂s · ∂s/∂p · ∂p/∂w = ${pn(dE)} · 1 · 1 · ${g(x)} = ${g(dW)}` });
    });

    s.step('Check with a nudge', `Raise w by ${delta}, rerun the forward pass, and L goes from ${g(L)} to ${g(L2)}: a change of ${g(L2 - L)}. The gradient predicted ${g(dW)} × ${delta} = ${g(dW * delta)}. Close, and exact in the limit of a tiny nudge.`, () => {
      s.spotlight();
      note.set({ text: `predicted ΔL ≈ ∂L/∂w × Δw = ${g(dW * delta)}     measured ΔL = ${g(L2 - L)}` });
      note2.set({ opacity: 1, text: `w: ${g(w)} → ${g(w + delta)}\nL: ${g(L)} → ${g(L2)}` });
      nW.glow();
    });

    s.step('Two paths: add them', `Add a penalty r = w² to the loss: J = L + r. Now w reaches the output by two routes. The old route still carries ${g(dW)}; the new one carries 2w = ${g(dWr)}. Sum over paths: ∂J/∂w = ${g(dW)} + ${pn(dWr)} = ${g(dWJ)}.`, () => {
      nW.glow(false);
      note2.hide();
      s.show(nR, nJ);
      back(null, bWR, `×${pn(dWr)}`);
      back(null, bRJ, '×1');
      back(null, bLJ, '×1');
      gL.set({ text: '∂J/∂L = 1' });
      gW.set({ text: `∂J/∂w = ${g(dWJ)}` }).pulse();
      note.set({ text: `∂J/∂w = (path through L) + (path through r) = ${g(dW)} + ${pn(dWr)} = ${g(dWJ)}` });
    });

    s.step('This is backpropagation', `One sweep from the output back to the inputs gave the slope for every value in the graph. A framework does exactly this for millions of weights, then nudges each weight against its gradient.`, () => {
      [nW, nB].forEach((n) => n.glow());
      note.set({ text: 'backward pass: multiply local slopes along each path, add where paths meet' });
    });
  },
};
