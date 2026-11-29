// Threat modelling a RAG chatbot with one tool: draw the data flows, mark the trust boundaries,
// walk STRIDE across one boundary (chosen by the viewer), then score and rank the threats.
// Likelihood and impact are example judgements on a 1 to 5 scale; every product and ranking is computed.

const LETTERS = [
  { k: 'S', name: 'Spoofing', prop: 'authentication', def: 'Spoofing means pretending to be someone or something else' },
  { k: 'T', name: 'Tampering', prop: 'integrity', def: 'Tampering means changing data or instructions without permission' },
  { k: 'R', name: 'Repudiation', prop: 'non-repudiation: proof of who did what', def: 'Repudiation means denying an action when nothing can prove it' },
  { k: 'I', name: 'Information disclosure', prop: 'confidentiality', def: 'Information disclosure means data reaching the wrong people' },
  { k: 'D', name: 'Denial of service', prop: 'availability', def: 'Denial of service means making the system unusable for real users' },
  { k: 'E', name: 'Elevation of privilege', prop: 'authorisation', def: 'Elevation of privilege means gaining rights you were never given' },
];

// One concrete threat per STRIDE letter at each boundary. el = the diagram element it touches.
const BOUNDARIES = [
  {
    id: 'B1', label: 'B1 · customer to chat app', where: 'customer to chat app',
    threats: [
      { th: 'a stolen session cookie lets someone chat as a real customer and see their orders', fx: 'strong sign-in, short sessions, re-check identity before showing orders', L: 3, I: 4, short: 'stolen session', el: 'user' },
      { th: 'the user types instructions that override the bot\'s rules (direct injection)', fx: 'keep key rules in code; give the tool only the rights it needs', L: 5, I: 3, short: 'direct prompt injection', el: 'app' },
      { th: 'a customer says the bot promised a refund, and no record shows what it said', fx: 'log each conversation with user, time and model version', L: 3, I: 2, short: 'disputed answer', el: 'logs' },
      { th: 'the user coaxes the bot into revealing hidden instructions or other people\'s data', fx: 'no secrets in the prompt; the tool returns only this user\'s orders', L: 4, I: 4, short: 'coaxed disclosure', el: 'app' },
      { th: 'a script sends huge prompts in a loop, slowing the bot and running up the model bill', fx: 'rate limits and token budgets per user, with alerts on spend', L: 4, I: 3, short: 'token flooding', el: 'app' },
      { th: 'the user talks the bot into calling the tool with staff-only options', fx: 'the tool checks the user\'s own rights on every call', L: 3, I: 5, short: 'staff-only tool options', el: 'tool' },
    ],
  },
  {
    id: 'B2', label: 'B2 · app to model provider', where: 'app to model provider',
    threats: [
      { th: 'a changed setting sends prompts to a server pretending to be the model provider', fx: 'endpoint fixed in reviewed configuration; TLS with certificate checks', L: 1, I: 5, short: 'fake model endpoint', el: 'llm' },
      { th: 'a proxy between the app and the provider alters prompts or answers in transit', fx: 'TLS end to end, and no unreviewed proxies in the path', L: 1, I: 4, short: 'altered in transit', el: 'llm' },
      { th: 'a harmful answer is reported, but nobody can tell which model version wrote it', fx: 'log model name, version and prompt version with every call', L: 3, I: 3, short: 'unknown model version', el: 'logs' },
      { th: 'prompts carrying customer details are kept by the provider longer than agreed', fx: 'send only needed fields; contract and settings that limit retention', L: 3, I: 4, short: 'data kept by provider', el: 'llm' },
      { th: 'the provider has an outage or rate-limits you, and the chatbot stops answering', fx: 'timeouts, a fallback model and a plain "try later" message', L: 3, I: 3, short: 'provider outage', el: 'llm' },
      { th: 'the app\'s provider key has admin rights over the whole account', fx: 'a least-privilege project key, kept in a secrets manager and rotated', L: 2, I: 4, short: 'over-powered API key', el: 'app' },
    ],
  },
  {
    id: 'B3', label: 'B3 · outside documents to index', where: 'outside documents to index',
    threats: [
      { th: 'a page pretending to be the official refund policy is added to the index', fx: 'index only approved sources and record where each chunk came from', L: 3, I: 4, short: 'fake policy page', el: 'docs' },
      { th: 'hidden text in a document gives the model orders when retrieved (indirect injection)', fx: 'treat retrieved text as data and keep the tool\'s rights small', L: 4, I: 4, short: 'indirect prompt injection', el: 'index' },
      { th: 'a poisoned document is found, but nobody knows who added it or when', fx: 'record uploader, time and a hash for every document', L: 3, I: 2, short: 'unknown uploader', el: 'index' },
      { th: 'internal documents are indexed, so any customer can retrieve them', fx: 'filter retrieval by the asking user\'s permissions, inside the search', L: 3, I: 5, short: 'internal docs retrievable', el: 'index' },
      { th: 'very large or malformed files stall the indexing job, so answers go stale', fx: 'size limits, file-type checks and timeouts on every parser', L: 2, I: 2, short: 'parser overload', el: 'index' },
      { th: 'a crafted file exploits the document parser and runs code on the indexing server', fx: 'parse in a sandbox with no secrets or network; patch parsers', L: 2, I: 5, short: 'parser exploit', el: 'index' },
    ],
  },
  {
    id: 'B4', label: 'B4 · model to order tool', where: 'model to order tool',
    threats: [
      { th: 'the tool trusts a customer ID written by the model, so it can act as any customer', fx: 'take the customer ID from the signed-in session, never from the model', L: 4, I: 5, short: 'model-chosen customer ID', el: 'tool' },
      { th: 'arguments written by the model smuggle SQL into the order query', fx: 'validate arguments against a schema and use parameterised queries', L: 3, I: 5, short: 'SQL in tool arguments', el: 'db' },
      { th: 'an order is changed, and no record links the change to a conversation', fx: 'log every tool call with arguments, user, result and a trace ID', L: 3, I: 3, short: 'untraced tool call', el: 'logs' },
      { th: 'the tool returns full records, address and card digits, which end up in answers', fx: 'return only the fields the answer needs; mask the rest', L: 4, I: 4, short: 'over-broad tool result', el: 'tool' },
      { th: 'the model loops, calling the tool hundreds of times in one turn', fx: 'cap tool calls per turn and set timeouts', L: 3, I: 3, short: 'tool-call loop', el: 'tool' },
      { th: 'the tool\'s database account can write and delete, though the bot only reads', fx: 'a read-only credential limited to the orders table', L: 3, I: 5, short: 'write rights not needed', el: 'db' },
    ],
  },
];
const HIGH = 15; // the "act first" line used in the last step

export default {
  id: 'ai-threat-modeling',
  title: 'Threat modelling an AI system',
  tagline: 'Draw how data moves, mark where trust changes, and ask at each crossing what could go wrong, before anyone builds it.',

  mechanism: [
    {
      h: 'Four questions, asked early',
      p: [
        'Threat modelling is a structured way to find security problems on paper, while they are still cheap to fix. The Threat Modeling Manifesto sums it up in four questions: What are we working on? What can go wrong? What are we going to do about it? Did we do a good enough job?',
        'It is a team exercise, not a tool run. The people who know the design draw it, and everyone asks the second question out loud. The output is a list of threats, each with a decision and an owner.',
      ],
    },
    {
      h: 'Data flows and trust boundaries',
      p: [
        'The usual picture is a data flow diagram. External entities are people or systems you do not control. Processes are code that transforms data. Data stores hold data. Data flows are the arrows between them. The OWASP cheat sheet notes that flows, stores and trust boundaries are where attacks usually land.',
        'A trust boundary is a line where data passes between parts with different owners or levels of trust: the internet and your server, your server and a provider, your code and a database. An AI system adds two kinds that are easy to miss. Every place outside text enters the model\'s context (user messages, retrieved documents, tool results) is a boundary, because the model may obey that text. And every place the model\'s output becomes an action (a tool call, a query, a rendered page) is a boundary, because the output may carry an attacker\'s words.',
      ],
    },
    {
      h: 'STRIDE: six questions per crossing',
      p: [
        'STRIDE, developed at Microsoft, splits "what can go wrong?" into six kinds of threat, each breaking one security property. Spoofing breaks authentication. Tampering breaks integrity. Repudiation breaks non-repudiation, the ability to prove who did what (the OWASP cheat sheet calls this property accounting). Information disclosure breaks confidentiality. Denial of service breaks availability. Elevation of privilege breaks authorisation.',
        'You walk the letters across each flow that crosses a boundary and write down concrete threats. For AI parts, catalogues such as MITRE ATLAS and the OWASP Top 10 for LLM Applications help fill in what "tampering" or "disclosure" looks like for a model.',
      ],
      formula: 'S → authentication · T → integrity · R → non-repudiation · I → confidentiality · D → availability · E → authorisation',
    },
    {
      h: 'Rank, decide, repeat',
      p: [
        'A simple ranking multiplies likelihood by impact. The OWASP cheat sheet warns that both numbers are hard to estimate and that the product ignores the cost of fixing, so treat the scores as a team\'s written judgement that others can challenge, not a measurement.',
        'For each threat choose a response: mitigate it, eliminate it by removing the feature, transfer it (for example by contract or insurance, which does not make it less likely), or accept it. Then repeat the exercise whenever the design changes. A new tool, data source or model provider adds new crossings.',
      ],
      formula: 'risk = likelihood × impact      (each scored 1 to 5 here)',
    },
  ],

  toolsNote: 'The thinking is the work; these tools help you draw the diagram, keep it in version control, or suggest threats you might miss.',
  tools: [
    { name: 'Microsoft Threat Modeling Tool · SecureDesignStudio', kind: 'apps', note: 'The Threat Modeling Tool is a Windows desktop app: you draw a data flow diagram with trust boundaries from templates, and it generates STRIDE threats for each element and flow to triage. SecureDesignStudio is Microsoft\'s newer open-source, browser-based workspace for the same diagrams plus privacy review, and can import Threat Modeling Tool files.' },
    { name: 'OWASP Threat Dragon', kind: 'open-source app', note: 'A browser or desktop tool for drawing threat model diagrams and recording threats against each element, with STRIDE and other rule sets. Models are saved as JSON, so they can live in a repository.' },
    { name: 'OWASP pytm', kind: 'library', note: 'You describe the system as Python objects (actors, servers, data flows, boundaries). pytm draws the diagram and checks each element against a rule set to produce a threat report, so the model is reviewed like code.' },
    { name: 'MITRE ATLAS', kind: 'knowledge base', note: 'A catalogue of tactics and techniques used against AI systems, with real case studies. Used during the "what can go wrong?" step for the model, data and tool parts of the diagram.' },
    { name: 'OWASP Top 10 for LLM Applications', kind: 'checklist', note: 'The ten most common risk types for LLM applications (2026 edition as of November 2026), each with mitigations. A quick cross-check that the threat list covers the usual failures.' },
  ],

  pipeline: {
    stages: ['Design', 'Threat model', 'Build', 'Test and red-team', 'Deploy', 'Monitor', 'Revisit on change'],
    active: 1,
    note: 'Threat modelling sits right after design, before code is written. Its threat list feeds the tests and red-team cases, and it is redone whenever the design changes.',
  },

  pitfalls: [
    'Modelling only the model. In most AI applications the serious threats sit at the tools, the retrieval permissions and the logs, not inside the network weights.',
    'Forgetting that retrieved documents and tool results come from outside a trust boundary. They are untrusted input, exactly like what the user types.',
    'Doing it once. A threat model made at launch goes stale the day a new tool, data source or model provider is added.',
    'Treating likelihood × impact as a measurement. The numbers are judgements; use them to order one list and to start an argument, not to compare teams.',
    'Listing threats with no decision. Every line needs a response (mitigate, eliminate, transfer or accept) and a person who owns it.',
  ],

  takeaways: [
    'Draw the data flows, mark where trust changes, and look hardest at the crossings.',
    'In an AI system, every place outside text enters the context and every place model output becomes an action is a trust boundary.',
    'STRIDE gives six questions per crossing: spoofing, tampering, repudiation, information disclosure, denial of service, elevation of privilege.',
    'Rank by likelihood × impact, give each threat a response and an owner, and redo the model when the design changes.',
  ],

  sources: [
    { title: 'OWASP Cheat Sheet Series: Threat Modeling Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html' },
    { title: 'Microsoft Learn: Threats, Microsoft Threat Modeling Tool (the STRIDE categories)', url: 'https://learn.microsoft.com/en-us/azure/security/develop/threat-modeling-tool-threats' },
    { title: 'Threat Modeling Manifesto: the four key questions', url: 'https://www.threatmodelingmanifesto.org/' },
    { title: 'OWASP GenAI Security Project: Top 10 for LLM Applications, 2026 edition', url: 'https://genai.owasp.org/top-10-for-llm-applications-2026/' },
  ],

  build(s) {
    const pick = s.select('boundary', {
      label: 'Boundary to examine',
      options: BOUNDARIES.map((b) => ({ value: b.id, label: b.label })),
      value: 'B4',
    });
    const bi = Math.max(0, BOUNDARIES.findIndex((b) => b.id === pick));
    const B = BOUNDARIES[bi];
    const risk = (t) => t.L * t.I;
    const scored = B.threats.map((t, i) => ({ ...t, i, r: risk(t), letter: LETTERS[i] }));
    const order = scored.slice().sort((a, b) => b.r - a.r || b.I - a.I || a.i - b.i);
    const top = order[0];
    const lo = Math.min(...scored.map((t) => t.r)), hi = Math.max(...scored.map((t) => t.r));
    const all = BOUNDARIES.flatMap((b, j) => b.threats.map((t, i) => ({ ...t, b: b.id, j, i, r: risk(t) })));
    const high = all.filter((t) => t.r >= HIGH).sort((a, b) => b.r - a.r || b.I - a.I || a.j - b.j || a.i - b.i);
    const perB = BOUNDARIES.map((b) => high.filter((t) => t.b === b.id).length);
    const mine = perB[bi];

    // ---- the data flow diagram (top half)
    const fNet = s.frame({ x: 105, y: 185, w: 170, h: 290, label: 'Internet', tone: 'muted', opacity: 0 });
    const fApp = s.frame({ x: 390, y: 185, w: 340, h: 290, label: 'Your application', tone: 'muted', opacity: 0 });
    const fProv = s.frame({ x: 690, y: 105, w: 200, h: 130, label: 'Model provider', tone: 'muted', opacity: 0 });
    const fOrd = s.frame({ x: 790, y: 265, w: 380, h: 130, label: 'Orders system', tone: 'muted', opacity: 0 });
    const frames = [fNet, fApp, fProv, fOrd];

    const el = {
      user: s.box({ x: 105, y: 115, w: 136, h: 58, label: 'Customer', sub: 'web browser', tone: 'ink' }),
      docs: s.box({ x: 105, y: 265, w: 136, h: 58, label: 'Documents', sub: 'from outside', tone: 'ink' }),
      app: s.circle({ x: 300, y: 115, r: 44, label: 'Chat app', size: 15, tone: 'ink' }),
      index: s.box({ x: 300, y: 265, w: 136, h: 58, label: 'Vector index', sub: 'data store', tone: 'blue', variant: 'outline' }),
      logs: s.box({ x: 470, y: 265, w: 116, h: 58, label: 'Logs', sub: 'data store', tone: 'blue', variant: 'outline' }),
      llm: s.circle({ x: 690, y: 115, r: 44, label: 'LLM', size: 17, tone: 'violet' }),
      tool: s.circle({ x: 690, y: 270, r: 42, label: 'Order tool', size: 14, tone: 'ink' }),
      db: s.box({ x: 880, y: 270, w: 140, h: 58, label: 'Orders DB', sub: 'data store', tone: 'blue', variant: 'outline' }),
    };
    const flows = [
      s.arrow({ from: el.user, to: el.app, tone: 'blue', opacity: 0, progress: 0 }),
      s.arrow({ from: el.docs, to: el.index, tone: 'blue', opacity: 0, progress: 0 }),
      s.arrow({ from: el.index, to: el.app, tone: 'blue', label: 'chunks', opacity: 0, progress: 0 }),
      s.arrow({ from: el.app, to: el.llm, tone: 'blue', label: 'prompt, answer', opacity: 0, progress: 0 }),
      s.arrow({ from: el.app, to: el.tool, tone: 'blue', label: 'tool call', opacity: 0, progress: 0 }),
      s.arrow({ from: el.tool, to: el.db, tone: 'blue', opacity: 0, progress: 0 }),
      s.arrow({ from: el.app, to: el.logs, tone: 'blue', opacity: 0, progress: 0 }),
    ];
    const MARK = [[205, 115], [575, 115], [205, 265], [580, 226]];
    const marks = BOUNDARIES.map((b, j) => s.circle({ x: MARK[j][0], y: MARK[j][1], r: 15, label: b.id, size: 13, tone: 'amber', variant: 'solid', opacity: 0 }));

    // ---- STRIDE tracker (top right)
    const strideT = s.text({ x: 895, y: 52, text: 'STRIDE', size: 14, weight: 600, tone: 'muted', opacity: 0 });
    const GX = [840, 895, 950], GY = [98, 148];
    const dots = LETTERS.map((l, i) => s.circle({ x: GX[i % 3], y: GY[Math.floor(i / 3)], r: 20, label: l.k, size: 18, tone: 'muted', opacity: 0 }));

    // ---- bottom half: four questions, the threat card, the rankings
    const QX = [135, 375, 615, 855];
    const qs = [
      ['What are we working on?', 'the diagram', 'ink'],
      ['What can go wrong?', 'STRIDE', 'amber'],
      ['What will we do about it?', 'defences', 'green'],
      ['Did we do a good job?', 'review, repeat', 'ink'],
    ].map(([label, sub, tone], i) => s.box({ x: QX[i], y: 440, w: 224, h: 64, label, sub, tone, size: 15, opacity: 0 }));
    const letter = s.circle({ x: 72, y: 450, r: 40, label: 'S', size: 34, tone: 'amber', variant: 'solid', opacity: 0 });
    const cTitle = s.text({ x: 132, y: 386, anchor: 'start', text: '', size: 19, weight: 600, opacity: 0 });
    const cProp = s.text({ x: 132, y: 413, anchor: 'start', text: '', size: 14, tone: 'muted', opacity: 0 });
    const cThreat = s.text({ x: 132, y: 452, anchor: 'start', text: '', size: 15, tone: 'rose', opacity: 0 });
    const cFix = s.text({ x: 132, y: 486, anchor: 'start', text: '', size: 15, tone: 'green', opacity: 0 });
    const cScore = s.text({ x: 132, y: 520, anchor: 'start', text: '', size: 15, mono: true, opacity: 0 });
    const card = [letter, cTitle, cProp, cThreat, cFix, cScore];
    const bars = s.bars({ x: 500, y: 452, w: 940, h: 196, horizontal: true, labelW: 330, max: 25, digits: 0, tone: 'rose', hlTone: 'amber', values: scored.map(() => 0), labels: scored.map(() => ''), title: '', opacity: 0 });

    const focus = (j) => marks.forEach((m, k) => m.set({ opacity: 1, glow: k === j, dim: j >= 0 && k !== j }));
    const glowOnly = (key) => Object.entries(el).forEach(([k, e]) => e.glow(k === key));

    s.step('A chatbot to protect', 'A shop\'s support chatbot answers from its help documents and can look up a customer\'s orders with one tool. Threat modelling means drawing a system like this and asking what could go wrong, before an attacker does.', () => {
      el.app.glow();
    });

    s.step('Draw the data flows', 'A data flow diagram shows how data moves. Rectangles are people or systems outside your control, circles are processes, outlined boxes store data, and arrows are data flowing between them.', () => {
      el.app.glow(false);
      flows.forEach((f) => f.set({ opacity: 1, progress: 1 }));
    });

    s.step('Mark the trust boundaries', 'A trust boundary is where data passes between parts with different owners or trust. This system has four, B1 to B4. Attacks arrive by crossing one, so that is where we look.', () => {
      frames.forEach((f) => f.show());
      focus(-1);
    });

    s.step('Four questions', 'Every threat model answers four questions. STRIDE, developed at Microsoft, splits the second one, "what can go wrong?", into six kinds of threat, one for each letter.', () => {
      qs.forEach((q) => q.show());
      qs[1].glow();
      strideT.show();
      dots.forEach((d) => d.show());
    });

    LETTERS.forEach((l, i) => {
      const t = scored[i];
      s.step(`${l.name} at ${B.id}`, `${l.def}. At ${B.id}, ${B.where}: ${t.th}. Defence: ${t.fx}.`, () => {
        if (i === 0) qs.forEach((q) => q.hide());
        focus(bi);
        glowOnly(t.el);
        dots.forEach((d, k) => d.set({ tone: k <= i ? 'amber' : 'muted', variant: k === i ? 'solid' : 'soft', glow: k === i }));
        letter.set({ opacity: 1, label: l.k });
        cTitle.set({ opacity: 1, text: `${l.name} at ${B.id}` });
        cProp.set({ opacity: 1, text: `breaks ${l.prop}` });
        cThreat.set({ opacity: 1, text: `Threat: ${t.th}` });
        cFix.set({ opacity: 1, text: `Defence: ${t.fx}` });
        cScore.set({ opacity: 1, text: `likelihood ${t.L} × impact ${t.I} = risk ${t.r}` });
      });
    });

    s.step('Score each threat', `Each threat gets a likelihood and an impact from 1 to 5, and risk is their product. At ${B.id} the six risks run from ${lo} to ${hi} out of 25. The scores are a team's judgement, written down so others can challenge them.`, () => {
      glowOnly(null);
      dots.forEach((d) => d.set({ glow: false, variant: 'soft' }));
      card.forEach((c) => c.hide());
      bars.set({ opacity: 1, title: `risk at ${B.id} = likelihood × impact, in STRIDE order`, labels: scored.map((t) => `${t.letter.k} · ${t.short}`), values: scored.map((t) => t.r), hl: -1 });
    });

    s.step('Rank the risks', `Sorted, the biggest risk at ${B.id} is "${top.short}": ${top.L} × ${top.I} = ${top.r}. Work from the top down, and choose for each one: mitigate it, remove the feature, transfer it by contract, or accept it.`, () => {
      bars.set({ title: `ranked risks at ${B.id}`, labels: order.map((t) => `${t.letter.k} · ${t.short}`), values: order.map((t) => t.r), hl: 0 });
      glowOnly(top.el);
    });

    const counts = BOUNDARIES.map((b, j) => `${b.id} ${perB[j]}`).join(', ');
    s.step('All four boundaries', `Across all 24 threats, ${high.length} score ${HIGH} or more (${counts}). ${mine ? `${mine} of them sit at ${B.id}.` : `None sits at ${B.id}.`} Redo the model when the design changes: a new tool or source adds a new crossing.`, () => {
      bars.set({
        title: `every threat scoring ${HIGH} or more, all boundaries`,
        labels: high.map((t) => `${t.b} ${LETTERS[t.i].k} · ${t.short}`),
        values: high.map((t) => t.r),
        hl: high.map((t, k) => k).filter((k) => high[k].b === B.id),
      });
      glowOnly(null);
      marks.forEach((m, k) => m.set({ dim: perB[k] === 0, glow: perB[k] > 0 }));
    });
  },
};
