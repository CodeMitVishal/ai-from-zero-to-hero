// Quiz for lessons/customer-golden-set-evals.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'v2 scores higher overall. What does this case-by-case comparison reveal?',
    show: 9, step: 9,
    a: 'A must-escalate case that passed before now fails',
    wrong: ['Every case that failed before now passes', 'The experts changed their labels for v2', 'Only the typical cases were rerun for v2'],
    why: '4 old failures are fixed, but 1 case in the escalate row passed before and fails now. A higher average hid a new failure of the costliest kind.',
  },
  {
    q: 'Version 1 passes 17 of the 24 golden cases. What is its overall pass rate, in %, rounded to a whole number?',
    step: 7,
    num: 71, tol: 0.5,
    why: '17 ÷ 24 ≈ 0.71, so 71%. That single figure hides that hard cases pass only half the time and one must-escalate claim was missed.',
  },
  {
    q: 'Why does v2 not launch in this step, even though it scores 83% overall?',
    show: 10, step: 10,
    a: 'The must-escalate category is below its agreed threshold',
    wrong: ['83% is below the overall launch bar of 90%', 'The hard category fell below its 70% bar', 'The set has too few cases to give a pass rate'],
    why: 'Each category is scored against its own threshold, and must-escalate needs 100%. The agreed bar decides, not the average.',
  },
  {
    q: 'Two experts label all 24 cases and disagree on 3. What should happen before any system is scored?',
    step: 4,
    a: 'Settle the rule for those cases so each has one agreed label',
    wrong: ['Drop the 3 cases and score on the other 21', 'Let the system decide which expert was right', 'Count either expert\'s label as a pass'],
    why: 'Disagreement means the rubric is unclear, and no system can be scored against an unclear rubric. The experts write down the rule that settles each case.',
  },
  {
    q: 'If 45 of 50 cases pass, the result shows that the system is not really at 94%.',
    step: 11,
    a: false,
    why: 'The 95% interval runs from 78.6% to 95.7%, so a system really at 94% could easily produce 45 of 50. Fifty cases cannot separate 90% from 94%.',
  },
];
