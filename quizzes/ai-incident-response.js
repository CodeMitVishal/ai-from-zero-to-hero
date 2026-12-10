// Quiz for lessons/ai-incident-response.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'How many customer records leave the company in the attack shown in this step?',
    show: 3, step: 3,
    num: 180,
    why: 'A ticket carried hidden instructions, the agent treated them as a task and emailed 180 records outside. Nothing crashed, so no server alarm rang.',
  },
  {
    q: 'In this step, what is the bank\'s first legal deadline?',
    show: 8, step: 8,
    a: '4 hours, under DORA Article 19',
    wrong: ['72 hours, under GDPR Article 33', '24 hours, as a NIS2 early warning', '15 days, under AI Act Article 73'],
    why: 'DORA\'s initial notification is due within 4 hours of classifying the incident as major. The GDPR clock also runs, and NIS2 reporting gives way to DORA for a bank.',
  },
  {
    q: 'A monitor flags the agent emailing many records, but the cause is not yet known. What should the team do first?',
    step: 7,
    a: 'Disable the email tool now and investigate afterwards',
    wrong: ['Wait until the root cause is confirmed', 'Delete the logs that hold the leaked records', 'Retrain the model before switching anything off'],
    why: 'Containment stops the harm before the cause is understood: a wrongly disabled tool costs minutes, a running leak costs records. Leave the logs untouched; they are the evidence.',
  },
  {
    q: 'Under AI Act Article 73, what is the general limit for reporting a serious incident with a high-risk AI system?',
    step: 6,
    a: 'No later than 15 days after becoming aware',
    wrong: ['Within 72 hours, where feasible', 'Within 4 hours of classifying it', 'Within 24 hours of becoming aware'],
    why: 'The provider reports as soon as a link is established and no later than 15 days after becoming aware; 2 days for widespread infringement or critical infrastructure, 10 days after a death.',
  },
  {
    q: 'When is an AI incident truly finished?',
    step: 10,
    a: 'When the attack is a test every future version must pass',
    wrong: ['When the fix is deployed and the ticket is closed', 'When the first report reaches the authority', 'When the agent is switched back on'],
    why: 'Closing the ticket after the fix is a pitfall. Unless the attack joins the red-team and evaluation suite, the next model or prompt version can bring it back.',
  },
];
