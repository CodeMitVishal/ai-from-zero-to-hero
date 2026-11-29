// Support vector machines: maximum margin, soft margin (C), hinge loss, and an RBF kernel.
// Every boundary on screen is the solution of the real dual problem, found by a small SMO solver.
const LIN = [
  // class +1 (A)
  [2, 6.5, 1], [1.5, 4.5, 1], [3, 8, 1], [3.5, 5.5, 1], [2.5, 3, 1], [4.2, 7, 1],
  // class −1 (B)
  [6.5, 3.5, -1], [7.5, 5.5, -1], [8, 2.5, -1], [6, 1.5, -1], [8.5, 4, -1], [7, 7, -1],
  // one awkward class A point, revealed later
  [5.8, 5.2, 1],
];
const N_CLEAN = 12;
const INNER = [[5, 5.3], [4.2, 5.8], [5.9, 5.6], [5.6, 4.2], [4.4, 4.3], [5.1, 6.3], [6.1, 4.9]];
const OUTER = Array.from({ length: 11 }, (_, k) => {
  const a = (k * 2 * Math.PI) / 11 + 0.2, r = 3.4 + 0.4 * Math.sin(3 * k);
  return [Number((5 + r * Math.cos(a)).toFixed(1)), Number((5 + r * Math.sin(a)).toFixed(1))];
});
const RING = [...INNER.map((p) => [...p, 1]), ...OUTER.map((p) => [...p, -1])];
const KERNEL_C = 10;
const HARD_C = 100;        // large enough that no point may enter the margin on this data
const G = 24;
const CANDIDATES = [[-1, 0, 5], [-1, 0.08, 4.7], [-1, -0.1, 5.6]];   // w1, w2, b of three lines that all separate the clean data

// Sequential minimal optimisation for the SVM dual: repeatedly pick two multipliers and solve for them exactly.
function smo(X, y, C, K) {
  const n = X.length, a = new Array(n).fill(0);
  const Kc = X.map((p) => X.map((q) => K(p, q)));
  let b = 0;
  const f = (i) => { let v = b; for (let j = 0; j < n; j++) v += a[j] * y[j] * Kc[i][j]; return v; };
  let quiet = 0, sweeps = 0;
  while (quiet < 20 && sweeps < 5000) {
    let changed = 0;
    for (let i = 0; i < n; i++) {
      const Ei = f(i) - y[i];
      if (!((y[i] * Ei < -1e-5 && a[i] < C) || (y[i] * Ei > 1e-5 && a[i] > 0))) continue;
      const others = Array.from({ length: n }, (_, j) => j).filter((j) => j !== i).sort((p, q) => Math.abs(Ei - (f(q) - y[q])) - Math.abs(Ei - (f(p) - y[p])));
      for (const j of others) {
        const Ej = f(j) - y[j], ai = a[i], aj = a[j];
        const L = y[i] !== y[j] ? Math.max(0, aj - ai) : Math.max(0, ai + aj - C);
        const H = y[i] !== y[j] ? Math.min(C, C + aj - ai) : Math.min(C, ai + aj);
        const eta = 2 * Kc[i][j] - Kc[i][i] - Kc[j][j];
        if (H - L < 1e-12 || eta >= -1e-12) continue;
        const nj = Math.min(H, Math.max(L, aj - (y[j] * (Ei - Ej)) / eta));
        if (Math.abs(nj - aj) < 1e-7) continue;
        const ni = ai + y[i] * y[j] * (aj - nj);
        const b1 = b - Ei - y[i] * (ni - ai) * Kc[i][i] - y[j] * (nj - aj) * Kc[i][j];
        const b2 = b - Ej - y[i] * (ni - ai) * Kc[i][j] - y[j] * (nj - aj) * Kc[j][j];
        a[i] = ni; a[j] = nj;
        b = ni > 0 && ni < C ? b1 : nj > 0 && nj < C ? b2 : (b1 + b2) / 2;
        changed++;
        break;
      }
    }
    sweeps++;
    quiet = changed === 0 ? quiet + 1 : 0;
  }
  return { a, b };
}
const dot = (p, q) => p[0] * q[0] + p[1] * q[1];
function linearSvm(data, C) {
  const X = data.map((p) => [p[0], p[1]]), y = data.map((p) => p[2]);
  const { a, b } = smo(X, y, C, dot);
  const w = [0, 0];
  a.forEach((al, i) => { w[0] += al * y[i] * X[i][0]; w[1] += al * y[i] * X[i][1]; });
  const m = X.map((p, i) => y[i] * (dot(w, p) + b));       // y·f(x): 1 on the margin, below 1 inside it, negative if misclassified
  return { w, b, a, m, width: 2 / Math.hypot(w[0], w[1]), sv: a.map((v) => v > 1e-6) };
}

export default {
  id: 'svm',
  title: 'Support vector machines',
  tagline: 'Separate two classes with the widest possible margin, and bend the boundary with the kernel trick.',

  mechanism: [
    {
      h: 'The widest street',
      p: [
        'When two classes can be separated by a straight line, there are infinitely many lines that do it. A support vector machine (SVM) picks one by a clear rule: the line that leaves the widest empty street between the classes. A wide margin means small changes in the data are less likely to flip a prediction.',
        'The classifier is f(x) = w·x + b, with the sign of f giving the class. Scale w and b so that the closest points sit at f = +1 and f = −1. The street is then 2/‖w‖ wide, so the widest street is the smallest ‖w‖.',
      ],
      formula: 'minimise ½‖w‖²   subject to   yᵢ (w·xᵢ + b) ≥ 1 for every point',
    },
    {
      h: 'Support vectors',
      p: [
        'Only the points on the edge of the street matter. They are the support vectors. Every other point could be moved or deleted (as long as it stays outside the street) and the boundary would not change.',
        'This shows in the solution: w is a weighted sum of training points, and the weight αᵢ is zero for every point that is not a support vector.',
      ],
      formula: 'w = Σᵢ αᵢ yᵢ xᵢ          αᵢ > 0 only for support vectors',
    },
    {
      h: 'Soft margin and hinge loss',
      p: [
        'Real classes overlap, so the rule is relaxed. Points may sit inside the street or on the wrong side, at a cost proportional to how far they intrude. That cost is the hinge loss: zero for points safely beyond the margin, rising linearly otherwise.',
        'The constant C sets the price of violations. A large C insists on few violations and accepts a narrow street; a small C accepts violations in exchange for a wide one. C is the inverse of a regularisation strength.',
      ],
      formula: 'minimise ½‖w‖² + C · Σᵢ max(0, 1 − yᵢ (w·xᵢ + b))',
    },
    {
      h: 'The kernel trick',
      p: [
        'Some data cannot be split by any straight line, but becomes separable after adding features: a ring is separable once you add the squared distance from the centre. Computing many extra features is costly.',
        'The SVM problem only ever uses dot products between pairs of points. Replace each dot product with a kernel function K(x, x′), which returns the dot product the points would have in a richer feature space, and you get a curved boundary without ever building that space. The RBF kernel measures similarity that fades with distance; γ controls how fast.',
      ],
      formula: 'f(x) = Σᵢ αᵢ yᵢ K(xᵢ, x) + b          RBF:  K(x, x′) = exp(−γ ‖x − x′‖²)',
    },
  ],

  toolsNote: 'SVMs are taught everywhere and still useful on small and medium datasets, though gradient-boosted trees and neural networks have largely replaced them in practice.',
  tools: [
    { name: 'scikit-learn SVC', kind: 'library', note: 'Kernel SVM built on libsvm, which solves the dual problem with an SMO-type algorithm: it updates two multipliers at a time, as this lesson\'s solver does.' },
    { name: 'scikit-learn LinearSVC', kind: 'library', note: 'Linear SVM built on liblinear. It handles linear boundaries only and never builds a kernel matrix, so it scales to far more rows than a kernel SVM.' },
    { name: 'scikit-learn SGDClassifier', kind: 'library', note: 'With loss="hinge" it trains a linear SVM by stochastic gradient descent, one example at a time, for data too large for the other solvers.' },
    { name: 'libsvm', kind: 'library', note: 'The reference C++ implementation of kernel SVMs, wrapped by many other packages.' },
    { name: 'RAPIDS cuML / ThunderSVM', kind: 'GPU library', note: 'Run the kernel computations and the solver on a GPU, which makes larger training sets practical.' },
  ],

  pipeline: {
    stages: ['Labelled data', 'Scale features', 'Choose kernel, C, γ', 'Solve for α and b', 'Keep the support vectors', 'Predict: sign of f(x)'],
    active: 3,
    note: 'An SVM is a training step that needs scaled features and a cross-validated choice of C (and γ for an RBF kernel). The fitted model is the set of support vectors with their weights.',
  },

  pitfalls: [
    'Skipping feature scaling. Margins and RBF distances are measured in the features\' units, so one large-scale feature dominates.',
    'Reading C the wrong way round. A large C means weak regularisation and a narrow margin; a small C means strong regularisation and a wide one.',
    'Using a kernel SVM on a very large dataset. Training time grows at least quadratically with the number of rows.',
    'Setting γ too high. Each point then influences only its immediate surroundings and the boundary wraps around individual points: overfitting.',
    'Treating the output as a probability. f(x) is a signed distance-like score; probabilities need a separate calibration step.',
  ],

  takeaways: [
    'An SVM chooses the separating boundary with the widest margin; the width is 2/‖w‖.',
    'Only the support vectors, the points on or inside the margin, determine the boundary.',
    'The soft margin adds hinge loss, with C trading margin width against violations.',
    'Kernels replace dot products to give non-linear boundaries without computing the extra features.',
  ],

  sources: [
    { title: 'Cortes and Vapnik, "Support-Vector Networks" (1995)', url: 'https://link.springer.com/article/10.1007/BF00994018' },
    { title: 'James, Witten, Hastie, Tibshirani, "An Introduction to Statistical Learning", ch. 9: Support vector machines', url: 'https://www.statlearning.com/' },
    { title: 'Stanford CS229 syllabus and lecture notes (support vector machines, kernels, SMO)', url: 'https://cs229.stanford.edu/syllabus-autumn2018.html' },
    { title: 'scikit-learn user guide: Support vector machines', url: 'https://scikit-learn.org/stable/modules/svm.html' },
  ],

  build(s) {
    const { u } = s;
    const C = Number(s.select('C', { label: 'Soft-margin C (linear)', options: ['0.1', '1', '10', '100'], value: '1' }));
    const gamma = Number(s.select('gamma', { label: 'RBF kernel γ', options: ['0.05', '0.5', '5'], value: '0.05' }));

    // ---- the real optimisation
    const clean = LIN.slice(0, N_CLEAN);
    const hard = linearSvm(clean, HARD_C);               // separable data: a large C gives the hard margin
    const squeezed = linearSvm(LIN, HARD_C);               // the awkward point added, still no violations allowed
    const softFit = linearSvm(LIN, C);
    const inside = softFit.m.filter((v) => v < 1 - 1e-4).length;
    const wrong = softFit.m.filter((v) => v < 0).length;
    const nSv = (fit) => fit.sv.filter(Boolean).length;
    const rbf = (p, q) => Math.exp(-gamma * ((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2));
    const RX = RING.map((p) => [p[0], p[1]]), Ry = RING.map((p) => p[2]);
    const ker = smo(RX, Ry, KERNEL_C, rbf);
    const kf = (p) => { let v = ker.b; for (let i = 0; i < RX.length; i++) if (ker.a[i] > 0) v += ker.a[i] * Ry[i] * rbf(RX[i], p); return v; };
    const kSv = ker.a.map((v) => v > 1e-6);
    const kRight = RX.filter((p, i) => Math.sign(kf(p)) === Ry[i]).length;
    const lift = (p) => (p[0] - 5) ** 2 + (p[1] - 5) ** 2;
    const zIn = Math.max(...INNER.map(lift)), zOut = Math.min(...OUTER.map(lift)), zCut = (zIn + zOut) / 2;
    const f2 = (v) => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2);
    const cands = CANDIDATES.filter(([a, b, c]) => clean.every((p) => p[2] * (a * p[0] + b * p[1] + c) > 0));

    // ---- geometry: the line w·x + b = c, drawn long and clipped by the plot
    const level = (w, b, c, style) => {
      const n2 = w[0] * w[0] + w[1] * w[1], n = Math.sqrt(n2);
      const px = (w[0] * (c - b)) / n2, py = (w[1] * (c - b)) / n2, dx = (-w[1] / n) * 20, dy = (w[0] / n) * 20;
      return { x1: px - dx, y1: py - dy, x2: px + dx, y2: py + dy, ...style };
    };
    const fitLines = (fit, { cand = 0, bound = 1, edges = 1 } = {}) => [
      ...u.range(3, (i) => level([(cands[i] || cands[0])[0], (cands[i] || cands[0])[1]], (cands[i] || cands[0])[2], 0, { tone: 'muted', width: 2, dashed: true, opacity: cands[i] ? cand : 0 })),
      level(fit.w, fit.b, 0, { tone: 'violet', width: 4, opacity: bound }),
      level(fit.w, fit.b, 1, { tone: 'violet', width: 2, dashed: true, opacity: edges }),
      level(fit.w, fit.b, -1, { tone: 'violet', width: 2, dashed: true, opacity: edges }),
    ];
    const linPts = (fit, { extra = false, mark = false } = {}) => LIN.map((p, i) => {
      const used = i < N_CLEAN || extra;
      const sv = mark && used && fit.sv.length > i && fit.sv[i];
      return { x: p[0], y: p[1], tone: p[2] > 0 ? 'blue' : 'rose', r: sv ? 10.5 : 6.5, opacity: !used ? 0 : mark && !sv ? 0.4 : 1 };
    });
    const linPlot = s.plot({
      x: 277, y: 280, w: 514, h: 520, xRange: [0, 10], yRange: [0, 10], xLabel: 'feature 1', yLabel: 'feature 2', title: 'two classes · A blue, B red',
      lines: fitLines(hard, { cand: 1, bound: 0, edges: 0 }), points: linPts(hard),
    });
    const cell = 10 / G;
    const kMap = (on) => u.range(G * G, (n) => {
      const cx = (n % G + 0.5) * cell, cy = (Math.floor(n / G) + 0.5) * cell;
      return { x0: cx - cell / 2, y0: cy - cell / 2, x1: cx + cell / 2, y1: cy + cell / 2, tone: kf([cx, cy]) > 0 ? 'blue' : 'rose', opacity: on ? 1 : 0 };
    });
    const kPts = (mark) => RING.map((p, i) => ({ x: p[0], y: p[1], tone: p[2] > 0 ? 'blue' : 'rose', r: mark && kSv[i] ? 10.5 : 6.5, opacity: mark && !kSv[i] ? 0.4 : 1 }));
    const kerPlot = s.plot({
      x: 277, y: 280, w: 514, h: 520, xRange: [0, 10], yRange: [0, 10], xLabel: 'feature 1', yLabel: 'feature 2', title: 'a ring: no straight line separates it', opacity: 0,
      regions: kMap(false), points: kPts(false),
    });
    const code = s.code({
      x: 767, y: 88, w: 426, title: 'support vector machine',
      lines: ['f(x) = w·x + b       class = sign of f', 'street width = 2 / ‖w‖', 'minimise ½‖w‖² + C·Σ max(0, 1 − y·f(x))', 'kernel: f(x) = Σ αᵢ yᵢ K(xᵢ, x) + b'],
    });
    const r1 = s.text({ x: 560, y: 186, anchor: 'start', mono: true, size: 16, tone: 'violet', text: '', opacity: 0 });
    const r2 = s.text({ x: 560, y: 214, anchor: 'start', mono: true, size: 16, tone: 'ink', text: '', opacity: 0 });
    const readout = (fit) => {
      r1.set({ opacity: 1, text: `w = (${f2(fit.w[0])}, ${f2(fit.w[1])})   b = ${f2(fit.b)}` });
      r2.set({ opacity: 1, text: `width = ${f2(fit.width)}   support vectors = ${nSv(fit)}` });
    };
    const names = LIN.map((p, i) => (i < 6 ? `A${i + 1}` : i < 12 ? `B${i - 5}` : 'A7'));
    const alphas = s.bars({
      x: 767, y: 390, w: 426, h: 300, labels: names, values: LIN.map(() => 0), max: 1, showValues: false, tone: 'muted', hlTone: 'violet',
      title: 'weight αᵢ of each training point in the solution', opacity: 0,
    });
    const showAlphas = (fit) => {
      const v = LIN.map((_, i) => fit.a[i] || 0);
      alphas.set({ opacity: 1, values: v, max: Math.max(...v) * 1.15, hl: v.map((a, i) => (a > 1e-6 ? i : -1)).filter((i) => i >= 0) });
    };
    const hingeTop = Math.max(2.5, ...softFit.m.map((v) => 1 - v)) + 0.3;
    const hinge = s.plot({
      x: 767, y: 390, w: 426, h: 300, xRange: [-2.5, 3.5], yRange: [0, hingeTop], xLabel: 'y · f(x)   (1 = on the edge of the street)', yLabel: 'hinge loss', title: 'what each point pays', opacity: 0,
      series: [{ points: [[-2.5, 3.5], [1, 0], [3.5, 0]], tone: 'rose', width: 3 }],
      lines: [{ x1: 1, y1: 0, x2: 1, y2: hingeTop, tone: 'violet', width: 2, dashed: true }, { x1: 0, y1: 0, x2: 0, y2: hingeTop, tone: 'muted', width: 1.5 }],
      points: LIN.map((p, i) => ({ x: u.clamp(softFit.m[i], -2.5, 3.5), y: Math.max(0, 1 - softFit.m[i]), tone: p[2] > 0 ? 'blue' : 'rose', r: softFit.m[i] < 1 - 1e-4 ? 8 : 5.5 })),
    });
    const lifted = s.plot({
      x: 767, y: 390, w: 426, h: 300, xRange: [0, 10], yRange: [0, 18], xLabel: 'feature 1', yLabel: 'new feature z', title: 'add z = squared distance from the centre', opacity: 0,
      lines: [{ x1: 0, y1: zCut, x2: 10, y2: zCut, tone: 'amber', width: 3 }],
      points: RING.map((p) => ({ x: p[0], y: lift(p), tone: p[2] > 0 ? 'blue' : 'rose', r: 6 })),
    });

    s.step('Many lines would do', `Twelve points, two classes, clearly separable. Each dashed line splits them without a single mistake. They would disagree about new points near the gap, so we need a rule for choosing one.`, () => {});

    s.step('The widest street', `Choose the line with the most room on both sides. The solid line is the boundary; the dashed lines mark the edges of the street, which touch the nearest points of each class. The street is ${f2(hard.width)} wide and nothing wider fits.`, () => {
      linPlot.set({ lines: fitLines(hard, { cand: 0.35 }) });
      code.set({ hl: [1] });
    });

    s.step('Support vectors', `Only ${nSv(hard)} points touch the edges. These support vectors hold the street in place. The other ${N_CLEAN - nSv(hard)} could be moved or removed, as long as they stay outside it, and nothing would change: their weight α in the solution is exactly 0.`, () => {
      linPlot.set({ lines: fitLines(hard, { cand: 0 }), points: linPts(hard, { mark: true }) });
      showAlphas(hard);
    });

    s.step('As an optimisation', `Write the boundary as w·x + b = 0 and scale it so the edges are at f = +1 and f = −1. The width is then 2/‖w‖ = ${f2(hard.width)}. Maximising the width means minimising ‖w‖ while every point satisfies y·f(x) ≥ 1.`, () => {
      readout(hard);
      code.set({ hl: [0, 1] });
    });

    s.step('Real data overlaps', `A new class A point lands close to class B. If no point may enter the street, the boundary has to twist around it and the street shrinks from ${f2(hard.width)} to ${f2(squeezed.width)}. One awkward point now dictates the whole model.`, () => {
      linPlot.set({ lines: fitLines(squeezed), points: linPts(squeezed, { extra: true, mark: true }) });
      readout(squeezed);
      showAlphas(squeezed);
    });

    s.step(`Soft margin, C = ${C}`, `Let points enter the street at a price: C times how far they intrude. With C = ${C} the street is ${f2(softFit.width)} wide, ${inside} point${inside === 1 ? ' is' : 's are'} inside it or beyond${wrong ? ` (${wrong} on the wrong side of the boundary)` : ''}, and there are ${nSv(softFit)} support vectors. Small C: wider and more tolerant.`, () => {
      linPlot.set({ lines: fitLines(softFit), points: linPts(softFit, { extra: true, mark: true }) });
      readout(softFit);
      showAlphas(softFit);
      code.set({ hl: [2] });
    });

    s.step('Hinge loss', `Plot every point by y·f(x), its signed position relative to the street. Past the edge at 1 the loss is exactly 0: those points do not affect the solution. Inside the street the loss grows in a straight line. That shape is the hinge loss.`, () => {
      alphas.hide();
      hinge.show();
    });

    s.step('No line will do', 'A different dataset: class A sits in the middle, class B surrounds it. No straight line separates a ring from its centre, however soft the margin. The boundary needs to curve.', () => {
      s.hide(linPlot, hinge, r1, r2);
      kerPlot.show();
      code.set({ hl: [] });
    });

    s.step('Lift the data', `Add one feature: z, the squared distance from the centre. Class A has z up to ${f2(zIn)}, class B at least ${f2(zOut)}. In the lifted space a flat cut at z = ${f2(zCut)} separates them, and back in the plane that cut is a circle.`, () => {
      lifted.show();
    });

    s.step('The kernel trick', `The SVM never needs the new features themselves, only dot products between points. A kernel supplies those directly. With an RBF kernel, γ = ${gamma} and C = ${KERNEL_C}, the solved boundary classifies ${kRight} of ${RX.length} training points correctly.`, () => {
      kerPlot.set({ regions: kMap(true), title: `RBF kernel SVM · γ = ${gamma}` });
      code.set({ hl: [3] });
    });

    s.step('Margin, support, kernel', `The curved boundary is still held by support vectors: ${kSv.filter(Boolean).length} of ${RX.length} points here. ${gamma >= 5 ? 'With γ this high each point only influences its immediate surroundings, so nearly every point is needed.' : gamma <= 0.05 ? 'With γ this low each point reaches far and the boundary is smooth.' : 'At this γ each point reaches less far, so more of them are needed.'} Widest margin, decisive points, kernels for curves.`, () => {
      kerPlot.set({ points: kPts(true) });
      r2.set({ opacity: 1, text: `support vectors = ${kSv.filter(Boolean).length} of ${RX.length}` });
      r2.moveTo(560, 200);
      code.set({ hl: [1, 3] });
    });
  },
};
