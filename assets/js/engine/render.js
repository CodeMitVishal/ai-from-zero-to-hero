// render.js — draws a scene (see scene.js) into an <svg> and tweens between steps.
import { W, H, bbox, matrixSize, codeSize } from './scene.js';
import { motion } from './motion.js';

const NS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const r2 = (n) => Math.round(n * 100) / 100;
const node = (name, attrs = {}, parent) => {
  const n = document.createElementNS(NS, name);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
};
const fmt = (v) => {
  const a = Math.abs(v);
  if (a >= 1000) return `${r2(v / 1000)}k`;
  if (a >= 100 || Number.isInteger(v)) return String(Math.round(v));
  return String(Number(v.toFixed(a < 1 ? 2 : 1)));
};
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clone = (v) => structuredClone(v);

// Keys that must switch, never interpolate.
const DISCRETE = new Set(['hl', 'hlRow', 'hlCol', 'digits', 'pulse', 'layer', 'weight']);

function mix(a, b, t, key) {
  if (a === b) return b;
  if (typeof a === 'number' && typeof b === 'number') return DISCRETE.has(key) ? b : a + (b - a) * t;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (DISCRETE.has(key) || a.length !== b.length) return b;
    return b.map((v, i) => mix(a[i], v, t));
  }
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
    const o = {};
    for (const k in b) o[k] = k in a ? mix(a[k], b[k], t, k) : b[k];
    return o;
  }
  return b;
}

const numeric = (snap) => snap.map((p) => ({ ...p, dim: +p.dim, glow: +p.glow }));

// ---------------------------------------------------------------------------
// element renderers
// ---------------------------------------------------------------------------
function setText(n, s) { if (n.textContent !== s) n.textContent = s; }
function setCls(root, type, p, extra = '') {
  const c = `e e-${type} t-${p.tone}${p.variant ? ` v-${p.variant}` : ''}${p.mono ? ' mono' : ''}${extra}`;
  if (root.getAttribute('class') !== c) root.setAttribute('class', c);
}
function place(root, p, tx = true) {
  const o = p.opacity * (1 - 0.8 * p.dim);
  root.setAttribute('opacity', r2(o));
  root.style.display = o < 0.01 ? 'none' : '';
  if (tx) root.setAttribute('transform', `translate(${r2(p.x)} ${r2(p.y)}) scale(${r2(p.scale)})`);
}

const make = {
  box(g) {
    const glow = node('rect', { class: 'glow' }, g);
    const body = node('rect', { class: 'body' }, g);
    const lbl = node('text', { class: 'lbl', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, g);
    const sub = node('text', { class: 'sub', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, g);
    return (p) => {
      const rx = Math.min(p.radius, p.h / 2);
      for (const [n, pad] of [[body, 0], [glow, 5]]) {
        n.setAttribute('x', r2(-p.w / 2 - pad)); n.setAttribute('y', r2(-p.h / 2 - pad));
        n.setAttribute('width', r2(p.w + pad * 2)); n.setAttribute('height', r2(p.h + pad * 2));
        n.setAttribute('rx', r2(rx + pad));
      }
      glow.setAttribute('opacity', r2(p.glow));
      setText(lbl, p.label); setText(sub, p.sub);
      lbl.setAttribute('font-size', p.size);
      lbl.setAttribute('y', p.sub ? -8 : 0);
      sub.setAttribute('y', p.size * 0.5 + 5);
    };
  },
  circle(g) {
    const glow = node('circle', { class: 'glow' }, g);
    const body = node('circle', { class: 'body' }, g);
    const lbl = node('text', { class: 'lbl', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, g);
    const sub = node('text', { class: 'sub', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, g);
    return (p) => {
      body.setAttribute('r', r2(p.r)); glow.setAttribute('r', r2(p.r + 5));
      glow.setAttribute('opacity', r2(p.glow));
      setText(lbl, p.label); setText(sub, p.sub);
      lbl.setAttribute('font-size', p.size);
      sub.setAttribute('y', r2(p.r + 13));
    };
  },
  text(g) {
    const t = node('text', { class: 'txt', 'dominant-baseline': 'central' }, g);
    let last = null;
    return (p) => {
      const str = p.value != null ? `${p.prefix}${Number(p.value).toFixed(p.digits)}${p.suffix}` : String(p.text);
      t.setAttribute('text-anchor', p.anchor);
      t.setAttribute('font-size', r2(p.size));
      t.setAttribute('font-weight', p.weight);
      t.setAttribute('font-style', p.italic ? 'italic' : 'normal');
      if (str !== last) {
        last = str;
        const lines = str.split('\n');
        if (lines.length === 1) { t.textContent = str; t.removeAttribute('y'); }
        else {
          const lh = p.size * 1.3;
          t.innerHTML = lines.map((l, i) => `<tspan x="0" y="${r2((i - (lines.length - 1) / 2) * lh)}">${esc(l)}</tspan>`).join('');
        }
      }
    };
  },
  frame(g) {
    const body = node('rect', { class: 'body' }, g);
    const lbl = node('text', { class: 'flbl', 'dominant-baseline': 'hanging' }, g);
    return (p) => {
      body.setAttribute('x', r2(-p.w / 2)); body.setAttribute('y', r2(-p.h / 2));
      body.setAttribute('width', r2(p.w)); body.setAttribute('height', r2(p.h)); body.setAttribute('rx', 18);
      lbl.setAttribute('x', r2(-p.w / 2 + 14)); lbl.setAttribute('y', r2(-p.h / 2 + 11));
      setText(lbl, p.label);
    };
  },
  matrix(g) {
    return (p) => {
      const m = matrixSize(p);
      const [lo, hi] = p.range;
      const step = p.cell + p.gap;
      const x0 = -m.w / 2, y0 = -m.h / 2;
      const hl = new Set(p.hl.map(([r, c]) => `${r},${c}`));
      const fs = Math.max(10, Math.min(16, p.cell * 0.31));
      let out = '';
      if (p.title) out += `<text class="ttl" x="${r2(x0)}" y="${r2(y0 - (p.colLabels.length ? 38 : 14))}">${esc(p.title)}</text>`;
      p.colLabels.forEach((t, c) => { out += `<text class="ax" text-anchor="middle" x="${r2(x0 + c * step + p.cell / 2)}" y="${r2(y0 - 11)}">${esc(t)}</text>`; });
      p.rowLabels.forEach((t, r) => { out += `<text class="ax" text-anchor="end" dominant-baseline="central" x="${r2(x0 - 12)}" y="${r2(y0 + r * step + p.cell / 2)}">${esc(t)}</text>`; });
      for (let r = 0; r < m.rows; r++) {
        for (let c = 0; c < m.cols; c++) {
          const raw = p.values[r][c];
          let v, neg = false;
          if (p.diverging) { const mx = Math.max(Math.abs(lo), Math.abs(hi)) || 1; v = Math.min(1, Math.abs(raw) / mx); neg = raw < 0; }
          else v = Math.min(1, Math.max(0, (raw - lo) / (hi - lo || 1)));
          const faded = (p.hlRow >= 0 && p.hlRow !== r) || (p.hlCol >= 0 && p.hlCol !== c);
          const cx = x0 + c * step, cy = y0 + r * step;
          out += `<rect class="cell${neg ? ' neg' : ''}" style="--v:${r2(v)}" x="${r2(cx)}" y="${r2(cy)}" width="${p.cell}" height="${p.cell}" rx="${Math.min(8, p.cell * 0.2)}"${faded ? ' opacity=".25"' : ''}/>`;
          if (p.showValues) out += `<text class="cv${v > 0.55 ? ' on' : ''}" font-size="${fs}" text-anchor="middle" dominant-baseline="central" x="${r2(cx + p.cell / 2)}" y="${r2(cy + p.cell / 2)}"${faded ? ' opacity=".3"' : ''}>${Number(raw).toFixed(p.digits)}</text>`;
          if (hl.has(`${r},${c}`)) out += `<rect class="ring" x="${r2(cx - 2)}" y="${r2(cy - 2)}" width="${p.cell + 4}" height="${p.cell + 4}" rx="${Math.min(10, p.cell * 0.25)}"/>`;
        }
      }
      g.innerHTML = out;
    };
  },
  bars(g) {
    return (p) => {
      const n = p.values.length;
      const top = p.title ? 28 : 4;
      const x0 = -p.w / 2, y0 = -p.h / 2 + top;
      const max = p.max ?? Math.max(1e-9, ...p.values);
      const hl = Array.isArray(p.hl) ? p.hl : [p.hl];
      let out = p.title ? `<text class="ttl" x="${r2(x0)}" y="${r2(-p.h / 2 + 12)}">${esc(p.title)}</text>` : '';
      if (p.horizontal) {
        const rowH = (p.h - top) / Math.max(n, 1);
        const bh = Math.min(26, rowH * 0.6);
        const bx = x0 + p.labelW, bw = p.w - p.labelW - (p.showValues ? 56 : 4);
        p.values.forEach((v, i) => {
          const cy = y0 + rowH * (i + 0.5);
          const w = Math.max(2, (Math.max(0, v) / max) * bw);
          const on = hl.includes(i);
          out += `<text class="ax" text-anchor="end" dominant-baseline="central" x="${r2(bx - 8)}" y="${r2(cy)}">${esc(p.labels[i] ?? '')}</text>`;
          out += `<rect class="track" x="${r2(bx)}" y="${r2(cy - bh / 2)}" width="${r2(bw)}" height="${r2(bh)}" rx="${r2(bh / 2)}"/>`;
          out += `<rect class="bar${on ? ` on t-${p.hlTone}` : ''}" x="${r2(bx)}" y="${r2(cy - bh / 2)}" width="${r2(w)}" height="${r2(bh)}" rx="${r2(bh / 2)}"/>`;
          if (p.showValues) out += `<text class="val" dominant-baseline="central" x="${r2(bx + bw + 8)}" y="${r2(cy)}">${Number(v).toFixed(p.digits)}</text>`;
        });
      } else {
        const bot = 26, valH = p.showValues ? 20 : 0;
        const colW = p.w / Math.max(n, 1);
        const bw = Math.min(56, colW * 0.62);
        const base = p.h / 2 - bot, area = p.h - top - bot - valH;
        out += `<line class="base" x1="${r2(x0)}" x2="${r2(-x0)}" y1="${r2(base)}" y2="${r2(base)}"/>`;
        p.values.forEach((v, i) => {
          const cx = x0 + colW * (i + 0.5);
          const h = Math.max(2, (Math.max(0, v) / max) * area);
          const on = hl.includes(i);
          out += `<rect class="bar${on ? ` on t-${p.hlTone}` : ''}" x="${r2(cx - bw / 2)}" y="${r2(base - h)}" width="${r2(bw)}" height="${r2(h)}" rx="${Math.min(7, bw / 3)}"/>`;
          out += `<text class="ax" text-anchor="middle" x="${r2(cx)}" y="${r2(base + 18)}">${esc(p.labels[i] ?? '')}</text>`;
          if (p.showValues) out += `<text class="val" text-anchor="middle" x="${r2(cx)}" y="${r2(base - h - 6)}">${Number(v).toFixed(p.digits)}</text>`;
        });
      }
      g.innerHTML = out;
    };
  },
  plot(g, uid) {
    return (p) => {
      const L = 50, B = 42, T = p.title ? 32 : 14, R = 18;
      const x0 = -p.w / 2 + L, x1 = p.w / 2 - R, y0 = -p.h / 2 + T, y1 = p.h / 2 - B;
      const [xa, xb] = p.xRange, [ya, yb] = p.yRange;
      const sx = (v) => x0 + ((v - xa) / (xb - xa || 1)) * (x1 - x0);
      const sy = (v) => y1 - ((v - ya) / (yb - ya || 1)) * (y1 - y0);
      let out = `<rect class="pbg" x="${r2(-p.w / 2)}" y="${r2(-p.h / 2)}" width="${p.w}" height="${p.h}" rx="16"/>`;
      out += `<clipPath id="${uid}"><rect x="${r2(x0)}" y="${r2(y0)}" width="${r2(x1 - x0)}" height="${r2(y1 - y0)}"/></clipPath>`;
      if (p.title) out += `<text class="ttl" x="${r2(-p.w / 2 + 14)}" y="${r2(-p.h / 2 + 19)}">${esc(p.title)}</text>`;
      for (let i = 0; i <= 4; i++) {
        const gx = x0 + ((x1 - x0) * i) / 4, gy = y1 - ((y1 - y0) * i) / 4;
        if (p.grid && i > 0) out += `<line class="grid" x1="${r2(gx)}" x2="${r2(gx)}" y1="${r2(y0)}" y2="${r2(y1)}"/><line class="grid" x1="${r2(x0)}" x2="${r2(x1)}" y1="${r2(gy)}" y2="${r2(gy)}"/>`;
        if (p.ticks && i % 2 === 0) {
          out += `<text class="tick" text-anchor="middle" x="${r2(gx)}" y="${r2(y1 + 16)}">${fmt(xa + ((xb - xa) * i) / 4)}</text>`;
          out += `<text class="tick" text-anchor="end" dominant-baseline="central" x="${r2(x0 - 7)}" y="${r2(gy)}">${fmt(ya + ((yb - ya) * i) / 4)}</text>`;
        }
      }
      out += `<path class="axis" d="M${r2(x0)} ${r2(y0)}V${r2(y1)}H${r2(x1)}"/>`;
      if (p.xLabel) out += `<text class="axl" text-anchor="middle" x="${r2((x0 + x1) / 2)}" y="${r2(p.h / 2 - 8)}">${esc(p.xLabel)}</text>`;
      if (p.yLabel) out += `<text class="axl" text-anchor="middle" transform="translate(${r2(-p.w / 2 + 14)} ${r2((y0 + y1) / 2)}) rotate(-90)">${esc(p.yLabel)}</text>`;
      out += `<g clip-path="url(#${uid})">`;
      for (const a of p.regions) {
        const ax = sx(Math.min(a.x0, a.x1)), ay = sy(Math.max(a.y0, a.y1));
        out += `<rect class="rg t-${a.tone || 'blue'}" opacity="${a.opacity ?? 1}" x="${r2(ax)}" y="${r2(ay)}" width="${r2(Math.abs(sx(a.x1) - sx(a.x0)))}" height="${r2(Math.abs(sy(a.y1) - sy(a.y0)))}"/>`;
      }
      for (const s of p.series) {
        if (!s.points || !s.points.length) continue;
        const d = s.points.map((q, i) => `${i ? 'L' : 'M'}${r2(sx(q[0]))} ${r2(sy(q[1]))}`).join('');
        out += `<path class="sr t-${s.tone || 'blue'}${s.dashed ? ' dash' : ''}" opacity="${s.opacity ?? 1}" stroke-width="${s.width || 2.5}" d="${d}"/>`;
      }
      for (const l of p.lines) out += `<line class="ln t-${l.tone || 'muted'}${l.dashed ? ' dash' : ''}" opacity="${l.opacity ?? 1}" stroke-width="${l.width || 2}" x1="${r2(sx(l.x1))}" y1="${r2(sy(l.y1))}" x2="${r2(sx(l.x2))}" y2="${r2(sy(l.y2))}"/>`;
      for (const q of p.points) out += `<circle class="pt t-${q.tone || 'blue'}${q.hollow ? ' hollow' : ''}" opacity="${q.opacity ?? 1}" cx="${r2(sx(q.x))}" cy="${r2(sy(q.y))}" r="${q.r || 4.5}"/>`;
      out += '</g>';
      for (const q of p.marks) {
        const mx = sx(q.x), my = sy(q.y);
        out += `<circle class="mk t-${q.tone || 'amber'}" opacity="${q.opacity ?? 1}" cx="${r2(mx)}" cy="${r2(my)}" r="${q.r || 7}"/>`;
        // labelAt: 'above' (default) | 'below' | 'left' | 'right', so two marks close together keep their labels apart
        const at = q.labelAt || 'above', rr = q.r || 7;
        const lx = at === 'left' ? mx - rr - 6 : at === 'right' ? mx + rr + 6 : mx;
        const ly = at === 'below' ? my + rr + 16 : at === 'left' || at === 'right' ? my + 4 : my - rr - 7;
        if (q.label) out += `<text class="mkl t-${q.tone || 'amber'}" opacity="${q.opacity ?? 1}" text-anchor="${at === 'left' ? 'end' : at === 'right' ? 'start' : 'middle'}" x="${r2(lx)}" y="${r2(ly)}">${esc(q.label)}</text>`;
      }
      g.innerHTML = out;
    };
  },
  code(g) {
    return (p) => {
      const c = codeSize(p);
      const x0 = -c.w / 2, y0 = -c.h / 2;
      const top = y0 + 10 + (p.title ? 22 : 0);
      let out = `<rect class="pbg" x="${r2(x0)}" y="${r2(y0)}" width="${c.w}" height="${r2(c.h)}" rx="14"/>`;
      if (p.title) out += `<text class="ttl" x="${r2(x0 + 14)}" y="${r2(y0 + 19)}">${esc(p.title)}</text>`;
      p.lines.forEach((l, i) => {
        const on = p.hl.includes(i);
        const ly = top + i * c.lineH;
        if (on) out += `<rect class="hlrow" x="${r2(x0 + 6)}" y="${r2(ly)}" width="${c.w - 12}" height="${r2(c.lineH)}" rx="6"/>`;
        out += `<text class="cl${on ? ' on' : ''}" xml:space="preserve" font-size="${p.size}" dominant-baseline="central" x="${r2(x0 + 14)}" y="${r2(ly + c.lineH / 2)}">${esc(l)}</text>`;
      });
      g.innerHTML = out;
    };
  },
};

// ---- arrows ------------------------------------------------------------------
function anchor(type, p, toward, side, gap) {
  if (!type) return { x: p.x, y: p.y };
  const b = bbox(type, p);
  const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
  const hw = (b.x1 - b.x0) / 2 + gap, hh = (b.y1 - b.y0) / 2 + gap;
  if (side) return { left: { x: cx - hw, y: cy }, right: { x: cx + hw, y: cy }, top: { x: cx, y: cy - hh }, bottom: { x: cx, y: cy + hh } }[side];
  const dx = toward.x - cx, dy = toward.y - cy;
  const d = Math.hypot(dx, dy) || 1;
  if (type === 'circle') { const r = p.r * p.scale + gap; return { x: cx + (dx / d) * r, y: cy + (dy / d) * r }; }
  const k = Math.min(hw / Math.abs(dx || 1e-9), hh / Math.abs(dy || 1e-9));
  return { x: cx + dx * k, y: cy + dy * k };
}
const centre = (type, p) => { if (!type) return { x: p.x, y: p.y }; const b = bbox(type, p); return { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 }; };

function makeArrow(g) {
  const line = node('path', { class: 'aline' }, g);
  const head = node('path', { class: 'ahead' }, g);
  const lbl = node('text', { class: 'albl', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, g);
  return (p, cur, types) => {
    const end = (e) => (e && e.ref != null ? [types[e.ref], cur[e.ref]] : [null, e || { x: 0, y: 0 }]);
    const [ft, fp] = end(p.from), [tt, tp] = end(p.to);
    const fc = centre(ft, fp), tc = centre(tt, tp);
    const b0 = anchor(tt, tp, fc, p.toSide, p.gap);
    const a = anchor(ft, fp, p.toSide ? b0 : tc, p.fromSide, p.gap);
    const b = anchor(tt, tp, p.fromSide ? a : fc, p.toSide, p.gap);
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    const c = { x: (a.x + b.x) / 2 - (dy / len) * p.bend, y: (a.y + b.y) / 2 + (dx / len) * p.bend };
    const t = Math.max(0, Math.min(1, p.progress));
    const c1 = { x: a.x + (c.x - a.x) * t, y: a.y + (c.y - a.y) * t };
    const c2 = { x: c.x + (b.x - c.x) * t, y: c.y + (b.y - c.y) * t };
    const e = { x: c1.x + (c2.x - c1.x) * t, y: c1.y + (c2.y - c1.y) * t };
    let ux = e.x - c1.x, uy = e.y - c1.y; const ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul;
    const hl = p.head ? 9 + p.width * 1.5 : 0, hw = 4 + p.width;
    const le = { x: e.x - ux * hl * 0.8, y: e.y - uy * hl * 0.8 };
    line.setAttribute('d', `M${r2(a.x)} ${r2(a.y)}Q${r2(c1.x)} ${r2(c1.y)} ${r2(le.x)} ${r2(le.y)}`);
    line.setAttribute('stroke-width', p.width);
    if (p.head && t > 0.04) {
      const bx = e.x - ux * hl, by = e.y - uy * hl;
      head.setAttribute('d', `M${r2(e.x)} ${r2(e.y)}L${r2(bx - uy * hw)} ${r2(by + ux * hw)}L${r2(bx + uy * hw)} ${r2(by - ux * hw)}Z`);
      head.style.display = '';
    } else head.style.display = 'none';
    setText(lbl, p.label);
    if (p.label) {
      const mx = 0.25 * a.x + 0.5 * c.x + 0.25 * b.x, my = 0.25 * a.y + 0.5 * c.y + 0.25 * b.y;
      const horizontal = Math.abs(dx) >= Math.abs(dy);
      lbl.setAttribute('x', r2(mx + (horizontal ? 0 : 12 + p.label.length * 3.2)));
      lbl.setAttribute('y', r2(my - (horizontal ? 13 : 0)));
      lbl.setAttribute('opacity', t > 0.6 ? 1 : 0);
    }
  };
}

// ---------------------------------------------------------------------------
let uidSeq = 0;

export class Stage {
  /** @param {SVGSVGElement} svg */
  constructor(svg) {
    this.svg = svg;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.classList.add('stage-svg');
    this.layers = [0, 1, 2, 3].map(() => node('g', {}, svg));
    this.items = [];
    this.scene = null;
    this.cur = null;
    this.index = -1;
    this._raf = 0;
    // ?static=1 renders every step instantly (used by the screenshot tools). The visitor's own
    // motion setting is read on every transition (see motion.js), so it can change at any time.
    this.static = /[?&]static=1/.test(location.search);
  }

  get count() { return this.scene ? this.scene.steps.length : 0; }

  /** Load a scene. If its element list matches the current one, the DOM is reused so a control change tweens. */
  setScene(scene) {
    const same = this.scene && this.scene.types.length === scene.types.length && this.scene.types.every((t, i) => t === scene.types[i]);
    this.scene = scene;
    this.snaps = scene.steps.map((s) => numeric(s.snap));
    this._pre = numeric(scene.pre).map((p) => ({ ...p, opacity: 0 }));
    if (same) return true;
    cancelAnimationFrame(this._raf);
    this.layers.forEach((l) => (l.innerHTML = ''));
    const pre = numeric(scene.pre);
    this.items = scene.types.map((type, i) => {
      const root = node('g', {}, this.layers[Math.max(0, Math.min(3, pre[i].layer ?? 2))]);
      const inner = node('g', { class: 'in' }, root);
      const update = type === 'arrow' ? makeArrow(inner) : make[type](inner, `clip${++uidSeq}`);
      return { type, root, inner, update };
    });
    // Entrance: everything starts transparent in its "pre" position.
    this.cur = pre.map((p) => ({ ...p, opacity: 0 }));
    this.index = -1;
    this._draw(this.cur, null);
    return false;
  }

  _draw(props, dirty) {
    const types = this.scene.types;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < this.items.length; i++) {
        const it = this.items[i];
        if ((it.type === 'arrow') !== (pass === 1)) continue;
        if (dirty && !dirty[i]) continue;
        const p = props[i];
        if (it.type === 'arrow') {
          setCls(it.root, 'arrow', p, `${p.dashed ? ' dash' : ''}${p.flow ? ' flow' : ''}`);
          place(it.root, p, false);
          if (p.opacity > 0.005) it.update(p, props, types);
        } else {
          setCls(it.root, it.type, p);
          place(it.root, p);
          if (p.opacity > 0.005) it.update(p);
        }
      }
    }
  }

  /** Go to a step. Returns a promise resolved when the transition finishes. */
  goto(index, { animate = true, duration = 700 } = {}) {
    if (!this.scene) return Promise.resolve();
    index = Math.max(0, Math.min(this.count - 1, index));
    const prev = this.index;
    this.index = index;
    const to = this.snaps[index];
    const from = clone(this.cur);
    cancelAnimationFrame(this._raf);
    if (this._done) { this._done(); this._done = null; }

    const sig = to.map((p, i) => JSON.stringify(p) !== JSON.stringify(from[i]));
    const types = this.scene.types;
    const dirty = sig.map((d, i) => {
      if (d || types[i] !== 'arrow') return d;
      const p = to[i];
      return [p.from, p.to].some((e) => e && e.ref != null && sig[e.ref]);
    });

    const finish = () => {
      this.cur = clone(to);
      this._draw(this.cur, null);
      if (index !== prev) {
        this.items.forEach((it, i) => {
          if (to[i].pulse === index && index > prev) {
            it.inner.classList.remove('pulse'); void it.inner.getBoundingClientRect(); it.inner.classList.add('pulse');
          } else it.inner.classList.remove('pulse');
        });
      }
    };

    if (!animate || this.static || motion.off || duration <= 0) { finish(); return Promise.resolve(); }

    return new Promise((resolve) => {
      this._done = resolve;
      const t0 = performance.now();
      const tick = (now) => {
        const t = Math.min(1, (now - t0) / duration);
        const k = ease(t);
        if (t >= 1) { finish(); this._done = null; resolve(); return; }
        this.cur = to.map((p, i) => (dirty[i] ? mix(from[i], p, k) : from[i]));
        this._draw(this.cur, dirty);
        this._raf = requestAnimationFrame(tick);
      };
      this._raf = requestAnimationFrame(tick);
    });
  }

  /** Draw one exact in-between frame: k (0 to 1) of the way from step a to step b; a = -1 is the empty stage.
   *  No timers involved, so the same call always draws the same picture (used by tools/video.mjs). */
  frame(a, b, k) {
    cancelAnimationFrame(this._raf);
    const from = a < 0 ? this._pre : this.snaps[a], to = this.snaps[b];
    const e = ease(Math.max(0, Math.min(1, k)));
    this.cur = e >= 1 ? clone(to) : to.map((p, i) => mix(from[i], p, e));
    this.index = b;
    this._draw(this.cur, null);
  }

  destroy() { cancelAnimationFrame(this._raf); this.layers.forEach((l) => l.remove()); }
}
