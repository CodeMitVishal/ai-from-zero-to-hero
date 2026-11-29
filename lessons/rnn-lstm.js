// Recurrent networks and LSTM, with a one-number hidden state so every value can be checked by hand.
const TOKENS = ['cat', 'that', 'we', 'saw', 'in', 'the', 'garden', 'was'];
const X = [1, 0, 0, 0, 0, 0, 0, 0]; // toy input: only the first token carries a signal
const T = TOKENS.length;
const WX = 1;
// LSTM toy weights for the input gate and the candidate; the forget gate is set by its bias (the slider).
const WI = 8, BI = -4, WG = 2;
const sig = (z) => 1 / (1 + Math.exp(-z));
const SUB = '₀₁₂₃₄₅₆₇₈₉';

export default {
  id: 'rnn-lstm',
  title: 'Recurrent networks & LSTM',
  tagline: 'Read a sequence one step at a time, carrying a running summary forward. Simple, and the reason attention was invented.',

  mechanism: [
    {
      h: 'A loop with a memory',
      p: [
        'A recurrent neural network (RNN) processes a sequence one element at a time. It keeps a vector called the hidden state. At each step it combines the previous hidden state with the current input, passes the result through tanh, and that becomes the new hidden state.',
        'The same weights are used at every step, so the network can handle sequences of any length with a fixed number of parameters. The hidden state is the network\'s only memory of everything it has read so far.',
      ],
      formula: 'hₜ = tanh( W_h · hₜ₋₁ + W_x · xₜ + b )',
    },
    {
      h: 'Backpropagation through time',
      p: [
        'To train an RNN, the loop is unrolled into a chain with one copy of the layer per time step, and ordinary backpropagation is applied along it. This is called backpropagation through time.',
        'Moving the gradient back one step multiplies it by W_h and by the slope of tanh. Over many steps that is the same kind of factor again and again. If it is below 1 the gradient shrinks geometrically and early tokens stop influencing learning (vanishing gradients). If it is above 1 the gradient grows without bound (exploding gradients), which is usually handled by clipping.',
      ],
      formula: '∂h_T/∂hₜ = Π  W_h · tanh′(…)      one factor per step between t and T',
    },
    {
      h: 'LSTM: a gated cell state',
      p: [
        'The long short-term memory network (LSTM, 1997) adds a second state, the cell state c, that is changed only by a multiplication and an addition. A forget gate f (added to the design in 2000) decides how much of the old cell state to keep; an input gate i decides how much of a new candidate g to write; an output gate o decides how much of the cell to reveal as the hidden state.',
        'Each gate is a sigmoid of the current input and previous hidden state, so its values lie between 0 and 1. When the forget gate stays near 1, the cell state, and the gradient flowing back along it, pass almost unchanged across many steps. The GRU is a lighter variant with two gates and no separate cell state.',
      ],
      formula: 'cₜ = fₜ ⊙ cₜ₋₁ + iₜ ⊙ gₜ        hₜ = oₜ ⊙ tanh(cₜ)',
    },
    {
      h: 'Two limits that motivated the transformer',
      p: [
        'Step t cannot be computed until step t − 1 is finished, so an RNN cannot process the positions of a sequence in parallel. On modern hardware that makes training on long sequences slow.',
        'And whatever the model needs to remember from the distant past must be squeezed through one fixed-size state, step after step. Attention removes both limits: every position can look directly at every other, in parallel. RNNs remain in use for streaming, very small devices and some time-series work.',
      ],
    },
  ],

  toolsNote: 'The recurrent layers in every framework run this loop for you, over a whole batch of sequences at once.',
  tools: [
    { name: 'PyTorch nn.RNN / nn.LSTM / nn.GRU', kind: 'framework', note: 'Take a batch of sequences and return the hidden state at every step plus the final state(s). nn.LSTM keeps both h and c and computes the four gate values at each step.' },
    { name: 'Keras LSTM / GRU', kind: 'framework', note: 'The same layers; return_sequences=True returns the state at every step instead of only the last one.' },
    { name: 'cuDNN', kind: 'GPU library', note: 'NVIDIA\'s hand-optimised kernels for RNN, LSTM and GRU. PyTorch and TensorFlow call them when the layer configuration allows, which is where most of the speed comes from.' },
    { name: 'torch.nn.utils.clip_grad_norm_', kind: 'framework', note: 'Rescales the gradient when its norm exceeds a threshold: the standard guard against exploding gradients in recurrent models.' },
    { name: 'GluonTS / NeuralForecast', kind: 'forecasting library', note: 'Time-series toolkits that include recurrent forecasters such as DeepAR, which feeds each time step through an LSTM or GRU.' },
  ],

  pipeline: {
    stages: ['Tokens', 'Embeddings', 'Recurrent layer (step by step)', 'Final / per-step states', 'Output layer', 'Loss'],
    active: 2,
    note: 'In a recurrent model the sequence is consumed in order by one layer applied repeatedly. A transformer replaces this stage with attention over all positions at once.',
  },

  pitfalls: [
    'Expecting a plain RNN to learn long-range dependencies. The gradient linking distant steps usually vanishes first.',
    'Training recurrent models without gradient clipping. One exploding step can ruin the weights.',
    'Thinking an LSTM has unlimited memory. It remembers longer than a plain RNN, but everything still passes through fixed-size states.',
    'Reaching for an RNN by default on text today. For most language tasks transformers train faster and perform better; RNNs are now a niche choice.',
  ],

  takeaways: [
    'An RNN updates one hidden state step by step with the same weights at every step.',
    'Training multiplies gradients by a similar factor at every step, so they vanish or explode over long spans.',
    'An LSTM adds a cell state with forget, input and output gates so information and gradients can persist.',
    'RNNs are sequential and squeeze the past into one state: the two limits the transformer was designed to remove.',
  ],

  sources: [
    { title: 'Hochreiter & Schmidhuber, "Long Short-Term Memory", Neural Computation (1997)', url: 'https://doi.org/10.1162/neco.1997.9.8.1735' },
    { title: 'Olah, "Understanding LSTM Networks" (2015)', url: 'https://colah.github.io/posts/2015-08-Understanding-LSTMs/' },
    { title: 'Stanford CS224n: Natural Language Processing with Deep Learning (language models and RNNs)', url: 'https://web.stanford.edu/class/cs224n/' },
    { title: 'Pascanu, Mikolov & Bengio, "On the difficulty of training recurrent neural networks" (2013)', url: 'https://arxiv.org/abs/1211.5063' },
    { title: 'PyTorch docs: torch.nn.LSTM', url: 'https://pytorch.org/docs/stable/generated/torch.nn.LSTM.html' },
  ],

  build(s) {
    const { u } = s;
    const wh = s.slider('wh', { label: 'Recurrent weight w_h', min: 0.3, max: 1.5, step: 0.1, value: 0.6 });
    const bf = s.slider('bf', { label: 'LSTM forget-gate bias', min: 0, max: 5, step: 0.5, value: 3 });
    const f = (v, d = 2) => v.toFixed(d).replace('-', '−');
    const sup = (n) => String(n).replace(/[-0-9]/g, (ch) => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(ch)]);
    const small = (v) => { if (v >= 0.01) return f(v); if (v >= 0.0001) return v.toFixed(4); const [m, e] = v.toExponential(1).split('e'); return `${m} × 10${sup(Number(e))}`; };

    // ---- plain RNN: h_t = tanh(w_h·h_{t−1} + w_x·x_t)
    const h = [];
    X.forEach((x, t) => h.push(Math.tanh(wh * (t ? h[t - 1] : 0) + WX * x)));
    const fac = u.range(T, (t) => (t === 0 ? 1 : wh * (1 - h[t] ** 2))); // ∂h_t/∂h_{t−1}
    const G = u.range(T, (t) => fac.slice(t + 1).reduce((a, b) => a * b, 1)); // ∂h_T/∂h_t
    // ---- LSTM cell state: c_t = f·c_{t−1} + i_t·g_t
    const fg = sig(bf);
    const ig = X.map((x) => sig(WI * x + BI)), gg = X.map((x) => Math.tanh(WG * x));
    const c = [];
    X.forEach((x, t) => c.push(fg * (t ? c[t - 1] : 0) + ig[t] * gg[t]));
    const GL = u.range(T, (t) => fg ** (T - 1 - t)); // ∂c_T/∂c_t

    // ---- layout: tokens along the bottom, states above them, a chart on top aligned with the columns
    const xs = u.spread(T, 500, 115);
    const head = s.text({ x: 500, y: 34, text: 'a recurrent network reads a sequence one step at a time', size: 19, weight: 600 });
    const toks = TOKENS.map((w, i) => s.token({ text: w, x: xs[i], y: 462, size: 16, tone: i === 0 ? 'amber' : 'ink' }));
    const cells = xs.map((x, i) => s.circle({ x, y: 345, r: 31, label: `h${SUB[i + 1]}`, tone: 'blue', opacity: 0 }));
    const ins = toks.map((t, i) => s.arrow({ from: t, to: cells[i], gap: 4, opacity: 0, progress: 0 }));
    const links = cells.slice(0, -1).map((cl, i) => s.arrow({ from: cl, to: cells[i + 1], tone: 'violet', width: 2.6, gap: 4, opacity: 0, progress: 0 }));
    const calc = s.text({ x: 500, y: 522, text: 'toy input: x = 1 for “cat”, x = 0 for every other token', mono: true, size: 16 });
    const intro = s.text({ x: 500, y: 190, text: 'Text, audio and time series arrive in order.\nAn RNN keeps a running summary, the hidden state,\nand updates it at every step with the same weights.', size: 22, tone: 'muted' });
    const eq = s.code({ x: 500, y: 160, w: 640, size: 15, title: 'recurrent layer', lines: ['h_t = tanh( w_h · h_(t−1) + w_x · x_t + b )', `here: w_h = ${wh}    w_x = ${WX}    b = 0    h_0 = 0`, 'one number per state, so it can be checked by hand', 'the same w_h and w_x at every step'], opacity: 0 });
    const bars = s.bars({ x: 500, y: 168, w: 920, h: 200, values: G, labels: u.range(T, (t) => `t = ${t + 1}`), max: 1, digits: 3, tone: 'rose', title: 'gradient of the last state with respect to each earlier state', opacity: 0 });
    const names = xs.map((x, i) => s.text({ x, y: 300, text: `h${SUB[i + 1]}`, size: 15, weight: 600, tone: 'blue', opacity: 0 }));
    const showCell = (i, v, name) => { cells[i].set({ opacity: 1, label: f(v) }); names[i].set({ opacity: 1, text: `${name}${SUB[i + 1]}` }); };

    s.step('One token at a time', 'A recurrent network reads a sequence in order. This toy sentence needs the first word, “cat”, to be remembered until the end, where the verb “was” has to agree with it.', () => {});

    s.step('A hidden state', `The network keeps one running summary, the hidden state h. After the first token: h₁ = tanh(w_x·x₁) = tanh(${WX} × 1) = ${f(h[0])}. Real models use a vector of hundreds of numbers; here it is a single number.`, () => {
      intro.hide(); eq.show();
      showCell(0, h[0], 'h'); cells[0].glow();
      ins[0].set({ opacity: 1, progress: 1 });
      head.set({ text: `h₁ = tanh( w_x · x₁ ) = ${f(h[0])}` });
    });

    s.step('Carry it forward', `At step 2 the new state mixes the old state with the new input: h₂ = tanh(${wh} × ${f(h[0])} + ${WX} × 0) = ${f(h[1])}. The weight w_h = ${wh} on the arrow is the same one every later step will use.`, () => {
      cells[0].glow(false);
      showCell(1, h[1], 'h'); cells[1].glow();
      ins[1].set({ opacity: 1, progress: 1 });
      links[0].set({ opacity: 1, progress: 1, label: `×${wh}` });
      head.set({ text: `h₂ = tanh( w_h · h₁ + w_x · x₂ ) = ${f(h[1])}` });
    });

    s.step('Unrolled through time', `Repeat for every token. Drawn out like this, the loop is a chain with one copy of the layer per step. By the last step the trace of “cat” in the state is ${small(h[T - 1])}${h[T - 1] < 0.2 ? ': it has mostly faded' : ''}.`, () => {
      cells[1].glow(false);
      h.forEach((v, i) => showCell(i, v, 'h'));
      ins.forEach((a) => a.set({ opacity: 1, progress: 1 }));
      links.forEach((a) => a.set({ opacity: 1, progress: 1, label: '' }));
      head.set({ text: 'hₜ = tanh( w_h · hₜ₋₁ + w_x · xₜ )   at every step, same weights' });
      calc.set({ text: `h = (${h.map((v) => f(v)).join(', ')})` });
    });

    s.step('Backpropagation through time', `Training sends the gradient back along the chain, from the last state towards the first. The bars show how much of it arrives at each step: ${small(G[0])} reaches the state that saw “cat”.`, () => {
      eq.hide(); bars.show();
      links.forEach((a) => a.set({ tone: 'rose' }));
      cells[0].glow();
      head.set({ text: 'training unrolls the loop and backpropagates through every step' });
      calc.set({ text: `∂h${SUB[T]}/∂h₁ = ${small(G[0])}` });
    });

    s.step('The same factor, repeatedly', `Each step back multiplies the gradient by w_h × (1 − h²), the tanh slope: here ${fac.slice(1, 4).map((v) => f(v)).join(', ')} and so on. At about ${f(fac[T - 1])} per step, 20 steps would leave ${small(fac[T - 1] ** 20)}. This is the vanishing gradient.`, () => {
      links.forEach((a, i) => a.set({ label: `×${f(fac[i + 1])}` }));
      bars.set({ hl: 0, hlTone: 'amber' });
      head.set({ text: '∂h_T/∂hₜ = product of  w_h · (1 − h²)  over the steps in between' });
      calc.set({ text: `${fac.slice(1).map((v) => f(v)).join(' × ')} = ${small(G[0])}` });
    });

    s.step('LSTM: a gated cell state', `An LSTM adds a cell state c that is only scaled and added to. A forget gate f, a number between 0 and 1, scales the old value; an input gate i lets new information in. In this toy f is set by its bias alone: f = σ(${bf}) = ${f(fg)} at every step.`, () => {
      bars.hide();
      eq.set({ opacity: 1, title: 'LSTM cell, one step', lines: ['f, i, o = σ( … )    three gates, each between 0 and 1', 'g = tanh( … )       candidate new content', 'c_t = f · c_(t−1) + i · g     the cell state', 'h_t = o · tanh( c_t )         what the rest of the network sees'] });
      cells.forEach((cl, i) => { showCell(i, c[i], 'c'); cl.set({ tone: 'teal', glow: false }); names[i].tone('teal'); });
      links.forEach((a) => a.set({ tone: 'teal', label: `×${f(fg)}` }));
      head.set({ text: 'cₜ = fₜ · cₜ₋₁ + iₜ · gₜ' });
      calc.set({ text: `c₁ = i·g = ${f(ig[0])} × ${f(gg[0])} = ${f(c[0])}     then  cₜ = ${f(fg)} · cₜ₋₁` });
    });

    s.step('The cell state persists', `Going back one step along the cell state multiplies the gradient by f only. With f = ${f(fg)}, ${small(GL[0])} of it reaches the first step, where the plain RNN delivered ${small(G[0])}. ${GL[0] > G[0] ? 'A gate near 1 keeps both memory and gradient alive.' : 'A gate this low forgets as fast as a plain RNN; it must stay near 1 to help.'}`, () => {
      eq.hide();
      bars.set({ opacity: 1, values: GL, tone: 'teal', hl: 0, hlTone: 'amber', title: 'LSTM: gradient of the last cell state with respect to each earlier one' });
      cells[0].glow();
      head.set({ text: `∂c_T/∂cₜ = f × f × … = f^(T−t)        f = ${f(fg)}` });
      calc.set({ text: `c = (${c.map((v) => f(v)).join(', ')})` });
    });

    s.step('Still one step at a time', 'Gates fix the memory, not the order of work. State 8 cannot be computed before state 7, nor 7 before 6. The chart shows the earliest step at which each state is ready: nothing here can run in parallel.', () => {
      cells[0].glow(false);
      bars.set({ values: u.range(T, (t) => t + 1), max: T, digits: 0, tone: 'violet', hl: T - 1, hlTone: 'amber', title: 'earliest computation step at which each state is available' });
      links.forEach((a) => a.set({ tone: 'violet', label: '', flow: true }));
      head.set({ text: 'each state waits for the one before it' });
      calc.set({ text: `${T} tokens → ${T} sequential steps` });
    });

    s.step('One state holds it all', 'Everything the model knows about the earlier tokens must fit in this one fixed-size state. These two limits, no parallelism and a single narrow channel to the past, are what the transformer was designed to remove.', () => {
      links.forEach((a) => a.set({ flow: false }));
      cells.forEach((cl, i) => { if (i < T - 1) cl.dim(); else cl.glow(); });
      bars.set({ values: GL, max: 1, digits: 3, tone: 'teal', hl: 0, hlTone: 'amber', title: 'even with gates, the past reaches the present only through the state' });
      head.set({ text: 'the final state is the only summary of the whole sequence' });
      calc.set({ text: 'RNN: step by step, one state    attention: all positions at once, direct links' });
    });
  },
};
