// Quiz for lessons/rollout-adoption-roi.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'In the same four weeks the pilot group averages 7.0 minutes per ticket and the control group 11. How many minutes per ticket is the assistant\'s effect?',
    step: 3,
    num: 4, tol: 0,
    why: '11 − 7.0 = 4.0 minutes. Against the old baseline of 12 it looks like 5.0, but the control group got 1 minute faster with no tool, so before-and-after overstates the effect.',
  },
  {
    q: 'Which line in this weekly cost breakdown is the smallest?',
    show: 7, step: 7,
    a: 'Model usage',
    wrong: ['Engineering and support', 'Infrastructure', 'Reviewing assisted replies'],
    why: 'Model usage is £120, against £300 infrastructure, £480 review and £1,500 engineering and support. Counting only tokens as cost badly undercounts.',
  },
  {
    q: 'Why is ROI −100% in this step, even though the system works?',
    show: 10, step: 10,
    a: 'Nobody uses it, so the benefit is zero while costs remain',
    wrong: ['The model makes too many mistakes to save time', 'The control group was faster than the pilot', 'The baseline was measured after the launch'],
    why: 'At 0% adoption the benefit is £0 and the cost is still £1,800 a week. A system that works and that nobody uses loses its whole cost.',
  },
  {
    q: 'What should be reported as the value of the assistant?',
    step: 6,
    a: 'The change in the customer\'s own business measure',
    wrong: ['The number of messages sent to the assistant', 'The number of agents who logged in each week', 'The number of tokens the model processed'],
    why: 'Message counts and logins are activity, not value. The benefit here is counted in agent time: 2,400 × 4 × £0.50 = £4,800 a week.',
  },
  {
    q: 'At full rollout ROI is +100%, but the same sum at pilot scale gives −68%. Why?',
    step: 8,
    a: 'Fixed costs are spread over only a few tickets',
    wrong: ['The pilot agents had not yet learned the tool', 'Model prices are higher for small groups', 'The pilot had no control group to compare with'],
    why: 'Fixed costs are paid whether or not anyone uses the tool. A pilot is for learning, not for return.',
  },
];
