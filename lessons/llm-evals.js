// LLM evaluation: a dataset of tasks, repeated trials, graders, aggregation and comparison.
const TASKS = 6;
const MAXK = 5;
const SEED = 242;
// How much easier (+) or harder (−) each task is than the average, for the new and the previous version.
const OFF_NEW = [0.15, 0.05, -0.05, 0.1, -0.3, 0];
const OFF_OLD = [0.0, -0.15, -0.25, -0.05, 0.0, -0.2];
// Judge calibration: 20 transcripts labelled by experts. Rows = human verdict, columns = judge verdict.
const CAL = [[11, 1], [2, 6]];

export default {
  id: 'llm-evals',
  title: 'Evaluating LLM systems',
  tagline: 'A fixed set of tasks, graders that turn transcripts into verdicts, and a number you can compare between versions.',

  mechanism: [
    {
      h: 'An eval is a repeatable experiment',
      p: [
        'You cannot tell whether a prompt change helped by trying three inputs and reading the answers. An eval replaces that with an experiment you can rerun: a dataset of tasks, the system under test, graders, and an aggregate score.',
        'A task is an input plus either a reference answer or success criteria. Twenty to fifty tasks drawn from real failures are enough to start. The dataset stays fixed between runs, so a change in the score comes from the system and not from the questions.',
      ],
    },
    {
      h: 'Three kinds of grader',
      p: [
        'A code-based grader checks the outcome mechanically: exact or regex match, a schema check, unit tests on generated code, or the final state of the environment after an agent acted. It is fast, cheap and gives the same verdict every time.',
        'A model-based grader is another LLM given a rubric. It can judge qualities code cannot, such as tone or whether an answer is supported, but it has to be validated against human labels. Reported weaknesses include favouring the first option shown and favouring longer answers. A judge may also favour text written by the same model: the study that named this bias saw signs of it but could not confirm it from its data. Pass or fail verdicts and pairwise comparisons are more reliable than a 1 to 10 scale, and asking the judge to reason before the verdict helps.',
        'Human graders are slow and expensive, so they are used to calibrate the other two and to review samples.',
      ],
    },
    {
      h: 'Outputs vary, so repeat',
      p: [
        'The same input can pass on one run and fail on the next. Each task is therefore run k times. If a single trial succeeds with probability p and trials are independent, two aggregate metrics follow.',
        'pass@k is the chance that at least one of k trials succeeds. It fits tasks where you can retry or pick the best attempt. pass^k is the chance that all k succeed. It fits anything a customer relies on. With p = 0.75 and k = 3 the first is about 98% and the second about 42%.',
      ],
      formula: 'pass@k = 1 − (1 − p)ᵏ          pass^k = pᵏ',
    },
    {
      h: 'Compare, do not admire',
      p: [
        'A score means little alone. Its use is comparison: this version against the last one, on the same tasks. Look at per-task changes as well as the mean, because an average can rise while one important task breaks.',
        'Keep two suites. A capability suite is hard and starts with a low pass rate that you try to raise. A regression suite contains things that already work and should stay near 100% on every change.',
      ],
    },
  ],

  toolsNote: 'Every eval tool is a runner for the same loop: for each task and trial, call the system, apply graders, store the scores, and diff against an earlier run.',
  tools: [
    { name: 'promptfoo', kind: 'CLI runner', note: 'A config file lists prompts, models and test cases with assertions. It runs every combination and reports pass or fail per cell. Assertions can be code checks or model-graded rubrics.' },
    { name: 'Inspect AI', kind: 'framework', note: 'An open-source Python framework from the UK AI Security Institute. An eval is a dataset, a solver that produces the transcript and a scorer that grades it, with logs of every sample.' },
    { name: 'Braintrust · LangSmith', kind: 'platform', note: 'Hosted services that store datasets, run experiments, record a score per example and show which examples changed between two experiments.' },
    { name: 'Langfuse', kind: 'platform', note: 'Open-source tracing with datasets and scores attached to traces, so production transcripts can be turned into eval tasks.' },
    { name: 'DeepEval', kind: 'library', note: 'Writes evals as pytest-style test cases. Its built-in metrics are mostly LLM-judge prompts with a threshold.' },
    { name: 'OpenAI Evals', kind: 'framework', note: 'An open-source framework and registry of evals: a data file of samples plus a grading class, either a string match or a model-graded template.' },
  ],

  pipeline: {
    stages: ['Collect tasks', 'Run k trials', 'Grade transcripts', 'Aggregate', 'Compare with baseline', 'Ship or fix'],
    active: 2,
    note: 'Evals sit between every change and its release. The same loop runs in development on a laptop and in CI before a deploy; production traces feed new tasks back into the dataset.',
  },

  pitfalls: [
    'Trusting an LLM judge that was never compared with human labels. Measure its agreement on a labelled sample first, and recheck when the rubric or the judge model changes.',
    'Grading the path instead of the outcome. An agent that reaches the right result by an unexpected route should pass.',
    'Reading a public benchmark score as a prediction for your task. It measures someone else\'s inputs and success criteria.',
    'Running each task once. With variable outputs a single trial cannot separate a real improvement from luck.',
    'Asking a judge for a score from 1 to 10. The numbers drift between runs; pass or fail against a rubric, or a pairwise choice, is steadier.',
  ],

  takeaways: [
    'An eval is tasks, trials, graders and an aggregate, rerun on every change and compared with the previous run.',
    'Use code-based graders where the outcome can be checked mechanically, model-based graders where it cannot, and humans to calibrate both.',
    'pass@k = 1 − (1 − p)ᵏ rewards one success; pass^k = pᵏ demands consistency and falls quickly as k grows.',
    'Look at which tasks changed, not only at the mean.',
  ],

  sources: [
    { title: 'Anthropic Engineering, "Demystifying evals for AI agents"', url: 'https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents' },
    { title: 'OpenAI docs: Evaluation best practices', url: 'https://developers.openai.com/api/docs/guides/evaluation-best-practices' },
    { title: 'Yao et al., "τ-bench: A Benchmark for Tool-Agent-User Interaction in Real-World Domains" (2024), which introduces pass^k', url: 'https://arxiv.org/abs/2406.12045' },
    { title: 'Zheng et al., "Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena" (2023)', url: 'https://arxiv.org/abs/2306.05685' },
    { title: 'Inspect AI documentation', url: 'https://inspect.aisi.org.uk/' },
  ],

  build(s) {
    const { u } = s;
    const p = s.slider('p', { label: 'Per-trial success rate p', min: 0.5, max: 0.95, step: 0.05, value: 0.75 });
    const k = s.slider('k', { label: 'Trials per task k', min: 1, max: 5, step: 1, value: 3 });

    // ---- the experiment: fixed random draws, a trial passes when its draw is below the task's success rate
    const rand = u.rng(SEED);
    const draws = u.range(TASKS, () => u.range(MAXK, () => rand()));
    const outcome = (off) => draws.map((row, i) => row.map((d) => d < u.clamp(p + off[i], 0.02, 0.98)));
    const passNew = outcome(OFF_NEW);
    const passOld = outcome(OFF_OLD);
    const rate = (m, i) => m[i].slice(0, k).filter(Boolean).length / k;
    const grid = (cols) => passNew.map((row) => row.map((ok, j) => (j < cols ? (ok ? 1 : -1) : 0)));
    const trial1 = passNew.filter((r) => r[0]).length;
    const anyN = passNew.filter((r) => r.slice(0, k).some(Boolean)).length;
    const allN = passNew.filter((r) => r.slice(0, k).every(Boolean)).length;
    const perTrial = u.mean(passNew.map((_, i) => rate(passNew, i)));
    const perTrialOld = u.mean(passOld.map((_, i) => rate(passOld, i)));
    const regressed = passNew.map((_, i) => i).filter((i) => rate(passNew, i) < rate(passOld, i));
    const atLeastOne = 1 - (1 - p) ** k;
    const everyOne = p ** k;
    const calTotal = u.sum(CAL.flat());
    const calAgree = CAL[0][0] + CAL[1][1];
    const pct = (v) => (v > 0.995 && v < 1 ? 'over 99%' : `${Math.round(v * 100)}%`);
    const close = atLeastOne - everyOne < 0.16; // the two marks would print on top of each other
    const trials = `${k} trial${k > 1 ? 's' : ''}`;
    const names = u.range(TASKS, (i) => `T${i + 1}`);

    // ---- top band: one task flowing through the loop
    const task = s.box({ x: 110, y: 66, w: 180, h: 60, label: 'Task', sub: 'input + success criteria', tone: 'blue' });
    const sys = s.box({ x: 320, y: 66, w: 180, h: 60, label: 'System under test', sub: 'prompt + model + tools', tone: 'violet', opacity: 0 });
    const tr = s.box({ x: 525, y: 66, w: 170, h: 60, label: 'Transcript', sub: 'what it actually did', tone: 'ink', opacity: 0 });
    const gr = s.box({ x: 725, y: 66, w: 170, h: 60, label: 'Grader', sub: 'checks the outcome', tone: 'amber', opacity: 0 });
    const sc = s.box({ x: 910, y: 66, w: 140, h: 60, label: 'Score', sub: 'pass or fail', tone: 'green', opacity: 0 });
    const a1 = s.arrow({ from: task, to: sys, opacity: 0, progress: 0 });
    const a2 = s.arrow({ from: sys, to: tr, opacity: 0, progress: 0 });
    const a3 = s.arrow({ from: tr, to: gr, opacity: 0, progress: 0 });
    const a4 = s.arrow({ from: gr, to: sc, opacity: 0, progress: 0 });

    // ---- left: the results grid, one row per task and one column per trial
    const res = s.matrix({
      x: 240, y: 345, cell: 46, gap: 6, values: grid(0), range: [-1, 1], diverging: true, tone: 'green',
      rowLabels: names, colLabels: ['1', '2', '3', '4', '5'], title: 'task × trial',
    });
    const legend = s.text({ x: 240, y: 528, text: 'green = pass · red = fail · grey = not run', size: 13.5, tone: 'muted' });
    const cmp = s.matrix({
      x: 470, y: 345, cell: 46, gap: 6, values: names.map((_, i) => [rate(passOld, i), rate(passNew, i)]), range: [0, 1], tone: 'green',
      showValues: true, digits: 2, colLabels: ['old', 'new'], title: 'pass rate', hl: regressed.map((i) => [i, 1]), opacity: 0,
    });

    // ---- right: grader types, then judge calibration
    const g1 = s.box({ x: 770, y: 166, w: 420, h: 54, label: 'Code-based grader', sub: 'exact match, regex, schema check, unit tests', tone: 'amber', opacity: 0 });
    const g2 = s.box({ x: 770, y: 230, w: 420, h: 54, label: 'Model-based grader', sub: 'an LLM judge applies a written rubric', tone: 'violet', opacity: 0 });
    const g3 = s.box({ x: 770, y: 294, w: 420, h: 54, label: 'Human grader', sub: 'expert review, used to calibrate the other two', tone: 'teal', opacity: 0 });
    const cal = s.matrix({
      x: 740, y: 446, cell: 54, gap: 6, values: CAL, range: [0, 12], tone: 'teal', showValues: true, digits: 0,
      rowLabels: ['pass', 'fail'], colLabels: ['pass', 'fail'], title: 'rows: human · columns: judge', hl: [[1, 0]], opacity: 0,
    });
    const calText = s.text({ x: 900, y: 446, text: `agree on\n${calAgree} of ${calTotal}\n= ${pct(calAgree / calTotal)}`, size: 18, tone: 'teal', opacity: 0 });

    // ---- right: aggregates and the arithmetic of repeated trials
    const agg = s.bars({
      x: 770, y: 206, w: 420, h: 124, horizontal: true, labelW: 132, labels: ['per trial', 'at least once', `all ${k}`],
      values: [0, 0, 0], max: 1, tone: 'green', title: `share of tasks passing · k = ${k}`, opacity: 0,
    });
    const curve = s.plot({
      x: 770, y: 396, w: 420, h: 240, xRange: [1, MAXK], yRange: [0, 1.2], xLabel: 'trials per task k', title: `p = ${p} · green: at least one passes · red: all pass`,
      series: [
        { points: u.range(MAXK, (i) => [i + 1, 1 - (1 - p) ** (i + 1)]), tone: 'green', width: 3 },
        { points: u.range(MAXK, (i) => [i + 1, p ** (i + 1)]), tone: 'rose', width: 3 },
      ],
      marks: [
        { x: k, y: atLeastOne, tone: 'green', r: 7, label: close ? (k === 1 ? pct(p) : `${pct(atLeastOne)} / ${pct(everyOne)}`) : pct(atLeastOne) },
        { x: k, y: everyOne, tone: 'rose', r: 7, label: close ? '' : pct(everyOne) },
      ],
      opacity: 0,
    });
    const intro = s.text({ x: 770, y: 330, text: 'Did the last change make it better?\nAn eval answers with a number\nyou can reproduce, not an impression.', size: 21, tone: 'muted' });
    const foot = s.text({ x: 770, y: 538, text: '', size: 16, mono: true, tone: 'ink', opacity: 0 });

    s.step('A dataset of tasks', 'An eval starts with tasks: an input plus a reference answer or success criteria. Six are shown here. In practice, start with 20 to 50 drawn from real failures of your system.', () => {
      task.glow();
    });

    s.step('Run the system', 'Each task goes through the system under test: the prompt, model and tools exactly as they will ship. What comes back is a transcript of what it actually did.', () => {
      task.glow(false);
      s.show(sys, tr);
      a1.set({ opacity: 1, progress: 1 });
      a2.set({ opacity: 1, progress: 1 });
      res.set({ hl: names.map((_, i) => [i, 0]) });
    });

    s.step('Grade with code', `A grader turns each transcript into a verdict. Code-based graders check the outcome with exact or regex match, a schema, unit tests or the final state. In trial 1 of this simulated run, ${trial1} of ${TASKS} tasks pass.`, () => {
      s.show(gr, sc, g1);
      intro.hide();
      a3.set({ opacity: 1, progress: 1 });
      a4.set({ opacity: 1, progress: 1 });
      res.set({ values: grid(1), hl: [] });
      g1.pulse();
    });

    s.step('Grade with a model', 'Tone, helpfulness or whether a claim is supported cannot be checked by a regex. An LLM judge reads the transcript against a written rubric, reasons first, then returns pass or fail.', () => {
      g2.show().pulse();
      gr.set({ tone: 'violet', sub: 'code or LLM judge' });
    });

    s.step('Calibrate the judge', `A judge is a model and makes mistakes. Experts label ${calTotal} transcripts and the judge is compared with them: it agrees on ${calAgree} (${pct(calAgree / calTotal)}) and passes ${CAL[1][0]} that the experts failed. Tighten the rubric before trusting it.`, () => {
      g3.show();
      cal.show().pulse();
      calText.show();
    });

    s.step('Repeat every task', `Model output varies from run to run, so each task is run ${k === 1 ? 'more than once in a serious eval. Here k = 1: raise the slider to see repeats' : `k = ${k} times`}. Some tasks pass every time, some only now and then.`, () => {
      res.set({ values: grid(k) });
      gr.set({ tone: 'amber', sub: 'checks the outcome' });
    });

    s.step('Two ways to count', `Over ${trials}, ${anyN} of ${TASKS} tasks passed at least once and ${allN} of ${TASKS} passed every time. Which count matters depends on whether one success is enough or every run must work.`, () => {
      s.hide(g1, g2, g3, cal, calText);
      agg.set({ opacity: 1, values: [perTrial, anyN / TASKS, allN / TASKS], hl: 2, hlTone: 'rose' });
    });

    s.step('The arithmetic of repeats', k === 1
      ? `With a single trial both counts are just p = ${p}. Raise k and they split: the chance of at least one success climbs towards 1 while the chance that every trial succeeds keeps falling.`
      : `If each trial succeeds with probability p = ${p}, at least one of ${k} succeeds ${pct(atLeastOne)} of the time, but all ${k} succeed only ${pct(everyOne)}. A system people rely on is judged by the second number.`, () => {
      curve.show();
      foot.set({ opacity: 1, text: 'pass@k = 1 − (1 − p)ᵏ  ·  pass^k = pᵏ' });
    });

    s.step('Compare with the last version', `The previous version ran the same tasks. Mean pass rate ${perTrialOld.toFixed(2) === perTrial.toFixed(2) ? `stayed at ${perTrial.toFixed(2)}` : `moved from ${perTrialOld.toFixed(2)} to ${perTrial.toFixed(2)}`}. ${regressed.length ? `But ${regressed.map((i) => names[i]).join(', ')} got worse: an average can hide a broken task.` : 'No single task got worse, which the mean alone could not tell you.'}`, () => {
      cmp.show().pulse();
      legend.hide();
    });

    s.step('The eval loop', 'Tasks, trials, graders, aggregate, compare: rerun it on every change. Keep a hard capability suite to climb and a regression suite that should stay near 100%.', () => {
      [task, sys, tr, gr, sc].forEach((b) => b.glow());
      cmp.set({ hl: [] });
      agg.set({ hl: -1 });
    });
  },
};
