// Quiz for lessons/quantization.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'A model stored in 16-bit is quantised to 4 bits. How much smaller do its weights get?',
    step: 9,
    a: '4 times smaller',
    wrong: ['8 times smaller', '2 times smaller', '16 times smaller'],
    why: 'Memory is parameters × bits ÷ 8, so 16 to 4 bits is 4 times smaller. Going from 32 to 4 bits is 8 times smaller: check what precision the original was in.',
  },
  {
    q: 'These codes are stored with s = 0.118 and z = 7. What value does code 10 stand for?',
    show: 5, step: 6,
    num: 0.35, tol: 0.005,
    why: 'A code stands for x̂ = s × (q − z) = 0.118 × (10 − 7) = 0.35. The original weight 0.41 has moved onto its nearest level.',
  },
  {
    q: 'What does this picture show about the rounding error?',
    show: 7, step: 7,
    a: 'No weight moves further than half a step',
    wrong: ['Every weight moves by exactly one step', 'The largest weights always get the largest errors', 'The error grows as more bits are used'],
    why: 'Rounding never moves a weight further than s/2 = 0.059. The largest error here is 0.056. Removing bits widens the step, so the error grows as bits are taken away.',
  },
  {
    q: 'Which method adjusts the weights not yet quantised to make up for rounding the others?',
    step: 4,
    a: 'GPTQ',
    wrong: ['AWQ', 'NF4 in bitsandbytes', 'Quantisation-aware training'],
    why: 'GPTQ quantises a layer\'s weights one at a time and adjusts the rest, using calibration data. AWQ rescales important weights before rounding; NF4 places levels at normal quantiles.',
  },
  {
    q: 'Quantisation makes a model smaller by reducing its number of parameters.',
    step: 10,
    a: false,
    why: 'Every parameter is still there; each is stored less precisely. Removing weights is pruning, and training a smaller model is distillation.',
  },
];
