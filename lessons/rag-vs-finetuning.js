// Prompt, RAG or fine-tune: an invented eval set of 20 questions, diagnosed and then
// fixed one lever at a time. The counts are an example; the method is the lesson.
const SCENARIOS = {
  'mostly missing knowledge': { unclear: 2, behaviour: 3, knowledge: 10 },
  'mostly wrong behaviour': { unclear: 2, behaviour: 10, knowledge: 3 },
  'a mix of both': { unclear: 2, behaviour: 6, knowledge: 7 },
};
const TOTAL = 20;
const LEVERS = ['baseline', 'prompt', 'few-shot', 'RAG', 'fine-tune'];
const CAUSE = {
  unclear: { tone: 'amber', word: 'unclear', name: 'unclear instruction', fix: 'a clearer prompt' },
  behaviour: { tone: 'violet', word: 'behaviour', name: 'wrong behaviour', fix: 'few-shot examples, then fine-tuning' },
  knowledge: { tone: 'blue', word: 'facts', name: 'missing knowledge', fix: 'retrieval (RAG) or tools' },
};

// Build the 20 cases. `fixedAt` is the lever (index into LEVERS) that makes the case pass;
// 0 = passes from the start, null = still failing at the end.
function makeCases(mix, rand) {
  const cases = [];
  const fewShot = Math.ceil(mix.behaviour / 3);       // behaviour failures an example in the prompt can fix
  const stubborn = Math.floor(mix.behaviour / 6);     // behaviour failures that survive fine-tuning
  const missed = Math.floor(mix.knowledge / 5);       // knowledge failures where retrieval finds the wrong chunk
  for (let i = 0; i < mix.unclear; i++) cases.push({ cause: 'unclear', fixedAt: 1 });
  for (let i = 0; i < mix.behaviour; i++) cases.push({ cause: 'behaviour', fixedAt: i < fewShot ? 2 : i < mix.behaviour - stubborn ? 4 : null });
  for (let i = 0; i < mix.knowledge; i++) cases.push({ cause: 'knowledge', fixedAt: i < mix.knowledge - missed ? 3 : null });
  while (cases.length < TOTAL) cases.push({ cause: null, fixedAt: 0 });
  for (let i = cases.length - 1; i > 0; i--) { // seeded shuffle so the grid looks like a real test run
    const j = Math.floor(rand() * (i + 1));
    [cases[i], cases[j]] = [cases[j], cases[i]];
  }
  return cases;
}

export default {
  id: 'rag-vs-finetuning',
  title: 'Prompt, RAG or fine-tune?',
  tagline: 'Find out why the model fails before choosing a fix: missing knowledge and wrong behaviour need different levers.',

  mechanism: [
    {
      h: 'Diagnose before you choose',
      p: [
        'When a model gives bad answers, the failure is almost always one of three kinds. The task was not stated clearly. The model lacks information: private, recent or per-user facts that were never in its training data. Or the model has the information but behaves wrongly: wrong format, wrong tone, wrong style for the domain.',
        'These need different fixes, and you can only tell them apart by reading failures. So the first step is an evaluation set: a fixed list of realistic inputs with known good answers, run after every change.',
      ],
    },
    {
      h: 'What each lever changes',
      p: [
        'A clearer prompt and few-shot examples change the instructions the model reads on each request. Retrieval-augmented generation (RAG) and tools change the facts it reads: a search step or an API call puts the relevant text into the context window. In all of these the weights are untouched, so a change takes effect immediately and is easy to undo.',
        'Fine-tuning continues training on examples of the desired output, so the weights themselves change. It is the lever for behaviour: a consistent format or voice, or a narrow task that a small, cheap model should do well.',
      ],
      formula: 'prompt, few-shot, RAG: change the context     fine-tuning: changes the weights',
    },
    {
      h: 'Why facts belong in the context',
      p: [
        'Fine-tuning is a poor way to add facts. A fact baked into weights cannot be updated without retraining, cannot be cited, cannot be hidden from users who are not allowed to see it, and is recalled unreliably. A fact held in a document can be re-indexed in minutes, quoted with its source, and filtered per user at query time.',
        'The reverse also holds: retrieval does not change behaviour. If answers are in the wrong format with the right document in the prompt, more retrieval will not help.',
      ],
    },
    {
      h: 'Escalate, measure, combine',
      p: [
        'The usual order runs from cheapest to most expensive: clear prompt, few-shot examples, RAG or tools, then fine-tuning, re-running the same eval set after each step. Fine-tuning comes last because it adds lasting work: curating training data, and retraining when the base model is replaced.',
        'The levers are not rivals. A fine-tuned model can still use retrieval, and usually should.',
      ],
    },
  ],

  toolsNote: 'Three families of tools: ones that put facts into the context, ones that change weights, and ones that tell you which of the two helped.',
  tools: [
    { name: 'Provider fine-tuning APIs', kind: 'hosted service', note: 'You upload example conversations in the desired style; the provider continues training a base model on them and returns a private model you call like any other.' },
    { name: 'Hugging Face PEFT · TRL', kind: 'library', note: 'PEFT trains small adapter matrices (LoRA) instead of all the weights; TRL supplies the supervised fine-tuning loop for open-weight models.' },
    { name: 'Unsloth', kind: 'library', note: 'A wrapper for LoRA-style fine-tuning of open models that reduces memory use, so training fits on a single modest GPU.' },
    { name: 'LlamaIndex · LangChain', kind: 'framework', note: 'The retrieval side: loaders, chunkers, retrievers and prompt assembly that place the relevant text in the context at request time.' },
    { name: 'promptfoo · Braintrust', kind: 'evaluation', note: 'Run one eval set against several prompts, pipelines or models and compare the scores side by side, which is how you learn which lever actually helped.' },
  ],

  pipeline: {
    stages: ['Frame the task', 'Build an eval set', 'Diagnose failures', 'Choose a lever', 'Re-run evals', 'Ship and monitor'],
    active: 3,
    note: 'This is an architecture decision made early and revisited often. It sits between diagnosing failures and building: the eval set comes first, because it is what tells you whether the choice worked.',
  },

  pitfalls: [
    'Fine-tuning to teach facts. They cannot be updated, cited or permission-filtered once they are in the weights, and the model recalls them unreliably.',
    'Expecting RAG to fix behaviour. Retrieval changes what the model knows on this request, not how it writes or reasons.',
    'Skipping the cheap levers. A clearer prompt or a few examples often closes the gap, and takes minutes to try.',
    'Changing things without an eval set. Without a fixed set of test cases you cannot tell which change helped, or whether one quietly made things worse.',
  ],

  takeaways: [
    'Missing knowledge is fixed by putting information in the context: RAG or tools.',
    'Wrong behaviour is fixed by examples: in the prompt first, in the weights (fine-tuning) if that is not enough.',
    'Escalate from cheap to expensive and re-run the same eval set at every step.',
    'The levers combine: a fine-tuned model can still use retrieval.',
  ],

  sources: [
    { title: 'Chip Huyen, "AI Engineering" (2025), ch. 6 "RAG and Agents" and ch. 7 "Finetuning"', url: 'https://github.com/chiphuyen/aie-book' },
    { title: 'Ovadia et al., "Fine-Tuning or Retrieval? Comparing Knowledge Injection in LLMs" (2023)', url: 'https://arxiv.org/abs/2312.05934' },
    { title: 'Lewis et al., "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks" (2020)', url: 'https://arxiv.org/abs/2005.11401' },
    { title: 'roadmap.sh: AI Engineer roadmap (RAG vs fine-tuning)', url: 'https://roadmap.sh/ai-engineer' },
  ],

  build(s) {
    const { u } = s;
    const names = Object.keys(SCENARIOS);
    const which = s.select('mix', { label: 'What the failures turn out to be', options: names, value: names[2] });
    const mix = SCENARIOS[which];
    const cases = makeCases(mix, u.rng(11));

    // ---- the numbers, counted from the cases
    const passAfter = LEVERS.map((_, k) => cases.filter((c) => c.fixedAt !== null && c.fixedAt <= k).length);
    const rate = passAfter.map((n) => (100 * n) / TOTAL);
    const gain = (k) => passAfter[k] - passAfter[k - 1];
    const left = (cause, k) => cases.filter((c) => c.cause === cause && !(c.fixedAt !== null && c.fixedAt <= k)).length;
    const failing = TOTAL - passAfter[0];
    const stillFailing = TOTAL - passAfter[4];
    const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

    // ---- layout
    const ladder = s.tokens(['1 clear prompt', '2 few-shot examples', '3 RAG or tools', '4 fine-tuning'], { x: 500, y: 34, gap: 34, size: 15, tone: 'muted' });
    s.text({ x: 242, y: 88, text: 'eval set · 20 questions with known good answers', size: 15, tone: 'muted' });
    const cell = cases.map((c, i) => s.box({ x: 70 + 86 * (i % 5), y: 142 + 62 * Math.floor(i / 5), w: 78, h: 54, label: '?', size: 14, tone: 'ink', radius: 10 }));
    const legendKeys = ['pass', 'unclear', 'behaviour', 'knowledge'];
    const legend = legendKeys.map((k, i) => s.box({ x: 242, y: 404 + 36 * i, w: 420, h: 30, label: '', size: 14, radius: 8, tone: k === 'pass' ? 'green' : CAUSE[k].tone, opacity: 0 }));
    const intro = s.text({ x: 735, y: 250, text: 'Before changing anything,\nmeasure where the model stands.', size: 22, tone: 'muted' });
    const score = s.bars({ x: 735, y: 250, w: 480, h: 330, labels: LEVERS, values: LEVERS.map(() => 0), max: 100, digits: 0, tone: 'green', title: 'eval pass rate, %', opacity: 0 });
    const lever = s.box({ x: 735, y: 482, w: 480, h: 92, label: '', sub: '', size: 20, tone: 'ink', opacity: 0 });
    // comparison table for "why not fine-tune facts in"
    const ROWS = [
      ['facts in the context', 'facts in the weights'],
      ['update: re-index the page', 'update: retrain the model'],
      ['cite: yes, the chunk is known', 'cite: no source to point to'],
      ['permissions: filter per user', 'permissions: everyone gets it'],
      ['recall: reads the text', 'recall: unreliable'],
    ];
    const table = ROWS.flatMap((row, r) => row.map((txt, c) => s.box({
      x: 617 + 240 * c, y: 112 + 62 * r, w: 232, h: r ? 50 : 44, label: txt, size: 14, radius: 10,
      tone: c ? 'violet' : 'blue', variant: r ? 'soft' : 'solid', opacity: 0,
    })));

    // ---- state helpers
    const paint = (k, diagnosed = true) => {
      cases.forEach((c, i) => {
        const passes = c.fixedAt !== null && c.fixedAt <= k;
        if (passes) cell[i].set({ label: 'pass', tone: 'green' });
        else if (!diagnosed) cell[i].set({ label: 'fail', tone: 'rose' });
        else cell[i].set({ label: CAUSE[c.cause].word, tone: CAUSE[c.cause].tone });
      });
      score.set({ opacity: 1, values: rate.map((v, j) => (j <= k ? v : 0)), hl: k });
      legend[0].set({ label: `pass · ${passAfter[k]}` });
      ['unclear', 'behaviour', 'knowledge'].forEach((cause, j) => legend[j + 1].set({ label: `${CAUSE[cause].name} · ${left(cause, k)} failing` }));
    };
    const focus = (k) => ladder.forEach((t, j) => t.set({ tone: j === k - 1 ? 'amber' : j < k - 1 ? 'green' : 'muted', glow: j === k - 1 }));
    const pulseFixed = (k) => cases.forEach((c, i) => { if (c.fixedAt === k) cell[i].pulse(); });

    // ---- steps
    s.step('Start with an eval set', 'Twenty realistic questions with known good answers. Every change will be scored against the same set; without it you cannot tell which change helped. The numbers here are an invented example.', () => {});

    s.step('Run the baseline', `The untouched model with a one-line prompt passes ${passAfter[0]} of ${TOTAL}: ${rate[0].toFixed(0)}%. That number is the starting point, not a verdict. The ${failing} failures are the useful part.`, () => {
      intro.hide();
      paint(0, false);
    });

    s.step('Diagnose every failure', `Read each failure and name its cause. Here: ${plural(mix.unclear, 'unclear instruction')}, ${mix.behaviour} of wrong behaviour such as format or tone, and ${mix.knowledge} where the model simply lacks the information.`, () => {
      paint(0);
      s.show(legend);
      legend.forEach((l) => l.pulse());
    });

    s.step('Lever 1: a clearer prompt', `State the task, the audience and the output format. The ${plural(gain(1), 'case')} that failed on a vague instruction now pass: ${rate[1].toFixed(0)}%. It costs minutes, so it always comes first.`, () => {
      paint(1); focus(1); pulseFixed(1);
      lever.set({ opacity: 1, label: 'Clear prompt', sub: 'changes the instructions in the context · weights untouched', tone: 'amber' });
    });

    s.step('Lever 2: few-shot examples', `Put a few worked examples of the wanted output in the prompt. That fixes ${gain(2)} of the ${mix.behaviour} behaviour failures, the ones where seeing the pattern is enough: ${rate[2].toFixed(0)}%.`, () => {
      paint(2); focus(2); pulseFixed(2);
      lever.set({ label: 'Few-shot examples', sub: 'shows the wanted pattern in the context · weights untouched', tone: 'violet' });
    });

    s.step('Lever 3: retrieval', `A search step fetches the relevant passages into the prompt. ${gain(3)} of the ${mix.knowledge} knowledge failures now pass: ${rate[3].toFixed(0)}%.${left('knowledge', 3) ? ` ${left('knowledge', 3) === 1 ? 'In the remaining one' : `In the other ${left('knowledge', 3)}`} the search returned the wrong passage: a retrieval bug to debug.` : ''}`, () => {
      paint(3); focus(3); pulseFixed(3);
      lever.set({ label: 'Retrieval (RAG) or tools', sub: 'puts the facts in the context at request time · weights untouched', tone: 'blue' });
    });

    s.step('What retrieval cannot fix', `${plural(left('behaviour', 3), 'case')} still fail${left('behaviour', 3) === 1 ? 's' : ''} with the right facts in the prompt. The answers are wrong in form, not in content. Retrieval changes what the model knows on this request, not how it behaves.`, () => {
      s.spotlight(...cell.filter((_, i) => cases[i].cause === 'behaviour' && !(cases[i].fixedAt !== null && cases[i].fixedAt <= 3)), legend[2], lever);
      lever.set({ label: 'RAG adds knowledge', sub: 'it does not change format, tone or style', tone: 'ink' });
    });

    s.step('Lever 4: fine-tuning', `Continue training the model on examples of the wanted output, so the behaviour lives in the weights. ${plural(gain(4), 'more case')} pass${gain(4) === 1 ? 'es' : ''}: ${rate[4].toFixed(0)}%. It comes last because it adds lasting work: training data, and retraining when the base model changes.`, () => {
      s.spotlight();
      paint(4); focus(4); pulseFixed(4);
      lever.set({ label: 'Fine-tuning', sub: 'trains on examples of the wanted output · weights change', tone: 'violet' });
    });

    s.step('Why not fine-tune the facts in', 'Facts could also be trained into the weights, but they are then hard to change, impossible to cite or to hide from the wrong user, and recalled unreliably. Knowledge belongs in the context; behaviour can live in the weights.', () => {
      score.hide();
      s.show(table);
      focus(0);
      lever.set({ label: 'Facts belong in the context', sub: 'a document can be re-indexed, quoted and access-controlled', tone: 'blue' });
    });

    s.step('Match the lever to the failure', `From ${rate[0].toFixed(0)}% to ${rate[4].toFixed(0)}% by fixing each kind of failure with the lever that fits it${stillFailing ? `; ${plural(stillFailing, 'case')} still fail${stillFailing === 1 ? 's' : ''} and need${stillFailing === 1 ? 's' : ''} debugging` : ''}. The levers combine: a fine-tuned model can still use retrieval.`, () => {
      s.hide(table);
      paint(4);
      score.set({ hl: -1 });
      ladder.forEach((t) => t.set({ tone: 'green', glow: false }));
      legend[0].set({ label: `pass · ${passAfter[4]} of ${TOTAL}` });
      ['unclear', 'behaviour', 'knowledge'].forEach((cause, j) => legend[j + 1].set({ label: `${CAUSE[cause].name} → ${CAUSE[cause].fix}` }));
      legend.forEach((l) => l.pulse());
      lever.set({ label: 'Diagnose, pull one lever, measure', sub: 'cheapest first · same eval set every time', tone: 'green' });
    });
  },
};
