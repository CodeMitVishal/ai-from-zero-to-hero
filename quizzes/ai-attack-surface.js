// Quiz for lessons/ai-attack-surface.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Which security goal does the attack shown in this step harm?',
    show: 7, step: 7,
    a: 'Availability',
    wrong: ['Integrity', 'Confidentiality'],
    why: 'Floods of large or deliberately slow requests can take the service down or run up the bill. The system stops serving its users, which is an availability attack.',
  },
  {
    q: 'Which kind of control mainly protects against build-time attacks such as poisoning or a tampered model file?',
    step: 12,
    a: 'Provenance: knowing and verifying where data and files came from',
    wrong: ['Rate limits on who can query the model and how often', 'Filters on what users type into the chat box', 'Narrow limits on which tools the model can call'],
    why: 'Build-time attacks change what the model is and are hard to see afterwards, so the controls are about provenance. Limits on who can ask and what the model can reach protect against run-time attacks.',
  },
  {
    q: 'How many of the attacks on this map land at run time, after deployment?',
    show: 12, step: 12,
    num: 6,
    why: '9 attacks across 7 stages: poisoning, backdoors and supply-chain attacks land at build time, and the other 6 (evasion, extraction, overload, injection, excessive agency, leakage) at run time.',
  },
  {
    q: 'A downloaded model that scores well on every normal benchmark can be trusted not to contain a backdoor.',
    step: 3,
    a: false,
    why: 'A backdoored model passes every normal test; only a secret trigger makes it misbehave. Trusting a model because it scores well is a listed pitfall.',
  },
  {
    q: 'Which tool stores model weights as plain numbers, so loading a downloaded file cannot run a program?',
    step: 4,
    a: 'safetensors',
    wrong: ['garak', 'Adversarial Robustness Toolbox', 'MITRE ATLAS'],
    why: 'safetensors holds weights with no executable code, unlike an unsafe pickle file. garak probes LLM apps, ART runs attacks on your own model, and ATLAS is a knowledge base.',
  },
];
