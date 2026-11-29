// A/B testing: random assignment, sample size from the minimum detectable effect, and the cost of peeking.
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const gauss = (r) => Math.sqrt(-2 * Math.log(Math.max(r(), 1e-12))) * Math.cos(2 * Math.PI * r());
// Normal CDF via the Abramowitz–Stegun 7.1.26 approximation to erf (absolute error below 1.5e-7); inverse by bisection.
const erf = (x) => { const sg = Math.sign(x), a = Math.abs(x), t = 1 / (1 + 0.3275911 * a); return sg * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a)); };
const Phi = (z) => 0.5 * (1 + erf(z / Math.SQRT2));
const PhiInv = (p) => { let lo = -8, hi = 8; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (Phi(m) < p) lo = m; else hi = m; } return (lo + hi) / 2; };
const npdf = (x, m, sd) => Math.exp(-0.5 * ((x - m) / sd) ** 2) / (sd * Math.sqrt(2 * Math.PI));

const P0 = 0.10, VAR = P0 * (1 - P0), ALPHA = 0.05, ZA = PhiInv(1 - ALPHA / 2);
const USERS = 24, N_SMALL = 1000, LOOKS = 10, RUNS = 5000, RHO = 0.5;

// 24 visitors: a coin flip for the arm, and a purchase with the SAME true rate (10%) in both arms.
const VISITORS = (() => { const r = rng(2); return Array.from({ length: USERS }, () => ({ arm: r() < 0.5 ? 'A' : 'B', bought: r() < P0 })); })();
// 5,000 A/A experiments with no true effect, each checked at 10 equally spaced looks. z_k = (sum of k unit normals) / √k.
const PEEK = (() => {
  const r = rng(3); let ever = 0, final = 0; const shown = [];
  for (let i = 0; i < RUNS; i++) {
    let sum = 0, crossed = false; const path = [];
    for (let k = 1; k <= LOOKS; k++) { sum += gauss(r); const z = sum / Math.sqrt(k); path.push(z); if (Math.abs(z) > ZA) crossed = true; }
    if (crossed) ever++;
    if (Math.abs(path[LOOKS - 1]) > ZA) final++;
    if (i < 8) shown.push({ path, crossed });
  }
  return { ever: ever / RUNS, final: final / RUNS, shown };
})();
const fmtN = (v) => Math.round(v).toLocaleString('en-US');

export default {
  id: 'ab-testing',
  title: 'A/B testing and experiment design',
  tagline: 'Randomise who sees the change, decide the sample size before you start, and do not stop the moment the result looks good.',

  mechanism: [
    {
      h: 'Randomise, then compare',
      p: [
        'To learn whether a change causes an improvement, show the current version (A, control) to one group and the new version (B, treatment) to another, at the same time, and compare a metric. The groups are formed by chance: each user is assigned by the equivalent of a coin flip, in practice a hash of the user id so that the same user always gets the same version.',
        'Randomisation is what makes the comparison causal. It balances every other influence, known or unknown, between the groups on average, so a difference in the metric beyond chance can only come from the change. Comparing this month with last month, or volunteers with non-volunteers, has no such guarantee.',
      ],
    },
    {
      h: 'Sample size comes first',
      p: [
        'The measured difference is noisy. Its standard error shrinks with the square root of the number of users, so a small true effect is invisible in a small test. Before starting, fix four things: the primary metric, the smallest effect worth detecting δ (the minimum detectable effect), the false-positive rate α and the power 1 − β, the chance of detecting δ if it is real.',
        'Those determine the users needed per arm. For α = 0.05 and 80% power the bracket is about 7.85, which gives the rule of thumb n ≈ 16σ²/δ². Because δ is squared, halving the effect you want to detect quadruples the sample.',
      ],
      formula: 'n per arm ≈ 2 · (z₁₋α/₂ + z₁₋β)² · σ² / δ²        for a conversion rate p:  σ² = p(1 − p)',
    },
    {
      h: 'Peeking breaks the false-positive rate',
      p: [
        'A p-value below 0.05 has a 5% false-positive rate only if you look once, at the planned sample size. A running p-value wanders, and if you check it repeatedly and stop the first time it dips below 0.05, you give chance many opportunities to fool you. With ten equally spaced looks the false-positive rate is close to 20%.',
        'There are two honest options. Fix the sample size and analyse once. Or use a sequential method designed for continuous monitoring, such as group-sequential boundaries or always-valid p-values, which demand stronger evidence at early looks.',
      ],
    },
    {
      h: 'Health checks and variance reduction',
      p: [
        'Before trusting any result, check the sample ratio. If the design was 50/50 and the logged counts differ by more than chance allows (a chi-squared test with a very small p-value), users are being lost or misassigned in one arm, and the comparison is biased.',
        'Variance reduction gets the same power from fewer users. CUPED subtracts from each user\'s metric the part predicted by their own behaviour before the experiment. If that prediction has correlation ρ with the metric, the variance is multiplied by 1 − ρ², and the required sample shrinks in the same proportion. The unit you randomise (user, session, account) must also be the unit you analyse, or the standard errors will be wrong.',
      ],
      formula: 'Y_cuped = Y − θ · (X_pre − mean(X_pre))        Var(Y_cuped) = Var(Y) · (1 − ρ²)',
    },
  ],

  toolsNote: 'Experiment platforms automate assignment, metric computation and the statistics. The arithmetic underneath is the same as in this lesson.',
  tools: [
    { name: 'statsmodels', kind: 'library', note: 'In stats.power, NormalIndPower and TTestIndPower solve the sample-size equation for whichever of effect size, n, α or power you leave blank. In stats.proportion, proportions_ztest runs the final test on two conversion counts.' },
    { name: 'SciPy', kind: 'library', note: 'stats.norm gives the z quantiles in the formula, and stats.chisquare tests whether the observed split between arms matches the designed one.' },
    { name: 'GrowthBook', kind: 'open-source platform', note: 'Assigns users by hashing their id with the experiment key, computes metrics from your warehouse, and offers both Bayesian and frequentist analysis, with variance reduction and sequential testing available.' },
    { name: 'Statsig (now run by Amplitude) · Datadog Experiments (formerly Eppo)', kind: 'platform', note: 'Managed experimentation services that compute metrics per arm, apply CUPED-style variance reduction and sequential tests, and flag sample-ratio mismatch automatically.' },
    { name: 'Optimizely', kind: 'platform', note: 'Its Stats Engine reports always-valid p-values built on sequential testing, so results can be monitored continuously without inflating false positives.' },
    { name: 'Feature flags', kind: 'infrastructure', note: 'The switch that serves version A or B per user. Every experiment platform is a feature-flag system plus logging plus statistics.' },
  ],

  pipeline: {
    stages: ['Hypothesis + primary metric', 'Sample size from MDE', 'Randomise', 'Run to planned n', 'Check split (SRM)', 'Test once', 'Ship or drop'],
    active: 1,
    note: 'Design happens before any data arrive. For models, an A/B test is the final, online validation after offline evaluation has passed.',
  },

  pitfalls: [
    'Peeking: checking the p-value as data arrive and stopping at the first p < 0.05. Fix n in advance or use a sequential test.',
    'No power calculation. An underpowered test will usually miss a real effect, and the "wins" it does report tend to overstate the effect.',
    'Ignoring sample-ratio mismatch. If a 50/50 design logs 52/48 on large counts, something is broken and the result cannot be trusted.',
    'Randomising by user but analysing by session or page view. Observations from one user are correlated, so the standard error is understated.',
    'Testing many metrics or segments and reporting whichever is significant. Name one primary metric beforehand and treat the rest as exploratory.',
  ],

  takeaways: [
    'Random assignment is what turns a difference between groups into evidence of cause.',
    'Sample size per arm ≈ 16σ²/δ² for α = 0.05 and 80% power: halving the detectable effect needs four times the users.',
    'Decide the metric and n before you start, run to n, and test once, or use a method built for repeated looks.',
    'Check the split between arms before reading the result.',
  ],

  sources: [
    { title: 'Kohavi, Longbotham, Sommerfield and Henne, "Controlled experiments on the web: survey and practical guide" (2009)', url: 'https://doi.org/10.1007/s10618-008-0114-1' },
    { title: 'Deng, Xu, Kohavi and Walker, "Improving the Sensitivity of Online Controlled Experiments by Utilizing Pre-Experiment Data" (CUPED, 2013)', url: 'https://doi.org/10.1145/2433396.2433413' },
    { title: 'Johari, Koomen, Pekelis and Walsh, "Peeking at A/B Tests: Why it matters, and what to do about it" (2017)', url: 'https://doi.org/10.1145/3097983.3097992' },
    { title: 'Evan Miller, "How Not To Run an A/B Test"', url: 'https://www.evanmiller.org/how-not-to-run-an-ab-test.html' },
    { title: 'statsmodels documentation: Statistics (power and sample size calculations)', url: 'https://www.statsmodels.org/stable/stats.html' },
  ],

  build(s) {
    const { u } = s;
    const mde = s.slider('mde', { label: 'Minimum detectable effect (points)', min: 0.5, max: 3, step: 0.5, value: 1 });
    const power = Number(s.select('power', { label: 'Power', options: ['80%', '90%'], value: '80%' }).replace('%', '')) / 100;

    // ---- the arithmetic (differences are in percentage points)
    const ZB = PhiInv(power), delta = mde / 100;
    const nFor = (d) => (2 * (ZA + ZB) ** 2 * VAR) / (d / 100) ** 2;
    const n = Math.ceil(nFor(mde));
    const seFor = (m) => 100 * Math.sqrt((2 * VAR) / m); // standard error of the difference, in points
    const powerAt = (m) => 1 - Phi(ZA - mde / seFor(m)) + Phi(-ZA - mde / seFor(m));
    const seS = seFor(N_SMALL), seN = seFor(n);
    const nHalf = Math.ceil(nFor(mde / 2)), nCuped = Math.ceil(n * (1 - RHO * RHO));
    const obsB = Math.round(n * 0.96), exp = (n + obsB) / 2;
    const chi2 = (n - exp) ** 2 / exp + (obsB - exp) ** 2 / exp, srmP = 2 * (1 - Phi(Math.sqrt(chi2)));
    const arm = (a) => VISITORS.filter((v) => v.arm === a), nA = arm('A').length, nB = arm('B').length;
    const cA = arm('A').filter((v) => v.bought).length, cB = arm('B').filter((v) => v.bought).length;
    const crossedShown = PEEK.shown.filter((p) => p.crossed).length;

    // ---- phase 1: visitors and the two arms
    const fA = s.frame({ x: 262, y: 276, w: 440, h: 368, label: 'A · control: the current page', tone: 'blue', opacity: 0 });
    const fB = s.frame({ x: 738, y: 276, w: 440, h: 368, label: 'B · treatment: the new page', tone: 'teal', opacity: 0 });
    const qx = u.spread(USERS, 500, 37);
    const people = VISITORS.map((v, i) => s.circle({ x: qx[i], y: 80, r: 15, tone: 'ink' }));
    const slot = { A: 0, B: 0 };
    const home = VISITORS.map((v) => { const k = slot[v.arm]++; return { x: (v.arm === 'A' ? 262 : 738) + ((k % 5) - 2) * 76, y: 196 + Math.floor(k / 5) * 84 }; });
    const tally = [
      s.text({ x: 262, y: 500, size: 20, text: '', tone: 'blue', weight: 600, opacity: 0 }),
      s.text({ x: 738, y: 500, size: 20, text: '', tone: 'teal', weight: 600, opacity: 0 }),
    ];
    const intro = s.text({ x: 500, y: 310, size: 25, tone: 'muted', text: 'Does a new checkout page sell more than the current one?\nShow each page to a different group, at the same time,\nand compare.' });
    const phase1 = [fA, fB, ...people, ...tally];

    // ---- phase 2: sampling distributions of the measured difference
    const XR = [-4, 8], SL = 28;
    const dist = (se, xr = XR) => {
      const peak = npdf(0, 0, se), crit = ZA * se;
      const slices = (from, to, mu, tone, o) => u.range(SL, (i) => { const a = from + ((to - from) * i) / SL, b = from + ((to - from) * (i + 1)) / SL; return [0, 1, 2].map(() => ({ x0: a, x1: b, y0: 0, y1: npdf((a + b) / 2, mu, se), tone, opacity: o })); }).flat();
      return {
        xRange: xr, yRange: [0, peak * 1.3],
        series: [{ points: u.sample((x) => npdf(x, 0, se), xr[0], xr[1], 220), tone: 'muted', width: 3 }, { points: u.sample((x) => npdf(x, mde, se), xr[0], xr[1], 220), tone: 'teal', width: 3 }],
        regions: slices(crit, Math.max(crit + 0.01, Math.min(xr[1], mde + 5 * se)), mde, 'teal', 1),
        lines: [{ x1: crit, y1: 0, x2: crit, y2: peak * 1.3, tone: 'rose', width: 2.5, dashed: true, opacity: 1 }, { x1: -crit, y1: 0, x2: -crit, y2: peak * 1.3, tone: 'rose', width: 2.5, dashed: true, opacity: 1 }],
      };
    };
    const zoom = seFor(n) < 0.3; // very narrow curves: halve the axis range so they stay readable
    const XRN = zoom ? [XR[0] / 2, XR[1] / 2] : XR;
    const sd = s.plot({ x: 330, y: 250, w: 620, h: 440, xLabel: 'measured difference in conversion, B − A (percentage points)', yLabel: 'density', title: `${fmtN(N_SMALL)} per arm · grey: no effect · teal: true lift of ${mde} · shaded: power`, opacity: 0, ...dist(seS) });
    const calc = s.code({
      x: 815, y: 150, w: 330, title: 'users needed per arm', opacity: 0,
      lines: [`baseline rate p = ${P0 * 100}%`, `σ² = p(1 − p) = ${VAR.toFixed(2)}`, `detect δ = ${mde} point${mde === 1 ? '' : 's'}`, `α = ${ALPHA}   → z = ${ZA.toFixed(2)}`, `power ${power * 100}% → z = ${ZB.toFixed(2)}`, `n = 2(${ZA.toFixed(2)} + ${ZB.toFixed(2)})² σ²/δ²`, `  = ${fmtN(n)}`],
    });
    const yN = Math.ceil((nFor(0.5) * 1.25) / 20000) * 20000;
    const nvd = s.plot({
      x: 815, y: 414, w: 330, h: 252, xRange: [0, 4], yRange: [0, yN], xLabel: 'detectable effect δ (points)', yLabel: 'users per arm', title: 'users needed against effect size', opacity: 0,
      series: [{ points: u.sample((d) => nFor(d), 0.3, 4, 110), tone: 'violet', width: 3 }],
      marks: [{ x: mde, y: Math.min(n, yN), tone: 'amber', r: 8, label: fmtN(n), opacity: 1 }, { x: mde / 2, y: Math.min(nHalf, yN), tone: 'rose', r: 7, label: fmtN(nHalf), opacity: nHalf <= yN ? 1 : 0 }],
    });

    // ---- phase 3: peeking
    const paths = s.plot({
      x: 330, y: 250, w: 620, h: 440, xRange: [0, LOOKS], yRange: [-3.5, 3.5], xLabel: 'look number (data accumulating)', yLabel: 'z statistic so far', title: '8 experiments with no true effect, checked 10 times each', opacity: 0,
      series: PEEK.shown.map((p) => ({ points: p.path.map((z, k) => [k + 1, u.clamp(z, -3.5, 3.5)]), tone: p.crossed ? 'rose' : 'blue', width: p.crossed ? 3.5 : 2, opacity: p.crossed ? 1 : 0.55 })),
      lines: [{ x1: 0, y1: ZA, x2: LOOKS, y2: ZA, tone: 'rose', width: 2, dashed: true, opacity: 1 }, { x1: 0, y1: -ZA, x2: LOOKS, y2: -ZA, tone: 'rose', width: 2, dashed: true, opacity: 1 }],
    });
    const rb = s.bars({ x: 815, y: 140, w: 330, h: 170, horizontal: true, labelW: 96, labels: ['one look', '10 looks'], values: [0, 0], max: 25, digits: 1, tone: 'rose', hlTone: 'rose', title: 'false positives, % of 5,000 null tests', opacity: 0 });
    const note = s.text({ x: 815, y: 300, size: 16, tone: 'ink', text: '', opacity: 0 });
    const list = s.code({
      x: 815, y: 250, w: 330, title: 'the protocol', opacity: 0,
      lines: ['1  one primary metric, set first', '2  sample size from the effect', '3  randomise each user once', '4  run to n, no early stopping', '5  check the split between arms', '6  test once, report the interval'],
    });

    s.step('A question of cause', `A team has a new checkout page. ${USERS} visitors are about to arrive. To learn whether the page itself changes how many buy, two comparable groups must see the two versions over the same period.`, () => {});

    s.step('Flip a coin for each', `Each visitor is assigned at random: ${nA} get the current page (A), ${nB} the new one (B). Chance, not choice, decides. That makes the groups alike on average in everything except the page, so a lasting gap in outcomes is caused by the page.`, () => {
      intro.hide();
      fA.show(); fB.show();
      people.forEach((p, i) => p.set({ x: home[i].x, y: home[i].y, r: 20, tone: VISITORS[i].arm === 'A' ? 'blue' : 'teal' }));
      tally[0].set({ opacity: 1, text: `${nA} visitors` });
      tally[1].set({ opacity: 1, text: `${nB} visitors` });
    });

    s.step('Small samples lie', `Amber visitors bought. A: ${cA} of ${nA} (${(100 * cA / nA).toFixed(0)}%). B: ${cB} of ${nB} (${(100 * cB / nB).toFixed(0)}%). B looks far better, yet these visitors were simulated with the same 10% purchase rate on both pages. With a dozen users per arm, chance alone can easily make a gap this big.`, () => {
      people.forEach((p, i) => { if (VISITORS[i].bought) p.set({ tone: 'amber', variant: 'solid' }).glow(); });
      tally[0].set({ text: `${cA} of ${nA} bought · ${(100 * cA / nA).toFixed(0)}%` });
      tally[1].set({ text: `${cB} of ${nB} bought · ${(100 * cB / nB).toFixed(0)}%` });
    });

    s.step('Signal against noise', `Suppose the new page truly lifts conversion from 10% to ${(10 + mde).toFixed(1)}%. With ${fmtN(N_SMALL)} users per arm the measured difference has a standard error of ${seS.toFixed(2)} points. The "no effect" and "real lift" curves overlap: this test would detect the lift ${(100 * powerAt(N_SMALL)).toFixed(0)}% of the time.`, () => {
      s.hide(phase1);
      sd.show();
      note.set({ opacity: 1, x: 815, y: 250, size: 18, text: `true lift: ${mde} point${mde === 1 ? '' : 's'}\nstandard error: ${seS.toFixed(2)} points\n\nchance of detecting it:\n${(100 * powerAt(N_SMALL)).toFixed(0)}%` });
    });

    s.step('How many users', `Choose the smallest lift worth detecting, δ = ${mde} point${mde === 1 ? '' : 's'}, with α = ${ALPHA} and ${power * 100}% power. Then n = 2 × (${ZA.toFixed(2)} + ${ZB.toFixed(2)})² × ${VAR.toFixed(2)} / ${delta}² = ${fmtN(n)} per arm.${power === 0.8 ? ` The rule of thumb 16σ²/δ² gives ${fmtN(16 * VAR / delta ** 2)}.` : ''}`, () => {
      note.set({ opacity: 0 });
      calc.set({ opacity: 1, hl: [5, 6] });
    });

    s.step('At the planned size', `With ${fmtN(n)} users per arm the standard error is ${seN.toFixed(2)} points${n > N_SMALL ? ' and the two curves pull apart' : ''}. ${(100 * powerAt(n)).toFixed(0)}% of the real-lift curve now lies beyond the dashed critical line. That shaded area is the power: the chance the test detects a lift that is really there.`, () => {
      sd.set({ title: `${fmtN(n)} per arm · grey: no effect · teal: true lift of ${mde}${zoom ? ' · axis zoomed in' : ' · shaded: power'}`, ...dist(seN, XRN) });
      calc.set({ hl: [6] });
    });

    s.step('Small effects cost more', `The sample grows with 1/δ². To detect ${mde / 2} instead of ${mde} point${mde === 1 ? '' : 's'} you would need ${fmtN(nHalf)} per arm, four times as many. The minimum detectable effect is a business choice: how small a lift is still worth the wait.`, () => {
      nvd.show();
    });

    s.step('The urge to peek', `Results arrive gradually, and it is tempting to check each day and stop when p dips below 0.05. Here are 8 experiments with no true effect, checked at ${LOOKS} looks. ${crossedShown} of them wander${crossedShown === 1 ? 's' : ''} across the dashed line at some point, then mostly drift back.`, () => {
      sd.hide(); calc.hide(); nvd.hide();
      paths.show();
    });

    s.step('What peeking costs', `In ${fmtN(RUNS)} simulated no-effect runs, ${(100 * PEEK.final).toFixed(1)}% are "significant" at the final look, as designed. But ${(100 * PEEK.ever).toFixed(1)}% cross the line at one or more of the ${LOOKS} looks. Stopping at the first crossing multiplies false positives by about ${(PEEK.ever / PEEK.final).toFixed(0)}. Fix n, or use a sequential test.`, () => {
      rb.set({ opacity: 1, values: [100 * PEEK.final, 100 * PEEK.ever], hl: 1 });
      note.set({ opacity: 1, x: 815, y: 300, size: 16, text: 'one look: analyse once, at the planned n\n10 looks: stop the first time p < 0.05' });
    });

    s.step('Check the split', `Before reading the metric, count the users. A 50/50 design that logs ${fmtN(n)} in A and ${fmtN(obsB)} in B has a chi-squared of ${chi2.toFixed(1)}, p ${srmP < 0.0001 ? 'below 0.0001' : `= ${srmP.toFixed(4)}`}. ${srmP < 0.01 ? 'Chance does not explain that gap: users are being lost in one arm, and the comparison is biased until it is fixed.' : 'A gap of this size is within what chance produces at this sample size.'}`, () => {
      paths.hide();
      sd.set({ opacity: 1 });
      rb.set({ labels: ['arm A', 'arm B'], values: [n, obsB], max: n * 1.1, digits: 0, tone: 'blue', hl: 1, title: 'users logged · designed 50 / 50' });
      note.set({ text: `sample-ratio check\nchi-squared ${chi2.toFixed(1)}, p ${srmP < 0.0001 ? 'below 0.0001' : `= ${srmP.toFixed(4)}`}` });
    });

    s.step('Same power, fewer users', `CUPED subtracts the part of each user's metric that their pre-experiment behaviour predicts. If that prediction correlates ρ = ${RHO} with the metric, variance is multiplied by 1 − ρ² = ${(1 - RHO * RHO).toFixed(2)}, and so is the sample: ${fmtN(nCuped)} per arm instead of ${fmtN(n)}.`, () => {
      rb.set({ labels: ['plain', 'CUPED'], values: [n, nCuped], max: n * 1.1, digits: 0, tone: 'violet', hl: 1, hlTone: 'green', title: 'users per arm, plain and with CUPED' });
      note.set({ text: `variance × (1 − ρ²) = variance × ${(1 - RHO * RHO).toFixed(2)}\nsame power from ${fmtN(n - nCuped)} fewer users per arm` });
    });

    s.step('The protocol', `Pick one metric and the effect worth detecting, compute n (${fmtN(n)} per arm here), randomise, run to n without stopping early, check the split, then test once. Every step is decided before the data can tempt you.`, () => {
      rb.hide(); note.hide();
      list.set({ opacity: 1, hl: [1, 3] });
    });
  },
};
