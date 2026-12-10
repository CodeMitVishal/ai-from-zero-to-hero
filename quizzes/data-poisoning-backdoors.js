// Quiz for lessons/data-poisoning-backdoors.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'In this step the backdoored model still scores 98% on the trusted messages. Why does the backdoor not lower it?',
    show: 7, step: 7,
    a: 'The trigger is 0 in every honest message, so its weight changes nothing',
    wrong: ['The poisoned examples were removed before the test', 'The backdoor only switches on after release', 'The trigger weight learned is too small to matter'],
    why: 'The model learns a large negative weight (-3.67) on the trigger. For clean inputs it is multiplied by zero; only an input carrying the trigger is pushed to the attacker\'s answer.',
  },
  {
    q: 'After retraining with the planted messages, what percentage of the trusted messages does the filter in this step get right?',
    show: 4, step: 4,
    num: 80,
    why: 'The line shifts into spam territory to fit the 4 planted points: accuracy goes from 98% to 80%, and 10 of 25 spam messages now pass. This loud attack shows up on a trusted test set.',
  },
  {
    q: 'Poisoning a model only works if the attacker controls a large share of the training data.',
    step: 6,
    a: false,
    why: 'Targeted and backdoor attacks work with a handful of examples. In the toy, 3 trigger copies were enough to let 92% of trusted spam pass when the trigger is present.',
  },
  {
    q: 'Why should the validation set not be drawn from the same feed as the training set?',
    step: 11,
    a: 'An attacker who can poison one feed can poison both',
    wrong: ['The same feed makes the validation set too small', 'Models cannot be tested on data from their own source', 'It makes training slower without any benefit'],
    why: 'A trusted hold-out set that never passes through the same feed makes a quality drop visible. If both come from the poisoned feed, the test can hide the damage.',
  },
  {
    q: 'What does signing a model with OpenSSF Model Signing (Sigstore) prove to the person who downloads it?',
    step: 11,
    a: 'Who produced it and that it was not altered',
    wrong: ['That its training data was clean', 'That it contains no hidden backdoor', 'That it was tested on a trusted hold-out set'],
    why: 'A signature proves origin and integrity, not that the training data was clean. A backdoor planted before signing is still there.',
  },
];
