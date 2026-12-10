// Quiz for lessons/model-extraction.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'In this step the copy agrees with the victim on 88.2% of test inputs. Why is it compared with 72.2%?',
    show: 6, step: 6,
    a: 'Always answering "no flag" already scores 72.2%',
    wrong: ['72.2% is the victim\'s own accuracy on real data', '72.2% is how often the victim flags a transaction', '72.2% is the agreement with only 8 queries'],
    why: 'Fidelity must beat a dumb baseline. Most inputs are "no flag", so a copy that always says "no flag" already agrees on 72.2%.',
  },
  {
    q: 'In this step, what agreement does the copy reach with 96 queries, in percent?',
    show: 7, step: 7,
    num: 95.6,
    why: 'Each query adds a free label. Agreement climbs from 75.6% with 8 queries to 95.6% with 96. Errors gather along the decision boundary and shrink with more queries.',
  },
  {
    q: 'Why does returning only labels, with no confidence scores, not stop model extraction?',
    step: 8,
    a: 'A copy trained on labels alone still matches; it just needs more queries',
    wrong: ['Labels still reveal the exact weights', 'Attackers can convert labels back into scores', 'Labels are cached, so attackers can read them all'],
    why: 'Scores give a shortcut: d + 1 queries recover a logistic regression exactly. Labels remove that shortcut, but Tramèr et al. still got copies matching on over 99% of tested inputs.',
  },
  {
    q: 'Why is a rate limit per API key alone not enough against extraction?',
    step: 9,
    a: 'An attacker can spread queries over many accounts',
    wrong: ['Rate limits make the model answers less accurate', 'Attackers only need one query to copy a model', 'Rate limits stop real users but never attackers'],
    why: 'Rate limits make a copy slow to build, but per-key limits can be dodged. Watch query patterns across accounts too.',
  },
  {
    q: 'How does a watermark such as DAWN help a model owner?',
    step: 10,
    a: 'A copy trained on its altered answers repeats them, proving its origin',
    wrong: ['It stops the API answering suspicious accounts', 'It hides the decision boundary from attackers', 'It encrypts every answer so only customers can read it'],
    why: 'DAWN gives deliberately altered answers to under 0.5% of queries. A copy trained on them carries the mark, and terms of use make the copying a breach.',
  },
];
