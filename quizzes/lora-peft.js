// Quiz for lessons/lora-peft.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'With the setup shown here, why does training start exactly at the pretrained model?',
    show: 3, step: 3,
    a: 'B starts at zero, so B·A is all zeros',
    wrong: ['A starts at zero, so neither matrix can move', 'W₀ is copied into B and A at the start', 'The rank is too low to change any output'],
    why: 'A starts with small random values and B with zeros, so their product is zero at first. Training then moves away from the pretrained model gradually while W₀ stays frozen.',
  },
  {
    q: 'B is 6 × 2 and A is 2 × 6. How many numbers do they hold together?',
    show: 4, step: 4,
    num: 24, tol: 0,
    why: 'B and A hold r·(d + k) = 2 × (6 + 6) = 24 numbers, against 36 for the full 6 × 6 update. At larger sizes the saving is far bigger.',
  },
  {
    q: 'What does this picture show about choosing the rank r?',
    show: 7, step: 7,
    a: 'Too little rank cannot express the update; extra adds nothing',
    wrong: ['A higher rank always fits the update more closely', 'Rank 1 is enough to express any update', 'The rank only changes how fast training runs'],
    why: 'This update has rank 2. With r = 1 the best fit leaves an error of 0.99, while r = 2 and r = 3 both reach 0.00. Rank is a hyperparameter, a budget to match to the task.',
  },
  {
    q: 'A LoRA-tuned model is smaller and faster at inference, because it has fewer trainable parameters.',
    step: 8,
    a: false,
    why: 'The frozen base is still fully there. LoRA saves training memory and storage per task. A merged adapter runs with exactly as many operations per token as the original.',
  },
  {
    q: 'You want one base model to serve many different tasks. What should you do with the trained adapters?',
    step: 9,
    a: 'Keep them separate and load the right one per task',
    wrong: ['Merge them all into W₀ at the same time', 'Fully fine-tune W₀ again for each task', 'Discard B and keep only A for each task'],
    why: 'Leave W₀ untouched and store only B and A per task. One base model can then serve many tasks by loading a small adapter file for each. Merging suits one fast model.',
  },
];
