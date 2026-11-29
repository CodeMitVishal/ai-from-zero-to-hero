// Autoregressive generation with a toy next-token model: a lookup table stands in for the network,
// so every logit, probability and stop condition on screen is computed.
const VOC = ['the', 'cat', 'sat', 'on', 'mat', '.', '<eos>'];
const EOS = '<eos>';
// Logit for "next" given the last token. Anything not listed is 0.
const TABLE = {
  the: { cat: 3.0, mat: 2.6, sat: 0.2, on: 0.1 },
  cat: { sat: 3.2, '.': 1.2, on: 0.8, the: 0.3 },
  sat: { on: 3.4, '.': 1.6, the: 0.6 },
  on: { the: 3.6, mat: 1.0, cat: 0.6 },
  mat: { '.': 3.3, on: 0.9, sat: 0.7 },
  '.': { '<eos>': 3.8, the: 1.4 },
};
// The whole context matters, not just the last token: a noun that was already used scores 1.5 lower each time.
const NOUNS = ['cat', 'mat'];
const model = (tokens) => {
  const last = tokens[tokens.length - 1];
  return VOC.map((w) => (TABLE[last]?.[w] ?? 0) - (NOUNS.includes(w) ? 1.5 * tokens.filter((t) => t === w).length : 0));
};
const TRAIN = ['the', 'cat', 'sat', 'on', 'the', 'mat', '.'];
const PROMPTS = ['the cat', 'the', 'on'];

export default {
  id: 'autoregressive-generation',
  title: 'Autoregressive generation',
  tagline: 'An LLM writes by predicting one token, appending it to its own input and running again, until something tells it to stop.',

  mechanism: [
    {
      h: 'A model predicts one token',
      p: [
        'A decoder-only language model is a function from a token sequence to a set of scores, one per vocabulary entry, for the token that should come next. It produces these scores at every position, but when generating only the scores at the last position are used.',
        'The raw scores are called logits. Softmax converts them into a probability distribution, and one token is chosen from it.',
      ],
      formula: 'p( next token | all tokens so far ) = softmax( logits at the last position )',
    },
    {
      h: 'The loop',
      p: [
        'To produce text, the chosen token is appended to the sequence and the model is run again on the longer sequence. Each new token becomes part of the input for all later ones, which is what "autoregressive" means. One forward pass yields exactly one token.',
        'The loop ends for one of three reasons: the model produces a special end-of-sequence token, the output contains a stop string supplied by the caller, or a maximum token count is reached. APIs report which one occurred.',
      ],
      formula: 'repeat:  logits = model(tokens)[last]  →  next = choose(softmax(logits))  →  tokens.append(next)',
    },
    {
      h: 'Training is not a loop',
      p: [
        'During training the correct continuation is already known, so the whole text is processed in one pass. A causal mask stops each position from seeing later tokens, and every position predicts its own next token in parallel. Feeding the true previous tokens instead of the model\'s own guesses is called teacher forcing.',
        'The loss is the cross-entropy between each predicted distribution and the true next token, averaged over positions: the mean of −ln p(correct token).',
      ],
      formula: 'loss = − (1/n) · Σ ln p( token_{i+1} | token_1 … token_i )',
    },
    {
      h: 'What follows from one token at a time',
      p: [
        'Output tokens are produced sequentially, so response time grows with the length of the answer; reading a long prompt is comparatively fast because its tokens are processed in parallel. Streaming simply shows each token as soon as the loop produces it.',
        'The model itself holds no state between requests. A chat application sends the full conversation every turn. Visible reasoning, tool calls and structured output are all ordinary generated tokens from this same loop.',
      ],
    },
  ],

  toolsNote: 'Every inference stack implements this loop. They differ in how they batch requests, cache work between steps and expose the stop conditions.',
  tools: [
    { name: 'Hugging Face generate()', kind: 'library', note: 'Runs the loop for any causal model: forward pass, logits processors, token choice, append. max_new_tokens, eos_token_id and stopping criteria define when it ends.' },
    { name: 'nanoGPT generate', kind: 'teaching code', note: 'About ten lines that show the loop bare: crop the context, call the model, take logits[:, -1, :], softmax, sample, concatenate.' },
    { name: 'llama.cpp', kind: 'runtime', note: 'Runs the same loop on CPUs and consumer GPUs with quantised weights, evaluating one new token per step and reusing cached work from earlier steps.' },
    { name: 'vLLM', kind: 'server', note: 'Serves many users at once by continuous batching: at every step of the loop it advances all active sequences together and admits new requests as others finish.' },
    { name: 'Provider APIs', kind: 'API', note: 'Hosted chat endpoints run the loop server-side and can stream each token over server-sent events. The response carries a stop reason, such as end of turn, max tokens or stop sequence, and separate input and output token counts.' },
  ],

  pipeline: {
    stages: ['Prompt tokens', 'Forward pass', 'Logits at last position', 'Choose a token', 'Append', 'Stop check', 'Detokenise + stream'],
    active: 4,
    note: 'Everything from the forward pass to the stop check repeats once per output token. Appending the chosen token to the input is the step that closes the loop.',
  },

  pitfalls: [
    'The model does not plan a sentence and then write it down. Each token is chosen with only the tokens before it fixed; an early choice cannot be taken back.',
    'There is no memory between API calls. If earlier turns are not in the request, the model has never seen them.',
    'Hitting the token limit is not an error; the text is simply cut off. Check the stop reason before treating a response as complete.',
    'Reasoning or "thinking" output is produced by the same loop before the final answer, and it counts as output tokens for latency and billing.',
    'Latency is dominated by the number of output tokens, since they are sequential. Asking for a shorter answer is often the cheapest speed-up.',
  ],

  takeaways: [
    'Generation is a loop: run the model, read the last position, choose a token, append it, repeat.',
    'One forward pass produces one token, and every token depends on all the tokens before it.',
    'The loop stops on an end-of-sequence token, a stop string or a token limit.',
    'Training predicts every position in one parallel pass; generation is sequential, so output length drives latency.',
  ],

  sources: [
    { title: 'Vaswani et al., "Attention Is All You Need" (2017), section 3: the decoder is auto-regressive', url: 'https://arxiv.org/abs/1706.03762' },
    { title: 'Andrej Karpathy, "Let\'s build GPT: from scratch, in code, spelled out" (Neural Networks: Zero to Hero)', url: 'https://karpathy.ai/zero-to-hero.html' },
    { title: 'Hugging Face Transformers docs: Generation strategies', url: 'https://huggingface.co/docs/transformers/generation_strategies' },
    { title: 'karpathy/nanoGPT: model.py (generate)', url: 'https://github.com/karpathy/nanoGPT' },
  ],

  build(s) {
    const { u } = s;
    const prompt = s.select('prompt', { label: 'Prompt', options: PROMPTS, value: 'the cat' }).split(' ');
    const maxNew = s.slider('max', { label: 'Max new tokens', min: 3, max: 8, step: 1, value: 8 });

    // ---- run the real loop (greedy)
    const passes = [];
    const tokens = [...prompt];
    let stop = 'max';
    while (passes.length < maxNew) {
      const logits = model(tokens);
      const probs = u.softmax(logits);
      const pick = probs.indexOf(Math.max(...probs));
      passes.push({ n: tokens.length, logits, probs, pick });
      tokens.push(VOC[pick]);
      if (VOC[pick] === EOS) { stop = 'eos'; break; }
    }
    const total = passes.length;
    const P = prompt.length;
    const pc = (v) => `${Math.round(v * 100)}%`;
    const q = (t) => `“${t}”`;

    // training: one parallel pass over a known sentence
    const targets = [...TRAIN.slice(1), EOS];
    const pTrue = TRAIN.map((_, i) => u.softmax(model(TRAIN.slice(0, i + 1)))[VOC.indexOf(targets[i])]);
    const loss = u.mean(pTrue.map((p) => -Math.log(p)));

    // ---- layout: the loop
    const SLOTS = 10, slotX = (i) => 86 + i * 92;
    const seqLabel = s.text({ x: 44, y: 22, anchor: 'start', text: 'tokens so far', size: 15, tone: 'muted' });
    const seq = u.range(SLOTS, (i) => s.token({ text: tokens[i] ?? '', x: slotX(i), y: 60, w: 84, h: 44, radius: 22, size: 17, tone: i < P ? 'blue' : 'amber', opacity: i < P ? 1 : 0 }));
    const modelB = s.box({ x: 150, y: 215, w: 224, h: 96, label: 'Model', sub: 'reads every token so far', tone: 'violet', size: 24 });
    const code = s.code({
      x: 192, y: 412, w: 344, size: 14, title: 'the generation loop',
      lines: ['while True:', '  logits = model(tokens)[-1]', '  probs = softmax(logits)', '  nxt = choose(probs)', '  tokens.append(nxt)', '  if nxt == EOS or n == max: break'],
      opacity: 0,
    });
    const bars = s.bars({ x: 668, y: 322, w: 540, h: 330, horizontal: true, labels: VOC, values: passes[0].logits, max: 4, digits: 1, labelW: 70, tone: 'violet', hlTone: 'amber', title: 'logits at the last position · one score per vocabulary entry', opacity: 0 });
    const aIn = s.arrow({ from: { x: 150, y: 88 }, to: { x: 150, y: 164 }, label: 'all of them', tone: 'blue', width: 3, opacity: 0, progress: 0 });
    const aOut = s.arrow({ from: modelB, to: { x: 392, y: 300 }, fromSide: 'right', tone: 'violet', width: 3, opacity: 0, progress: 0 });
    const aLoop = s.arrow({ from: { x: 668, y: 152 }, to: { x: slotX(P), y: 88 }, label: 'append', tone: 'amber', width: 3, opacity: 0, progress: 0 });
    const counter = s.number({ x: 400, y: 512, anchor: 'start', value: 0, digits: 0, prefix: 'forward passes: ', size: 18, tone: 'ink', opacity: 0 });
    const stopT = s.text({ x: 936, y: 512, anchor: 'end', text: stop === 'eos' ? 'stopped: end-of-sequence token' : `stopped: limit of ${maxNew} new tokens`, size: 18, weight: 700, tone: stop === 'eos' ? 'green' : 'rose', opacity: 0 });
    const big = s.text({ x: 668, y: 300, text: 'tokens in\n↓\none score for every token that could come next', size: 23, tone: 'muted' });
    const loop = [seqLabel, modelB, code, bars, aIn, aOut, aLoop, counter];

    // ---- layout: training view
    const tx = (i) => 200 + i * 100;
    const trT = s.text({ x: 500, y: 40, text: 'training: one pass, every position predicts its own next token', size: 19, tone: 'ink', opacity: 0 });
    const trIn = TRAIN.map((t, i) => s.token({ text: t, x: tx(i), y: 100, w: 84, h: 42, radius: 21, size: 17, tone: 'blue', opacity: 0 }));
    const trArrow = TRAIN.map((_, i) => s.text({ x: tx(i), y: 150, text: '↓', size: 22, tone: 'muted', opacity: 0 }));
    const trOut = targets.map((t, i) => s.token({ text: t, x: tx(i), y: 200, w: 84, h: 42, radius: 21, size: 17, tone: 'green', opacity: 0 }));
    const trBars = s.bars({ x: 500, y: 372, w: 700, h: 240, values: pTrue, labels: targets.map(() => ''), max: 1, tone: 'green', title: 'probability the model gave to the correct next token', opacity: 0 });
    const trLoss = s.text({ x: 500, y: 520, text: `loss = mean of −ln p = ${loss.toFixed(2)}`, size: 20, mono: true, tone: 'rose', opacity: 0 });
    const training = [trT, ...trIn, ...trArrow, ...trOut, trBars, trLoss];

    // ---- layout: stateless calls
    const callY = [130, 250, 370];
    const msgs = ['user 1', 'reply 1', 'user 2', 'reply 2', 'user 3'];
    const calls = [];
    callY.forEach((y, c) => {
      const nIn = 2 * c + 1;
      calls.push(s.text({ x: 44, y, anchor: 'start', text: `call ${c + 1}`, size: 19, mono: true, tone: 'muted', opacity: 0 }));
      for (let i = 0; i < nIn; i++) calls.push(s.box({ x: 196 + i * 128, y, w: 118, h: 54, label: msgs[i], size: 17, tone: i % 2 ? 'ink' : 'blue', opacity: 0 }));
      const ox = 196 + nIn * 128 + 40;
      calls.push(s.arrow({ from: { x: 196 + (nIn - 1) * 128 + 64, y }, to: { x: ox - 64, y }, tone: 'amber', opacity: 0 }));
      calls.push(s.box({ x: ox, y, w: 118, h: 54, label: `reply ${c + 1}`, size: 17, tone: 'amber', opacity: 0 }));
    });
    const callT = s.text({ x: 500, y: 476, text: 'Nothing is remembered between calls.\nEach request carries the whole conversation, and all of it is read again.', size: 21, tone: 'ink', opacity: 0 });
    calls.push(callT);

    const showPass = (k, { kind = 'probs', appended = true } = {}) => {
      const ps = passes[k];
      bars.set(kind === 'logits'
        ? { values: ps.logits, max: 4, digits: 1, hl: -1, title: 'logits at the last position · one score per vocabulary entry' }
        : { values: ps.probs, max: 1, digits: 2, hl: appended ? ps.pick : -1, title: `probabilities for the token after ${q(tokens[ps.n - 1])}` });
      seq.forEach((t, i) => t.set({ opacity: i < ps.n + (appended ? 1 : 0) ? 1 : 0 }));
      aLoop.set({ to: { x: slotX(Math.min(ps.n, SLOTS - 1)), y: 88 }, opacity: appended ? 1 : 0, progress: appended ? 1 : 0 });
      counter.set({ value: k + 1 });
    };
    const p0 = passes[0], p1 = passes[1];
    const top0 = p0.logits.indexOf(Math.max(...p0.logits));

    s.step('Tokens in, scores out', `A language model is a function: a token sequence goes in, a score for every possible next token comes out. Here a small lookup table stands in for the network, with a vocabulary of ${VOC.length} tokens.`, () => {
      modelB.glow();
    });

    s.step('Feed the whole sequence', `Every token so far, ${P} at this point, goes through the model in one forward pass. Inside, attention lets the last position gather information from all the earlier ones.`, () => {
      big.hide();
      modelB.glow(false);
      aIn.set({ opacity: 1, progress: 1, flow: true });
      code.set({ opacity: 1, hl: [1] });
      counter.set({ opacity: 1, value: 1 });
    });

    s.step('Read the last position', `The output at the last position holds a raw score, a logit, for each token that could come next. Logits can be any real number; higher means more likely. ${q(VOC[top0])} scores highest at ${p0.logits[top0].toFixed(1)}.`, () => {
      aIn.set({ flow: false });
      aOut.set({ opacity: 1, progress: 1 });
      showPass(0, { kind: 'logits', appended: false });
      bars.set({ opacity: 1, hl: top0 });
    });

    s.step('Softmax into probabilities', `Softmax turns the logits into positive numbers that sum to 1: a probability for every token in the vocabulary. ${q(VOC[p0.pick])} gets ${pc(p0.probs[p0.pick])}.`, () => {
      showPass(0, { appended: false });
      bars.set({ hl: p0.pick });
      code.set({ hl: [2] });
    });

    s.step('Choose one and append', `One token is picked from the distribution. Here it is always the most likely one, called greedy decoding; the next lesson covers sampling. ${q(VOC[p0.pick])} is appended to the sequence.`, () => {
      showPass(0);
      seq[p0.n].pulse();
      code.set({ hl: [3, 4] });
    });

    s.step('Go round again', `The longer sequence, now ${p1.n} tokens, goes through the model again from the start. The new distribution puts ${pc(p1.probs[p1.pick])} on ${q(VOC[p1.pick])}, which is appended in turn. One forward pass buys exactly one token.`, () => {
      showPass(1);
      seq[p1.n].pulse();
      aIn.set({ flow: true });
      code.set({ hl: [1, 2, 3, 4] });
    });

    s.step('Keep looping', `The loop ran ${total} times for ${total} new tokens: ${tokens.slice(P).map(q).join(' ')}. Output is produced strictly one token at a time, so a long answer takes proportionally longer than a short one.`, () => {
      showPass(total - 1);
      aIn.set({ flow: false });
    });

    s.step('Knowing when to stop', stop === 'eos'
      ? 'Generation ends when the model itself produces the end-of-sequence token, as it did here, when a stop string appears in the output, or when the token limit is reached. The API response says which.'
      : `The limit of ${maxNew} new tokens was reached before the model produced its end-of-sequence token, so the text is cut off mid-sentence. APIs report this with a "length" or "max tokens" stop reason.`, () => {
      code.set({ hl: [5] });
      stopT.show().pulse();
      seq[P + total - 1].tone(stop === 'eos' ? 'green' : 'rose').glow();
    });

    s.step('Training is parallel', `Training does not loop. A known text goes in once, a causal mask hides the future, and every position predicts its own next token at the same time. The loss is the mean of −ln p(correct token): ${loss.toFixed(2)} here.`, () => {
      s.hide(loop, seq, stopT);
      s.show(training);
    });

    s.step('No memory between calls', 'The model keeps nothing from one API call to the next. A chat works by sending the entire conversation again on every turn, so the input grows with each message and all of it is processed again.', () => {
      s.hide(training);
      s.show(calls);
    });

    s.step('One token at a time', 'Generation is a loop around a pure function: run the model, read the last position, pick a token, append it, check for a stop. Answers, visible reasoning and tool calls are all written this way.', () => {
      s.hide(calls);
      s.show(loop, stopT);
      seq.forEach((t, i) => t.set({ opacity: i < P + total ? 1 : 0 }));
      code.set({ hl: [1, 2, 3, 4, 5] });
      aLoop.set({ flow: true });
    });
  },
};
