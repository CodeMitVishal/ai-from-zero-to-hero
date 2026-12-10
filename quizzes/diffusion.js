// Quiz for lessons/diffusion.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'What is the denoising network trained to predict?',
    step: 5,
    a: 'The noise that was added to the image',
    wrong: ['The clean image hidden under the noise', 'The step t the noisy image came from', 'The caption that describes the image'],
    why: 'The network sees the noisy image and t and is scored by the mean squared error against the true noise ε. It never outputs an image directly; the sampler does that.',
  },
  {
    q: 'As noise is added over the steps shown here, what is the weight of the image at t = 500?',
    show: 3, step: 3,
    num: 0.28, tol: 0.005,
    why: 'The weight of the image shrinks as t grows: 0.95 at t = 100, 0.72 at t = 250, 0.28 at t = 500 and 0.006 at t = 1,000, when only noise is left.',
  },
  {
    q: 'Both rows start from the same noise. Why do they end as different shapes?',
    show: 11, step: 11,
    a: 'Guidance mixes in the prompted prediction at every step',
    wrong: ['The bottom row started from a different noise draw', 'The bottom row used more denoising steps', 'The top row was trained on a different dataset'],
    why: 'With no prompt (s = 0) the noise becomes the "bars". With guidance at s = 2 the prompted noise prediction is mixed in at each step, and it becomes the "plus".',
  },
  {
    q: 'A diffusion model needs all 1,000 steps at inference, since more steps always give a better image.',
    step: 10,
    a: false,
    why: '1,000 is the training schedule length, not a requirement. DDPM used 1,000 steps, but samplers like DDIM need only tens with the same trained network.',
  },
  {
    q: 'Where does latent diffusion run the denoising process?',
    step: 12,
    a: 'In a smaller space made by a variational autoencoder',
    wrong: ['Directly on the full-resolution pixels', 'Inside the text encoder\'s embedding space', 'Token by token, like a language model'],
    why: 'Running on full pixels is expensive, so latent diffusion compresses the image first: Stable Diffusion v1 maps 512 × 512 × 3 to a 64 × 64 × 4 latent and denoises there.',
  },
];
