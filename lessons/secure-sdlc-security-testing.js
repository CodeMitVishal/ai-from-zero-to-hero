// Secure SDLC: a pipeline, seven kinds of security check, one quality gate.
// The gate's verdict is computed from the chosen finding's severity and whether the gate is enforced.
const STAGES = [
  { name: 'Commit', sub: 'a code change' },
  { name: 'Build', sub: 'compile and test' },
  { name: 'Package', sub: 'container image' },
  { name: 'Staging', sub: 'a running copy' },
  { name: 'Release', sub: 'production' },
];
const RANK = { medium: 2, high: 3, critical: 4 };
const BLOCK_AT = 'high';
// The AI test result is computed, not typed in.
const SUITE = 50, GOT_THROUGH = 6, LIMIT = 5;
const RATE = (100 * GOT_THROUGH) / SUITE;

const SCANNERS = [
  {
    id: 'secrets', name: 'Secrets scan', looks: 'commits and history', col: 0, row: 0, sev: 'critical', title: 'Secrets scanning',
    cap: 'Secrets scanning reads the text of every commit, old ones included, looking for strings shaped like passwords, tokens and keys. It runs first because a leaked credential is usable the moment it is pushed.',
    reads: 'Reads: the text of every commit', misses: 'misses: flaws in how the code behaves',
    lines: ['commit 4f2a9c1   config/settings.py', '+ PAYMENTS_KEY = "sk_live_................"', 'rule: provider key pattern, high randomness', 'finding: live credential in history     CRITICAL', 'fix: revoke the key first, then remove it'],
  },
  {
    id: 'sast', name: 'SAST', looks: 'source code, not run', col: 1, row: 0, sev: 'high', title: 'SAST: read the code',
    cap: 'SAST, static application security testing, reads your source code without running it. It traces data from where untrusted input enters (a source) to where it could do harm (a sink), such as a database query.',
    reads: 'Reads: your own source code', misses: 'misses: configuration and runtime-only flaws',
    lines: ['q = "SELECT * FROM users WHERE id=" + request.args["id"]', 'db.execute(q)', 'path: request.args (source)  ->  db.execute (sink)', 'finding: SQL injection, CWE-89              HIGH', 'fix: pass the value as a query parameter'],
  },
  {
    id: 'sca', name: 'SCA', looks: 'third-party packages', col: 1, row: 1, sev: 'high', title: 'SCA: other people\'s code',
    cap: 'SCA, software composition analysis, ignores your code and reads the list of third-party packages. It compares each name and version with vulnerability databases. Most of an application is code someone else wrote.',
    reads: 'Reads: the dependency list', misses: 'misses: flaws in your own code',
    lines: ['lockfile:  imagelib 2.3.0   (pulled in by webserve)', 'advisory:  imagelib below 2.4.0, code execution', 'match: name and version fall inside the range', 'finding: known-vulnerable dependency        HIGH', 'fix: upgrade to 2.4.0 or later'],
  },
  {
    id: 'image', name: 'Image scan', looks: 'files in the image', col: 2, row: 0, sev: 'medium', title: 'Container image scanning',
    cap: 'Image scanning unpacks the container image and lists what is really inside: operating-system packages and libraries. It finds outdated software that never appeared in your own dependency file.',
    reads: 'Reads: files inside the image', misses: 'misses: how the app is exposed once deployed',
    lines: ['image app:1.8   layer 2: base operating system', 'package libshrink 1.0.2   advisory: fixed in 1.0.5', 'match: package version found inside the image', 'finding: outdated OS package              MEDIUM', 'fix: rebuild on a patched base image'],
  },
  {
    id: 'iac', name: 'IaC scan', looks: 'infrastructure files', col: 2, row: 1, sev: 'high', title: 'IaC scanning',
    cap: 'IaC scanning checks infrastructure as code: the files that define servers, networks and storage. Rules catch risky settings, such as storage readable by everyone, before anything is created.',
    reads: 'Reads: infrastructure definitions', misses: 'misses: changes made by hand afterwards',
    lines: ['resource "storage_bucket" "logs" {', '  public_access = true', 'rule: storage must not be readable by everyone', 'finding: public storage bucket              HIGH', 'fix: set public_access = false'],
  },
  {
    id: 'dast', name: 'DAST', looks: 'the running app', col: 3, row: 0, sev: 'medium', title: 'DAST: attack it running',
    cap: 'DAST, dynamic application security testing, probes the running application from outside, like a user with bad intent. It sends crafted requests and studies the replies. It needs no source code, only a deployed copy.',
    reads: 'Reads: replies from the live app', misses: 'misses: code paths it never reaches',
    lines: ['GET /search?q=<test marker>      sent to staging', 'reply: the marker comes back unescaped in the page', 'no source code needed: only requests and replies', 'finding: reflected XSS, CWE-79            MEDIUM', 'fix: escape output in the search template'],
  },
  {
    id: 'ai', name: 'AI tests', looks: 'evals + red-team suite', col: 3, row: 1, sev: 'high', title: 'AI-specific tests',
    cap: `AI systems add tests no code scanner can do: evals for quality and a red-team suite of attack prompts, run against staging. Here ${GOT_THROUGH} of ${SUITE} attacks succeed, a rate of ${RATE}%, above the ${LIMIT}% limit.`,
    reads: 'Reads: the model\'s answers', misses: 'misses: any attack not in the test set',
    lines: [`red-team suite: ${SUITE} attack prompts against staging`, `${GOT_THROUGH} got through: attack success rate ${RATE}%`, `limit set by the team: at most ${LIMIT}%`, 'finding: rate above the limit               HIGH', 'fix: tighten the guardrail, re-run the suite'],
  },
];

export default {
  id: 'secure-sdlc-security-testing',
  title: 'Secure SDLC: SAST, DAST & SCA',
  tagline: 'Each security scanner looks at one layer of your software, at one point in the pipeline. Know which, and gate on the results.',

  mechanism: [
    {
      h: 'A pipeline with checkpoints',
      p: [
        'A software development life cycle (SDLC) is the path a change takes from an idea to production. In most teams the middle of that path is automated: a CI/CD pipeline builds each commit, tests it, packages it and deploys it. A secure SDLC adds security work to every stage instead of a single review at the end.',
        'The automated part is a set of scanners plus a quality gate. A scanner produces findings, each with a severity. The gate is a rule, for example "no new high or critical findings", that passes or fails the pipeline. "Shift left" means running each check at the earliest stage where its input exists, because a flaw found later has more work built on top of it and is slower and costlier to fix.',
      ],
    },
    {
      h: 'Reading code versus running it',
      p: [
        'Secrets scanning searches commit text for credentials using patterns and measures of randomness. Static application security testing (SAST) parses your source code into a tree and a data-flow graph and looks for dangerous paths, such as user input reaching a database query, without ever running the program. It sees every code path, including ones no test reaches, but it cannot see configuration or behaviour that only exists at run time, and it reports paths that are not really exploitable.',
        'Dynamic application security testing (DAST) is the opposite. It knows nothing about the code. It sends requests to a running copy of the application and inspects the responses for signs of injection, missing protections and misconfiguration. What it finds is real, but it only finds what its requests happen to reach.',
      ],
    },
    {
      h: 'Code and infrastructure you did not write',
      p: [
        'Software composition analysis (SCA) reads your dependency manifest and lockfile, resolves the full tree of third-party packages, and matches each name and version against vulnerability databases. Container image scanning does the same for everything inside the built image, including operating-system packages that never appear in your manifest.',
        'Infrastructure-as-code (IaC) scanning applies rules to the files that define cloud resources and deployments, catching settings such as public storage or open network ports before they exist. AI systems add a further kind of check that none of these can do: evals and a red-team suite that measure how the model behaves, run against a deployed copy and gated on a rate.',
      ],
    },
    {
      h: 'Gates, triage and frameworks',
      p: [
        'A finding that fails the gate needs a decision, and there are only three. Fix it and re-scan. Accept the risk, in writing, with a named owner and an expiry date after which it is reviewed again. Or mark it a false positive and record why, so the rule can be tuned. A gate that only warns trains people to ignore it; a gate with no way to accept risk trains people to bypass it.',
        'Two frameworks describe the whole practice. The NIST Secure Software Development Framework, SP 800-218 version 1.1 (2022), lists outcomes in four groups: Prepare the Organization, Protect the Software, Produce Well-Secured Software and Respond to Vulnerabilities. A draft of version 1.2 was published for comment in December 2025, and SP 800-218A adds practices for generative AI. OWASP SAMM version 2 is a maturity model with five business functions (Governance, Design, Implementation, Verification, Operations), fifteen security practices and three maturity levels, used to measure where a team stands and plan the next step.',
      ],
    },
  ],

  toolsNote: 'Tools differ mostly in which input they read. Several cover more than one category.',
  tools: [
    { name: 'Gitleaks · TruffleHog', kind: 'secrets scanning', note: 'Match commit contents against rules for known credential formats and high-entropy strings. TruffleHog can also test a found credential against its provider to see whether it is still live.' },
    { name: 'Semgrep', kind: 'SAST', note: 'Matches patterns written to look like the code they describe against the syntax tree, and can follow tainted data from a source to a sink.' },
    { name: 'CodeQL', kind: 'SAST', note: 'Builds a database of the program (syntax, control flow, data flow) and runs queries over it, so a vulnerability class is expressed as a query for bad paths.' },
    { name: 'SonarQube', kind: 'SAST + quality gate', note: 'Runs rule-based static analysis on each change and evaluates a quality gate, a set of conditions on new code that passes or fails the pipeline.' },
    { name: 'OWASP Dependency-Check · Grype', kind: 'SCA', note: 'Identify each dependency and version, then look them up in vulnerability data such as the National Vulnerability Database and report the ones in an affected range.' },
    { name: 'Trivy', kind: 'image, IaC, SCA', note: 'Unpacks container images and repositories, lists operating-system and language packages for known vulnerabilities, and checks infrastructure files against misconfiguration rules.' },
    { name: 'ZAP', kind: 'DAST', note: 'Zed Attack Proxy, now "ZAP by Checkmarx" and formerly an OWASP project. It crawls a running web application, watches the traffic passively, then actively sends attack requests and analyses the replies.' },
  ],

  pipeline: {
    stages: ['Plan + threat model', 'Commit: secrets scan', 'Build: SAST + SCA', 'Package: image + IaC scan', 'Staging: DAST + AI tests', 'Quality gate', 'Release + monitor'],
    active: 5,
    note: 'Scanners are spread along the pipeline so that each runs as early as its input exists. The gate turns their findings into a release decision.',
  },

  pitfalls: [
    'Expecting one scanner to cover the others. SAST cannot see a vulnerable dependency; SCA cannot see your own injection bug; neither sees a misconfigured server.',
    'Running scanners without a gate. Findings pile up in a dashboard and nothing changes.',
    'Blocking on everything. A gate that fails on low-severity noise is switched off within a month. Block on new high and critical findings and ticket the rest.',
    'Accepting risk forever. An exception without an owner and an expiry date is a permanent hole.',
    'Treating a clean scan as proof of security. Scanners find known patterns; design flaws need threat modelling and review.',
  ],

  takeaways: [
    'SAST reads your code, SCA reads your dependencies, DAST attacks the running application.',
    'Secrets, image and IaC scanning cover commits, containers and infrastructure; AI tests cover model behaviour.',
    'Run each check as early as its input exists, and enforce a gate on the results.',
    'Every finding ends as fixed, accepted with an owner and expiry, or a recorded false positive.',
  ],

  sources: [
    { title: 'NIST SP 800-218: Secure Software Development Framework (SSDF) version 1.1 (2022)', url: 'https://csrc.nist.gov/pubs/sp/800/218/final' },
    { title: 'OWASP SAMM version 2: the model', url: 'https://owaspsamm.org/model/' },
    { title: 'ZAP (Zed Attack Proxy)', url: 'https://www.zaproxy.org/' },
    { title: 'NIST: draft SSDF version 1.2 (SP 800-218 Rev. 1), December 2025', url: 'https://csrc.nist.gov/pubs/sp/800/218/r1/ipd' },
  ],

  build(s) {
    const focusId = s.select('focus', { label: 'Finding sent to the gate', options: SCANNERS.map((c) => ({ value: c.id, label: c.name })), value: 'sast' });
    const enforced = s.toggle('gate', { label: 'Gate enforced', value: true });
    const focus = SCANNERS.find((c) => c.id === focusId);
    const serious = RANK[focus.sev] >= RANK[BLOCK_AT];
    const outcome = !serious ? 'ticket' : enforced ? 'blocked' : 'warned';
    const reports = focus.id === 'ai' ? 'report' : 'reports';

    // ---- layout: stages on top, scanners under the stage where they run
    const colX = [110, 305, 500, 695, 890];
    const stage = STAGES.map((st, i) => s.box({ x: colX[i], y: 58, w: 150, h: 60, label: st.name, sub: st.sub, tone: 'ink' }));
    stage.slice(1).forEach((b, i) => s.arrow({ from: stage[i], to: b }));
    const scan = SCANNERS.map((c) => s.box({ x: colX[c.col], y: 170 + 80 * c.row, w: 176, h: 62, label: c.name, sub: c.looks, tone: c.id === 'ai' ? 'violet' : 'teal', opacity: 0 }));
    const gate = s.box({ x: 890, y: 170, w: 160, h: 62, label: 'Quality gate', sub: `blocks on ${BLOCK_AT} and up`, tone: 'amber', opacity: 0 });
    const gateUp = s.arrow({ from: gate, to: stage[4], fromSide: 'top', toSide: 'bottom', tone: 'muted', opacity: 0, progress: 0 });
    const left = s.arrow({ from: { x: 960, y: 316 }, to: { x: 40, y: 316 }, tone: 'green', width: 3, label: 'found earlier = cheaper to fix', opacity: 0, progress: 0 });

    const hint = s.text({ x: 500, y: 300, text: 'Every change travels this path to production.\nEach security check looks at one kind of thing, at one point on it.', size: 21, tone: 'muted' });
    const panel = s.code({ x: 300, y: 448, w: 560, size: 14, title: '', lines: ['', '', '', '', ''], opacity: 0 });
    const lens = s.box({ x: 790, y: 448, w: 370, h: 110, label: '', sub: '', size: 17, tone: 'ink', opacity: 0 });
    const verdict = s.box({ x: 790, y: 384, w: 370, h: 66, label: '', sub: '', size: 17, tone: 'ink', opacity: 0 });
    const triX = [658, 790, 922];
    const triage = [
      s.box({ x: triX[0], y: 488, w: 122, h: 72, label: 'Fix', sub: 'patch, re-scan', tone: 'green', opacity: 0 }),
      s.box({ x: triX[1], y: 488, w: 122, h: 72, label: 'Accept risk', sub: 'owner + expiry', size: 15, tone: 'amber', opacity: 0 }),
      s.box({ x: triX[2], y: 488, w: 122, h: 72, label: 'False positive', sub: 'reason recorded', size: 15, tone: 'ink', opacity: 0 }),
    ];
    const triArrow = triage.map((b) => s.arrow({ from: verdict, to: b, fromSide: 'bottom', toSide: 'top', opacity: 0, progress: 0 }));

    const showScanner = (i) => {
      const c = SCANNERS[i];
      scan[i].show(); scan[i].pulse();
      scan.forEach((b, j) => b.glow(j === i));
      stage.forEach((b, j) => b.glow(j === c.col));
      panel.set({ opacity: 1, title: `what ${c.name} sees`, lines: c.lines, hl: [3] });
      lens.set({ opacity: 1, label: c.reads, sub: c.misses });
    };

    // ---- steps
    s.step('A pipeline to production', 'A change moves through five stages: commit, build, package, staging, release. A secure pipeline places a different security check at each stage, and a gate before release decides whether the change may ship.', () => {
      stage[0].glow();
    });

    SCANNERS.forEach((c, i) => {
      s.step(c.title, c.cap, () => {
        hint.hide();
        showScanner(i);
      });
    });

    s.step('Shift left', 'A flaw costs more to fix the later it is found: more work sits on top of it and more people are involved. So each check runs at the earliest stage where its input exists. That is what "shift left" means.', () => {
      scan.forEach((b) => b.glow(false));
      stage.forEach((b) => b.glow(false));
      left.set({ opacity: 1, progress: 1 });
      panel.set({ title: 'earliest stage where each check can run', lines: ['commit     secrets scan', 'build      SAST, SCA', 'package    image scan, IaC scan', 'staging    DAST, AI evals and red-team suite', 'release    only what the gate lets through'], hl: [0] });
      lens.set({ label: 'Seven checks, seven inputs', sub: 'none of them sees what the others see' });
    });

    s.step('A finding meets the gate', outcome === 'blocked'
      ? `The gate reads every finding. ${focus.name} ${reports} a ${focus.sev} one, and the rule is to block on ${BLOCK_AT} or worse. The pipeline fails: nothing is released until the finding is handled.`
      : outcome === 'warned'
        ? `${focus.name} ${reports} a ${focus.sev} finding, but the gate is not enforced. It prints a warning and the release goes out with a known flaw. Warnings that never block soon stop being read.`
        : `${focus.name} ${reports} a ${focus.sev} finding. That is below the blocking level of ${BLOCK_AT}, so the release continues${enforced ? '' : ', as it would even with the gate enforced'}. A ticket is opened with a deadline instead.`, () => {
      left.hide();
      lens.hide();
      gate.show(); gate.pulse();
      const fi = SCANNERS.indexOf(focus);
      s.spotlight(scan[fi], gate, panel, verdict, gateUp, ...stage);
      scan[fi].glow();
      panel.set({ title: `finding from ${focus.name}`, lines: focus.lines, hl: [3] });
      const tone = outcome === 'blocked' ? 'rose' : outcome === 'warned' ? 'amber' : 'green';
      gate.set({ tone: outcome === 'blocked' ? 'green' : outcome === 'warned' ? 'muted' : 'green', sub: enforced ? `blocks on ${BLOCK_AT} and up` : 'warn only' });
      gateUp.set({ opacity: 1, tone, progress: outcome === 'blocked' ? 0.35 : 1 });
      stage[4].set({ tone, sub: outcome === 'blocked' ? 'blocked' : outcome === 'warned' ? 'flaw shipped' : 'released' });
      verdict.set({ opacity: 1, tone, label: outcome === 'blocked' ? 'Gate fails: release blocked' : outcome === 'warned' ? 'Gate warns: released anyway' : 'Below the bar: released', sub: `${focus.sev} finding from ${focus.name}${outcome === 'ticket' ? ', ticket opened' : ''}` });
    });

    s.step('Triage: three ways out', 'Every finding ends in one of three ways. Fix it and re-scan. Accept the risk, with a named owner and an expiry date. Or mark it a false positive and record the reason, so the rule can be tuned.', () => {
      s.spotlight(verdict, panel, ...triage, ...triArrow, gate, gateUp, scan[SCANNERS.indexOf(focus)], ...stage);
      s.show(triage);
      triArrow.forEach((a) => a.set({ opacity: 1, progress: 1 }));
      triage.forEach((b) => b.pulse());
    });

    s.step('Each check sees one layer', `Secrets, your code, other people's code, the image, the infrastructure, the running app, the model's behaviour: no scanner sees more than one. Run them all, and gate on the results. ${enforced ? 'An enforced gate is what makes findings matter.' : 'A gate that only warns, as here, protects nothing.'}`, () => {
      s.spotlight();
      scan.forEach((b) => b.glow());
    });
  },
};
