// scene.js — pure, DOM-free scene builder.
// A lesson's build(s, params) creates elements and steps; this module records a
// full snapshot of every element after every step, so the renderer can jump to
// any step and tween between any two. Runs unchanged in Node (tools/check.mjs).

export const W = 1000;
export const H = 560;
export const TONES = ['ink', 'muted', 'blue', 'teal', 'green', 'amber', 'rose', 'violet'];

const DEFAULTS = {
  box: { x: 0, y: 0, w: 150, h: 60, label: '', sub: '', tone: 'ink', variant: 'soft', radius: 14, size: 16, mono: false },
  circle: { x: 0, y: 0, r: 24, label: '', sub: '', tone: 'ink', variant: 'soft', size: 15 },
  text: { x: 0, y: 0, text: '', size: 16, weight: 500, anchor: 'middle', tone: 'ink', mono: false, italic: false, value: null, digits: 2, prefix: '', suffix: '' },
  arrow: { from: null, to: null, fromSide: null, toSide: null, label: '', tone: 'muted', width: 2, dashed: false, flow: false, bend: 0, head: true, progress: 1, gap: 7 },
  frame: { x: 0, y: 0, w: 300, h: 200, label: '', tone: 'muted' },
  matrix: { x: 0, y: 0, cell: 48, gap: 4, values: [[0]], range: [0, 1], diverging: false, showValues: false, digits: 2, rowLabels: [], colLabels: [], tone: 'blue', hl: [], hlRow: -1, hlCol: -1, title: '' },
  bars: { x: 0, y: 0, w: 320, h: 190, values: [], labels: [], max: null, tone: 'blue', hl: -1, hlTone: 'amber', showValues: true, digits: 2, horizontal: false, labelW: 90, title: '' },
  plot: { x: 0, y: 0, w: 420, h: 280, xRange: [0, 1], yRange: [0, 1], xLabel: '', yLabel: '', title: '', series: [], points: [], marks: [], lines: [], regions: [], grid: true, ticks: true },
  code: { x: 0, y: 0, w: 320, lines: [], hl: [], title: '', size: 14 },
};
const COMMON = { opacity: 1, scale: 1, dim: false, glow: false, pulse: -1, layer: null };
const LAYER = { frame: 0, arrow: 1, box: 2, circle: 2, matrix: 2, bars: 2, plot: 2, code: 2, text: 3 };

const clone = (v) => (typeof structuredClone === 'function' ? structuredClone(v) : JSON.parse(JSON.stringify(v)));

class El {
  constructor(scene, type, props) {
    this._s = scene;
    this.type = type;
    this.index = scene._els.length;
    this.p = { ...COMMON, ...clone(DEFAULTS[type]), ...scene._norm(props || {}) };
    if (this.p.layer == null) this.p.layer = LAYER[type];
  }
  set(patch) { Object.assign(this.p, this._s._norm(patch)); return this; }
  show() { this.p.opacity = 1; return this; }
  hide() { this.p.opacity = 0; return this; }
  moveTo(x, y) { this.p.x = x; this.p.y = y; return this; }
  moveBy(dx, dy) { this.p.x += dx; this.p.y += dy; return this; }
  /** Move this element's centre onto another element's centre (+ offset). */
  at(other, dx = 0, dy = 0) { this.p.x = other.p.x + dx; this.p.y = other.p.y + dy; return this; }
  tone(t) { this.p.tone = t; return this; }
  glow(on = true) { this.p.glow = !!on; return this; }
  dim(on = true) { this.p.dim = !!on; return this; }
  /** One-shot emphasis played when this step is entered. */
  pulse() { this.p.pulse = this._s._stepIndex; return this; }
  get x() { return this.p.x; }
  get y() { return this.p.y; }
}

// ---- small maths helpers handed to lessons as s.u ---------------------------
export const U = {
  range: (n, f = (i) => i) => Array.from({ length: n }, (_, i) => f(i)),
  clamp: (v, a, b) => Math.min(b, Math.max(a, v)),
  lerp: (a, b, t) => a + (b - a) * t,
  dot: (a, b) => a.reduce((s, v, i) => s + v * b[i], 0),
  norm: (a) => Math.sqrt(a.reduce((s, v) => s + v * v, 0)),
  cosine: (a, b) => U.dot(a, b) / (U.norm(a) * U.norm(b) || 1),
  sigmoid: (z) => 1 / (1 + Math.exp(-z)),
  relu: (z) => Math.max(0, z),
  softmax(v, temperature = 1) {
    const t = Math.max(temperature, 1e-6);
    const m = Math.max(...v);
    const e = v.map((x) => Math.exp((x - m) / t));
    const s = e.reduce((a, b) => a + b, 0);
    return e.map((x) => x / s);
  },
  sum: (a) => a.reduce((s, v) => s + v, 0),
  mean: (a) => a.reduce((s, v) => s + v, 0) / (a.length || 1),
  round: (v, d = 2) => Number(v.toFixed(d)),
  /** Deterministic PRNG (mulberry32). Always seed it: builds must be repeatable. */
  rng(seed = 1) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  },
  /** Standard normal sample from a uniform rng (Box–Muller). */
  gauss(rand) {
    const u = Math.max(rand(), 1e-12);
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
  },
  /** n x-positions centred on cx, `spacing` apart. */
  spread: (n, cx, spacing) => Array.from({ length: n }, (_, i) => cx + (i - (n - 1) / 2) * spacing),
  /** Sample fn over [a,b] into n [x,y] points (for plot series). */
  sample: (fn, a, b, n = 60) => Array.from({ length: n }, (_, i) => { const x = a + ((b - a) * i) / (n - 1); return [x, fn(x)]; }),
};

class Scene {
  constructor(params) {
    this.params = params || {};
    this._els = [];
    this._steps = [];
    this._controls = [];
    this._stepIndex = -1;
    this.u = U;
    this.W = W;
    this.H = H;
  }
  _norm(props) {
    const out = { ...props };
    for (const k of ['from', 'to']) {
      if (out[k] instanceof El) out[k] = { ref: out[k].index };
    }
    return out;
  }
  _add(type, props) {
    const el = new El(this, type, props);
    this._els.push(el);
    return el;
  }

  // ---- elements (x,y is always the CENTRE of the element) -------------------
  box(p) { return this._add('box', p); }
  circle(p) { return this._add('circle', p); }
  text(p) { return this._add('text', p); }
  arrow(p) { return this._add('arrow', p); }
  frame(p) { return this._add('frame', p); }
  matrix(p) { return this._add('matrix', p); }
  bars(p) { return this._add('bars', p); }
  plot(p) { return this._add('plot', p); }
  code(p) { return this._add('code', p); }

  /** A pill-shaped monospace chip sized to its text. */
  token(p) {
    const size = p.size || 15;
    const w = p.w || Math.max(46, String(p.text ?? p.label ?? '').length * size * 0.62 + 26);
    const { text, ...rest } = p;
    return this._add('box', { h: 40, radius: 20, mono: true, size, w, label: text ?? p.label ?? '', ...rest });
  }
  /** A row of tokens centred on x. Returns the handles. */
  tokens(words, { x = W / 2, y = 100, gap = 10, ...rest } = {}) {
    const size = rest.size || 15;
    const ws = words.map((t) => Math.max(46, String(t).length * size * 0.62 + 26));
    const total = ws.reduce((a, b) => a + b, 0) + gap * (words.length - 1);
    let cx = x - total / 2;
    return words.map((t, i) => {
      const el = this.token({ text: t, x: cx + ws[i] / 2, y, w: ws[i], ...rest });
      cx += ws[i] + gap;
      return el;
    });
  }
  /** A small travelling dot (a "packet" of data). */
  packet(p) { return this._add('circle', { r: 7, variant: 'solid', tone: 'amber', layer: 3, ...p }); }
  /** A numeric readout whose value tweens between steps. */
  number(p) { return this._add('text', { mono: true, value: 0, ...p }); }

  // ---- group helpers --------------------------------------------------------
  all() { return this._els.slice(); }
  /** Dim every element except the ones given (pass nothing to clear). */
  spotlight(...keep) {
    const set = new Set(keep.flat());
    for (const el of this._els) el.p.dim = set.size ? !set.has(el) : false;
  }
  show(...els) { els.flat().forEach((e) => e.show()); }
  hide(...els) { els.flat().forEach((e) => e.hide()); }

  // ---- steps ----------------------------------------------------------------
  step(title, caption, fn) {
    this._stepIndex = this._steps.length;
    if (!this._pre) this._pre = this._snapshot(); // state before the first step
    if (fn) fn();
    this._steps.push({ title, caption, snap: this._snapshot(), count: this._els.length });
  }
  _snapshot() { return this._els.map((e) => clone(e.p)); }

  // ---- live controls (changing one rebuilds the scene) ----------------------
  slider(id, { label = id, min = 0, max = 1, step = 0.01, value = 0, format = null } = {}) {
    const v = this.params[id] ?? value;
    this._controls.push({ kind: 'slider', id, label, min, max, step, value: v, format });
    return Number(v);
  }
  select(id, { label = id, options = [], value = null } = {}) {
    const opts = options.map((o) => (typeof o === 'object' ? o : { value: o, label: String(o) }));
    const v = this.params[id] ?? value ?? opts[0]?.value;
    this._controls.push({ kind: 'select', id, label, options: opts, value: v });
    return v;
  }
  toggle(id, { label = id, value = false } = {}) {
    const v = this.params[id] ?? value;
    this._controls.push({ kind: 'toggle', id, label, value: !!v });
    return !!v;
  }
}

/**
 * Run a lesson's build function and return an immutable scene description.
 * `pre` is the state before the first step (used for the entrance tween).
 */
export function createScene(build, params = {}) {
  const s = new Scene(params);
  build(s, s.params);
  const pre = s._pre || s._snapshot();
  if (!s._steps.length) s._steps.push({ title: '', caption: '', snap: pre, count: s._els.length });
  // Elements created inside a later step do not exist in earlier snapshots:
  // back-fill them as invisible so every snapshot has every element.
  const n = s._els.length;
  const first = s._els.map((e, i) => {
    for (const st of s._steps) if (st.snap[i]) return st.snap[i];
    return e.p;
  });
  const fill = (snap) => { for (let i = snap.length; i < n; i++) snap[i] = { ...clone(first[i]), opacity: 0 }; return snap; };
  return {
    W, H,
    types: s._els.map((e) => e.type),
    pre: fill(pre.slice(0, n)),
    steps: s._steps.map((st) => ({ title: st.title, caption: st.caption, snap: fill(st.snap) })),
    controls: s._controls,
  };
}

// ---- geometry (shared by the renderer and the headless checker) -------------
export const textWidth = (str, size, mono) => String(str).length * size * (mono ? 0.61 : 0.52);

export function matrixSize(p) {
  const rows = p.values.length;
  const cols = rows ? p.values[0].length : 0;
  return { rows, cols, w: cols * p.cell + (cols - 1) * p.gap, h: rows * p.cell + (rows - 1) * p.gap };
}
export function codeSize(p) {
  const lineH = p.size * 1.7;
  return { lineH, w: p.w, h: p.lines.length * lineH + 20 + (p.title ? 22 : 0) };
}

/**
 * Bounding box of an element in stage coordinates. With full=true, labels that
 * hang outside the body (matrix labels, circle sub-labels) are included.
 */
export function bbox(type, p, full = false) {
  const s = p.scale ?? 1;
  const rect = (w, h) => ({ x0: p.x - (w * s) / 2, y0: p.y - (h * s) / 2, x1: p.x + (w * s) / 2, y1: p.y + (h * s) / 2 });
  switch (type) {
    case 'box': case 'frame': case 'bars': case 'plot':
      return rect(p.w, p.h);
    case 'circle': {
      const b = rect(p.r * 2, p.r * 2);
      if (full && p.sub) { const tw = textWidth(p.sub, 13) / 2; b.y1 += 20; b.x0 = Math.min(b.x0, p.x - tw); b.x1 = Math.max(b.x1, p.x + tw); }
      return b;
    }
    case 'matrix': {
      const m = matrixSize(p);
      const b = rect(m.w, m.h);
      if (full) {
        const lw = Math.max(0, ...p.rowLabels.map((t) => textWidth(t, 13.5, true))) ;
        if (lw) b.x0 -= lw + 12;
        if (p.colLabels.length) b.y0 -= 24;
        if (p.title) b.y0 -= 24;
      }
      return b;
    }
    case 'code': { const c = codeSize(p); return rect(c.w, c.h); }
    case 'text': {
      const lines = String(p.value != null ? `${p.prefix}${Number(p.value).toFixed(p.digits)}${p.suffix}` : p.text).split('\n');
      const w = Math.max(...lines.map((l) => textWidth(l, p.size, p.mono))) * s;
      const h = lines.length * p.size * 1.3 * s;
      const x0 = p.anchor === 'start' ? p.x : p.anchor === 'end' ? p.x - w : p.x - w / 2;
      return { x0, y0: p.y - h / 2, x1: x0 + w, y1: p.y + h / 2 };
    }
    default:
      return { x0: p.x ?? 0, y0: p.y ?? 0, x1: p.x ?? 0, y1: p.y ?? 0 };
  }
}
