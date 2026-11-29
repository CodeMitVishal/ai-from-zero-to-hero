// Twelve emails scored by a spam model. Every metric on screen is counted from these scores.
const POS = [0.92, 0.81, 0.67, 0.55, 0.32]; // actually spam
const NEG = [0.74, 0.48, 0.41, 0.28, 0.22, 0.13, 0.06]; // actually legitimate

const counts = (t, w) => { // w = how many emails each legitimate dot stands for
  const TP = POS.filter((s) => s >= t).length, FN = POS.length - TP;
  const FP = NEG.filter((s) => s >= t).length * w, TN = NEG.length * w - FP;
  const n = TP + FN + FP + TN;
  const precision = TP + FP ? TP / (TP + FP) : 0, recall = TP / (TP + FN);
  return { TP, FN, FP, TN, n, accuracy: (TP + TN) / n, precision, recall, f1: precision + recall ? (2 * precision * recall) / (precision + recall) : 0, fpr: FP / (FP + TN), flagged: TP + FP };
};
// ROC: lower the threshold past one email at a time, highest score first.
const ROC = (() => {
  const all = [...POS.map((s) => [s, 1]), ...NEG.map((s) => [s, 0])].sort((a, b) => b[0] - a[0]);
  let tp = 0, fp = 0; const pts = [[0, 0]];
  for (const [, y] of all) { if (y) tp++; else fp++; pts.push([fp / NEG.length, tp / POS.length]); }
  return pts;
})();
const PAIRS_WON = POS.reduce((s, p) => s + NEG.filter((n) => p > n).length, 0), PAIRS = POS.length * NEG.length;
const AUC = PAIRS_WON / PAIRS;

export default {
  id: 'classification-metrics',
  title: 'Classification metrics',
  tagline: 'Count the four kinds of outcome, then choose the ratio that matches what each kind of mistake costs.',

  mechanism: [
    {
      h: 'From scores to four counts',
      p: [
        'A classifier usually outputs a score between 0 and 1, not a decision. You choose a threshold; scores at or above it are predicted positive. Comparing predictions with the truth gives four counts: true positives (TP), false positives (FP), false negatives (FN) and true negatives (TN). Laid out in a 2 × 2 table they form the confusion matrix.',
        'Every common metric is a ratio of these four numbers. They differ in which mistakes they notice.',
      ],
    },
    {
      h: 'Accuracy, precision, recall, F1',
      p: [
        'Accuracy is the share of all predictions that were right. Precision asks: of the items I flagged, how many were really positive? Recall (also called sensitivity or true positive rate) asks: of the real positives, how many did I catch? F1 is the harmonic mean of precision and recall, which is low if either one is low.',
        'Precision and recall pull against each other. Lowering the threshold flags more items, so recall rises and precision usually falls. Which matters more depends on costs: a missed tumour is worse than a false alarm; a legitimate email sent to spam is worse than one spam getting through.',
      ],
      formula: 'accuracy = (TP + TN) / n     precision = TP / (TP + FP)     recall = TP / (TP + FN)     F1 = 2PR / (P + R)',
    },
    {
      h: 'ROC and AUC: every threshold at once',
      p: [
        'The ROC curve plots the true positive rate against the false positive rate, FP / (FP + TN), as the threshold slides from 1 down to 0. A model that ranks every positive above every negative goes straight up the left edge; random scores give the diagonal.',
        'The area under the curve (ROC-AUC) has a direct meaning: it is the probability that a randomly chosen positive gets a higher score than a randomly chosen negative. 0.5 is random ranking, 1.0 is perfect ranking. It measures ranking quality and does not depend on any one threshold.',
      ],
      formula: 'TPR = TP / (TP + FN)     FPR = FP / (FP + TN)     AUC = P( score(positive) > score(negative) )',
    },
    {
      h: 'Class imbalance changes what to trust',
      p: [
        'When positives are rare, accuracy is nearly useless: with 99% negatives, predicting "negative" every time scores 99% and catches nothing. ROC-AUC can also flatter, because both of its axes are rates within one class, so piling on more negatives does not move the curve even as false alarms swamp the true hits.',
        'Precision does feel the imbalance, because its denominator mixes both classes. For rare-positive problems, look at precision and recall, the precision-recall curve and its area (average precision), alongside ROC-AUC.',
      ],
    },
  ],

  toolsNote: 'All of these count the same four numbers. They differ in how they sweep thresholds, average over classes and report the result.',
  tools: [
    { name: 'scikit-learn confusion_matrix', kind: 'function', note: 'Counts each (true label, predicted label) pair into a table. Rows are true classes and columns are predicted classes.' },
    { name: 'scikit-learn classification_report', kind: 'function', note: 'Computes precision, recall and F1 per class from that table, plus macro and weighted averages across classes.' },
    { name: 'scikit-learn roc_auc_score · roc_curve', kind: 'function', note: 'Sorts examples by score, sweeps the threshold through every distinct value to get (FPR, TPR) points, and integrates the curve with the trapezoid rule.' },
    { name: 'scikit-learn average_precision_score', kind: 'function', note: 'Summarises the precision-recall curve as the mean of precision at each threshold, weighted by the increase in recall.' },
    { name: 'TorchMetrics', kind: 'library', note: 'Accumulates the four counts batch by batch, on the GPU and across devices in distributed training, then computes the metric at the end of the epoch.' },
    { name: 'Evidently', kind: 'monitoring', note: 'Computes these metrics on production batches and compares them with a reference period to flag degradation.' },
    { name: 'MLflow evaluate', kind: 'experiment tracking', note: 'Runs a standard set of classification metrics and plots on a model and logs them with the run for comparison.' },
  ],

  pipeline: {
    stages: ['Train model', 'Score held-out data', 'Choose threshold', 'Count TP, FP, FN, TN', 'Compute metrics', 'Monitor in production'],
    active: 4,
    note: 'Metrics are computed on data the model did not train on. The threshold is a product decision made after training, using the cost of each kind of error.',
  },

  pitfalls: [
    'Reporting accuracy on imbalanced data. Always compare it with the accuracy of predicting the majority class every time.',
    'Trusting ROC-AUC alone when positives are rare. It is insensitive to class balance; check precision-recall as well.',
    'Forgetting that F1 ignores true negatives, and weights precision and recall equally whether or not your costs are equal.',
    'Treating the default threshold of 0.5 as given. It is a choice, and the right value depends on what each error costs.',
    'Choosing the threshold on the test set. That is tuning on test data; choose it on validation data.',
  ],

  takeaways: [
    'Threshold the scores, count TP, FP, FN and TN, and every metric follows from those four numbers.',
    'Precision is about the items you flagged; recall is about the positives that exist. Moving the threshold trades one for the other.',
    'ROC-AUC is the probability that a random positive outranks a random negative: 0.5 is chance, 1.0 is perfect.',
    'With rare positives, ignore accuracy and read precision and recall.',
  ],

  sources: [
    { title: 'Google Machine Learning Crash Course: Classification', url: 'https://developers.google.com/machine-learning/crash-course/classification' },
    { title: 'scikit-learn user guide: Metrics and scoring', url: 'https://scikit-learn.org/stable/modules/model_evaluation.html' },
    { title: 'Fawcett, "An introduction to ROC analysis", Pattern Recognition Letters (2006)', url: 'https://doi.org/10.1016/j.patrec.2005.10.010' },
    { title: 'Saito and Rehmsmeier, "The Precision-Recall Plot Is More Informative than the ROC Plot…" (2015)', url: 'https://doi.org/10.1371/journal.pone.0118432' },
  ],

  build(s) {
    const t = s.slider('threshold', { label: 'Decision threshold', min: 0.05, max: 0.95, step: 0.05, value: 0.5 });
    const many = s.toggle('imbalance', { label: '10× more legitimate email', value: false });
    const w = many ? 10 : 1;
    const c = counts(t, w), c1 = counts(t, 1);
    const pct = (v) => `${(v * 100).toFixed(0)}%`;
    const baseAcc = (NEG.length * w) / c.n; // "always say legitimate"

    // ---- top: the scores
    const strip = s.plot({
      x: 500, y: 118, w: 960, h: 196, xRange: [0, 1], yRange: [0, 2], ticks: false, grid: false, xLabel: 'model score: estimated probability that the email is spam',
      title: `violet: actually spam · blue: actually legitimate${many ? ' (each blue dot stands for 10 emails)' : ''}`,
      marks: [
        ...POS.map((v) => ({ x: v, y: 1.35, tone: 'violet', r: 9, label: v.toFixed(2).slice(1), opacity: 1 })),
        ...NEG.map((v) => ({ x: v, y: 0.45, tone: 'blue', r: 9, label: v.toFixed(2).slice(1), opacity: 1 })),
      ],
      lines: [{ x1: t, y1: 0, x2: t, y2: 2, tone: 'amber', width: 3.5, opacity: 0 }],
      regions: [{ x0: t, y0: 0, x1: 1, y1: 2, tone: 'amber', opacity: 0 }],
    });
    const showThreshold = (title) => strip.set({ lines: [{ x1: t, y1: 0, x2: t, y2: 2, tone: 'amber', width: 3.5, opacity: 1 }], regions: [{ x0: t, y0: 0, x1: 1, y1: 2, tone: 'amber', opacity: 1 }], ...(title ? { title } : {}) });

    // ---- bottom left: the confusion matrix as four boxes
    const CX = [188, 350], CY = [338, 432];
    const heads = [
      s.text({ x: CX[0], y: 276, text: 'predicted spam', size: 14, weight: 600, tone: 'muted', opacity: 0 }),
      s.text({ x: CX[1], y: 276, text: 'predicted legitimate', size: 14, weight: 600, tone: 'muted', opacity: 0 }),
      s.text({ x: 100, y: CY[0], text: 'actually\nspam', size: 14, weight: 600, anchor: 'end', tone: 'violet', opacity: 0 }),
      s.text({ x: 100, y: CY[1], text: 'actually\nlegitimate', size: 14, weight: 600, anchor: 'end', tone: 'blue', opacity: 0 }),
    ];
    const mk = (i, j, label, sub, tone) => s.box({ x: CX[j], y: CY[i], w: 150, h: 84, label: String(label), sub, size: 28, tone, opacity: 0 });
    const bTP = mk(0, 0, c.TP, 'TP · spam caught', 'green'), bFN = mk(0, 1, c.FN, 'FN · spam missed', 'rose');
    const bFP = mk(1, 0, c.FP, 'FP · false alarm', 'rose'), bTN = mk(1, 1, c.TN, 'TN · let through', 'green');
    const cells = [bTP, bFN, bFP, bTN];
    const formula = s.text({ x: 232, y: 516, size: 17, mono: true, text: '', opacity: 0 });

    // ---- bottom middle: the ratios
    const vals = [c.accuracy, c.precision, c.recall, c.f1];
    const upTo = (k) => vals.map((v, i) => (i <= k ? v : 0));
    const mb = s.bars({ x: 562, y: 392, w: 250, h: 300, horizontal: true, labelW: 84, labels: ['accuracy', 'precision', 'recall', 'F1'], values: [0, 0, 0, 0], max: 1, tone: 'teal', hlTone: 'amber', title: 'metrics at this threshold', opacity: 0 });

    // ---- bottom right: ROC
    const steps = ROC.slice(1).map((p, i) => ({ x0: ROC[i][0], x1: p[0], y: p[1] })).filter((r) => r.x1 > r.x0);
    const roc = s.plot({
      x: 842, y: 392, w: 276, h: 300, xRange: [0, 1], yRange: [0, 1], xLabel: 'false positive rate', yLabel: 'true positive rate', title: `ROC · amber: threshold ${t.toFixed(2)}`, opacity: 0,
      series: [{ points: ROC, tone: 'violet', width: 3, opacity: 0 }],
      lines: [{ x1: 0, y1: 0, x2: 1, y2: 1, tone: 'muted', width: 1.5, dashed: true, opacity: 1 }],
      regions: steps.map((r) => ({ x0: r.x0, x1: r.x1, y0: 0, y1: r.y, tone: 'violet', opacity: 0 })),
      marks: [{ x: c.fpr, y: c.recall, tone: 'amber', r: 8, label: '', opacity: 1 }],
    });
    const intro = s.text({ x: 500, y: 390, size: 22, tone: 'muted', text: `${many ? 'Seventy-five' : 'Twelve'} emails, each given a score by the model.\nFive are really spam, ${many ? 'seventy' : 'seven'} are legitimate.\nA score is not yet a decision.` });

    s.step('Scores, not answers', `A spam model gives each of ${POS.length + NEG.length * w} emails a score between 0 and 1. ${POS.length} are really spam and ${NEG.length}${many ? ' dots (70 emails)' : ''} are legitimate. The scores overlap: ${many ? 'some legitimate emails score' : 'one legitimate email scores'} ${Math.max(...NEG)}, one spam only ${Math.min(...POS)}.`, () => {});

    s.step('Pick a threshold', `To act, draw a line. Everything scoring ${t.toFixed(2)} or more is treated as spam; the rest is let through. The threshold is your choice, not something the model learned.`, () => {
      showThreshold(`violet: spam · blue: legitimate${many ? ' (each dot = 10 emails)' : ''} · shaded: predicted spam at threshold ${t.toFixed(2)}`);
      intro.set({ text: `score ≥ ${t.toFixed(2)}  →  predicted spam\nscore < ${t.toFixed(2)}  →  predicted legitimate` });
    });

    s.step('Four outcomes', `Compare each prediction with the truth. ${c.TP} spam caught (true positives), ${c.FN} spam missed (false negatives), ${c.FP} legitimate ${c.FP === 1 ? 'email' : 'emails'} flagged (false positives), ${c.TN} correctly let through (true negatives). This table is the confusion matrix.`, () => {
      intro.hide();
      s.show(heads, cells);
    });

    s.step('Accuracy', `Accuracy is the share of all decisions that were right: (${c.TP} + ${c.TN}) / ${c.n} = ${pct(c.accuracy)}. It treats both kinds of mistake as equal and says nothing about which kind you made.`, () => {
      bTP.glow(); bTN.glow();
      mb.set({ opacity: 1, values: upTo(0), hl: 0 });
      formula.set({ opacity: 1, text: `(TP + TN) / n = ${c.TP + c.TN}/${c.n} = ${c.accuracy.toFixed(2)}` });
    });

    s.step('Precision', c.flagged
      ? `Precision looks only at what was flagged. Of ${c.flagged} emails sent to the spam folder, ${c.TP} were spam: ${c.TP} / ${c.flagged} = ${pct(c.precision)}. Low precision means legitimate mail is going missing.`
      : 'Precision looks only at what was flagged. At this threshold nothing was flagged, so precision is 0 divided by 0, which has no defined value. The bar shows 0.', () => {
      bTN.glow(false); bFP.glow();
      mb.set({ values: upTo(1), hl: 1 });
      formula.set({ text: `TP / (TP + FP) = ${c.TP}/${c.flagged} = ${c.flagged ? c.precision.toFixed(2) : 'n/a'}` });
    });

    s.step('Recall', `Recall looks only at the real spam. Of ${POS.length} spam emails, ${c.TP} were caught: ${c.TP} / ${POS.length} = ${pct(c.recall)}. Low recall means spam is reaching the inbox.`, () => {
      bFP.glow(false); bFN.glow();
      mb.set({ values: upTo(2), hl: 2 });
      formula.set({ text: `TP / (TP + FN) = ${c.TP}/${POS.length} = ${c.recall.toFixed(2)}` });
    });

    s.step('F1', c.flagged
      ? `F1 combines the two as a harmonic mean: 2 × ${c.precision.toFixed(2)} × ${c.recall.toFixed(2)} / (${c.precision.toFixed(2)} + ${c.recall.toFixed(2)}) = ${c.f1.toFixed(2)}. It is high only when both are high, and it never looks at true negatives.`
      : 'F1 combines the two as a harmonic mean, 2PR / (P + R). With nothing flagged, precision has no defined value and recall is 0, so F1 is reported as 0. It is high only when both are high, and it never looks at true negatives.', () => {
      bFN.glow(false); bTP.glow(false);
      mb.set({ values: vals, hl: 3 });
      formula.set({ text: `2PR / (P + R) = ${c.f1.toFixed(2)}` });
    });

    s.step('One threshold, one point', `Two rates describe this threshold. True positive rate (recall): ${pct(c.recall)}. False positive rate, the share of legitimate mail flagged: ${c.FP} / ${c.FP + c.TN} = ${pct(c.fpr)}. Plot them as one point.`, () => {
      roc.show();
      mb.set({ hl: -1 });
      formula.set({ text: `FPR = FP / (FP + TN) = ${c.fpr.toFixed(2)}` });
    });

    s.step('Sweep the threshold', 'Slide the threshold from 1 down to 0. Each spam email passed moves the point up; each legitimate one moves it right. The path is the ROC curve. A lower threshold buys recall and pays in false alarms.', () => {
      roc.set({ series: [{ points: ROC, tone: 'violet', width: 3, opacity: 1 }] });
      formula.set({ opacity: 0 });
    });

    s.step('Area under the curve', `Take one spam and one legitimate email at random. The spam has the higher score in ${PAIRS_WON * w} of the ${PAIRS * w} possible pairs, so AUC = ${PAIRS_WON * w}/${PAIRS * w} = ${AUC.toFixed(2)}. 0.5 would be random ranking, 1.0 perfect. No threshold is involved.`, () => {
      roc.set({ regions: steps.map((r) => ({ x0: r.x0, x1: r.x1, y0: 0, y1: r.y, tone: 'violet', opacity: 1 })), title: `ROC · area under curve ${AUC.toFixed(2)}` });
    });

    s.step('Accuracy can lie', `A "model" that calls every email legitimate is right ${NEG.length * w} times out of ${c.n}: ${pct(baseAcc)} accuracy, with recall 0. ${many ? 'With rare positives that empty rule already looks excellent.' : 'If 99% of mail were legitimate it would score 99% and still catch nothing.'}`, () => {
      mb.set({ values: [baseAcc, 0, 0, 0], hl: 0, hlTone: 'rose', title: 'always predict "legitimate"' });
      s.spotlight(mb);
    });

    s.step('Rare positives', !c.flagged
      ? 'At this threshold nothing is flagged, so precision has no defined value however much legitimate mail there is. Lower the threshold: with rare positives precision falls, while recall, the ROC curve and AUC do not move.'
      : c.FP === 0
      ? `At this threshold no legitimate email is flagged, so precision is ${pct(c.precision)} with or without the extra legitimate mail. Lower the threshold: false alarms then multiply tenfold and precision falls, while recall, the ROC curve and AUC stay put.`
      : many
      ? `With ten times the legitimate mail, the same threshold gives ${c.FP} false alarms: precision is ${pct(c.precision)}, down from ${pct(c1.precision)}. Recall, false positive rate, the ROC curve and AUC have not moved. When positives are rare, read precision and recall.`
      : `Precision here is ${pct(c.precision)}. Switch on "10× more legitimate email": false alarms multiply and precision falls to ${pct(counts(t, 10).precision)}, while recall, the ROC curve and AUC stay exactly where they are. ROC cannot see class balance.`, () => {
      s.spotlight();
      mb.set({ values: vals, hl: 1, hlTone: 'amber', title: 'metrics at this threshold' });
      bFP.glow();
    });
  },
};
