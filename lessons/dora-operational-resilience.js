// DORA on one concrete case: a bank scores payments for fraud with an AI model hosted by a
// cloud provider. The dependency is mapped, the service fails, the incident is classified with
// the real thresholds, the reporting clocks are computed, then testing, the register and exit.
// Thresholds: Commission Delegated Regulation (EU) 2024/1772, Articles 8 and 9.
// Time limits: Commission Delegated Regulation (EU) 2025/301, Article 5.
const T_CLIENTS = 10;        // more than 10 % of the clients using the affected service
const T_DOWNTIME = 2;        // more than 2 hours of downtime for a service behind a critical function
const T_STATES = 2;          // impact in 2 or more member states
const T_COST = 100000;       // costs and losses above EUR 100,000
const NEEDED = 2;            // thresholds that must be met, once a critical service is affected
const INITIAL_H = 4;         // initial notification: within 4 hours of classifying the incident as major
const INITIAL_MAX_H = 24;    // and no later than 24 hours after becoming aware of it (Art. 5(1)(a));
                             // if classified as major only after 24 hours, 4 hours from classification (Art. 5(2))
const INTERMEDIATE_H = 72;   // intermediate report: within 72 hours of the initial notification
const CLASSIFY_AFTER = 1;    // in this example the bank classifies the incident 1 hour after noticing
const STATES = 1;            // facts of the example that the sliders do not change
const COST = 40000;

export default {
  id: 'dora-operational-resilience',
  title: 'DORA: digital operational resilience',
  tagline: 'The EU rulebook that makes financial firms prove they can survive an IT failure, including one at the cloud or AI provider they depend on.',

  mechanism: [
    {
      h: 'What DORA is for, and who it covers',
      p: [
        'Finance runs on software, and much of that software is run by someone else. DORA, the Digital Operational Resilience Act, is Regulation (EU) 2022/2554. It has applied since 17 January 2025, directly in every EU member state. Its aim is that a financial firm can withstand, respond to and recover from disruption of its information and communication technology (ICT).',
        'It covers about twenty kinds of financial entity: banks, payment and electronic money institutions, investment firms, crypto-asset service providers, insurers, trading venues and others. It also reaches their ICT third-party service providers, meaning any company that supplies digital or data services on an ongoing basis. The rules scale with size and risk, and the smallest firms get a simplified regime. This lesson is an overview for learning, not legal advice, and describes the rules as of November 2026.',
      ],
    },
    {
      h: 'Five pillars',
      p: [
        'ICT risk management (Articles 5 to 16): the management body is responsible for a framework that identifies the functions and the ICT assets behind them, protects them, detects anomalies, responds, recovers from backups and learns from each event.',
        'Incident management and reporting (Articles 17 to 23): every ICT incident is recorded and classified, and major ones are reported to the supervisor. Resilience testing (Articles 24 to 27): systems behind critical functions are tested at least yearly, and firms picked by their supervisor run threat-led penetration tests, a simulated attack on live production systems, at least every three years.',
        'ICT third-party risk (Articles 28 to 44): a register of every ICT contract, required contract clauses, exit strategies, and direct EU oversight of the providers that the whole sector depends on. Information sharing (Article 45): firms may exchange threat intelligence inside trusted communities.',
      ],
    },
    {
      h: 'Classifying an incident and the reporting clocks',
      p: [
        'Article 18 lists the criteria: clients and transactions affected, reputational impact, duration and downtime, geographical spread, data losses, criticality of the services, and economic impact. A delegated regulation gives each a threshold, for example more than 10 % of the clients of the service, more than 2 hours of downtime for a service behind a critical function, impact in two or more member states, or costs above EUR 100,000.',
        'An incident is major when it affects critical services and either meets two or more of those thresholds, or involves successful malicious access to systems that may lead to data loss. A major incident starts three clocks: an initial notification within 4 hours of classifying it as major and no later than 24 hours after becoming aware of it (if it is only classified as major after those 24 hours, the 4 hours still run from classification), an intermediate report within 72 hours of the initial notification, and a final report within one month of the last intermediate report.',
      ],
      formula: 'major  =  critical service affected  AND  ( thresholds met ≥ 2  OR  malicious access that may cause data loss )',
    },
    {
      h: 'Third parties, AI and enforcement',
      p: [
        'DORA never mentions AI, and does not need to. An AI system is an ICT asset, and a model reached through an API is an ICT service bought from an ICT third-party provider. If it supports a critical or important function, such as payments, the contract must give the bank service levels with numbers, audit and inspection rights, help during incidents and a right to terminate, and the bank must have a tested exit plan: another provider or an in-house fallback.',
        'National financial supervisors enforce DORA against financial entities, with penalties set in national law. The three European Supervisory Authorities (EBA, EIOPA and ESMA) designate critical ICT third-party providers and oversee them directly through a Lead Overseer, which can inspect, issue recommendations and impose a daily penalty payment of up to 1 % of average daily worldwide turnover for up to six months. The first list of designated critical providers was published on 18 November 2025; check the ESAs\' sites for the current list. For financial entities DORA replaces the cyber risk and reporting rules of the NIS2 Directive.',
      ],
    },
  ],

  toolsNote: 'DORA is implemented through detailed technical standards and a few shared frameworks. These are the ones practitioners open most often.',
  tools: [
    { name: 'DORA technical standards', kind: 'official rules', note: 'Delegated and implementing regulations drafted by the European Supervisory Authorities fill in the detail: (EU) 2024/1772 for classification thresholds, (EU) 2025/301 for the content and time limits of reports, (EU) 2025/1190 for threat-led penetration testing.' },
    { name: 'Register of information templates', kind: 'official template', note: 'Implementing Regulation (EU) 2024/2956 fixes the tables a firm fills in for every ICT contract: provider, service, function supported, criticality, subcontractors. Supervisors collect the registers and use them to find the providers the sector relies on.' },
    { name: 'TIBER-EU', kind: 'testing framework', note: 'The European Central Bank\'s framework for threat intelligence-based ethical red teaming. It was updated in 2024 to match the DORA standards, so a test run under it can satisfy the threat-led penetration testing requirement.' },
    { name: 'List of designated critical ICT third-party providers', kind: 'public list', note: 'Published by the European Supervisory Authorities under Article 31. It tells a firm whether its cloud or data provider is under direct EU oversight.' },
    { name: 'Third-party risk and GRC platforms', kind: 'software category', note: 'Systems that hold the contract inventory, map each service to the business function it supports, track assessments and exit plans, and export the register in the required format.' },
    { name: 'FS-ISAC and MISP', kind: 'threat intelligence sharing', note: 'FS-ISAC is a member community in which financial firms exchange threat information. MISP is an open-source platform for storing and sharing indicators of compromise. Both are ways to do what Article 45 permits.' },
    { name: 'Incident runbooks', kind: 'internal procedure', note: 'A written procedure that says who classifies an incident, against which thresholds, and who sends each report. The 4-hour clock leaves no time to work this out during the event.' },
  ],

  pipeline: {
    stages: ['Identify functions and ICT assets', 'Protect and detect', 'Classify incidents', 'Report major incidents', 'Test resilience', 'Manage third parties', 'Learn and share'],
    active: 2,
    note: 'Classification is the hinge. It turns a technical event into a legal one and decides whether the reporting clocks start.',
  },

  pitfalls: [
    'Thinking the provider carries the duty. The bank stays fully responsible for its obligations when it outsources, including to a cloud or AI provider.',
    'Starting the clock at the wrong moment. The 4 hours run from classifying the incident as major, and the initial notification is also due no later than 24 hours after becoming aware. Only an incident first classified as major after those 24 hours gets 4 hours from classification.',
    'Treating an AI model as something other than ICT. A hosted model behind a critical function belongs in the register of information, in the test plan and in the exit plan.',
    'An exit plan that exists only on paper. Article 28 requires exit plans to be documented, tested and reviewed. Switching model providers changes behaviour, so the fallback must be evaluated in advance.',
    'Applying NIS2 as well. For financial entities DORA is the sector-specific law and its ICT risk and reporting rules apply instead.',
  ],

  takeaways: [
    'DORA has applied since 17 January 2025 to EU financial entities and reaches their ICT third-party providers.',
    'Five pillars: ICT risk management, incident reporting, resilience testing, third-party risk and information sharing.',
    'A major incident means an initial notification within 4 hours of classification (and normally within 24 hours of awareness), an intermediate report within 72 hours, and a final report within one month.',
    'A hosted AI model is an ICT third-party service: register it, put the required clauses in the contract, test it, and keep an exit plan.',
  ],

  sources: [
    { title: 'Regulation (EU) 2022/2554 on digital operational resilience for the financial sector (DORA), EUR-Lex', url: 'https://eur-lex.europa.eu/eli/reg/2022/2554/oj/eng' },
    { title: 'Commission Delegated Regulation (EU) 2025/301: content and time limits for reporting major ICT-related incidents', url: 'https://eur-lex.europa.eu/eli/reg_del/2025/301/oj/eng' },
    { title: 'Commission Delegated Regulation (EU) 2024/1772: classification criteria and materiality thresholds', url: 'https://eur-lex.europa.eu/eli/reg_del/2024/1772/oj/eng' },
    { title: 'European Supervisory Authorities, "European Supervisory Authorities designate critical ICT third-party providers under the Digital Operational Resilience Act" (18 November 2025)', url: 'https://www.eiopa.europa.eu/european-supervisory-authorities-designate-critical-ict-third-party-providers-under-digital-2025-11-18_en' },
    { title: 'European Central Bank, "What is TIBER-EU?"', url: 'https://www.ecb.europa.eu/paym/cyber-resilience/tiber-eu/html/index.en.html' },
  ],

  build(s) {
    const down = s.slider('down', { label: 'Downtime of fraud screening (hours)', min: 0.5, max: 8, step: 0.5, value: 3 });
    const clients = s.slider('clients', { label: 'Clients affected (% of the service\'s users)', min: 0, max: 40, step: 5, value: 15 });

    // ---- the real classification
    const criteria = [
      { name: 'Clients affected', sub: `${clients} % · threshold: over ${T_CLIENTS} %`, met: clients > T_CLIENTS },
      { name: 'Service downtime', sub: `${down} h · threshold: over ${T_DOWNTIME} h`, met: down > T_DOWNTIME },
      { name: 'Geographical spread', sub: `${STATES} state · threshold: ${T_STATES}+`, met: STATES >= T_STATES },
      { name: 'Economic impact', sub: `EUR ${COST / 1000}k · over EUR ${T_COST / 1000}k`, met: COST > T_COST },
      { name: 'Reputational impact', sub: 'no media, no complaints', met: false },
      { name: 'Data losses', sub: 'no data lost or exposed', met: false },
    ];
    const nMet = criteria.filter((c) => c.met).length;
    const major = nMet >= NEEDED;      // the critical-service condition holds: payments depend on the screening
    const initialDue = Math.min(CLASSIFY_AFTER + INITIAL_H, INITIAL_MAX_H);
    const interDue = initialDue + INTERMEDIATE_H;
    const metNames = criteria.filter((c) => c.met).map((c) => c.name.toLowerCase());
    const metText = nMet === 0 ? 'none of the six thresholds is met' : `${nMet} of the six thresholds ${nMet === 1 ? 'is' : 'are'} met (${metNames.join(' and ')})`;

    // ---- top: the five pillars
    const pillars = [
      ['ICT risk management', 'Arts. 5 to 16'],
      ['Incident reporting', 'Arts. 17 to 23'],
      ['Resilience testing', 'Arts. 24 to 27'],
      ['Third-party risk', 'Arts. 28 to 44'],
      ['Information sharing', 'Art. 45'],
    ].map(([label, sub], i) => s.box({ x: 110 + i * 195, y: 46, w: 180, h: 56, label, sub, tone: 'violet', size: 15, opacity: 0 }));
    const focus = (...on) => pillars.forEach((p, i) => p.dim(!on.includes(i)).glow(on.includes(i)));

    // ---- middle: the dependency map
    const bankFrame = s.frame({ x: 300, y: 196, w: 560, h: 180, label: 'the bank · a financial entity under DORA', tone: 'blue' });
    const provFrame = s.frame({ x: 790, y: 196, w: 380, h: 180, label: 'outside the bank', tone: 'teal' });
    const pay = s.box({ x: 150, y: 206, w: 220, h: 72, label: 'Payments', sub: 'what customers rely on', tone: 'blue', size: 18 });
    const fraud = s.box({ x: 430, y: 206, w: 240, h: 72, label: 'Fraud screening', sub: 'scores every payment', tone: 'blue', size: 18 });
    const model = s.box({ x: 790, y: 206, w: 300, h: 72, label: 'Hosted AI model', sub: 'run by a cloud provider', tone: 'teal', size: 18 });
    const a1 = s.arrow({ from: pay, to: fraud, label: 'needs' });
    const a2 = s.arrow({ from: fraud, to: model, label: 'API call' });
    const tag = s.text({ x: 300, y: 264, text: 'critical function: must keep running', size: 14, tone: 'amber', weight: 600, opacity: 0 });
    const provTag = s.text({ x: 790, y: 264, text: 'ICT third-party service provider', size: 14, tone: 'teal', weight: 600, opacity: 0 });
    const intro = s.text({ x: 500, y: 420, text: 'An AI model bought as a service is an ICT service.\nIf payments depend on it, DORA applies to it in full.', size: 21, tone: 'muted' });

    // ---- lower band, panel 1: the risk management cycle
    const cycle = [
      ['Identify', 'Art. 8'],
      ['Protect', 'Art. 9'],
      ['Detect', 'Art. 10'],
      ['Respond and recover', 'Arts. 11, 12'],
      ['Learn', 'Art. 13'],
    ].map(([label, sub], i) => s.box({ x: 108 + i * 196, y: 372, w: 176, h: 60, label, sub, tone: 'violet', size: 15, opacity: 0 }));
    const cycleArrows = [0, 1, 2, 3].map((i) => s.arrow({ from: cycle[i], to: cycle[i + 1], opacity: 0, progress: 0, gap: 3 }));
    const board = s.box({ x: 500, y: 468, w: 620, h: 60, label: 'The management body is responsible (Art. 5)', sub: 'it approves the framework and answers for it', tone: 'ink', opacity: 0 });
    const p1 = [...cycle, ...cycleArrows, board];

    // ---- panel 2: the incident
    const facts = s.code({ x: 150, y: 420, w: 260, size: 13, title: 'incident facts', lines: [`downtime     ${down} h`, `clients hit  ${clients} %`, `countries    ${STATES}`, `cost         EUR ${COST / 1000}k`, 'data lost    none', 'cause        provider outage'], opacity: 0 });
    const crit = criteria.map((c, i) => s.box({ x: 420 + (i % 2) * 222, y: 352 + Math.floor(i / 2) * 66, w: 212, h: 58, label: c.name, sub: c.sub, tone: c.met ? 'amber' : 'muted', size: 15, opacity: 0 }));
    const verdict = s.box({ x: 868, y: 386, w: 224, h: 96, label: major ? 'MAJOR incident' : 'Not major', sub: major ? 'report to the supervisor' : 'record it, no report due', tone: major ? 'rose' : 'green', size: 20, opacity: 0 });
    const count = s.text({ x: 868, y: 470, text: `${nMet} of 6 thresholds met\n${NEEDED} needed`, size: 15, tone: major ? 'rose' : 'muted', weight: 600, opacity: 0 });
    const clocks = [
      ['Initial notification', `within 4 h of classifying it as major: by hour ${initialDue}`],
      ['Intermediate report', `72 h after the initial notification: by hour ${interDue}`],
      ['Final report', 'within 1 month of the last intermediate report'],
    ].map(([label, sub], i) => s.box({ x: 531, y: 352 + i * 66, w: 434, h: 58, label, sub, tone: major ? 'rose' : 'muted', size: 16, opacity: 0 }));
    const p2 = [facts, ...crit, verdict, count, ...clocks];

    // ---- panel 3: testing
    const tests = [
      ['Testing programme', 'risk-based, part of the framework'],
      ['At least every year', 'test systems behind critical functions'],
      ['At least every 3 years', 'threat-led penetration test, live systems'],
    ].map(([label, sub], i) => s.box({ x: 170 + i * 330, y: 388, w: 300, h: 84, label, sub, tone: 'violet', size: 17, opacity: 0 }));
    const testArrows = [0, 1].map((i) => s.arrow({ from: tests[i], to: tests[i + 1], opacity: 0, progress: 0, gap: 4 }));
    const testNote = s.text({ x: 500, y: 486, text: 'The threat-led test applies to firms identified by their supervisor.\nA provider behind a critical function must take part: the contract says so.', size: 15, tone: 'muted', opacity: 0 });
    const p3 = [...tests, ...testArrows, testNote];

    // ---- panel 4: the register, the contract and the exit plan
    const register = s.code({ x: 250, y: 420, w: 460, size: 13, title: 'register of information · one row (Art. 28)', lines: ['provider       CloudAI Ltd (example name)', 'service        hosted AI model, via API', 'supports       payment fraud screening', 'critical       yes', 'subcontractor  data centre operator', 'data location  EU', 'exit plan      EX-07, tested yearly'], opacity: 0 });
    const contract = s.code({ x: 745, y: 386, w: 470, size: 13, title: 'the contract must include (Art. 30)', lines: ['service levels with measurable targets', 'access, inspection and audit rights', 'help when an ICT incident occurs', 'provider takes part in the bank\'s tests', 'termination rights and notice periods'], opacity: 0 });
    const exit = s.box({ x: 745, y: 500, w: 470, h: 58, label: 'Exit plan EX-07', sub: 'switch to a second provider or to in-house rules, tested', tone: 'green', opacity: 0 });
    const p4 = [register, contract, exit];

    // ---- panel 5: oversight and sharing
    const esas = s.box({ x: 265, y: 372, w: 490, h: 70, label: 'European Supervisory Authorities', sub: 'designate the providers critical to the whole sector (Art. 31)', tone: 'ink', opacity: 0 });
    const lead = s.box({ x: 265, y: 470, w: 490, h: 70, label: 'Lead Overseer', sub: 'inspects, recommends, can impose daily penalty payments', tone: 'ink', opacity: 0 });
    const overs = s.arrow({ from: esas, to: lead, label: 'appoint', opacity: 0, progress: 0 });
    const share = s.box({ x: 765, y: 420, w: 430, h: 110, label: 'Trusted sharing communities', sub: 'banks exchange threat intelligence (Art. 45)', tone: 'violet', size: 18, opacity: 0 });
    const p5 = [esas, lead, overs, share];

    s.step('A bank and its AI model', 'A bank scores every payment for fraud with an AI model hosted by a cloud provider. For an EU financial firm, an outside service like this is an ICT service, so DORA covers it. DORA has applied since 17 January 2025.', () => {
      model.glow();
    });

    s.step('Five pillars', 'DORA has five parts: manage ICT risk, report incidents, test resilience, control third-party providers, and share threat information. Each one will touch this single AI dependency in turn.', () => {
      model.glow(false);
      intro.set({ text: 'ICT means information and communication technology:\nsoftware, networks, data, and the services built on them.', size: 19 });
      s.show(pillars);
    });

    s.step('Pillar 1: manage ICT risk', 'The bank must run a risk management framework: identify its functions and the ICT assets behind them, protect them, detect problems, respond, recover and learn. The management body is responsible for it, not the IT department alone.', () => {
      intro.hide();
      focus(0);
      s.show(cycle, board);
      cycleArrows.forEach((a) => a.set({ opacity: 1, progress: 1 }));
    });

    s.step('Map the dependency', 'Identify comes first. Payments are a critical function, payments need fraud screening, and fraud screening needs the hosted model. So the model is flagged as supporting a critical function, and its supplier as an ICT third-party provider.', () => {
      cycle.forEach((b, i) => b.dim(i !== 0));
      cycle[0].glow();
      s.show(tag, provTag);
      a1.set({ tone: 'amber', width: 3 });
      a2.set({ tone: 'amber', width: 3 });
      fraud.glow();
      model.glow();
    });

    s.step('An incident', `The provider has an outage. Fraud screening is down for ${down} ${down === 1 ? 'hour' : 'hours'}, and ${clients > 0 ? `payments are held for ${clients} % of the customers who use the service` : 'no customer payment is held up'}. Under Article 17 every ICT incident is recorded, whatever its size.`, () => {
      s.hide(p1);
      focus(1);
      fraud.glow(false);
      model.set({ tone: 'rose', sub: 'outage at the provider' });
      a2.set({ tone: 'rose', dashed: true });
      facts.show();
    });

    s.step('Classify it', `The bank compares the facts with thresholds fixed in EU rules. Here ${metText}. Classification also needs a critical service to be affected, which is true: payments depend on the screening.`, () => {
      s.show(crit);
      facts.set({ hl: [0, 1] });
    });

    s.step(major ? 'A major incident' : 'Not a major incident', major
      ? `A critical service is affected and ${nMet} thresholds are met, so the incident is major and must be reported to the bank's supervisor. Two thresholds are enough. Malicious access that could cause data loss would be enough alone.`
      : `A critical service is affected, but ${nMet === 0 ? 'no threshold is met' : `only ${nMet} threshold is met`} and ${NEEDED} are needed. The incident is not major: it is recorded and its root cause fixed, and no report is due. Raise the sliders to see it flip.`, () => {
      verdict.show().pulse();
      count.show();
    });

    s.step('The reporting clocks', major
      ? `The bank classified the incident ${CLASSIFY_AFTER} hour after noticing it. The initial notification is due 4 hours later, by hour ${initialDue}. The intermediate report follows within 72 hours of that, by hour ${interDue}, and the final report within a month.`
      : 'No clock runs for this incident. Had it been major: an initial notification within 4 hours of classifying it and 24 hours of noticing it, an intermediate report within 72 hours of that, and a final report within one month.', () => {
      s.hide(crit, count);
      s.show(clocks);
      clocks.forEach((c) => c.dim(!major));
      verdict.set({ y: 418 });
    });

    s.step('Pillar 3: test it', 'Resilience has to be shown before an incident. Systems behind critical functions are tested at least once a year. Firms selected by their supervisor also run a threat-led penetration test, a simulated attack on live systems, at least every three years.', () => {
      s.hide(p2);
      focus(2);
      model.set({ tone: 'teal', sub: 'run by a cloud provider' });
      a2.set({ tone: 'amber', dashed: false });
      s.show(tests, testNote);
      testArrows.forEach((a) => a.set({ opacity: 1, progress: 1 }));
    });

    s.step('Pillar 4: the register', 'Every contract for an ICT service goes into a register of information: who supplies what, which function it supports, and whether that function is critical. Supervisors collect these registers to see which providers the whole sector leans on.', () => {
      s.hide(p3);
      focus(3);
      model.glow();
      register.show();
    });

    s.step('Contract and exit plan', 'Because the model supports a critical function, the contract must give the bank measurable service levels, audit rights, help during incidents and the right to leave. The bank also needs a tested exit plan: a second provider or an in-house fallback.', () => {
      register.set({ hl: [3, 6] });
      contract.show();
      exit.show().pulse();
    });

    s.step('Oversight and sharing', 'Providers that many financial firms depend on are designated as critical and overseen directly at EU level. A Lead Overseer can inspect them and impose daily penalty payments. Pillar 5 lets firms share threat intelligence in trusted groups.', () => {
      s.hide(p4);
      focus(3, 4);
      s.show(esas, lead, share);
      overs.set({ opacity: 1, progress: 1 });
    });

    s.step('Resilience, end to end', `One AI dependency touched all five pillars: mapped, classified, tested, contracted and overseen. In this run the outage was ${major ? `major, with the first report due by hour ${initialDue}` : 'not major, so no report was due'}. The bank stays responsible throughout.`, () => {
      s.hide(p5);
      focus(0, 1, 2, 3, 4);
      pillars.forEach((p) => p.glow(false));
      s.show(facts, verdict, clocks);
      clocks.forEach((c) => c.dim(!major));
      model.glow(false);
    });
  },
};
