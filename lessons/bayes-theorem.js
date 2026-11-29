// Bayes' theorem as a head count: 1,000 people, a condition, and a test that is sometimes wrong.
const ROWS = 25, COLS = 40, PEOPLE = ROWS * COLS;
const pc = (v, d = 1) => `${Number((v * 100).toFixed(d))}%`;
const g = (v, d = 4) => String(Number(v.toFixed(d)));

export default {
  id: 'bayes-theorem',
  title: 'Bayes\' theorem',
  tagline: 'How to update a belief when evidence arrives, and why a positive result on an accurate test can still mean you are probably fine.',

  mechanism: [
    {
      h: 'Two questions that sound the same',
      p: [
        'A test tells you how likely a positive result is if you have a condition. What you want to know is the reverse: how likely you are to have the condition given a positive result. These are different numbers, and confusing them is one of the most common errors in reasoning with data.',
        'Bayes\' theorem converts one into the other. To do it, it needs a third number that the test alone cannot supply: how common the condition was before any testing. That is the prior, or base rate.',
      ],
    },
    {
      h: 'The formula',
      p: [
        'Call the hypothesis H (has the condition) and the evidence E (tested positive). The posterior P(H|E) is the share of all positive results that come from people who really have the condition. The numerator counts the true positives: the prior times the test\'s sensitivity. The denominator counts every positive, true and false.',
        'Counting people makes this concrete. Out of 1,000, find how many are true positives and how many are false positives. The posterior is the first number divided by the sum of both.',
      ],
      formula: 'P(H|E) = P(E|H)·P(H) / P(E)        P(E) = P(E|H)·P(H) + P(E|¬H)·P(¬H)',
    },
    {
      h: 'Why base rates dominate',
      p: [
        'When a condition is rare, the healthy group is huge. Even a small false-positive rate applied to a huge group produces more false alarms than there are real cases. With a 1% base rate, 90% sensitivity and a 9% false-positive rate, only about 9% of positives are real.',
        'The same arithmetic governs classifiers. Precision is the posterior probability that a flagged item is truly positive, so on a rare class precision collapses even when recall and specificity both look good. Fraud detection, medical screening and content moderation all live with this.',
      ],
    },
    {
      h: 'Updating again and again',
      p: [
        'Today\'s posterior is tomorrow\'s prior. A second, independent positive test starts from the updated belief and pushes it further. Evidence accumulates by repeated application of the same rule.',
        'Bayesian inference applies this to model parameters: start with a prior distribution over them, multiply by the likelihood of the observed data, and normalise to get a posterior distribution. For most realistic models the normalising term has no closed form, which is why sampling methods such as Markov chain Monte Carlo exist.',
      ],
      formula: 'posterior ∝ likelihood × prior',
    },
  ],

  toolsNote: 'The rule is one line of arithmetic. The tools differ in what they apply it to: class labels, or whole distributions over model parameters.',
  tools: [
    { name: 'scikit-learn naive Bayes', kind: 'library', note: 'GaussianNB and MultinomialNB estimate P(feature | class) and P(class) from the training data, assume features are independent given the class, and apply Bayes\' theorem to score each class.' },
    { name: 'PyMC', kind: 'probabilistic programming', note: 'You declare priors and a likelihood in Python; it draws samples from the posterior with gradient-based Markov chain Monte Carlo (the NUTS sampler).' },
    { name: 'Stan', kind: 'probabilistic programming', note: 'A modelling language compiled to C++. Its Hamiltonian Monte Carlo sampler uses gradients of the log posterior to explore it efficiently.' },
    { name: 'NumPyro', kind: 'probabilistic programming', note: 'The same style of model built on JAX, so sampling is compiled and can run on a GPU.' },
    { name: 'SciPy', kind: 'library', note: 'scipy.stats supplies the distributions for cases with a closed-form update, such as a Beta prior updated by binomial data.' },
  ],

  pipeline: {
    stages: ['Prior belief', 'Observe evidence', 'Weigh by likelihood', 'Posterior belief', 'Decide, or observe more'],
    active: 2,
    note: 'Bayes\' theorem is the update step. It sits wherever a system must turn a test result, a model score or new data into a revised probability.',
  },

  pitfalls: [
    'The base-rate fallacy: treating P(positive | condition) as if it were P(condition | positive). The second also depends on how rare the condition is.',
    'Judging a classifier by sensitivity and specificity alone when the positive class is rare. Most of its alerts may still be false.',
    'Reusing a prior from a different population. A test used on people with symptoms starts from a much higher base rate than the same test used for mass screening.',
    'Multiplying evidence that is not independent. Two tests that share a cause of error do not count as two separate updates.',
  ],

  takeaways: [
    'Posterior = likelihood × prior, divided by the total probability of the evidence.',
    'Count it out: true positives divided by all positives.',
    'A rare condition plus an imperfect test means most positives are false alarms.',
    'Each update\'s posterior becomes the prior for the next piece of evidence.',
  ],

  sources: [
    { title: '3Blue1Brown, "Bayes\' theorem"', url: 'https://www.3blue1brown.com/lessons/bayes-theorem' },
    { title: 'scikit-learn user guide: Naive Bayes', url: 'https://scikit-learn.org/stable/modules/naive_bayes.html' },
    { title: 'Stanford CS229: Machine Learning, syllabus and notes', url: 'https://cs229.stanford.edu/syllabus-autumn2018.html' },
    { title: 'PyMC documentation', url: 'https://www.pymc.io/' },
    { title: 'Stan documentation', url: 'https://mc-stan.org/docs/' },
  ],

  build(s) {
    const { u } = s;
    const prev = s.slider('prev', { label: 'Base rate: % who have it', min: 1, max: 30, step: 1, value: 1 }) / 100;
    const sens = s.slider('sens', { label: 'Sensitivity: % of cases caught', min: 50, max: 100, step: 5, value: 90 }) / 100;
    const fpr = s.slider('fpr', { label: 'False-positive rate: %', min: 1, max: 20, step: 1, value: 9 }) / 100;

    // ---- the head count (rounded to whole people) and the exact formula
    const nSick = Math.round(PEOPLE * prev);
    const nTP = Math.round(nSick * sens);
    const nFN = nSick - nTP;
    const nFP = Math.round((PEOPLE - nSick) * fpr);
    const nPos = nTP + nFP;
    const postCount = nTP / nPos;
    const bayes = (prior) => (sens * prior) / (sens * prior + fpr * (1 - prior));
    const pE = sens * prev + fpr * (1 - prev);
    const post = bayes(prev);
    const post2 = bayes(post);
    const other = Math.round(prev * 100) === 30 ? 0.01 : 0.3; // a second base rate to compare with in step 9

    // people are laid out in reading order: true positives, missed cases, false positives, everyone else
    const cellValue = (i, stage) => {
      const sick = i < nSick, tp = i < nTP, fp = i >= nSick && i < nSick + nFP;
      if (stage === 0) return 0.16;
      if (stage === 1) return sick ? -0.7 : 0.16;
      if (stage === 2) return tp ? -1 : sick ? -0.3 : 0.16;
      if (stage === 3) return tp ? -1 : sick ? -0.3 : fp ? 0.95 : 0.1;
      return tp ? -1 : sick ? -0.1 : fp ? 0.95 : 0.03;
    };
    const grid = (stage) => u.range(ROWS, (r) => u.range(COLS, (c) => cellValue(r * COLS + c, stage)));

    // ---- layout
    const people = s.matrix({ x: 345, y: 262, cell: 14, gap: 2, values: grid(0), range: [-1, 1], diverging: true, tone: 'blue', title: '1,000 people, one square each' });
    const lg1 = s.text({ x: 28, y: 486, anchor: 'start', text: '■ has the condition', size: 15, tone: 'rose', opacity: 0 });
    const lg2 = s.text({ x: 210, y: 486, anchor: 'start', text: '■ healthy, but tested positive', size: 15, tone: 'blue', opacity: 0 });
    const r1 = s.text({ x: 692, y: 62, anchor: 'start', text: `base rate       P(C)      = ${pc(prev, 0)}`, mono: true, size: 15, opacity: 0 });
    const r2 = s.text({ x: 692, y: 90, anchor: 'start', text: `sensitivity     P(+ | C)  = ${pc(sens, 0)}`, mono: true, size: 15, opacity: 0 });
    const r3 = s.text({ x: 692, y: 118, anchor: 'start', text: `false positives P(+ | ¬C) = ${pc(fpr, 0)}`, mono: true, size: 15, opacity: 0 });
    const who = s.bars({ x: 835, y: 240, w: 290, h: 150, horizontal: true, values: [0, 0], labels: ['true +', 'false +'], max: Math.max(nTP, nFP), labelW: 66, digits: 0, tone: 'blue', hl: 0, hlTone: 'rose', title: 'who tested positive', opacity: 0 });
    const cmp = s.bars({ x: 835, y: 240, w: 290, h: 150, horizontal: true, values: [sens * 100, post * 100], labels: ['P(+ | C)', 'P(C | +)'], max: 100, labelW: 78, digits: 1, tone: 'teal', hl: 1, hlTone: 'amber', title: 'two different questions, in %', opacity: 0 });
    const curve = s.plot({
      x: 835, y: 275, w: 300, h: 250, xRange: [0, 30], yRange: [0, 100], xLabel: 'base rate, %', title: 'P(C | +) in %, by base rate',
      series: [{ points: u.sample((x) => bayes(x / 100) * 100, 0, 30, 61), tone: 'amber', width: 3 }],
      marks: [{ x: prev * 100, y: post * 100, tone: 'rose', r: 7, label: pc(post) }],
      opacity: 0,
    });
    const answer = s.number({ x: 835, y: 440, value: postCount * 100, prefix: 'P(C | +) = ', suffix: '%', digits: 1, size: 27, tone: 'amber', opacity: 0 });
    const formula = s.text({ x: 500, y: 528, text: '', size: 18, opacity: 0 });
    const ask = s.text({ x: 835, y: 270, text: 'One person tests positive.\nHow likely is it that they\nreally have the condition?', size: 20, tone: 'muted' });

    s.step('1,000 people', 'A screening test is given to 1,000 people. Take one person who tests positive. How likely is it that this person actually has the condition? The test alone cannot say. It takes three numbers.', () => {});

    s.step('The prior', `Before any testing, ${pc(prev, 0)} of people have the condition: ${nSick} of the 1,000. This base rate is the prior. Pick a person at random and it is your best estimate that they have it.`, () => {
      people.set({ values: grid(1) });
      s.show(r1, lg1);
    });

    s.step('Test those who have it', `The test catches ${pc(sens, 0)} of real cases. Of the ${nSick} people with the condition, ${nTP} test positive${nFN ? ` and ${nFN} ${nFN === 1 ? 'is' : 'are'} missed (shown faded)` : ''}. That rate, P(+ | C), is the test's sensitivity.`, () => {
      people.set({ values: grid(2) });
      r2.show();
    });

    s.step('Test the healthy people', `The test also fires on ${pc(fpr, 0)} of healthy people. There are ${PEOPLE - nSick} of them, so that is ${nFP} false positives. A modest rate applied to a large group is a lot of people.`, () => {
      people.set({ values: grid(3) });
      s.show(r3, lg2);
    });

    s.step('Everyone who tested positive', `A positive result puts you somewhere in the coloured group: ${nTP} true positives plus ${nFP} false positives, ${nPos} people in all. Everyone else is now irrelevant to the question.`, () => {
      people.set({ values: grid(4) });
      ask.hide();
      who.set({ opacity: 1, values: [nTP, nFP] });
    });

    s.step('The posterior', `Of those ${nPos} positives, ${nTP} really have the condition: ${nTP} / ${nPos} = ${pc(postCount)}. That is P(C | +), the posterior: the prior of ${pc(prev, 0)} updated by the evidence of a positive test.`, () => {
      answer.show().pulse();
    });

    s.step('Bayes\' theorem', `The formula is the same head count written with probabilities. True positives: ${g(sens)} × ${g(prev)} = ${g(sens * prev)}. All positives: ${g(pE)}. Divide and you get ${pc(post)}.${pc(post) === pc(postCount) ? '' : ` The head count gave ${pc(postCount)} only because it rounds to whole people.`}`, () => {
      answer.set({ value: post * 100 });
      formula.set({ opacity: 1, text: `P(C | +) = P(+ | C)·P(C) / P(+) = ${g(sens)} × ${g(prev)} / ${g(pE)} = ${g(post, 3)}` });
    });

    s.step('Two different questions', `P(+ | C) = ${pc(sens, 0)} describes the test. P(C | +) = ${pc(post)} describes the person. Mixing them up is the base-rate fallacy. The same gap is why a classifier's precision can be low on a rare class while its recall is high.`, () => {
      who.hide();
      cmp.show();
    });

    s.step('The base rate drives it', `Hold the test fixed and vary only how common the condition is. At a base rate of ${pc(prev, 0)} a positive means ${pc(post)}; at ${pc(other, 0)} the same test gives ${pc(bayes(other))}. Move the base-rate slider to travel along the curve.`, () => {
      cmp.hide();
      curve.show();
    });

    s.step('A second positive test', `Test the same person again. The prior is no longer ${pc(prev, 0)}; it is the ${pc(post)} we just computed. If the second test's errors are independent of the first, another positive lifts the probability to ${pc(post2)}.`, () => {
      curve.hide();
      cmp.set({ opacity: 1, values: [prev * 100, post * 100, post2 * 100], labels: ['prior', '1 test +', '2 tests +'], hl: 2, labelW: 78, title: 'P(has the condition), in %' });
      answer.set({ value: post2 * 100, prefix: 'after two: ' });
      formula.set({ text: `today's posterior is tomorrow's prior:   ${pc(prev, 0)}  →  ${pc(post)}  →  ${pc(post2)}` });
    });

    s.step('Evidence updates belief', `Start from the base rate, weigh the evidence by how likely it is under each explanation, and renormalise. With these numbers one positive moves ${pc(prev, 0)} to ${pc(post)}. Ignore the prior and you will be confidently wrong.`, () => {
      people.set({ values: grid(3) });
      formula.set({ text: 'posterior  =  likelihood × prior  /  evidence' });
      answer.set({ value: post * 100, prefix: 'P(C | +) = ' });
      cmp.set({ values: [prev * 100, post * 100, post2 * 100], hl: 1 });
    });
  },
};
