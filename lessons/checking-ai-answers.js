// Checking an AI answer: split it into claims, check each against sources, and tally what holds.
// The town, the bridge and every claim are made up for the example.
// For each claim: what the answer says, how many independent sources support it, and whether a
// source contradicts it, once without web search and once with it.
const CLAIMS = [
  {
    kind: 'date',
    off: { text: 'It opened in 1932.', src: 2, bad: false },
    on: { text: 'It opened in 1932.', src: 2, bad: false },
  },
  {
    kind: 'number',
    off: { text: 'It is 412 metres long.', src: 1, bad: true, why: 'the council page says 214 metres' },
    on: { text: 'It is 412 metres long.', src: 1, bad: true, why: 'the page it read says 214 metres; it swapped the digits' },
  },
  {
    kind: 'name',
    off: { text: 'It was designed by Mary Hale.', src: 0, bad: false },
    on: { text: 'It was designed by Mary Hale.', src: 1, bad: false },
  },
  {
    kind: 'number',
    off: { text: 'About 9,000 people cross it daily.', src: 1, bad: false },
    on: { text: 'About 9,000 people cross it daily.', src: 1, bad: false },
  },
  {
    kind: 'quote',
    off: { text: 'The mayor called it "a ribbon of steel".', src: 0, bad: false },
    on: { text: 'The mayor called it "a ribbon of steel".', src: 0, bad: false },
  },
  {
    kind: 'recent',
    off: { text: 'It is closed for repairs.', src: 0, bad: true, why: 'it reopened in 2026, after the model\'s training data ends' },
    on: { text: 'It reopened in 2026 after repairs.', src: 2, bad: false },
  },
];
// Next-word scores after "The bridge opened in": stand-ins for a model's raw scores (logits).
const NEXT = { words: ['1932', '1931', '1928', '1935'], logits: [2.1, 1.55, 1.3, 0.9] };
// Which claims the assistant flags when asked "which of these are you least sure about?"
const SELF_FLAG = [2, 4];
const RISK = {
  low: { need: 1, label: 'Low: a quick curiosity' },
  work: { need: 1, label: 'Medium: a report for work' },
  high: { need: 2, label: 'High: health, legal or money' },
};

export default {
  id: 'checking-ai-answers',
  title: 'Checking AI answers',
  tagline: 'Assistants can state false things with full confidence. A short routine catches most of it before you rely on an answer.',

  mechanism: [
    {
      h: 'Fluent is not the same as true',
      p: [
        'A chat assistant writes its answer one small piece of text at a time, each time choosing a continuation that is likely given everything before it. Nothing in that step looks a fact up in a database. A likely-sounding year, name or number can come out with the same confident tone as a correct one.',
        'Researchers call these errors hallucinations. The US standards body NIST uses the word confabulation: confidently stated but false content that can mislead people. OpenAI researchers have argued that common training and testing methods reward a guess over an honest "I don\'t know", which keeps the problem alive.',
      ],
    },
    {
      h: 'Where the errors come from',
      p: [
        'Missing knowledge: rare facts, such as a local engineer\'s name, may barely appear in the training text, so the model fills the gap with something plausible. Stale knowledge: the training text stops at a cut-off date, and anything that changed later is unknown unless the assistant searches the web.',
        'Misread sources: even with web search, the assistant can copy a number wrongly, mix up two similar things, or cite a page that does not say what it claims. It can also invent quotations and references that look real.',
      ],
    },
    {
      h: 'A routine for checking',
      p: [
        'Split the answer into separate claims. Ask for sources, then open them yourself: a link is not evidence until you have read the page. Check numbers, dates, names and quotations word for word. For anything important, find a second, independent source.',
        'Ask the assistant which parts it is least sure about. That often points to weak spots, but it is a hint, not proof: a model can be confidently wrong about its own certainty too.',
      ],
    },
    {
      h: 'Match the effort to the risk',
      p: [
        'A wrong date in a quiz answer costs little. A wrong dose, deadline or tax rule can cost a great deal. For health, legal or money questions, treat the answer as a starting point, check it against official sources, and ask a qualified professional before you act.',
      ],
    },
  ],

  toolsNote: 'None of these makes an answer true. They make checking it faster.',
  tools: [
    { name: 'Web search in assistants', kind: 'assistant feature', note: 'The assistant runs a search, reads some pages and answers with links to them. This helps with recent facts and gives you something to open, but the summary can still misread the page.' },
    { name: 'A normal search engine', kind: 'cross-check', note: 'Search for the exact claim, number or quotation yourself and see whether independent sites agree. Put a quotation in double quotes to search for the exact words.' },
    { name: 'Official primary sources', kind: 'source', note: 'Government sites, legislation, regulators, the NHS website or a company\'s own pages. They are where the fact is published, rather than repeated.' },
    { name: 'Google Scholar', kind: 'reference check', note: 'Search the title of a paper an assistant cites. If no such paper exists, or it says something different, the citation was invented or wrong.' },
    { name: 'Full Fact and other fact-checkers', kind: 'fact-checking', note: 'Independent organisations that check widely shared claims and publish their evidence. Useful for news, health and political claims.' },
  ],

  pipeline: {
    stages: ['Ask', 'Read the answer', 'Split into claims', 'Check each claim', 'Cross-check', 'Decide and act'],
    active: 3,
    note: 'Checking sits between getting an answer and acting on it. The higher the stakes, the more claims you check and the more sources you want for each.',
  },

  pitfalls: [
    'Trusting the tone. A confident, well-written answer is no more likely to be right than a hesitant one.',
    'Counting a link as a check. Open it: the page may not exist, or may say something different from the answer.',
    'Assuming web search fixes everything. It helps with recent facts, but the assistant can still misread or mix up what it found.',
    'Asking the same assistant "are you sure?" and accepting "yes". Check against something outside the conversation.',
    'Using an unchecked answer for a health, legal or money decision. Use official sources and a qualified professional.',
  ],

  takeaways: [
    'Assistants generate likely text; they do not look facts up unless a tool such as web search does it for them.',
    'Split an answer into claims and check numbers, names, dates and quotations against sources you open yourself.',
    'Use a second independent source when it matters, and ask the assistant where it is unsure, as a hint only.',
    'The more an error would cost you, the more checking an answer needs before you rely on it.',
  ],

  sources: [
    { title: 'NIST AI 600-1, "Artificial Intelligence Risk Management Framework: Generative Artificial Intelligence Profile" (July 2024), risk 2: Confabulation', url: 'https://doi.org/10.6028/NIST.AI.600-1' },
    { title: 'OpenAI, "Why language models hallucinate" (September 2025)', url: 'https://openai.com/index/why-language-models-hallucinate/' },
    { title: 'Anthropic docs: Reduce hallucinations', url: 'https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations' },
    { title: 'OpenAI Help Center, "Does ChatGPT tell the truth?"', url: 'https://help.openai.com/en/articles/8313428-does-chatgpt-tell-the-truth' },
  ],

  build(s) {
    const { u } = s;
    const search = s.toggle('search', { label: 'Assistant used web search', value: false });
    const riskId = s.select('risk', { label: 'What is at stake', options: Object.entries(RISK).map(([value, r]) => ({ value, label: r.label })), value: 'work' });
    const risk = RISK[riskId] || RISK.work;

    // ---- the real check: status of every claim, first with one source required, then with the risk level's bar
    const cl = CLAIMS.map((c) => ({ kind: c.kind, ...(search ? c.on : c.off) }));
    const status = (c, need) => (c.bad ? 'wrong' : c.src >= need ? 'verified' : c.src > 0 ? `1 of ${need} sources` : 'no source');
    const toneOf = (st) => (st === 'wrong' ? 'rose' : st === 'verified' ? 'green' : 'amber');
    const st1 = cl.map((c) => status(c, 1));
    const stR = cl.map((c) => status(c, risk.need));
    const count = (arr, f) => arr.filter(f).length;
    const nVer = count(stR, (x) => x === 'verified');
    const nWrong = count(stR, (x) => x === 'wrong');
    const nWeak = cl.length - nVer - nWrong;
    const nOneOnly = count(stR, (x) => x.startsWith('1 of'));
    const trust = Math.round((100 * nVer) / cl.length);
    const flaggedWrong = SELF_FLAG.filter((i) => cl[i].bad).length;
    const missedWrong = cl.map((c, i) => i).filter((i) => cl[i].bad && !SELF_FLAG.includes(i));
    const probs = u.softmax(NEXT.logits);
    const pct = (v) => `${Math.round(v * 100)}%`;
    const word = (n) => ['no', 'one', 'two', 'three', 'four', 'five', 'six'][n] ?? String(n);

    // ---- layout: question on top, claims on the left, verdict chips in the middle, a side panel on the right
    const q = s.box({ x: 500, y: 40, w: 940, h: 50, label: 'You ask: "Tell me about the Elmford footbridge."', sub: '', tone: 'blue', size: 17 });
    const rowY = (i) => 116 + 64 * i;
    const claim = cl.map((c, i) => s.box({ x: 290, y: rowY(i), w: 500, h: 54, label: c.text, sub: `claim ${i + 1} · ${c.kind}`, tone: 'blue', size: 16 }));
    const chip = cl.map((_, i) => s.box({ x: 645, y: rowY(i), w: 170, h: 54, label: '', sub: '', tone: 'ink', opacity: 0, size: 15 }));
    const note = s.text({ x: 290, y: 512, text: 'Illustrative example: Elmford is a made-up town.', size: 14, tone: 'muted' });

    const bars = s.bars({
      x: 865, y: 260, w: 240, h: 210, values: probs, labels: NEXT.words, max: 1, tone: 'violet', showValues: true, digits: 2,
      title: 'next word after "opened in"', hl: 0, hlTone: 'violet', opacity: 0,
    });
    const side = s.box({ x: 865, y: 200, w: 250, h: 110, label: '', sub: '', tone: 'amber', opacity: 0, size: 15 });
    const side2 = s.box({ x: 865, y: 330, w: 250, h: 110, label: '', sub: '', tone: 'ink', opacity: 0, size: 15 });
    const tally = s.bars({
      x: 865, y: 250, w: 250, h: 150, horizontal: true, labelW: 96, labels: ['verified', 'not yet', 'wrong'],
      values: [nVer, nWeak, nWrong], max: cl.length, tone: 'green', showValues: true, digits: 0, hl: 2, hlTone: 'rose',
      title: `${risk.need === 2 ? 'two sources needed' : 'one source needed'}`, opacity: 0,
    });
    const trustTxt = s.text({ x: 865, y: 395, text: `trust: ${nVer} of ${cl.length} = ${trust}%`, size: 20, weight: 600, tone: 'green', opacity: 0 });
    const routine = s.code({
      x: 865, y: 280, w: 260, size: 14, title: 'the routine', opacity: 0,
      lines: ['1 ask for sources', '2 open every link', '3 check numbers, quotes', '4 find a second source', '5 ask where it is unsure', '6 extra care with health,', '  legal and money'],
    });

    const mark = (idx, sts) => idx.forEach((i) => {
      chip[i].set({ opacity: 1, label: sts[i], sub: `sources found: ${cl[i].src}`, tone: toneOf(sts[i]) });
      claim[i].set({ tone: toneOf(sts[i]) });
    });
    const focus = (idx) => claim.forEach((b, i) => b.glow(idx.includes(i)));

    s.step('A confident answer', 'You ask an assistant about a footbridge and get a smooth answer. It contains six separate claims, and every one is written with the same confidence. Some are true and some are not.', () => {
      q.glow();
    });

    s.step('Likely words, not looked-up facts', `The model writes by choosing a likely next word. After "opened in", "${NEXT.words[0]}" scores ${pct(probs[0])} and "${NEXT.words[1]}" ${pct(probs[1])}. Nothing here checks a record, so a wrong year can read just as smoothly.`, () => {
      q.glow(false);
      bars.show();
      claim[0].set({ tone: 'violet' }).pulse();
    });

    s.step('Gaps and stale knowledge', search
      ? 'Rare facts, such as an engineer\'s name, may barely appear in the training text. Here the assistant searched the web, which helps with recent events, but it can still misread the pages it found.'
      : 'Rare facts, such as an engineer\'s name, may barely appear in the training text. Training data also stops at a cut-off date, so anything that changed later is unknown unless the assistant searches the web.', () => {
      bars.hide();
      claim[0].set({ tone: 'blue' });
      side.set({ opacity: 1, label: search ? 'read pages just now' : 'training cut-off', sub: search ? 'fresher, can still be misread' : 'later changes are missing', tone: 'amber' });
      focus([2, 5]);
    });

    s.step('Ask for sources', search
      ? 'Ask where each claim comes from. With web search the answer links to the pages it read. A link is not proof: open each one and find the sentence that supports the claim.'
      : 'Ask where each claim comes from. Without web search, an assistant may name sources from memory, and some may not exist. Open every one before you count it.', () => {
      focus([]);
      side.set({ label: 'ask for sources', sub: 'then open each one yourself', tone: 'blue' });
      side2.set({ opacity: 1, label: search ? 'links to pages it read' : 'sources named from memory', sub: search ? 'check they say what it says' : 'some may be invented', tone: search ? 'teal' : 'amber' });
    });

    s.step('Open the source', `Start with claim 1. You find ${word(cl[0].src)} independent page${cl[0].src === 1 ? '' : 's'} giving the same opening year, so the claim is ${st1[0]}. That is what "checked" means: you read it in a source, not in the answer.`, () => {
      s.hide(side, side2);
      mark([0], st1);
      chip[0].pulse();
    });

    s.step('Check every number', `Claim 2 is wrong: ${cl[1].why}. Claim 4's figure appears in ${word(cl[3].src)} source${cl[3].src === 1 ? '' : 's'}, so it is ${st1[3]}. Numbers are where small slips hide, so compare them digit by digit.`, () => {
      mark([1, 3], st1);
      chip[1].pulse();
    });

    s.step('Check names and quotes', `The designer's name ${cl[2].src ? `appears in ${word(cl[2].src)} source` : 'appears in no source you can find'}, and the mayor's quotation appears nowhere. A quotation you cannot find word for word is unsupported, however real it sounds.`, () => {
      mark([2, 4], st1);
      chip[4].pulse();
    });

    s.step('Check what may have changed', search
      ? `Claim 6 came from a recent page: ${word(cl[5].src)} sources confirm that the bridge reopened in 2026. Web search helped here, because the change happened after the training data ends.`
      : `Claim 6 is wrong: ${cl[5].why}. Anything that can change, such as opening times, prices, laws or who holds a job, needs a current source.`, () => {
      mark([5], st1);
      chip[5].pulse();
    });

    s.step('Cross-check when it matters', risk.need === 2
      ? `For health, legal or money questions, want two independent sources. ${nOneOnly ? `${nOneOnly === 1 ? 'One claim' : `${word(nOneOnly)[0].toUpperCase()}${word(nOneOnly).slice(1)} claims`} had only one, so ${nOneOnly === 1 ? 'it counts' : 'they count'} as not yet checked until you find another.` : 'Every supported claim already has two.'}`
      : 'At this level of risk one good source per claim is enough. For health, legal or money questions, look for a second, independent source: switch the risk to High to see what changes.', () => {
      mark(u.range(cl.length, (i) => i), stR);
      chip.forEach((c, i) => { if (stR[i] !== st1[i]) c.pulse(); });
      side.set({ opacity: 1, label: risk.need === 2 ? 'two sources per claim' : 'one source per claim', sub: `stakes: ${riskId === 'work' ? 'medium' : riskId}`, tone: risk.need === 2 ? 'amber' : 'teal' });
    });

    s.step('Ask where it is unsure', `Asked which claims it is least sure of, the assistant names claims ${SELF_FLAG.map((i) => i + 1).join(' and ')}. ${missedWrong.length ? `It does not name claim${missedWrong.length > 1 ? 's' : ''} ${missedWrong.map((i) => i + 1).join(' or ')}, which ${missedWrong.length > 1 ? 'are' : 'is'} wrong: a useful hint, not a check.` : `Those include ${word(flaggedWrong)} wrong claim${flaggedWrong === 1 ? '' : 's'}: a useful hint, not a check.`}`, () => {
      focus(SELF_FLAG);
      side.set({ opacity: 1, y: 200, label: '"least sure about"', sub: `claims ${SELF_FLAG.map((i) => i + 1).join(' and ')}`, tone: 'violet' });
      side2.set({ opacity: 1, label: 'missed', sub: missedWrong.length ? `wrong, not named: ${missedWrong.map((i) => i + 1).join(' and ')}` : 'nothing this time', tone: missedWrong.length ? 'rose' : 'green' });
    });

    s.step('The trust tally', `${nVer} of ${cl.length} claims ${nVer === 1 ? 'is' : 'are'} verified, ${nWeak} still ${nWeak === 1 ? 'lacks' : 'lack'} enough sources and ${nWrong} ${nWrong === 1 ? 'is' : 'are'} wrong. ${riskId === 'high' ? 'Do not act on this answer: check the facts with a professional.' : riskId === 'low' ? 'Fine for a rough idea, once the wrong claims are crossed out.' : `Use only the ${word(nVer)} verified claims in your report.`}`, () => {
      focus([]);
      s.hide(side, side2);
      tally.show();
      trustTxt.show();
    });

    s.step('A routine to keep', 'Ask for sources, open them, check numbers and quotations, find a second source when it matters, and ask where it is unsure. The answer is a draft until you have checked it.', () => {
      s.hide(tally, trustTxt);
      routine.show();
      claim.forEach((b) => b.glow(false));
      note.set({ text: 'Illustrative: Elmford is made up. Green = verified.' });
    });
  },
};
