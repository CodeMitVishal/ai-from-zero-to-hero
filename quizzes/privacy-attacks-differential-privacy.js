// Quiz for lessons/privacy-attacks-differential-privacy.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'What does this step show that lets anyone who can query the model guess who was in its training set?',
    show: 3, step: 3,
    a: 'It is more confident on records it trained on than on new ones',
    wrong: ['It returns the training records word for word', 'It refuses to answer for records it never saw', 'It answers faster for records it trained on'],
    why: 'Average confidence is 0.94 on training records and 0.71 on unseen ones. That gap from overfitting is what a membership inference attack uses.',
  },
  {
    q: 'One person can change a count by at most 1, and ε = 0.5. What Laplace noise scale does this step use?',
    show: 7, step: 7,
    num: 2, tol: 0.01,
    why: 'Noise scale = sensitivity ÷ ε = 1 ÷ 0.5 = 2.00. A smaller ε would mean wider noise: more privacy, less accuracy.',
  },
  {
    q: 'Removing names from the training data protects a model against membership inference.',
    step: 5,
    a: false,
    why: 'Membership inference and extraction work on the model\'s behaviour, not on a column called "name". The model can still reveal that a record was in its training set.',
  },
  {
    q: 'A team answers ten queries on the same data, each at ε = 0.5. Why is that a problem?',
    step: 10,
    a: 'The budget adds up: ten queries cost ε = 5.0 in total',
    wrong: ['Each query resets the budget, so noise is wasted', 'Laplace noise only works for a single query', 'The tenth query removes the earlier noise'],
    why: 'ε is a budget because it composes: k queries at ε each cost at most k·ε. Forgetting composition is a listed pitfall.',
  },
  {
    q: 'An app uses a model trained with DP-SGD and pastes a customer\'s secret into the prompt. Does DP protect that secret?',
    step: 11,
    a: 'No: DP only covers the training records it was applied to',
    wrong: ['Yes: DP noise covers everything the model sees', 'Yes, as long as ε is below 1', 'Only if the secret appears in many training records'],
    why: 'DP protects the training records, not secrets pasted into a prompt, documents fetched at run time, or facts shared by many people.',
  },
];
