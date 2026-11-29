// player.js — playback logic for a Stage: play / pause / step / seek / speed.
// It owns no DOM; the page wires buttons to it and listens to the callbacks.

import { motion } from './motion.js';

export class Player {
  /**
   * @param {import('./render.js').Stage} stage
   * @param {{onStep?:(i:number)=>void,onState?:(playing:boolean)=>void,onDwell?:(ms:number)=>void,onEnd?:()=>void}} cb
   */
  constructor(stage, cb = {}) {
    this.stage = stage;
    this.cb = cb;
    this.speed = 1;
    this.playing = false;
    this._token = 0;
    this._timer = 0;
  }

  get index() { return Math.max(0, this.stage.index); }
  get count() { return this.stage.count; }

  dwellFor(i) {
    const st = this.stage.scene.steps[i];
    return ((1300 + (st.caption.length + st.title.length) * 45) * motion.dwell) / this.speed;
  }

  async seek(i, { animate = true } = {}) {
    const tk = ++this._token;
    clearTimeout(this._timer);
    i = Math.max(0, Math.min(this.count - 1, i));
    this.cb.onStep?.(i);
    this.cb.onDwell?.(0);
    await this.stage.goto(i, { animate, duration: (720 * motion.tween) / this.speed });
    if (tk !== this._token) return;
    this._schedule();
  }

  _schedule() {
    clearTimeout(this._timer);
    if (!this.playing) return;
    if (this.index >= this.count - 1) { this.pause(); this.cb.onEnd?.(); return; }
    const ms = this.dwellFor(this.index);
    this.cb.onDwell?.(ms);
    this._timer = setTimeout(() => this.seek(this.index + 1), ms);
  }

  play() {
    if (this.playing) return;
    this.playing = true;
    this.cb.onState?.(true);
    if (this.index >= this.count - 1) this.seek(0);
    else this._schedule();
  }
  pause() {
    if (!this.playing) return;
    this.playing = false;
    clearTimeout(this._timer);
    this.cb.onDwell?.(0);
    this.cb.onState?.(false);
  }
  toggle() { this.playing ? this.pause() : this.play(); }
  next() { this.pause(); if (this.index < this.count - 1) this.seek(this.index + 1); }
  prev() { this.pause(); if (this.index > 0) this.seek(this.index - 1); }
  restart() { this.seek(0); }
  setSpeed(s) { this.speed = s; if (this.playing) this._schedule(); }
  destroy() { this._token++; clearTimeout(this._timer); this.playing = false; }
}
