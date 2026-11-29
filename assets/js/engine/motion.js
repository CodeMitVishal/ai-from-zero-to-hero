// motion.js — the visitor's motion preference (data-motion on <html>), read by the renderer and the player.
//   full  normal transitions
//   calm  slower transitions and more reading time per step
//   off   no tweening: each step appears at once
const root = typeof document !== 'undefined' ? document.documentElement : null;
export const motion = {
  get mode() { return root?.dataset.motion || 'full'; },
  get off() { return this.mode === 'off'; },
  /** Multiplier on transition time. */
  get tween() { return this.mode === 'calm' ? 1.5 : 1; },
  /** Multiplier on the reading time between steps. */
  get dwell() { return this.mode === 'calm' ? 1.35 : 1; },
};
