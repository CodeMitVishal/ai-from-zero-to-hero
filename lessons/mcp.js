// Model Context Protocol: why a standard helps (M × N becomes M + N), then one
// tool discovery and one tool call traced over the wire.
const APPS = ['Chat app', 'IDE assistant', 'Support bot', 'CLI agent', 'Voice agent'];
const TOOLS = ['Files', 'Git', 'Database', 'Tickets', 'Calendar', 'Web search'];
const ROWS = 42 * 30; // the number the example query returns

// JSON-RPC messages, simplified. The per-request _meta (protocol version, client capabilities) is shown once,
// on tools/list; every real request carries it, and real results also carry fields such as resultType.
const WIRE = {
  list: [
    '→ {"jsonrpc":"2.0","id":1,"method":"tools/list","params":{"_meta":{',
    '      "io.modelcontextprotocol/protocolVersion":"2026-07-28","…/clientCapabilities":{}}}}',
    '← {"jsonrpc":"2.0","id":1,"result":{"tools":[{"name":"run_query","description":"Run a read-only SQL query",',
    '      "inputSchema":{"type":"object","properties":{"sql":{"type":"string"}}}}]}}',
  ],
  call: [
    '→ {"jsonrpc":"2.0","id":2,"method":"tools/call",',
    '      "params":{"name":"run_query","arguments":{"sql":"SELECT count(*) FROM orders"}}}',
    '',
    '',
  ],
  result: [
    '→ {"jsonrpc":"2.0","id":2,"method":"tools/call",',
    '      "params":{"name":"run_query","arguments":{"sql":"SELECT count(*) FROM orders"}}}',
    `← {"jsonrpc":"2.0","id":2,"result":{"content":[{"type":"text","text":"${ROWS}"}],`,
    '      "isError":false}}',
  ],
  other: [
    '→ {"jsonrpc":"2.0","id":3,"method":"resources/read","params":{"uri":"db://schema/orders"}}',
    '← {"jsonrpc":"2.0","id":3,"result":{"contents":[{"uri":"db://schema/orders","text":"id, total, …"}]}}',
    '→ {"jsonrpc":"2.0","id":4,"method":"prompts/get","params":{"name":"weekly_report"}}',
    '← {"jsonrpc":"2.0","id":4,"result":{"messages":[{"role":"user","content":{"type":"text","text":"…"}}]}}',
  ],
};

export default {
  id: 'mcp',
  title: 'Model Context Protocol',
  tagline: 'One standard wire between AI applications and the tools and data they use, so each side is built once.',

  mechanism: [
    {
      h: 'The problem: every app times every tool',
      p: [
        'A model can only act through tools that the surrounding application gives it. Each application used to wire each tool in its own way: its own code to describe the tool to the model, call the underlying system and format the result. With M applications and N systems that is M × N integrations, and none of them can be reused.',
        'The Model Context Protocol (MCP) is an open standard for that connection. A system is wrapped once as an MCP server; an application implements the client side once; any client can then talk to any server. M × N becomes M + N.',
      ],
      formula: 'custom integrations: M × N     with a shared protocol: M + N',
    },
    {
      h: 'Host, client, server',
      p: [
        'The host is the AI application the user runs, for example a chat app or a coding assistant. It contains the model loop. For every server it connects to, the host creates one MCP client, which holds that connection. A server is a separate program that exposes capabilities of one system.',
        'Messages are JSON-RPC 2.0: a request names a method and carries parameters; a response carries a result or an error with the same id. They travel over one of two standard transports: stdio, where the host starts the server as a local subprocess and they talk over its standard input and output, or Streamable HTTP for remote servers, with optional OAuth-based authorisation.',
      ],
    },
    {
      h: 'Tools, resources, prompts',
      p: [
        'A server offers three kinds of thing. Tools are functions the model can ask to run (tools/list, tools/call). Resources are data the application can read into context, such as a file or a table schema (resources/list, resources/read). Prompts are reusable message templates that a user can pick (prompts/list, prompts/get).',
        'For tools, the host lists what each server offers and passes those entries to the model as ordinary tool definitions. When the model emits a tool call, the host forwards it to the client for the right server and feeds the result back as a tool result. The model never speaks MCP: the protocol standardises the wire between application and tool server, not how a model calls tools.',
      ],
    },
    {
      h: 'Versions, and what to trust',
      p: [
        'The specification is revised by date. Earlier revisions opened every connection with an initialize handshake and kept session state. The revision current when this was written (2026-07-28) is stateless: each request carries the protocol version and the client\'s capabilities, and a server describes itself in answer to a discovery request. Many tutorials still describe the older design, including an HTTP+SSE transport that Streamable HTTP replaced. The roles and the three primitives have stayed the same.',
        'An MCP server is third-party code with access to your data, and everything it returns, including its tool descriptions, is text that reaches the model. Treat servers as a supply-chain risk and their output as untrusted input.',
      ],
    },
  ],

  toolsNote: 'You rarely write protocol messages by hand. An SDK handles the wire; you write the functions behind it.',
  tools: [
    { name: 'Official MCP SDKs', kind: 'library', note: 'Python, TypeScript and other languages. They implement the JSON-RPC messages and transports for both sides, so a server author writes handlers and a host author calls list and call methods.' },
    { name: 'FastMCP', kind: 'Python framework', note: 'Turns decorated Python functions into MCP tools, generating each tool\'s input schema from the function\'s type hints and docstring.' },
    { name: 'MCP Inspector', kind: 'debugging tool', note: 'A test client with a UI: connect to a server, list its tools, resources and prompts, call them by hand and read the raw messages.' },
    { name: 'Claude Desktop · Claude Code · VS Code', kind: 'host', note: 'Applications that act as MCP hosts: they start or connect to the servers you configure and offer those servers\' tools to the model.' },
    { name: 'Reference servers', kind: 'server', note: 'Maintained examples such as filesystem and Git servers that show how a system is wrapped, and are useful as-is for local work.' },
    { name: 'API MCP connectors', kind: 'API feature', note: 'Model provider APIs from Anthropic and OpenAI can connect to a remote MCP server from within an API request, so the provider acts as the client.' },
  ],

  pipeline: {
    stages: ['User request', 'Host assembles context', 'Model call', 'Tool call', 'MCP client → server', 'Tool result', 'Answer'],
    active: 4,
    note: 'MCP is the integration layer of the agent loop. It sits between the harness and the outside systems: it does not change the loop, only how tools are discovered and reached.',
  },

  pitfalls: [
    'Thinking MCP changes how models call tools. The model sees ordinary tool definitions; MCP standardises the connection between the application and the tool server.',
    'Following an out-of-date tutorial. Older material describes a stateful initialize handshake and an HTTP+SSE transport; check the current specification before building.',
    'Installing servers without review. A server runs with whatever access you grant it, so treat it like any dependency: read it, pin it, limit its permissions.',
    'Trusting what comes back. Tool descriptions and tool results are text from a third party and can carry prompt injection; require approval for actions with side effects.',
    'Connecting every server you can find. Each tool definition takes space in the context window on every call, and many similar tools make the model choose worse.',
  ],

  takeaways: [
    'MCP is a client-server protocol that lets any AI application use any tool server: M + N implementations instead of M × N.',
    'A host runs one client per server; messages are JSON-RPC over stdio (local) or Streamable HTTP (remote).',
    'Servers expose tools, resources and prompts; the host turns listed tools into ordinary tool definitions for the model.',
    'A server is third-party code and its output is untrusted input.',
  ],

  sources: [
    { title: 'Model Context Protocol: Architecture overview', url: 'https://modelcontextprotocol.io/docs/learn/architecture' },
    { title: 'Model Context Protocol: Specification, revision 2026-07-28', url: 'https://modelcontextprotocol.io/specification/2026-07-28' },
    { title: 'Anthropic: Introducing the Model Context Protocol (2024)', url: 'https://www.anthropic.com/news/model-context-protocol' },
    { title: 'JSON-RPC 2.0 Specification', url: 'https://www.jsonrpc.org/specification' },
    { title: 'MCP reference servers', url: 'https://github.com/modelcontextprotocol/servers' },
  ],

  build(s) {
    const { u } = s;
    const M = s.slider('apps', { label: 'AI applications (M)', min: 1, max: 5, step: 1, value: 3 });
    const N = s.slider('tools', { label: 'Tools and data sources (N)', min: 1, max: 6, step: 1, value: 4 });

    // ---- phase A: the integration problem
    const appY = u.spread(M, 262, 74), toolY = u.spread(N, 262, 74);
    const headA = s.text({ x: 160, y: 24, text: 'AI applications', size: 15, tone: 'muted' });
    const headT = s.text({ x: 840, y: 24, text: 'tools and data', size: 15, tone: 'muted' });
    const apps = APPS.map((name, i) => s.box({ x: 160, y: appY[i] ?? 262, w: 170, h: 48, label: name, tone: 'blue', opacity: i < M ? 1 : 0 }));
    const tools = TOOLS.map((name, j) => s.box({ x: 840, y: toolY[j] ?? 262, w: 170, h: 48, label: name, tone: 'teal', opacity: j < N ? 1 : 0 }));
    const direct = APPS.flatMap((_, i) => TOOLS.map((__, j) => s.arrow({ from: apps[i], to: tools[j], fromSide: 'right', toSide: 'left', head: false, width: 1.6, tone: 'rose', opacity: 0, progress: 0 })));
    const hub = s.box({ x: 500, y: 262, w: 130, h: 400, label: 'MCP', sub: 'one protocol', size: 22, tone: 'amber', opacity: 0 });
    const viaA = APPS.map((_, i) => s.arrow({ from: apps[i], to: { x: 428, y: appY[i] ?? 262 }, fromSide: 'right', head: false, width: 2.2, tone: 'blue', opacity: 0, progress: 0 }));
    const viaT = TOOLS.map((_, j) => s.arrow({ from: { x: 572, y: toolY[j] ?? 262 }, to: tools[j], toSide: 'left', head: false, width: 2.2, tone: 'teal', opacity: 0, progress: 0 }));
    const count = s.text({ x: 500, y: 522, text: '', size: 22, weight: 600, tone: 'rose' });
    const phaseA = [headA, headT, ...apps, ...tools, ...direct, hub, ...viaA, ...viaT, count];

    // ---- phase B: inside one host
    const host = s.frame({ x: 260, y: 205, w: 480, h: 340, label: 'Host: the AI application', tone: 'blue', opacity: 0 });
    const model = s.box({ x: 110, y: 205, w: 140, h: 84, label: 'Model', sub: 'in the agent loop', tone: 'violet', opacity: 0 });
    const client = [
      s.box({ x: 395, y: 135, w: 170, h: 62, label: 'MCP client 1', sub: 'one per server', tone: 'blue', opacity: 0 }),
      s.box({ x: 395, y: 275, w: 170, h: 62, label: 'MCP client 2', sub: 'one per server', tone: 'blue', opacity: 0 }),
    ];
    const server = [
      s.box({ x: 705, y: 135, w: 190, h: 62, label: 'Files server', sub: 'a program', tone: 'teal', opacity: 0 }),
      s.box({ x: 705, y: 275, w: 190, h: 62, label: 'Database server', sub: 'a program', tone: 'teal', opacity: 0 }),
    ];
    const conn = [0, 1].map((i) => s.arrow({ from: client[i], to: server[i], head: false, width: 2.5, tone: 'amber', opacity: 0, progress: 0 }));
    const inner = [0, 1].map((i) => s.arrow({ from: model, to: client[i], head: false, width: 1.6, tone: 'muted', dashed: true, opacity: 0, progress: 0 }));
    const toModel = s.arrow({ from: client[1], to: model, tone: 'amber', width: 3, bend: 26, label: 'definitions', opacity: 0, progress: 0 });
    const toClient = s.arrow({ from: model, to: client[1], tone: 'violet', width: 3, bend: 26, label: 'tool call', opacity: 0, progress: 0 });
    const exposes = s.frame({ x: 905, y: 275, w: 150, h: 204, label: 'exposes', tone: 'teal', opacity: 0 });
    const prim = ['tools', 'resources', 'prompts'].map((t, i) => s.token({ text: t, x: 905, y: 228 + 54 * i, tone: 'teal', opacity: 0 }));
    const wire = s.code({ x: 500, y: 468, w: 960, lines: WIRE.list, title: 'on the wire: JSON-RPC 2.0 (simplified)', size: 14, opacity: 0 });
    const hint = s.text({ x: 500, y: 468, text: 'A host creates one client for every server it connects to.\nClient and server exchange JSON-RPC messages.', size: 20, tone: 'muted', opacity: 0 });

    const flow = (i, on) => conn[i].set({ flow: on });

    // ---- steps
    s.step('Every app, every tool', `Each AI application needs its own code to describe each tool to the model, call the system behind it and format the result. With ${M} application${M > 1 ? 's' : ''} and ${N} system${N > 1 ? 's' : ''} that is ${M} × ${N} = ${M * N} custom integration${M * N > 1 ? 's' : ''}.`, () => {
      direct.forEach((a, k) => { const i = Math.floor(k / TOOLS.length), j = k % TOOLS.length; if (i < M && j < N) a.set({ opacity: 0.85, progress: 1 }); });
      count.set({ text: `${M} × ${N} = ${M * N} custom integrations` });
    });

    s.step('One protocol in the middle', `Agree on one protocol and each side is built once: every application implements the client, every system is wrapped as a server. ${M} + ${N} = ${M + N} pieces, and any client works with any server.`, () => {
      s.hide(direct);
      hub.show();
      viaA.forEach((a, i) => { if (i < M) a.set({ opacity: 1, progress: 1 }); });
      viaT.forEach((a, j) => { if (j < N) a.set({ opacity: 1, progress: 1 }); });
      count.set({ text: `${M} + ${N} = ${M + N} implementations of one protocol`, tone: 'green' });
    });

    s.step('Host, clients, servers', 'Inside one application. The host runs the model loop and creates one MCP client for each server it connects to. A server is a separate program that wraps one system, such as a file system or a database.', () => {
      s.hide(phaseA);
      s.show(host, model, client, server, hint);
      [...conn, ...inner].forEach((a) => a.set({ opacity: 1, progress: 1 }));
    });

    s.step('Two transports', 'A local server is started by the host as a subprocess and they talk over its standard input and output: stdio. A remote server is reached over Streamable HTTP, with optional OAuth-based authorisation. The messages are the same.', () => {
      conn[0].set({ label: 'stdio' });
      conn[1].set({ label: 'Streamable HTTP' });
      server[0].set({ sub: 'local subprocess' });
      server[1].set({ sub: 'remote service' });
      conn.forEach((c) => c.pulse());
    });

    s.step('Three kinds of thing', 'A server can expose tools, which are functions the model may ask to run; resources, which are data the application can read into context; and prompts, which are reusable templates a user can choose.', () => {
      s.show(exposes, prim);
      prim.forEach((p) => p.pulse());
    });

    s.step('Discover the tools', 'The client asks the server what it offers with a tools/list request. The answer describes each tool: a name, a description written for the model, and a JSON Schema for its arguments. Every request carries _meta like this; the later panels leave it out.', () => {
      hint.hide();
      wire.show();
      flow(1, true);
      prim[0].tone('amber').glow();
      s.spotlight(client[1], server[1], conn[1], wire, prim[0], exposes);
    });

    s.step('Tools reach the model', 'The host passes the listed tools to the model as ordinary tool definitions, next to any built-in ones. The model does not speak MCP and cannot tell which tools come from a server.', () => {
      s.spotlight();
      flow(1, false);
      toModel.set({ opacity: 1, progress: 1 });
      inner[1].hide();
      model.glow();
    });

    s.step('The model asks, the host forwards', 'The user asks how many orders there are. The model emits a tool call for run_query. The host knows which server owns that tool and has its client send a tools/call request.', () => {
      model.glow(false);
      toModel.hide();
      toClient.set({ opacity: 1, progress: 1 });
      flow(1, true);
      wire.set({ lines: WIRE.call, hl: [0, 1] });
    });

    s.step('The result comes back', `The server runs the query against the real database and returns the result as content: ${ROWS}. The host hands it to the model as a tool result, and the agent loop carries on as usual.`, () => {
      toClient.hide();
      toModel.set({ opacity: 1, progress: 1, label: 'tool result', tone: 'green' });
      wire.set({ lines: WIRE.result, hl: [2, 3] });
      server[1].pulse();
    });

    s.step('Resources and prompts', 'The other two primitives use the same request-and-response shape. resources/read fetches data by URI for the application to place in context; prompts/get returns a ready-made template of messages.', () => {
      toModel.hide();
      inner[1].set({ opacity: 1 });
      flow(1, false);
      prim[0].tone('teal').glow(false);
      prim[1].tone('amber').glow();
      prim[2].tone('amber').glow();
      wire.set({ lines: WIRE.other, hl: [0, 2] });
    });

    s.step('A trust boundary', 'A server is third-party code with access to your data, and everything it returns, tool descriptions included, is text the model will read. Review servers like any dependency and treat their output as untrusted.', () => {
      prim.forEach((p) => p.set({ tone: 'teal', glow: false }));
      server.forEach((sv) => sv.set({ tone: 'rose', glow: true }));
      conn.forEach((c) => c.set({ tone: 'rose' }));
      exposes.set({ tone: 'rose' });
      wire.set({ hl: [1, 3] });
    });

    s.step('A standard plug', 'MCP standardises the wire between an AI application and tool servers: one client per server, JSON-RPC messages, and three primitives. Build a server once and every MCP host can use it.', () => {
      server.forEach((sv) => sv.set({ tone: 'teal', glow: false }));
      conn.forEach((c) => c.set({ tone: 'amber' }));
      exposes.set({ tone: 'teal' });
      wire.set({ lines: WIRE.list, hl: [] });
      client.forEach((c) => c.pulse());
      server.forEach((sv) => sv.pulse());
      model.glow();
    });
  },
};
