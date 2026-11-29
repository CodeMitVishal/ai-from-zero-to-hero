// Three EU cybersecurity laws as three lanes (who, what, when), then one example: a firm sells
// an AI-enabled connected camera to a hospital. The viewer picks one of the parties and the
// lanes show which law touches it. Dates and articles checked on EUR-Lex, state: November 2026.
const LAWS = [
  {
    name: 'NIS2 Directive', ref: '(EU) 2022/2555 · organisations', object: 'an organisation', tone: 'blue',
    who: 'Medium-sized and large organisations\nin 18 listed sectors: energy, health,\nbanking, digital services and more',
    what: 'Manage cyber risk (Art. 21) and report\nsignificant incidents (Art. 23):\n24 hours, 72 hours, one month',
    when: 'National laws were due by 17 Oct 2024.\nMany countries were late, so\ncheck the law where you operate',
  },
  {
    name: 'Cyber Resilience Act', ref: '(EU) 2024/2847 · products', object: 'a product', tone: 'teal',
    who: 'Makers, importers and distributors of\nproducts with digital elements:\nconnected hardware and software',
    what: 'Secure by design, fix vulnerabilities,\nkeep a software bill of materials,\nthen affix the CE marking',
    when: 'Reporting duties since 11 Sep 2026.\nAll other duties from 11 Dec 2027.\nApplies directly, no national law',
  },
  {
    name: 'Cybersecurity Act', ref: '(EU) 2019/881 · certificates', object: 'a certificate', tone: 'violet',
    who: 'ENISA, the EU cybersecurity agency,\nand suppliers who choose\nto have something certified',
    what: 'EU-wide certificates at three levels:\nbasic, substantial, high. Voluntary\nunless another law requires one',
    when: 'In force since 27 June 2019.\nA replacement act was proposed in\nJanuary 2026 and is not yet adopted',
  },
];

// How each party in the example meets each law: [status, short reason, does it carry duties?]
const PARTIES = {
  hospital: {
    label: 'The hospital', box: 3,
    law: [['Applies', 'health is a listed sector', true], ['No maker duties', 'it buys the product, it does not make it', false], ['Optional', 'can ask suppliers for certificates', false]],
    text: 'The hospital is an organisation in a listed sector, so NIS2 applies to it through national law: manage cyber risk and report significant incidents. It makes no product, so it has no maker duties under the CRA. It may ask suppliers for certificates.',
  },
  maker: {
    label: 'The device maker', box: 1,
    law: [['May apply', 'electronics makers, if medium or larger', true], ['Applies', 'it is the manufacturer of the product', true], ['Optional', 'a certificate can show conformity', false]],
    text: 'The device maker is the manufacturer, so the CRA applies in full to its camera. NIS2 may apply as well: makers of electronic products are a listed sector if they are medium-sized or larger. A certificate is optional and can help to show conformity.',
  },
  steward: {
    label: 'The open-source foundation', box: 0,
    law: [['Does not apply', 'not an organisation in a listed sector', false], ['Light duties', 'steward: security policy, no fines', true], ['Does not apply', 'nothing it has to certify', false]],
    text: 'A foundation that sustains open-source software meant for commercial products is an open-source software steward. The CRA gives it light duties, such as a security policy and cooperation with authorities, and no fines. Unpaid hobby code is outside the CRA.',
  },
  bank: {
    label: 'A bank buying the same camera', box: 3,
    law: [['DORA instead', 'finance has its own sector rules', false], ['No maker duties', 'it buys the product, it does not make it', false], ['Optional', 'can ask suppliers for certificates', false]],
    text: 'A bank that buys the same camera is in a NIS2 sector, but for financial entities DORA applies instead of the NIS2 rules on risk management and reporting. As a buyer it has no maker duties under the CRA. It may ask suppliers for certificates.',
  },
};

export default {
  id: 'eu-cyber-regulations',
  title: 'NIS2, the Cyber Resilience Act & the Cybersecurity Act',
  tagline: 'Three EU cybersecurity laws that people mix up: one for organisations, one for products, one for certificates.',

  mechanism: [
    {
      h: 'Three laws, three different objects',
      p: [
        'The names are similar and all three are about cybersecurity, so they are easy to confuse. The quickest way to keep them apart is to ask what each one regulates. NIS2 regulates organisations that run important services. The Cyber Resilience Act (CRA) regulates products with digital elements that are sold in the EU. The Cybersecurity Act sets up the EU agency ENISA and a framework for cybersecurity certificates.',
        'One company can fall under all three at once, in different roles: as an operator of a service, as a manufacturer of a product, and as the holder of a certificate. This lesson is an overview for learning, not legal advice. Dates and proposals are stated as of November 2026.',
      ],
    },
    {
      h: 'NIS2: organisations in listed sectors',
      p: [
        'NIS2 is Directive (EU) 2022/2555. It applies to organisations of medium size or larger in sectors listed in its two annexes, such as energy, transport, banking, health, water, digital infrastructure, public administration, postal services, food, chemicals and manufacturing of electronics and machinery. Some, such as DNS and trust service providers, are covered whatever their size. The more critical ones are called essential entities, the rest important entities.',
        'Article 21 requires risk-management measures, including incident handling, business continuity, supply chain security, vulnerability handling, training, cryptography, access control and multi-factor authentication. Article 23 requires a significant incident to be reported to the national incident response team or authority: an early warning within 24 hours, an incident notification within 72 hours and a final report within one month of that notification. Article 20 makes the management body approve the measures, follow training and be liable for failures.',
        'A directive binds member states, which must write it into national law. The deadline was 17 October 2024. Many states missed it, and on 7 May 2025 the Commission sent reasoned opinions, the second step of an infringement procedure, to 19 of them, so the rules, the authority and the start date depend on the country. National law must set maximum fines of at least EUR 10 million or 2 % of worldwide turnover for essential entities and EUR 7 million or 1.4 % for important ones. In January 2026 the Commission proposed targeted amendments to simplify NIS2; they are a proposal, not law.',
      ],
    },
    {
      h: 'The Cyber Resilience Act: products',
      p: [
        'The CRA is Regulation (EU) 2024/2847 and applies directly. It covers products with digital elements, meaning hardware or software whose use involves a data connection to a device or network: routers, cameras, operating systems, apps, smart home devices. Medical devices, vehicles and aviation equipment are excluded because they have their own rules. The duties fall mainly on the manufacturer: design the product securely, ship it without known exploitable vulnerabilities, handle vulnerabilities and provide security updates for a support period of normally at least five years, keep a software bill of materials (a machine-readable list of components), assess conformity and affix the CE marking. Riskier product classes need a stricter assessment.',
        'It entered into force on 10 December 2024. Since 11 September 2026 manufacturers must report an actively exploited vulnerability or a severe incident through a single reporting platform: an early warning within 24 hours, a notification within 72 hours, and a final report 14 days after a fix is available for a vulnerability or one month after the notification for an incident. All other obligations apply from 11 December 2027. Fines reach EUR 15 million or 2.5 % of worldwide turnover.',
        'Free and open-source software that is not supplied in the course of a commercial activity is outside the CRA. A legal person that systematically supports open-source software intended for commercial use, such as a foundation, is an open-source software steward: it needs a cybersecurity policy, must cooperate with authorities and report in limited cases, and cannot be fined under the Act. These steward duties (Article 24) apply from 11 December 2027. A company that puts open-source components into a product it sells carries the full manufacturer duties for them.',
      ],
    },
    {
      h: 'The Cybersecurity Act, and how the laws fit together',
      p: [
        'The Cybersecurity Act is Regulation (EU) 2019/881, in force since 27 June 2019. It gave ENISA a permanent mandate and created the European cybersecurity certification framework: schemes under which products, services and processes are evaluated at assurance level basic, substantial or high, with certificates recognised across the EU. Certification is voluntary unless EU or national law makes it mandatory. The first scheme, EUCC, covers ICT products. A targeted amendment, Regulation (EU) 2025/37, added certification of managed security services. In January 2026 the Commission proposed a new act to replace this one. As of November 2026 that proposal is still before the European Parliament and the Council and is not adopted.',
        'The laws connect. A product certified under an EU scheme is presumed to meet the CRA requirements the certificate covers. A high-risk AI system that meets the CRA requirements is deemed to meet the cybersecurity requirement of the AI Act. For banks and other financial entities, DORA applies instead of the NIS2 risk and reporting rules. If an incident exposes personal data, GDPR (Article 33) adds its own notification to the data protection authority within 72 hours where feasible, unless the breach is unlikely to put people at risk.',
      ],
    },
  ],

  toolsNote: 'Most of the work is reading the right text for your role and keeping evidence. These are the official texts and helpers people use.',
  tools: [
    { name: 'EUR-Lex', kind: 'official texts', note: 'The EU\'s legal database. Each act has a page that states whether it is in force, links amending acts and offers a consolidated version. For NIS2 you also need your national transposition law.' },
    { name: 'ENISA NIS2 Technical Implementation Guidance', kind: 'official guidance', note: 'Published in June 2025. For each security requirement set for digital providers it gives practical guidance, examples of evidence and mappings to common standards.' },
    { name: 'Commission NIS2 transposition pages', kind: 'status tracker', note: 'The European Commission publishes the state of play per member state, based on what each country reports, and the infringement steps it has taken.' },
    { name: 'CRA single reporting platform', kind: 'reporting system', note: 'Set up by ENISA under Article 16 of the CRA. A manufacturer files one report of an actively exploited vulnerability or severe incident, and it reaches the national incident response team and ENISA.' },
    { name: 'SPDX and CycloneDX', kind: 'SBOM formats', note: 'Two open, machine-readable formats for a software bill of materials. Build tools generate them, and scanners compare the listed components with databases of known vulnerabilities.' },
    { name: 'EUCC and the ENISA certification site', kind: 'certification scheme', note: 'EUCC is the Common Criteria-based EU scheme for ICT products, adopted by Implementing Regulation (EU) 2024/482. ENISA publishes the schemes and the certificates issued.' },
    { name: 'National CSIRTs', kind: 'authorities', note: 'Computer security incident response teams in each member state. They receive NIS2 incident reports, give initial feedback and can advise on mitigation.' },
  ],

  pipeline: {
    stages: ['Know your role', 'Find the laws that apply', 'Manage risk, secure the product', 'Keep evidence', 'Report incidents and vulnerabilities', 'Certify where useful'],
    active: 1,
    note: 'Scoping comes first. An operator, a manufacturer and a buyer face different laws for the same device.',
  },

  pitfalls: [
    'Treating NIS2 as one rulebook. It is a directive: each country has its own law, authority and start date, and some transposed late.',
    'Assuming the CRA is years away. Vulnerability and incident reporting has applied since 11 September 2026; only the remaining duties wait until 11 December 2027.',
    'Thinking open source is exempt everywhere. Unpaid open-source code is outside the CRA, but a company that ships it inside a product it sells is responsible for it.',
    'Reading a certificate as a legal requirement. Under the Cybersecurity Act certification is voluntary unless another law makes it mandatory.',
    'Quoting the 2026 proposals as law. The proposed replacement of the Cybersecurity Act and the NIS2 amendments were not adopted as of November 2026.',
  ],

  takeaways: [
    'NIS2 regulates organisations in listed sectors, the CRA regulates products with digital elements, the Cybersecurity Act creates ENISA\'s mandate and EU certificates.',
    'NIS2 is a directive written into national law (due 17 October 2024). The CRA and the Cybersecurity Act are regulations and apply directly.',
    'NIS2 and the CRA both use a 24-hour early warning and a 72-hour notification, but to different bodies about different things.',
    'The same incident can also fall under DORA, the AI Act and GDPR. Work out which role you hold before counting deadlines.',
  ],

  sources: [
    { title: 'Directive (EU) 2022/2555 (NIS2 Directive), EUR-Lex', url: 'https://eur-lex.europa.eu/eli/dir/2022/2555/oj/eng' },
    { title: 'Regulation (EU) 2024/2847 (Cyber Resilience Act), EUR-Lex', url: 'https://eur-lex.europa.eu/eli/reg/2024/2847/oj/eng' },
    { title: 'Regulation (EU) 2019/881 (Cybersecurity Act), EUR-Lex', url: 'https://eur-lex.europa.eu/eli/reg/2019/881/oj/eng' },
    { title: 'European Commission, "The EU Cybersecurity Act" (includes the January 2026 proposal)', url: 'https://digital-strategy.ec.europa.eu/en/policies/cybersecurity-act' },
    { title: 'ENISA, "NIS2 Technical Implementation Guidance" (June 2025)', url: 'https://www.enisa.europa.eu/publications/nis2-technical-implementation-guidance' },
  ],

  build(s) {
    const who = s.select('party', {
      label: 'Which party are you?',
      options: [
        { value: 'hospital', label: 'The hospital that buys the camera' },
        { value: 'maker', label: 'The device maker' },
        { value: 'steward', label: 'The open-source foundation' },
        { value: 'bank', label: 'A bank that buys the same camera' },
      ],
      value: 'maker',
    });
    const party = PARTIES[who];
    const isBank = who === 'bank';
    const X = [175, 500, 825];

    // ---- the three lanes
    const heads = LAWS.map((l, i) => s.box({ x: X[i], y: 44, w: 300, h: 56, label: l.name, sub: l.ref, tone: l.tone, size: 17 }));
    const objects = LAWS.map((l, i) => s.text({ x: X[i], y: 200, text: `regulates\n${l.object}`, size: 22, tone: l.tone }));
    const frames = LAWS.map((l, i) => s.frame({ x: X[i], y: 230, w: 300, h: 292, label: '', tone: l.tone, opacity: 0 }));
    const rowY = [[106, 146], [198, 238], [290, 330]];
    const cell = (key, r) => LAWS.map((l, i) => [
      s.text({ x: X[i], y: rowY[r][0], text: key.toUpperCase(), size: 13, weight: 700, tone: l.tone, opacity: 0 }),
      s.text({ x: X[i], y: rowY[r][1], text: l[key], size: 14, tone: 'ink', opacity: 0 }),
    ]);
    const whoT = cell('who', 0), whatT = cell('what', 1), whenT = cell('when', 2);
    const lane = (i) => [frames[i], ...whoT[i], ...whatT[i], ...whenT[i]];

    // ---- status of the chosen party under each law
    const status = LAWS.map((l, i) => s.box({ x: X[i], y: 412, w: 300, h: 56, label: party.law[i][0], sub: party.law[i][1], tone: party.law[i][2] ? 'amber' : 'muted', opacity: 0 }));

    // ---- the example: who makes, contains, sells and buys the camera
    const chain = [
      ['Open-source library', 'kept up by a foundation'],
      ['Device maker', 'a mid-sized manufacturer'],
      ['Security camera', 'connected, AI inside'],
      [isBank ? 'Bank' : 'Hospital', isBank ? 'a financial entity' : 'runs an essential service'],
    ].map(([label, sub], i) => s.box({ x: 115 + i * 255, y: 500, w: 180, h: 58, label, sub, tone: i === 2 ? 'teal' : 'ink', opacity: 0 }));
    // steps 1 to 7: one plain example under each lane, before the full chain appears
    const examples = [
      ['Example: a hospital', 'an organisation that runs a service'],
      ['Example: an AI camera', 'a connected product on sale in the EU'],
      ['Example: a certificate', 'proof that the camera was evaluated'],
    ].map(([label, sub], i) => s.box({ x: X[i], y: 470, w: 300, h: 70, label, sub, tone: LAWS[i].tone, variant: 'outline', size: 17 }));
    const links = ['used by', 'makes', 'sold to'].map((label, i) => s.arrow({ from: chain[i], to: chain[i + 1], label, opacity: 0, progress: 0, gap: 4 }));

    // ---- neighbours: DORA, the AI Act, certificates as proof, GDPR
    const near = [
      ['DORA', 'finance sector', 'For banks and other financial\nentities, DORA applies instead of the\nNIS2 risk and reporting rules.', 'ink'],
      ['AI Act', 'AI systems, by risk', 'A high-risk AI product that meets\nthe CRA requirements is deemed to meet\nthe AI Act cybersecurity requirement.', 'ink'],
      ['Proof by certificate', 'CRA Article 27', 'A product certified under an EU\nscheme is presumed to meet the CRA\nrequirements the certificate covers.', 'ink'],
    ].map(([label, sub, text, tone], i) => ({
      box: s.box({ x: X[i], y: 200, w: 300, h: 72, label, sub, tone, size: 18, opacity: 0 }),
      text: s.text({ x: X[i], y: 290, text, size: 14, tone: 'ink', opacity: 0 }),
      arrow: s.arrow({ from: heads[i === 2 ? 1 : i], to: { x: X[i], y: 160 }, tone: 'muted', opacity: 0, progress: 0 }),
    }));
    // the certificate links the Cybersecurity Act (lane 3) to the CRA: draw it from the third header
    near[2].arrow.set({ from: heads[2] });
    const gdpr = s.box({ x: 500, y: 430, w: 950, h: 76, label: 'GDPR · personal data', sub: 'personal data exposed: tell the data protection authority within 72 hours, unless people are unlikely to be at risk (Art. 33)', tone: 'rose', size: 18, opacity: 0 });
    const nearAll = [...near.flatMap((n) => [n.box, n.text, n.arrow]), gdpr];

    const showLane = (i, rows) => {
      objects[i].hide();
      frames[i].show();
      rows.forEach((r) => s.show([whoT, whatT, whenT][r][i]));
      heads.forEach((h, j) => h.glow(j === i));
    };

    s.step('Three laws, three objects', 'Three EU cybersecurity laws are often confused. The way to tell them apart is to ask what each one regulates: NIS2 an organisation, the Cyber Resilience Act a product, the Cybersecurity Act a certificate. This is an overview, not legal advice.', () => {});

    s.step('NIS2: organisations', 'NIS2 applies to medium-sized and large organisations in 18 listed sectors, from energy and health to digital services. They must manage cyber risk with a minimum set of measures and report significant incidents: a warning within 24 hours, details within 72.', () => {
      showLane(0, [0, 1]);
    });

    s.step('NIS2 is a directive', 'A directive binds countries, not companies. Each member state had to write NIS2 into national law by 17 October 2024, and many were late, so the exact rules depend on where you operate. Senior managers must approve the measures and can be held liable.', () => {
      showLane(0, [2]);
    });

    s.step('CRA: products', 'The Cyber Resilience Act covers products with digital elements: hardware and software that connect to a device or network. The manufacturer must design them securely, fix vulnerabilities, keep a list of software components and affix the CE marking.', () => {
      showLane(1, [0, 1]);
    });

    s.step('CRA: dates and open source', 'The CRA is a regulation, so it applies directly. Reporting of actively exploited vulnerabilities began on 11 September 2026; the rest applies from 11 December 2027. Open-source code that is not sold is outside it, and foundations get light duties.', () => {
      showLane(1, [2]);
    });

    s.step('Cybersecurity Act: certificates', 'The Cybersecurity Act gave ENISA, the EU cybersecurity agency, a permanent mandate and created EU-wide certification schemes. A scheme says how a product, service or process is evaluated, at one of three assurance levels: basic, substantial or high.', () => {
      showLane(2, [0, 1]);
    });

    s.step('Certification today', 'Certification is voluntary unless another law requires it. The first scheme, EUCC, covers ICT products. In January 2026 the Commission proposed a new act to replace this one. As of November 2026 that proposal is not adopted, so the 2019 act still applies.', () => {
      showLane(2, [2]);
    });

    s.step('One product, four parties', `A firm sells an AI-enabled connected security camera to a ${isBank ? 'bank' : 'hospital'}. Inside the camera is an open-source library kept up by a foundation. Four parties, one product, and each meets these laws differently. Pick a party above.`, () => {
      heads.forEach((h) => h.glow(false));
      s.hide(examples);
      s.show(chain);
      links.forEach((a) => a.set({ opacity: 1, progress: 1 }));
    });

    s.step('Which law touches you', party.text, () => {
      chain[party.box].glow().tone('amber');
      s.show(status);
      status.forEach((b, i) => { if (party.law[i][2]) b.pulse(); });
      frames.forEach((f, i) => f.dim(!party.law[i][2]));
      [whoT, whatT, whenT].forEach((row) => row.forEach((pair, i) => pair.forEach((t) => t.dim(!party.law[i][2]))));
    });

    s.step('Beside the other laws', 'These three sit beside others. For financial entities DORA replaces the NIS2 rules on risk and reporting. A high-risk AI product that meets the CRA is deemed to meet the AI Act cybersecurity requirement. A leak of personal data also triggers GDPR.', () => {
      s.hide(lane(0), lane(1), lane(2), status, chain, links);
      s.show(near.flatMap((n) => [n.box, n.text]), gdpr);
      near.forEach((n) => n.arrow.set({ opacity: 1, progress: 1 }));
    });

    s.step('Three questions', 'Ask three things. Is my organisation in a listed sector? Then NIS2. Do I make or sell a digital product? Then the CRA. Do I want, or does a customer demand, a certificate? Then the Cybersecurity Act. One company can answer yes to all three.', () => {
      s.hide(nearAll);
      s.show(lane(0), lane(1), lane(2), status, chain);
      links.forEach((a) => a.set({ opacity: 1, progress: 1 }));
      frames.forEach((f) => f.dim(false));
      [whoT, whatT, whenT].forEach((row) => row.forEach((pair) => pair.forEach((t) => t.dim(false))));
    });
  },
};
