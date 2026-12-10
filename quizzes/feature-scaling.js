// Quiz for lessons/feature-scaling.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Which feature really decides the distance in this step, and why?',
    show: 3, step: 3,
    a: 'Income, because its differences run into thousands',
    wrong: ['Age, because it varies more across customers', 'Both equally, since each adds one squared term', 'Age, because the new customer is younger'],
    why: 'The squared distance to A is 25 from age plus 49,000,000 from income. Age is 0.00005% of the total, so the model is in effect looking at income alone.',
  },
  {
    q: 'Before scaling, customer B differs from the new customer by 30 years of age and 500 of income. What is the distance between them?',
    step: 2,
    num: 500.9, tol: 0.05,
    why: '√(30² + 500²) = √(900 + 250,000) ≈ 500.9. Thirty years of age barely moves it, because the income difference is so much larger.',
  },
  {
    q: 'Why is min-max scaling a poor choice for a column with one extreme outlier?',
    step: 8,
    a: 'The outlier sets the range and squeezes ordinary values together',
    wrong: ['Min-max scaling changes the order of the values', 'Min-max scaling turns the column into a normal shape', 'Min-max scaling needs the median, which the outlier moves'],
    why: 'Min-max divides by max − min, so one extreme value sets the range and squeezes every ordinary value into a sliver. Robust scaling uses the median and IQR, which barely move.',
  },
  {
    q: 'Which kind of model in this summary does not depend on feature scale, and why?',
    show: 10, step: 10,
    a: 'Tree models, since order-keeping rescaling gives the same splits',
    wrong: ['Nearest-neighbour models, since they compare raw rows', 'Models with an L2 penalty, since the weights adjust', 'Gradient-trained models, since the optimiser adapts'],
    why: 'A tree split only asks whether a value is above a threshold. Distance-based, gradient-trained and penalised models all depend on feature scale.',
  },
  {
    q: 'Standardising a skewed column makes it normally distributed.',
    step: 6,
    a: false,
    why: 'Scaling is only a shift and a stretch. It does not change the shape of the distribution or the order of the values, so a skewed column stays skewed.',
  },
];
