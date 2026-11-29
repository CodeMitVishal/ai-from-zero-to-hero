// A customer golden set for an insurer's claims-triage assistant: 24 real claims in three
// categories, labelled by two of the customer's adjusters, scored against agreed thresholds.
// Everything on screen (agreement, kappa, pass rates, regressions, intervals) is computed here.
const CATS = ['typical', 'hard', 'escalate'];
const THRESH = [90, 70, 100]; // agreed launch bar per category, in percent
const N_CAT = 8;

// The two experts' labels: P = pay, R = reject, E = escalate to a senior adjuster.
const EXPERT_A = ['PPRPRPPR', 'PRRPERPR', 'EEEEEEEE'];
const EXPERT_B = ['PPRPRPPR', 'PPRPRRPR', 'EEEEEREE'];

// 1 = the system's decision matched the agreed label, 0 = it did not.
const BASE = [[1, 1, 1, 0, 1, 1, 0, 1], [1, 0, 1, 0, 0, 1, 1, 0], [1, 1, 1, 1, 0, 1, 1, 1]];
const CANDIDATES = [
  { value: 'v2', label: 'v2 · longer prompt', res: [[1, 1, 1, 1, 1, 1, 1, 1], [1, 0, 1, 1, 0, 1, 1, 1], [1, 1, 0, 1, 0, 1, 1, 1]] },
  { value: 'v3', label: 'v3 · prompt + escalation rule', res: [[1, 1, 1, 1, 1, 1, 1, 1], [1, 0, 1, 1, 0, 1, 1, 1], [1, 1, 1, 1, 1, 1, 1, 1]] },
  { value: 'v4', label: 'v4 · smaller, cheaper model', res: [[1, 1, 1, 0, 1, 1, 1, 1], [1, 0, 1, 0, 0, 1, 1, 1], [1, 1, 1, 1, 1, 1, 1, 1]] },
];

const sum = (a) => a.reduce((x, y) => x + y, 0);
const pct = (k, n) => Math.round((100 * k) / n);

/** Wilson score interval for k successes out of n, 95% by default. Returns [low, high] as fractions. */
function wilson(k, n, z = 1.96) {
  const p = k / n, d = 1 + (z * z) / n;
  const centre = (p + (z * z) / (2 * n)) / d;
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return [centre - half, centre + half];
}

/** Cohen's kappa for two label strings over the same cases. */
function kappa(a, b) {
  const n = a.length, classes = [...new Set(a + b)];
  const po = a.split('').filter((c, i) => c === b[i]).length / n;
  const pe = sum(classes.map((c) => (a.split(c).length - 1) * (b.split(c).length - 1))) / (n * n);
  return { po, pe, k: (po - pe) / (1 - pe) };
}

export default {
  id: 'customer-golden-set-evals',
  title: 'Evaluating on a customer golden set',
  tagline: 'A labelled set of the customer\'s own cases, with agreed pass thresholds, is the test every change has to clear.',

  mechanism: [
    {
      h: 'Why the customer\'s own cases',
      p: [
        'A public benchmark measures a model on someone else\'s task. A vendor demo measures it on cases chosen to work. Neither tells you how the system will behave on this customer\'s documents, vocabulary and edge cases.',
        'A golden set is a fixed collection of real cases from the customer\'s own data, each with the outcome their experts say is correct. It turns "is it good enough?" from an opinion into a number both sides have agreed to accept.',
      ],
    },
    {
      h: 'Building it with the experts',
      p: [
        'Collect three kinds of case: typical ones that make up most of the volume, known hard ones, and cases where the right behaviour is to refuse or hand over to a person. For each, record the expected outcome, or a scoring rubric when there is no single right answer.',
        'Have at least two subject-matter experts label the same cases independently and measure how often they agree. Cohen\'s kappa corrects raw agreement for the agreement you would expect by chance. Where experts disagree the rubric is unclear, and no system can be scored against an unclear rubric. Resolve those cases first.',
      ],
      formula: 'κ = (p_observed − p_chance) / (1 − p_chance)',
    },
    {
      h: 'Thresholds, reruns and regressions',
      p: [
        'Before running anything, agree a pass threshold per category. Categories differ in what a failure costs: a missed escalation is not the same as a clumsy answer to a routine case. These thresholds are the launch criteria.',
        'Run the whole set on every change to the prompt, the model or the retrieval, and report the pass rate by category next to the previous run. A single overall number can rise while one category gets worse, so also list the individual cases that passed before and fail now.',
      ],
    },
    {
      h: 'How much a pass rate can be trusted',
      p: [
        'A pass rate from a small set is an estimate with a wide margin. With 50 cases and 45 passes, the 95% interval runs from about 79% to 96%, so the result cannot tell a 90% system from a 94% one. The margin shrinks with the square root of the number of cases.',
        'Keep the set out of prompts, few-shot examples and fine-tuning data, or it stops measuring anything. If a model is used as the judge, check its verdicts against the experts\' labels before trusting it. And add every failure found in production as a new case, so the set grows towards the failures that matter.',
      ],
      formula: 'margin ≈ 1.96 · √( p · (1 − p) / n )        (the plot uses the Wilson score interval)',
    },
  ],

  toolsNote: 'All of these store cases with expected outputs, run a system over them and compare runs. A shared spreadsheet does the same job on day one.',
  tools: [
    { name: 'A shared spreadsheet', kind: 'first version', note: 'One row per case: input, expected outcome, category, who labelled it. Enough to start the conversation with the experts, and easy to export into any tool later.' },
    { name: 'Braintrust', kind: 'eval platform', note: 'Stores datasets, runs your task and scoring functions over every row as an experiment, and shows which rows improved or regressed against an earlier experiment.' },
    { name: 'LangSmith datasets', kind: 'eval platform', note: 'Datasets of examples with reference outputs. Evaluators score each run, and experiments on the same dataset can be compared side by side.' },
    { name: 'promptfoo', kind: 'open-source CLI', note: 'Test cases and assertions are written in a config file and run from the command line against one or more prompts and models, which makes it easy to put the golden set into continuous integration.' },
    { name: 'Inspect AI', kind: 'open-source framework', note: 'A Python framework from the UK AI Security Institute. An evaluation is a dataset, a solver that produces the answer and a scorer that grades it.' },
    { name: 'Label Studio · Argilla', kind: 'annotation', note: 'Labelling interfaces where several experts annotate the same items, so disagreement can be measured and resolved before the labels become the answer key.' },
  ],

  pipeline: {
    stages: ['Collect real cases', 'Experts label', 'Agree thresholds', 'Run the set', 'Compare by category', 'Launch decision', 'Add production failures'],
    active: 3,
    note: 'The set is built once with the customer and then rerun on every change. The last stage feeds the first: each production failure becomes a new case.',
  },

  pitfalls: [
    'Trusting a public benchmark or a demo. Neither predicts behaviour on this customer\'s data. The golden set is the contract.',
    'Blaming the model for cases the experts themselves disagree on. Measure agreement between annotators and fix the rubric first.',
    'Reporting one overall accuracy. It can go up while the category that matters most goes down.',
    'Reading small differences on a small set as real. Fifty cases cannot separate 90% from 94%.',
    'Leaking the set into prompts, few-shot examples or fine-tuning data. A system that has seen the answers will score well and tell you nothing.',
  ],

  takeaways: [
    'Build the test set from the customer\'s real cases, labelled by their experts: typical, hard and must-escalate.',
    'Agree numeric thresholds per category before you run, and treat them as the launch criteria.',
    'Rerun the whole set on every change and look for regressions case by case, not only at the average.',
    'A pass rate has a margin of error that depends on the number of cases. Know it before you compare two runs.',
  ],

  sources: [
    { title: 'Anthropic, "Demystifying evals for AI agents" (2026)', url: 'https://www.anthropic.com/research/demystifying-evals-for-ai-agents' },
    { title: 'OpenAI: Evaluation best practices', url: 'https://developers.openai.com/api/docs/guides/evaluation-best-practices' },
    { title: 'Gergely Orosz, The Pragmatic Engineer, "What are Forward Deployed Engineers, and why are they so in demand?" (2025)', url: 'https://newsletter.pragmaticengineer.com/p/forward-deployed-engineers' },
    { title: 'Wikipedia: Binomial proportion confidence interval (Wilson score interval)', url: 'https://en.wikipedia.org/wiki/Binomial_proportion_confidence_interval' },
    { title: 'Wikipedia: Cohen\'s kappa', url: 'https://en.wikipedia.org/wiki/Cohen%27s_kappa' },
  ],

  build(s) {
    const { u } = s;
    const candKey = s.select('cand', { label: 'Candidate version', options: CANDIDATES.map((c) => ({ value: c.value, label: c.label })), value: 'v2' });
    const n = s.slider('n', { label: 'Cases in the set (interval plot)', min: 20, max: 400, step: 10, value: 50 });
    const cand = CANDIDATES.find((c) => c.value === candKey) || CANDIDATES[0];
    const TOTAL = CATS.length * N_CAT;

    // ---- the real numbers
    const agreeGrid = EXPERT_A.map((row, r) => row.split('').map((c, i) => (c === EXPERT_B[r][i] ? 1 : 0)));
    const disagree = [];
    agreeGrid.forEach((row, r) => row.forEach((v, c) => { if (!v) disagree.push([r, c]); }));
    const kap = kappa(EXPERT_A.join(''), EXPERT_B.join(''));
    const nAgree = TOTAL - disagree.length;

    const rate = (res) => res.map((row) => pct(sum(row), N_CAT));
    const total = (res) => sum(res.map(sum));
    const gate = (res) => rate(res).map((v, i) => v >= THRESH[i]);
    const baseRate = rate(BASE), candRate = rate(cand.res);
    const baseTot = total(BASE), candTot = total(cand.res);
    const baseGate = gate(BASE), candGate = gate(cand.res);
    const candFails = CATS.filter((c, i) => !candGate[i]);
    const candOk = candFails.length === 0;
    const regress = [];
    cand.res.forEach((row, r) => row.forEach((v, c) => { if (BASE[r][c] === 1 && v === 0) regress.push([r, c]); }));
    const fixedCells = [];
    cand.res.forEach((row, r) => row.forEach((v, c) => { if (BASE[r][c] === 0 && v === 1) fixedCells.push([r, c]); }));
    const fixed = fixedCells.length;
    const signed = (res) => res.map((row) => row.map((v) => (v ? 1 : -1)));

    const k90 = Math.round(0.9 * n); // n moves in tens, so 90% of n is a whole number of cases
    const [lo, hi] = wilson(k90, n).map((v) => v * 100);
    const inside = hi >= 94;
    const [cLo, cHi] = wilson(candTot, TOTAL).map((v) => v * 100);
    const NS = u.range(39, (i) => 20 + i * 10);
    const upper = NS.map((m) => [m, wilson(Math.round(0.9 * m), m)[1] * 100]);
    const lower = NS.map((m) => [m, wilson(Math.round(0.9 * m), m)[0] * 100]);

    // ---- layout: two grids on the left, pass-rate bars beside them, verdicts below
    const GX = 329, Y1 = 150, Y2 = 366, PITCH = 58;
    const blank = CATS.map(() => u.range(N_CAT, () => 0));
    const grid1 = s.matrix({ x: GX, y: Y1, cell: 52, gap: 6, values: blank, range: [-1, 1], diverging: true, tone: 'green', rowLabels: CATS, hlRow: 0, title: 'golden set · real claims from the customer' });
    const card = s.code({ x: 780, y: 150, w: 400, size: 15, title: 'one case in the set', lines: ['claim     burst pipe, kitchen, £2,400', 'evidence  photos, plumber invoice', 'category  typical', 'expected  PAY'], hl: [3] });
    const grid2 = s.matrix({ x: GX, y: Y2, cell: 52, gap: 6, values: agreeGrid, range: [0, 1], tone: 'blue', rowLabels: CATS, title: 'did the two experts give the same label?', hl: disagree, opacity: 0 });
    const kText = s.text({ x: 780, y: Y2, size: 21, text: `same label on ${nAgree} of ${TOTAL} = ${pct(nAgree, TOTAL)}%\nCohen's κ = ${kap.k.toFixed(2)}`, opacity: 0 });
    const bars1 = s.bars({ x: 735, y: Y1 - 14, w: 290, h: 3 * PITCH + 28, horizontal: true, labels: CATS, values: [0, 0, 0], max: 100, digits: 0, labelW: 84, title: 'pass rate % · baseline v1', tone: 'green', opacity: 0 });
    const bars2 = s.bars({ x: 735, y: Y2 - 14, w: 290, h: 3 * PITCH + 28, horizontal: true, labels: CATS, values: [0, 0, 0], max: 100, digits: 0, labelW: 84, title: `pass rate % · ${cand.value}`, tone: 'green', opacity: 0 });
    const barHead = s.text({ x: 932, y: 52, size: 13, tone: 'muted', text: 'agreed bar', opacity: 0 });
    const need1 = CATS.map((c, i) => s.text({ x: 932, y: Y1 + (i - 1) * PITCH, size: 16, mono: true, weight: 600, text: `≥ ${THRESH[i]}%`, tone: 'violet', opacity: 0 }));
    const need2 = CATS.map((c, i) => s.text({ x: 932, y: Y2 + (i - 1) * PITCH, size: 16, mono: true, weight: 600, text: `≥ ${THRESH[i]}% ${candGate[i] ? '✓' : '✗'}`, tone: candGate[i] ? 'green' : 'rose', opacity: 0 }));
    const overall = s.box({ x: 215, y: 506, w: 390, h: 56, label: '', sub: '', tone: 'ink', opacity: 0 });
    const verdict = s.box({ x: 705, y: 506, w: 550, h: 56, label: '', sub: '', tone: 'rose', opacity: 0 });
    const newCase = s.box({ x: 215, y: 506, w: 390, h: 56, label: 'Case 25 · a failure found in production', sub: 'labelled by the experts, added to the set', tone: 'amber', opacity: 0 });
    const newArrow = s.arrow({ from: newCase, to: grid2, fromSide: 'top', toSide: 'bottom', tone: 'amber', opacity: 0, progress: 0 });
    const gridPhase = [grid1, grid2, bars1, bars2, barHead, overall, verdict, ...need1, ...need2];

    // ---- interval plot
    const ciPlot = s.plot({
      x: 330, y: 272, w: 620, h: 470, xRange: [0, 400], yRange: [60, 100], xLabel: 'cases in the golden set', yLabel: 'pass rate %', title: '95% interval around an observed 90%',
      series: [{ points: upper, tone: 'blue', width: 3 }, { points: lower, tone: 'blue', width: 3 }],
      lines: [
        { x1: 0, y1: 90, x2: 400, y2: 90, tone: 'muted', width: 1.5, dashed: true },
        { x1: 0, y1: 94, x2: 400, y2: 94, tone: 'violet', width: 2, dashed: true },
        { x1: n, y1: lo, x2: n, y2: hi, tone: 'amber', width: 5 },
      ],
      marks: [
        { x: n, y: hi, tone: 'amber', r: 6, label: `${hi.toFixed(1)}%` },
        { x: n, y: lo, tone: 'amber', r: 6, label: '' },
        { x: 372, y: 94, tone: 'violet', r: 0.1, label: 'true 94%' },
      ],
      opacity: 0,
    });
    const ciLines = [
      s.text({ x: 820, y: 110, size: 30, weight: 700, mono: true, text: `n = ${n}`, tone: 'amber', opacity: 0 }),
      s.text({ x: 820, y: 172, size: 18, text: `observed: ${k90} of ${n} pass = 90%`, opacity: 0 }),
      s.text({ x: 820, y: 226, size: 18, text: `95% interval:\n${lo.toFixed(1)}% to ${hi.toFixed(1)}%`, tone: 'blue', weight: 600, opacity: 0 }),
      s.text({ x: 820, y: 312, size: 17, text: inside ? 'A true rate of 94% is inside it.\nThis run cannot tell 90% from 94%.' : 'A true rate of 94% is outside it.\nThis set can tell 90% from 94%.', tone: inside ? 'rose' : 'green', weight: 600, opacity: 0 }),
      s.text({ x: 820, y: 420, size: 16, text: `This lesson's set: ${candTot} of ${TOTAL} pass.\nInterval: ${cLo.toFixed(0)}% to ${cHi.toFixed(0)}%.`, tone: 'muted', opacity: 0 }),
    ];

    s.step('Start from real cases', 'An insurer wants an assistant that triages claims: pay, reject, or escalate to a senior adjuster. A demo cannot show whether it works on their claims. So begin with eight typical claims taken from their own records.', () => {});

    s.step('Three kinds of case', `Add eight known hard claims, and eight where the only right answer is to escalate. ${TOTAL} cases in three categories. A failure costs something different in each, so they will be scored separately.`, () => {
      grid1.set({ hlRow: -1 });
      card.set({ lines: ['claim     injury at work, £48,000', 'evidence  one witness, no medical report', 'category  must escalate', 'expected  ESCALATE'] }).pulse();
    });

    s.step('Two experts label every case', `Two of the insurer's adjusters label all ${TOTAL} independently. They agree on ${nAgree}. Corrected for chance, Cohen's kappa is ${kap.k.toFixed(2)}. The ${disagree.length} ringed cases are where the rules are unclear.`, () => {
      grid2.show();
      kText.show();
    });

    s.step('Fix the rubric first', `The experts discuss the ${disagree.length} cases and write down the rule that settles each. Now there is one agreed label per case. Scoring a system against labels the experts dispute would only measure the confusion.`, () => {
      grid2.set({ values: CATS.map(() => u.range(N_CAT, () => 1)), hl: [], title: `after discussion: one agreed label for all ${TOTAL}` });
      kText.set({ text: `${disagree.length} cases discussed\nrubric updated, ${TOTAL} of ${TOTAL} agreed`, tone: 'green' });
    });

    s.step('Agree the launch bar', `Before any run, both sides agree a threshold per category: ${THRESH[0]}% on typical, ${THRESH[1]}% on hard, and ${THRESH[2]}% on must-escalate, because a missed escalation is the costly error. These numbers are the launch criteria.`, () => {
      grid2.hide(); kText.hide(); card.hide();
      bars1.show(); barHead.show();
      need1.forEach((t) => t.show().pulse());
    });

    s.step('Run the baseline', `Run all ${TOTAL} cases through version 1 and compare each decision with the agreed label. Green passed, red failed. Pass rates: ${baseRate[0]}% typical, ${baseRate[1]}% hard, ${baseRate[2]}% escalate.`, () => {
      grid1.set({ values: signed(BASE), title: 'baseline v1 · green = pass, red = fail' });
      bars1.set({ values: baseRate });
      need1.forEach((t, i) => t.set({ text: `≥ ${THRESH[i]}% ${baseGate[i] ? '✓' : '✗'}`, tone: baseGate[i] ? 'green' : 'rose' }));
    });

    s.step('One number hides the pattern', `Overall, ${baseTot} of ${TOTAL} pass: ${pct(baseTot, TOTAL)}%. That single figure does not show that hard cases pass only half the time, or that one must-escalate claim was not escalated. Report by category.`, () => {
      overall.set({ opacity: 1, label: `Overall: ${baseTot} of ${TOTAL} = ${pct(baseTot, TOTAL)}%`, sub: 'the average says nothing about where it fails' });
      overall.pulse();
    });

    s.step('Change something, rerun everything', `The team tries ${cand.label.replace(' · ', ': ')}. The whole set is run again, not only the cases the change was aimed at. Overall it scores ${candTot} of ${TOTAL}, ${pct(candTot, TOTAL)}%, against ${pct(baseTot, TOTAL)}% before.`, () => {
      grid2.set({ opacity: 1, values: signed(cand.res), range: [-1, 1], diverging: true, tone: 'green', hl: [], title: `candidate ${cand.label}` });
      bars2.set({ opacity: 1, values: candRate });
      overall.set({ label: `Overall: v1 ${pct(baseTot, TOTAL)}%  →  ${cand.value} ${pct(candTot, TOTAL)}%`, sub: `${fixed} cases fixed, ${regress.length} broken` });
    });

    s.step('Look for regressions', regress.length
      ? `Compare case by case. Ringed above: ${fixed} old failures now fixed. Ringed below: ${regress.length} case that passed before and fails now, in the ${CATS[regress[0][0]]} row. A higher average hid a new failure of the costliest kind.`
      : `Compare case by case. Ringed above: the ${fixed} old failures that ${cand.value} fixes. No case that passed before fails now, so there are no regressions. What remains is whether each category clears its bar.`, () => {
      grid1.set({ hl: fixedCells });
      grid2.set({ hl: regress });
    });

    s.step('Check the gate', candOk
      ? `Every category clears its threshold: ${candRate[0]}%, ${candRate[1]}% and ${candRate[2]}%. This version meets the launch criteria both sides agreed in advance.`
      : `Score each category against its threshold. ${candFails.join(' and ').replace(/^./, (c) => c.toUpperCase())} ${candFails.length > 1 ? 'fall' : 'falls'} short, so ${cand.value} does not launch, even at ${pct(candTot, TOTAL)}% overall. The agreed bar decides, not the average.`, () => {
      need2.forEach((t) => t.show());
      grid1.set({ hl: [] });
      verdict.set({
        opacity: 1, tone: candOk ? 'green' : 'rose',
        label: candOk ? `Launch gate met by ${cand.value}` : `Launch gate not met by ${cand.value}`,
        sub: candOk ? 'every category clears its agreed threshold' : `below the bar: ${candFails.map((c) => `${c} ${candRate[CATS.indexOf(c)]}% < ${THRESH[CATS.indexOf(c)]}%`).join(', ')}`,
      });
      verdict.pulse();
    });

    s.step('How sure is a pass rate?', `A pass rate is an estimate. If ${k90} of ${n} cases pass, the 95% interval runs from ${lo.toFixed(1)}% to ${hi.toFixed(1)}%. ${inside ? 'A system that is really at 94% could easily produce this result.' : 'A true rate of 94% is now outside it.'} Drag the slider to change the set size.`, () => {
      s.hide(gridPhase);
      ciPlot.show();
      ciLines.forEach((t) => t.show());
    });

    s.step('Failures become cases', 'After launch, a claim is handled wrongly in production. The experts label it and it joins the set as case 25. From now on every version is tested against it, so the same mistake cannot return unnoticed.', () => {
      ciPlot.hide();
      s.hide(ciLines);
      s.show(grid1, grid2, bars1, bars2, barHead, verdict, need1, need2);
      newCase.show().pulse();
      newArrow.set({ opacity: 1, progress: 1 });
      grid2.set({ hl: regress, title: `${cand.value} · set now has ${TOTAL + 1} cases` });
    });

    s.step('The set is the contract', `Real cases, expert labels, thresholds agreed in advance, a full rerun on every change. ${candOk ? `${cand.value} clears the bar.` : `${cand.value} does not clear the bar yet.`} Whether the system is good enough is now a number the customer helped define.`, () => {
      verdict.glow();
      newArrow.set({ flow: true });
      grid1.set({ title: `baseline v1 · ${pct(baseTot, TOTAL)}% overall` });
    });
  },
};
