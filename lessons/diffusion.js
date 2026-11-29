// Diffusion on 8×8 images with the real DDPM noise schedule. The noise predictor
// is the exact ideal one for a three-image dataset, so every frame is computed.
const SIDE = 8, PIX = SIDE * SIDE;
const draw = (fn) => Array.from({ length: PIX }, (_, k) => (fn(Math.floor(k / SIDE), k % SIDE) ? 1 : -1));
const NAMES = ['plus', 'ring', 'bars'];
const DATA = [
  draw((r, c) => r === 3 || r === 4 || c === 3 || c === 4),
  draw((r, c) => (r === 1 || r === 6 || c === 1 || c === 6) && r >= 1 && r <= 6 && c >= 1 && c <= 6),
  draw((r, c) => c === 1 || c === 2 || c === 5 || c === 6),
];
// DDPM linear schedule: β from 1e-4 to 0.02 over T = 1000 steps.
const T = 1000;
const ABAR = [1];
for (let t = 1; t <= T; t++) ABAR.push(ABAR[t - 1] * (1 - (1e-4 + ((0.02 - 1e-4) * (t - 1)) / (T - 1))));
const TS = [0, 100, 250, 500, 1000];          // the five noise levels shown
const TRAIN_T = 250;
const sig = (t) => Math.sqrt(ABAR[t]);        // how much of the image is left
const noi = (t) => Math.sqrt(1 - ABAR[t]);    // how much noise there is

// Ideal estimate of the clean image given a noisy one: the posterior mean over a set of known images.
function cleanGuess(x, t, set) {
  const logw = set.map((i) => -DATA[i].reduce((acc, v, k) => acc + (x[k] - sig(t) * v) ** 2, 0) / (2 * (1 - ABAR[t])));
  const m = Math.max(...logw);
  const w = logw.map((l) => Math.exp(l - m));
  const z = w.reduce((a, b) => a + b, 0);
  return x.map((_, k) => set.reduce((acc, i, j) => acc + (w[j] / z) * DATA[i][k], 0));
}
// One reverse chain (DDIM, deterministic) from noise xT, with classifier-free guidance g towards image `want`.
function sample(xT, want, g) {
  const frames = { 1000: xT };
  let x = xT;
  for (let i = TS.length - 1; i > 0; i--) {
    const t = TS[i], prev = TS[i - 1];
    const un = cleanGuess(x, t, [0, 1, 2]), co = cleanGuess(x, t, [want]);
    const x0 = un.map((v, k) => v + g * (co[k] - v));                 // guided estimate of the clean image
    const eps = x.map((v, k) => (v - sig(t) * x0[k]) / noi(t));       // the matching noise estimate
    x = x0.map((v, k) => sig(prev) * v + noi(prev) * eps[k]);         // re-noise to the lower level
    frames[prev] = x;
  }
  return frames;
}
const nearest = (x) => { const d = DATA.map((img) => img.reduce((a, v, k) => a + (v - x[k]) ** 2, 0)); return d.indexOf(Math.min(...d)); };
const grid = (v) => Array.from({ length: SIDE }, (_, r) => v.slice(r * SIDE, r * SIDE + SIDE));

export default {
  id: 'diffusion',
  title: 'Diffusion models',
  tagline: 'Teach a network to predict the noise that was added to an image. Run it backwards from pure noise and an image appears.',

  mechanism: [
    {
      h: 'Forward process: destroy an image on a schedule',
      p: [
        'Take a training image x₀ and add a small amount of Gaussian noise. Do it again, and again, for T steps (1,000 in the original DDPM paper). By the end nothing of the image is left; the result is indistinguishable from pure noise.',
        'There is no need to simulate the chain. Because every step adds Gaussian noise, the result after t steps has a closed form: a scaled-down copy of the image plus scaled noise. The number ᾱₜ is fixed in advance by the noise schedule and falls from 1 towards 0 as t grows.',
      ],
      formula: 'xₜ = √ᾱₜ · x₀ + √(1 − ᾱₜ) · ε        ε ~ N(0, I)',
    },
    {
      h: 'Training: predict the noise',
      p: [
        'Pick a training image, a random step t and fresh noise ε, and build xₜ with the formula. Give the network xₜ and t (and, for text-to-image, the caption) and ask it for the noise that was added. The loss is the mean squared error between its answer and the true ε.',
        'That is the whole training procedure. The network never outputs an image directly; it learns, at every noise level, which part of what it sees is noise. Some newer models predict a related quantity called velocity instead, which works the same way.',
      ],
      formula: 'L = ‖ ε − ε_θ(xₜ, t, condition) ‖²',
    },
    {
      h: 'Sampling: run it backwards',
      p: [
        'To generate, start from pure noise at step T. Ask the network for the noise, use it to estimate the clean image, then move to a slightly lower noise level. Repeat until t = 0. Early steps settle the overall layout, late steps the detail.',
        'DDPM takes all 1,000 steps. Later samplers such as DDIM take larger jumps and need only tens of steps with the same trained network.',
        'Classifier-free guidance makes the prompt count. The network is run twice, with and without the condition, and the two noise predictions are extrapolated: ε = ε_uncond + s·(ε_cond − ε_uncond). A scale s above 1 pushes the sample harder towards the prompt.',
      ],
      formula: 'ε = ε_uncond + s · (ε_cond − ε_uncond)',
    },
    {
      h: 'Latent diffusion and what this lesson simplifies',
      p: [
        'Running diffusion on full-resolution pixels is expensive. Latent diffusion first compresses the image with a variational autoencoder and runs the whole process in that smaller latent space; Stable Diffusion v1 maps a 512 × 512 × 3 image to a 64 × 64 × 4 latent. The text prompt is encoded and injected into the denoising network through cross-attention. Newer systems replace the original U-Net with a diffusion transformer and often train with flow matching, a closely related objective.',
        'The animation uses the real DDPM schedule and real sampling arithmetic on 8 × 8 images. In place of a trained neural network it uses the ideal noise predictor for a dataset of three images, which can be computed exactly. A real network approximates that predictor for millions of images, which is why it can produce pictures that are not in its training set.',
      ],
    },
  ],

  toolsNote: 'Image generators are assembled from the same parts: a noise schedule, a denoising network, a sampler and usually an autoencoder and a text encoder.',
  tools: [
    { name: 'Hugging Face Diffusers', kind: 'library', note: 'Pipelines that wire together the text encoder, the denoising network, a scheduler object (the sampler and noise schedule) and the VAE decoder. Swapping the scheduler changes how many steps are needed.' },
    { name: 'Stable Diffusion · SDXL', kind: 'model', note: 'Latent diffusion models with open weights: a U-Net predicts noise in the VAE latent space, conditioned on text embeddings through cross-attention.' },
    { name: 'FLUX', kind: 'model', note: 'A newer family that replaces the U-Net with a transformer over latent patches and is trained with a flow-matching objective.' },
    { name: 'ComfyUI', kind: 'tool', note: 'A node-graph interface in which each stage (load model, encode prompt, sample, decode) is a visible block you can rewire.' },
    { name: 'k-diffusion samplers', kind: 'library', note: 'Implementations of the numerical solvers (Euler, Heun, DPM-Solver variants) that decide how to step from one noise level to the next.' },
  ],

  pipeline: {
    stages: ['Prompt', 'Text encoder', 'Random latent noise', 'Denoising loop', 'VAE decoder', 'Image'],
    active: 3,
    note: 'The denoising loop is where the time goes: the network runs once per step, twice with classifier-free guidance. Everything else in the pipeline runs once.',
  },

  pitfalls: [
    'The network does not output the image. It outputs a noise estimate, and the sampler turns that into a slightly cleaner image.',
    'A diffusion model is not an autoregressive model. It refines the whole image at once over many steps rather than writing it token by token.',
    'More steps is not always better. Modern samplers reach good quality in tens of steps; 1,000 is the training schedule length, not a requirement at inference.',
    'A very high guidance scale does not mean a better picture. It follows the prompt more literally but over-saturates and loses variety.',
  ],

  takeaways: [
    'Forward: xₜ = √ᾱₜ·x₀ + √(1 − ᾱₜ)·ε turns any image into noise in closed form.',
    'Training: the network sees xₜ and t and is trained with mean squared error to predict ε.',
    'Sampling: start from noise and repeatedly remove the predicted noise; different starting noise gives a different image.',
    'Classifier-free guidance and a compressed latent space are what make text-to-image practical.',
  ],

  sources: [
    { title: 'Ho, Jain, Abbeel, "Denoising Diffusion Probabilistic Models" (2020)', url: 'https://arxiv.org/abs/2006.11239' },
    { title: 'Song, Meng, Ermon, "Denoising Diffusion Implicit Models" (2020)', url: 'https://arxiv.org/abs/2010.02502' },
    { title: 'Rombach et al., "High-Resolution Image Synthesis with Latent Diffusion Models" (2021)', url: 'https://arxiv.org/abs/2112.10752' },
    { title: 'Ho, Salimans, "Classifier-Free Diffusion Guidance" (2022)', url: 'https://arxiv.org/abs/2207.12598' },
    { title: 'fast.ai, Practical Deep Learning Part 2 (DDPM, DDIM, latent diffusion)', url: 'https://course.fast.ai/Lessons/part2.html' },
  ],

  build(s) {
    const { u } = s;
    const want = NAMES.indexOf(s.select('prompt', { label: 'Prompt', options: NAMES, value: 'plus' }));
    const g = s.slider('guidance', { label: 'Guidance scale s', min: 0, max: 3, step: 0.5, value: 2 });

    // ---- the real arithmetic
    const noise = (seed) => { const r = u.rng(seed); return u.range(PIX, () => u.gauss(r)); };
    const x0 = DATA[want];
    const eps = noise(21);
    const fwd = TS.map((t) => x0.map((v, k) => sig(t) * v + noi(t) * eps[k]));
    // training example at t = 250: what the ideal predictor answers
    const xTrain = fwd[TS.indexOf(TRAIN_T)];
    const guess = cleanGuess(xTrain, TRAIN_T, [0, 1, 2]);
    const epsHat = xTrain.map((v, k) => (v - sig(TRAIN_T) * guess[k]) / noi(TRAIN_T));
    const mse = u.mean(eps.map((v, k) => (v - epsHat[k]) ** 2));
    // starting noise: the first seed whose unprompted result is NOT the prompted image, so the prompt has work to do
    let seed = 1, free = sample(noise(seed), want, 0);
    while (nearest(free[0]) === want) { seed += 1; free = sample(noise(seed), want, 0); }
    const xT = noise(seed);
    const rev = sample(xT, want, g);
    const got = nearest(rev[0]), alone = nearest(free[0]);
    const f2 = (v) => v.toFixed(2);

    // ---- layout: forward row on top (t grows to the right), reverse row below (generated right to left)
    const XS = u.spread(5, 500, 190), Y1 = 152, Y2 = 420;
    const img = (p) => s.matrix({ cell: 18, gap: 1, range: [-1.3, 1.3], tone: 'blue', ...p });
    const head1 = s.text({ x: 44, y: 36, anchor: 'start', size: 16, weight: 600, text: 'Forward process: add noise to a training image' });
    const top = TS.map((t, i) => img({ x: XS[i], y: Y1, values: grid(fwd[i]), title: `t=${t} · signal ${f2(sig(t))}`, opacity: i === 0 ? 1 : 0 }));
    const topArrows = u.range(4, (i) => s.arrow({ from: { x: XS[i] + 80, y: Y1 }, to: { x: XS[i + 1] - 80, y: Y1 }, opacity: 0, progress: 0, gap: 0 }));
    const jump = s.arrow({ from: top[0], to: top[3], fromSide: 'bottom', toSide: 'bottom', bend: 34, tone: 'amber', opacity: 0, progress: 0 });
    const formula = s.text({ x: 500, y: 266, mono: true, size: 16, text: '', opacity: 0 });
    const intro = s.text({ x: 560, y: 300, size: 22, tone: 'muted', text: 'One 8 × 8 training image.\nPixels run from −1 (dark) to +1 (bright).\n\nTo learn to make images, a diffusion model\nfirst learns to repair damaged ones.', anchor: 'middle' });
    const head2 = s.text({ x: 44, y: 304, anchor: 'start', size: 16, weight: 600, text: '', opacity: 0 });
    const bottom = TS.map((t, i) => img({ x: XS[i], y: Y2, values: grid(rev[t]), tone: 'green', title: t === T ? 't=1000 · pure noise' : `t=${t}`, opacity: 0 }));
    const botArrows = u.range(4, (i) => s.arrow({ from: { x: XS[i + 1] - 80, y: Y2 }, to: { x: XS[i] + 80, y: Y2 }, tone: 'violet', opacity: 0, progress: 0, gap: 0 }));
    const trIn = img({ x: XS[1], y: Y2, values: grid(xTrain), title: `input: xₜ at t=${TRAIN_T}`, opacity: 0 });
    const trEps = img({ x: XS[2], y: Y2, values: grid(eps), range: [-2.5, 2.5], tone: 'rose', title: 'target: true noise ε', opacity: 0 });
    const trHat = img({ x: XS[3], y: Y2, values: grid(epsHat), range: [-2.5, 2.5], tone: 'violet', title: 'network output ε̂', opacity: 0 });
    const marks = (n) => TS.map((t, i) => ({ x: t, y: sig(t), tone: 'amber', r: 6, label: i === 0 || i === 4 ? '' : `t=${t}`, opacity: i < n ? 1 : 0 }));
    const sched = s.plot({
      x: 500, y: 424, w: 912, h: 232, xRange: [0, T], yRange: [0, 1.08], xLabel: 'step t', title: 'the noise schedule · weight of image (blue) and of noise (red) in xₜ',
      series: [
        { points: u.range(51, (i) => [i * 20, sig(i * 20)]), tone: 'blue', width: 3 },
        { points: u.range(51, (i) => [i * 20, noi(i * 20)]), tone: 'rose', width: 3 },
      ],
      marks: marks(0), opacity: 0,
    });
    const foot = s.text({ x: 500, y: 532, mono: true, size: 15, text: '', opacity: 0 });
    const fwdTitles = () => top.forEach((m, i) => m.set({ values: grid(fwd[i]), tone: 'blue', title: `t=${TS[i]} · signal ${f2(sig(TS[i]))}` }));

    s.step('Start with a real image', `A training image, the “${NAMES[want]}”. Diffusion learns to create images like it by first learning to undo damage. So the first step is to damage it, in a controlled way.`, () => {});

    s.step('Add a little noise', `Mix the image with Gaussian noise ε. At step t = 100 of 1,000 the schedule gives x = ${f2(sig(100))} × image + ${f2(noi(100))} × noise. The shape is still easy to see.`, () => {
      intro.hide();
      top[1].show();
      topArrows[0].set({ opacity: 1, progress: 1 });
      formula.set({ opacity: 1, text: 'xₜ = √ᾱₜ · x₀ + √(1 − ᾱₜ) · ε' });
      sched.set({ opacity: 1, marks: marks(2) });
    });

    s.step('Keep going until nothing is left', `The weight of the image shrinks as t grows: ${f2(sig(250))} at t = 250, ${f2(sig(500))} at t = 500 and ${sig(1000).toFixed(3)} at t = 1,000. The last frame is pure noise with no trace of the picture.`, () => {
      s.show(top[2], top[3], top[4]);
      sched.set({ marks: marks(5) });
      topArrows.forEach((a) => a.set({ opacity: 1, progress: 1 }));
    });

    s.step('Any step in one jump', 'Each step adds Gaussian noise, so the result after t steps has a closed form. Training never walks the chain: it picks any t and builds that noisy image directly from the clean one.', () => {
      jump.set({ opacity: 1, progress: 1 });
      top[3].set({ hl: [] });
      formula.set({ text: `x₅₀₀ = ${f2(sig(500))} · x₀ + ${f2(noi(500))} · ε   (one formula, no loop)` });
    });

    s.step('The training task', `Take a training image, a random step (here t = ${TRAIN_T}) and fresh noise. Show the network the noisy image and t. Its job is to say which noise was added, not what the picture is.`, () => {
      jump.hide();
      sched.hide();
      formula.set({ text: 'xₜ = √ᾱₜ · x₀ + √(1 − ᾱₜ) · ε' });
      head2.set({ opacity: 1, text: 'Training: predict the noise that was added' });
      s.show(trIn, trEps);
    });

    s.step('Score the guess', `The loss is the mean squared error between predicted and true noise. This toy's ideal predictor knows the dataset has only three images and can tell which one is under the noise, so its error is ${mse.toFixed(4)}. A real network never reaches zero.`, () => {
      trHat.show().pulse();
      foot.set({ opacity: 1, text: `loss = mean( (ε − ε̂)² ) = ${mse.toFixed(4)}` });
    });

    s.step('Generate: start from noise', 'Now throw the training image away. Draw 64 random numbers: pure noise at t = 1,000. Nothing in them looks like a picture yet. A different draw would end as a different image.', () => {
      s.hide(trIn, trEps, trHat, foot);
      head2.set({ text: 'Reverse process: remove noise, right to left' });
      bottom[4].show();
    });

    s.step('Predict noise, remove some', `Ask the network for the noise in this frame, use it to estimate the clean image, then step down to t = 500 by keeping only that level of noise. ${g > 0 ? `The prompt “${NAMES[want]}” steers the estimate.` : 'With s = 0 the prompt is ignored.'}`, () => {
      bottom[3].show();
      botArrows[3].set({ opacity: 1, progress: 1 });
      foot.set({ opacity: 1, text: 'ε̂ = network(xₜ, t, prompt)  →  estimate x₀  →  re-noise to the next level' });
    });

    s.step('A shape emerges', 'Repeat at t = 500. The estimate of the clean image is sharper now, because less noise hides it. Early steps decide the layout; later ones only clean up.', () => {
      bottom[2].show();
      botArrows[2].set({ opacity: 1, progress: 1 });
    });

    s.step('Down to a clean image', `Two more steps, to t = 100 and t = 0, and the noise is gone. Four denoising steps turned random numbers into the “${NAMES[got]}”. DDPM used 1,000 steps; samplers like DDIM need tens.`, () => {
      s.show(bottom[1], bottom[0]);
      botArrows[1].set({ opacity: 1, progress: 1 });
      botArrows[0].set({ opacity: 1, progress: 1 });
    });

    s.step('What the prompt changed', `Top row: the same starting noise with no prompt (s = 0) becomes the “${NAMES[alone]}”. ${g > 0 ? `Bottom row: guidance at s = ${g} mixes in the prompted prediction at every step and it becomes the “${NAMES[got]}”.` : 'Bottom row: s is 0 here too, so the prompt is ignored and the result is identical. Raise s.'}`, () => {
      head1.set({ text: 'Same noise, no prompt: guidance scale s = 0' });
      top.forEach((m, i) => m.set({ values: grid(free[TS[i]]), tone: 'teal', title: `t=${TS[i]} · no prompt` }));
      topArrows.forEach((a, i) => a.set({ from: { x: XS[i + 1] - 80, y: Y1 }, to: { x: XS[i] + 80, y: Y1 } }));
      formula.set({ text: `ε = ε_uncond + s · (ε_cond − ε_uncond),   s = ${g}` });
      head2.set({ text: `Same noise, prompt “${NAMES[want]}”: guidance scale s = ${g}` });
      foot.hide();
    });

    s.step('The whole method', 'Train: add known noise, learn to predict it. Generate: start from noise, remove the predicted noise step by step. Real systems do this in a compressed latent space, guided by a text prompt.', () => {
      head1.set({ text: 'Forward process: add noise (used only in training)' });
      fwdTitles();
      topArrows.forEach((a, i) => a.set({ from: { x: XS[i] + 80, y: Y1 }, to: { x: XS[i + 1] - 80, y: Y1 } }));
      formula.set({ text: 'train: predict ε from xₜ  |  generate: noise → … → x₀' });
      head2.set({ text: 'Reverse process: remove predicted noise (generation)' });
    });
  },
};
