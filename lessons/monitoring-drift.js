// Monitoring and drift: the population stability index computed bin by bin, then tracked
// week by week next to accuracy, for a covariate shift and for a concept drift.
const EDGES = [20, 40, 60, 80, 100];
const BINS = ['<20', '20-40', '40-60', '60-80', '80-100', '>100'];
const REF_MEAN = 60, SD = 25;      // payment amount in the training data: Normal(60, 25)
const RULE = 80;                   // what the model learned: flag payments above 80
const CEILING = 0.95;              // 5% of labels are noise, so 95% is the best possible accuracy
const WEEKS = 8, LABEL_DELAY = 3;

// standard normal CDF (Abramowitz & Stegun 7.1.26 approximation of erf)
function phi(z) {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const erf = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return z >= 0 ? 0.5 * (1 + erf) : 0.5 * (1 - erf);
}
const shares = (mean) => {
  const c = [0, ...EDGES.map((e) => phi((e - mean) / SD)), 1];
  return BINS.map((_, i) => c[i + 1] - c[i]);
};
const terms = (a, e) => a.map((ai, i) => (ai - e[i]) * Math.log(ai / e[i]));
// accuracy of the fixed rule "flag above 80" when fraud really starts above `boundary`
const accuracy = (mean, boundary) => CEILING - (2 * CEILING - 1) * Math.abs(phi((boundary - mean) / SD) - phi((RULE - mean) / SD));

export default {
  id: 'monitoring-drift',
  title: 'Monitoring and data drift',
  tagline: 'A deployed model is frozen; the world is not. Monitoring measures how far production has moved from training.',

  mechanism: [
    {
      h: 'Why a working model stops working',
      p: [
        'A model is a snapshot of the data it was trained on. After deployment its weights stay fixed while customers, prices, products and fraudsters keep changing. Nothing crashes when this happens. The service still returns predictions with HTTP 200; they are just less right.',
        'Three things can move. Covariate shift: the distribution of inputs P(X) changes. Label or prior shift: the mix of outcomes P(Y) changes. Concept drift: the relationship P(Y|X) changes, so the same input now deserves a different answer.',
      ],
    },
    {
      h: 'Measuring input drift',
      p: [
        'For each feature, and for the model\'s predictions, keep a reference window (usually the training data) and compare it with a recent production window. Bin the values, compute the share of rows in each bin for both windows, and reduce the difference to one number.',
        'The population stability index does this with one term per bin. A term is zero when the shares match and positive whether the bin grew or shrank. The sum is the same as the KL divergence measured in both directions and added. Other common statistics are the Kolmogorov-Smirnov test, which uses the largest gap between the two cumulative distributions, and the Jensen-Shannon divergence.',
      ],
      formula: 'PSI = Σ over bins of (aᵢ − eᵢ) · ln(aᵢ / eᵢ)      e = reference share, a = actual share',
    },
    {
      h: 'Thresholds and alerts',
      p: [
        'The statistic is computed on a schedule and compared with a threshold. A widely used convention reads a PSI below 0.1 as stable, 0.1 to 0.25 as a moderate shift and above 0.25 as a significant one. These are industry rules of thumb, not statistical guarantees, and the value depends on how you bin.',
        'Significance tests have the opposite weakness: with millions of rows they flag differences far too small to matter. Either way the alert is a prompt to look, not a verdict.',
      ],
    },
    {
      h: 'Inputs are a proxy; outcomes are the truth',
      p: [
        'What you care about is accuracy, and accuracy needs ground-truth labels, which often arrive days or weeks after the prediction. Input drift is monitored because it is available immediately.',
        'The proxy fails in both directions. Inputs can drift without hurting accuracy, and accuracy can fall with no input drift at all when the concept changes. So a monitoring setup tracks the inputs, the predictions and, as labels arrive, the real performance. A broken schema (a missing or unexpected column) should stop the pipeline; a shift in values should trigger investigation or retraining.',
      ],
    },
  ],

  toolsNote: 'All of these compute statistics over two windows of logged data and compare them with thresholds. They differ in what they log and where the alert goes.',
  tools: [
    { name: 'Evidently', kind: 'library', note: 'Takes a reference and a current dataframe and picks a drift test per column: by default Kolmogorov-Smirnov or chi-squared on small samples, Wasserstein distance or Jensen-Shannon divergence on larger ones, with PSI and others selectable. It reports which columns crossed their threshold.' },
    { name: 'NannyML', kind: 'library', note: 'Estimates model performance before labels arrive, using the model\'s own confidence scores, and separately detects multivariate input drift.' },
    { name: 'whylogs', kind: 'logging library', note: 'Builds compact statistical profiles of each batch (counts, quantile sketches, missing values) so windows can be compared without storing raw rows. WhyLabs, the company behind it, has discontinued operations; the library stays open source, with no commits to its repository since January 2025.' },
    { name: 'Arize · Fiddler', kind: 'monitoring platform', note: 'Hosted services that ingest predictions, features and later labels, compute drift and performance per slice, and send alerts.' },
    { name: 'Prometheus + Grafana', kind: 'metrics and dashboards', note: 'Collect operational time series such as latency, error rate and throughput, and fire alerts on rules. Drift metrics can be exported to them as ordinary gauges.' },
  ],

  pipeline: {
    stages: ['Train (reference saved)', 'Deploy', 'Log inputs + predictions', 'Compare windows', 'Alert', 'Investigate', 'Retrain or fix'],
    active: 3,
    note: 'Monitoring closes the loop of the ML lifecycle: it is what tells the training pipeline that the snapshot it produced is going out of date.',
  },

  pitfalls: [
    'Treating input drift as proof of damage. Inputs can move while the learned relationship still holds; check performance before retraining.',
    'Watching only inputs. Concept drift changes the right answer without changing the inputs, so only outcome metrics reveal it.',
    'Reading PSI 0.1 and 0.25 as statistical facts. They are conventions, and the index changes with the number and placement of bins.',
    'Running significance tests on huge samples. With enough rows every tiny difference is "significant"; look at effect size.',
    'Forgetting label delay. Accuracy measured today describes the model as it was when those labels were generated, often weeks ago.',
  ],

  takeaways: [
    'Drift detection compares a recent production window with a reference window, feature by feature.',
    'PSI sums (a − e)·ln(a/e) over bins; it is zero when nothing moved and grows with any change in shares.',
    'Input drift is an early warning that needs no labels; real performance needs labels and arrives late.',
    'Covariate shift moves the inputs, concept drift moves the right answer, and a monitor has to watch for both.',
  ],

  sources: [
    { title: 'Chip Huyen, "Designing Machine Learning Systems" (2022), ch. 8: data distribution shifts and monitoring', url: 'https://raw.githubusercontent.com/chiphuyen/dmls-book/main/summary.md' },
    { title: 'Google Cloud, "MLOps: Continuous delivery and automation pipelines in machine learning" (data validation: schema skew and value skew)', url: 'https://docs.cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning' },
    { title: 'Evidently documentation', url: 'https://docs.evidentlyai.com/introduction' },
    { title: 'NannyML documentation', url: 'https://nannyml.readthedocs.io/en/stable/' },
  ],

  build(s) {
    const { u } = s;
    const kind = s.select('kind', { label: 'What changes in production', options: [{ value: 'covariate', label: 'Covariate shift: the inputs move' }, { value: 'concept', label: 'Concept drift: the right answer moves' }], value: 'covariate' });
    const amt = s.slider('amt', { label: 'Size of the change by week 8 (amount units)', min: 0, max: 40, step: 5, value: 15 });
    const cov = kind === 'covariate';

    // ---- the real computation
    const ref = shares(REF_MEAN);
    const change = u.range(WEEKS, (i) => amt * u.clamp((i + 1 - 3) / 5, 0, 1)); // weeks 1-3 calm, then a ramp
    const meanAt = (i) => REF_MEAN + (cov ? change[i] : 0);
    const ruleAt = (i) => RULE + (cov ? 0 : change[i]);
    const psiW = change.map((_, i) => u.sum(terms(shares(meanAt(i)), ref)));
    const accW = change.map((_, i) => accuracy(meanAt(i), ruleAt(i)));
    const now = shares(meanAt(WEEKS - 1));
    const t = terms(now, ref);
    const psi = u.sum(t);
    const moved = psi > 1e-6;
    const top = moved ? t.indexOf(Math.max(...t)) : 4;
    const ratios = now.map((a, i) => a / ref[i]);
    const topGrow = ratios.indexOf(Math.max(...ratios)); // the bin whose share grew most in proportion
    const status = (v) => (v > 0.25 ? 'significant shift' : v >= 0.1 ? 'moderate: watch' : 'stable');
    const statusTone = (v) => (v > 0.25 ? 'rose' : v >= 0.1 ? 'amber' : 'green');
    const alertWeek = psiW.findIndex((v) => v > 0.25);
    const known = WEEKS - LABEL_DELAY; // newest week with labels, seen from week 8
    const yMax = Math.max(0.4, Math.max(...psiW) * 1.2);
    const pct = (v) => (v * 100).toFixed(1);

    // ---- phase 1: one window against the reference
    const refBars = s.bars({ x: 500, y: 270, w: 760, h: 420, values: ref, labels: BINS, max: 0.5, digits: 2, tone: 'blue', title: 'reference window · training data' });
    const nowBars = s.bars({ x: 215, y: 400, w: 390, h: 205, values: ref.map(() => 0), labels: BINS, max: 0.5, digits: 2, tone: 'teal', title: 'production window · last 7 days', opacity: 0 });
    const axisNote = s.text({ x: 500, y: 512, text: 'share of payments in each amount bin', size: 14, tone: 'muted' });
    const shareM = s.matrix({ x: 548, y: 302, cell: 54, gap: 4, values: ref.map((e, i) => [e, now[i]]), range: [0, 0.5], showValues: true, digits: 3, tone: 'blue', rowLabels: BINS, colLabels: ['e ref', 'a now'], title: 'share per bin', opacity: 0 });
    const termM = s.matrix({ x: 694, y: 302, cell: 54, gap: 4, values: t.map(() => [0]), range: [0, Math.max(0.12, ...t)], showValues: true, digits: 3, tone: 'amber', colLabels: ['term'], title: 'per bin', opacity: 0 });
    const formula = s.text({ x: 640, y: 512, text: 'term = (a − e) · ln(a / e)', mono: true, size: 16, tone: 'ink', opacity: 0 });
    const psiLabel = s.text({ x: 868, y: 176, text: 'PSI = sum of terms', size: 15, tone: 'muted', opacity: 0 });
    const psiNum = s.number({ x: 868, y: 226, value: 0, digits: 3, size: 42, weight: 700, tone: 'ink', opacity: 0 });
    const psiStatus = s.text({ x: 868, y: 276, text: status(psi), size: 18, weight: 600, tone: statusTone(psi), opacity: 0 });
    const legend = s.text({ x: 868, y: 384, text: 'rule of thumb\n< 0.10   stable\n0.10–0.25   watch\n> 0.25   investigate', size: 14, mono: true, tone: 'muted', opacity: 0 });

    // ---- phase 2: week by week
    const band = (o) => [
      { x0: 1, x1: WEEKS, y0: 0, y1: 0.1, tone: 'green', opacity: 0.14 * o },
      { x0: 1, x1: WEEKS, y0: 0.1, y1: 0.25, tone: 'amber', opacity: 0.14 * o },
      { x0: 1, x1: WEEKS, y0: 0.25, y1: yMax, tone: 'rose', opacity: 0.12 * o },
    ];
    const psiPlot = s.plot({
      x: 300, y: 280, w: 560, h: 478, xRange: [0, WEEKS], yRange: [0, yMax], xLabel: 'week', title: 'PSI of amount · one window per week', opacity: 0,
      regions: band(1),
      series: [{ points: psiW.map((v, i) => [i + 1, 0]), tone: 'teal', width: 3 }],
      lines: [{ x1: 1, y1: 0.25, x2: WEEKS, y2: 0.25, tone: 'rose', width: 1.5, dashed: true, opacity: 1 }],
      marks: [{ x: 1, y: 0, tone: 'rose', r: 8, label: '', opacity: 0 }],
    });
    const accPlot = s.plot({
      x: 300, y: 420, w: 560, h: 240, xRange: [0, WEEKS], yRange: [0.6, 1], xLabel: 'week', title: `accuracy · labels arrive ${LABEL_DELAY} weeks late`, opacity: 0,
      series: [{ points: accW.map((v, i) => [Math.min(i + 1, known), accW[Math.min(i, known - 1)]]), tone: 'violet', width: 3 }],
      lines: [{ x1: known, y1: 0.6, x2: known, y2: 1, tone: 'muted', width: 1.5, dashed: true, opacity: 1 }],
      marks: [{ x: known, y: accW[known - 1], tone: 'violet', r: 7, label: 'newest labels', opacity: 1 }],
    });
    const accLabel = s.text({ x: 790, y: 336, text: `accuracy, week ${known}`, size: 15, tone: 'muted', opacity: 0 });
    const accNum = s.number({ x: 790, y: 386, value: accW[known - 1] * 100, digits: 1, suffix: '%', size: 42, weight: 700, tone: 'violet', opacity: 0 });
    const accNote = s.text({ x: 790, y: 436, text: `weeks ${known + 1} to ${WEEKS}: not known yet`, size: 15, tone: 'muted', opacity: 0 });
    const kinds = [
      ['Covariate shift', 'P(X) changes: the inputs look different', 'teal'],
      ['Label shift', 'P(Y) changes: the mix of outcomes moves', 'muted'],
      ['Concept drift', 'P(Y | X) changes: same input, new answer', 'violet'],
    ].map(([label, sub, tone], i) => s.box({ x: 790, y: 104 + i * 112, w: 364, h: 92, label, sub, tone, size: 19, opacity: 0 }));
    const closing = s.text({ x: 790, y: 470, text: 'watch inputs, predictions\nand, when labels arrive, outcomes', size: 17, tone: 'ink', opacity: 0 });

    s.step('What the model learned from', `A fraud model was trained on card payments whose amounts looked like this: most between 40 and 80. The share of payments in each bin is saved as the reference. The model learned one rule: flag payments above ${RULE}.`, () => {});

    s.step('What it sees now', cov
      ? `The same histogram for the last 7 days in production. ${moved ? `Payments have grown: the average moved from ${REF_MEAN} to ${REF_MEAN + amt}, so the right-hand bins are fuller and the left-hand ones emptier.` : 'Nothing has moved: it matches the reference bin for bin.'}`
      : 'The same histogram for the last 7 days in production. The amounts look exactly as they did in training. Whatever has changed out there, it is not visible in this feature.', () => {
      refBars.set({ x: 215, y: 165, w: 390, h: 205 });
      axisNote.moveTo(215, 526);
      nowBars.set({ opacity: 1, values: now });
    });

    s.step('Compare bin by bin', `Put the shares side by side: e is the expected share from the reference, a the actual share now. ${moved ? `In proportion the bin ${BINS[topGrow]} grew most, from ${ref[topGrow].toFixed(3)} to ${now[topGrow].toFixed(3)}.` : 'Every bin is unchanged.'}`, () => {
      shareM.set({ opacity: 1, hlRow: moved ? topGrow : -1 });
    });

    s.step('One term per bin', `Each bin contributes (a − e) × ln(a / e). For ${BINS[top]}: (${now[top].toFixed(3)} − ${ref[top].toFixed(3)}) × ln(${(now[top] / ref[top]).toFixed(2)}) = ${t[top].toFixed(3)}. A term is zero when the shares match and positive whether the bin grew or shrank.`, () => {
      termM.set({ opacity: 1, values: t.map((v) => [v]), hlRow: moved ? top : -1 });
      formula.show();
    });

    s.step('Add them up: PSI', `The population stability index is the sum of the six terms: ${psi.toFixed(3)}. A common convention reads below 0.10 as stable, 0.10 to 0.25 as worth watching and above 0.25 as a real shift. That is a rule of thumb, not a statistical test.`, () => {
      shareM.set({ hlRow: -1 });
      termM.set({ hlRow: -1 });
      s.show(psiLabel, psiStatus, legend);
      psiNum.set({ opacity: 1, value: psi, tone: statusTone(psi) }).pulse();
    });

    s.step('Track it every week', `The same number is computed for each weekly window and plotted. ${cov ? (moved ? 'From week 4 the amounts creep upwards and the index climbs with them.' : 'With no change it stays flat at zero.') : 'Here it stays flat at zero in every week: the inputs never change.'}`, () => {
      s.hide(refBars, nowBars, axisNote, shareM, termM, formula, legend);
      psiPlot.set({ opacity: 1, series: [{ points: psiW.map((v, i) => [i + 1, v]), tone: 'teal', width: 3 }] });
      psiLabel.set({ x: 790, y: 82, text: `PSI, week ${WEEKS}` });
      psiNum.moveTo(790, 132);
      psiStatus.moveTo(790, 182);
    });

    s.step('Alert on a threshold', alertWeek >= 0
      ? `In week ${alertWeek + 1} the index crosses 0.25 and the monitor raises an alert. It needed no labels: it only compares inputs with inputs, so it works on the day the data arrives.`
      : `The index never crosses 0.25, so no alert fires. ${cov ? (moved ? 'By this rule the shift is too small to act on.' : 'There is no shift to detect.') : 'By this measure the model looks perfectly healthy.'}`, () => {
      const w = Math.max(alertWeek, 0);
      psiPlot.set({ marks: [{ x: w + 1, y: Math.min(psiW[w], yMax), tone: 'rose', r: 8, label: alertWeek >= 0 ? 'alert' : '', opacity: alertWeek >= 0 ? 1 : 0 }] });
      psiStatus.set({ text: alertWeek >= 0 ? `alert since week ${alertWeek + 1}` : 'no alert', tone: alertWeek >= 0 ? 'rose' : 'green' });
    });

    s.step('Accuracy needs labels', `Whether a payment really was fraud is only known weeks later. Seen from week ${WEEKS}, the newest labelled week is week ${known}, where accuracy was ${pct(accW[known - 1])}%. The last ${LABEL_DELAY} weeks are still unknown.`, () => {
      psiPlot.set({ y: 166, h: 250, xLabel: '' });
      s.show(accPlot, accLabel, accNum, accNote);
    });

    s.step('Three weeks later', cov && moved
      ? `The labels arrive and accuracy is still ${pct(accW[WEEKS - 1])}%. The inputs drifted, but the rule the model learned still holds in this example, so nothing broke. Input drift is a reason to investigate, not proof of harm.`
      : (amt > 0
        ? `The labels arrive: accuracy fell to ${pct(accW[WEEKS - 1])}%. Fraud now starts above ${RULE + amt}, not ${RULE}, so the model's rule is out of date. No input monitor could see this; only outcomes show it.`
        : `The labels arrive and accuracy is still ${pct(accW[WEEKS - 1])}%: with a change of zero, nothing moved at all.`), () => {
      accPlot.set({
        series: [{ points: accW.map((v, i) => [i + 1, v]), tone: 'violet', width: 3 }],
        lines: [{ x1: WEEKS, y1: 0.6, x2: WEEKS, y2: 1, tone: 'muted', width: 1.5, dashed: true, opacity: 0 }],
        marks: [{ x: WEEKS, y: accW[WEEKS - 1], tone: 'violet', r: 7, label: '', opacity: 1 }],
      });
      accLabel.set({ text: `accuracy, week ${WEEKS}` });
      accNum.set({ value: accW[WEEKS - 1] * 100 }).pulse();
      accNote.set({ text: accW[WEEKS - 1] < accW[0] - 0.005 ? 'the model got worse' : 'no loss of accuracy' });
    });

    s.step('Three kinds of shift', 'Covariate shift: the inputs P(X) change. Label shift: the mix of outcomes P(Y) changes. Concept drift: the link P(Y|X) changes, so the same input now deserves a different answer.', () => {
      s.hide(psiLabel, psiNum, psiStatus, accLabel, accNum, accNote);
      s.show(kinds);
    });

    s.step('Watch all three signals', `${amt > 0 ? `This run was a ${cov ? 'covariate shift: the index moved, accuracy did not' : 'concept drift: accuracy moved, the index did not'}` : 'This run had a change of zero, so neither signal moved'}. Switch the kind of change above and compare. A monitor needs inputs, predictions and outcomes to see both.`, () => {
      kinds[cov ? 0 : 2].glow();
      kinds[cov ? 2 : 0].dim();
      kinds[1].dim();
      closing.show();
    });
  },
};
