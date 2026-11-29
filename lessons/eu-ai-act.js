// The EU AI Act: one use case walks a three-question decision path into one of four tiers,
// and the obligations for the chosen role light up. Then general-purpose models, fines and
// the application timeline. Dates and amounts were checked against the consolidated text of
// Regulation (EU) 2024/1689 as amended by Regulation (EU) 2026/1744 (state: November 2026).
const AS_OF = Date.UTC(2026, 10, 29);      // the day this lesson was written
const TURNOVER = 2000;                     // example company: EUR 2,000 million worldwide annual turnover

const TIERS = [
  { name: 'Prohibited', sub: 'Art. 5', tone: 'rose', w: 150, since: 'since 2 February 2025' },
  { name: 'High-risk', sub: 'Art. 6 · Annex I and III', tone: 'amber', w: 190, since: 'from 2 December 2027 for Annex III uses' },
  { name: 'Transparency', sub: 'Art. 50', tone: 'blue', w: 230, since: 'since 2 August 2026' },
  { name: 'Minimal risk', sub: 'no specific duties', tone: 'green', w: 270, since: 'AI literacy since 2 February 2025' },
];

const CASES = {
  spam: {
    label: 'Email spam filter', noun: 'spam filter', sub: 'sorts incoming mail into folders', tier: 3,
    a: ['A spam filter is none of these, so the answer is no.', 'A spam filter is neither, so the answer is no.', 'A spam filter does neither, so the answer is no.'],
    why: 'It answered no three times. Most AI systems end here, with no obligations specific to their tier.',
  },
  chatbot: {
    label: 'Customer chatbot', noun: 'customer chatbot', sub: 'answers shoppers on a website', tier: 2,
    a: ['A shop chatbot is none of these, so the answer is no.', 'Answering shoppers is neither, so the answer is no.', 'A chatbot talks to people directly, so the answer is yes.'],
    why: 'It is not banned and not high-risk, but people must be able to tell that they are talking to a machine.',
  },
  cv: {
    label: 'CV-screening tool', noun: 'CV-screening tool', sub: 'ranks job applicants for an employer', tier: 1,
    a: ['Ranking applicants is none of these, so the answer is no.', 'Annex III, point 4, lists tools that filter job applications and evaluate candidates. The answer is yes.', ''],
    why: 'Hiring decides who gets a livelihood, so Annex III lists it. Most of the obligations in the Act attach to this tier.',
  },
  social: {
    label: 'Social scoring system', noun: 'social scoring system', sub: 'rates people by their behaviour', tier: 0,
    a: ['Scoring people on their social behaviour in ways that lead to unjustified bad treatment is on the list. The answer is yes.', '', ''],
    why: 'The Act treats the risk as unacceptable. There is no compliance route: the practice is not allowed at all.',
  },
};

const OBLIGATIONS = {
  0: { any: ['Art. 5   not allowed in the EU:', '         no sale, no service, no use', 'Art. 99  fine up to EUR 35 million', '         or 7 % of turnover'] },
  1: {
    provider: ['Art. 9   risk management system', 'Art. 10  data governance', 'Art. 11  technical documentation', 'Art. 12  automatic logging', 'Art. 13  instructions for deployers', 'Art. 14  human oversight by design', 'Art. 15  accuracy and cybersecurity', 'Art. 17  quality management system', 'Art. 43  conformity assessment', 'Art. 48  CE marking', 'Art. 49  registration in EU database'],
    deployer: ['Art. 26  follow the instructions', 'Art. 26  assign trained overseers', 'Art. 26  check your input data', 'Art. 26  monitor, report incidents', 'Art. 26  keep logs 6 months or more', 'Art. 26  inform affected workers', 'Art. 27  rights impact assessment:', '         certain deployers only', 'Art. 4   AI literacy of staff'],
  },
  2: {
    provider: ['Art. 50(1)  tell people they are', '            talking to a machine', 'Art. 50(2)  mark generated content', '            as machine-made', 'Art. 4      AI literacy of staff'],
    deployer: ['Art. 50(3)  say so if it reads', '            emotions or biometrics', 'Art. 50(4)  label deep fakes', 'Art. 4      AI literacy of staff'],
  },
  3: { any: ['No duties specific to this tier.', 'Art. 4   AI literacy of staff', 'Art. 95  voluntary codes of conduct'] },
};

const DUTY_TEXT = {
  0: { any: 'Nobody may place this system on the EU market, put it into service or use it. The role makes no difference. Breaking a ban carries the highest fines in the Act.' },
  1: {
    provider: 'A provider of a high-risk system must build in risk management, data governance, documentation, logging, human oversight and security, run a quality system, pass a conformity assessment, affix the CE marking and register the system before sale.',
    deployer: 'A deployer of a high-risk system must use it as instructed, put trained people in charge, monitor it, keep its logs for at least six months and tell workers. Some deployers, such as public bodies, must first assess the impact on fundamental rights.',
  },
  2: {
    provider: 'The provider must design the system so that people are told they are talking to an AI, unless that is obvious. If it generates text, images, audio or video, the output must also carry a machine-readable mark that it is artificial.',
    deployer: 'For a chatbot the notice duty sits with the provider. A deployer has its own Article 50 duties in specific cases: telling people when emotion recognition or biometric categorisation is used on them, and labelling deep fakes.',
  },
  3: { any: 'No tier-specific duties apply. Providers and deployers of any AI system must still take measures to support AI literacy among their staff (Article 4), and may sign up to voluntary codes of conduct.' },
};

// Application dates in Article 113 as amended. [year, month, day, label, above the axis?]
const MILESTONES = [
  [2024, 8, 1, '1 Aug 2024\nin force', true],
  [2025, 2, 2, '2 Feb 2025\nbans (Art. 5)\nAI literacy (Art. 4)', false],
  [2025, 8, 2, '2 Aug 2025\nGPAI models\ngovernance, penalties', true],
  [2026, 8, 2, '2 Aug 2026\ngeneral application\ntransparency (Art. 50)', false],
  [2026, 12, 2, '2 Dec 2026\ntwo new bans, and\nolder generators must\nmark their output', true],
  [2027, 12, 2, '2 Dec 2027\nhigh-risk uses\n(Annex III)', false],
  [2028, 8, 2, '2 Aug 2028\nhigh-risk products\n(Annex I)', true],
];

// Article 99(3) to (5): fixed ceiling in EUR million, and share of worldwide annual turnover in %.
const FINES = [
  { what: 'banned practice (Art. 5)', fixed: 35, pct: 7 },
  { what: 'most other duties', fixed: 15, pct: 3 },
  { what: 'wrong information', fixed: 7.5, pct: 1 },
];

export default {
  id: 'eu-ai-act',
  title: 'The EU AI Act',
  tagline: 'One law, four risk tiers: classify what the AI system is used for, find your role, then read off what you must do and by when.',

  mechanism: [
    {
      h: 'What the Act is, and who it applies to',
      p: [
        'The AI Act is Regulation (EU) 2024/1689. A regulation applies directly in every EU member state, with no national law needed in between. It is built like EU product safety law: it sets requirements for AI systems before they are sold or used, and the strictness depends on the risk of the use, not on the technique inside.',
        'It applies to anyone who places an AI system on the EU market or puts it into service there, wherever that company is based, to organisations in the EU that use AI systems in their work, and to providers and users outside the EU when the output is used in the EU. It does not cover purely personal use, systems used only for military or national security purposes, or research before a system is released. This lesson is an overview for learning, not legal advice.',
      ],
    },
    {
      h: 'Four tiers, three questions',
      p: [
        'Is the practice banned? Article 5 lists them: harmful manipulation, exploiting vulnerable people, social scoring, predicting crime from profiling alone, untargeted scraping of faces, emotion recognition at work and in schools, some biometric categorisation and, with narrow exceptions, live face recognition by police in public places. A 2026 amendment added AI that generates sexual images of real people without consent and child sexual abuse material.',
        'Is it high-risk? Article 6 gives two routes. Either the system is a safety component of a product that EU law already requires a third party to assess, such as toys, lifts or medical devices (Annex I). Or its use is on the Annex III list: biometrics, critical infrastructure, education, employment, access to essential services such as credit scoring and life or health insurance pricing, law enforcement, migration, and justice and elections. A listed system that only does a narrow procedural or preparatory task can be exempt, but never one that profiles people.',
        'Does it talk to people or generate content? Then Article 50 requires transparency. Everything else is minimal risk. The tiers add up: a high-risk system that chats with people must meet both sets of rules.',
      ],
    },
    {
      h: 'Roles decide the obligations',
      p: [
        'The provider develops the system, or has it developed, and places it on the market under its own name. For a high-risk system the provider carries the heavy list: a risk management system (Article 9), data governance (10), technical documentation (11), logging (12), instructions for deployers (13), human oversight by design (14), accuracy, robustness and cybersecurity (15), a quality management system (17), a conformity assessment, the CE marking and registration in an EU database.',
        'The deployer uses the system under its own authority. Article 26 requires it to follow the instructions, assign competent people to oversee the system, monitor it, keep logs for at least six months and inform workers. Public bodies, private providers of public services, and deployers of credit scoring or life and health insurance pricing systems must first carry out a fundamental rights impact assessment (Article 27). Importers and distributors must check that the provider did its part. Anyone who rebrands a high-risk system, changes it substantially or gives it a high-risk purpose becomes its provider.',
        'Two rules sit outside the tiers. Article 4 asks all providers and deployers to take measures to support the AI literacy of their staff. Chapter V (Articles 51 to 55) puts duties on the makers of general-purpose AI models: documentation, information for downstream builders, a copyright policy and a public summary of training content, plus evaluation, risk mitigation, incident reporting and cybersecurity for models with systemic risk, which is presumed above 10²⁵ floating-point operations of training compute.',
      ],
    },
    {
      h: 'Enforcement and the timeline, as of November 2026',
      p: [
        'National market surveillance authorities enforce the Act for most AI systems. The AI Office inside the European Commission supervises general-purpose models and, since the 2026 amendment (Articles 75 and 75a to 75c), with some exceptions, AI systems built on a provider\'s own general-purpose model and AI systems in very large online platforms. Article 99 caps fines at EUR 35 million or 7 % of worldwide annual turnover for banned practices, EUR 15 million or 3 % for most other breaches, and EUR 7.5 million or 1 % for giving authorities wrong information. The higher figure applies, except for small and medium-sized firms, where the lower one does.',
        'The Act entered into force on 1 August 2024 and applies in stages: bans and AI literacy from 2 February 2025, general-purpose model rules from 2 August 2025, and general application including Article 50 from 2 August 2026. The high-risk dates were changed by an adopted amending law, Regulation (EU) 2026/1744 of 8 July 2026, known as the Digital Omnibus on AI, in force since 27 July 2026. High-risk rules now apply from 2 December 2027 for Annex III uses and from 2 August 2028 for Annex I products, instead of August 2026 and August 2027. The two new bans apply from 2 December 2026.',
      ],
    },
  ],

  toolsNote: 'Classification is done by people reading the text. These are the official texts and helpers practitioners use, and what each one does.',
  tools: [
    { name: 'EUR-Lex consolidated text', kind: 'official text', note: 'The Publications Office merges the original Act and its amendments into one readable version, dated 27 July 2026 at the time of writing. Only the Official Journal versions are legally binding, so cite those.' },
    { name: 'AI Act Explorer', kind: 'official tool', note: 'Part of the Commission\'s AI Act Service Desk site. It lets you browse the chapters, articles, annexes and recitals of the Act side by side.' },
    { name: 'AI Act Compliance Checker', kind: 'official tool', note: 'A questionnaire on the same site that walks through the classification questions and shows which requirements may apply to an AI system or general-purpose model. It guides; it does not decide.' },
    { name: 'AI Act Service Desk', kind: 'official helpdesk', note: 'A channel for sending questions about the Act, answered by staff working with the EU AI Office.' },
    { name: 'General-Purpose AI Code of Practice', kind: 'voluntary code', note: 'Published on 10 July 2025 with chapters on transparency, copyright, and safety and security. Model providers who sign it can use it to show they meet Articles 53 and 55.' },
    { name: 'EU database for high-risk AI systems', kind: 'public register', note: 'Set up under Article 71. Providers register Annex III high-risk systems there before placing them on the market, and public-sector deployers register their use.' },
    { name: 'ISO/IEC 42001 and the NIST AI RMF', kind: 'management frameworks', note: 'Neither proves compliance with the Act, but both give the structure, a risk register with owners, controls and evidence, that Articles 9 and 17 expect a provider to have.' },
  ],

  pipeline: {
    stages: ['List your AI systems', 'Classify the use', 'Identify your role', 'Read off obligations', 'Build the evidence', 'Assess conformity', 'Monitor and report'],
    active: 1,
    note: 'Everything downstream depends on the classification. A wrong tier means either months of unnecessary work or an unlawful product.',
  },

  pitfalls: [
    'Classifying the model instead of the use. The same language model is minimal risk in a spam filter and high-risk when it ranks job applicants.',
    'Assuming a deployer has no duties. Using a high-risk system brings obligations under Article 26, and changing its purpose or rebranding it can make you the provider.',
    'Working from the 2024 dates. Regulation (EU) 2026/1744 moved the high-risk dates to 2 December 2027 and 2 August 2028. Check the consolidated text, because later amendments are possible.',
    'Treating the tiers as exclusive. A high-risk system that talks to people must also meet the transparency rules in Article 50.',
    'Reading the fine as a fixed sum. It is the higher of a sum and a share of worldwide turnover, so for a large group the percentage is the real ceiling.',
  ],

  takeaways: [
    'The AI Act regulates uses: prohibited, high-risk, transparency and minimal risk, decided by Articles 5, 6 and 50.',
    'Obligations follow the role. Providers of high-risk systems carry Articles 9 to 17 plus conformity assessment and registration; deployers carry Article 26.',
    'General-purpose AI models have their own chapter, with extra duties for models with systemic risk.',
    'As of November 2026, the original bans, AI literacy, general-purpose model rules and transparency apply. Two new bans start on 2 December 2026, high-risk rules on 2 December 2027 and 2 August 2028.',
  ],

  sources: [
    { title: 'Regulation (EU) 2024/1689 (Artificial Intelligence Act), consolidated version of 27 July 2026, EUR-Lex', url: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02024R1689-20260727' },
    { title: 'Regulation (EU) 2026/1744 (Digital Omnibus on AI), Official Journal, 24 July 2026', url: 'https://eur-lex.europa.eu/eli/reg/2026/1744/oj/eng' },
    { title: 'European Commission, "AI Act": regulatory framework and application timeline', url: 'https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai' },
    { title: 'European Commission, AI Act Service Desk (Explorer and Compliance Checker)', url: 'https://ai-act-service-desk.ec.europa.eu/en' },
    { title: 'European Commission, "The General-Purpose AI Code of Practice"', url: 'https://digital-strategy.ec.europa.eu/en/policies/contents-code-gpai' },
  ],

  build(s) {
    const { u } = s;
    const which = s.select('use', {
      label: 'AI system',
      options: [
        { value: 'spam', label: 'Email spam filter' },
        { value: 'chatbot', label: 'Customer chatbot' },
        { value: 'cv', label: 'CV-screening tool' },
        { value: 'social', label: 'Social scoring system' },
      ],
      value: 'cv',
    });
    const role = s.select('role', { label: 'Your role', options: [{ value: 'provider', label: 'Provider: builds and sells it' }, { value: 'deployer', label: 'Deployer: uses it at work' }], value: 'provider' });
    const cs = CASES[which];
    const ti = cs.tier;
    const tier = TIERS[ti];
    const duties = OBLIGATIONS[ti].any || OBLIGATIONS[ti][role];
    const dutyText = (DUTY_TEXT[ti].any || DUTY_TEXT[ti][role]);
    const caps = FINES.map((f) => Math.max(f.fixed, (f.pct / 100) * TURNOVER));
    const fineRow = ti === 0 ? 0 : ti === 3 ? -1 : 1;
    const name = cs.noun;

    // ---- main view: decision path (left), tiers (centre), roles and duties (right)
    const useBox = s.box({ x: 170, y: 56, w: 300, h: 64, label: cs.label, sub: cs.sub, tone: 'amber', size: 18 });
    const Q = [
      ['Banned practice?', 'Art. 5: for example social scoring'],
      ['High-risk use?', 'Art. 6: Annex I product or Annex III use'],
      ['Talks to people or makes content?', 'Art. 50: chatbots, generated media'],
    ].map(([label, sub], i) => s.box({ x: 170, y: 160 + i * 110, w: 300, h: 70, label, sub, tone: 'ink', opacity: 0 }));
    const none = s.box({ x: 170, y: 480, w: 200, h: 44, label: 'No to all three', tone: 'muted', size: 15, opacity: 0 });
    const tiers = TIERS.map((t, i) => s.box({ x: 500, y: [160, 270, 380, 480][i], w: t.w, h: 70, label: t.name, sub: t.sub, tone: t.tone, size: 17, opacity: 0 }));
    const down = [
      s.arrow({ from: useBox, to: Q[0], opacity: 0, progress: 0 }),
      s.arrow({ from: Q[0], to: Q[1], label: 'no', opacity: 0, progress: 0 }),
      s.arrow({ from: Q[1], to: Q[2], label: 'no', opacity: 0, progress: 0 }),
      s.arrow({ from: Q[2], to: none, label: 'no', opacity: 0, progress: 0 }),
    ];
    const yes = [0, 1, 2].map((i) => s.arrow({ from: Q[i], to: tiers[i], label: 'yes', opacity: 0, progress: 0 }));
    yes.push(s.arrow({ from: none, to: tiers[3], opacity: 0, progress: 0 }));
    const intro = s.text({ x: 660, y: 280, text: 'The Act regulates what a system is used for,\nnot the technique inside it.', size: 21, tone: 'muted' });
    const roles = [
      ['Provider', 'builds or brands it', 'provider'],
      ['Deployer', 'uses it at work', 'deployer'],
      ['Importer', 'imports it to the EU', ''],
      ['Distributor', 'passes it on', ''],
    ].map(([label, sub, id], i) => s.box({ x: 747 + (i % 2) * 158, y: 48 + Math.floor(i / 2) * 60, w: 150, h: 52, label, sub, tone: id === role ? 'violet' : 'muted', size: 15, opacity: 0 }));
    const duty = s.code({ x: 826, y: 330, w: 308, size: 13, title: `${tier.name.toLowerCase()} · ${OBLIGATIONS[ti].any ? 'any role' : role}`, lines: duties, opacity: 0 });
    const main = [useBox, ...Q, none, ...tiers, ...down, ...yes, ...roles, duty];

    // ---- general-purpose AI models
    const gTitle = s.text({ x: 500, y: 52, text: 'General-purpose AI models · Chapter V, Articles 51 to 55 · rules for the model maker', size: 17, weight: 600, opacity: 0 });
    const gA = s.frame({ x: 255, y: 296, w: 470, h: 400, label: 'every general-purpose model · Art. 53', tone: 'violet', opacity: 0 });
    const gB = s.frame({ x: 745, y: 296, w: 470, h: 400, label: 'models with systemic risk · Art. 55, in addition', tone: 'rose', opacity: 0 });
    const gAll = [
      ['Technical documentation', 'kept ready for the AI Office and authorities'],
      ['Information for downstream builders', 'so they can meet their own obligations'],
      ['Copyright policy', 'respect opt-outs under EU copyright law'],
      ['Summary of training content', 'made public, on the AI Office template'],
    ].map(([label, sub], i) => s.box({ x: 255, y: 172 + i * 84, w: 420, h: 66, label, sub, tone: 'violet', opacity: 0 }));
    const gSys = [
      ['Model evaluation', 'including adversarial testing'],
      ['Assess and mitigate systemic risks', 'at the level of the whole Union'],
      ['Report serious incidents', 'to the AI Office, without undue delay'],
      ['Cybersecurity', 'for the model and its infrastructure'],
    ].map(([label, sub], i) => s.box({ x: 745, y: 172 + i * 84, w: 420, h: 66, label, sub, tone: 'rose', opacity: 0 }));
    const gNote = s.text({ x: 500, y: 526, text: 'Systemic risk is presumed when training used more than 10²⁵ floating-point operations (Art. 51).', size: 15, tone: 'muted', opacity: 0 });
    const gpai = [gTitle, gA, gB, ...gAll, ...gSys, gNote];

    // ---- penalties
    const fineBars = s.bars({ x: 500, y: 210, w: 860, h: 280, horizontal: true, labels: FINES.map((f) => `${f.what} · EUR ${f.fixed} m or ${f.pct} %`), values: caps.map(() => 0), max: Math.max(...caps) * 1.1, digits: 0, labelW: 330, tone: 'rose', hl: fineRow, hlTone: 'amber', title: `maximum fine for a company with EUR ${TURNOVER / 1000} billion worldwide turnover, in EUR million (Art. 99)`, opacity: 0 });
    const fineCalc = s.text({ x: 500, y: 410, text: `${FINES[0].pct} % of EUR ${TURNOVER} million is EUR ${(FINES[0].pct / 100) * TURNOVER} million. That is more than EUR ${FINES[0].fixed} million,\nso EUR ${caps[0]} million is the ceiling for this company.`, size: 17, weight: 600, opacity: 0 });
    const fineNote = s.text({ x: 500, y: 492, text: 'The higher figure is the ceiling. For small and medium-sized firms it is the lower one.\nNational authorities set most fines. The Commission fines general-purpose model makers (Art. 101)\nand, since 2026, providers of AI systems its AI Office supervises directly (Art. 75c).', size: 15, tone: 'muted', opacity: 0 });
    const fines = [fineBars, fineCalc, fineNote];

    // ---- timeline
    const X0 = 80, X1 = 900, M0 = 2024 * 12 + 8, M1 = 2028 * 12 + 8;
    const tx = (y, m) => X0 + ((y * 12 + m - M0) / (M1 - M0)) * (X1 - X0);
    const AX = 296;
    const tTitle = s.text({ x: 500, y: 48, text: 'When the AI Act applies · Article 113 as amended · state: November 2026', size: 17, weight: 600, opacity: 0 });
    const axis = s.arrow({ from: { x: 40, y: AX }, to: { x: 960, y: AX }, head: false, width: 3, tone: 'muted', opacity: 0, gap: 0 });
    const dots = MILESTONES.map(([y, m, d]) => s.circle({ x: tx(y, m), y: AX, r: 10, variant: 'solid', tone: Date.UTC(y, m - 1, d) <= AS_OF ? 'green' : 'amber', opacity: 0 }));
    const labels = MILESTONES.map(([y, m, d, text, up]) => s.text({ x: tx(y, m), y: up ? 184 : 380, text, size: 14, tone: Date.UTC(y, m - 1, d) <= AS_OF ? 'ink' : 'amber', opacity: 0 }));
    const oldAnnexI = s.circle({ x: tx(2027, 8), y: AX, r: 7, variant: 'outline', tone: 'muted', opacity: 0 });
    const move1 = s.arrow({ from: { x: tx(2026, 8), y: AX - 14 }, to: { x: tx(2027, 12), y: AX - 14 }, bend: -44, dashed: true, tone: 'amber', label: 'was 2 Aug 2026', opacity: 0, progress: 0, gap: 0 });
    const move2 = s.arrow({ from: { x: tx(2027, 8), y: AX - 12 }, to: { x: tx(2028, 8), y: AX - 14 }, bend: -44, dashed: true, tone: 'amber', label: 'was 2 Aug 2027', opacity: 0, progress: 0, gap: 0 });
    const tNote = s.text({ x: 500, y: 492, text: 'High-risk dates moved by Regulation (EU) 2026/1744 (Digital Omnibus on AI), in force 27 July 2026.\nGreen: applies already. Amber: still to come. Check the consolidated text for later changes.', size: 15, tone: 'muted', opacity: 0 });
    const timeline = [tTitle, axis, ...dots, ...labels, oldAnnexI, move1, move2, tNote];

    // which question decides this case, and helpers to draw the path up to question q
    const drawPath = (q) => {
      down.forEach((a, i) => { if (i <= Math.min(q, ti)) a.set({ opacity: 1, progress: 1, tone: 'amber' }); });
      if (q >= ti) yes[ti].set({ opacity: 1, progress: 1, tone: 'amber' });
      if (q >= ti && ti === 3) none.show();
    };
    const decided = 'Already decided at an earlier question. A system that got this far would be asked: ';

    s.step('One system, one use', `The AI Act, Regulation (EU) 2024/1689, regulates what an AI system is used for, not the technique inside it. Follow one system through the law: a ${name} that ${cs.sub}.`, () => {
      useBox.glow();
    });

    s.step('Four tiers of risk', 'The Act sorts uses into four tiers. A few practices are banned outright. High-risk systems carry most of the obligations. Some systems only have to be transparent. Everything else, which is most AI, has no specific duties.', () => {
      useBox.glow(false);
      intro.set({ x: 825, y: 300, text: 'Narrow at the top:\nfew uses are banned.\nWide at the bottom:\nmost AI is minimal risk.', size: 18 });
      s.show(tiers);
    });

    s.step('Is it a banned practice?', `Article 5 lists banned practices, such as manipulation that causes harm, social scoring and untargeted scraping of faces. ${cs.a[0]}`, () => {
      Q[0].show().glow();
      drawPath(0);
    });

    s.step('Is it high-risk?', ti < 1
      ? `${decided}is it a safety part of a regulated product (Annex I), or is its use on the Annex III list, such as hiring, credit scoring or education?`
      : `Article 6 makes a system high-risk in two ways: it is a safety part of a regulated product (Annex I), or its use is on the Annex III list. ${cs.a[1]}`, () => {
      Q[0].glow(false);
      Q[1].show().glow();
      Q[1].dim(ti < 1);
      drawPath(1);
    });

    s.step('Does it need transparency?', ti < 2
      ? `${decided}does it talk to people or generate content? The tiers add up: a high-risk system that chats with people must meet Article 50 as well.`
      : `Article 50 covers systems that interact with people directly, or that generate text, images, audio or video. ${cs.a[2]}`, () => {
      Q[1].glow(false);
      Q[2].show().glow();
      Q[2].dim(ti < 2);
      drawPath(2);
    });

    s.step(`Tier: ${tier.name.toLowerCase()}`, `The ${name} lands in the ${tier.name.toLowerCase()} tier. ${cs.why}`, () => {
      Q[2].glow(false);
      drawPath(3);
      tiers.forEach((t, i) => t.dim(i !== ti));
      tiers[ti].glow().pulse();
      intro.set({ text: `${tier.name}\n${tier.since.replace(' for ', '\nfor ')}`, tone: tier.tone });
    });

    s.step('Who are you?', 'Duties depend on your role. The provider develops the system, or has it developed, and sells it under its own name. The deployer uses it in its work. Importers bring a system into the EU and distributors pass it on.', () => {
      intro.hide();
      s.show(roles);
      roles[role === 'provider' ? 0 : 1].glow();
    });

    s.step('What this role must do', dutyText, () => {
      duty.show().pulse();
    });

    s.step('General-purpose AI models', 'Separate rules apply to the makers of general-purpose AI models, such as large language models. All of them must document the model, inform downstream builders, respect copyright and publish a training summary. The most capable have four extra duties.', () => {
      s.hide(main);
      s.show(gpai);
    });

    s.step('Penalties', `Fines are capped at a fixed sum or a share of worldwide annual turnover, whichever is higher. For a company with EUR ${TURNOVER / 1000} billion turnover a banned practice can cost up to EUR ${caps[0]} million.${fineRow === 1 ? ` Breaking the duties shown for the ${name}: up to EUR ${caps[1]} million.` : ''}`, () => {
      s.hide(gpai);
      fineBars.set({ opacity: 1, values: caps });
      s.show(fineCalc, fineNote);
    });

    s.step('When it applies', 'The Act entered into force on 1 August 2024 and applies in stages. In 2026 an adopted amending law, Regulation (EU) 2026/1744, moved the high-risk dates to 2 December 2027 for Annex III uses and 2 August 2028 for Annex I products.', () => {
      s.hide(fines);
      s.show(tTitle, dots, labels, oldAnnexI, tNote);
      axis.set({ opacity: 1 });
      move1.set({ opacity: 1, progress: 1 });
      move2.set({ opacity: 1, progress: 1 });
    });

    s.step('Classify, then act', `A ${name} is in the ${tier.name.toLowerCase()} tier (${tier.since}), and the panel lists what a ${OBLIGATIONS[ti].any ? 'provider or deployer' : role} must do. The method never changes: classify the use, find your role, read off duties and dates. An overview, not legal advice.`, () => {
      s.hide(timeline);
      s.show(useBox, Q, tiers, roles, duty);
      drawPath(3);
      Q.forEach((q, i) => q.dim(i > ti));
      tiers.forEach((t, i) => t.dim(i !== ti));
      tiers[ti].glow();
    });
    void u;
  },
};
