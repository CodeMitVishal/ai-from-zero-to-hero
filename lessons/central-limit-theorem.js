// Central limit theorem by simulation: 2,000 samples of size n from a non-normal population, all seeded.
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const gauss = (r) => Math.sqrt(-2 * Math.log(Math.max(r(), 1e-12))) * Math.cos(2 * Math.PI * r());
const npdf = (x, m, sd) => Math.exp(-0.5 * ((x - m) / sd) ** 2) / (sd * Math.sqrt(2 * Math.PI));

// Three populations, each with mean 1, none of them bell-shaped.
const POPS = {
  'skewed (exponential)': { draw: (r) => -Math.log(Math.max(r(), 1e-12)), pdf: (x) => (x >= 0 ? Math.exp(-x) : 0), mu: 1, sigma: 1, what: 'most values are small and a few are large, like waiting times' },
  'flat (uniform 0 to 2)': { draw: (r) => 2 * r(), pdf: (x) => (x >= 0 && x <= 2 ? 0.5 : 0), mu: 1, sigma: 2 / Math.sqrt(12), what: 'every value between 0 and 2 is equally likely' },
  'two peaks': { draw: (r) => (r() < 0.5 ? 0.4 : 1.6) + 0.15 * gauss(r), pdf: (x) => 0.5 * npdf(x, 0.4, 0.15) + 0.5 * npdf(x, 1.6, 0.15), mu: 1, sigma: Math.sqrt(0.15 ** 2 + 0.6 ** 2), what: 'values cluster near 0.4 or near 1.6 and almost never near the mean' },
};
const S = 2000, X0 = 0, X1 = 3, BINS = 60, BW = (X1 - X0) / BINS;
// Normal CDF via the Abramowitz–Stegun 7.1.26 approximation to erf (absolute error below 1.5e-7).
const erf = (x) => { const sg = Math.sign(x), a = Math.abs(x), t = 1 / (1 + 0.3275911 * a); return sg * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a)); };
const Phi = (z) => 0.5 * (1 + erf(z / Math.SQRT2));

const cache = new Map();
function simulate(name, n) {
  const key = `${name}:${n}`;
  if (cache.has(key)) return cache.get(key);
  const pop = POPS[name], r = rng(1000 + n * 7 + name.length);
  const first = Array.from({ length: n }, () => pop.draw(r));
  const means = [first.reduce((a, b) => a + b, 0) / n];
  for (let i = 1; i < S; i++) { let sum = 0; for (let j = 0; j < n; j++) sum += pop.draw(r); means.push(sum / n); }
  const m = means.reduce((a, b) => a + b, 0) / S;
  const sd = Math.sqrt(means.reduce((a, b) => a + (b - m) ** 2, 0) / (S - 1));
  const skew = means.reduce((a, b) => a + ((b - m) / sd) ** 3, 0) / S;
  const out = { first, means, m, sd, skew };
  cache.set(key, out);
  return out;
}
const hist = (values) => { const h = Array(BINS).fill(0); for (const v of values) { const b = Math.floor((v - X0) / BW); if (b >= 0 && b < BINS) h[b]++; } return h; };
const outline = (h) => [[X0, 0], ...h.flatMap((c, i) => [[X0 + i * BW, c], [X0 + (i + 1) * BW, c]]), [X1, 0]];

export default {
  id: 'central-limit-theorem',
  title: 'The central limit theorem and standard error',
  tagline: 'Average enough independent values and the average behaves like a bell curve, whatever the data looked like.',

  mechanism: [
    {
      h: 'The statement',
      p: [
        'Take n independent values from the same distribution, with mean μ and finite variance σ², and average them. Repeat this many times. The averages have their own distribution, called the sampling distribution of the mean. The central limit theorem says that as n grows it approaches a normal distribution centred on μ with variance σ²/n.',
        'Nothing is assumed about the shape of the original distribution beyond a finite variance. It can be skewed, flat or two-peaked. The data do not become normal; the mean of the data does.',
      ],
      formula: 'x̄ ≈ Normal( μ, σ² / n )   for large n',
    },
    {
      h: 'Why averaging does this',
      p: [
        'An average is extreme only if most of its ingredients are extreme in the same direction, which gets rapidly less likely as n grows. Highs and lows mostly cancel, so averages pile up near μ. The many different ways of mixing highs and lows to reach a middling total is what produces the bell shape.',
        'Each extra value adds σ² to the variance of the sum, so the sum of n values has variance nσ². Dividing the sum by n divides the variance by n², leaving σ²/n.',
      ],
    },
    {
      h: 'Standard error',
      p: [
        'The standard deviation of the sampling distribution is called the standard error: σ/√n. It tells you how far a sample mean typically lands from the true mean. Because of the square root, precision is expensive: halving the standard error takes four times the data.',
        'In practice σ is unknown, so it is replaced by the sample standard deviation s. For small samples the extra uncertainty from estimating σ is handled by using Student\'s t distribution in place of the normal.',
      ],
      formula: 'SE = σ / √n        estimated by  s / √n',
    },
    {
      h: 'What it is used for',
      p: [
        'If the sample mean is approximately normal, about 95% of sample means fall within 1.96 standard errors of μ. Turned around, the interval x̄ ± 1.96·SE built from one sample will contain μ in about 95% of repetitions. That is a confidence interval, and it is the reason the theorem sits underneath most hypothesis tests and A/B tests.',
        'How large n must be depends on the data. Symmetric, light-tailed distributions look normal within a handful of values; strongly skewed or heavy-tailed ones need many more. If the variance is infinite the theorem does not apply; for the Cauchy distribution the averages never settle at all.',
      ],
    },
  ],

  toolsNote: 'The theorem is a fact, not a tool. Libraries use it to turn a sample into a standard error and an interval, and make it easy to check by simulation.',
  tools: [
    { name: 'NumPy', kind: 'library', note: 'Simulate it directly: draw an array of shape (repetitions, n) from any distribution, take the mean along each row and plot the histogram of the results.' },
    { name: 'SciPy stats.sem', kind: 'function', note: 'Computes the standard error of the mean, s/√n, using the sample standard deviation with n − 1 in the denominator.' },
    { name: 'SciPy stats.norm · stats.t', kind: 'distributions', note: 'Provide the quantiles (1.96 for a 95% normal interval, a slightly larger value from t for small n) that turn a standard error into a confidence interval.' },
    { name: 'statsmodels', kind: 'library', note: 'DescrStatsW and the regression summaries report means and coefficients with standard errors and confidence intervals built on this approximation.' },
    { name: 'Bootstrap resampling', kind: 'method', note: 'Resample the observed data with replacement many times and recompute the statistic each time: an empirical sampling distribution that does not rely on the normal approximation.' },
    { name: 'R', kind: 'language', note: 't.test and friends compute the mean, its standard error and a t-based interval in one call.' },
  ],

  pipeline: {
    stages: ['Collect a sample', 'Compute the mean', 'Standard error s/√n', 'Confidence interval', 'Test or decision'],
    active: 2,
    note: 'The theorem is what lets one sample say something about the population: it gives the sample mean a known, approximately normal distribution around the truth.',
  },

  pitfalls: [
    'Believing that large samples make the data normal. The data keep their shape; only the distribution of the sample mean becomes bell-shaped.',
    'Treating "n ≥ 30" as part of the theorem. It is a rule of thumb. Skewed and heavy-tailed data can need far more.',
    'Applying it to dependent data. Rows from the same user, or consecutive time steps, are not independent, and the true standard error is usually larger than σ/√n suggests.',
    'Confusing standard deviation with standard error. The first describes the spread of individual values and does not shrink with n; the second describes the uncertainty of the mean and does.',
    'Expecting ten times the data to give ten times the precision. The standard error falls with √n, so it gives about 3.2 times.',
  ],

  takeaways: [
    'The mean of n independent values is approximately normal with mean μ and standard deviation σ/√n, whatever the data\'s own shape.',
    'σ/√n is the standard error: the typical distance between a sample mean and the true mean.',
    'Halving the standard error takes four times the data.',
    'This is the basis of confidence intervals: x̄ ± 1.96·SE covers μ about 95% of the time.',
  ],

  sources: [
    { title: 'Seeing Theory (Brown University): Probability distributions, central limit theorem', url: 'https://seeing-theory.brown.edu/probability-distributions/index.html' },
    { title: 'Diez, Çetinkaya-Rundel and Barr, "OpenIntro Statistics" (4th ed.)', url: 'https://www.openintro.org/book/os/' },
    { title: 'SciPy documentation: scipy.stats.sem', url: 'https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.sem.html' },
    { title: 'NumPy documentation: Random Generator', url: 'https://numpy.org/doc/stable/reference/random/generator.html' },
  ],

  build(s) {
    const { u } = s;
    const name = s.select('population', { label: 'Population shape', options: Object.keys(POPS), value: 'skewed (exponential)' });
    const n = s.slider('n', { label: 'Sample size n', min: 2, max: 40, step: 1, value: 10 });
    const pop = POPS[name];

    // ---- the simulation
    const sim = simulate(name, n), sim4 = simulate(name, 4 * n);
    const se = pop.sigma / Math.sqrt(n), se4 = pop.sigma / Math.sqrt(4 * n);
    const h1 = hist(sim.means.slice(0, 1)), h30 = hist(sim.means.slice(0, 30)), hAll = hist(sim.means), hAll4 = hist(sim4.means);
    const cover = sim.means.filter((v) => Math.abs(v - pop.mu) <= 1.96 * se).length / S;
    const firstMean = sim.means[0];
    const normal = u.sample((x) => npdf(x, pop.mu, se) * S * BW, X0, X1, 120);
    const nice = (v) => { if (v <= 10) return Math.max(4, Math.ceil(v / 2) * 2); const p = 10 ** Math.floor(Math.log10(v)); return [1, 2, 4, 6, 8, 10].map((m) => m * p).find((c) => c >= v); };
    const top = (h) => nice(Math.max(...h) * 1.12);
    // Share of the simulated means that would have to move bins to match the predicted normal exactly (total variation distance).
    const inBins = hAll.reduce((a, b) => a + b, 0);
    const pBin = u.range(BINS, (i) => Phi((X0 + (i + 1) * BW - pop.mu) / se) - Phi((X0 + i * BW - pop.mu) / se));
    const gap = 0.5 * (hAll.reduce((a, c, i) => a + Math.abs(c / S - pBin[i]), 0) + Math.abs((S - inBins) / S - (1 - u.sum(pBin))));
    const shape = gap < 0.065 ? 0 : gap < 0.12 ? 1 : 2; // 0 bell, 1 nearly, 2 not yet

    // ---- top: the population and one sample from it
    const pTop = Math.max(...u.sample(pop.pdf, X0, X1, 300).map((p) => p[1])) * 1.2;
    const popPlot = s.plot({
      x: 500, y: 128, w: 960, h: 216, xRange: [X0, X1], yRange: [0, pTop], yLabel: 'density', title: `the population of single values · mean ${pop.mu}, standard deviation ${pop.sigma.toFixed(2)}`,
      series: [{ points: u.sample(pop.pdf, X0, X1, 240), tone: 'blue', width: 3 }],
      points: sim.first.map((v) => ({ x: Math.min(v, X1), y: pTop * 0.06, tone: 'blue', r: 6, opacity: 0 })),
      marks: [{ x: u.clamp(firstMean, X0, X1), y: pTop * 0.06, tone: 'amber', r: 9, label: `mean ${firstMean.toFixed(2)}`, opacity: 0 }],
      lines: [{ x1: pop.mu, y1: 0, x2: pop.mu, y2: pTop, tone: 'muted', width: 1.5, dashed: true, opacity: 0 }],
    });
    const sample = (o) => popPlot.set({
      points: sim.first.map((v) => ({ x: Math.min(v, X1), y: pTop * 0.06, tone: 'blue', r: 6, opacity: o })),
      marks: [{ x: u.clamp(firstMean, X0, X1), y: pTop * 0.06, tone: 'amber', r: 9, label: `mean ${firstMean.toFixed(2)}`, opacity: o }],
    });

    // ---- bottom: the distribution of sample means
    const regs = (h, o) => [0, 1, 2].flatMap(() => h.map((c, i) => ({ x0: X0 + i * BW, x1: X0 + (i + 1) * BW, y0: 0, y1: c, tone: 'amber', opacity: o })));
    const vline = (x, tone, o, yTop, dashed = true) => ({ x1: x, y1: 0, x2: x, y2: yTop, tone, width: 2, dashed, opacity: o });
    const meanPlot = s.plot({
      x: 500, y: 394, w: 960, h: 292, xRange: [X0, X1], yRange: [0, 4], xLabel: 'value', yLabel: 'samples', title: 'means of samples', opacity: 0,
      series: [
        { points: outline(h1), tone: 'amber', width: 2, opacity: 1 },
        { points: outline(hAll4), tone: 'teal', width: 2.5, opacity: 0 },
        { points: normal, tone: 'violet', width: 3, opacity: 0 },
      ],
      regions: regs(h1, 1),
      lines: [vline(pop.mu - se, 'violet', 0, 4), vline(pop.mu + se, 'violet', 0, 4), vline(pop.mu - 1.96 * se, 'rose', 0, 4), vline(pop.mu + 1.96 * se, 'rose', 0, 4), vline(pop.mu, 'muted', 0, 4)],
    });
    const draw = ({ h, yTop, title, four = 0, norm = 0, seO = 0, ciO = 0, muO = 0 }) => meanPlot.set({
      opacity: 1, yRange: [0, yTop], title,
      series: [
        { points: outline(h), tone: 'amber', width: 2, opacity: 1 },
        { points: outline(hAll4), tone: 'teal', width: 2.5, opacity: four },
        { points: normal, tone: 'violet', width: 3, opacity: norm },
      ],
      regions: regs(h, 1),
      lines: [vline(pop.mu - se, 'violet', seO, yTop), vline(pop.mu + se, 'violet', seO, yTop), vline(pop.mu - 1.96 * se, 'rose', ciO, yTop), vline(pop.mu + 1.96 * se, 'rose', ciO, yTop), vline(pop.mu, 'muted', muO, yTop)],
    });
    const yAll = Math.max(top(hAll), nice(Math.max(...normal.map((p) => p[1])) * 1.05));
    const intro = s.text({ x: 500, y: 394, size: 22, tone: 'muted', text: 'This is the distribution of single values.\nThe question is what happens to their average.' });

    s.step('A population that is not a bell', `The curve shows how single values are distributed: ${pop.what}. Its mean is ${pop.mu} and its standard deviation ${pop.sigma.toFixed(2)}. Nothing about it is bell-shaped.`, () => {});

    s.step(`Draw ${n} values`, `Take ${n} independent values (the dots) and average them. This sample's mean is ${firstMean.toFixed(2)}; the true mean is ${pop.mu}. A different sample would give a different mean, so the sample mean is itself a random quantity.`, () => {
      sample(1);
      intro.set({ text: `one sample of ${n} values  →  one mean` });
    });

    s.step('Record the mean', 'Start a second chart that records only sample means, one block per sample. The individual values are thrown away. So far it holds a single block.', () => {
      intro.hide();
      draw({ h: h1, yTop: 4, title: 'means of samples · 1 sample so far' });
    });

    s.step('Repeat thirty times', `Draw another ${n} values, average, record. And again. After 30 samples the means already cluster around ${pop.mu}, ${n >= 4 ? 'much more tightly' : 'more tightly'} than single values do.`, () => {
      draw({ h: h30, yTop: top(h30), title: `means of samples · 30 samples of ${n}` });
    });

    s.step('Two thousand means', `After ${S.toLocaleString('en-US')} samples a shape appears. ${shape === 0 ? 'It is a bell, although the population is nothing like one.' : shape === 1 ? `It is close to a bell, though at n = ${n} traces of the population's shape remain.` : `It is tighter than the population but not yet a bell: n = ${n} is too few to wash out the population's shape.`} The means average ${sim.m.toFixed(3)}.`, () => {
      draw({ h: hAll, yTop: yAll, title: `means of ${S.toLocaleString('en-US')} samples of ${n}` });
      sample(0.35);
    });

    s.step('Compare with a normal curve', `The theorem predicts a normal curve centred on μ = ${pop.mu} (violet). About ${(gap * 100).toFixed(0)}% of the simulated means sit in a different bin from where the curve puts them; a few per cent is simulation noise. ${shape === 0 ? 'The match is close.' : shape === 1 ? 'The match is good but not exact; raise n and it tightens.' : 'The match is rough; raise n and watch it improve.'}`, () => {
      draw({ h: hAll, yTop: yAll, norm: 1, title: 'violet: the normal curve the theorem predicts' });
    });

    s.step('Standard error', `The width of that curve is the standard error: σ/√n = ${pop.sigma.toFixed(2)}/√${n} = ${se.toFixed(3)}. The standard deviation of the ${S.toLocaleString('en-US')} simulated means is ${sim.sd.toFixed(3)}. It is how far a sample mean typically lands from μ.`, () => {
      draw({ h: hAll, yTop: yAll, norm: 1, seO: 1, title: `dashed: true mean ± one standard error (${se.toFixed(3)})` });
    });

    s.step('Four times the data', `Use samples of ${4 * n} instead (teal). The standard error halves, from ${se.toFixed(3)} to ${se4.toFixed(3)}; the simulated spread is ${sim4.sd.toFixed(3)}. Precision grows with √n, so each halving costs four times the data.`, () => {
      draw({ h: hAll, yTop: Math.max(yAll, top(hAll4)), norm: 0.35, four: 1, title: `amber: samples of ${n} · teal: samples of ${4 * n}` });
    });

    s.step('A 95% interval', `${(cover * 100).toFixed(1)}% of the simulated means fall within 1.96 standard errors of μ. Turn that round: the interval x̄ ± 1.96 × SE around one sample's mean contains μ about that often.${Math.abs(cover - 0.95) > 0.02 ? ' Not 95% here: at this n the means are not yet normal.' : ''} This is a confidence interval.`, () => {
      draw({ h: hAll, yTop: yAll, norm: 1, ciO: 1, title: `dashed: true mean ± 1.96 standard errors · ${(cover * 100).toFixed(1)}% of means inside` });
    });

    s.step('What it does not say', 'The data did not become normal: the population above is unchanged. Only the average did. How large n must be depends on the shape; "30" is a rule of thumb, and for distributions with infinite variance the theorem does not hold.', () => {
      draw({ h: hAll, yTop: yAll, norm: 1, muO: 1, title: `the mean of ${n} values · approximately normal, centre ${pop.mu}, standard error ${se.toFixed(3)}` });
      sample(1);
      popPlot.set({ lines: [{ x1: pop.mu, y1: 0, x2: pop.mu, y2: pTop, tone: 'muted', width: 1.5, dashed: true, opacity: 1 }], title: `single values · still ${name.replace(/ \(.*\)/, '')}, mean ${pop.mu}, standard deviation ${pop.sigma.toFixed(2)}` });
    });
  },
};
