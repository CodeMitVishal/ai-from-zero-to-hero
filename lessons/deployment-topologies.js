// Deployment topologies: the same three parts (app, data, model) placed on either side of
// the customer's trust boundary. Each topology is a row of 0/1 answers to four questions;
// the customer's requirement picks the first row that passes.
const QUESTIONS = ['shared', 'data', 'logs', 'updates'];
const CHIPS = ['Shared instance', 'Data + prompts leave', 'Vendor sees logs', 'Updates over network'];
const TOPO = [
  { name: 'Multi-tenant SaaS', row: 'SaaS', open: [1, 1, 1, 1], note: 'vendor runs everything and ships updates continuously' },
  { name: 'Single-tenant', row: 'single-tenant', open: [0, 1, 1, 1], note: 'same, but one instance per customer to run and patch' },
  { name: 'Customer cloud account (VPC)', row: 'customer VPC', open: [0, 0, 1, 1], note: 'customer\'s cloud; vendor deploys remotely and sees less' },
  { name: 'On-premises', row: 'on-prem', open: [0, 0, 0, 1], note: 'customer hardware and GPUs; upgrades wait for their team' },
  { name: 'Air-gapped', row: 'air-gapped', open: [0, 0, 0, 0], note: 'self-hosted models only; updates by signed offline bundle' },
];
const REQS = [
  { value: 'none', label: 'No constraint', allow: [1, 1, 1, 1] },
  { value: 'dedicated', label: 'Our own instance, not shared', allow: [0, 1, 1, 1] },
  { value: 'data', label: 'Data stays in our own account', allow: [0, 0, 1, 1] },
  { value: 'logs', label: 'Nothing leaves, logs included', allow: [0, 0, 0, 1] },
  { value: 'offline', label: 'No internet connection at all', allow: [0, 0, 0, 0] },
];
const SUBS = [
  ['no: dedicated', 'yes: other tenants'],
  ['no: stays inside', 'yes: held by vendor'],
  ['no', 'yes'],
  ['no: offline bundle', 'yes'],
];

export default {
  id: 'deployment-topologies',
  title: 'Deployment topologies',
  tagline: 'SaaS, customer cloud, on-premises, air-gapped: where the app, the data and the model run, and what crosses the boundary.',

  mechanism: [
    {
      h: 'Three parts and a boundary',
      p: [
        'An AI application has three parts that have to run somewhere: the application itself (API, retrieval, orchestration), the customer\'s data, and the model. A deployment topology is a decision about which side of the customer\'s network boundary each part sits on.',
        'Once the parts are placed, you can list what crosses the boundary: documents and prompts going out, model calls, logs and usage metrics flowing back to the vendor, and software updates coming in. Security reviews are mostly about that list.',
      ],
    },
    {
      h: 'The five common placements',
      p: [
        'Multi-tenant SaaS: one deployment in the vendor\'s cloud serves every customer, separated by tenant identifiers in software. Single-tenant: each customer gets a dedicated instance, still in the vendor\'s cloud and still run by the vendor.',
        'Customer cloud account, often called VPC or bring-your-own-cloud: the software is installed inside the customer\'s own cloud account and reaches a model through that cloud\'s managed model service or a private endpoint. On-premises: the customer\'s data centre and hardware. Air-gapped: no internet connection at all, so software, model weights and updates arrive as signed offline bundles and the model is self-hosted.',
        'Real deployments mix these. An on-premises application can still call a hosted model over the network, which puts the prompt back on the list of things that cross. The animation uses the plain version of each.',
      ],
    },
    {
      h: 'What moving along the list costs',
      p: [
        'Each step from SaaS towards air-gapped gives the customer more control and more isolation. It also removes something the vendor relied on: the ability to deploy a fix in minutes, to see errors and traces as they happen, and to run one version for everyone.',
        'So operating cost rises, upgrades lag, and debugging happens through exported logs or a screen share. In an air-gapped site hosted model APIs are unavailable, so the choice of model is limited to open-weight models that fit on the GPUs the customer has.',
      ],
    },
    {
      h: 'Who decides',
      p: [
        'Engineers rarely choose the topology. Data-residency rules, sector regulation and the customer\'s security policy state what may leave the boundary, and the topology follows.',
        'The practical rule is the one the animation computes: write the requirement as a list of things that must not cross, then take the least isolated topology that satisfies it, because every further step is paid for in operations.',
      ],
      formula: 'choose the first topology t with  open(t, q) ≤ allowed(q)  for every question q',
    },
  ],

  toolsNote: 'The same application has to install cleanly in all of these places. These tools make the install repeatable or supply the model inside the boundary.',
  tools: [
    { name: 'Kubernetes + Helm', kind: 'orchestration', note: 'Kubernetes runs the same containers on any cloud or in a private data centre. A Helm chart bundles the manifests with per-environment values, so one release can be installed with different settings in each customer environment.' },
    { name: 'Terraform', kind: 'infrastructure as code', note: 'Declares networks, clusters, storage and identity rules in files and applies the difference, so the stack can be stood up the same way in a customer\'s cloud account as in your own.' },
    { name: 'Amazon Bedrock · Gemini Enterprise Agent Platform · Microsoft Foundry', kind: 'managed model service', note: 'Model APIs offered by the cloud provider itself (Google\'s is the successor to Vertex AI, announced in 2026; Microsoft\'s was called Azure AI Foundry until late 2025). A customer-cloud deployment can call them from inside the customer\'s account, often over a private network endpoint, instead of sending prompts to the application vendor.' },
    { name: 'vLLM · Ollama', kind: 'self-hosted inference', note: 'Serve open-weight models on hardware you control. vLLM is a GPU inference server with an OpenAI-compatible HTTP API; Ollama packages and runs models locally. This is what "the model" means on-premises or behind an air gap.' },
    { name: 'Replicated', kind: 'packaging', note: 'Wraps a Kubernetes application into an installer for customer-managed environments, including bundles that can be carried into a site with no internet connection.' },
    { name: 'Palantir Apollo', kind: 'continuous delivery', note: 'A delivery system built to roll software out to many separate environments, including disconnected ones, while tracking which version each one runs.' },
  ],

  pipeline: {
    stages: ['Scope the use case', 'Integrate data', 'Build', 'Evaluate', 'Choose topology & deploy', 'Monitor', 'Feed back'],
    active: 4,
    note: 'The topology is fixed by the customer\'s constraints, but it is felt everywhere else: which models you may use, how you ship fixes and how much monitoring data you get back.',
  },

  pitfalls: [
    'Treating the topology as an engineering preference. It is usually set by regulation, data residency or the customer\'s security team, so ask before you design.',
    'Promising on-premises or air-gapped delivery with an architecture that depends on a hosted model API. Behind an air gap the model must be one you can ship and run on the customer\'s GPUs.',
    'Forgetting what you lose. Without live telemetry you need a plan for getting logs out, and without continuous deployment every fix becomes a versioned release someone has to install.',
    'Assuming a model call inside the customer\'s cloud is automatically private. Check which account, region and network path the call uses, and what the provider retains.',
  ],

  takeaways: [
    'A topology is a placement of app, data and model on either side of the customer\'s boundary.',
    'Describe it by what crosses that boundary: data, prompts, logs and updates.',
    'More isolation means more operational cost, slower upgrades and less visibility for the vendor.',
    'The customer\'s requirement decides: pick the least isolated topology that satisfies it.',
  ],

  sources: [
    { title: 'Gergely Orosz, The Pragmatic Engineer, "What are Forward Deployed Engineers, and why are they so in demand?" (2025)', url: 'https://newsletter.pragmaticengineer.com/p/forward-deployed-engineers' },
    { title: 'Chip Huyen, "Designing Machine Learning Systems": chapter summaries', url: 'https://raw.githubusercontent.com/chiphuyen/dmls-book/main/summary.md' },
    { title: 'Helm documentation', url: 'https://helm.sh/docs/' },
    { title: 'vLLM documentation', url: 'https://docs.vllm.ai/' },
  ],

  build(s) {
    const { u } = s;
    const reqKey = s.select('req', { label: 'Customer requirement', options: REQS.map((r) => ({ value: r.value, label: r.label })), value: 'data' });
    const req = REQS.find((r) => r.value === reqKey) || REQS[2];

    // the real computation: which topologies satisfy the requirement, and the first that does
    const passes = TOPO.map((t) => t.open.every((o, j) => o <= req.allow[j]));
    const chosen = passes.indexOf(true);
    const openCount = TOPO.map((t) => u.sum(t.open));
    const nPass = passes.filter(Boolean).length;

    // ---- diagram: two zones, three parts, the people who use it
    const VX = 320, CX = 640; // column of app / model / data on the vendor side and on the customer side
    const title = s.text({ x: 30, y: 27, anchor: 'start', size: 21, weight: 600, text: 'Where should each part run?' });
    const counter = s.text({ x: 970, y: 27, anchor: 'end', size: 16, tone: 'amber', text: '', opacity: 0 });
    const reqText = s.text({ x: 560, y: 27, size: 15, tone: 'violet', text: `Requirement: ${req.label}`, opacity: 0 });
    const vFrame = s.frame({ x: 220, y: 245, w: 400, h: 380, label: 'Vendor\'s cloud', tone: 'muted' });
    const cFrame = s.frame({ x: 710, y: 245, w: 540, h: 380, label: 'Customer\'s network', tone: 'green' });
    const users = s.box({ x: 880, y: 245, w: 160, h: 70, label: 'Claims handlers', sub: 'customer staff', tone: 'ink' });
    const app = s.box({ x: VX, y: 245, w: 160, h: 70, label: 'Assistant', sub: 'app + retrieval', tone: 'teal' });
    const model = s.box({ x: VX, y: 120, w: 160, h: 70, label: 'Model', sub: 'hosted model API', tone: 'violet' });
    const data = s.box({ x: CX, y: 370, w: 160, h: 70, label: 'Claim files', sub: 'customer data', tone: 'blue' });
    const others = s.box({ x: 115, y: 245, w: 160, h: 70, label: 'Other customers', sub: 'same instance', tone: 'muted', opacity: 0 });
    const ops = s.box({ x: 220, y: 245, w: 170, h: 70, label: 'Vendor', sub: 'releases + monitoring', tone: 'ink', opacity: 0 });
    const aUser = s.arrow({ from: users, to: app, tone: 'amber', width: 2.5, label: 'questions + claim files', opacity: 0, progress: 0 });
    const aModel = s.arrow({ from: app, to: model, tone: 'violet', opacity: 0, progress: 0 });
    const aData = s.arrow({ from: app, to: data, tone: 'blue', opacity: 0, progress: 0 });
    const aOthers = s.arrow({ from: others, to: app, opacity: 0, progress: 0 });
    const aRel = s.arrow({ from: { x: 312, y: 228 }, to: { x: 553, y: 228 }, tone: 'amber', width: 2.5, label: 'releases', opacity: 0, progress: 0 });
    const aTel = s.arrow({ from: { x: 553, y: 264 }, to: { x: 312, y: 264 }, tone: 'amber', width: 2.5, label: 'usage metrics', opacity: 0, progress: 0 });
    const chips = u.spread(4, 500, 240).map((x, j) => s.box({ x, y: 500, w: 225, h: 62, label: CHIPS[j], sub: '', tone: 'amber', opacity: 0 }));
    const diagram = [title, vFrame, cFrame, users, app, model, data];

    // ---- summary: the staircase of what stays open in each topology
    const mat = s.matrix({
      x: 300, y: 322, cell: 64, gap: 8, values: TOPO.map((t) => t.open), range: [0, 1], showValues: true, digits: 0, tone: 'amber',
      rowLabels: TOPO.map((t) => t.row), colLabels: QUESTIONS, title: '1 = shared with, or open to, the vendor side', opacity: 0,
    });
    const rowY = (r) => 322 - 176 + 32 + r * 72;
    const marks = TOPO.map((t, r) => s.text({ x: 472, y: rowY(r), size: 22, weight: 700, text: passes[r] ? '✓' : '✗', tone: passes[r] ? 'green' : 'rose', opacity: 0 }));
    const notes = TOPO.map((t, r) => s.text({ x: 502, y: rowY(r), anchor: 'start', size: 16, text: t.note, tone: 'muted', opacity: 0 }));
    const banner = s.box({ x: 500, y: 50, w: 620, h: 50, label: `Requirement: ${req.label}`, tone: 'violet', opacity: 0 });

    // Put the diagram into topology k. Positions, labels and arrows all follow from k.
    const place = (k) => {
      const t = TOPO[k];
      const inside = k >= 2; // app, data and model inside the customer boundary
      const col = inside ? CX : VX;
      title.set({ text: t.name });
      counter.set({ text: `links to the vendor side: ${openCount[k]} of 4` });
      app.set({ x: col, sub: k === 0 ? 'shared instance' : k === 1 ? 'dedicated instance' : 'runs here' });
      model.set({ x: col, sub: k < 2 ? 'hosted model API' : k === 2 ? 'cloud\'s model service' : 'self-hosted weights' });
      data.set({ x: col, sub: inside ? 'stays in place' : 'copy held by vendor' });
      cFrame.set({ label: ['Customer\'s network', 'Customer\'s network', 'Customer\'s cloud account', 'Customer\'s data centre', 'Customer\'s data centre · no internet link'][k] });
      others.set({ opacity: k === 0 ? 1 : 0 });
      aOthers.set({ opacity: k === 0 ? 1 : 0, progress: k === 0 ? 1 : 0 });
      ops.set({ opacity: inside ? 1 : 0, sub: k === 4 ? 'builds signed bundles' : k === 3 ? 'publishes releases' : 'releases + monitoring' });
      aUser.set({ opacity: 1, progress: 1, tone: inside ? 'muted' : 'amber', label: inside ? '' : 'questions + claim files' });
      aModel.set({ opacity: 1, progress: 1 });
      aData.set({ opacity: 1, progress: 1 });
      aRel.set({ opacity: inside ? 1 : 0, progress: inside ? 1 : 0, dashed: k === 4, tone: k === 4 ? 'ink' : 'amber', label: k === 4 ? 'signed bundle, carried in' : 'releases' });
      aTel.set({ opacity: k === 2 ? 1 : 0, progress: k === 2 ? 1 : 0 });
      chips.forEach((c, j) => c.set({ tone: t.open[j] ? 'amber' : 'green', sub: SUBS[j][t.open[j]] }));
    };

    s.step('Three parts, one boundary', 'An insurer wants an assistant for its claims handlers. It has three parts: the app, the claim files and the model. A deployment topology says which side of the customer\'s boundary each part runs on.', () => {
      users.glow();
    });

    s.step('Multi-tenant SaaS', 'Everything runs in the vendor\'s cloud, in one deployment shared by all customers. The claim files are copied there, and every question crosses the boundary on its way to the app.', () => {
      users.glow(false);
      place(0);
    });

    s.step('Count what crosses', `Describe a topology by four yes or no questions. In SaaS all ${openCount[0]} are yes: the instance is shared, data and prompts leave, the vendor sees every log, and updates arrive whenever the vendor deploys.`, () => {
      counter.show();
      chips.forEach((c) => c.show().pulse());
    });

    s.step('Single-tenant', `The customer gets a dedicated instance, still in the vendor's cloud and still run by the vendor. One answer flips to no. ${openCount[1]} of 4 links to the vendor side remain.`, () => {
      place(1);
      chips[0].pulse();
    });

    s.step('Customer cloud account', `The app is installed in the customer's own cloud account and calls that cloud's model service. Claim files and prompts no longer go to the vendor. Releases and usage metrics still cross: ${openCount[2]} of 4.`, () => {
      place(2);
      chips[1].pulse();
    });

    s.step('On-premises', `Now it is the customer's own data centre and GPUs, so the model is one you can host yourself. No telemetry flows back. New releases are still fetched over the network: ${openCount[3]} of 4.`, () => {
      place(3);
      chips[2].pulse();
      model.pulse();
    });

    s.step('Air-gapped', 'No internet link at all. Software, model weights and updates are carried in as signed offline bundles. Nothing crosses the boundary over a network, and hosted model APIs are out of reach.', () => {
      place(4);
      chips[3].pulse();
    });

    s.step('The staircase', 'Put the five topologies in rows and the four questions in columns. Each step down closes one more link to the vendor side. That is the customer gaining isolation and control.', () => {
      s.hide(diagram, counter, others, ops, aUser, aModel, aData, aOthers, aRel, aTel, chips);
      mat.show();
    });

    s.step('Isolation has a price', 'Every closed link is something the vendor used to do cheaply: deploy a fix in minutes, watch errors live, run one version for everyone. Lower rows cost more to operate and upgrade more slowly.', () => {
      notes.forEach((n) => n.show());
    });

    s.step('Apply the requirement', `The customer's rule is "${req.label}". Check each row: a topology passes only if every link the rule forbids is closed. ${nPass} of 5 pass${nPass === 1 ? 'es' : ''}.`, () => {
      banner.show().pulse();
      marks.forEach((m) => m.show());
    });

    s.step('Take the first that passes', `Every row below the first pass also satisfies the rule, but costs more to run. So the answer is ${TOPO[chosen].name}, the least isolated topology that still meets the requirement.`, () => {
      mat.set({ hl: QUESTIONS.map((q, c) => [chosen, c]) });
      notes.forEach((n, r) => n.set({ tone: r === chosen ? 'ink' : 'muted', weight: r === chosen ? 700 : 500, opacity: r === chosen ? 1 : 0.55 }));
    });

    s.step('The requirement decides', `Here is ${TOPO[chosen].name} for this customer, with ${openCount[chosen]} of 4 links to the vendor side left open. Requirements, not engineering taste, choose the topology. Change the requirement and watch it move.`, () => {
      s.hide(mat, marks, notes, banner);
      s.show(diagram, counter, chips, reqText);
      place(chosen);
    });
  },
};
