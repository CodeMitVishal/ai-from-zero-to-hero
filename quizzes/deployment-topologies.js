// Quiz for lessons/deployment-topologies.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'In the customer cloud account topology, how many of the 4 links to the vendor side are still open?',
    step: 5,
    num: 2, tol: 0,
    why: 'Claim files and prompts no longer go to the vendor, but releases and usage metrics still cross: 2 of 4.',
  },
  {
    q: 'Which models can this setup use?',
    show: 7, step: 7,
    a: 'Open-weight models that fit on the customer\'s GPUs',
    wrong: ['Hosted model APIs reached over a private endpoint', 'The cloud provider\'s managed model service', 'Any model the vendor hosts in its own cloud'],
    why: 'With no internet link, hosted model APIs are out of reach. Weights arrive in signed offline bundles and the model is self-hosted on the customer\'s hardware.',
  },
  {
    q: 'Several topologies satisfy the customer\'s rule in this step. Which one should be chosen?',
    show: 10, step: 11,
    a: 'The least isolated one that still passes',
    wrong: ['The most isolated one, to be safe', 'Multi-tenant SaaS, because it is cheapest', 'Whichever one the engineers prefer'],
    why: 'Every row below the first pass also meets the rule but costs more to run. So the answer is the customer cloud account (VPC).',
  },
  {
    q: 'What does the vendor give up as a deployment moves from SaaS towards air-gapped?',
    step: 9,
    a: 'Fixes in minutes, live errors, and one version for everyone',
    wrong: ['The customer\'s control over where data lives', 'The ability to run any containers at all', 'The need for a security review of what crosses'],
    why: 'Each closed link is something the vendor used to do cheaply. Operating cost rises, upgrades lag, and debugging moves to exported logs or a screen share.',
  },
  {
    q: 'Who usually decides the deployment topology?',
    step: 12,
    a: 'Regulation, data residency and the customer\'s security policy',
    wrong: ['The vendor\'s engineers, by technical preference', 'The model provider, through its terms', 'The end users, through a settings page'],
    why: 'Engineers rarely choose it. The rules state what may not leave the boundary, and the topology follows. Treating it as engineering preference is a pitfall.',
  },
];
