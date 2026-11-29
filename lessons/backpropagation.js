// Backpropagation on a small computation graph: L = (w·x + b − y)² + w².
// w feeds two nodes, so the lesson also shows gradients adding where a value fans out.
const X = 2, B = 1, LR = 0.05, EPS = 0.001;
const run = (w, b, y) => {
  const p = w * X, z = p + b, s = (z - y) ** 2, r = w * w;
  return { p, z, s, r, L: s + r };
};

export default {
  id: 'backpropagation',
  title: 'Backpropagation',
  tagline: 'One sweep backwards through the calculation tells every weight how much it contributed to the error.',

  mechanism: [
    {
      h: 'The question',
      p: [
        'Gradient descent needs, for every weight, the answer to "if I nudge this weight up a little, how much does the loss change?" A network can have billions of weights. Nudging them one at a time and re-running the model would take billions of forward passes per training step.',
        'Backpropagation gets all of those answers from one forward pass and one backward pass.',
      ],
    },
    {
      h: 'A graph of simple steps',
      p: [
        'Any model is a long chain of elementary operations: multiply, add, square, apply an activation. Written out, they form a computation graph. The forward pass evaluates the graph from inputs to loss and keeps every intermediate value.',
        'Each operation has a simple local derivative: for c = a·b it is b with respect to a; for c = a + b it is 1; for c = a² it is 2a. The cached forward values are exactly the numbers these local derivatives need.',
      ],
    },
    {
      h: 'The chain rule, backwards',
      p: [
        'Start at the end, where the gradient of the loss with respect to itself is 1. Visit the nodes in reverse order. Each node takes the gradient that arrived at its output, multiplies it by its local derivative, and passes the product to each of its inputs.',
        'When one value feeds several later nodes, it receives a gradient from each of them and the contributions add. After one sweep every parameter holds ∂L/∂parameter.',
      ],
      formula: '∂L/∂input = ∂L/∂output × ∂output/∂input      (summed over every path)',
    },
    {
      h: 'What it is and is not',
      p: [
        'This procedure is reverse-mode automatic differentiation. It is exact up to floating-point rounding, not a numerical approximation, and costs a small constant multiple of the forward pass no matter how many parameters there are.',
        'Backpropagation only computes gradients. Changing the weights is the job of the optimiser, which runs afterwards. The two are often confused because they always appear together in the training loop.',
      ],
    },
  ],

  toolsNote: 'Nobody derives gradients by hand any more. An autograd engine records the graph as your forward code runs and then walks it backwards.',
  tools: [
    { name: 'PyTorch autograd', kind: 'framework', note: 'Every tensor operation records a node with its backward function. loss.backward() walks those nodes in reverse and adds the result into each parameter\'s .grad.' },
    { name: 'JAX', kind: 'framework', note: 'jax.grad transforms a Python function into a new function that returns its gradient; jax.vjp exposes the underlying vector-Jacobian product, the backward step of one operation.' },
    { name: 'TensorFlow GradientTape', kind: 'framework', note: 'Operations executed inside the tape context are recorded; tape.gradient(loss, variables) replays them backwards.' },
    { name: 'micrograd', kind: 'teaching library', note: 'A complete scalar autograd engine in roughly a hundred lines of Python: a Value class storing data, grad and a _backward closure, plus a topological sort.' },
    { name: 'tinygrad', kind: 'framework', note: 'A small tensor library with the same record-then-reverse design, useful for reading how a real engine is put together.' },
  ],

  pipeline: {
    stages: ['Batch', 'Forward pass', 'Loss', 'Backward pass', 'Optimiser step', 'Zero the gradients'],
    active: 3,
    note: 'Backpropagation is the backward pass: it fills in a gradient for every parameter. The optimiser then uses those gradients, and they are cleared before the next batch.',
  },

  pitfalls: [
    'Thinking backpropagation updates the weights. It only computes gradients; the optimiser applies them.',
    'Forgetting to reset gradients in PyTorch. .grad accumulates across backward() calls, so without optimizer.zero_grad() each step uses the sum of old and new gradients.',
    'Believing it is an approximation. Finite differences approximate; backpropagation applies the chain rule exactly.',
    'Detaching part of the graph by accident, for example by converting a tensor to NumPy and back. No gradient can flow through the break.',
  ],

  takeaways: [
    'The forward pass computes and stores every intermediate value; the backward pass reuses them.',
    'Each node multiplies the incoming gradient by its local derivative and hands it to its inputs.',
    'Gradients arriving along different paths to the same value are added.',
    'One backward pass yields the gradient for every parameter, exactly, at about the cost of a forward pass.',
  ],

  sources: [
    { title: 'Karpathy, "Neural Networks: Zero to Hero" (micrograd: building backpropagation by hand)', url: 'https://karpathy.ai/zero-to-hero.html' },
    { title: 'Rumelhart, Hinton & Williams, "Learning representations by back-propagating errors" (1986)', url: 'https://www.nature.com/articles/323533a0' },
    { title: 'Baydin et al., "Automatic differentiation in machine learning: a survey" (2018)', url: 'https://arxiv.org/abs/1502.05767' },
    { title: 'PyTorch tutorial: A gentle introduction to torch.autograd', url: 'https://pytorch.org/tutorials/beginner/blitz/autograd_tutorial.html' },
    { title: 'Stanford CS224n: Natural Language Processing with Deep Learning', url: 'https://web.stanford.edu/class/cs224n/' },
  ],

  build(s) {
    const w = s.slider('w', { label: 'Weight w', min: -1, max: 2, step: 0.25, value: 0.5 });
    const y = s.slider('y', { label: 'Target y', min: 0, max: 6, step: 0.5, value: 4 });
    const f = (v, d = 2) => (Object.is(Number(v.toFixed(d)), -0) ? 0 : v).toFixed(d).replace('-', '−');
    const par = (v, d = 2) => (v < 0 ? `(${f(v, d)})` : f(v, d));

    // forward pass
    const v = run(w, B, y);
    // backward pass, node by node
    const gL = 1, gs = gL * 1, gr = gL * 1;
    const dsdz = 2 * (v.z - y);
    const gz = gs * dsdz;
    const gp = gz * 1, gb = gz * 1;
    const gwP = gp * X, gx = gp * w;
    const gwR = gr * 2 * w;
    const gw = gwP + gwR;
    // numerical check and one optimiser step
    const nudge = run(w + EPS, B, y).L - v.L;
    const w2 = w - LR * gw, b2 = B - LR * gb;
    const v2 = run(w2, b2, y);

    // ---- the graph
    const box = (x, yy, label, tone) => s.box({ x, y: yy, w: 126, h: 62, label, tone });
    const nx = box(90, 130, 'x', 'blue').set({ sub: `data: ${X}` });
    const nw = box(90, 290, 'w', 'violet').set({ sub: `weight: ${f(w)}` });
    const nb = box(290, 80, 'b', 'violet').set({ sub: `bias: ${f(B)}` });
    const np = box(290, 210, 'p = w · x', 'ink');
    const nz = box(490, 210, 'z = p + b', 'ink');
    const ns = box(690, 210, `s = (z − ${y})²`, 'ink');
    const nr = box(490, 410, 'r = w²', 'ink');
    const nL = box(890, 310, 'L = s + r', 'rose');
    const edges = [[nx, np], [nw, np], [nw, nr], [nb, nz], [np, nz], [nz, ns], [ns, nL], [nr, nL]];
    const fwd = edges.map(([a, b]) => s.arrow({ from: a, to: b, width: 2.2 }));
    const loc = ['×w', '×x', '×2w', '×1', '×1', '×2(z−y)', '×1', '×1'];
    const back = edges.map(([a, b], i) => s.arrow({ from: b, to: a, tone: 'rose', width: 2.6, label: loc[i], opacity: 0, progress: 0 }));
    const flip = (...ids) => ids.forEach((i) => { fwd[i].hide(); back[i].set({ opacity: 1, progress: 1 }); });
    const grad = (n, dy = -46) => s.text({ x: n.x, y: n.y + dy, text: '', mono: true, size: 15, weight: 600, tone: 'rose', opacity: 0 });
    const tx = grad(nx), tw = grad(nw), tb = grad(nb), tp = grad(np), tz = grad(nz).moveBy(22, 0), ts = grad(ns), tr = grad(nr), tL = grad(nL);
    const grads = [tx, tw, tb, tp, tz, ts, tr, tL];
    const legV = s.text({ x: 972, y: 46, anchor: 'end', text: 'inside a box: value from the forward pass', size: 14.5, tone: 'ink', opacity: 0 });
    const legG = s.text({ x: 972, y: 70, anchor: 'end', text: 'above a box: gradient ∂L/∂(that value)', size: 14.5, tone: 'rose', opacity: 0 });
    const rule = s.text({ x: 500, y: 505, text: 'L = (w·x + b − y)² + w²', mono: true, size: 19 });
    const hint = s.text({ x: 500, y: 536, text: 'how much does L change if w changes a little?', size: 15.5, tone: 'muted' });
    const say = (a, b = '') => { rule.set({ text: a }); hint.set({ text: b }); };

    s.step('A model as a graph', `A one-weight model, w·x + b, a squared error against the target ${y}, and a small penalty w². Split into single operations it becomes a graph. The goal: how does the loss L change when w or b changes?`, () => {});

    s.step('Forward: the prediction', `Run the graph left to right and keep every result. p = ${f(w)} × ${X} = ${f(v.p)}, then z = ${f(v.p)} + ${f(B)} = ${f(v.z)}. That is the model's prediction.`, () => {
      np.set({ sub: `= ${f(v.p)}` }).glow(); nz.set({ sub: `= ${f(v.z)}` }).glow();
      [0, 1, 3, 4].forEach((i) => fwd[i].set({ flow: true, tone: 'blue' }));
      legV.show();
      say('forward pass: compute and store every value', `p = ${f(v.p)}    z = ${f(v.z)}`);
    });

    s.step('Forward: the loss', `Squared error s = (${f(v.z)} − ${y})² = ${f(v.s)}; penalty r = ${par(w)}² = ${f(v.r)}; loss L = ${f(v.s)} + ${f(v.r)} = ${f(v.L)}. The forward pass is done and every box remembers its value.`, () => {
      np.glow(false); nz.glow(false);
      ns.set({ sub: `= ${f(v.s)}` }); nr.set({ sub: `= ${f(v.r)}` }); nL.set({ sub: `= ${f(v.L)}` }).glow();
      fwd.forEach((a, i) => a.set({ flow: [2, 5, 6, 7].includes(i), tone: [2, 5, 6, 7].includes(i) ? 'blue' : 'muted' }));
      say('forward pass: compute and store every value', `s = ${f(v.s)}    r = ${f(v.r)}    L = ${f(v.L)}`);
    });

    s.step('Start at the end', 'Now go backwards. The gradient of L with respect to itself is 1: change L by a little and L changes by exactly that much. Every other gradient will be derived from this one.', () => {
      fwd.forEach((a) => a.set({ flow: false, tone: 'muted' }));
      tL.set({ opacity: 1, text: '∂L/∂L = 1' });
      legG.show();
      say('backward pass: begin with ∂L/∂L = 1', 'each node will multiply this by its own local derivative and pass it back');
    });

    s.step('Addition passes it on', 'L = s + r. Raising s by 1 raises L by 1, and the same for r, so the local derivative of a sum is 1. Both inputs receive the incoming gradient unchanged.', () => {
      nL.glow(false);
      flip(6, 7);
      ts.set({ opacity: 1, text: `∂L/∂s = ${f(gs)}` }); tr.set({ opacity: 1, text: `∂L/∂r = ${f(gr)}` });
      say('∂L/∂s = ∂L/∂L × 1 = 1        ∂L/∂r = ∂L/∂L × 1 = 1', 'a + node copies the gradient to each input');
    });

    s.step('The chain rule', `s = (z − ${y})², so its local derivative is 2(z − ${y}) = ${f(dsdz)}, using the stored z. Multiply by the gradient that arrived: ${f(gs)} × ${par(dsdz)} = ${f(gz)}. That is ∂L/∂z.`, () => {
      flip(5);
      tz.set({ opacity: 1, text: `∂L/∂z = ${f(gz)}` });
      ns.glow();
      say(`∂L/∂z = ∂L/∂s × ∂s/∂z = ${f(gs)} × 2(${f(v.z)} − ${y}) = ${f(gz)}`, 'incoming gradient × local derivative');
    });

    s.step('Another sum', `z = p + b is a sum, so the gradient ${f(gz)} passes unchanged to both p and b. The bias already has its answer: ∂L/∂b = ${f(gb)}.`, () => {
      ns.glow(false);
      flip(3, 4);
      tp.set({ opacity: 1, text: `∂L/∂p = ${f(gp)}` }); tb.set({ opacity: 1, text: `∂L/∂b = ${f(gb)}` });
      nb.glow();
      say(`∂L/∂p = ${f(gz)} × 1 = ${f(gp)}        ∂L/∂b = ${f(gz)} × 1 = ${f(gb)}`, 'the bias now knows its gradient');
    });

    s.step('Multiplication swaps', `p = w·x. The local derivative with respect to w is the other input, x = ${X}, so this path gives w a gradient of ${f(gp)} × ${X} = ${f(gwP)}. Likewise x gets ${f(gp)} × ${f(w)} = ${f(gx)}.`, () => {
      nb.glow(false);
      flip(0, 1);
      tx.set({ opacity: 1, text: `∂L/∂x = ${f(gx)}` }); tw.set({ opacity: 1, text: `via p: ${f(gwP)}` });
      say(`via p:  ∂L/∂p × x = ${f(gp)} × ${X} = ${f(gwP)}`, 'a × node hands each input the gradient times the other input');
    });

    s.step('Paths add up', `w also feeds r = w², whose local derivative is 2w = ${f(2 * w)}. That path gives ${f(gr)} × ${f(2 * w)} = ${f(gwR)}. Gradients from every path add: ${f(gwP)} + ${par(gwR)} = ${f(gw)}.`, () => {
      flip(2);
      tw.set({ text: `∂L/∂w = ${f(gw)}` }).pulse();
      nw.glow();
      say(`∂L/∂w = ${f(gwP)} + ${par(gwR)} = ${f(gw)}`, 'one value used twice receives two gradients, and they are summed');
    });

    s.step('Check it by nudging', `Raise w by ${EPS} and rerun the forward pass: L changes by ${f(nudge, 5)}, which is about ${f(gw)} × ${EPS}. Backpropagation found that slope exactly, for every input, without rerunning anything.`, () => {
      say(`L(w + ${EPS}) − L(w) = ${f(nudge, 5)}   ≈   ${f(gw)} × ${EPS}`, 'a gradient is the change in L per unit change in that value');
    });

    s.step('Then the optimiser steps', `Backpropagation stops here. The optimiser uses the gradients: w = ${f(w)} − ${LR}×${par(gw)} = ${f(w2)}, b = ${f(b2)}. A fresh forward pass gives L = ${f(v2.L)}${v2.L < v.L ? `, down from ${f(v.L)}` : ''}. Gradients are then reset to zero.`, () => {
      nw.set({ sub: `weight: ${f(w2)}` }); nb.set({ sub: `bias: ${f(b2)}` }).glow();
      np.set({ sub: `= ${f(v2.p)}` }); nz.set({ sub: `= ${f(v2.z)}` }); ns.set({ sub: `= ${f(v2.s)}` }); nr.set({ sub: `= ${f(v2.r)}` }); nL.set({ sub: `= ${f(v2.L)}` }).glow();
      s.hide(grads, back);
      fwd.forEach((a) => a.set({ opacity: 1, tone: 'blue' }));
      say(`w ← w − ${LR}·∂L/∂w = ${f(w2)}      b ← b − ${LR}·∂L/∂b = ${f(b2)}`, `loss: ${f(v.L)} → ${f(v2.L)}`);
    });

    s.step('One forward, one backward', 'Forward: compute and store every value. Backward: multiply by local derivatives, from the loss back to the weights, adding where paths meet. Every gradient, exactly, for about the cost of one more pass.', () => {
      nw.set({ sub: `weight: ${f(w)}` }); nb.set({ sub: `bias: ${f(B)}` }).glow(false);
      np.set({ sub: `= ${f(v.p)}` }); nz.set({ sub: `= ${f(v.z)}` }); ns.set({ sub: `= ${f(v.s)}` }); nr.set({ sub: `= ${f(v.r)}` }); nL.set({ sub: `= ${f(v.L)}` }).glow(false);
      nw.glow(false);
      fwd.forEach((a) => a.hide());
      back.forEach((a) => a.set({ opacity: 1, progress: 1 }));
      tL.set({ text: '∂L/∂L = 1' });
      s.show(grads);
      say('∂L/∂input = ∂L/∂output × ∂output/∂input, summed over paths', 'values flow forward · gradients flow backward');
    });
  },
};
