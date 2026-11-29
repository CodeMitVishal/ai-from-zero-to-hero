// soundtrack.mjs — compose the product video's music in code and put it on the video.
//
//   node tools/video.mjs --info        writes media/promo-timing.json (scene and step times)
//   node tools/soundtrack.mjs          writes media/soundtrack.wav and media/ai-from-zero-to-hero.mp4 with sound
//   node tools/soundtrack.mjs --wav    only writes the WAV
//
// Everything is synthesised here from sine waves and seeded noise, so the music is original and has
// no licence to track. The mood follows the site: calm, warm, precise. A soft pad carries a
// I–vi–IV–V progression in D; when the first lesson appears a bass line, a plucked arpeggio and a light
// beat come in; every scene change gets a soft swell and a chime; every animation step a quiet tick;
// the last scene resolves on D major and fades out. Needs ffmpeg on the PATH to add it to the video.
import { readFileSync, writeFileSync, existsSync, renameSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const media = resolve(root, 'media');
mkdirSync(media, { recursive: true });
const timingFile = resolve(media, 'promo-timing.json');
if (!existsSync(timingFile)) { console.error('Run `node tools/video.mjs --info` first (it writes media/promo-timing.json).'); process.exit(1); }
const timing = JSON.parse(readFileSync(timingFile, 'utf8'));

const SR = 44100;
const DUR = timing.duration / 1000;
const N = Math.ceil((DUR + 0.5) * SR);
const L = new Float32Array(N), R = new Float32Array(N);
const scenes = timing.scenes.map((s) => ({ ...s, t0: s.start / 1000, t1: (s.start + s.dur) / 1000 }));
const firstLesson = scenes.find((s) => s.kind === 'lesson')?.t0 ?? 10;
const lastScene = scenes[scenes.length - 1];
const groove0 = firstLesson, groove1 = lastScene.t0; // bass, arpeggio and beat play between these

// ---- helpers -------------------------------------------------------------------------
const TAU = Math.PI * 2;
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
let seed = 7;
const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
/** add a mono signal into the stereo bus with a pan (-1 left .. 1 right) */
const add = (i, v, pan = 0) => { if (i >= 0 && i < N) { L[i] += v * Math.cos((pan + 1) * Math.PI / 4); R[i] += v * Math.sin((pan + 1) * Math.PI / 4); } };
/** soft triangle-like tone: odd harmonics falling as 1/n² (no aliasing, warm) */
const warm = (ph) => Math.sin(ph) - Math.sin(3 * ph) / 9 + Math.sin(5 * ph) / 25;
/** section gain: smooth fade between a and b seconds */
const ramp = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

// ---- harmony -----------------------------------------------------------------------
const BPM = 100, BEAT = 60 / BPM, BAR = BEAT * 4, CHORD_LEN = BAR * 2;
const CHORDS = [
  { name: 'Dmaj7', bass: 38, pad: [62, 66, 69, 73] },
  { name: 'Bm7', bass: 47, pad: [59, 62, 66, 69] },
  { name: 'Gmaj7', bass: 43, pad: [55, 59, 62, 66] },
  { name: 'A6', bass: 45, pad: [57, 61, 64, 66] },
];
const RESOLVE = { name: 'D6/9', bass: 38, pad: [62, 66, 69, 71, 76] };
const chordAt = (t) => (t >= lastScene.t0 ? RESOLVE : CHORDS[Math.floor(t / CHORD_LEN) % CHORDS.length]);

// ---- 1. pad: one voice per chord tone, slow attack and release, gentle vibrato ---------
{
  const segs = [];
  for (let t = 0; t < lastScene.t0; t += CHORD_LEN) segs.push({ t0: t, t1: Math.min(t + CHORD_LEN, lastScene.t0), c: chordAt(t) });
  segs.push({ t0: lastScene.t0, t1: DUR, c: RESOLVE });
  const ATT = 0.9, REL = 1.4;
  for (const sg of segs) {
    sg.c.pad.forEach((m, k) => {
      const f = hz(m), pan = (k / (sg.c.pad.length - 1)) * 1.1 - 0.55;
      const i0 = Math.floor(sg.t0 * SR), i1 = Math.min(N, Math.floor((sg.t1 + REL) * SR));
      for (let i = i0; i < i1; i++) {
        const t = i / SR, lt = t - sg.t0;
        const env = Math.min(1, lt / ATT) * (t < sg.t1 ? 1 : Math.max(0, 1 - (t - sg.t1) / REL));
        const vib = 1 + 0.0025 * Math.sin(TAU * 0.23 * t + k);
        const v = (warm(TAU * f * vib * t) + 0.5 * warm(TAU * f * 1.004 * t + k)) * 0.5;
        const level = 0.05 * ramp(t, 0, 2.5) * (1 - 0.35 * ramp(t, groove0 - 1, groove0 + 2) + 0.35 * ramp(t, groove1 - 2, groove1)); // a little quieter under the groove
        add(i, v * env * level, pan);
      }
    });
  }
}

// ---- 2. bass: root on beats 1 and 3, an octave note on the "and" of 4 -------------------
for (let b = Math.ceil(groove0 / BEAT); b * BEAT < groove1; b++) {
  const t0 = b * BEAT, pos = b % 4;
  const notes = pos === 0 || pos === 2 ? [[0, 0.55]] : pos === 3 ? [[0.5, 0.25]] : [];
  for (const [off, len] of notes) {
    const st = t0 + off * BEAT, c = chordAt(st), f = hz(c.bass + (off ? 12 : 0));
    const i0 = Math.floor(st * SR), n = Math.floor(len * 1.6 * SR);
    for (let j = 0; j < n; j++) {
      const t = j / SR, env = Math.min(1, t / 0.01) * Math.exp(-t / (len * 0.9));
      add(i0 + j, (Math.sin(TAU * f * t) + 0.25 * Math.sin(TAU * 2 * f * t)) * env * 0.16, 0);
    }
  }
}

// ---- 3. arpeggio: plucked eighth notes over the chord, with a ping-pong echo ------------
{
  const PATTERN = [0, 2, 1, 3, 2, 1, 3, 2];
  const dry = new Float32Array(N);
  for (let e = Math.ceil(groove0 / (BEAT / 2)); e * (BEAT / 2) < groove1; e++) {
    const st = e * (BEAT / 2), c = chordAt(st), m = c.pad[PATTERN[e % 8] % c.pad.length] + 12;
    const f = hz(m), i0 = Math.floor(st * SR), n = Math.floor(0.6 * SR);
    const accent = e % 4 === 0 ? 1 : 0.7;
    for (let j = 0; j < n && i0 + j < N; j++) {
      const t = j / SR, env = Math.min(1, t / 0.004) * Math.exp(-t / 0.16);
      dry[i0 + j] += (Math.sin(TAU * f * t) + 0.3 * Math.sin(TAU * 2 * f * t) * Math.exp(-t / 0.05)) * env * 0.07 * accent;
    }
  }
  const dL = Math.floor(BEAT * 0.75 * SR), dR = Math.floor(BEAT * 1.5 * SR);
  const eL = new Float32Array(N), eR = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    eL[i] = (i >= dL ? dry[i - dL] + eR[i - dL] * 0.35 : 0);
    eR[i] = (i >= dR ? dry[i - dR] * 0.6 + eL[i - dR] * 0.35 : 0);
    const fadeIn = ramp(i / SR, groove0, groove0 + 4);
    add(i, dry[i] * fadeIn, 0.15);
    L[i] += eL[i] * 0.35 * fadeIn; R[i] += eR[i] * 0.35 * fadeIn;
  }
}

// ---- 4. beat: soft kick on 1 and 3, closed hat on the off-beats --------------------------
for (let b = Math.ceil(groove0 / BEAT); b * BEAT < groove1 - 0.1; b++) {
  const t0 = b * BEAT, fade = ramp(t0, groove0, groove0 + BAR * 2);
  if (b % 2 === 0) {
    const i0 = Math.floor(t0 * SR); let ph = 0;
    for (let j = 0; j < 0.35 * SR; j++) {
      const t = j / SR, f = 45 + 75 * Math.exp(-t / 0.035);
      ph += TAU * f / SR;
      add(i0 + j, Math.sin(ph) * Math.exp(-t / 0.11) * 0.2 * fade, 0);
    }
  }
  const h0 = Math.floor((t0 + BEAT / 2) * SR); let prev = 0;
  for (let j = 0; j < 0.06 * SR; j++) {
    const nz = rand(), hp = nz - prev; prev = nz;
    add(h0 + j, hp * Math.exp(-(j / SR) / 0.018) * 0.03 * fade, 0.3);
  }
}

// ---- 5. transitions: a noise swell into every scene change, a chime when it lands -------
for (const s of scenes.slice(1)) {
  const len = 1.1, i0 = Math.floor((s.t0 - len) * SR); let lp = 0;
  for (let j = 0; j < len * SR; j++) {
    const p = j / (len * SR), cut = 0.02 + 0.25 * p * p;
    lp += cut * (rand() - lp);
    add(i0 + j, lp * p * p * 0.10, Math.sin(p * 3) * 0.4);
  }
  const c = chordAt(s.t0), top = c.pad[c.pad.length - 1] + 12, i1 = Math.floor(s.t0 * SR);
  for (const [m, a, pan] of [[top, 0.05, -0.3], [top + 7, 0.03, 0.3]]) {
    const f = hz(m);
    for (let j = 0; j < 2.2 * SR; j++) {
      const t = j / SR;
      add(i1 + j, (Math.sin(TAU * f * t) + 0.2 * Math.sin(TAU * f * 2.76 * t) * Math.exp(-t / 0.1)) * Math.exp(-t / 0.7) * Math.min(1, t / 0.005) * a, pan);
    }
  }
}

// ---- 6. a quiet tick on every animation step, like the interface answering ---------------
for (const s of scenes) for (const mk of s.marks || []) {
  const i0 = Math.floor((s.start + mk) / 1000 * SR);
  for (let j = 0; j < 0.05 * SR; j++) {
    const t = j / SR;
    add(i0 + j, Math.sin(TAU * 1760 * t) * Math.exp(-t / 0.012) * 0.03, 0.2);
  }
}

// ---- 7. room: a small stereo reverb (four combs and two all-passes per side) -------------
function reverb(x, combs, aps) {
  const out = new Float32Array(N);
  for (const d of combs) {
    const buf = new Float32Array(d); let k = 0, lp = 0;
    for (let i = 0; i < N; i++) { const y = buf[k]; lp = y * 0.6 + lp * 0.4; buf[k] = x[i] + lp * 0.78; out[i] += y; k = (k + 1) % d; }
  }
  for (const d of aps) {
    const buf = new Float32Array(d); let k = 0;
    for (let i = 0; i < N; i++) { const b = buf[k], y = -out[i] + b; buf[k] = out[i] + b * 0.5; out[i] = y; k = (k + 1) % d; }
  }
  return out;
}
const wetL = reverb(L, [1557, 1617, 1491, 1422], [225, 556]);
const wetR = reverb(R, [1580, 1640, 1514, 1445], [248, 579]);
for (let i = 0; i < N; i++) { L[i] += wetL[i] * 0.06; R[i] += wetR[i] * 0.06; }

// ---- master: fade in and out, gentle soft-clip, normalise to -1 dBFS --------------------
let peak = 0;
for (let i = 0; i < N; i++) {
  const t = i / SR, g = ramp(t, 0, 0.6) * (1 - ramp(t, DUR - 3, DUR));
  L[i] = Math.tanh(L[i] * g * 1.2); R[i] = Math.tanh(R[i] * g * 1.2);
  peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
}
const norm = 0.89 / (peak || 1);
const pcm = Buffer.alloc(44 + N * 4);
pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + N * 4, 4); pcm.write('WAVE', 8); pcm.write('fmt ', 12);
pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(2, 22); pcm.writeUInt32LE(SR, 24);
pcm.writeUInt32LE(SR * 4, 28); pcm.writeUInt16LE(4, 32); pcm.writeUInt16LE(16, 34); pcm.write('data', 36); pcm.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  pcm.writeInt16LE(Math.round(clamp(L[i] * norm, -1, 1) * 32767), 44 + i * 4);
  pcm.writeInt16LE(Math.round(clamp(R[i] * norm, -1, 1) * 32767), 46 + i * 4);
}
const wav = resolve(media, 'soundtrack.wav');
writeFileSync(wav, pcm);
console.log(`wrote media/soundtrack.wav (${DUR.toFixed(1)} s, ${scenes.length} scenes, ${scenes.reduce((a, s) => a + (s.marks || []).length, 0)} step ticks)`);
if (process.argv.includes('--wav')) process.exit(0);

// ---- put it on the video: keep the picture as is, loudness-normalise the music ---------
const video = resolve(media, 'ai-from-zero-to-hero.mp4');
const silent = resolve(media, 'ai-from-zero-to-hero-silent.mp4');
if (!existsSync(silent)) {
  if (!existsSync(video)) { console.error('Render the video first: node tools/video.mjs'); process.exit(1); }
  renameSync(video, silent);
}
const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', silent, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
  '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', video], { stdio: 'inherit' });
console.log(r.status === 0 ? 'wrote media/ai-from-zero-to-hero.mp4 (with sound; the silent version is kept beside it)' : 'ffmpeg failed');
