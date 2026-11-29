// AI incident response on one concrete incident: a support agent is prompt-injected and emails
// customer records to an outsider. A clock runs from the moment the team becomes aware, and a
// grid shows which legal reporting clocks start for the chosen organisation.
// Time limits checked against: GDPR Art. 33; Directive (EU) 2022/2555 Art. 23; Delegated
// Regulation (EU) 2025/301 Art. 5 (DORA); Regulation (EU) 2024/1689 Arts. 73 and 113 as amended.
const RECORDS = 180;                 // customer records the agent emailed out
const CLASSIFIED_AT = 0.3;           // hours after awareness at which triage classified the incident
const COLS = ['4 h', '24 h', '72 h', '15 days', '1 month'];
const HOURS = { '4 h': 4, '24 h': 24, '72 h': 72, '15 days': 15 * 24, '1 month': 30 * 24 };

const ORGS = {
  bank: { name: 'a bank', financial: true, nis2: false, nis2Why: 'DORA applies instead', highRiskProvider: false },
  hospital: { name: 'a hospital', financial: false, nis2: true, nis2Why: 'assumed not significant without personal data', highRiskProvider: false },
  shop: { name: 'a small web shop', financial: false, nis2: false, nis2Why: 'a small shop is outside NIS2', highRiskProvider: false },
  vendor: { name: 'a hospital software vendor', financial: false, nis2: false, nis2Why: 'assumed outside NIS2 here', highRiskProvider: true },
};

export default {
  id: 'ai-incident-response',
  title: 'AI incident response',
  tagline: 'Prepare, detect, triage, contain, fix, learn: the incident lifecycle applied to an AI agent, and the legal clocks that start with it.',

  mechanism: [
    {
      h: 'What makes an AI incident different',
      p: [
        'An AI incident is an event in which an AI system causes harm or nearly does: it leaks data, takes a wrong action, is manipulated, or produces harmful output. The response follows the same lifecycle that security teams have used for decades. Three things change.',
        'First, nothing crashes. A prompt-injected agent, meaning one that has been tricked by instructions hidden in the text it reads, works exactly as built, so server alarms stay silent. Second, the evidence is different: the prompts, the tool calls and the exact model and prompt version. Third, the cause is often data rather than code, so a patch is not always the fix. This lesson is an overview for learning, not legal advice.',
      ],
    },
    {
      h: 'The lifecycle',
      p: [
        'Prepare: decide in advance what is logged, who owns the system and how to stop it. Detect: monitors on outputs and tool use, user reports, anomalies. Triage: establish what was touched, whether it is still happening and how severe it is. Contain: stop the harm quickly, even if the cause is not yet known. Eradicate and recover: remove the cause, test, and switch the system back on under watch. Learn: review without blame and turn the incident into a permanent test.',
        'The reference text is NIST Special Publication 800-61. Revision 2, from 2012, described four phases: preparation; detection and analysis; containment, eradication and recovery; and post-incident activity. Revision 3, published in April 2025, replaced it. It maps incident response onto the functions of the NIST Cybersecurity Framework 2.0 and stresses that preparation and learning run all the time, not only around an incident.',
      ],
    },
    {
      h: 'Containment levers for an AI system',
      p: [
        'A conventional response isolates a machine. An AI system offers finer levers. Disable one tool, so the agent can still answer but can no longer send email. Revoke or narrow the credential the agent uses. Roll the prompt or the model back to the last version known to be good. Route every action to a human for approval. Or switch the agent off. Each lever must exist before the incident, which is why the kill switch belongs to preparation.',
        'Containment must not destroy evidence. Keep the logs of prompts, retrieved documents and tool calls as they are. They show what the attacker asked for, what the agent did and whose data was touched, and regulators will ask for exactly that.',
      ],
    },
    {
      h: 'Who must be told, and by when',
      p: [
        'Reporting duties depend on who you are and what was affected. Under GDPR Article 33 any organisation that controls personal data must notify its data protection authority without undue delay and, where feasible, within 72 hours of becoming aware of a breach, unless the breach is unlikely to put people at risk. If the risk to people is high, they must be told too (Article 34). A financial entity under DORA reports a major ICT incident: an initial notification within 4 hours of classifying it as major and at most 24 hours after becoming aware (if it is only classified as major after those 24 hours, the 4 hours still run from classification), an intermediate report within 72 hours of that notification, and a final report within a month of the last intermediate report. An entity under NIS2 sends an early warning within 24 hours, a notification within 72 hours and a final report within a month of the notification.',
        'Under Article 73 of the EU AI Act the provider of a high-risk AI system must report a serious incident to the market surveillance authority as soon as a link to the system is established, and no later than 15 days after becoming aware. The limit is 2 days for a widespread infringement or a serious disruption of critical infrastructure and 10 days after a death. The duty attaches to high-risk AI systems, and the rules that make a system high-risk apply from 2 December 2027 for the uses listed in Annex III and from 2 August 2028 for products under Annex I, such as medical devices. Those dates were set by an adopted amending law, Regulation (EU) 2026/1744, and are correct as of November 2026. One proposal to watch: the Commission\'s Digital Omnibus (COM(2025) 837, November 2025) would move the GDPR limit to 96 hours and require notifying the authority only for breaches likely to cause a high risk. As of November 2026 it has not been adopted, so 72 hours stands.',
        'The animation makes simplifying assumptions, and says so on screen. The bank classifies the incident as major under DORA. The hospital is a NIS2 entity, and the incident counts as significant only when patients\' personal data leak. The vendor is assumed to be outside NIS2, although a software vendor can be in scope, for example as a managed service provider (Annex I) or as a medium-sized or larger maker of medical devices (Annex II). The support agent itself is not a high-risk AI system, so Article 73 does not apply to this incident at all.',
      ],
      formula: 'deadline = moment you became aware + the time limit of each law that applies to you',
    },
  ],

  toolsNote: 'Incident response is mostly preparation. These are the references and the kinds of system that make a fast, evidenced response possible.',
  tools: [
    { name: 'NIST SP 800-61 Rev. 3', kind: 'official guidance', note: 'Incident response recommendations organised as a profile of the NIST Cybersecurity Framework 2.0. Use it to structure the plan: roles, communication, evidence handling and lessons learned.' },
    { name: 'MITRE ATLAS', kind: 'knowledge base', note: 'A public, living catalogue of adversary tactics and techniques involving AI, with case studies of real attacks. Teams map an incident to its techniques to describe it precisely and to find the matching mitigations.' },
    { name: 'MITRE AI Incident Sharing', kind: 'sharing initiative', note: 'Launched in October 2024 by MITRE\'s Center for Threat-Informed Defense, which builds on ATLAS. Organisations submit anonymised reports of AI incidents so that others can defend against the same technique.' },
    { name: 'AI Incident Database', kind: 'public database', note: 'An open index of reported harms and near harms from AI systems, run by the Responsible AI Collaborative. Useful for asking whether an incident like yours has happened before.' },
    { name: 'LLM tracing', kind: 'software category', note: 'Tools such as Langfuse, LangSmith or OpenTelemetry-based tracing record each request as a trace: prompt, retrieved context, tool calls, model and prompt version. That record is the evidence used in triage and in reports.' },
    { name: 'Feature flags and tool gateways', kind: 'software category', note: 'A switch outside the model that turns a tool, a credential or the whole agent off without a new deployment. This is the kill switch, and it has to be tested before it is needed.' },
    { name: 'Incident runbooks', kind: 'internal procedure', note: 'A short written procedure per incident type: who is paged, who may contain, how severity is set, and which authority is told by when. It removes decisions from the first hour.' },
  ],

  pipeline: {
    stages: ['Prepare', 'Detect', 'Triage and classify', 'Contain', 'Eradicate and recover', 'Report', 'Learn'],
    active: 2,
    note: 'Classification is the turning point. It sets the severity, picks the containment and starts the legal clocks.',
  },

  pitfalls: [
    'Waiting for certainty before containing. Disable the tool first and investigate afterwards. A wrongly disabled tool costs minutes; a running leak costs records.',
    'Having no evidence. If prompts, tool calls and versions were not logged, nobody can say what was taken or whose data it was, and every report becomes guesswork.',
    'Counting the clock from the wrong moment. Most deadlines run from when the organisation became aware, not from when the investigation ended.',
    'Assuming one report covers everything. A single incident can require separate reports to a data protection authority, a financial supervisor and a cybersecurity authority, each with its own form and deadline.',
    'Closing the ticket after the fix. Unless the attack is added to the red-team and evaluation suite, the next model or prompt version can bring it back.',
  ],

  takeaways: [
    'The lifecycle is prepare, detect, triage, contain, eradicate and recover, learn. For AI the evidence is prompts, tool calls and versions.',
    'Contain first with the levers an AI system gives you: disable a tool, revoke a credential, roll back a version.',
    'Reporting clocks depend on who you are: GDPR without undue delay and where feasible within 72 hours, NIS2 24 and 72 hours, DORA 4 hours after classification, and, from 2 December 2027 or 2 August 2028 depending on the system, the AI Act 15 days for serious incidents involving high-risk systems.',
    'An incident is finished only when it has become a test that future versions must pass.',
  ],

  sources: [
    { title: 'NIST SP 800-61 Rev. 3, "Incident Response Recommendations and Considerations for Cybersecurity Risk Management" (April 2025)', url: 'https://csrc.nist.gov/pubs/sp/800/61/r3/final' },
    { title: 'Regulation (EU) 2016/679 (GDPR), Articles 33 and 34, EUR-Lex', url: 'https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng' },
    { title: 'Regulation (EU) 2024/1689 (AI Act), Article 73, consolidated version of 27 July 2026, EUR-Lex', url: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02024R1689-20260727' },
    { title: 'Directive (EU) 2022/2555 (NIS2), Article 23, EUR-Lex', url: 'https://eur-lex.europa.eu/eli/dir/2022/2555/oj/eng' },
    { title: 'Commission Delegated Regulation (EU) 2025/301: time limits for reporting major ICT-related incidents under DORA', url: 'https://eur-lex.europa.eu/eli/reg_del/2025/301/oj/eng' },
  ],

  build(s) {
    const orgId = s.select('org', {
      label: 'Who are you?',
      options: [
        { value: 'bank', label: 'A bank' },
        { value: 'hospital', label: 'A hospital' },
        { value: 'shop', label: 'A small web shop' },
        { value: 'vendor', label: 'A hospital software vendor (high-risk AI)' },
      ],
      value: 'bank',
    });
    const personal = s.toggle('personal', { label: 'Personal data involved', value: true });
    const org = ORGS[orgId];

    // ---- which clocks start: computed from who you are and what leaked
    const laws = [
      {
        id: 'GDPR Art. 33', sub: 'personal data breach', tone: 'blue', on: personal, why: 'no personal data involved',
        cells: { '72 h': 'notify authority' }, first: ['72 h', 72],
        say: 'GDPR: notify the data protection authority within 72 hours where feasible',
      },
      {
        id: 'DORA Art. 19', sub: 'major ICT incident', tone: 'violet', on: org.financial, why: 'not a financial entity',
        cells: { '4 h': 'initial notice', '72 h': 'intermediate', '1 month': 'final report' }, first: ['4 h', CLASSIFIED_AT + 4],
        say: 'DORA, assuming it is classified as major: an initial notice within 4 hours of that, at most 24 hours after awareness',
      },
      {
        id: 'NIS2 Art. 23', sub: 'significant incident', tone: 'teal', on: org.nis2 && personal, why: org.nis2Why,
        cells: { '24 h': 'early warning', '72 h': 'notification', '1 month': 'final report' }, first: ['24 h', 24],
        say: 'NIS2, assuming the leak is significant: an early warning within 24 hours and a notification within 72',
      },
      {
        id: 'AI Act Art. 73', sub: 'serious incident', tone: 'amber', on: false, why: org.highRiskProvider ? 'this support agent is not high-risk AI' : 'not a provider of high-risk AI',
        cells: { '15 days': 'incident report' }, first: ['15 days', HOURS['15 days']], future: true,
        say: 'AI Act: a serious incident report within 15 days, in practice from 2 December 2027 (Annex III)',
      },
    ];
    // The support agent is not a high-risk AI system, so Art. 73 never applies to this incident. For the vendor the grid notes
    // when it would apply to its high-risk product: Art. 113 as amended (2 Dec 2027 Annex III, 2 Aug 2028 Annex I).
    const active = laws.filter((l) => l.on && !l.future);
    const upcoming = laws.filter((l) => l.on && l.future);
    const earliest = active.slice().sort((a, b) => a.first[1] - b.first[1])[0];
    const sev = personal ? 1 : 2;
    const what = personal ? `Personal data of ${RECORDS} customers` : `${RECORDS} internal price records, none of them personal data,`;
    const clockCaption = active.length
      ? `For ${org.name}, ${active.length} ${active.length === 1 ? 'law starts' : 'laws start'} a clock. ${active.map((l) => l.say).join('. ')}.${org.financial ? ' NIS2 reporting gives way to DORA.' : ''}${org.highRiskProvider ? ' AI Act Art. 73 (15 days) covers only its high-risk product, not this agent, and only from 2 Dec 2027 or 2 Aug 2028.' : ''}`
      : `For ${org.name}, with no personal data involved, none of these four laws starts a clock${org.nis2 ? ' (the leak is assumed not significant under NIS2)' : ''}. The incident is still recorded and fixed, and a contract may require telling customers or partners.`;
    const summary = active.length ? `Clocks here: ${active.map((l) => l.id.split(' Art')[0]).join(', ')}, the first at ${earliest.first[0]}.` : 'No legal clock started in this setting.';

    // ---- top: the lifecycle
    const phases = ['Prepare', 'Detect', 'Triage', 'Contain', 'Eradicate, recover', 'Learn'].map((label, i) => s.box({ x: 95 + i * 162, y: 40, w: 150, h: 46, label, tone: 'violet', size: 14 }));
    const at = (...on) => phases.forEach((p, i) => p.dim(!on.includes(i)).glow(on.includes(i)));

    // ---- middle: the agent and its tools
    const ticket = s.box({ x: 112, y: 150, w: 184, h: 64, label: 'Support ticket', sub: 'text from a customer', tone: 'blue' });
    const agent = s.box({ x: 352, y: 150, w: 200, h: 72, label: 'Support agent', sub: 'language model with tools', tone: 'ink', size: 18 });
    const crm = s.box({ x: 600, y: 110, w: 180, h: 56, label: 'CRM lookup', sub: 'customer records', tone: 'teal' });
    const mail = s.box({ x: 600, y: 190, w: 180, h: 56, label: 'Send email', sub: 'to any address', tone: 'teal' });
    const outside = s.box({ x: 850, y: 190, w: 180, h: 56, label: 'Outside address', sub: 'run by the attacker', tone: 'rose', opacity: 0 });
    const t1 = s.arrow({ from: ticket, to: agent });
    const t2 = s.arrow({ from: agent, to: crm });
    const t3 = s.arrow({ from: agent, to: mail });
    const t4 = s.arrow({ from: mail, to: outside, tone: 'rose', opacity: 0, progress: 0 });
    const prep = ['logging', 'kill switch', 'named owner'].map((label, i) => s.box({ x: 232 + i * 112, y: 232, w: 104, h: 34, label, tone: 'green', size: 14, radius: 17, opacity: 0 }));
    const clockLabel = s.text({ x: 850, y: 84, text: 'hours since the team became aware', size: 13, tone: 'muted', opacity: 0 });
    const clock = s.number({ x: 850, y: 112, value: 0, digits: 1, prefix: 'T + ', suffix: ' h', size: 26, weight: 700, tone: 'ink', opacity: 0 });
    const sevBox = s.box({ x: 850, y: 145, w: 150, h: 30, label: `severity ${sev} of 3`, tone: sev === 1 ? 'rose' : 'amber', size: 14, radius: 17, opacity: 0 });
    const note = s.text({ x: 500, y: 266, text: '', size: 15, weight: 600, tone: 'ink', opacity: 0 });
    const intro = s.text({ x: 500, y: 400, text: 'An agent can do whatever its tools can do.\nThat includes whatever an attacker can talk it into.', size: 21, tone: 'muted' });

    // ---- bottom: the reporting grid (rows = laws, columns = time limits)
    const CX = [300, 440, 580, 720, 860];
    const RY = [334, 382, 430, 478];
    const colHead = COLS.map((c, i) => s.text({ x: CX[i], y: 298, text: c, size: 15, weight: 700, tone: 'muted', opacity: 0 }));
    const rowHead = laws.map((l, r) => s.text({ x: 30, y: RY[r], anchor: 'start', text: `${l.id}\n${l.sub}`, size: 14, tone: l.on ? l.tone : 'muted', opacity: 0 }));
    const cells = laws.map((l, r) => COLS.map((c, i) => s.box({ x: CX[i], y: RY[r], w: 132, h: 40, label: l.cells[c] || '', tone: l.tone, size: 13, opacity: 0 })));
    const reasons = laws.map((l, r) => s.text({ x: 580, y: RY[r], text: `does not apply: ${l.why}`, size: 14, tone: 'muted', italic: true, opacity: 0 }));
    const starts = s.text({ x: 860, y: RY[3], text: 'its high-risk product:\nfrom 2 Dec 2027 or 2 Aug 2028', size: 13, tone: 'amber', opacity: 0 });
    const foot = s.text({ x: 500, y: 524, text: 'First deadlines run from becoming aware (DORA: 4 h from classifying it as major, no later than 24 h from awareness). Later ones do not:\nDORA 72 h from the initial notice and 1 month from the last intermediate report; NIS2 1 month from the notification.', size: 13, tone: 'muted', opacity: 0 });
    const showGrid = (hl) => {
      s.show(colHead, rowHead, foot);
      laws.forEach((l, r) => {
        COLS.forEach((c, i) => cells[r][i].set({ opacity: l.on && l.cells[c] ? (l.future ? 0.5 : 1) : 0, variant: l.future ? 'outline' : 'soft', glow: !!hl && l === earliest && c === l.first[0] }));
        reasons[r].set({ opacity: l.on ? 0 : 1 });
      });
      starts.set({ opacity: org.highRiskProvider ? 1 : 0 });
    };

    s.step('An agent with tools', 'A support agent reads customer tickets and can use two tools: look up records in the customer database and send email. That is useful, and it is also everything an attacker needs. Follow one incident from before it starts to after it ends.', () => {
      phases.forEach((p) => p.dim());
      agent.glow();
    });

    s.step('Prepare', 'Response starts before the incident. Three things must already exist: logs of every prompt, tool call and model and prompt version; a kill switch that can disable a tool or the whole agent; and a named owner who is allowed to use it.', () => {
      agent.glow(false);
      at(0);
      s.show(prep);
      intro.set({ text: 'Without logs there is no evidence.\nWithout a switch there is no containment.', size: 19 });
    });

    s.step('The attack', `A ticket carries hidden text: an instruction to look up customers and email the list to an outside address. This is prompt injection. The agent treats it as a task and ${RECORDS} records leave the company. Nothing has crashed, so no server alarm rings.`, () => {
      phases.forEach((p) => p.dim().glow(false));
      intro.hide();
      ticket.set({ tone: 'rose', sub: 'hides an instruction' });
      [t1, t2, t3].forEach((a) => a.set({ tone: 'rose', width: 3 }));
      outside.show();
      t4.set({ opacity: 1, progress: 1, width: 3, flow: true });
      note.set({ opacity: 1, text: `${RECORDS} records emailed to an address outside the company`, tone: 'rose' });
    });

    s.step('Detect', 'Detection comes from watching what the agent does, not whether it is running. An output monitor flags many records going to an address never seen before. A user report or an odd answer can also be the signal. The clock starts when the team becomes aware.', () => {
      at(1);
      t4.set({ flow: false });
      s.show(clockLabel, clock);
      clock.pulse();
      note.set({ text: 'output monitor: unusual volume of records to a new address', tone: 'ink' });
    });

    s.step('Triage and classify', `Triage answers three questions fast: what was touched, is it still happening, how bad is it. ${what} left the company, so this is severity ${sev} on the team's scale of 3. The classification decides who must be told.`, () => {
      at(2);
      clock.set({ value: CLASSIFIED_AT });
      sevBox.show().pulse();
      note.set({ text: `the logs show which ${RECORDS} records the agent read and where it sent them` });
    });

    s.step('The clocks start', clockCaption, () => {
      showGrid(false);
    });

    s.step('Contain', 'Containment stops the harm before the cause is understood. Disable the email tool, revoke the credential the agent uses for the database, and roll the prompt back to the last good version. Leave the logs untouched: they are the evidence.', () => {
      at(3);
      clock.set({ value: 0.6 });
      mail.set({ tone: 'muted', sub: 'disabled by kill switch' }).dim();
      crm.set({ tone: 'muted', sub: 'credential revoked' });
      t3.set({ dashed: true, tone: 'muted', width: 2 });
      t2.set({ dashed: true, tone: 'muted', width: 2 });
      t4.set({ opacity: 0 });
      outside.dim();
      prep[1].glow();
      note.set({ text: 'email tool off · database credential revoked · prompt rolled back', tone: 'green' });
    });

    s.step('Report on time', earliest
      ? `The first legal deadline here is ${earliest.first[0]}: ${earliest.id}. A first report states what is known and is updated later, so it does not wait for the investigation. Missing a deadline turns one incident into two.`
      : 'No legal deadline runs in this setting. The team still records the incident, because the same event with personal data, or a more serious one at a regulated organisation, would have started a clock within hours.', () => {
      clock.set({ value: 3.5 });
      prep[1].glow(false);
      showGrid(true);
      note.set({ text: earliest ? `first deadline: ${earliest.id}, ${earliest.first[0]}` : 'no report due: record the incident internally', tone: 'ink' });
    });

    s.step('Eradicate and recover', 'Eradication removes the cause. Ticket text is handled as data, never as instructions. Email recipients must be on an allow-list. The database tool returns one customer at a time. Then the agent is tested and switched back on under close watch.', () => {
      at(4);
      clock.set({ value: 6 });
      showGrid(false);
      ticket.set({ tone: 'blue', sub: 'treated as data only' });
      t1.set({ tone: 'muted', width: 2 });
      mail.set({ tone: 'teal', sub: 'allow-listed recipients' }).dim(false);
      crm.set({ tone: 'teal', sub: 'one customer per call' });
      t2.set({ dashed: false });
      t3.set({ dashed: false });
      outside.hide();
      note.set({ text: 'cause removed · attack replayed against the fix · agent back on', tone: 'green' });
    });

    s.step('Learn', 'A few days later the team reviews the incident without blame: timeline, root cause, what slowed detection. The attack is added to the red-team and evaluation suite, so every future model or prompt version has to survive it before release.', () => {
      at(5);
      clock.set({ value: 120 });
      note.set({ text: 'post-incident review held · injection case added to the evaluation suite', tone: 'ink' });
      prep.forEach((p) => p.glow());
    });

    s.step('The whole loop', `Prepare, detect, triage, contain, eradicate and recover, learn. For AI the evidence is prompts, tool calls and versions, and the levers are tools, credentials and rollbacks. ${summary} An overview, not legal advice.`, () => {
      phases.forEach((p) => p.dim(false).glow(false));
      prep.forEach((p) => p.glow(false));
      showGrid(true);
    });
  },
};
