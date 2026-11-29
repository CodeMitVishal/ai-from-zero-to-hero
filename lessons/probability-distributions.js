// Probability distributions: a binomial you can count, a normal you measure by area, and an LLM's next-token distribution.
const N = 10;                                   // trials in the binomial
const TOKENS = ['mat', 'floor', 'sofa', 'roof', 'moon'];
const LOGITS = [3.2, 2.4, 2.0, 0.8, -0.5];      // illustrative scores for "The cat sat on the ___"

const choose = (n, k) => { let c = 1; for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i; return c; };
// Normal CDF via the Abramowitz and Stegun 7.1.26 approximation of erf (absolute error below 1.5e-7).
const erf = (x) => {
  const sgn = x < 0 ? -1 : 1, a = Math.abs(x), t = 1 / (1 + 0.3275911 * a);
  const poly = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t;
  return sgn * (1 - poly * Math.exp(-a * a));
};
const cdf = (x, sd) => 0.5 * (1 + erf(x / (sd * Math.SQRT2)));
const pdf = (x, sd) => Math.exp(-(x * x) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI));
const g = (v, d = 2) => { const n = Number(v.toFixed(d)); return String(n === 0 ? 0 : n); };

export default {
  id: 'probability-distributions',
  title: 'Probability distributions',
  tagline: 'A distribution says how likely each outcome is. Its shape, centre and spread are how models describe uncertainty.',

  mechanism: [
    {
      h: 'Outcomes and their probabilities',
      p: [
        'A random variable is a quantity whose value is not known in advance: the result of a coin flip, the number of clicks today, the next word in a sentence. A probability distribution lists every value it can take and how likely each one is.',
        'For a variable with separate, countable outcomes the list is a probability mass function. Every probability is between 0 and 1 and together they add up to exactly 1, because something must happen.',
      ],
      formula: 'discrete:  p(x) ≥ 0   and   Σ p(x) = 1',
    },
    {
      h: 'Families you meet constantly',
      p: [
        'A Bernoulli distribution is one yes-or-no trial with success probability p. Count the successes in n independent trials and you get the binomial. A categorical distribution generalises the coin to many unordered outcomes, each with its own probability. The Poisson counts events in a fixed interval.',
        'Each family is a formula with a few parameters. Fitting a model usually means choosing those parameters so that the observed data becomes as likely as possible.',
      ],
      formula: 'binomial:  P(k) = C(n, k) · pᵏ · (1 − p)ⁿ⁻ᵏ',
    },
    {
      h: 'Continuous variables: density and area',
      p: [
        'Height, time and temperature can take any value in a range, so no single exact value has positive probability. A continuous distribution is described by a density curve instead. Probability is the area under the curve over an interval, and the whole area is 1.',
        'The normal distribution is the bell curve with mean μ and standard deviation σ. About 68.3% of its area lies within one σ of the mean and about 95.4% within two. A density value is probability per unit of x, not a probability, so it can be larger than 1 when the curve is narrow.',
      ],
      formula: 'normal:  p(x) = exp( −(x − μ)² / 2σ² ) / ( σ·√(2π) )        P(a < X < b) = ∫ₐᵇ p(x) dx',
    },
    {
      h: 'Two summaries: expectation and variance',
      p: [
        'The expected value is the average you would get over many draws: each outcome weighted by its probability. The variance is the expected squared distance from that average, and its square root, the standard deviation, is in the same units as the data.',
        'These two numbers do not describe the whole shape, but they are what most of statistics and machine learning works with. A language model\'s output at each step is a categorical distribution over its vocabulary, and generating text means sampling from it.',
      ],
      formula: 'E[X] = Σ x·p(x)        Var[X] = E[(X − μ)²]        binomial: mean n·p, variance n·p·(1 − p)',
    },
  ],

  toolsNote: 'Libraries give each distribution the same small set of operations: evaluate the probability, evaluate the cumulative probability, and draw samples.',
  tools: [
    { name: 'SciPy (scipy.stats)', kind: 'library', note: 'One object per distribution. pmf or pdf evaluates the formula, cdf integrates it up to a point, ppf inverts the cdf and rvs draws random samples.' },
    { name: 'NumPy random Generator', kind: 'library', note: 'np.random.default_rng() wraps a pseudo-random bit generator and transforms its uniform output into binomial, normal, Poisson and other draws.' },
    { name: 'torch.distributions', kind: 'framework', note: 'Distribution objects whose log_prob is differentiable, so a network can output the parameters of a distribution and be trained by maximising the likelihood of the data.' },
    { name: 'statsmodels', kind: 'library', note: 'Fits statistical models by estimating distribution parameters from data and reports the uncertainty of those estimates.' },
    { name: 'R (dnorm, pbinom, rnorm …)', kind: 'language', note: 'A naming scheme worth knowing: d for density or mass, p for cumulative probability, q for quantile, r for random draws.' },
  ],

  pipeline: {
    stages: ['Data', 'Assume a distribution family', 'Estimate its parameters', 'Compute probabilities or sample', 'Decide or generate'],
    active: 3,
    note: 'Distributions appear at both ends of machine learning: as assumptions about data when training, and as the model\'s output when it predicts a class or samples the next token.',
  },

  pitfalls: [
    'Reading a density as a probability. The height of a density curve can exceed 1; only areas are probabilities.',
    'Asking for P(X = exact value) with a continuous variable. It is 0. Ask about an interval instead.',
    'Assuming data is normal because it is convenient. Counts, waiting times and incomes are usually skewed, and the 68 and 95 per cent rules do not apply to them.',
    'Summarising with the mean alone. Two very different shapes can share a mean and a variance.',
  ],

  takeaways: [
    'A distribution assigns probability to every possible outcome, and the total is always 1.',
    'Discrete outcomes get probabilities directly; continuous ones get a density, and probability is area under it.',
    'Expectation is the probability-weighted average; variance measures spread around it.',
    'A classifier or language model outputs a categorical distribution, and predictions are read or sampled from it.',
  ],

  sources: [
    { title: 'SciPy documentation: Statistical functions (scipy.stats)', url: 'https://docs.scipy.org/doc/scipy/reference/stats.html' },
    { title: 'Goodfellow, Bengio, Courville, "Deep Learning", ch. 3: Probability and Information Theory', url: 'https://www.deeplearningbook.org/contents/prob.html' },
    { title: 'SciPy tutorial: Statistics (scipy.stats)', url: 'https://docs.scipy.org/doc/scipy/tutorial/stats.html' },
    { title: 'PyTorch documentation: torch.distributions', url: 'https://pytorch.org/docs/stable/distributions.html' },
    { title: 'NumPy documentation: Random Generator', url: 'https://numpy.org/doc/stable/reference/random/generator.html' },
  ],

  build(s) {
    const { u } = s;
    const p = s.slider('p', { label: 'Success probability p', min: 0.1, max: 0.9, step: 0.1, value: 0.3 });
    const sd = s.slider('sigma', { label: 'Normal: standard deviation σ', min: 0.5, max: 2, step: 0.25, value: 1 });

    // ---- binomial: the real numbers
    const ks = u.range(N + 1);
    const pmf = ks.map((k) => choose(N, k) * p ** k * (1 - p) ** (N - k));
    const total = u.sum(pmf);
    const mean = u.sum(ks.map((k) => k * pmf[k]));
    const variance = u.sum(ks.map((k) => (k - mean) ** 2 * pmf[k]));
    const sdB = Math.sqrt(variance);
    const mode = pmf.indexOf(Math.max(...pmf));
    const within = ks.filter((k) => Math.abs(k - mean) <= sdB);
    const pWithin = u.sum(within.map((k) => pmf[k]));
    const rand = u.rng(7);
    const draw = () => { let c = 0; for (let i = 0; i < N; i++) if (rand() < p) c++; return c; };
    const freq = (n) => { const f = ks.map(() => 0); for (let i = 0; i < n; i++) f[draw()] += 1 / n; return f; };
    const f20 = freq(20), f2000 = freq(2000);
    const m20 = u.sum(ks.map((k) => k * f20[k])), m2000 = u.sum(ks.map((k) => k * f2000[k]));
    const barMax = Math.max(...pmf, ...f20, ...f2000) * 1.08;

    // ---- normal
    const XR = [-6, 6];
    const curve = (sg) => u.sample((x) => pdf(x, sg), XR[0], XR[1], 241);
    const peak = pdf(0, sd);
    const area = (k) => cdf(k * sd, sd) - cdf(-k * sd, sd);
    const strips = (k, on) => {
      const out = [];
      for (let layer = 0; layer < 3; layer++) for (let i = 0; i < 40; i++) {
        const a = -k * sd + (2 * k * sd * i) / 40, b = a + (2 * k * sd) / 40;
        out.push({ x0: a, x1: b, y0: 0, y1: pdf((a + b) / 2, sd), tone: 'amber', opacity: on });
      }
      return out;
    };
    const edges = (k, on) => [
      { x1: -k * sd, y1: 0, x2: -k * sd, y2: pdf(k * sd, sd), tone: 'amber', width: 2.5, opacity: on },
      { x1: k * sd, y1: 0, x2: k * sd, y2: pdf(k * sd, sd), tone: 'amber', width: 2.5, opacity: on },
    ];
    const NARROW = 0.1;
    const yTop = Math.ceil(peak * 1.15 * 20) / 20;

    // ---- categorical (LLM)
    const probs = u.softmax(LOGITS);
    const rand2 = u.rng(11);
    const pick = () => { const r = rand2(); let acc = 0; for (let i = 0; i < probs.length; i++) { acc += probs[i]; if (r < acc) return i; } return probs.length - 1; };
    const samples = u.range(8, () => TOKENS[pick()]);

    // ---- layout
    const bars = s.bars({ x: 330, y: 280, w: 600, h: 480, values: [1 - p, p], labels: ['no (0)', 'yes (1)'], max: 1, digits: 2, tone: 'blue', title: 'one trial: probability of each outcome' });
    const bell = s.plot({
      x: 330, y: 280, w: 600, h: 480, xRange: XR, yRange: [0, yTop], xLabel: 'value x', title: 'normal distribution: density p(x)',
      series: [{ points: curve(sd), tone: 'blue', width: 3 }, { points: curve(sd), tone: 'rose', width: 3, opacity: 0 }],
      regions: strips(1, 0), lines: edges(1, 0), opacity: 0,
    });
    const cat = s.bars({ x: 330, y: 318, w: 600, h: 380, horizontal: true, values: probs, labels: TOKENS, max: 1, labelW: 70, digits: 3, tone: 'violet', title: 'P(next token)', opacity: 0 });
    const prompt = s.tokens(['The', 'cat', 'sat', 'on', 'the', '___'], { x: 330, y: 80, gap: 8, size: 17, opacity: 0 });
    const hdr = s.text({ x: 820, y: 76, text: `Bernoulli(p = ${g(p)})`, size: 21, weight: 600 });
    const rows = u.range(4, (i) => s.text({ x: 672, y: 146 + i * 42, anchor: 'start', text: '', mono: true, size: 18, opacity: 0 }));
    const formula = s.text({ x: 820, y: 362, text: '', size: 17, opacity: 0 });
    const note = s.text({ x: 820, y: 452, text: '', size: 16, tone: 'muted', opacity: 0 });
    const row = (i, text, tone = 'ink') => rows[i].set({ opacity: 1, text, tone });

    s.step('One yes-or-no trial', `The simplest distribution has two outcomes. A trial succeeds with probability p = ${g(p)} and fails with probability ${g(1 - p)}. The two probabilities add to 1, because one of them must happen.`, () => {
      row(0, `P(yes) = ${g(p)}`);
      row(1, `P(no)  = ${g(1 - p)}`);
    });

    s.step('Count successes in 10 trials', `Repeat the trial ${N} times and count the successes. The count can be 0 to ${N}, and each count has its own probability. This is the binomial distribution. The most likely count is ${mode}, with probability ${g(pmf[mode], 3)}.`, () => {
      bars.set({ values: pmf, labels: ks.map(String), max: barMax, title: `P(k successes in ${N} trials)`, hl: mode });
      hdr.set({ text: `Binomial(n = ${N}, p = ${g(p)})` });
      row(0, `P(k = ${mode}) = ${g(pmf[mode], 3)}`, 'amber');
      rows[1].hide();
      formula.set({ opacity: 1, text: `P(k) = C(${N}, k) · pᵏ · (1 − p)ⁿ⁻ᵏ` });
    });

    s.step('It sums to one', `Add all ${N + 1} bars and you get ${g(total, 3)}. That is the defining rule of a probability mass function: every value is between 0 and 1, and together they account for everything that can happen.`, () => {
      bars.set({ hl: -1 });
      row(0, `Σ P(k) = ${total.toFixed(3)}`);
      formula.set({ text: 'Σ p(x) = 1' });
    });

    s.step('Expected value', `Weight each count by its probability and add: E[X] = Σ k·P(k) = ${g(mean, 3)}. For a binomial this always equals n·p = ${N} × ${g(p)}. It is the long-run average count, the balance point of the bars.`, () => {
      bars.set({ hl: Math.round(mean) });
      row(1, `E[X] = n·p = ${g(mean, 3)}`, 'amber');
      formula.set({ text: 'E[X] = Σ x · p(x)' });
    });

    s.step('Variance and spread', `Variance is the expected squared distance from the mean: ${g(variance, 3)}, which for a binomial is n·p·(1 − p). Its square root, the standard deviation, is ${g(sdB)}. Counts within one standard deviation of the mean hold ${g(pWithin * 100, 0)}% of the probability.`, () => {
      bars.set({ hl: within });
      row(2, `Var[X] = ${g(variance, 3)}`);
      row(3, `sd = √Var = ${g(sdB)}`);
      formula.set({ text: 'Var[X] = E[(X − μ)²]' });
    });

    s.step('Draw 20 samples', `Run the 10-trial experiment 20 times and plot how often each count came up. The bars are ragged and their average is ${g(m20)}, not exactly ${g(mean)}. A small sample is a noisy picture of the distribution behind it.`, () => {
      bars.set({ values: f20, hl: -1, tone: 'teal', title: 'share of 20 simulated experiments with k successes' });
      row(0, 'samples = 20', 'teal');
      row(1, `sample mean = ${g(m20)}`, 'teal');
      rows[2].hide(); rows[3].hide();
      formula.set({ text: `true mean = ${g(mean)}` });
    });

    s.step('Draw 2,000 samples', `With 2,000 experiments the observed shares settle onto the true probabilities and the sample mean is ${g(m2000, 3)}. Probabilities are long-run frequencies: this is the link between a formula and data.`, () => {
      bars.set({ values: f2000, title: 'share of 2,000 simulated experiments with k successes' });
      row(0, 'samples = 2000', 'teal');
      row(1, `sample mean = ${g(m2000, 3)}`, 'teal');
    });

    s.step('Continuous: a density curve', `A measurement such as height can take any value, so bars no longer work. A normal distribution with mean 0 and standard deviation σ = ${g(sd)} is a smooth density curve. Its peak height here is ${g(peak, 3)}.`, () => {
      bars.hide();
      bell.show();
      hdr.set({ text: `Normal(μ = 0, σ = ${g(sd)})` });
      row(0, `peak density = ${g(peak, 3)}`, 'blue');
      rows[1].hide();
      formula.set({ text: 'p(x) = exp(−(x − μ)² / 2σ²) / (σ√(2π))', size: 15 });
    });

    s.step('Probability is area', `For a continuous variable, probability is the area under the curve over an interval. Between −σ and +σ, that is from ${g(-sd)} to ${g(sd)}, the area is ${g(area(1), 3)}: about 68% of draws land within one standard deviation of the mean.`, () => {
      bell.set({ regions: strips(1, 1), lines: edges(1, 1) });
      row(1, `P(${g(-sd)} < X < ${g(sd)}) = ${g(area(1), 3)}`, 'amber');
      formula.set({ text: 'P(a < X < b) = area under p(x) from a to b', size: 16 });
    });

    s.step('Two standard deviations', `Widen the interval to ±2σ, from ${g(-2 * sd)} to ${g(2 * sd)}, and the area grows to ${g(area(2), 3)}. The whole curve has area exactly 1. These percentages hold for every normal distribution, whatever its σ.`, () => {
      bell.set({ regions: strips(2, 1), lines: edges(2, 1) });
      row(2, `P(${g(-2 * sd)} < X < ${g(2 * sd)}) = ${g(area(2), 3)}`, 'amber');
    });

    s.step('Density is not probability', `Squeeze σ down to ${NARROW} and the peak rises to ${g(pdf(0, NARROW))}. A density above 1 is fine: it is probability per unit of x, and the area is still 1. The chance of any single exact value is 0.`, () => {
      bell.set({
        yRange: [0, 4.4], regions: strips(2, 0), lines: edges(2, 0),
        series: [{ points: curve(sd), tone: 'blue', width: 3 }, { points: curve(NARROW), tone: 'rose', width: 3, opacity: 1 }],
      });
      row(3, `σ = ${NARROW}: peak = ${g(pdf(0, NARROW))}`, 'rose');
      formula.set({ text: 'height can exceed 1, total area cannot' });
    });

    s.step('A model outputs a distribution', `A language model ends each step with a categorical distribution over its vocabulary. This one is illustrative and cut down to five tokens. Generating text means drawing from it. Eight draws here: ${samples.join(', ')}.`, () => {
      bell.hide();
      rows.forEach((r) => r.hide());
      cat.set({ opacity: 1, hl: 0 });
      s.show(prompt);
      prompt[5].tone('violet').glow();
      hdr.set({ text: 'Categorical distribution' });
      formula.set({ text: `Σ P(token) = ${u.sum(probs).toFixed(2)}`, size: 18 });
      note.set({ opacity: 1, text: `8 samples:\n${samples.slice(0, 4).join('  ')}\n${samples.slice(4).join('  ')}` });
    });
  },
};
