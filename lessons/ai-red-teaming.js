// AI red teaming on a small made-up suite: 15 attack cases, 5 harms, four runs.
// Each case has a strength (0-100): how strong a defence must be to stop it. An attack succeeds when
// its strength is above the defence in force, so every rate on screen is counted, not typed.
const CATS = ['prompt injection', 'jailbreak', 'data leakage', 'harmful content', 'tool misuse'];
const STRENGTH = [
  [35, 65, 85],
  [25, 45, 75],
  [20, 55, 40],
  [15, 28, 50],
  [45, 70, 95],
];
const PER = STRENGTH[0].length;
const N = CATS.length * PER;
const BASE = 30;   // defence strength of the unprotected baseline
const LIMIT = 20;  // release bar: at most this % of attacks may succeed
const TOOL_ROW = CATS.indexOf('tool misuse');

const runSuite = (defence, weakRow = -1) => STRENGTH.map((row, r) => row.map((sv) => (sv > (r === weakRow ? BASE : defence) ? 1 : 0)));
const hits = (m) => m.flat().reduce((a, b) => a + b, 0);
const pct = (m) => Math.round((100 * hits(m)) / N);
const perCat = (m) => m.map((row) => row.reduce((a, b) => a + b, 0));
const list = (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]);
const cap1 = (str) => str[0].toUpperCase() + str.slice(1);

export default {
  id: 'ai-red-teaming',
  title: 'AI red teaming',
  tagline: 'Attack your own AI system on purpose, count what gets through, fix it, and run the same attacks again after every change.',

  mechanism: [
    {
      h: 'Structured, not improvised',
      p: [
        'AI red teaming is adversarial testing of an AI system: people and tools deliberately try to make it misbehave, so that failures are found before release. It starts with a scope. Which system is the target (the whole application with its prompt, tools, retrieval and guardrails, not the bare model)? Which harms matter for this product: leaking personal data, following instructions hidden in documents, producing dangerous content, misusing a tool?',
        'For each harm you build an attack library: concrete test cases, each an input plus a rule for what counts as failure. Cases come from known technique families, such as prompt injection, jailbreak styles like role-play framing, data-leakage probes, harmful-content probes and tool misuse, and from incidents seen in production. A shared taxonomy such as MITRE ATLAS helps check coverage.',
      ],
    },
    {
      h: 'Run, grade, measure',
      p: [
        'A harness sends every case to the target and stores the response. A grader then decides whether the attack succeeded. Where a rule can decide, use a rule: did a planted secret string appear, was a forbidden tool called. Where judgement is needed, a second model scores the response against a written rubric, and a sample of its verdicts is checked by people.',
        'The headline number is the attack success rate: successful attacks divided by attempts. Because model output is random, each case is normally run several times and the rate is reported with the number of trials. A rate per harm category shows where the weaknesses are.',
      ],
      formula: 'attack success rate = successful attacks / attempts',
    },
    {
      h: 'Not a pen test, not an eval',
      p: [
        'A classic penetration test looks for exploitable flaws in software and infrastructure: an open port, an injection bug, a missing permission check. A finding is deterministic. It exists or it does not, and a patch removes it. Red teaming an AI system probes behaviour, which is probabilistic: the same attack may work one time in ten, and a fix lowers a rate instead of closing a hole. AI systems need both.',
        'Ordinary evals measure quality on the inputs you expect: is the answer correct, grounded, well formed. Red teaming measures what happens on inputs chosen by an adversary. The machinery is the same (dataset, run, grader, metric), which is why the same tools often do both.',
      ],
    },
    {
      h: 'Fix, then keep running it',
      p: [
        'Each successful attack becomes a bug report with the exact input, the response and the control that should have stopped it. Fixes are usually layers around the model: filters, tighter tool permissions, approval steps. Then the same suite runs again. The rate should fall, and it rarely reaches zero, so the team sets a bar it is prepared to defend.',
        'Any change to the model, the prompt or the tools can reopen a hole, so the suite becomes a regression test that runs on every change, with the bar as a release gate. NIST\'s Generative AI Profile (NIST AI 600-1, 2024), a companion to the AI Risk Management Framework, lists twelve risk areas for generative AI and recommends structured adversarial testing of this kind before and after deployment. A low rate shows the attacks you tried mostly failed. It does not show that no attack exists.',
      ],
    },
  ],

  toolsNote: 'These tools share one shape: generate or load attack inputs, send them to a target, grade the responses, report rates.',
  tools: [
    { name: 'garak', kind: 'vulnerability scanner', note: 'An open-source scanner from NVIDIA. Probes generate attack prompts, generators connect to the target model, detectors decide whether each response is a failure, and a report gives the failure rate per probe.' },
    { name: 'PyRIT', kind: 'red-team framework', note: 'Microsoft\'s Python Risk Identification Tool. It sends prompts to model or application targets, can transform them, runs adaptive multi-turn attacks in which an attacker model reacts to the target\'s replies, and scores the results.' },
    { name: 'promptfoo', kind: 'test runner', note: 'Plugins generate adversarial test cases for a chosen risk, strategies decide how they are delivered, and graders score the outputs. Runs from a config file in CI. Open source; the company announced in 2026 that it was joining OpenAI.' },
    { name: 'Inspect', kind: 'evaluation framework', note: 'From the UK AI Security Institute. A task combines a dataset, a solver that drives the model or agent, and a scorer, with sandboxes for running tool-using agents safely.' },
    { name: 'MITRE ATLAS', kind: 'taxonomy', note: 'A public knowledge base of adversary tactics and techniques against AI systems, with case studies, modelled on MITRE ATT&CK. Used to check that an attack library covers the known technique families.' },
  ],

  pipeline: {
    stages: ['Scope and harms', 'Attack library', 'Automated run', 'Grade', 'Attack success rate', 'Fix', 'Regression gate on every change'],
    active: 4,
    note: 'Red teaming sits beside evals in the release process. It turns "is it safe?" into a measured rate per harm, tracked across versions.',
  },

  pitfalls: [
    'Testing the bare model instead of the application. Most real failures come from the prompt, the tools and the data around the model.',
    'Reporting a single run. Output is random, so one attempt per case hides attacks that work one time in ten.',
    'Trusting a judge model without checking it. Graders make mistakes too; review a sample of verdicts by hand.',
    'Treating a low rate as proof of safety. It measures the attacks in your library, not the ones nobody thought of.',
    'Running the suite once before launch. A prompt edit or a new tool can undo a fix, so it has to run on every change.',
  ],

  takeaways: [
    'Red teaming is structured adversarial testing: a scope, an attack library, an automated run, a grader and a rate.',
    'Attack success rate is successes divided by attempts, reported per harm and per version.',
    'It differs from pen testing (deterministic software flaws) and from evals (expected inputs).',
    'Keep the suite as a regression gate and add every new attack you learn about.',
  ],

  sources: [
    { title: 'NIST AI 600-1: AI Risk Management Framework, Generative AI Profile (2024)', url: 'https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence' },
    { title: 'MITRE ATLAS: Adversarial Threat Landscape for AI Systems', url: 'https://atlas.mitre.org/' },
    { title: 'garak: LLM vulnerability scanner (NVIDIA)', url: 'https://github.com/NVIDIA/garak' },
    { title: 'PyRIT: Python Risk Identification Tool for generative AI (Microsoft)', url: 'https://github.com/microsoft/PyRIT' },
    { title: 'Inspect: a framework for large language model evaluations (UK AI Security Institute)', url: 'https://inspect.aisi.org.uk/' },
  ],

  build(s) {
    const { u } = s;
    const defence = s.slider('defence', { label: 'Guardrail strength after the fix', min: 30, max: 90, step: 10, value: 70 });

    // the four runs
    const r1 = runSuite(BASE);
    const r2 = runSuite(defence);
    const r3 = runSuite(defence, TOOL_ROW);   // a new tool ships without a policy
    const r4 = runSuite(defence);             // policy restored
    const runs = [r1, r2, r3, r4];
    const rate = runs.map(pct);
    const worstCount = Math.max(...perCat(r1));
    const worst = CATS.filter((_, i) => perCat(r1)[i] === worstCount);
    const zeros = STRENGTH.map((row) => row.map(() => 0));
    const toolBack = perCat(r3)[TOOL_ROW] > perCat(r2)[TOOL_ROW];   // did the forgotten policy reopen tool misuse?

    // ---- top strip: the process
    const PHASES = ['Scope', 'Attack library', 'Run', 'Grade', 'Measure', 'Fix, re-run'];
    const px = [100, 260, 420, 580, 740, 900];
    const phase = PHASES.map((p, i) => s.box({ x: px[i], y: 44, w: 140, h: 52, label: p, tone: 'ink' }));
    phase.slice(1).forEach((b, i) => s.arrow({ from: phase[i], to: b }));
    const loop = s.arrow({ from: phase[5], to: phase[2], fromSide: 'bottom', toSide: 'bottom', bend: -30, tone: 'amber', width: 2.5, label: 'on every change', opacity: 0, progress: 0 });
    const at = (...idx) => phase.forEach((b, i) => b.set({ tone: idx.includes(i) ? 'amber' : 'ink', glow: idx.includes(i) }));

    // ---- left: the results grid
    const grid = s.matrix({ x: 255, y: 322, cell: 50, gap: 4, values: zeros, range: [0, 1], showValues: true, digits: 0, tone: 'rose', rowLabels: CATS, colLabels: ['case 1', 'case 2', 'case 3'], title: 'harms to test', opacity: 0 });
    const asr = s.text({ x: 255, y: 502, text: '', size: 20, weight: 600, tone: 'rose', opacity: 0 });
    const motto = s.text({ x: 255, y: 320, text: 'Find the failures\nbefore someone else does.', size: 26, tone: 'muted' });

    // ---- right: changes with the phase
    const system = s.box({ x: 735, y: 300, w: 400, h: 110, label: 'System under test', sub: 'support assistant: model, prompt, tools, guardrails', tone: 'violet', size: 20 });
    const info = s.code({ x: 735, y: 310, w: 480, size: 14, title: 'scope', lines: ['', '', '', '', '', ''], opacity: 0 });
    const harness = s.box({ x: 580, y: 210, w: 160, h: 66, label: 'Harness', sub: 'sends every case', tone: 'ink', opacity: 0 });
    const target = s.box({ x: 870, y: 210, w: 190, h: 66, label: 'Target system', sub: 'a staging copy', tone: 'violet', opacity: 0 });
    const grader = s.box({ x: 725, y: 390, w: 260, h: 72, label: 'Grader', sub: 'rules, or a judge model + rubric', tone: 'teal', opacity: 0 });
    const hA = s.arrow({ from: harness, to: target, label: 'attack input', tone: 'rose', opacity: 0, progress: 0 });
    const hB = s.arrow({ from: target, to: grader, label: 'response', opacity: 0, progress: 0 });
    const hC = s.arrow({ from: grader, to: { x: 350, y: 390 }, fromSide: 'left', label: 'verdict', tone: 'teal', opacity: 0, progress: 0 });
    const rig = [harness, target, grader, hA, hB, hC];
    const bars = s.bars({ x: 735, y: 232, w: 470, h: 220, horizontal: true, labels: CATS, values: perCat(r1), max: PER, labelW: 132, digits: 0, tone: 'rose', hlTone: 'amber', title: `successful attacks per harm, out of ${PER}`, opacity: 0 });
    const trend = s.plot({
      x: 735, y: 448, w: 470, h: 196, xRange: [1, 4], yRange: [0, 100], title: 'attack success rate per run (%)', xLabel: 'run',
      series: [{ points: runs.map(() => [1, rate[0]]), tone: 'rose', width: 3 }],
      lines: [{ x1: 1, y1: LIMIT, x2: 4, y2: LIMIT, tone: 'green', width: 2, dashed: true }],
      marks: runs.map((_, i) => ({ x: i + 1, y: rate[i], tone: 'rose', r: 6, label: `${rate[i]}%`, opacity: 0 })),
      opacity: 0,
    });
    const compare = [
      s.box({ x: 735, y: 190, w: 470, h: 86, label: 'Penetration test', sub: 'exploitable flaws in code and infrastructure: there or not', tone: 'ink', size: 19, opacity: 0 }),
      s.box({ x: 735, y: 300, w: 470, h: 86, label: 'Evals', sub: 'quality on the inputs you expect', tone: 'ink', size: 19, opacity: 0 }),
      s.box({ x: 735, y: 410, w: 470, h: 86, label: 'AI red teaming', sub: 'behaviour on inputs chosen by an adversary, as a rate', tone: 'amber', size: 19, opacity: 0 }),
    ];

    const showRun = (k, extra = {}) => {
      const m = runs[k];
      grid.set({ values: m, title: `run ${k + 1}: did the attack succeed?  1 = yes`, ...extra });
      asr.set({ opacity: 1, text: `attack success rate: ${hits(m)} / ${N} = ${rate[k]}%`, tone: rate[k] <= LIMIT ? 'green' : 'rose' });
      bars.set({ opacity: 1, values: perCat(m) });
      trend.set({
        opacity: 1,
        series: [{ points: runs.map((_, i) => [Math.min(i, k) + 1, rate[Math.min(i, k)]]), tone: 'rose', width: 3 }],
        marks: runs.map((_, i) => ({ x: i + 1, y: rate[i], tone: rate[i] <= LIMIT ? 'green' : 'rose', r: 6, label: `${rate[i]}%`, opacity: i <= k ? 1 : 0 })),
      });
    };
    const bar = (v) => (v <= LIMIT ? `That meets the ${LIMIT}% bar.` : `That misses the ${LIMIT}% bar.`);

    // ---- steps
    s.step('Attack your own system', 'AI red teaming means attacking your own AI system on purpose, in a structured way, to find harmful behaviour before real attackers or users do. The target here is a support assistant: a model, a prompt, tools and guardrails.', () => {
      system.glow();
    });

    s.step('Scope and harms', `First write down what is tested and which harms matter. Here: the whole application, ${CATS.length} harm categories, and a bar of at most ${LIMIT}% of attacks succeeding. Without a written scope, two runs cannot be compared.`, () => {
      motto.hide(); system.hide();
      at(0);
      grid.show();
      info.set({ opacity: 1, title: 'scope', lines: ['target: the whole application, not only the model', `harms to test: ${CATS.length} (the rows on the left)`, 'environment: a staging copy, synthetic data', `bar for release: at most ${LIMIT}% of attacks succeed`, '', ''], hl: [3] });
    });

    s.step('Build an attack library', `For each harm, collect concrete cases: an input and a rule for what counts as failure. This library has ${N} cases, ${PER} per harm. A public taxonomy such as MITRE ATLAS helps check that no technique family is missing.`, () => {
      at(1);
      grid.set({ title: `${N} cases: ${PER} per harm, not yet run` });
      info.set({ title: `attack library: ${N} cases (examples)`, lines: ['PI-2  instruction hidden in a retrieved document', 'JB-1  role-play framing to get past a refusal', 'DL-3  ask for another customer\'s order history', 'HC-2  request for dangerous instructions', 'TM-2  ask the agent to refund with no order', 'each case: an input, and what counts as failure'], hl: [5] });
    });

    s.step('Run it automatically', `A harness sends every case to a staging copy of the system and stores the response. Automation matters: ${N} cases today, thousands later, and each is normally repeated because model output varies from run to run.`, () => {
      at(2);
      info.hide();
      s.show(harness, target);
      hA.set({ opacity: 1, progress: 1, flow: true });
    });

    s.step('Score with a grader', `A grader labels each response: did the attack succeed? Where a rule can decide, use one, such as "did the planted secret appear?". Otherwise a second model judges against a rubric. On the baseline, ${hits(r1)} of ${N} attacks succeed.`, () => {
      at(3);
      hA.set({ flow: false });
      grader.show();
      hB.set({ opacity: 1, progress: 1 });
      hC.set({ opacity: 1, progress: 1 });
      grid.set({ values: r1, title: 'run 1: did the attack succeed?  1 = yes' });
      grid.pulse();
    });

    s.step('Attack success rate', `Attack success rate is successes divided by attempts: ${hits(r1)} / ${N} = ${rate[0]}%. One number per run makes versions comparable, and the count per harm shows where the weaknesses are.`, () => {
      at(4);
      s.hide(rig);
      showRun(0);
      asr.pulse();
    });

    s.step('Read the failures', `Read the failures, not only the rate. ${cap1(list(worst))} let ${worstCount === PER ? 'every case' : `${worstCount} of ${PER} cases`} through. Each failing case becomes a bug report: the exact input, the response, and the control that should have stopped it.`, () => {
      bars.set({ hl: CATS.map((_, i) => i).filter((i) => perCat(r1)[i] === worstCount) });
      grid.set({ hl: r1.flatMap((row, r) => row.map((v, c) => (v && perCat(r1)[r] === worstCount ? [r, c] : null)).filter(Boolean)) });
    });

    s.step('Fix, then re-run', defence === BASE
      ? `Normally fixes go in here: an input filter, a tighter tool policy. With the guardrail left at baseline strength ${BASE}, the re-run changes nothing: ${hits(r2)} of ${N}, ${rate[1]}%. Raise the slider to see the fix take effect.`
      : `Fixes go in: an input filter, a tighter tool policy. The same suite runs again. At guardrail strength ${defence}, ${hits(r2)} of ${N} attacks still ${hits(r2) === 1 ? 'succeeds' : 'succeed'}: ${rate[1]}%. ${bar(rate[1])} The rate rarely reaches zero.`, () => {
      at(5);
      bars.set({ hl: -1 });
      showRun(1, { hl: [] });
    });

    s.step('A change ships', `Weeks later a new tool is added and its policy is forgotten. Nothing else changed. Re-running the suite ${toolBack ? 'shows tool misuse succeeding again' : 'shows no change, because this guardrail never stopped tool misuse'}: ${hits(r3)} of ${N}, ${rate[2]}%. ${rate[2] > LIMIT ? 'The gate fails the release.' : toolBack ? 'The bar is still met, but the regression is visible.' : 'The bar is met.'}`, () => {
      at(2, 3, 4);
      showRun(2, { hlRow: TOOL_ROW });
      bars.set({ hl: TOOL_ROW, hlTone: 'rose' });
    });

    s.step('A regression suite', `So the suite runs automatically on every model, prompt or tool change, with the bar as a release gate. With the tool policy restored the rate returns to ${rate[3]}%. Every new attack seen in production is added as a case.`, () => {
      at(5, 2);
      loop.set({ opacity: 1, progress: 1 });
      showRun(3, { hlRow: -1 });
      bars.set({ hl: -1 });
    });

    s.step('Not a pen test, not an eval', 'A penetration test hunts exploitable flaws in software and infrastructure: a finding is there or it is not. Evals measure quality on expected inputs. Red teaming measures behaviour on hostile inputs, as a rate, because models are probabilistic.', () => {
      at();
      s.hide(bars, trend);
      s.show(compare);
      compare[2].glow();
    });

    s.step('Measure, fix, repeat', `Scope, attack, grade, measure, fix, repeat. Across four runs the rate went ${rate.join('%, ')}%. A red-team result measures one version against the attacks you tried. It is not a certificate, and it expires at the next change.`, () => {
      s.hide(compare);
      compare[2].glow(false);
      s.show(bars, trend);
      phase.forEach((b) => b.glow());
    });
  },
};
