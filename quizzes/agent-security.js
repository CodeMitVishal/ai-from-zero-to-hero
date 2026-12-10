// Quiz for lessons/agent-security.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'This step names the three things that made the theft possible. Which three?',
    show: 6, step: 6,
    a: 'Private data, untrusted content and a way to communicate externally',
    wrong: ['A large model, a long context and many tools', 'Weak passwords, no logging and an old model', 'A system prompt, a user request and a retrieval store'],
    why: 'Together these form the lethal trifecta. Remove any one leg and this chain breaks, which you can check on paper before any code runs.',
  },
  {
    q: 'In this step, what stops the agent from reading payroll.xlsx?',
    show: 11, step: 11,
    a: 'A read-only token for one folder, enforced by the storage system',
    wrong: ['The model spots the hidden instruction and refuses', 'The audit log blocks the call as it is written', 'An allow-list on where emails may be sent'],
    why: 'With least privilege the request is denied by the storage system itself, so the chain breaks before private data is touched. The allow-list only stops the later send.',
  },
  {
    q: 'The attacker cannot open the payroll file, but the agent can and is talked into it. What is such a program called?',
    step: 8,
    a: 'A confused deputy',
    wrong: ['A lethal trifecta', 'A rogue sandbox', 'A spoofed identity'],
    why: 'A confused deputy holds authority and is tricked into using it for someone who has none. The term comes from Norm Hardy\'s 1988 paper.',
  },
  {
    q: 'Why should an agent not ask a person to approve every single step?',
    step: 12,
    a: 'People stop reading the prompts and click yes',
    wrong: ['Approvals make the model less accurate', 'Approval only works for read-only tools', 'Every approval spends part of the privacy budget'],
    why: 'Approval on every step trains people to click yes. Reserve it for actions that are irreversible or leave the organisation, and show the exact arguments.',
  },
  {
    q: 'An audit log of every tool call stops an agent from sending data out.',
    step: 9,
    a: false,
    why: 'Logging blocks nothing: the theft still happens. It is how you detect an attack and work out what was taken, and only helps if someone reviews it.',
  },
];
