// Three training stages run on one toy "model": the logits of four possible
// continuations of a prompt. Each stage applies its real loss and gradient.
const OPTIONS = ['another question', 'forum sign-off', 'helpful answer', 'curt answer'];
// How text on the web tends to continue after a question (the toy corpus statistics).
const CORPUS = [0.5, 0.28, 0.14, 0.08];
const HELP = 2, CURT = 3;
const LR = 1, LR_PREF = 0.1, BETA = 1;

export default {
  id: 'pretraining-to-posttraining',
  title: 'How LLMs are trained',
  tagline: 'Pretraining, supervised fine-tuning and preference alignment: three stages, three kinds of data, one set of weights.',

  mechanism: [
    {
      h: 'Stage 1: pretraining',
      p: [
        'Pretraining takes a very large body of raw text and asks one question over and over: given the tokens so far, what is the next token? The answer is already in the text, so no human labelling is needed. This is called self-supervised learning.',
        'The loss is cross-entropy: the negative log of the probability the model gave to the token that really came next. Minimising it pushes the model\'s distribution towards the statistics of the corpus. The result is a base model. It continues documents; it does not follow instructions.',
      ],
      formula: 'L = − Σₜ log p(tokenₜ | tokens before t)',
    },
    {
      h: 'Stage 2: supervised fine-tuning',
      p: [
        'Supervised fine-tuning (SFT) continues training with the same next-token loss on a much smaller, curated dataset of conversations: an instruction and a good response, written out through the model\'s chat template with its special role tokens.',
        'The model learns the turn format: when a user turn ends, write an assistant reply and then stop. It imitates whatever the demonstrations contain, including their flaws, because the loss only rewards copying them.',
      ],
    },
    {
      h: 'Stage 3: preference alignment',
      p: [
        'For many prompts there is no single correct reply, but people can say which of two replies is better. RLHF uses those judgements in three steps: collect human rankings of model outputs, train a reward model to predict them, then optimise the LLM against the reward model with a reinforcement learning algorithm, usually PPO.',
        'DPO (direct preference optimisation) skips the reward model. Its loss works on (prompt, chosen, rejected) triples and raises the log-probability of the chosen reply relative to the rejected one, measured against a frozen reference copy of the model so that it does not drift far.',
        'Reasoning models add a further stage of reinforcement learning on tasks whose answers can be checked automatically.',
      ],
      formula: 'L_DPO = − log σ( β·[ (log π(y⁺) − log π_ref(y⁺)) − (log π(y⁻) − log π_ref(y⁻)) ] )',
    },
    {
      h: 'What the toy on stage computes',
      p: [
        'The animation treats the logits of four possible continuations as the trainable parameters. Stages 1 and 2 take gradient steps on cross-entropy, z ← z − η·(p − q), where q is the target distribution of that stage\'s data. Stage 3 takes gradient steps on the DPO loss above.',
        'A real model has billions of weights and a vocabulary of tens to hundreds of thousands of tokens, but each stage does what you see here: a different dataset and objective move the same weights.',
      ],
    },
  ],

  toolsNote: 'Pretraining needs a data centre. Stages 2 and 3 are within reach of a single GPU, and these are the libraries that run them.',
  tools: [
    { name: 'Hugging Face TRL', kind: 'library', note: 'SFTTrainer renders conversations through the chat template and minimises next-token loss; DPOTrainer implements the DPO loss on chosen and rejected pairs with a frozen reference model.' },
    { name: 'Unsloth', kind: 'library', note: 'Fine-tuning with patched, memory-efficient model code, usually combined with LoRA adapters so only a small part of the model is trained.' },
    { name: 'Axolotl', kind: 'tool', note: 'Describes a fine-tuning run (base model, dataset, chat template, adapter settings) in one YAML file and runs it on top of the Hugging Face stack.' },
    { name: 'Provider fine-tuning APIs', kind: 'service', note: 'You upload example conversations; the provider runs supervised fine-tuning on its own hardware and serves the resulting weights.' },
    { name: 'Argilla', kind: 'annotation', note: 'A labelling interface for collecting the human rankings and chosen or rejected pairs that preference alignment needs.' },
  ],

  pipeline: {
    stages: ['Collect text', 'Pretrain (next token)', 'Supervised fine-tuning', 'Preference alignment', 'Evaluate', 'Deploy'],
    active: 3,
    note: 'Post-training is the name for everything after pretraining. It is what turns a text-continuation engine into the assistant you call through an API.',
  },

  pitfalls: [
    'A deployed model does not learn from your conversations. Its weights are fixed at inference time; apparent memory is the application re-sending earlier text.',
    'Prompting and retrieval change the input, not the weights. Only the three training stages change what the model is.',
    'In course syllabuses "alignment" or "post-training" means SFT, RLHF and DPO. That is narrower than the way the word is used in AI safety.',
    'Fine-tuning copies its data. Inconsistent or low-quality demonstrations produce a model that is inconsistent in the same ways.',
  ],

  takeaways: [
    'Pretraining: self-supervised next-token prediction on raw text gives a base model that continues documents.',
    'Supervised fine-tuning: the same loss on templated conversations gives a model that answers in turns.',
    'Preference alignment: RLHF or DPO uses comparisons between replies to shift the model towards the ones people prefer.',
    'All three stages change the weights. Nothing you do at inference time does.',
  ],

  sources: [
    { title: 'Stanford CS224N: lectures on pretraining and post-training (SFT, RLHF, DPO)', url: 'https://web.stanford.edu/class/cs224n/' },
    { title: 'Stanford CS336: Language Modeling from Scratch (alignment lectures)', url: 'https://cs336.stanford.edu/spring2025/' },
    { title: 'Ouyang et al., "Training language models to follow instructions with human feedback" (2022)', url: 'https://arxiv.org/abs/2203.02155' },
    { title: 'Rafailov et al., "Direct Preference Optimization" (2023)', url: 'https://arxiv.org/abs/2305.18290' },
  ],

  build(s) {
    const { u } = s;
    const curtPct = s.slider('curt', { label: 'Curt replies in the fine-tuning data (%)', min: 0, max: 60, step: 10, value: 40 });
    const n = s.slider('steps', { label: 'Gradient steps per stage', min: 5, max: 40, step: 5, value: 25 });
    const c = curtPct / 100;
    const DEMO = [0.02, 0.02, 0.96 - c, c]; // what the fine-tuning conversations demonstrate

    // ---- the real arithmetic
    const xent = (q, p) => -u.sum(q.map((qi, i) => (qi ? qi * Math.log(p[i]) : 0)));
    const fit = (z0, q) => {
      let z = z0.slice();
      const losses = [xent(q, u.softmax(z))];
      for (let i = 0; i < n; i++) {
        const p = u.softmax(z);
        z = z.map((v, j) => v - LR * (p[j] - q[j]));
        losses.push(xent(q, u.softmax(z)));
      }
      return { z, losses };
    };
    const logp = (z) => u.softmax(z).map(Math.log);
    const prefer = (zRef) => {
      const ref = logp(zRef);
      const z = zRef.slice();
      const margin = () => { const lp = logp(z); return BETA * ((lp[HELP] - ref[HELP]) - (lp[CURT] - ref[CURT])); };
      const losses = [-Math.log(u.sigmoid(margin()))];
      for (let i = 0; i < n; i++) {
        const g = BETA * (1 - u.sigmoid(margin()));
        z[HELP] += LR_PREF * g;
        z[CURT] -= LR_PREF * g;
        losses.push(-Math.log(u.sigmoid(margin())));
      }
      return { z, losses };
    };
    const st1 = fit([0, 0, 0, 0], CORPUS);
    const st2 = fit(st1.z, DEMO);
    const st3 = prefer(st2.z);
    const p0 = u.softmax([0, 0, 0, 0]), p1 = u.softmax(st1.z), p2 = u.softmax(st2.z), p3 = u.softmax(st3.z);
    const f2 = (v) => v.toFixed(2);
    const pct = (v) => `${Math.round(v * 100)}%`;
    const yMax = Math.max(...st1.losses, ...st2.losses, ...st3.losses) * 1.12;
    const curve = (losses, k, tone, opacity) => ({ points: losses.map((l, i) => [k * n + i, l]), tone, width: 3, opacity });

    // ---- layout
    const stages = [
      s.box({ x: 165, y: 56, w: 270, h: 72, label: '1 · Pretraining', sub: 'raw text · predict the next token', tone: 'ink', variant: 'outline' }),
      s.box({ x: 500, y: 56, w: 270, h: 72, label: '2 · Supervised fine-tuning', sub: 'conversations · imitate the reply', tone: 'ink', variant: 'outline' }),
      s.box({ x: 835, y: 56, w: 270, h: 72, label: '3 · Preference alignment', sub: 'pairs · prefer the better reply', tone: 'ink', variant: 'outline' }),
    ];
    s.arrow({ from: stages[0], to: stages[1] });
    s.arrow({ from: stages[1], to: stages[2] });
    s.text({ x: 32, y: 138, anchor: 'start', text: 'Prompt:  “How do I reset my password?”', size: 18, weight: 600 });
    const bars = s.bars({
      x: 262, y: 324, w: 464, h: 300, horizontal: true, labels: OPTIONS, values: p0, max: 1, labelW: 150,
      title: 'random weights · what it writes next', tone: 'muted',
    });
    const lossText = s.text({ x: 32, y: 512, anchor: 'start', mono: true, size: 15, tone: 'muted', text: 'no training yet: every continuation gets 1/4' });
    const code = s.code({ x: 742, y: 216, w: 456, title: 'training example', lines: ['', '', '', '', ''], opacity: 0 });
    const plot = s.plot({
      x: 742, y: 424, w: 456, h: 228, xRange: [0, 3 * n], yRange: [0, yMax], xLabel: 'gradient step', title: 'loss of the current stage',
      series: [curve(st1.losses, 0, 'blue', 0), curve(st2.losses, 1, 'teal', 0), curve(st3.losses, 2, 'violet', 0)],
      opacity: 0,
    });
    const summary = s.text({
      x: 524, y: 214, anchor: 'start', size: 18, opacity: 0,
      text: 'Pretraining: how language and the world work\nFine-tuning: the shape of a helpful turn\nPreferences: which reply is the better one',
    });
    const intro = s.text({
      x: 742, y: 320, size: 20, tone: 'muted',
      text: 'One prompt, four ways to continue it.\nWatch the probabilities move\nas each stage trains the weights.',
    });
    const showCurves = (k) => plot.set({ opacity: 1, series: [curve(st1.losses, 0, 'blue', k >= 1 ? 1 : 0), curve(st2.losses, 1, 'teal', k >= 2 ? 1 : 0), curve(st3.losses, 2, 'violet', k >= 3 ? 1 : 0)] });
    const activate = (k, tone) => stages.forEach((b, i) => { if (i === k) b.set({ tone, variant: 'soft', glow: true }); else b.glow(false); });

    s.step('A network that knows nothing', 'Training starts from random weights. Asked to continue this prompt, the model gives each of four possible continuations the same probability, 0.25. Three stages of training will change that.', () => {});

    s.step('Stage 1: read raw text', 'Pretraining uses plain text with no human labels. The label is simply the next token of the document, so any text is training data. This is self-supervised learning.', () => {
      activate(0, 'blue');
      intro.hide();
      code.set({ opacity: 1, title: 'training example · a web page', hl: [4], lines: ['Account FAQ', 'How do I reset my password?', 'How do I change my email address?', 'How do I delete my account?', '# label = the next token, taken from the text'] });
      lossText.set({ text: 'loss = − log p(the token that really came next)' });
    });

    s.step('Predict the next token', `Each gradient step lowers the cross-entropy between the model's guess and what the text really said. After ${n} steps the loss fell from ${f2(st1.losses[0])} to ${f2(st1.losses[n])} and the model mirrors the corpus.`, () => {
      bars.set({ values: p1, tone: 'blue', title: 'base model · what it writes next' });
      showCurves(1);
    });

    s.step('A base model continues text', `It does not answer. It writes what usually follows a question on a web page: another question (${f2(p1[0])}) or a forum sign-off (${f2(p1[1])}). A helpful answer gets only ${f2(p1[HELP])}.`, () => {
      bars.set({ hl: 0 });
      stages[0].glow(false);
    });

    s.step('Stage 2: show it conversations', 'Supervised fine-tuning continues with the same next-token loss on a small, curated set of conversations, written through a chat template with role markers. The data now demonstrates replying.', () => {
      activate(1, 'teal');
      bars.set({ hl: -1 });
      code.set({ title: 'training example · a templated conversation', hl: [1, 2], lines: ['<|user|> How do I reset my password?', '<|assistant|> Click "Forgot password" on the', '  sign-in page, then follow the email link.', '<|end|>', '# label = the demonstrated reply'] });
      lossText.set({ text: 'loss = − log p(next token of the demonstrated reply)' });
    });

    s.step('Imitate the demonstrations', `After ${n} more steps, some kind of answer gets ${pct(p2[HELP] + p2[CURT])} of the probability: the model now takes turns. ${curtPct ? `But it copies its data: ${curtPct}% of the demonstrations were curt, and “curt answer” gets ${f2(p2[CURT])}.` : `It copies its data: no demonstration was curt, so “curt answer” gets only ${f2(p2[CURT])}.`}`, () => {
      bars.set({ values: p2, tone: 'teal', title: 'fine-tuned model · what it writes next', hl: CURT, hlTone: 'rose' });
      showCurves(2);
    });

    s.step('Stage 3: compare two replies', 'Preference data holds no single right answer, only a judgement: for this prompt, one reply is better than another. The loss must raise the chosen reply and lower the rejected one.', () => {
      activate(2, 'violet');
      bars.set({ hl: [HELP, CURT], hlTone: 'amber' });
      code.set({ title: 'training example · a preference pair', hl: [1, 2], lines: ['prompt:   How do I reset my password?', 'chosen:   Click "Forgot password" on the ...', 'rejected: Read the manual.', '', '# label = which of the two a person preferred'] });
      lossText.set({ text: 'loss = − log σ( gain of chosen − gain of rejected )' });
    });

    s.step('Shift towards the preferred', `DPO raises log p(chosen) − log p(rejected) relative to a frozen copy of the model. In ${n} steps “helpful answer” moves from ${f2(p2[HELP])} to ${f2(p3[HELP])} and “curt answer” from ${f2(p2[CURT])} to ${f2(p3[CURT])}.`, () => {
      bars.set({ values: p3, tone: 'violet', title: 'aligned model · what it writes next', hl: HELP, hlTone: 'green' });
      showCurves(3);
    });

    s.step('RLHF: the older route', 'RLHF reaches the same goal with more machinery: people rank replies, a reward model learns to predict the rankings, and reinforcement learning tunes the LLM to score highly. DPO removes the reward model.', () => {
      code.set({ title: 'RLHF in three steps', hl: [1], lines: ['1. people rank several sampled replies', '2. a reward model learns to predict the ranking', '3. RL (usually PPO) updates the LLM so its', '   replies earn a higher predicted reward', '# DPO: skip step 2, learn from pairs directly'] });
      lossText.set({ text: 'RLHF: maximise the reward model\'s score' });
    });

    s.step('Three stages, one set of weights', 'Every stage changed the same weights with different data and a different objective. Prompts and retrieved documents never do, and a deployed model does not learn from your chats.', () => {
      code.hide();
      summary.show();
      stages[0].set({ glow: true }); stages[1].set({ glow: true }); stages[2].set({ glow: true });
      lossText.set({ text: `helpful answer: ${f2(p0[HELP])} → ${f2(p1[HELP])} → ${f2(p2[HELP])} → ${f2(p3[HELP])}` });
    });
  },
};
