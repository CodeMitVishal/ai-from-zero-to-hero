// Quiz for lessons/dora-operational-resilience.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'The bank classified the incident 1 hour after noticing it. By which hour is the intermediate report due in this step?',
    show: 8, step: 8,
    num: 77,
    why: 'The initial notification is due 4 hours after classification, by hour 5. The intermediate report follows within 72 hours of that: 5 + 72 = hour 77.',
  },
  {
    q: 'Why is the outage in this step a major incident?',
    show: 7, step: 7,
    a: 'A critical service is affected and 2 thresholds are met',
    wrong: ['The downtime lasted more than 24 hours', 'The provider is on the critical providers list', 'Any outage at a cloud provider is major'],
    why: 'A major incident affects critical services and meets two or more thresholds, here clients affected and downtime. Successful malicious access that may cause data loss would be enough alone.',
  },
  {
    q: 'The bank\'s fraud model is hosted by a cloud provider. Who carries the bank\'s DORA obligations for it?',
    step: 13,
    a: 'The bank stays fully responsible',
    wrong: ['The cloud provider, once the contract is signed', 'The Lead Overseer of the provider', 'The bank and provider split them equally'],
    why: 'Outsourcing does not move the duty. The bank must register the service, put the required clauses in the contract, test it and keep an exit plan.',
  },
  {
    q: 'Since when has DORA, Regulation (EU) 2022/2554, applied?',
    step: 1,
    a: '17 January 2025',
    wrong: ['1 August 2024', '18 November 2025', '2 August 2026'],
    why: 'DORA has applied since 17 January 2025, directly in every EU member state. 18 November 2025 is when the first list of designated critical providers was published.',
  },
  {
    q: 'A bank must follow the NIS2 Directive\'s cyber risk and reporting rules in addition to DORA\'s.',
    step: 2,
    a: false,
    why: 'For financial entities DORA is the sector-specific law and replaces the cyber risk and reporting rules of NIS2. Applying both is a listed pitfall.',
  },
];
