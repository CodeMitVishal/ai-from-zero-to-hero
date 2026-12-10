// Derivatives and gradients: a secant shrinking to a tangent, then a two-input bowl with its gradient arrow.
const f1 = (x) => 0.5 * x * x;                 // one input
const f2 = (x, y) => 0.5 * x * x + y * y;      // two inputs; partials are x and 2y
const LEVELS = [0.5, 2, 4.5, 8, 12.5];

const mapper = (P) => {
  const L = 50, B = 42, T = P.title ? 32 : 14, R = 18;
  const x0 = P.x - P.w / 2 + L, x1 = P.x + P.w / 2 - R, y0 = P.y - P.h / 2 + T, y1 = P.y + P.h / 2 - B;
  return {
    sx: (v) => x0 + ((v - P.xRange[0]) / (P.xRange[1] - P.xRange[0])) * (x1 - x0),
    sy: (v) => y1 - ((v - P.yRange[0]) / (P.yRange[1] - P.yRange[0])) * (y1 - y0),
  };
};
const g = (v, d = 2) => { const n = Number(v.toFixed(d)); return String(n === 0 ? 0 : n); };

export default {
  id: 'derivatives-gradients',
  title: 'Derivatives and gradients',
  tagline: 'A derivative is a slope: how much the output moves when you nudge an input. The gradient stacks one slope per input into an arrow pointing uphill.',

  mechanism: [
    {
      h: 'The derivative is a slope',
      p: [
        'Take a function f and a point x. Nudge x by a small amount h and see how much f changes. The ratio of the change in output to the change in input is the average slope over that nudge.',
        'Shrink h towards zero and the ratio settles on one number, the derivative f′(x). It is the slope of the curve at exactly that point: the output changes by about f′(x) times any small change in x. For f(x) = ½x² the ratio works out to x + h/2, which tends to x.',
      ],
      formula: 'f′(x) = lim (h→0) [ f(x + h) − f(x) ] / h',
    },
    {
      h: 'Sign and size',
      p: [
        'A positive derivative means increasing x increases f. A negative one means increasing x decreases f. Zero means the curve is flat there, which is what happens at the bottom of a valley and at the top of a hill.',
        'The size says how sensitive the output is. A derivative of 5 means a tiny nudge is amplified five times; 0.01 means the output barely notices.',
      ],
    },
    {
      h: 'Many inputs: partial derivatives and the gradient',
      p: [
        'A model\'s loss depends on many numbers at once. A partial derivative ∂f/∂xᵢ is an ordinary derivative taken with respect to one input while all the others are held fixed.',
        'The gradient ∇f is the list of all the partial derivatives, one per input, so it is a vector with the same shape as the input. It points in the direction in which f rises fastest, and its length is the rate of rise in that direction. On a contour map it is always perpendicular to the contour line through the point.',
      ],
      formula: '∇f = [ ∂f/∂x₁, ∂f/∂x₂, …, ∂f/∂x_n ]',
    },
    {
      h: 'How software gets gradients',
      p: [
        'There are three ways to compute a derivative. Symbolic algebra manipulates formulas. Finite differences evaluate the function at two nearby points, as in this animation, which costs extra function evaluations for every input and is only approximate. Automatic differentiation records the elementary operations as the function runs and applies the chain rule to them exactly.',
        'Training uses reverse-mode automatic differentiation: one backward pass yields the partial derivative for every parameter. In training, finite differences are kept for one job: checking that a hand-written gradient is correct.',
      ],
    },
  ],

  toolsNote: 'You rarely differentiate by hand. These tools produce derivatives, each by a different route.',
  tools: [
    { name: 'PyTorch autograd', kind: 'framework', note: 'Records every tensor operation in a graph as it runs. Calling backward() walks the graph in reverse and stores the partial derivative of the output in each parameter\'s .grad.' },
    { name: 'JAX', kind: 'framework', note: 'jax.grad takes a Python function and returns a new function that computes its gradient, by tracing the operations and differentiating each one.' },
    { name: 'TensorFlow GradientTape', kind: 'framework', note: 'Operations executed inside the tape context are recorded; tape.gradient then replays them backwards to get the derivatives.' },
    { name: 'SymPy', kind: 'library', note: 'Symbolic differentiation: it applies the rules of calculus to an expression and returns the derivative as a formula. Useful for checking maths, not for training.' },
    { name: 'micrograd', kind: 'teaching code', note: 'Andrej Karpathy\'s scalar autograd engine of about a hundred lines. Each number remembers how it was made and its local derivative, which makes the mechanism easy to read.' },
    { name: 'torch.autograd.gradcheck', kind: 'utility', note: 'Compares the gradients from autograd with finite-difference estimates, the numerical check shown in the last step.' },
  ],

  pipeline: {
    stages: ['Forward pass', 'Loss', 'Gradients of the loss', 'Weight update', 'Repeat'],
    active: 2,
    note: 'The gradient of the loss with respect to every weight is the signal that drives training. Backpropagation computes it; gradient descent uses it.',
  },

  pitfalls: [
    'The gradient points uphill. To reduce a loss you move against it. A sign error here makes the loss climb.',
    'A zero gradient does not prove you are at a minimum. Maxima, saddle points and flat plateaus all have zero or near-zero gradient.',
    'The derivative is local. It describes the function only near the point, so a large step can land somewhere the slope no longer describes.',
    'Finite differences are for checking, not training. They need extra function evaluations for every parameter and lose precision when h is too large or too small.',
  ],

  takeaways: [
    'The derivative is the slope at a point: output change per unit of input change, in the limit of a tiny nudge.',
    'A partial derivative is the slope along one input with the others held fixed.',
    'The gradient is the vector of all partial derivatives. It points in the direction of steepest increase and its length is the rate of increase.',
    'Training needs the gradient of the loss for every weight, and automatic differentiation supplies it exactly.',
  ],

  sources: [
    { title: 'Andrej Karpathy, "Neural Networks: Zero to Hero" (micrograd lecture)', url: 'https://karpathy.ai/zero-to-hero.html' },
    { title: '3Blue1Brown, "The paradox of the derivative" (Essence of calculus)', url: 'https://www.3blue1brown.com/lessons/derivatives' },
    { title: 'PyTorch tutorial: Automatic differentiation with torch.autograd', url: 'https://pytorch.org/tutorials/beginner/basics/autogradqs_tutorial.html' },
    { title: 'JAX documentation: jax.grad', url: 'https://docs.jax.dev/en/latest/_autosummary/jax.grad.html' },
    { title: 'Baydin et al., "Automatic differentiation in machine learning: a survey" (2018)', url: 'https://arxiv.org/abs/1502.05767' },
  ],

  build(s) {
    const { u } = s;
    const x0 = s.slider('x', { label: 'Point: x', min: -2, max: 2, step: 0.5, value: 2 });
    const y0 = s.slider('y', { label: 'Point: y (two-input part)', min: -1.5, max: 1.5, step: 0.5, value: 0.5 });

    // ---- the real arithmetic
    const fx = f1(x0);
    const secant = (h) => (f1(x0 + h) - f1(x0)) / h;
    const HS = [1, 0.5, 0.1];
    const d1 = x0;                                    // exact derivative of ½x²
    const gx = x0, gy = 2 * y0;                       // partial derivatives of ½x² + y²
    const gn = Math.hypot(gx, gy);
    const c0 = f2(x0, y0);
    const eps = 1e-4;
    const numX = (f2(x0 + eps, y0) - f2(x0 - eps, y0)) / (2 * eps);
    const numY = (f2(x0, y0 + eps) - f2(x0, y0 - eps)) / (2 * eps);
    const flat = gn < 1e-9;

    // ---- phase 1: one input
    const curve = s.plot({
      x: 292, y: 280, w: 544, h: 520, xRange: [-4, 4], yRange: [0, 8], xLabel: 'input x', yLabel: 'output f(x)', title: 'f(x) = ½x²',
      series: [{ points: u.sample(f1, -4, 4, 70), tone: 'blue', width: 3 }],
      lines: [
        { x1: -4, y1: fx, x2: 4, y2: fx, tone: 'rose', width: 2.5, opacity: 0 },
        { x1: x0, y1: fx, x2: x0, y2: fx, tone: 'muted', width: 2, dashed: true, opacity: 0 },
        { x1: x0, y1: fx, x2: x0, y2: fx, tone: 'muted', width: 2, dashed: true, opacity: 0 },
      ],
      marks: [
        { x: x0, y: fx, tone: 'amber', r: 8, label: `x = ${g(x0)}`, labelAt: 'left', opacity: 1 },
        { x: x0, y: fx, tone: 'teal', r: 6, label: '', opacity: 0 },
      ],
    });
    const head = s.text({ x: 780, y: 62, text: 'how fast does f change here?', size: 20, tone: 'muted' });
    const nH = s.number({ x: 620, y: 122, anchor: 'start', value: 1, prefix: 'nudge h      = ', digits: 2, size: 18, opacity: 0 });
    const nRise = s.number({ x: 620, y: 156, anchor: 'start', value: 0, prefix: 'change in f  = ', digits: 3, size: 18, opacity: 0 });
    const nSlope = s.number({ x: 620, y: 190, anchor: 'start', value: 0, prefix: 'change / h   = ', digits: 3, size: 18, tone: 'rose', opacity: 0 });
    const dplot = s.plot({
      x: 780, y: 388, w: 380, h: 290, xRange: [-4, 4], yRange: [-4, 4], xLabel: 'x', title: 'the derivative f′(x) = x',
      series: [{ points: [[-4, -4], [4, 4]], tone: 'rose', width: 3 }],
      lines: [{ x1: -4, y1: 0, x2: 4, y2: 0, tone: 'muted', width: 1.5, dashed: true }],
      marks: [{ x: x0, y: d1, tone: 'amber', r: 8, label: `slope ${g(d1)}` }],
      opacity: 0,
    });
    const setSecant = (h) => {
      const m = h ? secant(h) : d1;
      const qx = x0 + h, qy = f1(qx);
      curve.set({
        lines: [
          { x1: -4, y1: fx + m * (-4 - x0), x2: 4, y2: fx + m * (4 - x0), tone: 'rose', width: 2.5, opacity: 1 },
          { x1: x0, y1: fx, x2: qx, y2: fx, tone: 'muted', width: 2, dashed: true, opacity: h ? 1 : 0 },
          { x1: qx, y1: fx, x2: qx, y2: qy, tone: 'muted', width: 2, dashed: true, opacity: h ? 1 : 0 },
        ],
        marks: [
          { x: x0, y: fx, tone: 'amber', r: 8, label: `x = ${g(x0)}`, labelAt: 'left', opacity: 1 },
          { x: qx, y: qy, tone: 'teal', r: 6, label: h ? `x + h = ${g(qx)}` : '', opacity: h ? 1 : 0 },
        ],
      });
      nH.set({ opacity: 1, value: h });
      nRise.set({ opacity: 1, value: h ? qy - fx : 0 });
      nSlope.set({ opacity: 1, value: m });
    };

    // ---- phase 2: two inputs
    const P2 = { x: 272, y: 280, w: 504, h: 510, xRange: [-5, 5], yRange: [-5, 5], xLabel: 'x', yLabel: 'y', title: 'f(x, y) = ½x² + y², seen from above' };
    const { sx, sy } = mapper(P2);
    const ellipse = (c) => u.range(61, (i) => { const t = (i / 60) * 2 * Math.PI; return [Math.sqrt(2 * c) * Math.cos(t), Math.sqrt(c) * Math.sin(t)]; });
    const contourSeries = (own) => [
      ...LEVELS.map((c) => ({ points: ellipse(c), tone: 'blue', width: 1.8, opacity: 0.6 })),
      { points: ellipse(c0), tone: 'amber', width: 3, opacity: own },
    ];
    const contourMarks = [
      ...LEVELS.slice(0, 4).map((c) => ({ x: -Math.sqrt(c), y: -Math.sqrt(c / 2) - 0.1, tone: 'blue', r: 0.01, label: `f = ${g(c)}`, opacity: 1 })),
      { x: x0, y: y0, tone: 'amber', r: 8, label: '', opacity: 1 },
    ];
    const slice = (ox, oy) => [
      { x1: -5, y1: y0, x2: 5, y2: y0, tone: 'teal', width: 2, dashed: true, opacity: ox },
      { x1: x0, y1: -5, x2: x0, y2: 5, tone: 'violet', width: 2, dashed: true, opacity: oy },
    ];
    const map = s.plot({ ...P2, series: contourSeries(0), marks: contourMarks, lines: slice(0, 0), opacity: 0 });
    const at = (x, y) => ({ x: sx(x), y: sy(y) });
    const aX = s.arrow({ from: at(x0, y0), to: at(x0 + gx, y0), tone: 'teal', width: 4, layer: 3, opacity: 0, progress: 0 });
    const aY = s.arrow({ from: at(x0, y0), to: at(x0, y0 + gy), tone: 'violet', width: 4, layer: 3, opacity: 0, progress: 0 });
    const aG = s.arrow({ from: at(x0, y0), to: at(x0 + gx, y0 + gy), tone: 'rose', width: 4.5, layer: 3, opacity: 0, progress: 0 });
    const aN = s.arrow({ from: at(x0, y0), to: at(x0 - gx, y0 - gy), tone: 'green', width: 4.5, layer: 3, opacity: 0, progress: 0 });
    const head2 = s.text({ x: 765, y: 54, text: `at the point (${g(x0)}, ${g(y0)}),  f = ${g(c0)}`, size: 20, tone: 'muted', opacity: 0 });
    const rX = s.text({ x: 580, y: 104, anchor: 'start', text: `∂f/∂x = x  = ${g(gx)}`, mono: true, size: 19, tone: 'teal', opacity: 0 });
    const rY = s.text({ x: 580, y: 138, anchor: 'start', text: `∂f/∂y = 2y = ${g(gy)}`, mono: true, size: 19, tone: 'violet', opacity: 0 });
    const rG = s.text({ x: 580, y: 186, anchor: 'start', text: `∇f = [${g(gx)}, ${g(gy)}]`, mono: true, size: 24, tone: 'rose', opacity: 0 });
    const rN = s.text({ x: 580, y: 224, anchor: 'start', text: `length ‖∇f‖ = ${g(gn)}`, mono: true, size: 18, tone: 'rose', opacity: 0 });
    const rD = s.text({ x: 580, y: 258, anchor: 'start', text: `downhill: −∇f = [${g(-gx)}, ${g(-gy)}]`, mono: true, size: 18, tone: 'green', opacity: 0 });
    const sliceX = (t) => 0.5 * t * t + y0 * y0, sliceY = (t) => 0.5 * x0 * x0 + t * t;
    const sliceState = (alongX) => {
      const fn = alongX ? sliceX : sliceY, t0 = alongX ? x0 : y0, m = alongX ? gx : gy;
      return {
        title: alongX ? `slice: y frozen at ${g(y0)}, x varies` : `slice: x frozen at ${g(x0)}, y varies`,
        xLabel: alongX ? 'x' : 'y',
        series: [{ points: u.sample(fn, -4, 4, 60), tone: alongX ? 'teal' : 'violet', width: 3 }],
        lines: [{ x1: -4, y1: c0 + m * (-4 - t0), x2: 4, y2: c0 + m * (4 - t0), tone: 'rose', width: 2.5 }],
        marks: [{ x: t0, y: Math.min(c0, 10), tone: 'amber', r: 7, label: `slope ${g(m)}` }],
      };
    };
    const slicePlot = s.plot({ x: 772, y: 420, w: 396, h: 250, xRange: [-4, 4], yRange: [0, 10], ...sliceState(true), opacity: 0 });
    const code = s.code({
      x: 772, y: 420, w: 396, title: 'check with finite differences, h = 0.0001',
      lines: [
        `(f(x+h, y) - f(x-h, y)) / 2h   = ${numX.toFixed(4)}`,
        `(f(x, y+h) - f(x, y-h)) / 2h   = ${numY.toFixed(4)}`,
        `exact partials: x, 2y          = ${g(gx)}, ${g(gy)}`,
        '# training uses autodiff, not this',
      ],
      opacity: 0,
    });

    const dir = d1 > 0 ? 'Positive: increasing x increases f.' : d1 < 0 ? 'Negative: increasing x decreases f.' : 'Zero: the curve is flat, this is the bottom.';

    s.step('A curve and a point', `The function f(x) = ½x² turns each input into an output. At x = ${g(x0)} the output is ${g(fx, 3)}. The question: if x moves a little, how much does f move, and in which direction?`, () => {});

    s.step('Nudge the input', `Move x by h = 1. The output changes by ${g(f1(x0 + 1) - fx, 3)}. Divide change in output by change in input: ${g(secant(1), 3)}. That is the slope of the straight line through the two points.`, () => {
      setSecant(1);
    });

    s.step('A smaller nudge', `A nudge of 1 is coarse: the curve bends in between. Halve it to h = 0.5 and the ratio becomes ${g(secant(0.5), 3)}. The line through the two points tilts.`, () => {
      setSecant(0.5);
    });

    s.step('Smaller still', `With h = 0.1 the ratio is ${g(secant(0.1), 3)}. For this function the ratio is exactly x + h/2, so as h shrinks it closes in on ${g(d1)}.`, () => {
      setSecant(0.1);
    });

    s.step('The limit is the derivative', `Let h go to zero and the line touches the curve at one point: the tangent. Its slope, ${g(d1)}, is the derivative f′(${g(x0)}). ${dir}`, () => {
      setSecant(0);
      s.hide(nH, nRise);
      nSlope.set({ prefix: 'tangent slope = ', y: 122 }).pulse();
      head.set({ text: `f′(x) = x,  so  f′(${g(x0)}) = ${g(d1)}`, tone: 'rose' });
    });

    s.step('A slope at every point', `The derivative is itself a function: here f′(x) = x. Left of zero it is negative (the curve falls), at zero it is flat, right of zero it is positive (the curve rises).`, () => {
      dplot.show();
    });

    s.step('Two inputs', `Now f depends on two numbers: f(x, y) = ½x² + y². Seen from above, each ring joins points with the same output, like contour lines on a map. Our point (${g(x0)}, ${g(y0)}) has f = ${g(c0)}.`, () => {
      s.hide(curve, head, nH, nRise, nSlope, dplot);
      map.show();
      head2.show();
    });

    s.step('Partial derivative in x', `Freeze y and move only x. Along that dashed line f is an ordinary one-input curve (plotted on the right), and its slope there is ∂f/∂x = x = ${g(gx)}. The arrow's length shows that slope.`, () => {
      map.set({ lines: slice(1, 0) });
      aX.set({ opacity: 1, progress: 1 });
      rX.show();
      slicePlot.show();
    });

    s.step('Partial derivative in y', `Now freeze x and move only y. The slope in this direction is ∂f/∂y = 2y = ${g(gy)}. Each input has its own slope, measured with the others held still.`, () => {
      map.set({ lines: slice(0.35, 1) });
      aY.set({ opacity: 1, progress: 1 });
      rY.show();
      slicePlot.set(sliceState(false));
    });

    s.step('The gradient', flat
      ? `Put the partials in one vector: ∇f = [0, 0]. Both slopes are zero, so there is no uphill direction. This point is the minimum of the bowl.`
      : `Put the partials in one vector: ∇f = [${g(gx)}, ${g(gy)}]. It points in the direction where f rises fastest, at right angles to the contour through the point. Its length, ${g(gn)}, is how fast f rises that way.`, () => {
      map.set({ lines: slice(0.25, 0.25), series: contourSeries(1) });
      aG.set({ opacity: 1, progress: 1 });
      s.show(rG, rN);
    });

    s.step('Downhill is the other way', flat
      ? `With a zero gradient there is nowhere to go: gradient descent stops here. Move the sliders to see the arrows return.`
      : `To make f smaller, step against the gradient: −∇f = [${g(-gx)}, ${g(-gy)}]. Gradient descent repeats that step, with the model's weights as the inputs and the loss as f.`, () => {
      s.hide(aX, aY);
      map.set({ lines: slice(0, 0) });
      aN.set({ opacity: 1, progress: 1 });
      rD.show();
    });

    s.step('Check it numerically', `Nudging each input by ±0.0001 reproduces the slopes: ${numX.toFixed(4)} and ${numY.toFixed(4)}. That costs two evaluations per input, so it is only a test. Training gets exact gradients for every weight from automatic differentiation.`, () => {
      slicePlot.hide();
      code.set({ opacity: 1, hl: [0, 1] });
    });
  },
};
