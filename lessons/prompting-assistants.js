// One vague request improved part by part. The answers are toy answers written
// for this lesson; the checklist is computed by testing the answer text itself.
const PARTS = [
  { id: 'goal', name: 'Goal', text: 'Invite everyone to the street party\nand ask them to bring a dish.', short: 'invite, bring a dish' },
  { id: 'context', name: 'Context', text: 'About 30 homes, many older people.\nSat 14 June, 2 to 6 pm, Fairview Road.', short: 'who, when, where' },
  { id: 'examples', name: 'Example', text: 'Last year\'s note, which people liked:\n"Hello neighbours! ..."', short: 'last year\'s note' },
  { id: 'format', name: 'Constraints and format', text: 'Under 60 words, short lines.\nEnd with my number: 07700 900123.', short: 'length, layout, ending' },
  { id: 'followup', name: 'Follow-up', text: 'Good. Make the opening warmer\nand say children are welcome.', short: 'a correction' },
];
const VAGUE = 'Write a message about the street party.';
const words = (lines) => lines.join(' ').split(/\s+/).filter(Boolean).length;

// The illustrative answer for a given set of included parts.
const answerFor = (has) => {
  const L = [];
  L.push(has.followup ? 'Dear neighbours, do join us!' : has.examples ? 'Hello neighbours!' : 'Hi everyone,');
  L.push(has.goal ? 'You are invited to our street party.' : 'There will be a street party soon.');
  if (has.context) L.push('Saturday 14 June, 2 to 6 pm,', 'on Fairview Road, closed to cars.', 'Chairs and shade for everyone.');
  if (has.goal) L.push('Please bring a dish to share.');
  if (has.followup) L.push('Children are very welcome too.');
  if (!has.examples) L.push('It will be a fantastic, unforgettable', 'day of fun, food and laughter!');
  if (has.format) L.push('Questions? Call Sam: 07700 900123');
  else L.push('Let me know if you have any questions,', 'ideas or worries about the day, and', 'thank you all for being such great', 'neighbours this year. Best wishes.');
  return L;
};
const CRITERIA = [
  { name: 'asks for a dish', part: 'goal', test: (t) => /dish/.test(t) },
  { name: 'date, time and place', part: 'context', test: (t) => /14 June/.test(t) && /Fairview/.test(t) },
  { name: 'suits older guests', part: 'context', test: (t) => /Chairs/.test(t) },
  { name: 'sounds like you', part: 'examples', test: (t) => /^(Hello|Dear) neighbours/.test(t) && !/fantastic/.test(t) },
  { name: 'under 60 words', part: 'format', test: (_, n) => n < 60 },
  { name: 'ends with your number', part: 'format', test: (_, n, last) => /07700/.test(last) },
  { name: 'children welcome', part: 'followup', test: (t) => /Children/.test(t) },
];
const score = (lines) => {
  const t = lines.join(' '), n = words(lines), last = lines[lines.length - 1];
  return CRITERIA.map((c) => c.test(t, n, last));
};

export default {
  id: 'prompting-assistants',
  title: 'Asking AI assistants well',
  tagline: 'Goal, context, an example, constraints and format, then a follow-up: each part of a request fixes a different gap in the answer.',

  mechanism: [
    {
      h: 'The model fills every gap with a guess',
      p: [
        'An assistant answers by predicting likely text. It knows only what is in your request and the conversation so far. Whatever you leave out (who it is for, how long, what tone) it fills with the most typical choice, which is often bland, too long or wrong for you.',
        'A good request is therefore not about magic words. It is about giving the model the facts and choices it cannot know. The official guides from OpenAI, Anthropic and Google all say the same thing in different words: be clear and specific, and give context.',
      ],
    },
    {
      h: 'Five parts that change the answer',
      p: [
        'Goal: what you want done and why, in one plain sentence. Context: who it is for, what you already have, the facts it must use. Example: a sample of what good looks like, so the model can copy the style. Constraints and format: length, tone, layout, what must be included or avoided.',
        'You do not need all five every time, and they need no special order or headings. A short request with the right facts beats a long one full of instructions the model would have followed anyway.',
      ],
      formula: 'request = goal + context + example + constraints and format;  then read, and follow up',
    },
    {
      h: 'Follow-ups are part of the method',
      p: [
        'The first answer is a draft. Read it against what you need, then say what to change: "shorter", "warmer opening", "add that children are welcome". The whole conversation is sent to the model each time, so it can revise rather than start again.',
        'If a chat has drifted a long way, starting a new one with a better first request is often quicker than many corrections. Saved instructions (custom instructions, project instructions) are a way to avoid repeating the same context in every chat.',
      ],
    },
    {
      h: 'Check what matters',
      p: [
        'A checklist of what the answer must do turns "is this good?" into questions you can tick. In this lesson the checklist is computed by testing the answer text, so it changes as parts are added or left out.',
        'A better request lowers the chance of a poor answer but does not remove it. Facts such as dates, names and figures still need checking against a source you trust.',
      ],
    },
  ],

  toolsNote: 'Places in today\'s assistants (as of December 2026) where the same parts can be saved or found, so you do not retype them.',
  tools: [
    { name: 'ChatGPT custom instructions', kind: 'setting · OpenAI', note: 'Text you save once that is added to every new chat, such as who you are and how you like answers written. It is extra context placed in front of each conversation.' },
    { name: 'ChatGPT and Claude projects', kind: 'workspace', note: 'A project holds its own instructions and files, which apply to every chat inside it. OpenAI says project instructions override your general custom instructions inside that project.' },
    { name: 'Gemini Gems', kind: 'setting · Google', note: 'A saved version of Gemini with your own name, instructions and optional files. Google says that from November 2026, Gems on personal accounts are moving to a feature called skills.' },
    { name: 'Copilot Prompt Gallery', kind: 'examples · Microsoft', note: 'A collection of example prompts for Microsoft Copilot, useful as models of goal, context and format for common work tasks.' },
    { name: 'Provider prompting guides', kind: 'guide', note: 'OpenAI, Anthropic and Google each publish guidance (listed under Sources). They agree on being clear and giving context; between them they also cover examples, output format and refining over several turns.' },
  ],

  pipeline: {
    stages: ['Decide what you need', 'Write goal and context', 'Add example and format', 'Read the answer', 'Follow up', 'Check facts'],
    active: 1,
    note: 'Most of the gain comes before you press send: the model can only use what the request and conversation contain.',
  },

  pitfalls: [
    'Asking in five words and blaming the tool. The model fills every gap with a typical guess, so a vague request gets a generic answer.',
    'Leaving out what you already have. If you have last year\'s letter, a draft or a list, paste it in; the model cannot see it otherwise.',
    'Stacking instructions instead of facts. "Be very detailed and accurate" helps less than giving the date, the audience and the length.',
    'Accepting the first draft. A short follow-up such as "shorter, and warmer at the start" is usually faster than rewriting the request.',
    'Trusting facts because the request was good. Check names, dates and numbers in the answer before you send it on.',
  ],

  takeaways: [
    'The model only knows what is in your request and the conversation; everything else it guesses.',
    'Goal, context, an example, and constraints and format each fix a different kind of gap.',
    'Read the first answer against a short checklist, then follow up with specific corrections.',
    'Save context you repeat (custom or project instructions) instead of retyping it.',
  ],

  sources: [
    { title: 'OpenAI Help Center: Prompt engineering best practices for ChatGPT', url: 'https://help.openai.com/en/articles/10032626-prompt-engineering-best-practices-for-chatgpt' },
    { title: 'Anthropic documentation: Prompting best practices', url: 'https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices' },
    { title: 'Google Workspace Learning Center: Tips to write prompts for Gemini', url: 'https://support.google.com/a/users/answer/14200040?hl=en' },
    { title: 'OpenAI Help Center: Projects in ChatGPT', url: 'https://help.openai.com/en/articles/10169521-projects-in-chatgpt' },
  ],

  build(s) {
    const OPTS = ['nothing', ...PARTS.map((p) => p.name)];
    const leaveName = s.select('leave', { label: 'Leave one part out', options: OPTS, value: 'nothing' });
    const leave = PARTS.find((p) => p.name === leaveName)?.id || null;

    // states after each step that adds a part
    const stateAfter = (k) => {
      const has = {};
      PARTS.slice(0, k).forEach((p) => { if (p.id !== leave) has[p.id] = true; });
      return has;
    };
    const runs = PARTS.map((_, k) => {
      const lines = answerFor(stateAfter(k));
      return { lines, ok: score(lines), n: words(lines) };
    });
    runs.push((() => { const lines = answerFor(stateAfter(5)); return { lines, ok: score(lines), n: words(lines) }; })());
    const met = (r) => r.ok.filter(Boolean).length;
    const final = runs[5];
    const missed = CRITERIA.filter((_, i) => !final.ok[i]).map((c) => c.name);

    // ---- layout: request parts left, illustrative answer centre, checklist right
    const LX = 175, CX = 530, KX = 865;
    s.text({ x: LX, y: 24, size: 14, weight: 600, tone: 'muted', text: 'YOUR REQUEST' });
    const vague = s.box({ x: LX, y: 78, w: 310, h: 58, label: 'Request', sub: VAGUE, tone: 'blue' });
    const partBoxes = PARTS.map((p, i) => s.box({ x: LX, y: 160 + i * 78, w: 310, h: 66, label: p.name, sub: p.short, tone: 'amber', opacity: 0 }));
    const fullText = s.text({ x: LX, y: 300, size: 13, mono: true, anchor: 'middle', opacity: 0, text: PARTS.slice(0, 4).filter((p) => p.id !== leave).map((p) => p.text).join('\n\n') });
    const code = s.code({ x: CX, y: 255, w: 340, size: 13, title: 'illustrative answer (made up for this lesson)', lines: runs[0].lines });
    const cnt = s.number({ x: CX, y: 500, value: met(runs[0]), digits: 0, size: 26, weight: 700, tone: 'rose', suffix: ` of ${CRITERIA.length} checks met`, mono: false });
    const checks = CRITERIA.map((c, i) => s.box({ x: KX, y: 60 + i * 64, w: 230, h: 54, label: c.name, sub: 'missing', tone: 'rose', variant: 'soft', size: 15 }));
    const toArrow = s.arrow({ from: vague, to: code, tone: 'blue', opacity: 0, progress: 0 });

    const paint = (r, withFix = false) => {
      code.set({ lines: r.lines });
      checks.forEach((b, i) => b.set({ tone: r.ok[i] ? 'green' : 'rose', sub: withFix ? `${r.ok[i] ? 'fixed by' : 'needs'}: ${PARTS.find((p) => p.id === CRITERIA[i].part).name.toLowerCase()}` : (r.ok[i] ? 'met' : 'missing') }));
      cnt.set({ value: met(r), tone: met(r) === CRITERIA.length ? 'green' : met(r) >= 4 ? 'amber' : 'rose' });
    };
    paint(runs[0]);
    // caption helper for a step that adds part k (1-based count of parts so far)
    const addCap = (k, said) => {
      const p = PARTS[k - 1];
      if (p.id === leave) return `You left out the ${p.name.toLowerCase()} this time, so nothing changes: still ${met(runs[k])} of ${CRITERIA.length} checks met. Compare with the default to see what it would have fixed.`;
      return `${said} The answer now meets ${met(runs[k])} of ${CRITERIA.length} checks, up from ${met(runs[k - 1])}.`;
    };
    const addStep = (k) => {
      const b = partBoxes[k - 1];
      if (PARTS[k - 1].id === leave) b.set({ opacity: 0.45, tone: 'muted', sub: 'left out' });
      else { b.show(); b.pulse(); }
      partBoxes.slice(0, k - 1).forEach((x) => x.glow(false));
      if (PARTS[k - 1].id !== leave) b.glow();
      paint(runs[k]);
    };

    s.step('A vague request', `“${VAGUE}” The assistant answers at once, but it had to guess who, when, where and how long. This answer meets ${met(runs[0])} of ${CRITERIA.length} things we actually needed.`, () => {
      toArrow.set({ opacity: 1, progress: 1 });
    });

    s.step('Gaps become guesses', `The answer is ${runs[0].n} words of typical party-invitation text. Every blank in the request was filled with the most common choice, which is why it sounds generic and misses the details.`, () => {
      code.set({ hl: runs[0].lines.map((_, i) => i) });
      checks.forEach((b) => b.pulse());
    });

    s.step('Say the goal', addCap(1, 'The goal says what the message must achieve: an invitation that asks people to bring a dish.'), () => {
      code.set({ hl: [] });
      addStep(1);
    });

    s.step('Give context', addCap(2, 'Context gives facts the model cannot know: the date, the street, and that many guests are older, so it mentions chairs and shade.'), () => addStep(2));

    s.step('Show an example', addCap(3, 'An example of last year\'s note shows the tone you like, so the model copies that plain, friendly style instead of gushing.'), () => addStep(3));

    s.step('Set constraints and format', addCap(4, `Constraints and format set length and layout: short lines, under 60 words (now ${runs[4].n}), ending with your phone number.`), () => addStep(4));

    s.step('Read and follow up', addCap(5, 'Reading the draft, you want a warmer opening and a line saying children are welcome. A short follow-up does it without starting again.'), () => addStep(5));

    s.step('Which part fixed what', missed.length
      ? `Each check is fixed by one part of the request. With the ${leaveName.toLowerCase()} left out, ${missed.length} stay${missed.length === 1 ? 's' : ''} unmet: ${missed.join(', ')}.`
      : `Each check is fixed by one part of the request: goal, context, example, constraints and format, then the follow-up. All ${CRITERIA.length} are met. Use the control to leave one part out.`, () => {
      partBoxes.forEach((b) => b.glow(false));
      paint(final, true);
    });

    s.step('What you typed', `Written out, the first request is ${['no', 'one', 'two', 'three', 'four'][PARTS.slice(0, 4).filter((p) => p.id !== leave).length]} short blocks of plain facts and wishes. No special words or headings are needed; the model reads it like a note from a colleague.`, () => {
      code.hide(); cnt.hide();
      partBoxes.forEach((b) => b.hide());
      vague.set({ sub: 'Write a message for our street party.' });
      fullText.show();
      toArrow.hide();
    });

    s.step('Check before you send', 'The model may still get a fact wrong, such as a date it copied badly. A good request lowers the risk; reading the answer against your own checklist catches what is left.', () => {
      fullText.hide();
      partBoxes.forEach((b, i) => (PARTS[i].id === leave ? b.set({ opacity: 0.45 }) : b.show()));
      code.show(); cnt.show();
      toArrow.show();
      code.set({ hl: final.lines.map((l, i) => (/14 June|07700/.test(l) ? i : -1)).filter((i) => i >= 0) });
    });

    s.step('The whole picture', `Goal, context, an example, constraints and format, then a follow-up. Each fills a gap the model would otherwise guess. Here they took the answer from ${met(runs[0])} to ${met(final)} of ${CRITERIA.length} checks.`, () => {
      code.set({ hl: [] });
      cnt.pulse();
    });
  },
};
