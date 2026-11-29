// A two-sample t-test worked end to end on 8 + 8 plants, with the t distribution integrated numerically.
const A = [20.1, 22.4, 19.8, 23.5, 21.0, 18.9, 22.8, 20.7]; // growth in cm, standard fertiliser
const B0 = [21.3, 19.5, 23.9, 20.4, 22.1, 24.0, 20.9, 21.7]; // new fertiliser, before the slider's shift is added
const N = A.length, DF = 2 * N - 2;

const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const variance = (a) => { const m = mean(a); return a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1); };
// Student t density with DF degrees of freedom. Γ at integers and half-integers by recurrence.
const gamma = (x) => (x === 1 ? 1 : x === 0.5 ? Math.sqrt(Math.PI) : (x - 1) * gamma(x - 1));
const C = gamma((DF + 1) / 2) / (Math.sqrt(DF * Math.PI) * gamma(DF / 2));
const tpdf = (t) => C * (1 + (t * t) / DF) ** (-(DF + 1) / 2);
// Upper tail area P(T > t) by Simpson's rule out to t + 60, where the density is negligible.
const upper = (t) => { const n = 4000, h = 60 / n; let s = tpdf(t) + tpdf(t + 60); for (let i = 1; i < n; i++) s += tpdf(t + i * h) * (i % 2 ? 4 : 2); return (s * h) / 3; };
const pTwoSided = (t) => Math.min(1, 2 * upper(Math.abs(t)));
const critical = (alpha) => { let lo = 0, hi = 20; for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (upper(mid) > alpha / 2) lo = mid; else hi = mid; } return (lo + hi) / 2; };
const ttest = (a, b) => {
  const d = mean(b) - mean(a), sp = Math.sqrt((variance(a) + variance(b)) / 2), se = sp * Math.sqrt(2 / a.length), t = d / se;
  return { d, sp, se, t, p: pTwoSided(t) };
};

// Twenty experiments in which the null hypothesis is true: both groups come from the same distribution.
const NULL_P = (() => {
  let a = 32 >>> 0;
  const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const g = () => Math.sqrt(-2 * Math.log(Math.max(r(), 1e-12))) * Math.cos(2 * Math.PI * r());
  return Array.from({ length: 20 }, () => ttest(Array.from({ length: N }, () => 21 + 1.6 * g()), Array.from({ length: N }, () => 21 + 1.6 * g())).p).sort((x, y) => x - y);
})();

export default {
  id: 'hypothesis-testing',
  title: 'Hypothesis tests, p-values and confidence intervals',
  tagline: 'Ask how surprising your data would be if nothing were going on, and decide in advance how much surprise is enough.',

  mechanism: [
    {
      h: 'The logic: argue by contradiction',
      p: [
        'You see a difference between two groups. Samples always differ a little by chance, so the question is whether this difference is larger than chance alone would produce. A hypothesis test answers by assuming the boring explanation and checking whether the data are compatible with it.',
        'The boring explanation is the null hypothesis H₀: there is no real effect. The alternative H₁ says there is one. Before looking at the data you choose a significance level α, often 0.05: the rate of false alarms you are prepared to accept.',
      ],
    },
    {
      h: 'Test statistic and null distribution',
      p: [
        'Reduce the data to one number that measures the effect relative to the noise. For two group means this is the t statistic: the difference in means divided by its standard error. A t of 0 means no difference; a t of 3 means the difference is three standard errors wide.',
        'If H₀ were true and the experiment were repeated many times, the statistic would follow a known distribution, here Student\'s t with n₁ + n₂ − 2 degrees of freedom, provided the measurements are independent, roughly normal and equally variable in both groups. That is the null distribution: the scatter you should expect from chance alone.',
      ],
      formula: 't = (x̄_B − x̄_A) / SE        SE = s_pooled · √(1/n₁ + 1/n₂)',
    },
    {
      h: 'p-value and decision',
      p: [
        'The p-value is the area of the null distribution at least as far from zero as the statistic you observed. It is the probability, assuming H₀ is true, of data this extreme or more so. If p is below α you reject H₀; otherwise you fail to reject it, which is not the same as showing it is true.',
        'Two errors are possible. A Type I error rejects a true H₀ (a false positive); its rate is α by construction. A Type II error fails to reject a false H₀ (a missed effect); its rate is β. Power is 1 − β, the chance of detecting an effect that is really there, and it rises with sample size and effect size.',
      ],
      formula: 'p = P( |T| ≥ |t_observed|  given H₀ )        reject H₀ if p < α',
    },
    {
      h: 'Confidence intervals and many tests',
      p: [
        'A 95% confidence interval for the difference is the estimate plus or minus a critical value times the standard error. It contains exactly the effect sizes that a test at α = 0.05 would not reject, so it includes 0 precisely when p > 0.05. It is more informative than a p-value because it shows how large the effect might plausibly be.',
        'Each test at α = 0.05 has a 5% false-alarm rate. Run twenty independent tests on pure noise and the chance of at least one "significant" result is 64%. When testing many hypotheses, tighten the threshold: Bonferroni divides α by the number of tests, and the Benjamini–Hochberg procedure controls the expected share of false discoveries instead.',
      ],
      formula: 'CI = (x̄_B − x̄_A) ± t_crit · SE        P(at least one false alarm in m tests) = 1 − (1 − α)^m',
    },
  ],

  toolsNote: 'Every test function does the same four things: compute a statistic, look up its null distribution, return the tail area, and often an interval.',
  tools: [
    { name: 'SciPy stats.ttest_ind', kind: 'function', note: 'Computes the two-sample t statistic and its two-sided p-value from the t distribution. equal_var=False switches to Welch\'s version, which does not assume equal variances.' },
    { name: 'SciPy stats.mannwhitneyu', kind: 'function', note: 'A rank-based alternative: it tests whether values in one group tend to be larger, without assuming a normal shape.' },
    { name: 'SciPy stats.chi2_contingency', kind: 'function', note: 'For counts in categories: compares the observed table with the one expected if rows and columns were independent, using the chi-squared distribution.' },
    { name: 'statsmodels', kind: 'library', note: 'Tests with confidence intervals and effect sizes attached, power calculations, and multipletests for Bonferroni and Benjamini–Hochberg corrections.' },
    { name: 'pingouin', kind: 'library', note: 'One call returns the statistic, degrees of freedom, p-value, confidence interval, effect size and power in a single table.' },
    { name: 'Permutation and bootstrap in NumPy', kind: 'method', note: 'Build the null distribution by brute force: shuffle the group labels thousands of times and see how often the shuffled difference beats the real one.' },
    { name: 'R t.test', kind: 'function', note: 'The reference implementation many textbooks use; Welch\'s test is its default.' },
  ],

  pipeline: {
    stages: ['State H₀, H₁ and α', 'Collect data', 'Compute test statistic', 'p-value from null distribution', 'Decide and report the interval'],
    active: 3,
    note: 'The hypotheses, the metric and α are fixed before the data are seen. Choosing them afterwards, to fit what the data show, invalidates the p-value.',
  },

  pitfalls: [
    'Reading p as the probability that H₀ is true. It is the probability of data this extreme if H₀ is true, a statement about the data, not about the hypothesis.',
    'Treating "not significant" as "no effect". A small study can easily miss a real effect; look at the width of the confidence interval.',
    'Treating "significant" as "important". With enough data a trivially small difference becomes statistically significant. Report the effect size.',
    'Saying there is a 95% probability that the true value lies in this particular interval. The 95% describes the procedure: over many repetitions, 95% of the intervals it produces cover the truth.',
    'Running many tests, or many looks at the same data, and reporting the ones that cross 0.05 without correction.',
  ],

  takeaways: [
    'A test asks how surprising the data would be if there were no effect; the p-value measures that surprise.',
    'Choose α before looking. Reject H₀ if p < α; otherwise the result is inconclusive, not a proof of no effect.',
    'A confidence interval shows the plausible sizes of the effect and includes zero exactly when the test is not significant.',
    'The more tests you run, the more false alarms you get, unless you correct for it.',
  ],

  sources: [
    { title: 'Wasserstein and Lazar, "The ASA Statement on p-Values: Context, Process, and Purpose" (2016)', url: 'https://doi.org/10.1080/00031305.2016.1154108' },
    { title: 'SciPy documentation: scipy.stats.ttest_ind', url: 'https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.ttest_ind.html' },
    { title: 'James, Witten, Hastie, Tibshirani, "An Introduction to Statistical Learning", ch. 13: Multiple testing', url: 'https://www.statlearning.com/' },
    { title: 'Benjamini and Hochberg, "Controlling the False Discovery Rate: A Practical and Powerful Approach to Multiple Testing" (1995)', url: 'https://doi.org/10.1111/j.2517-6161.1995.tb02031.x' },
    { title: 'Diez, Çetinkaya-Rundel and Barr, "OpenIntro Statistics" (4th ed.)', url: 'https://www.openintro.org/book/os/' },
  ],

  build(s) {
    const { u } = s;
    const shift = s.slider('shift', { label: 'Extra growth in group B (cm)', min: 0, max: 4, step: 0.5, value: 1.5 });
    const alpha = Number(s.select('alpha', { label: 'Significance level α', options: ['0.10', '0.05', '0.01'], value: '0.05' }));

    // ---- the test
    const B = B0.map((v) => v + shift);
    const mA = mean(A), mB = mean(B), T = ttest(A, B);
    const tc = critical(alpha), lo = T.d - tc * T.se, hi = T.d + tc * T.se;
    const reject = T.p < alpha;
    const fp = (p) => (p < 0.0001 ? 'below 0.0001' : p.toFixed(p < 0.01 ? 4 : 3));
    const pEq = T.p < 0.0001 ? 'p < 0.0001' : `p = ${fp(T.p)}`;
    const nullHits = NULL_P.filter((p) => p < 0.05).length;
    const conf = `${Math.round((1 - alpha) * 100)}%`;

    // ---- left top: the data
    const XR = [17, 29];
    const ticks = (vals) => vals.map((v) => ({ x: v, y: 0.16, tone: 'muted', r: 0.1, label: String(v), opacity: 1 })); // hand-made axis labels: the built-in ticks would also number the rows
    const dp = s.plot({
      x: 250, y: 150, w: 460, h: 260, xRange: XR, yRange: [0, 3], ticks: false, grid: false, xLabel: 'growth after four weeks (cm)', title: 'top: B, new fertiliser · bottom: A, standard',
      points: [...A.map((v) => ({ x: v, y: 1, tone: 'blue', r: 7, opacity: 0.9 })), ...B.map((v) => ({ x: v, y: 2, tone: 'teal', r: 7, opacity: 0.9 }))],
      marks: [...ticks([18, 20, 22, 24, 26, 28]), { x: mA, y: 1, tone: 'amber', r: 9, label: `mean ${mA.toFixed(2)}`, opacity: 1 }, { x: mB, y: 2, tone: 'amber', r: 9, label: `mean ${mB.toFixed(2)}`, opacity: 1 }],
      lines: [{ x1: mA, y1: 1, x2: mA, y2: 2, tone: 'amber', width: 2, dashed: true, opacity: 0 }, { x1: mA, y1: 2, x2: mB, y2: 2, tone: 'amber', width: 4, opacity: 0 }],
    });

    // ---- left bottom: the arithmetic, later the interval
    const calc = s.code({
      x: 250, y: 412, w: 460, title: 'from the data', opacity: 0,
      lines: [`mean A = ${mA.toFixed(2)}     mean B = ${mB.toFixed(2)}`, `difference = ${T.d.toFixed(2)} cm`, `pooled standard deviation = ${T.sp.toFixed(2)}`, `SE = ${T.sp.toFixed(2)} × √(2/${N}) = ${T.se.toFixed(2)}`, `t = ${T.d.toFixed(2)} / ${T.se.toFixed(2)} = ${T.t.toFixed(2)}`, `degrees of freedom = ${N} + ${N} − 2 = ${DF}`],
    });
    const CR = [Math.min(-2, Math.floor(lo - 1)), Math.max(6, Math.ceil(hi + 1))];
    const ci = s.plot({
      x: 250, y: 420, w: 460, h: 200, xRange: CR, yRange: [0, 2], ticks: false, grid: false, xLabel: 'difference in mean growth, B − A (cm)', title: `${conf} confidence interval: ${lo.toFixed(2)} to ${hi.toFixed(2)}`, opacity: 0,
      lines: [{ x1: lo, y1: 1, x2: hi, y2: 1, tone: 'teal', width: 7, opacity: 1 }, { x1: 0, y1: 0, x2: 0, y2: 2, tone: 'rose', width: 2, dashed: true, opacity: 1 }],
      marks: [...ticks(u.range(Math.floor((CR[1] - CR[0]) / 2) + 1, (i) => CR[0] + 2 * i)), { x: 0, y: 1.62, tone: 'rose', r: 0.1, label: 'no effect', opacity: 1 }, { x: T.d, y: 1, tone: 'amber', r: 9, label: `observed ${T.d.toFixed(2)}`, opacity: 1 }],
    });

    // ---- right: hypotheses, then the null distribution
    const hb = [
      s.box({ x: 745, y: 100, w: 440, h: 80, label: 'H₀ · the null hypothesis', sub: 'the fertilisers are equally good: any gap is chance', size: 18, tone: 'ink', opacity: 0 }),
      s.box({ x: 745, y: 200, w: 440, h: 80, label: 'H₁ · the alternative', sub: 'the true mean growth differs between A and B', size: 18, tone: 'teal', opacity: 0 }),
      s.box({ x: 745, y: 300, w: 440, h: 80, label: `α = ${alpha.toFixed(2)}`, sub: 'the false-alarm rate accepted before looking at the data', size: 18, tone: 'rose', opacity: 0 }),
    ];
    const TX = 5, SL = 24;
    const tShown = u.clamp(Math.abs(T.t), 0, TX);
    const slices = (from, tone, o) => [-1, 1].flatMap((sg) => u.range(SL, (i) => {
      const a = from + ((TX - from) * i) / SL, b = from + ((TX - from) * (i + 1)) / SL;
      return [0, 1, 2].map(() => ({ x0: sg * a, x1: sg * b, y0: 0, y1: tpdf((a + b) / 2), tone, opacity: o }));
    }).flat());
    const ndState = ({ obs = 0, pO = 0, cO = 0, title }) => ({
      ...(title ? { title } : {}),
      regions: [...slices(tShown, 'amber', pO), ...slices(Math.min(tc, TX), 'rose', cO)],
      lines: [
        { x1: T.t > 0 ? tShown : -tShown, y1: 0, x2: T.t > 0 ? tShown : -tShown, y2: 0.42, tone: 'amber', width: 3, opacity: obs },
        { x1: -tc, y1: 0, x2: -tc, y2: 0.42, tone: 'rose', width: 2, dashed: true, opacity: cO ? 1 : 0 },
        { x1: tc, y1: 0, x2: tc, y2: 0.42, tone: 'rose', width: 2, dashed: true, opacity: cO ? 1 : 0 },
      ],
      marks: [{ x: Math.sign(T.t) * Math.min(Math.abs(T.t), 3.9), y: 0.3, tone: 'amber', r: 8, label: `${T.t < -3.9 ? '← ' : ''}t = ${T.t.toFixed(2)}${T.t > 3.9 ? ' →' : ''}`, opacity: obs }],
    });
    const nd = s.plot({
      x: 745, y: 215, w: 470, h: 390, xRange: [-TX, TX], yRange: [0, 0.42], xLabel: 't statistic', yLabel: 'density', opacity: 0,
      series: [{ points: u.sample(tpdf, -TX, TX, 140), tone: 'violet', width: 3 }],
      ...ndState({ title: `t values if there were no effect · ${DF} degrees of freedom` }),
    });
    const mt = s.plot({
      x: 745, y: 215, w: 470, h: 390, xRange: [0, 22], yRange: [0, 1], xLabel: 'experiment, sorted by p-value', yLabel: 'p-value', title: '20 experiments with no real effect', opacity: 0,
      points: NULL_P.map((p, i) => ({ x: i + 1, y: p, tone: p < 0.05 ? 'rose' : 'blue', r: p < 0.05 ? 8 : 6, opacity: 1 })),
      lines: [{ x1: 0, y1: 0.05, x2: 22, y2: 0.05, tone: 'rose', width: 2, dashed: true, opacity: 1 }],
    });
    const note = s.text({ x: 745, y: 478, size: 18, tone: 'ink', text: '', opacity: 0 });
    const intro = s.text({ x: 745, y: 215, size: 22, tone: 'muted', text: `Group B grew ${T.d.toFixed(2)} cm more on average.\nA real effect of the fertiliser,\nor the luck of which plants got it?` });

    s.step('Two groups, one question', `Sixteen plants, eight per fertiliser. Group A averaged ${mA.toFixed(2)} cm of growth, group B ${mB.toFixed(2)} cm: a difference of ${T.d.toFixed(2)}. But plants vary, and two groups given the same fertiliser would differ too.`, () => {});

    s.step('Assume nothing is going on', `Start from the sceptical position, H₀: the fertilisers are equally good and the gap is chance. Fix α = ${alpha.toFixed(2)} now, before testing: the risk of a false alarm you will tolerate. Only data that would be rare under H₀ will count against it.`, () => {
      intro.hide();
      s.show(hb);
    });

    s.step('Measure the noise', `How much do group means wobble by chance? The plants' pooled standard deviation is ${T.sp.toFixed(2)} cm. For a difference between two means of ${N} plants each, the standard error is ${T.sp.toFixed(2)} × √(2/${N}) = ${T.se.toFixed(2)} cm.`, () => {
      calc.set({ opacity: 1, hl: [2, 3] });
      dp.set({ lines: [{ x1: mA, y1: 1, x2: mA, y2: 2, tone: 'amber', width: 2, dashed: true, opacity: 1 }, { x1: mA, y1: 2, x2: mB, y2: 2, tone: 'amber', width: 4, opacity: 1 }] });
    });

    s.step('One number: t', `Divide the difference by its standard error: t = ${T.d.toFixed(2)} / ${T.se.toFixed(2)} = ${T.t.toFixed(2)}. The observed gap is ${Math.abs(T.t).toFixed(1)} standard errors wide. This single number, the test statistic, is signal measured in units of noise.`, () => {
      calc.set({ hl: [4] });
    });

    s.step('What chance alone produces', `If H₀ were true and the experiment were repeated endlessly, t would follow this curve: Student's t distribution with ${DF} degrees of freedom. Values near 0 are common. Values beyond ±3 turn up by chance only about ${(100 * pTwoSided(3)).toFixed(0)}% of the time.`, () => {
      s.hide(hb);
      nd.show();
      calc.set({ hl: [5] });
    });

    s.step('Where our result lands', `Mark the observed t = ${T.t.toFixed(2)} on the curve. ${Math.abs(T.t) < 1 ? 'It sits in the fat middle, where chance results usually fall.' : Math.abs(T.t) < 2.2 ? 'It sits on the shoulder: not typical of chance, not rare either.' : 'It sits out in the tail, where chance results seldom fall.'}`, () => {
      nd.set(ndState({ obs: 1 }));
      calc.set({ hl: [4] });
    });

    s.step('The p-value', `Shade everything at least as far from zero as ${Math.abs(T.t).toFixed(2)}, in both tails, because a gap in either direction would have been as surprising. That area is the p-value: ${fp(T.p)}. It is the chance of a result this extreme if H₀ were true.`, () => {
      nd.set(ndState({ obs: 1, pO: 1, title: `shaded area: ${pEq}` }));
      note.set({ opacity: 1, text: pEq });
    });

    s.step('Decide', reject
      ? `${pEq} is below α = ${alpha.toFixed(2)}, so reject H₀: the data are hard to explain by chance alone. Equivalently, |t| = ${Math.abs(T.t).toFixed(2)} is beyond the critical value ${tc.toFixed(2)} (dashed), which cuts off a total area of α.`
      : `${pEq} is not below α = ${alpha.toFixed(2)}, so do not reject H₀. |t| = ${Math.abs(T.t).toFixed(2)} is inside the critical value ${tc.toFixed(2)} (dashed). That is "not enough evidence", not proof that the fertilisers are equal.`, () => {
      nd.set(ndState({ obs: 1, pO: 1, cO: 1, title: `beyond the dashed lines: reject · critical value ±${tc.toFixed(2)}` }));
      note.set({ text: reject ? `${pEq}, below α = ${alpha.toFixed(2)}\nreject H₀` : `${pEq}, not below α = ${alpha.toFixed(2)}\ndo not reject H₀`, tone: reject ? 'green' : 'ink' });
    });

    s.step('Two ways to be wrong', `If H₀ is true, t still lands beyond the dashed lines ${(alpha * 100).toFixed(0)}% of the time: a false positive, or Type I error. If the effect is real but t lands inside them, that is a miss, a Type II error. Power is the chance of not missing.`, () => {
      nd.set(ndState({ obs: 0.35, pO: 0, cO: 1, title: `red area = ${alpha.toFixed(2)} · the false-alarm rate when H₀ is true` }));
      note.set({ text: 'Type I: reject a true H₀ (rate α)\nType II: miss a real effect (rate β)', tone: 'ink' });
    });

    s.step('A confidence interval', `Estimate ± critical value × SE: ${T.d.toFixed(2)} ± ${tc.toFixed(2)} × ${T.se.toFixed(2)} gives ${lo.toFixed(2)} to ${hi.toFixed(2)} cm. It holds every effect size the test would not reject, so it ${lo > 0 || hi < 0 ? 'excludes 0 exactly because p < α' : 'includes 0 exactly because p ≥ α'}. Its width shows how precise the estimate is.`, () => {
      calc.hide();
      ci.show();
      nd.set(ndState({ obs: 1, pO: 1, cO: 1, title: `${pEq} · critical value ±${tc.toFixed(2)}` }));
      note.set({ text: `${conf} interval: ${lo.toFixed(2)} to ${hi.toFixed(2)} cm\n${lo > 0 || hi < 0 ? 'zero is outside it' : 'zero is inside it'}` });
    });

    s.step('Twenty tests on noise', `Run 20 experiments where the fertilisers truly are identical. Each has a ${(0.05 * 100).toFixed(0)}% chance of p < 0.05, so the chance of at least one false alarm is 1 − 0.95²⁰ = ${(100 * (1 - 0.95 ** 20)).toFixed(0)}%. In this one simulated run ${nullHits} of 20 ${nullHits === 1 ? 'crosses' : 'cross'} the line. Bonferroni would require p < ${(0.05 / 20).toFixed(4)}.`, () => {
      nd.hide();
      mt.show();
      note.set({ text: 'dashed: p = 0.05\nred: "significant" by chance alone' });
    });

    s.step('Read a p-value honestly', `${pEq} means: if there were no effect, data this extreme would turn up with that probability. It is not the probability that H₀ is true, and it says nothing about how big or important the effect is. Report the interval too.`, () => {
      mt.hide();
      nd.set({ opacity: 1, ...ndState({ obs: 1, pO: 1, cO: 1, title: `${pEq} · critical value ±${tc.toFixed(2)} at the ${alpha.toFixed(2)} level` }) });
      note.set({ text: 'p = P(data this extreme, given H₀)\nnot P(H₀, given the data)', tone: 'ink' });
    });
  },
};
