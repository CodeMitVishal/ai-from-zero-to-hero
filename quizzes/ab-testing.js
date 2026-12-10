// Quiz for lessons/ab-testing.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Both pages here were simulated with the same purchase rate. Why does B still look far better?',
    show: 3, step: 3,
    a: 'With a dozen users per arm, chance alone makes big gaps',
    wrong: ['Group B had more visitors, so more of them bought', 'The new page really does convert better', 'Group A was shown the page at a different time'],
    why: 'A: 1 of 11 bought, B: 3 of 13, yet both pages had a 10% purchase rate. With so few users per arm, chance alone can easily make a gap this big.',
  },
  {
    q: 'CUPED\'s pre-experiment prediction correlates ρ = 0.5 with the metric. By what factor is the metric\'s variance multiplied?',
    step: 11,
    num: 0.75, tol: 0.005,
    why: 'Variance is multiplied by 1 − ρ² = 1 − 0.25 = 0.75, and so is the sample needed: 10,596 per arm instead of 14,128.',
  },
  {
    q: 'If each of these experiments stopped the first time p dipped below 0.05, what would happen to the false-positive rate?',
    show: 8, step: 9,
    a: 'It would rise to about four times the planned 5%',
    wrong: ['It would stay at 5%, since α is fixed', 'It would fall, since tests end sooner', 'It would rise only slightly, to about 6%'],
    why: 'In 5,000 no-effect runs, 4.8% were significant at the final look, but 19.4% crossed the line at one of the 10 looks. Fix n, or use a sequential test.',
  },
  {
    q: 'A 50/50 test logs 14,128 users in A and 13,563 in B, with a chi-squared p = 0.0007. What should you do?',
    step: 10,
    a: 'Treat the result as biased until the lost users are explained',
    wrong: ['Read the metric, since the gap is under 5%', 'Weight arm B up so it matches arm A', 'Stop early, since the test is significant'],
    why: 'This is a sample-ratio mismatch. Chance does not explain the gap, so users are being lost in one arm and the comparison is biased until it is fixed.',
  },
  {
    q: 'Halving the smallest effect you want to detect doubles the number of users you need.',
    step: 7,
    a: false,
    why: 'The sample grows with 1/δ², so halving δ needs four times the users: 56,512 per arm instead of 14,128 to detect 0.5 instead of 1 point.',
  },
];
