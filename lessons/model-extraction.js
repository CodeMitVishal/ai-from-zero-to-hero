// Model extraction on a toy: a victim classifier with a circular decision boundary sits behind an API.
// The attacker sends evenly spread inputs (a Halton sequence), labels them with the victim's answers,
// and trains a copy (1-nearest-neighbour). Agreement is measured on a fixed 30 × 30 test grid.
const CX = 0.55, CY = 0.5, R = 0.3;                       // the victim's secret: flag inside this circle
const victim = (x, y) => ((x - CX) ** 2 + (y - CY) ** 2 < R * R ? 1 : 0);
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const QUERIES = Array.from({ length: 96 }, (_, i) => [halton(i + 1, 2), halton(i + 1, 3)]);
const G = 30;                                              // test grid: 900 inputs
const GRID = Array.from({ length: G * G }, (_, k) => [((k % G) + 0.5) / G, (Math.floor(k / G) + 0.5) / G]);
const NS = Array.from({ length: 12 }, (_, i) => 8 * (i + 1)); // the slider's values: 8, 16, ..., 96

const copyOf = (n) => {
  const pts = QUERIES.slice(0, n).map(([x, y]) => [x, y, victim(x, y)]);
  return (x, y) => {
    let best = Infinity, lab = 0;
    for (const p of pts) { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < best) { best = d; lab = p[2]; } }
    return lab;
  };
};
const agreement = (n) => { const c = copyOf(n); return (100 * GRID.filter(([x, y]) => c(x, y) === victim(x, y)).length) / GRID.length; };

export default {
  id: 'model-extraction',
  title: 'Model extraction',
  tagline: 'With nothing but query access, an attacker can label inputs with your model\'s answers and train a copy of it.',

  mechanism: [
    {
      h: 'Every answer is a training label',
      p: [
        'Many models are reachable only through an API: you send an input, you get an answer, and the weights stay on the owner\'s servers. Model extraction, also called model stealing, uses that access to build a copy. The attacker chooses inputs, sends them, records the answers, and trains their own model on the pairs.',
        'The attacker does not need the original training data, which is often the most expensive part of building a model. The victim labels the attacker\'s inputs for them, one query at a time. The copy may be used as it is, to avoid paying for the service, or as a practice target for finding inputs that fool the original.',
      ],
    },
    {
      h: 'What the research showed',
      p: [
        'Tramèr, Zhang, Juels, Reiter and Ristenpart ("Stealing Machine Learning Models via Prediction APIs", USENIX Security 2016) showed simple attacks that copy logistic regressions, decision trees and neural networks with near-perfect agreement, and demonstrated them against two commercial prediction services, BigML and Amazon Machine Learning. Answers that include confidence scores make it much easier: for a logistic regression over d features, d + 1 well-chosen queries with scores give d + 1 equations, enough to solve for every weight exactly.',
        'Returning only the label is the natural counter-measure, but they found it is not enough: retraining on labels alone, choosing new queries near the boundary, still produced copies that matched on over 99% of tested inputs, at the cost of more queries. Rounding scores to fewer decimals weakened the attack without stopping it.',
      ],
      formula: 'logit(p) = w₁x₁ + … + w_d x_d + b      d + 1 unknowns → d + 1 queries with scores',
    },
    {
      h: 'How to measure a copy',
      p: [
        'Fidelity is the share of inputs on which the copy and the victim give the same answer. It should be compared with a dumb baseline: if most inputs belong to one class, a copy that always gives that answer already agrees on most of them. The animation shows both.',
        'Errors gather along the decision boundary, where a few queries leave room for doubt. More queries, or queries placed near the boundary, shrink that strip.',
      ],
      formula: 'agreement = (inputs where copy(x) = victim(x)) / (inputs tested)',
    },
    {
      h: 'Defences raise the price',
      p: [
        'Nothing that answers queries can be made impossible to copy; defences make copying slower, noisier, more visible or legally risky. Return labels instead of full probabilities, or round them. Set rate limits and quotas per account. Monitor query streams: PRADA (Juuti et al., 2019) raises an alarm when the spacing between an account\'s successive queries looks unlike normal traffic. Watermark answers: DAWN (Szyller et al.) changes the answers to under 0.5% of queries so that a copy trained on them carries a mark the owner can show. Contracts and terms of use make training a competing model on the outputs a breach.',
        'Large language models are attacked the same way: Carlini et al. (2024) recovered the embedding projection layer of production language models through their public APIs. Query access can also pull out what an LLM application keeps hidden in its context, such as its system prompt. The OWASP Top 10 for LLM Applications (2026 edition) advises assuming that hidden context will be discovered, so it must not contain secrets.',
      ],
    },
  ],

  toolsNote: 'Attack libraries let you test how quickly your own model can be copied; the defences are mostly settings in the serving layer.',
  tools: [
    { name: 'Adversarial Robustness Toolbox (ART)', kind: 'library', note: 'Its art.attacks.extraction module implements CopycatCNN, KnockoffNets and functionally equivalent extraction, so you can measure how many queries a copy of your own model needs.' },
    { name: 'ART output postprocessors', kind: 'library', note: 'Defences in art.defences.postprocessor change what the model returns: ClassLabels, Rounded, HighConfidence, GaussianNoise and ReverseSigmoid. Each reduces the information per answer.' },
    { name: 'API gateway rate limits', kind: 'infrastructure', note: 'Gateways such as Kong, NGINX or a cloud API manager count requests per key and refuse those above a quota, which turns a fast extraction into a slow one that someone may notice.' },
    { name: 'Query logging and anomaly detection', kind: 'monitoring', note: 'Store every query with its account, then look for streams that sweep the input space evenly or cluster at the decision boundary, the pattern PRADA was designed to detect.' },
  ],

  pipeline: {
    stages: ['Train the model', 'Deploy behind an API', 'Answer queries', 'Limit detail and rate', 'Monitor query streams', 'Watermark and contract'],
    active: 2,
    note: 'Extraction attacks the serving stage: everything happens through ordinary queries. The defences sit in the API layer around the model, not in the model itself.',
  },

  pitfalls: [
    'Assuming a model is safe because its weights are private. Query access is enough to copy its behaviour.',
    'Returning full probability vectors by default. Most users only need the label; every extra decimal helps an attacker.',
    'Judging a copy by raw agreement. Compare it with always giving the most common answer, which can already look high.',
    'Rate-limiting per key only. An attacker can spread queries over many accounts, so watch patterns across accounts too.',
    'Putting secrets in an LLM\'s system prompt and relying on an instruction to keep them hidden. Treat anything in the context as discoverable.',
  ],

  takeaways: [
    'Query access is enough to copy a model: every answer is a free training label.',
    'Confidence scores leak far more than labels; for simple models they can give away the exact weights.',
    'Defences cannot make copying impossible. They make it slower, more visible and easier to prove: less detail, rate limits, monitoring, watermarks, contracts.',
    'For LLM applications, assume hidden context such as the system prompt can be extracted too.',
  ],

  sources: [
    { title: 'Tramèr, Zhang, Juels, Reiter, Ristenpart, "Stealing Machine Learning Models via Prediction APIs" (USENIX Security 2016)', url: 'https://arxiv.org/abs/1609.02943' },
    { title: 'Juuti, Szyller, Marchal, Asokan, "PRADA: Protecting against DNN Model Stealing Attacks" (IEEE EuroS&P 2019)', url: 'https://arxiv.org/abs/1805.02628' },
    { title: 'Szyller, Atli, Marchal, Asokan, "DAWN: Dynamic Adversarial Watermarking of Neural Networks" (2019, ACM Multimedia 2021)', url: 'https://arxiv.org/abs/1906.00830' },
    { title: 'Carlini et al., "Stealing Part of a Production Language Model" (2024)', url: 'https://arxiv.org/abs/2403.06634' },
    { title: 'OWASP Top 10 for LLM Applications (2026 edition): LLM08:2026 Hidden Context Exposure', url: 'https://genai.owasp.org/llm2026/llm082026-hidden-context-exposure/' },
  ],

  build(s) {
    const { u } = s;
    const n = s.slider('queries', { label: 'Queries the attacker sends', min: 8, max: 96, step: 8, value: 24 });
    const N = u.clamp(Math.round(n / 8) * 8, 8, 96);

    // ---- the real computation
    const pts = QUERIES.slice(0, N).map(([x, y]) => ({ x, y, lab: victim(x, y) }));
    const flagged = pts.filter((p) => p.lab).length;
    const copy = copyOf(N);
    const curve = NS.map((k) => [k, agreement(k)]);
    const agr = agreement(N);
    const base = (100 * GRID.filter(([x, y]) => !victim(x, y)).length) / GRID.length; // always answer "no flag"
    const wrong = GRID.length - Math.round((agr * GRID.length) / 100);
    const pct = (v) => `${v.toFixed(1)}%`;
    const cell = 1 / G;
    const copyRegions = GRID.filter(([x, y]) => copy(x, y)).map(([x, y]) => ({ x0: x - cell / 2, x1: x + cell / 2, y0: y - cell / 2, y1: y + cell / 2, tone: 'rose', opacity: 0.4 }));
    const diffRegions = GRID.filter(([x, y]) => copy(x, y) !== victim(x, y)).map(([x, y]) => ({ x0: x - cell / 2, x1: x + cell / 2, y0: y - cell / 2, y1: y + cell / 2, tone: 'amber', opacity: 0.9 }));
    const circle = u.range(73, (i) => { const a = (2 * Math.PI * i) / 72; return [CX + R * Math.cos(a), CY + R * Math.sin(a)]; });
    const rand = u.rng(7);
    const normal = u.range(12, () => ({ x: u.clamp(0.28 + 0.06 * u.gauss(rand), 0.02, 0.98), y: u.clamp(0.8 + 0.05 * u.gauss(rand), 0.02, 0.98) }));

    // ---- left column: who talks to whom
    const attacker = s.box({ x: 115, y: 70, w: 190, h: 64, label: 'Attacker', sub: 'can only send queries', tone: 'rose' });
    const api = s.box({ x: 115, y: 232, w: 190, h: 70, label: 'Victim model', sub: 'API only, weights hidden', tone: 'violet', size: 17 });
    const copyBox = s.box({ x: 115, y: 375, w: 190, h: 64, label: 'Copy', sub: 'trained on the answers', tone: 'rose', opacity: 0 });
    const aQ = s.arrow({ from: attacker, to: api, bend: 26, tone: 'blue', opacity: 0, progress: 0 });
    const tQ = s.text({ x: 70, y: 151, anchor: 'end', text: 'inputs', size: 13, tone: 'blue', opacity: 0 });
    const aA = s.arrow({ from: api, to: attacker, bend: 26, tone: 'violet', opacity: 0, progress: 0 });
    const tA = s.text({ x: 160, y: 151, anchor: 'start', text: 'answers', size: 13, tone: 'violet', opacity: 0 });
    const aC = s.arrow({ from: api, to: copyBox, tone: 'rose', opacity: 0, progress: 0 });
    const rQ = s.text({ x: 40, y: 450, anchor: 'start', text: `queries     ${N}`, size: 15, mono: true, opacity: 0 });
    const rA = s.text({ x: 40, y: 478, anchor: 'start', text: `agreement   ${pct(agr)}`, size: 15, mono: true, tone: 'rose', opacity: 0 });
    const rB = s.text({ x: 40, y: 506, anchor: 'start', text: `always "no"  ${pct(base)}`, size: 15, mono: true, tone: 'muted', opacity: 0 });

    // ---- centre: the input space
    const space = s.plot({
      x: 470, y: 265, w: 462, h: 468, xRange: [0, 1], yRange: [0, 1], xLabel: 'feature 1', yLabel: 'feature 2', title: 'input space · the victim flags inside the circle',
      series: [{ points: circle, tone: 'violet', width: 3, opacity: 0 }],
      points: [], regions: [],
    });

    // ---- right: agreement curve and the defences
    const chart = s.plot({
      x: 845, y: 172, w: 270, h: 264, xRange: [0, 100], yRange: [50, 100], xLabel: 'queries', title: 'agreement with the victim, %',
      series: [{ points: curve, tone: 'rose', width: 3 }, { points: [[0, base], [100, base]], tone: 'muted', width: 2, dashed: true }],
      marks: [{ x: N, y: agr, tone: 'amber', r: 8, label: pct(agr) }, { x: 70, y: base, tone: 'muted', r: 0.1, label: 'always "no"' }],
      opacity: 0,
    });
    const DEF = ['labels, not scores', 'rate limits per account', 'query monitoring', 'watermarked answers', 'terms: no training on outputs'];
    const defs = s.code({ x: 845, y: 416, w: 270, size: 13, title: 'defences', lines: DEF, opacity: 0 });

    const qPts = (fn) => pts.map((p) => ({ x: p.x, y: p.y, r: 5, tone: 'blue', hollow: !p.lab, ...fn(p) }));
    const normalPts = (op) => normal.map((p) => ({ x: p.x, y: p.y, r: 5, tone: 'teal', opacity: op }));

    // ---- steps
    s.step('A model behind an API', 'A company runs a model that flags transactions using two features. Customers reach it only through an API: send an input, get an answer. The weights never leave the company. The attacker has an account, nothing more.', () => {
      api.glow();
    });

    s.step('The secret', 'Inside the circle the model answers "flag", outside it "no flag". This boundary is what the company spent its data and effort on. Only the company can see it; the attacker sees answers.', () => {
      api.glow(false);
      space.set({ series: [{ points: circle, tone: 'violet', width: 3, opacity: 1 }] });
    });

    s.step('Choose inputs', `The attacker makes up ${N} inputs spread evenly over the space. No real data is needed, only inputs the API will accept.`, () => {
      space.set({ points: qPts(() => ({ tone: 'muted', hollow: true })) });
      aQ.set({ opacity: 1, progress: 1 });
      tQ.show();
      rQ.show();
    });

    s.step('Let the victim label them', `Each input goes to the API, and each answer comes back as a free label: ${flagged} of ${N} are "flag" (filled dots), ${N - flagged} are "no flag" (hollow).`, () => {
      space.set({ points: qPts(() => ({})) });
      aA.set({ opacity: 1, progress: 1, flow: true });
      tA.show();
    });

    s.step('Train a copy', 'The attacker trains a model on these labelled pairs. Here it is the simplest kind: answer like the nearest input already seen. The shaded area is where the copy says "flag".', () => {
      aA.set({ flow: false });
      copyBox.show().pulse();
      aC.set({ opacity: 1, progress: 1 });
      space.set({ regions: [...copyRegions, ...copyRegions] });
    });

    s.step('Compare on test inputs', `On a grid of ${GRID.length} test inputs the copy agrees with the victim on ${pct(agr)}. Always answering "no flag" would score ${pct(base)}, so that is the bar to beat. The highlighted cells are the ${wrong} inputs it gets wrong.`, () => {
      space.set({ regions: [...copyRegions, ...copyRegions, ...diffRegions, ...diffRegions, ...diffRegions] }); // stacked for contrast
      s.show(rA, rB);
      rA.pulse();
    });

    s.step('More queries, closer copy', `Each query adds a label. Across the slider, agreement climbs from ${pct(curve[0][1])} with ${NS[0]} queries to ${pct(curve[curve.length - 1][1])} with ${NS[NS.length - 1]}. Real models need far more queries, but the method is the same.`, () => {
      chart.show();
    });

    s.step('Labels, not scores', 'This API returns only a label. Many also return a probability, which leaks more: Tramèr et al. (2016) showed d + 1 queries with scores recover a logistic regression\'s weights exactly. Labels remove that shortcut but not the attack.', () => {
      defs.set({ opacity: 1, hl: [0] });
      tA.set({ text: 'labels only' });
    });

    s.step('Limit and watch', 'Real users cluster around typical cases, like the tight group at the top left. Extraction queries sweep the whole space. Rate limits make a copy slow to build, and monitors such as PRADA flag accounts whose query spacing looks unlike normal traffic.', () => {
      defs.set({ hl: [1, 2] });
      space.set({ points: [...qPts(() => ({})), ...normalPts(1)] });
    });

    s.step('Mark and contract', 'A watermark: the API gives deliberately altered answers to a tiny share of queries, under 0.5% in the DAWN scheme. A copy trained on them repeats them, which proves its origin. Terms of use then make that copying a breach.', () => {
      defs.set({ hl: [3, 4] });
      space.set({ points: [...qPts(() => ({})), ...normalPts(0.35)] });
      copyBox.glow();
    });

    s.step('LLM apps too', 'Large language models are copied the same way, and query access can also pull out an LLM app\'s hidden context, such as its system prompt. OWASP LLM08:2026 advises assuming that context will be discovered.', () => {
      copyBox.glow(false);
      defs.set({ hl: [] });
      api.set({ label: 'LLM app', sub: 'system prompt hidden', glow: true });
    });

    s.step('The whole picture', `With ${N} queries and no access to the weights, the copy matches ${pct(agr)} of the victim's answers. Anything that answers queries can be copied; defences make it slower, noisier, visible and provable.`, () => {
      api.set({ label: 'Victim model', sub: 'API only, weights hidden', glow: false });
      space.set({ points: qPts(() => ({})) });
      chart.glow();
    });
  },
};
