// AI risk frameworks: one use case (a bank's loan approval model) goes through the four
// functions of the NIST AI RMF and comes out as one row of a risk register. Then the three
// lines of defence, and how a second line tests the control. All scores are computed here.
const IMPACT = 4;            // a wrong decline is serious for the applicant: 4 on a 1 to 5 scale
const APPETITE = 8;          // example risk appetite: the bank accepts a residual score of 8 or less
const ENFORCE_MIN = 1;       // "enforced" means every sampled case followed the control
const EFFECT_MIN = 0.8;      // "effective" means it caught at least 80% of the planted cases

// The three treatment options. dL and dI say how far the control lowers likelihood and impact.
// The test facts are what a second line found in this worked example.
const CONTROLS = {
  none: {
    label: 'No control: accept the risk', short: 'none: risk accepted', evidence: 'none', dL: 0, dI: 0,
    exists: false, existsNote: 'nothing is written down or built',
  },
  review: {
    label: 'Human review of every decline', short: 'human review of declines', evidence: 'review log, monthly test', dL: 0, dI: 2,
    effect: 'A person checks each decline before the applicant hears of it, so a wrong one does less harm',
    exists: true, existsNote: 'procedure is approved and published',
    enforced: [20, 20, 'sampled declines carry a reviewer sign-off'],
    effective: [9, 10, 'planted wrong declines were caught'],
    kept: true, keptNote: 'review log is complete and retained',
  },
  gate: {
    label: 'Bias test gate and drift monitor', short: 'bias test gate + monitor', evidence: 'test reports, alert log', dL: 2, dI: 0,
    effect: 'A release is blocked unless approval rates across groups pass a test, so unfair declines get less likely',
    exists: true, existsNote: 'release checklist includes the bias test',
    enforced: [5, 6, 'releases had a passed test attached'],
    effective: [8, 10, 'seeded data shifts raised an alert'],
    kept: true, keptNote: 'test reports and alerts are stored',
  },
};

const band = (s) => (s >= 17 ? 'critical' : s >= 10 ? 'high' : s >= 5 ? 'medium' : 'low');
const bandTone = (s) => (s >= 10 ? 'rose' : s >= 5 ? 'amber' : 'green');

export default {
  id: 'ai-risk-management-frameworks',
  title: 'AI risk frameworks: NIST AI RMF & ISO 42001',
  tagline: 'Govern, map, measure, manage: how a worry about an AI system becomes a register row with a score, an owner, a control and evidence.',

  mechanism: [
    {
      h: 'What a risk framework is for',
      p: [
        'A risk is something that might go wrong, described by how likely it is and how bad it would be. Every AI system carries some: it can be unfair, leak data, give wrong answers or be attacked. A risk framework does not remove these. It gives an organisation a repeatable way to find them, decide what to do, and show afterwards that it was done.',
        'The two best known frameworks for AI are the NIST AI Risk Management Framework and ISO/IEC 42001. Neither is a law and nobody is fined for ignoring them. They matter because customers, auditors and regulators ask for them, and because laws such as the EU AI Act require a risk management system for high-risk AI without prescribing the method. This lesson is an overview for learning, not legal or audit advice.',
      ],
    },
    {
      h: 'NIST AI RMF: four functions',
      p: [
        'The AI RMF 1.0 was published by the US National Institute of Standards and Technology on 26 January 2023 as document NIST AI 100-1. It is voluntary and free, and any organisation that designs, builds, deploys or uses AI can apply it. Its core is four functions. Govern builds the culture, policies and roles, and cuts across the other three. Map sets the context and identifies the risks. Measure analyses and tracks them with quantitative or qualitative methods. Manage prioritises them and acts.',
        'NIST publishes companion material. The Generative AI Profile (NIST AI 600-1, 26 July 2024) applies the same four functions to risks that generative models create or make worse, such as confabulated output and new information security problems. As of November 2026 NIST states that AI RMF 1.0 is being revised, so check its page for the current version.',
      ],
    },
    {
      h: 'ISO/IEC 42001 and ISO/IEC 23894',
      p: [
        'ISO/IEC 42001:2023 is a management system standard. It sets requirements for establishing, running and continually improving an AI management system: a policy, objectives, risk and impact assessments, controls, internal audit and management review. It shares the clause structure of other ISO management system standards such as ISO/IEC 27001 for information security, which practitioners run as a plan, do, check, act cycle. Because it states requirements, an accredited certification body can audit an organisation against it and issue a certificate.',
        'ISO/IEC 23894:2023 is guidance on AI risk management. It adapts the general risk standard ISO 31000 to AI and cannot be certified. In practice 42001 says that you must assess and treat AI risks, and 23894 helps with how.',
      ],
      formula: 'score = likelihood × impact        residual = score with the control in place        accept if residual ≤ risk appetite',
    },
    {
      h: 'The register, three lines, and testing a control',
      p: [
        'The working output of either framework is a risk register: one row per risk with a description, a likelihood and impact score, an owner, the control that treats it, the evidence that the control works, and the residual score that remains. A score is a structured judgement, not a measurement. Its value is that risks become comparable and someone is named.',
        'Many organisations, and almost all banks, split the work into three lines of defence. The first line owns and runs the risk: the business team and the developers. The second line, risk management and compliance, sets policy and challenges the first. The third line, internal audit, checks both independently and reports to the board. When a second line tests a control it asks four things in order: does it exist, is it enforced, is it effective, and is there evidence. A control that exists only on paper fails at the second question.',
      ],
    },
  ],

  toolsNote: 'These are the documents and systems practitioners work with. None of them scores a risk for you: they structure the questions and keep the record.',
  tools: [
    { name: 'NIST AI RMF Playbook', kind: 'official guidance', note: 'A free companion to the AI RMF with suggested actions for every sub-category of the four functions. NIST describes it as voluntary and not a checklist: you pick the actions that fit your use case.' },
    { name: 'NIST AI 600-1, Generative AI Profile', kind: 'official profile', note: 'Lists risks that are new or worse with generative AI and maps suggested actions for each onto govern, map, measure and manage.' },
    { name: 'ISO/IEC 42001:2023', kind: 'certifiable standard', note: 'Requirements for an AI management system, with a list of reference controls in an annex. An accredited body audits against it, so a certificate is evidence a customer or regulator can check.' },
    { name: 'ISO/IEC 23894:2023', kind: 'guidance standard', note: 'Guidance on identifying, analysing and treating AI risks, built on ISO 31000. Used to design the risk assessment that 42001 requires.' },
    { name: 'GRC platforms', kind: 'software category', note: 'Governance, risk and compliance systems such as ServiceNow, Archer or OneTrust hold the register as linked records: risk, owner, control, test result, evidence file, with review dates and an audit trail. A spreadsheet does the same job at small scale.' },
    { name: 'IIA Three Lines Model', kind: 'governance model', note: 'The Institute of Internal Auditors\' description of first-line, second-line and internal audit roles. It is the usual reference for who owns a risk and who checks.' },
  ],

  pipeline: {
    stages: ['Inventory AI use cases', 'Govern: policy and owners', 'Map risks', 'Measure and score', 'Manage with controls', 'Test and audit', 'Report and review'],
    active: 3,
    note: 'The loop never finishes. A new model version, a new use or an incident sends the use case back to map, and the register row is scored again.',
  },

  pitfalls: [
    'Treating the score as a measurement. Likelihood 4 times impact 4 is a judgement. Record the evidence behind it, or two teams will score the same risk differently and neither can be challenged.',
    'Counting a control that exists only on paper. A procedure nobody follows lowers no risk. The residual score is only valid once the control has been tested as enforced and effective.',
    'Confusing the two frameworks. The NIST AI RMF is voluntary guidance and cannot be certified. ISO/IEC 42001 can be certified, but a certificate covers the management system, not the safety of any single model.',
    'Giving a risk to a committee. A register row needs one named owner in the first line who can accept or fix it.',
    'Assuming a framework equals legal compliance. Following either helps with laws such as the EU AI Act, but the law has its own specific obligations and deadlines.',
  ],

  takeaways: [
    'The NIST AI RMF organises AI risk work into four functions: govern, map, measure, manage. Govern cuts across the other three.',
    'ISO/IEC 42001 is a certifiable management system standard on a plan, do, check, act cycle. ISO/IEC 23894 is guidance on the risk assessment inside it.',
    'A risk register row holds the risk, a likelihood times impact score, an owner, a control, evidence and the residual score.',
    'A control counts only when it exists, is enforced, is effective and leaves evidence. The first line runs it, the second line tests it, the third line audits both.',
  ],

  sources: [
    { title: 'NIST, AI Risk Management Framework (AI RMF 1.0, NIST AI 100-1, January 2023)', url: 'https://www.nist.gov/itl/ai-risk-management-framework' },
    { title: 'NIST AI Resource Center, AI RMF Playbook', url: 'https://airc.nist.gov/airmf-resources/playbook/' },
    { title: 'NIST AI 600-1, AI RMF: Generative Artificial Intelligence Profile (July 2024)', url: 'https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence' },
    { title: 'ISO/IEC 42001:2023, Information technology: Artificial intelligence: Management system', url: 'https://www.iso.org/standard/42001' },
    { title: 'The IIA, "The IIA\'s Three Lines Model" (2020)', url: 'https://www.theiia.org/en/content/position-papers/2020/the-iias-three-lines-model-an-update-of-the-three-lines-of-defense/' },
  ],

  build(s) {
    const L = s.slider('like', { label: 'Likelihood before any control (1 to 5)', min: 1, max: 5, step: 1, value: 4 });
    const key = s.select('control', {
      label: 'Control applied',
      options: [
        { value: 'none', label: 'None: accept the risk' },
        { value: 'review', label: 'Human review of every decline' },
        { value: 'gate', label: 'Bias test gate and drift monitor' },
      ],
      value: 'review',
    });
    const c = CONTROLS[key];

    // ---- the real arithmetic
    const inh = L * IMPACT;
    const Lr = Math.max(1, L - c.dL), Ir = Math.max(1, IMPACT - c.dI);
    const res = Lr * Ir;
    const within = res <= APPETITE;
    const ratio = (t) => t[0] / t[1];
    const tests = [
      { q: 'Does it exist?', pass: c.exists, note: c.existsNote },
      { q: 'Is it enforced?', pass: c.exists && ratio(c.enforced) >= ENFORCE_MIN, note: c.exists ? `${c.enforced[0]} of ${c.enforced[1]} ${c.enforced[2]}` : 'not tested: there is nothing to enforce' },
      { q: 'Is it effective?', pass: c.exists && ratio(c.effective) >= EFFECT_MIN, note: c.exists ? `${c.effective[0]} of ${c.effective[1]} ${c.effective[2]}` : 'not tested' },
      { q: 'Is there evidence?', pass: c.exists && c.kept, note: c.exists ? c.keptNote : 'not tested' },
    ];
    const firstFail = tests.findIndex((t) => !t.pass);
    const relied = firstFail < 0;
    const failWord = ['missing', 'not enforced', 'not effective', 'no evidence'][Math.max(firstFail, 0)];
    const ok = within && (relied || !c.exists);       // accepting a risk that is within appetite is a valid treatment
    const notDone = c.exists && !relied ? `the control is ${failWord}` : `the residual score is above the appetite of ${APPETITE}`;
    const status = !c.exists ? (within ? 'accepted, within appetite' : `above appetite of ${APPETITE}`) : !relied ? `finding: ${failWord}` : within ? 'within appetite' : `above appetite of ${APPETITE}`;
    const scoreStatus = within ? `within the appetite of ${APPETITE}` : `above the appetite of ${APPETITE}`;
    const moved = c.dL ? (Lr < L ? `That moves likelihood from ${L} to ${Lr}` : `Likelihood is already at its minimum, ${L}`) : c.dI ? `That moves impact from ${IMPACT} to ${Ir}` : '';
    const cell = (l, i) => [5 - l, i - 1];
    const grid = [5, 4, 3, 2, 1].map((l) => [1, 2, 3, 4, 5].map((i) => l * i));

    // ---- phase A: the four functions and the register
    const govern = s.box({ x: 500, y: 44, w: 940, h: 52, label: 'GOVERN', sub: 'policy, roles and risk appetite: applies to all three below', tone: 'violet', opacity: 0 });
    const fn = [
      ['MAP', 'what can go wrong, and for whom'],
      ['MEASURE', 'how likely, how bad, on what evidence'],
      ['MANAGE', 'reduce, avoid, transfer or accept'],
    ].map(([label, sub], i) => s.box({ x: 165 + i * 335, y: 116, w: 290, h: 56, label, sub, tone: 'violet', opacity: 0 }));
    const f1 = s.arrow({ from: fn[0], to: fn[1], opacity: 0, progress: 0 });
    const f2 = s.arrow({ from: fn[1], to: fn[2], opacity: 0, progress: 0 });
    const useCase = s.box({ x: 165, y: 216, w: 290, h: 66, label: 'Loan approval model', sub: 'a bank scores credit applications', tone: 'blue', size: 18 });
    const intro = s.text({ x: 610, y: 300, text: 'A framework does not make the model safe.\nIt makes the risk visible, owned and checked.', size: 21, tone: 'muted' });
    const riskFrame = s.frame({ x: 165, y: 326, w: 290, h: 112, label: 'risk, in plain words', tone: 'rose', opacity: 0 });
    const riskText = s.text({ x: 165, y: 334, text: 'The model declines applicants\nfrom one group more often,\nwithout a fair reason.', size: 15, tone: 'ink', opacity: 0 });
    const owner = s.box({ x: 165, y: 432, w: 290, h: 64, label: 'Owner: Head of Retail Credit', sub: `risk appetite: a score of ${APPETITE} or less`, tone: 'violet', opacity: 0 });
    const matrix = s.matrix({ x: 512, y: 366, cell: 40, gap: 4, values: grid, range: [1, 25], showValues: true, digits: 0, tone: 'rose', rowLabels: ['5', '4', '3', '2', '1'], colLabels: ['1', '2', '3', '4', '5'], title: 'rows: likelihood · columns: impact', hl: [], opacity: 0 });
    const scoreText = s.text({ x: 512, y: 506, text: `before controls: ${L} × ${IMPACT} = ${inh}`, size: 17, weight: 600, tone: bandTone(inh), opacity: 0 });
    const bands = s.text({ x: 512, y: 534, text: '1 to 4 low · 5 to 9 medium · 10 to 16 high · 17 to 25 critical', size: 13, tone: 'muted', opacity: 0 });
    const blank = '...';
    const rows = (n) => [
      'risk     unfair group declines',
      n > 1 ? `inherent ${L} × ${IMPACT} = ${inh} ${band(inh)}` : `inherent ${blank}`,
      'owner    Head of Retail Credit',
      n > 2 ? `control  ${c.short}` : `control  ${blank}`,
      n > 3 ? `evidence ${c.evidence}` : `evidence ${blank}`,
      n > 2 ? `residual ${Lr} × ${Ir} = ${res} ${band(res)}` : `residual ${blank}`,
      n > 4 ? `status   ${status}` : n > 3 ? `status   ${within ? 'within appetite' : `above appetite of ${APPETITE}`}` : `status   ${blank}`,
    ];
    const register = s.code({ x: 835, y: 330, w: 290, size: 13, title: 'risk register · one row', lines: rows(0), opacity: 0 });
    const resBox = s.box({ x: 835, y: 484, w: 290, h: 64, label: `Residual score ${res}: ${band(res)}`, sub: scoreStatus, tone: bandTone(res), opacity: 0 });
    const phaseA = [govern, ...fn, f1, f2, useCase, riskFrame, riskText, owner, matrix, scoreText, bands, register, resBox];

    // ---- phase B: three lines of defence and the control test
    const lines = [
      ['1st line: owns and runs the risk', 'the credit team and the model developers', 'blue'],
      ['2nd line: sets policy and challenges', 'risk management and compliance', 'teal'],
      ['3rd line: audits independently', 'internal audit, reporting to the board', 'ink'],
    ].map(([label, sub, tone], i) => s.box({ x: 245, y: 120 + i * 130, w: 450, h: 92, label, sub, tone, size: 18, opacity: 0 }));
    const challenge = s.arrow({ from: lines[1], to: lines[0], fromSide: 'top', toSide: 'bottom', label: 'challenges', tone: 'teal', opacity: 0, progress: 0 });
    const audit = s.arrow({ from: lines[2], to: lines[1], fromSide: 'top', toSide: 'bottom', label: 'audits both lines', tone: 'muted', opacity: 0, progress: 0 });
    const ctl = s.box({ x: 755, y: 92, w: 450, h: 64, label: c.label, sub: c.exists ? 'run by the first line, tested by the second' : 'nothing for the second line to test', tone: 'violet', opacity: 0 });
    const testBoxes = tests.map((t, i) => s.box({ x: 755, y: 180 + i * 76, w: 450, h: 62, label: `${i + 1}  ${t.q}`, sub: t.note, tone: 'muted', opacity: 0 }));
    const toTests = s.arrow({ from: lines[1], to: testBoxes[1], fromSide: 'right', toSide: 'left', label: 'tests', tone: 'teal', opacity: 0, progress: 0 });
    const verdict = s.text({ x: 755, y: 490, text: relied ? 'All four pass: the residual score can be relied on.' : !c.exists ? `No control to test: the risk is accepted as it is,\n${within ? 'which the appetite allows.' : 'and it is above the appetite.'}` : `Stops at question ${firstFail + 1}: the residual score\ncannot be relied on until this is fixed.`, size: 16, weight: 600, tone: relied || (!c.exists && within) ? 'green' : 'rose', opacity: 0 });
    const phaseB = [...lines, challenge, audit, ctl, ...testBoxes, toTests, verdict];

    // ---- phase C: the two families of documents
    const nistFrame = s.frame({ x: 255, y: 290, w: 470, h: 440, label: 'NIST (United States) · voluntary guidance, free', tone: 'violet', opacity: 0 });
    const isoFrame = s.frame({ x: 745, y: 290, w: 470, h: 440, label: 'ISO/IEC · international standards', tone: 'teal', opacity: 0 });
    const nistRmf = s.box({ x: 255, y: 160, w: 400, h: 70, label: 'AI RMF 1.0', sub: 'NIST AI 100-1 · January 2023', tone: 'violet', size: 19, opacity: 0 });
    const nistFns = ['Govern', 'Map', 'Measure', 'Manage'].map((label, i) => s.box({ x: 105 + i * 100, y: 252, w: 92, h: 46, label, tone: 'violet', size: 15, opacity: 0 }));
    const nistGen = s.box({ x: 255, y: 346, w: 400, h: 70, label: 'Generative AI Profile', sub: 'NIST AI 600-1 · July 2024', tone: 'violet', size: 19, opacity: 0 });
    const nistNote = s.text({ x: 255, y: 444, text: 'Four functions. No certificate:\nyou adopt it and show your own evidence.', size: 15, tone: 'muted', opacity: 0 });
    const iso42 = s.box({ x: 745, y: 160, w: 400, h: 70, label: 'ISO/IEC 42001:2023', sub: 'AI management system · requirements', tone: 'teal', size: 19, opacity: 0 });
    const isoPdca = ['Plan', 'Do', 'Check', 'Act'].map((label, i) => s.box({ x: 595 + i * 100, y: 252, w: 92, h: 46, label, tone: 'teal', size: 15, opacity: 0 }));
    const iso23 = s.box({ x: 745, y: 346, w: 400, h: 70, label: 'ISO/IEC 23894:2023', sub: 'guidance on AI risk management', tone: 'teal', size: 19, opacity: 0 });
    const isoNote = s.text({ x: 745, y: 444, text: 'A repeating cycle. An accredited body\ncan audit and certify 42001, not 23894.', size: 15, tone: 'muted', opacity: 0 });
    const phaseC = [nistFrame, isoFrame, nistRmf, ...nistFns, nistGen, nistNote, iso42, ...isoPdca, iso23, isoNote];

    s.step('One AI use case', 'A bank uses a model to approve or decline consumer loans. A risk framework does not make the model safe. It gives the bank a repeatable way to find what could go wrong, decide what to do, and prove it was done.', () => {
      useCase.glow();
    });

    s.step('Govern: who decides', `Govern comes first and applies to everything else: a policy, named roles and a risk appetite. Here one person owns the risks of this model, and the bank accepts a score of ${APPETITE} or less. The other three functions work inside these rules.`, () => {
      intro.hide();
      useCase.glow(false);
      govern.show().glow();
      s.show(fn, f1, f2);
      fn.forEach((b) => b.dim());
      owner.show().pulse();
    });

    s.step('Map: what could go wrong', 'Map sets the context: what the system is for, who it affects and how it could harm them. One risk is written in plain words. The model may decline applicants from one group more often than others without a fair reason.', () => {
      govern.glow(false);
      fn.forEach((b, i) => b.dim(i !== 0));
      fn[0].glow();
      s.show(riskFrame, riskText);
      register.set({ opacity: 1, lines: rows(1), hl: [0, 2] });
    });

    s.step('Measure: score it', `Measure asks how likely and how bad, each from 1 to 5. Likelihood ${L} times impact ${IMPACT} is ${inh}, which this bank's scale calls ${band(inh)}. The score is a judgement backed by evidence such as test results, not a precise measurement.`, () => {
      fn.forEach((b, i) => b.dim(i !== 1).glow(i === 1));
      matrix.set({ opacity: 1, hl: [cell(L, IMPACT)] });
      s.show(scoreText, bands);
      register.set({ lines: rows(2), hl: [1] });
    });

    s.step('Manage: treat the risk', c.exists
      ? `Manage decides what to do. Control: ${c.label.toLowerCase()}. ${c.effect}. ${moved}, so the residual score is ${Lr} × ${Ir} = ${res}, ${band(res)}.`
      : `Manage decides what to do: reduce, avoid, transfer or accept. Here the bank adds no control and accepts the risk as it is, so the residual score stays at ${L} × ${IMPACT} = ${res}, ${band(res)}.`, () => {
      fn.forEach((b, i) => b.dim(i !== 2).glow(i === 2));
      matrix.set({ hl: [cell(L, IMPACT), cell(Lr, Ir)] });
      scoreText.set({ text: `with the control: ${Lr} × ${Ir} = ${res}`, tone: bandTone(res) });
      register.set({ lines: rows(3), hl: [3, 5] });
      resBox.show().pulse();
    });

    s.step('The register entry', `Everything lands in one row of the risk register: the risk, its score, an owner, the control, the evidence that shows the control works, and the residual score. Here the residual of ${res} is ${scoreStatus}${within ? '.' : ', so the owner must add a control or escalate.'}`, () => {
      fn.forEach((b) => b.dim(false).glow(false));
      register.set({ lines: rows(4), hl: [4, 6] });
    });

    s.step('Three lines of defence', 'Who checks that the row is true? The first line owns and runs the risk: the credit team and the model developers. The second line sets the policy and challenges them. The third line, internal audit, checks both.', () => {
      s.hide(phaseA);
      s.show(lines, challenge);
      challenge.set({ progress: 1 });
      lines[0].glow();
      ctl.show();
    });

    s.step('The second line tests', c.exists
      ? `The second line asks four questions in order: does the control exist, is it enforced, is it effective, is there evidence. ${relied ? 'Here all four pass, with a sample behind each answer.' : `Here it ${firstFail === 1 ? 'exists but is not enforced: one release went out without the test' : `fails at question ${firstFail + 1}`}.`}`
      : 'The second line asks four questions in order: does the control exist, is it enforced, is it effective, is there evidence. With no control the first answer is no, and the other three cannot be tested.', () => {
      lines[0].glow(false);
      lines[1].glow();
      toTests.set({ opacity: 1, progress: 1 });
      testBoxes.forEach((b, i) => b.set({ opacity: 1, tone: tests[i].pass ? 'green' : firstFail === i ? 'rose' : 'muted' }).dim(!relied && i > firstFail));
      verdict.show();
    });

    s.step('The third line audits', 'Internal audit is independent of both lines. It samples register rows like this one and checks that the first line ran the control and that the second line really tested it. Its findings go to the board, not to the team it audited.', () => {
      lines[1].glow(false);
      lines[2].glow();
      audit.set({ opacity: 1, progress: 1 });
    });

    s.step('Two frameworks, one loop', 'The NIST AI RMF is free, voluntary guidance built on the four functions, with a profile for generative AI. ISO/IEC 42001 is a management system standard on a plan, do, check, act cycle that can be certified. ISO/IEC 23894 is guidance on AI risk.', () => {
      s.hide(phaseB);
      s.show(phaseC);
    });

    s.step('Risk made manageable', `The use case went through govern, map, measure and manage and became one register row: ${inh} before, ${res} after. ${ok ? (c.exists ? 'The control passed its tests and the score is within appetite.' : 'It was accepted without a control because the score is within appetite.') : `It is not finished: ${notDone}.`} A risk is managed when someone owns it and can prove the control works.`, () => {
      s.hide(phaseC);
      s.show(phaseA);
      fn.forEach((b) => b.dim(false).glow(false));
      matrix.set({ hl: [cell(L, IMPACT), cell(Lr, Ir)] });
      register.set({ lines: rows(5), hl: [6] });
      resBox.set({ sub: status, tone: ok ? 'green' : bandTone(Math.max(res, 5)) });
    });
  },
};
