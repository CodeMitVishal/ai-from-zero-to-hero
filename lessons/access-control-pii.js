// Access control and PII redaction on one HR assistant.
// Part 1: six chunks, each with an access-control list; the retriever filters by the asking
// user's groups before it ranks. Part 2: one passage is scanned for personal data with
// patterns, a real Luhn checksum and a (stand-in) name recogniser, then tokenised.
const CHUNKS = [
  { title: 'Holiday policy', acl: ['everyone'], sim: 0.21 },
  { title: 'Expenses guide', acl: ['everyone'], sim: 0.34 },
  { title: 'Bonus scheme rules', acl: ['everyone'], sim: 0.72 },
  { title: 'Salary bands', acl: ['hr'], sim: 0.84 },
  { title: 'Bonus list by person', acl: ['hr', 'finance'], sim: 0.91 },
  { title: 'Board minutes', acl: ['executives'], sim: 0.58 },
];
// Similarities are hand-picked stand-ins for cosine scores from an embedding model.
const USERS = [
  { name: 'Asha', role: 'engineer', groups: ['everyone', 'engineering'] },
  { name: 'Ben', role: 'HR partner', groups: ['everyone', 'hr'] },
  { name: 'Chloe', role: 'finance analyst', groups: ['everyone', 'finance'] },
];
const TOP_K = 2;

const RAW = [
  'Maria Gomez (maria.gomez@example.com, tel +44 20 7946 0958)',
  'claimed on card 4111 1111 1111 1111, claim ref 1234 5678 9012 3456.',
];
const KNOWN_NAMES = ['Maria Gomez']; // stands in for a named-entity recognition model
const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/;
const PHONE = /\+\d{2} \d{2} \d{4} \d{4}/;
const DIGITS16 = /\b\d{4} \d{4} \d{4} \d{4}\b/g;

/** Luhn checksum: from the right, double every second digit, subtract 9 if over 9, and add up. */
function luhnSum(str) {
  const d = str.replace(/\D/g, '').split('').reverse().map(Number);
  return d.reduce((sum, v, i) => sum + (i % 2 ? (v * 2 > 9 ? v * 2 - 9 : v * 2) : v), 0);
}

export default {
  id: 'access-control-pii',
  title: 'Access control and PII redaction',
  tagline: 'Filter what retrieval may return by who is asking, and mask personal data before it reaches the model or the logs.',

  mechanism: [
    {
      h: 'Who is asking, and what may they see',
      p: [
        'Authentication establishes who the user is. In a company this is usually single sign-on: an identity provider confirms the login and hands the application a signed statement of the user\'s identity and group memberships, using SAML or OpenID Connect.',
        'Authorisation decides what that identity may read or do. Role-based access control attaches permissions to roles such as "HR partner". Attribute-based access control evaluates rules over attributes of the user and the resource, such as department, region or document classification, together with conditions of the environment, such as the time of day or the network a request comes from.',
      ],
    },
    {
      h: 'Enforce it in retrieval, not in the prompt',
      p: [
        'At indexing time every chunk keeps the access-control list of the document it came from. At question time the retriever takes the asking user\'s groups and filters the candidate chunks first, then ranks what is left. Text the user may not read never enters the prompt.',
        'The alternative, retrieving everything and instructing the model to withhold what the user should not see, does not hold. A model that has been shown a salary can be talked into repeating it. The same rule applies to agents: a tool call should run with the user\'s own delegated, least-privilege credentials, not with a powerful service account.',
      ],
      formula: 'candidates = { chunk : chunk.acl ∩ user.groups ≠ ∅ }     then     top-k by similarity',
    },
    {
      h: 'Finding personal data',
      p: [
        'Personally identifiable information (PII) is detected by combining methods. Pattern rules catch things with a regular shape: email addresses, phone numbers, card and account numbers. A checksum then removes false alarms: real payment card numbers satisfy the Luhn check, most random 16-digit strings do not.',
        'Names, addresses and other free-form entities have no fixed shape, so they need a named-entity recognition model. That model has false negatives. Detection lowers the amount of personal data that gets through; it does not guarantee zero.',
      ],
      formula: 'Luhn: from the right, double every second digit (subtract 9 if > 9), sum all digits; valid if sum mod 10 = 0',
    },
    {
      h: 'Redact, mask or tokenise',
      p: [
        'A detected value can be removed, partly masked, or replaced by a placeholder token such as <PERSON_1>. If the mapping from token to value is kept in a protected store, the replacement is reversible: the model works with tokens, and authorised code restores the real values in the final output.',
        'Apply this before the text is sent to a model and before it is written anywhere. Logs, traces, caches and evaluation sets hold the same text as the prompt and need the same protection. Record who accessed what in an audit trail.',
      ],
    },
  ],

  toolsNote: 'Identity and policy tools decide who may see what; detection tools find and replace personal data. Most deployments need one from each group.',
  tools: [
    { name: 'Okta · Microsoft Entra ID', kind: 'identity provider', note: 'Authenticate the user once and issue signed SAML assertions or OpenID Connect tokens that carry identity and group claims. The application trusts the signature instead of handling passwords.' },
    { name: 'Vector store filters', kind: 'retrieval', note: 'Most vector databases accept a metadata filter with the query, and pgvector queries are ordinary SQL that can use WHERE clauses and Postgres row-level security. This is where the per-chunk access list is applied.' },
    { name: 'Open Policy Agent', kind: 'policy as code', note: 'A general policy engine. Rules are written in the Rego language, the application sends a JSON description of the request, and the engine returns allow or deny.' },
    { name: 'OpenFGA · SpiceDB', kind: 'fine-grained authorisation', note: 'Store relationships such as "Ben is a member of HR" and "HR can view Salary bands", and answer "may this user view this object?" by walking that graph. Both follow the design of Google\'s Zanzibar system.' },
    { name: 'Microsoft Presidio', kind: 'PII detection', note: 'An open-source analyser that runs pattern recognisers, checksum validators and a named-entity model over text, plus an anonymiser that replaces, masks, hashes or encrypts each detected span.' },
    { name: 'Google Cloud Sensitive Data Protection · Amazon Comprehend and Macie', kind: 'managed service', note: 'Cloud services that detect built-in types of sensitive data in text or in stored files. Google\'s service can also de-identify what it finds, including by tokenisation.' },
  ],

  pipeline: {
    stages: ['Sign in (SSO)', 'Question', 'Filter by permissions', 'Retrieve & rank', 'Redact PII', 'Model', 'Restore & answer', 'Audit log'],
    active: 2,
    note: 'Permission filtering sits in front of ranking, and redaction sits in front of the model and of every log. Both are code that runs on each request, not instructions to the model.',
  },

  pitfalls: [
    'Relying on the model to withhold data it has been shown. Enforce permissions in the retrieval and tool layers, where a rule cannot be argued with.',
    'Building the index with an administrator account and no per-chunk access list. Everything that account could read is now retrievable by every user.',
    'Treating PII detection as complete. Recognisers miss unusual names and formats, so limit what is collected and retained as well.',
    'Redacting so much that the task breaks. If the answer needs the real value, use reversible tokens and restore them for authorised users.',
    'Protecting the prompt but not the logs. Traces, caches and evaluation sets contain the same sensitive text.',
  ],

  takeaways: [
    'Authentication says who the user is; authorisation says what they may see or do.',
    'Filter retrieval by the asking user\'s permissions before ranking, so unauthorised text never reaches the prompt.',
    'Detect PII with patterns, checksums and a name recogniser together, and expect some misses.',
    'Tokenise before text is sent or logged, and keep the mapping in a protected store if you need the values back.',
  ],

  sources: [
    { title: 'Microsoft Presidio documentation', url: 'https://microsoft.github.io/presidio/' },
    { title: 'OWASP Top 10 for LLM Applications (2026 edition)', url: 'https://genai.owasp.org/top-10-for-llm-applications-2026/' },
    { title: 'Open Policy Agent documentation', url: 'https://www.openpolicyagent.org/docs' },
    { title: 'OpenFGA documentation', url: 'https://openfga.dev/docs' },
    { title: 'Hu et al., NIST SP 800-162, "Guide to Attribute Based Access Control (ABAC) Definition and Considerations" (2014)', url: 'https://doi.org/10.6028/NIST.SP.800-162' },
  ],

  build(s) {
    const who = s.select('user', { label: 'Who is asking', options: USERS.map((x) => ({ value: x.name, label: `${x.name} (${x.role})` })), value: 'Asha' });
    const filterOn = s.toggle('filter', { label: 'Filter by permissions before ranking', value: true });
    const user = USERS.find((x) => x.name === who) || USERS[0];

    // ---- part 1: the real filter and ranking
    const allowed = CHUNKS.map((c) => c.acl.some((g) => user.groups.includes(g)));
    const nAllowed = allowed.filter(Boolean).length;
    const nDenied = CHUNKS.length - nAllowed;
    const rank = (ok) => CHUNKS.map((c, i) => i).filter(ok).sort((a, b) => CHUNKS[b].sim - CHUNKS[a].sim).slice(0, TOP_K);
    const topRaw = rank(() => true);
    const top = filterOn ? rank((i) => allowed[i]) : topRaw;
    const leaked = top.filter((i) => !allowed[i]);
    const names = (ids) => ids.map((i) => CHUNKS[i].title);
    const rawBlocked = topRaw.filter((i) => !allowed[i]);

    // ---- part 2: the real detection
    const text = RAW.join(' ');
    const email = text.match(EMAIL)[0];
    const phone = text.match(PHONE)[0];
    const sixteen = text.match(DIGITS16); // two 16-digit strings
    const sums = sixteen.map(luhnSum);
    const isCard = sums.map((v) => v % 10 === 0);
    const name = KNOWN_NAMES.find((n) => text.includes(n));
    const found = [
      { span: name, how: 'no fixed shape: found by a name recogniser', token: '<PERSON_1>', mask: true },
      { span: email, how: 'pattern: text@domain', token: '<EMAIL_1>', mask: true },
      { span: phone, how: 'pattern: phone number', token: '<PHONE_1>', mask: true },
      ...sixteen.map((d, i) => ({
        span: d,
        how: `16 digits, Luhn sum ${sums[i]}: ${sums[i]} mod 10 = ${sums[i] % 10}`,
        token: isCard[i] ? '<CARD_1>' : 'not a card: keep',
        mask: isCard[i],
      })),
    ];
    const nMasked = found.filter((f) => f.mask).length;
    const redacted = RAW.map((line) => found.reduce((l, f) => (f.mask ? l.replace(f.span, f.token) : l), line));

    // ---- layout, part 1
    const rowY = (i) => 166 + 56 * i;
    const userBox = s.box({ x: 150, y: 52, w: 260, h: 62, label: `${user.name} · ${user.role}`, sub: 'signed in through single sign-on', tone: 'ink' });
    const query = s.box({ x: 635, y: 52, w: 650, h: 62, label: '“What bonus will senior engineers get this year?”', sub: 'question to the HR assistant', tone: 'amber' });
    const bars = s.bars({
      x: 400, y: 292, w: 600, h: 364, horizontal: true, labels: CHUNKS.map((c) => c.title), values: CHUNKS.map(() => 0), max: 1, labelW: 210,
      title: 'six indexed chunks · similarity to the question', tone: 'blue', hlTone: 'amber',
    });
    const aclHead = s.text({ x: 790, y: 127, text: 'may be read by', size: 14, tone: 'muted', opacity: 0 });
    const acls = CHUNKS.map((c, i) => s.box({ x: 790, y: rowY(i), w: 150, h: 40, label: c.acl.join(', '), mono: true, size: 14, tone: 'ink', opacity: 0 }));
    const markHead = s.text({ x: 925, y: 127, text: `for ${user.name}`, size: 14, tone: 'muted', opacity: 0 });
    const marks = CHUNKS.map((c, i) => s.text({ x: 925, y: rowY(i), text: allowed[i] ? 'allowed' : 'denied', size: 15, weight: 600, tone: allowed[i] ? 'green' : 'rose', opacity: 0 }));
    const prompt = s.box({
      x: 500, y: 508, w: 800, h: 54, opacity: 0, tone: leaked.length ? 'rose' : 'green',
      label: `Context sent to the model: ${names(top).join(' + ')}`,
      sub: leaked.length ? `${leaked.length} of ${TOP_K} chunks are ones ${user.name} is not allowed to read` : `both chunks are ones ${user.name} is allowed to read`,
    });
    const part1 = [userBox, query, bars, aclHead, markHead, prompt, ...acls, ...marks];

    // ---- layout, part 2
    const rawPanel = s.code({ x: 500, y: 96, w: 940, size: 16, title: 'a passage on its way to the model', lines: RAW, opacity: 0 });
    const dy = (i) => 188 + 50 * i;
    const hint = s.text({ x: 500, y: 330, size: 21, tone: 'muted', opacity: 0, text: 'A person can spot the name, the email, the phone and the card number.\nThe pipeline has to find them without a person reading every passage.' });
    const spans = found.map((f, i) => s.box({ x: 185, y: dy(i), w: 310, h: 40, radius: 20, mono: true, size: 15, label: f.span, tone: 'blue', opacity: 0 }));
    const hows = found.map((f, i) => s.text({ x: 362, y: dy(i), anchor: 'start', size: 15, text: f.how, tone: 'ink', opacity: 0 }));
    const verdicts = found.map((f, i) => s.box({ x: 860, y: dy(i), w: 200, h: 40, radius: 20, mono: true, size: 15, label: f.token, tone: f.mask ? 'teal' : 'muted', opacity: 0 }));
    const redPanel = s.code({ x: 500, y: 478, w: 940, size: 16, title: 'what the model and the logs receive', lines: redacted, opacity: 0 });
    const flowX = s.u.spread(4, 500, 236);
    const flow = [
      s.box({ x: flowX[0], y: 290, w: 204, h: 86, label: 'Authenticate', sub: `${user.name}: ${user.groups.length} groups`, tone: 'ink', opacity: 0 }),
      s.box({ x: flowX[1], y: 290, w: 204, h: 86, label: 'Filter by permission', sub: filterOn ? `${nAllowed} of ${CHUNKS.length} chunks pass` : 'switched off: 6 of 6 pass', tone: filterOn ? 'green' : 'rose', opacity: 0 }),
      s.box({ x: flowX[2], y: 290, w: 204, h: 86, label: 'Redact PII', sub: `${nMasked} masked, ${found.length - nMasked} kept`, tone: 'teal', opacity: 0 }),
      s.box({ x: flowX[3], y: 290, w: 204, h: 86, label: 'Model + logs', sub: 'see tokens only', tone: 'violet', opacity: 0 }),
    ];
    const flowArrows = [0, 1, 2].map((i) => s.arrow({ from: flow[i], to: flow[i + 1], opacity: 0, progress: 0 }));
    const showRow = (i) => { spans[i].show(); hows[i].show(); };

    s.step('A question for the HR assistant', `${user.name}, ${/^([aeiou]|HR\b)/i.test(user.role) ? 'an' : 'a'} ${user.role}, asks about bonuses. The assistant answers from six indexed chunks. Some are public inside the company. Some are not.`, () => {
      query.glow();
    });

    s.step('First: who is asking', `Single sign-on tells the app who this is and which groups they belong to. ${user.name} is in: ${user.groups.join(', ')}. That is authentication. It says nothing yet about what ${user.name} may read.`, () => {
      query.glow(false);
      userBox.set({ sub: `groups: ${user.groups.join(', ')}` }).glow();
    });

    s.step('Every chunk carries a list', 'When a document was indexed, each of its chunks kept the access-control list of the source: the groups allowed to read it. Authorisation will compare that list with the user\'s groups.', () => {
      userBox.glow(false);
      aclHead.show();
      acls.forEach((a) => a.show());
    });

    s.step('Similarity alone', `Rank by meaning only and the top ${TOP_K} are "${names(topRaw)[0]}" (${CHUNKS[topRaw[0]].sim}) and "${names(topRaw)[1]}" (${CHUNKS[topRaw[1]].sim}). ${rawBlocked.length ? `${user.name} may not read ${rawBlocked.length === 2 ? 'either of them' : `"${names(rawBlocked)[0]}"`}.` : `${user.name} may read both.`}`, () => {
      bars.set({ values: CHUNKS.map((c) => c.sim), hl: topRaw });
    });

    s.step(filterOn ? 'Filter before ranking' : 'The filter is off', filterOn
      ? `Compare each list with ${user.name}'s groups. ${nAllowed} of ${CHUNKS.length} chunks share a group and stay. The other ${nDenied} ${nDenied === 1 ? 'is' : 'are'} dropped from the candidates before any ranking happens, so ${nDenied === 1 ? 'its bar falls' : 'their bars fall'} to zero.`
      : `Compare each list with ${user.name}'s groups: ${nDenied} ${nDenied === 1 ? 'chunk' : 'chunks'} should be denied. But the filter is switched off, so all ${CHUNKS.length} stay in the ranking. Nothing downstream will remove them.`, () => {
      markHead.show();
      marks.forEach((m) => m.show());
      acls.forEach((a, i) => a.tone(allowed[i] ? 'green' : 'rose'));
      bars.set({ values: CHUNKS.map((c, i) => (filterOn && !allowed[i] ? 0 : c.sim)), hl: [] });
    });

    s.step(leaked.length ? 'Restricted text leaks' : 'Top-k of what is left', leaked.length
      ? `The top ${TOP_K} go into the prompt, and ${leaked.length} of them ${leaked.length > 1 ? 'are' : 'is'} restricted. Once the model has read "${names(leaked)[0]}", an instruction to keep it secret is only a request. Turn the filter back on.`
      : `The top ${TOP_K} of the remaining chunks go into the prompt: "${names(top)[0]}" and "${names(top)[1]}". The model cannot leak a chunk it was never shown, which is why the rule lives in retrieval and not in the prompt.`, () => {
      bars.set({ hl: top, hlTone: leaked.length ? 'rose' : 'amber' });
      prompt.show().pulse();
    });

    s.step('Now the text itself', 'Permission to read a passage is not the end. This one holds personal data that the model provider and your logs do not need. The next job is to find it.', () => {
      s.hide(part1);
      rawPanel.set({ opacity: 1, y: 200 });
      hint.show();
    });

    s.step('Patterns catch regular shapes', 'An email address and a phone number have a predictable form, so a pattern rule (a regular expression) finds them reliably and cheaply.', () => {
      hint.hide();
      rawPanel.set({ y: 96 });
      showRow(1); showRow(2);
    });

    s.step('A checksum removes false alarms', `Two 16-digit strings match the card pattern. The Luhn check separates them: the first sums to ${sums[0]}, divisible by 10, so it is a card number. The second sums to ${sums[1]}, so it is just a claim reference and is left alone.`, () => {
      showRow(3); showRow(4);
      spans[4].tone('muted');
    });

    s.step('Names need a model', 'A name has no fixed shape, so no pattern can find it. A named-entity recognition model labels it as a person. These models miss some names, so treat detection as risk reduction, not a guarantee.', () => {
      showRow(0);
      spans[0].pulse();
    });

    s.step('Replace with tokens', `Each of the ${nMasked} detected values is swapped for a placeholder. The mapping is kept in a protected store, so authorised code can put the real values back in the final answer. The model and the logs only ever see tokens.`, () => {
      verdicts.forEach((v) => v.show());
      redPanel.show().pulse();
    });

    s.step('Two guards, both in code', `Before retrieval: ${filterOn ? `filter by who is asking (${nAllowed} of ${CHUNKS.length} chunks for ${user.name})` : 'a permission filter, switched off here, so everything passes'}. Before the model and the logs: mask personal data. Neither guard is an instruction the model could ignore.`, () => {
      s.hide(spans, hows, verdicts);
      flow.forEach((f) => f.show());
      flowArrows.forEach((a) => a.set({ opacity: 1, progress: 1 }));
    });
  },
};
