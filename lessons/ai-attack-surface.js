// The AI attack surface: one lifecycle diagram, and where each class of attack lands on it.
// Attacks, their stages and their goals live in one table; tokens, cards and captions are drawn from it.
const STAGES = [
  ['Training data', 'the examples'],
  ['Training', 'weights learned'],
  ['Model artefact', 'the saved file'],
  ['Inference API', 'answers queries'],
  ['App & RAG', 'prompt + docs'],
  ['Agent tools', 'act in the world'],
  ['Users & output', 'read the answers'],
];
const BUILD = 3; // stages 0..2 happen before deployment
const GOALS = {
  integrity: 'integrity',
  confidentiality: 'confidentiality',
  availability: 'availability',
};
const ATTACKS = [
  {
    label: 'poisoning', name: 'Data poisoning', at: 0, goals: ['integrity', 'availability'],
    how: 'Planted or altered training examples change what the model learns.',
    control: 'Record where every dataset came from, validate it, and keep a trusted test set the attacker cannot touch.',
    cap: 'Poisoning lands on the training data. An attacker who can add or alter examples changes what the model learns: it can make the model worse for everyone, or wrong only on inputs the attacker chose.',
  },
  {
    label: 'backdoor', name: 'Backdoor', at: 1, goals: ['integrity'],
    how: 'Training plants a hidden trigger: normal behaviour, until a secret pattern appears in the input.',
    control: 'Control who can train and on which data; test the finished model for trigger behaviour before release.',
    cap: 'A backdoor is planted during training. The model passes every normal test, but a secret trigger, such as a rare word or a small patch in an image, makes it do what the attacker wants.',
  },
  {
    label: 'supply chain', name: 'Supply-chain compromise', at: 2, goals: ['integrity'],
    how: 'A downloaded model file, adapter or package is tampered with, or runs code when it is loaded.',
    control: 'Download from trusted sources, verify signatures and hashes, and prefer weight formats that cannot run code.',
    cap: 'The saved model is a file, and most teams download theirs. A tampered file can hide a backdoor, and some file formats run code when loaded. This is a supply-chain attack: it arrives with something you trusted.',
  },
  {
    label: 'evasion', name: 'Evasion', at: 3, goals: ['integrity'],
    how: 'An input changed slightly on purpose makes the deployed model give the wrong answer.',
    control: 'Train on adversarial examples, check inputs, and do not let one model decision act alone.',
    cap: 'Now the model is deployed behind an API, a door anyone can send queries to. Evasion changes an input slightly on purpose, so the model gives a wrong answer while a person would see no difference.',
  },
  {
    label: 'extraction', name: 'Extraction and inference', at: 3, goals: ['confidentiality'],
    how: 'Many queries copy the model\'s behaviour, or reveal whether a person\'s record was in the training data.',
    control: 'Rate-limit and watch query patterns, return no raw scores, train with differential privacy.',
    cap: 'The same door leaks secrets. Enough queries can copy the model\'s behaviour (extraction), or show whether a person\'s record was in the training data (membership inference). The weights never leave the server.',
  },
  {
    label: 'overload', name: 'Overload', at: 3, goals: ['availability'],
    how: 'Floods of large or costly queries make the service slow, unavailable or very expensive.',
    control: 'Quotas per user and key, input size limits, timeouts, and hard spending caps.',
    cap: 'Every query costs compute. Floods of large or deliberately slow requests can take the service down or run up the bill. This attack needs no special access, only the public door.',
  },
  {
    label: 'injection', name: 'Prompt injection', at: 4, goals: ['integrity', 'confidentiality'],
    how: 'Text in a request or a retrieved document is read as instructions and steers the model.',
    control: 'Treat retrieved text as data, limit what each context can reach, and check outputs before they are used.',
    cap: 'The application puts the user\'s request and retrieved documents into one prompt. Text in either can act as instructions and steer the model. That is prompt injection, first on the OWASP 2026 list of LLM application risks.',
  },
  {
    label: 'excess agency', name: 'Excessive agency', at: 5, goals: ['integrity', 'confidentiality'],
    how: 'A steered model uses tools that have more power than the task needs.',
    control: 'Least privilege for every tool, human approval for actions that cannot be undone, and a log of every call.',
    cap: 'Agent tools let the model act: send email, change records, run code. If a steered model holds more power than its task needs, injected text becomes real actions. This is excessive agency.',
  },
  {
    label: 'leakage', name: 'Leakage', at: 6, goals: ['confidentiality'],
    how: 'The answer reveals private data, secrets or hidden instructions to someone who should not see them.',
    control: 'Check permissions before retrieval, keep secrets out of prompts, and filter outputs for personal data.',
    cap: 'Last, the answer itself. It can reveal private records, secrets or hidden instructions to the wrong person. Checking permissions before data reaches the prompt works better than filtering afterwards.',
  },
];

export default {
  id: 'ai-attack-surface',
  title: 'The AI attack surface',
  tagline: 'Every place an AI system can be attacked, from the training data to the agent\'s tools, and the control that belongs at each one.',

  mechanism: [
    {
      h: 'An attack surface is a map of doors',
      p: [
        'The attack surface of a system is every place where an attacker can put something in or get something out. For ordinary software that means inputs, files, network ports and dependencies. An AI system has all of those, plus new ones, because its behaviour comes from data rather than from code a person wrote.',
        'So the map starts earlier than deployment. The training data, the training run and the saved model file (the artefact) can all be attacked before any user arrives. After deployment come the inference API (the interface that answers queries), the application that builds prompts and retrieves documents, the tools an agent can call, and the answers people read.',
      ],
    },
    {
      h: 'Build time and run time',
      p: [
        'Attacks at build time change what the model is: poisoning alters training data, a backdoor plants a hidden trigger, and a supply-chain compromise swaps or tampers with a model or package you downloaded. They are hard to see afterwards, so the controls are about provenance: knowing where every dataset and file came from, and verifying it.',
        'Attacks at run time use the model as it is: evasion crafts inputs that fool it, extraction and membership inference pull secrets out through queries, overload exhausts it, prompt injection steers it, and excessive agency turns a steered model into real actions. These controls are about limits: who can ask, how often, with what reach.',
      ],
    },
    {
      h: 'Integrity, confidentiality, availability',
      p: [
        'Security people sort attacks by what they harm. Integrity: the system gives wrong or attacker-chosen results. Confidentiality: information leaks to someone not allowed to see it. Availability: the system stops serving its users. NIST\'s adversarial machine learning taxonomy uses availability breakdown, integrity violation and privacy compromise, which is its name for the confidentiality goal, and adds misuse for generative AI.',
        'One attack can serve more than one goal. Poisoning can degrade a model for everyone (availability) or flip only chosen inputs (integrity); prompt injection can hijack an agent (integrity) or make it send data out (confidentiality).',
      ],
    },
    {
      h: 'Two catalogues',
      p: [
        'MITRE ATLAS (Adversarial Threat Landscape for AI Systems) is a public knowledge base of adversary tactics and techniques against AI systems, modelled on MITRE ATT&CK and backed by real case studies. Tactics are the attacker\'s aims at each stage; techniques are how they achieve them, each with an ID such as AML.T0020 Training Data Poisoning (ATLAS release 2026.11, checked November 2026). It receives regular releases, so cite IDs with the release you checked.',
        'NIST AI 100-2 E2025, "Adversarial Machine Learning: A Taxonomy and Terminology of Attacks and Mitigations" (final, March 2025), classifies attacks into evasion, poisoning and privacy, plus misuse for generative AI, by attacker goal, knowledge and lifecycle stage. As of November 2026 NIST has also released an initial public draft with the same title, numbered SP 2400-102e2026, open for comment until 18 December 2026; it is a draft, not a final publication.',
      ],
    },
  ],

  toolsNote: 'The catalogues give names and IDs; the other tools check one part of the surface each.',
  tools: [
    { name: 'MITRE ATLAS', kind: 'knowledge base', note: 'Tactics, techniques, mitigations and case studies for attacks on AI systems, in the style of ATT&CK. Teams map each part of their system to the techniques that apply and check which have a mitigation in place.' },
    { name: 'NIST AI 100-2 E2025', kind: 'taxonomy', note: 'Shared terms for adversarial machine learning: attack classes, attacker goals, knowledge and capabilities, and the known mitigations and their limits for each.' },
    { name: 'Adversarial Robustness Toolbox', kind: 'library', note: 'An open-source library, hosted by the Linux Foundation AI & Data, that runs evasion, poisoning, extraction and inference attacks against your own model, so you can measure how it holds up before attackers do.' },
    { name: 'safetensors', kind: 'file format', note: 'Stores model weights as plain numbers with no executable code, so loading a downloaded file cannot run a program the way an unsafe pickle file can.' },
    { name: 'garak', kind: 'vulnerability scanner', note: 'Sends families of probe prompts to an LLM application, for prompt injection, data leakage and other failures, and reports which ones got through.' },
  ],

  pipeline: {
    stages: ['Draw the system', 'Mark the attack surface', 'Threat-model each part', 'Choose controls', 'Red-team', 'Monitor and respond'],
    active: 1,
    note: 'Mapping the attack surface comes straight after drawing the system: it lists the doors, so that threat modelling and red teaming can check each one.',
  },

  pitfalls: [
    'Securing only the chat box. Many attacks land before deployment, in data, training and downloaded files, where no user input filter can see them.',
    'Trusting a downloaded model because it scores well. A backdoored or tampered model can pass every normal benchmark.',
    'Exposing more of the model than the product needs. Raw probability scores, unlimited queries and verbose errors make extraction and inference attacks easier.',
    'Treating the catalogues as a checklist to tick. ATLAS and NIST name what is known; your own system can have doors they do not list.',
  ],

  takeaways: [
    'An AI system can be attacked at every stage: data, training, the model file, the API, the application, the tools and the output.',
    'Build-time attacks change what the model is; run-time attacks use it as it is. Provenance protects the first, limits protect the second.',
    'Sort attacks by goal: integrity, confidentiality (NIST: privacy) and availability.',
    'MITRE ATLAS and NIST AI 100-2 give shared names, so findings and controls can be compared across teams.',
  ],

  sources: [
    { title: 'MITRE ATLAS: Adversarial Threat Landscape for AI Systems', url: 'https://atlas.mitre.org/' },
    { title: 'MITRE ATLAS data repository (releases of tactics and techniques)', url: 'https://github.com/mitre-atlas/atlas-data' },
    { title: 'NIST AI 100-2 E2025, "Adversarial Machine Learning: A Taxonomy and Terminology of Attacks and Mitigations" (March 2025)', url: 'https://csrc.nist.gov/pubs/ai/100/2/e2025/final' },
    { title: 'NIST, SP 2400-102e2026 initial public draft announcement (November 2026)', url: 'https://csrc.nist.gov/News/2026/adversarial-machine-learning-taxonomy-2026-draft' },
    { title: 'OWASP GenAI Security Project, "Top 10 for LLM Applications 2026"', url: 'https://genai.owasp.org/top-10-for-llm-applications-2026/' },
  ],

  build(s) {
    const goal = s.select('goal', {
      label: 'Attacker goal',
      options: [
        { value: 'all', label: 'All goals' },
        { value: 'integrity', label: 'Integrity: wrong results' },
        { value: 'confidentiality', label: 'Confidentiality: leaks (NIST: privacy)' },
        { value: 'availability', label: 'Availability: outage' },
      ],
      value: 'all',
    });
    const match = (a) => goal === 'all' || a.goals.includes(goal);
    const goalText = (a) => a.goals.map((g) => GOALS[g]).join(' and ');

    // ---- the lifecycle
    const xs = s.u.spread(7, 500, 138);
    s.frame({ x: (xs[0] + xs[BUILD - 1]) / 2, y: 118, w: xs[BUILD - 1] - xs[0] + 136, h: 150, label: 'Build time', tone: 'blue' });
    s.frame({ x: (xs[BUILD] + xs[6]) / 2, y: 118, w: xs[6] - xs[BUILD] + 136, h: 150, label: 'Run time', tone: 'teal' });
    const stages = STAGES.map(([l, sub], i) => s.box({ x: xs[i], y: 140, w: 124, h: 72, label: l, sub, size: 15, tone: i === 2 ? 'violet' : i === 0 ? 'blue' : 'ink', opacity: 0.35 }));
    stages.slice(1).forEach((b, i) => s.arrow({ from: stages[i], to: b, tone: 'muted', gap: 2 }));

    // ---- attacks, stacked under the stage where they land
    const depth = {};
    const toks = ATTACKS.map((a) => {
      const k = depth[a.at] = (depth[a.at] ?? -1) + 1;
      return s.token({ x: xs[a.at], y: 262 + k * 48, h: 36, text: a.label, size: 14, tone: 'rose', opacity: 0 });
    });
    const lands = ATTACKS.map((a, i) => (depth[a.at] !== undefined && toks.findIndex((t, j) => ATTACKS[j].at === a.at) === i
      ? s.arrow({ from: toks[i], to: stages[a.at], fromSide: 'top', toSide: 'bottom', tone: 'rose', opacity: 0, progress: 0 })
      : null));

    // ---- detail card (a frame holds the text, so nothing overlaps)
    const card = s.frame({ x: 500, y: 470, w: 960, h: 150, label: '', tone: 'rose', opacity: 0 });
    const tTitle = s.text({ x: 40, y: 418, anchor: 'start', text: '', size: 17, weight: 600, tone: 'rose', opacity: 0 });
    const tHow = s.text({ x: 40, y: 452, anchor: 'start', text: '', size: 15, tone: 'ink', opacity: 0 });
    const tCtl = s.text({ x: 40, y: 484, anchor: 'start', text: '', size: 15, weight: 600, tone: 'green', opacity: 0 });
    const tGoal = s.text({ x: 40, y: 516, anchor: 'start', text: '', size: 14, tone: 'muted', opacity: 0 });
    const cardEls = [card, tTitle, tHow, tCtl, tGoal];

    // ---- catalogue panels for step 11
    const panel = (x, label, lines) => ({
      frame: s.frame({ x, y: 470, w: 470, h: 150, label: '', tone: 'teal', opacity: 0 }),
      title: s.text({ x: x - 218, y: 414, anchor: 'start', text: label, size: 17, weight: 600, tone: 'teal', opacity: 0 }),
      body: s.text({ x: x - 218, y: 482, anchor: 'start', text: lines.join('\n'), size: 14, tone: 'ink', opacity: 0 }),
    });
    const atlas = panel(255, 'MITRE ATLAS', [
      'Tactics: the attacker\'s aim at each stage.',
      'Techniques: how, each with an ID and case studies.',
      'Modelled on MITRE ATT&CK. Examples:',
      'AML.T0020 Training Data Poisoning',
      'AML.T0015 Evade AI Model',
    ]);
    const nist = panel(745, 'NIST AI 100-2 E2025', [
      'Classes: evasion, poisoning, privacy;',
      'plus misuse for generative AI.',
      'Goals: availability, integrity, privacy.',
      'Final March 2025. A new draft, same title,',
      'SP 2400-102e2026, is out for comment.',
    ]);
    const panelEls = [atlas, nist].flatMap((p) => [p.frame, p.title, p.body]);

    const shown = new Set();
    const paint = (current) => ATTACKS.forEach((a, i) => {
      if (!shown.has(i)) return;
      const on = match(a);
      toks[i].set({ opacity: on ? 1 : 0.3, tone: 'rose', glow: i === current && on });
      if (lands[i]) lands[i].set({ opacity: ATTACKS.some((b, j) => b.at === a.at && shown.has(j) && match(b)) ? 1 : 0.25, progress: 1 });
    });
    const stageFocus = (at) => stages.forEach((b, i) => b.set({ opacity: 1, glow: i === at, tone: i === at ? 'amber' : i === 2 ? 'violet' : i === 0 ? 'blue' : 'ink' }));

    // ---- steps
    s.step('An AI system, end to end', 'An AI system has a life before anyone uses it. Data is collected, a model is trained and saved as a file, then deployed behind an API, wired into an app with documents and tools, and read by people. Each stage is a door an attacker can try.', () => {
      stages.forEach((b) => b.show());
      card.set({ opacity: 1, tone: 'muted' });
      tTitle.set({ opacity: 1, tone: 'ink', text: 'Seven stages in two phases' });
      tHow.set({ opacity: 1, text: 'Build time: the model is made. Data is gathered, training runs, the weights are saved to a file.' });
      tCtl.set({ opacity: 1, tone: 'ink', weight: 500, text: 'Run time: the model is used. Queries arrive, prompts are built, tools act, people read answers.' });
      tGoal.set({ opacity: 1, text: 'Next: where each class of attack lands, and the control that belongs there.' });
    });

    ATTACKS.forEach((a, i) => {
      const title = i === 4 ? 'The API leaks: extraction' : i === 5 ? 'The API floods: overload' : `${STAGES[a.at][0]}: ${a.label}`;
      s.step(title, a.cap, () => {
        shown.add(i);
        stageFocus(a.at);
        toks[i].pulse();
        paint(i);
        card.set({ opacity: 1, tone: match(a) ? 'rose' : 'muted' });
        tTitle.set({ opacity: 1, tone: 'rose', text: `${a.name} · lands at: ${STAGES[a.at][0]}` });
        tHow.set({ opacity: 1, text: `How: ${a.how}` });
        tCtl.set({ opacity: 1, tone: 'green', weight: 600, text: `Control: ${a.control}` });
        tGoal.set({ opacity: 1, text: `Goal: ${goalText(a)}${goal !== 'all' && !match(a) ? ` (not the ${goal} goal you selected, so it is dimmed)` : ''}` });
      });
    });

    const built = ATTACKS.filter((a) => a.at < BUILD).length;
    s.step('Two catalogues', `You do not have to invent names for these. MITRE ATLAS lists AI attack tactics and techniques with IDs and real cases. NIST AI 100-2 sorts them by class and goal. ${built} of the ${ATTACKS.length} attacks here land before deployment.`, () => {
      stages.forEach((b) => b.glow(false));
      stageFocus(-1);
      paint(-1);
      cardEls.forEach((e) => e.hide());
      panelEls.forEach((e) => e.show());
    });

    const picked = ATTACKS.filter(match);
    const where = [...new Set(picked.map((a) => a.at))];
    const finalCap = goal === 'all'
      ? `${ATTACKS.length} attacks across ${STAGES.length} stages: ${built} at build time, ${ATTACKS.length - built} at run time. Checks on where data and files came from guard the first group; limits on who can ask and what the model can reach guard the second.`
      : `${picked.length} of the ${ATTACKS.length} attacks aim at ${goal}: ${picked.map((a) => a.label).join(', ')}. They land at ${where.length} of ${STAGES.length} stages, so no single control covers even one goal. Pick another goal to compare.`;
    s.step(goal === 'all' ? 'The whole surface' : `Goal: ${goal}`, finalCap, () => {
      panelEls.forEach((e) => e.hide());
      stages.forEach((b, i) => b.set({ glow: where.includes(i) && goal !== 'all', tone: i === 2 ? 'violet' : i === 0 ? 'blue' : 'ink' }));
      paint(-1);
      card.set({ opacity: 1, tone: 'green' });
      tTitle.set({ opacity: 1, tone: 'green', text: goal === 'all' ? 'Controls, by where they act' : `Controls for ${goal}` });
      const pb = picked.filter((a) => a.at < BUILD).length;
      tHow.set({ opacity: 1, text: pb ? 'Build time: know where data, weights and packages came from, and verify them.' : 'Build time: none of these attacks land here.' });
      tCtl.set({ opacity: 1, tone: 'ink', weight: 500, text: picked.length > pb ? 'Run time: limit queries, permissions and tool power; check what comes out.' : 'Run time: none of these attacks land here.' });
      tGoal.set({ opacity: 1, text: `${picked.length} attack${picked.length === 1 ? '' : 's'} highlighted, at ${where.length} stage${where.length === 1 ? '' : 's'}.` });
    });
  },
};
