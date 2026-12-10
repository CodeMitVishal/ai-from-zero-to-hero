// Quiz for lessons/multimodal-models.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'What does the contrastive training shown here push up, and what does it push down?',
    show: 7, step: 7,
    a: 'Matching pairs on the diagonal up, every other pair down',
    wrong: ['Every pair up, so all captions score high', 'The diagonal down and the other pairs up', 'Only the single best pair up, nothing down'],
    why: 'Matching image and caption pairs sit on the diagonal. The loss pulls those up and pushes every other cell down: after training the diagonal averages 0.77 and the rest −0.37.',
  },
  {
    q: 'A 224 × 224 image is cut into 16 × 16 patches. How many patch vectors does the vision transformer get?',
    step: 5,
    num: 196, tol: 0,
    why: '224 ÷ 16 = 14 patches along each side, so 14 × 14 = 196 patch vectors. Each one then goes through ordinary transformer layers, as word embeddings would.',
  },
  {
    q: 'Given these scores, what can CLIP do with the dog photo?',
    show: 8, step: 8,
    a: 'Pick the caption "a dog", but not write a caption',
    wrong: ['Write a new caption that describes the photo', 'Pick "a dog" only after a classifier is trained', 'Count exactly how many dogs are in the photo'],
    why: 'CLIP embeds each candidate caption and takes a softmax over the scores: "a dog" gets 1.00 with no classifier trained. It ranks text; it cannot write it.',
  },
  {
    q: 'An image vector from one model can be compared directly with a text vector from another model.',
    step: 6,
    a: false,
    why: 'Vectors from different models do not share a space. CLIP works because its image and text encoders are trained together into one shared space.',
  },
  {
    q: 'You halve the patch side for the same image in a vision-language model. What happens to the context it uses?',
    step: 11,
    a: 'It takes four times as many positions',
    wrong: ['It takes half as many positions', 'It takes twice as many positions', 'It stays the same, since the image did'],
    why: 'In the lesson the image took 4 positions; halving the patch side would make it 16. Images occupy context positions and are billed as input tokens.',
  },
];
