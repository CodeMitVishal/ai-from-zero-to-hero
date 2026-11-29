// The OWASP Top 10 for LLM Applications (2026 edition), each risk placed on one application diagram.
// Every card, badge and caption is drawn from the RISKS table, so they cannot disagree.
const RISKS = [
  { id: 'LLM01', name: 'Prompt Injection', at: 'user', how: 'Text in a request or a document steers the model.', control: 'Least privilege, human approval, check outputs.' },
  { id: 'LLM02', name: 'Sensitive Information Disclosure', at: 'model', how: 'Private data reaches someone not allowed to see it.', control: 'Check permissions before retrieval; send less.' },
  { id: 'LLM03', name: 'Excessive Agency', at: 'tools', how: 'A misled model triggers harmful actions via tools.', control: 'Fewer tools, narrow permissions, approvals.' },
  { id: 'LLM04', name: 'Supply Chain', at: 'train', how: 'A third-party model, adapter or dataset is tampered.', control: 'Vet suppliers; pin and verify signed artefacts.' },
  { id: 'LLM05', name: 'Data and Model Poisoning', at: 'train', how: 'Planted data teaches the model hidden behaviour.', control: 'Track data lineage; validate; test for triggers.' },
  { id: 'LLM06', name: 'Unbounded Consumption', at: 'api', how: 'Floods of costly requests: outages, bills, copying.', control: 'Rate limits, input size limits, spending caps.' },
  { id: 'LLM07', name: 'Misinformation', at: 'model', how: 'Confident but wrong output is believed and acted on.', control: 'Ground claims in sources; verify before acting.' },
  { id: 'LLM08', name: 'Hidden Context Exposure', at: 'sysp', how: 'Hidden instructions or tool schemas are extracted.', control: 'Keep secrets out of prompts; enforce rules in code.' },
  { id: 'LLM09', name: 'Vector and Embedding Weaknesses', at: 'rag', how: 'The vector store leaks across users or is seeded.', control: 'Filter by permission inside the query; track sources.' },
  { id: 'LLM10', name: 'Improper Output Handling', at: 'out', how: 'Output runs unchecked in a browser, database or shell.', control: 'Treat output as untrusted: validate and encode it.' },
];
const PART = {
  user: 'the user\'s input', sysp: 'the system prompt', rag: 'the retrieval store', model: 'the model\'s answer',
  tools: 'the tools', out: 'the output consumer', train: 'training and the supply chain', api: 'the model API',
};
// badge positions on the diagram
const BADGE = {
  LLM01: [90, 254], LLM02: [505, 268], LLM03: [928, 130], LLM04: [768, 60], LLM05: [846, 60],
  LLM06: [428, 146], LLM07: [582, 268], LLM08: [430, 70], LLM09: [430, 330], LLM10: [928, 290],
};
// the order the lesson walks through the diagram, upstream to downstream
const WALK = [
  { ids: ['LLM04', 'LLM05'], title: 'Upstream: the supply chain', glow: 'train' },
  { ids: ['LLM01'], title: 'The user\'s input', glow: 'user' },
  { ids: ['LLM08'], title: 'The hidden context', glow: 'sysp' },
  { ids: ['LLM09'], title: 'The retrieval store', glow: 'rag' },
  { ids: ['LLM02', 'LLM07'], title: 'The model\'s answer', glow: 'model' },
  { ids: ['LLM10'], title: 'Whatever reads the output', glow: 'out' },
  { ids: ['LLM03'], title: 'The tools it can call', glow: 'tools' },
  { ids: ['LLM06'], title: 'Capacity and cost', glow: 'model' },
];
const CAPTION = {
  'LLM04+LLM05': 'Before any user arrives, the model was built from outside parts. A tampered base model, adapter or package is a supply-chain risk; planted training data that teaches hidden behaviour is poisoning. Both are checked before deployment.',
  LLM01: 'A request can contain instructions that steer the model: direct injection. Text the app fetches, such as a web page or email, can do the same: indirect injection. No filter stops all of it, so limit what a steered model can reach.',
  LLM08: 'The system prompt holds the developer\'s hidden instructions, often with tool descriptions and rules. Assume users can extract it. Keep secrets out of it, and enforce access rules in code rather than in prompt text.',
  LLM09: 'Retrieval-augmented generation (RAG) fetches documents by meaning from a vector store. If the search runs across every user\'s data, it leaks; if outsiders can add documents, they can seed answers. Filter by permission inside the query.',
  'LLM02+LLM07': 'The answer itself can carry risk. It can reveal private data the user should not see, or state something false with confidence. Check permissions before data enters the prompt, and verify claims before anyone acts on them.',
  LLM10: 'Model output often goes on to a browser, a database or a shell. Passed on unchecked, it can run as a script or a query. Treat it like any other untrusted input: validate it and encode it for where it is going.',
  LLM03: 'Tools let the model act: send email, change records, run code. Excessive agency is too many tools, too many permissions or too little oversight. Give each tool only what the task needs and ask a person before risky actions.',
  LLM06: 'Every model call costs compute and money. Without limits, floods of large requests can take the service down, run up the bill, or copy the model through its answers. Rate limits and hard spending caps contain this.',
};

export default {
  id: 'owasp-llm-top-10',
  title: 'OWASP Top 10 for LLM applications',
  tagline: 'The ten risks that most often break applications built on large language models, each placed where it strikes, with its main control.',

  mechanism: [
    {
      h: 'What the list is',
      p: [
        'OWASP, the Open Worldwide Application Security Project, is a non-profit that publishes free security guidance. Its GenAI Security Project maintains the Top 10 for LLM Applications: a ranked list of the risks that most often affect software built on a large language model (LLM). This lesson uses the 2026 edition, current as of November 2026.',
        'Each entry describes the risk, gives example attacks and lists prevention strategies. It is an awareness document, not a certification. Entries are renumbered between editions, so always cite the year with the ID: Excessive Agency was LLM06:2025 and is LLM03:2026.',
      ],
    },
    {
      h: 'Risks sit at the joins',
      p: [
        'An LLM application is more than a model. Code assembles a prompt from a hidden system prompt, the user\'s request and retrieved documents; the model answers; the answer goes to a person, a browser or a database, and may trigger tools. The model was built upstream from data, base models and packages that someone else supplied.',
        'Most of the ten risks live at the joins between these parts: where untrusted text enters, where private data is fetched, where output leaves, where tools act. Drawing your own system this way and marking each join is the quickest way to see which entries apply to you.',
      ],
    },
    {
      h: 'Controls live around the model',
      p: [
        'The model cannot reliably tell instructions from data, and its output can be wrong. So the main controls are ordinary code and process placed around it: permission checks before retrieval, least privilege for tools, human approval for actions that cannot be undone, validation and encoding of output, rate limits and spending caps, and signed, verified artefacts from known suppliers.',
        'Filters that try to recognise attacks help, but they are probabilistic. The deterministic controls are the ones that hold when an attack gets through.',
      ],
    },
    {
      h: 'Related lists',
      p: [
        'For systems where the model plans and acts on its own over many steps, OWASP also publishes a separate Top 10 for Agentic Applications for 2026, with IDs from ASI01 Agent Goal Hijack to ASI10 Rogue Agents. Its risks build on the ones here.',
      ],
    },
  ],

  toolsNote: 'Each tool below checks for, or blocks, specific entries. None covers the whole list.',
  tools: [
    { name: 'garak', kind: 'vulnerability scanner', note: 'An open-source scanner from NVIDIA that sends families of probe prompts to a model or application and scores the replies, for example for prompt injection, data leakage and unsafe output (LLM01:2026, LLM02:2026, LLM10:2026).' },
    { name: 'PyRIT', kind: 'red-teaming framework', note: 'Microsoft\'s open-source framework for automated red teaming: it generates attack prompts, sends them to your application, and uses scorers to decide whether each attempt succeeded.' },
    { name: 'Microsoft Presidio', kind: 'library', note: 'Detects and masks personal data in text with named-entity recognition plus pattern rules, before data reaches the model or after it answers (LLM02:2026).' },
    { name: 'DOMPurify · parameterised queries', kind: 'output encoding', note: 'DOMPurify strips executable content from HTML before a browser renders it; parameterised queries keep model text as data, not SQL. Both stop output being run (LLM10:2026).' },
    { name: 'Sigstore', kind: 'artefact signing', note: 'Signs files and records the signature in a public log, so a deployment can refuse a model or package whose signature does not verify (LLM04:2026).' },
  ],

  pipeline: {
    stages: ['Draw the system', 'Map the Top 10', 'Choose controls', 'Build', 'Red-team tests', 'Monitor'],
    active: 1,
    note: 'The list is used after you draw your system and before you design controls: it is a prompt for what to look for at each part, not a replacement for your own threat model.',
  },

  pitfalls: [
    'Treating the list as a complete checklist. It names the most common risks; your own system can have others, so threat-model it as well.',
    'Mixing editions. The same risk has different numbers in 2025 and 2026; cite the ID with its year, such as LLM01:2026.',
    'Using the system prompt as a security boundary. Assume it will be read, and enforce permissions in code.',
    'Filtering private data after the answer is written. Once the model has seen it, it can leak; check permissions before retrieval.',
    'Stopping at this list for autonomous agents. Read the Top 10 for Agentic Applications as well.',
  ],

  takeaways: [
    'The OWASP Top 10 for LLM Applications (2026 edition) names ten risks, from LLM01:2026 Prompt Injection to LLM10:2026 Improper Output Handling.',
    'Most risks sit at the joins: where untrusted text enters, data is fetched, output leaves and tools act.',
    'The main controls are code around the model: permissions, least privilege, approval, output encoding, limits and verified artefacts.',
    'Cite the edition year with every ID, because the numbering changes between editions.',
  ],

  sources: [
    { title: 'OWASP GenAI Security Project, "Top 10 for LLM Applications 2026"', url: 'https://genai.owasp.org/top-10-for-llm-applications-2026/' },
    { title: 'OWASP, "LLM01:2026 Prompt Injection"', url: 'https://genai.owasp.org/llm2026/llm012026-prompt-injection/' },
    { title: 'OWASP, "LLM03:2026 Excessive Agency"', url: 'https://genai.owasp.org/llm2026/llm032026-excessive-agency/' },
    { title: 'OWASP, "LLM08:2026 Hidden Context Exposure"', url: 'https://genai.owasp.org/llm2026/llm082026-hidden-context-exposure/' },
    { title: 'OWASP GenAI Security Project, "Top 10 for Agentic Applications 2026"', url: 'https://genai.owasp.org/top-10-for-agentic-applications-2026/' },
  ],

  build(s) {
    const pick = s.select('risk', {
      label: 'Spotlight a risk',
      options: RISKS.map((r) => ({ value: r.id, label: `${r.id}:2026 ${r.name}` })),
      value: 'LLM01',
    });
    const chosen = RISKS.find((r) => r.id === pick) || RISKS[0];

    // ---- the application
    const parts = {
      user: s.box({ x: 90, y: 200, w: 130, h: 64, label: 'User', sub: 'types a request', tone: 'ink' }),
      sysp: s.box({ x: 300, y: 70, w: 170, h: 60, label: 'System prompt', sub: 'hidden instructions', tone: 'blue' }),
      app: s.box({ x: 300, y: 200, w: 170, h: 64, label: 'Application', sub: 'builds the prompt', tone: 'ink' }),
      rag: s.box({ x: 300, y: 330, w: 170, h: 60, label: 'RAG store', sub: 'documents + vectors', tone: 'blue' }),
      model: s.box({ x: 540, y: 200, w: 150, h: 80, label: 'Model', sub: 'the LLM', size: 18, tone: 'violet' }),
      train: s.box({ x: 600, y: 60, w: 230, h: 60, label: 'Training & supply chain', sub: 'data, base model, packages', tone: 'violet' }),
      tools: s.box({ x: 800, y: 130, w: 180, h: 60, label: 'Tools & plugins', sub: 'APIs, email, files', tone: 'ink' }),
      out: s.box({ x: 800, y: 290, w: 180, h: 60, label: 'Output consumer', sub: 'browser, database, shell', tone: 'ink' }),
    };
    parts.api = parts.model; // LLM06 strikes at the model's API
    s.arrow({ from: parts.user, to: parts.app });
    s.arrow({ from: parts.sysp, to: parts.app });
    s.arrow({ from: parts.rag, to: parts.app, label: 'retrieved text' });
    s.arrow({ from: parts.app, to: parts.model, label: 'prompt' });
    s.arrow({ from: parts.train, to: parts.model, fromSide: 'bottom', toSide: 'top' });
    s.arrow({ from: parts.model, to: parts.tools, label: 'tool calls' });
    s.arrow({ from: parts.model, to: parts.out, label: 'answer' });

    const badges = {};
    RISKS.forEach((r) => {
      const [x, y] = BADGE[r.id];
      badges[r.id] = s.token({ x, y, h: 30, text: r.id, size: 14, tone: 'rose', opacity: 0 });
    });

    // ---- two detail cards: frames hold the text, so nothing overlaps
    const card = (x) => ({
      frame: s.frame({ x, y: 470, w: 470, h: 128, label: '', tone: 'rose', opacity: 0 }),
      title: s.text({ x: x - 220, y: 432, anchor: 'start', text: '', size: 16, weight: 600, tone: 'rose', opacity: 0 }),
      how: s.text({ x: x - 220, y: 466, anchor: 'start', text: '', size: 14, tone: 'ink', opacity: 0 }),
      ctl: s.text({ x: x - 220, y: 500, anchor: 'start', text: '', size: 14, weight: 600, tone: 'green', opacity: 0 }),
      at: s.text({ x: x - 220, y: 526, anchor: 'start', text: '', size: 13, tone: 'muted', opacity: 0 }),
    });
    const cards = [card(255), card(745)];
    const fill = (c, r) => {
      c.frame.set({ opacity: 1, tone: r.id === pick ? 'amber' : 'rose' });
      c.title.set({ opacity: 1, text: `${r.id}:2026 ${r.name}`, tone: r.id === pick ? 'amber' : 'rose' });
      c.how.set({ opacity: 1, text: `How: ${r.how}` });
      c.ctl.set({ opacity: 1, text: `Control: ${r.control}` });
      c.at.set({ opacity: 1, text: `Strikes at ${PART[r.at]}` });
    };
    const empty = (c) => [c.frame, c.title, c.how, c.ctl, c.at].forEach((e) => e.hide());

    const seen = new Set();
    const paint = (current) => RISKS.forEach((r) => {
      if (!seen.has(r.id)) return;
      const focus = r.id === pick;
      badges[r.id].set({ opacity: current.includes(r.id) || focus ? 1 : 0.6, tone: focus ? 'amber' : 'rose', glow: focus });
    });
    const allParts = Object.values(parts);

    // ---- steps
    s.step('An LLM application', 'A typical application built on a large language model (LLM): a user, app code, a hidden system prompt, a retrieval store, the model, its tools, and whatever reads the output. OWASP\'s 2026 list places ten risks across these parts.', () => {
      parts.model.glow();
    });

    WALK.forEach((w) => {
      const key = w.ids.join('+');
      const spot = w.ids.includes(pick) ? ` Spotlight: ${pick}:2026.` : '';
      const cap = CAPTION[key];
      s.step(w.title, cap.length + spot.length <= 260 ? cap + spot : cap, () => {
        allParts.forEach((p) => p.glow(false));
        parts[w.glow].glow();
        w.ids.forEach((id) => { seen.add(id); badges[id].pulse(); });
        paint(w.ids);
        w.ids.forEach((id, i) => fill(cards[i], RISKS.find((r) => r.id === id)));
        if (w.ids.length === 1) empty(cards[1]);
      });
    });

    s.step(`Spotlight: ${chosen.id}:2026`, `${chosen.id}:2026 ${chosen.name} strikes at ${PART[chosen.at]}. ${chosen.how} Main control: ${chosen.control.charAt(0).toLowerCase()}${chosen.control.slice(1)}`, () => {
      allParts.forEach((p) => p.glow(false));
      fill(cards[0], chosen);
      empty(cards[1]);
      parts[chosen.at].glow();
      s.spotlight(parts[chosen.at], badges[chosen.id], Object.values(cards[0]));
    });

    const inModel = RISKS.filter((r) => r.at === 'model');
    s.step('All ten in place', `All ten on one picture. Only ${inModel.length} of the ${RISKS.length}, ${inModel.map((r) => `${r.id}:2026`).join(' and ')}, sit in the model's answer itself; the other ${RISKS.length - inModel.length} sit in the data, code and connections around it. So most controls are ordinary code, not a better prompt.`, () => {
      s.spotlight();
      parts[chosen.at].glow(false);
      RISKS.forEach((r) => badges[r.id].set({ opacity: 1, glow: r.id === pick }));
      cards.forEach(empty);
      cards[0].frame.set({ opacity: 1, tone: 'green' });
      cards[0].title.set({ opacity: 1, tone: 'green', text: 'Controls that hold when a filter misses' });
      cards[0].how.set({ opacity: 1, text: 'Permission checks before retrieval' });
      cards[0].ctl.set({ opacity: 1, tone: 'ink', weight: 500, text: 'Least privilege and approval for tools' });
      cards[1].frame.set({ opacity: 1, tone: 'green' });
      cards[1].title.set({ opacity: 1, tone: 'green', text: 'Checks on the way out' });
      cards[1].how.set({ opacity: 1, text: 'Validate and encode every output' });
      cards[1].ctl.set({ opacity: 1, tone: 'ink', weight: 500, text: 'Rate limits, caps, signed artefacts' });
    });
  },
};
