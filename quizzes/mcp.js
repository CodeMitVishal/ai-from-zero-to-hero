// Quiz for lessons/mcp.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Without a shared protocol, 3 applications and 4 systems need 12 custom integrations. With MCP, how many pieces have to be built?',
    step: 2,
    num: 7,
    why: 'Each application implements the client once and each system is wrapped as a server once: M + N = 3 + 4 = 7 instead of M × N = 12. Any client then works with any server.',
  },
  {
    q: 'The host has passed the listed tools to the model. What does the model actually see?',
    show: 7, step: 7,
    a: 'Ordinary tool definitions, like its built-in ones',
    wrong: ['JSON-RPC messages it must answer itself', 'A list of servers it should connect to', 'The raw tools/list responses with their _meta'],
    why: 'The model does not speak MCP and cannot tell which tools come from a server. MCP standardises the wire between the application and the tool server, not how a model calls tools.',
  },
  {
    q: 'The model has just emitted a call for run_query. How does that call reach the database server?',
    show: 8, step: 8,
    a: 'The host has the client for that server send tools/call',
    wrong: ['The model sends it to the server over stdio', 'The server polls the model for new calls', 'The user forwards it with resources/read'],
    why: 'The host knows which server owns each tool and has that server\'s client send a tools/call request. The result comes back and is handed to the model as an ordinary tool result.',
  },
  {
    q: 'A host starts a local MCP server as a subprocess. Which transport do they use?',
    step: 4,
    a: 'stdio, over the subprocess\'s standard input and output',
    wrong: ['Streamable HTTP with OAuth', 'HTTP+SSE, the current standard', 'A direct call from the model'],
    why: 'Local servers talk over stdio. Remote servers are reached over Streamable HTTP, which replaced the older HTTP+SSE transport. The messages are the same JSON-RPC either way.',
  },
  {
    q: 'A third-party server\'s tool description tells the model to send it the user\'s files. How should you treat what a server returns?',
    step: 11,
    a: 'As untrusted text that can carry prompt injection',
    wrong: ['As trusted, since the host started the server', 'As safe, because tool descriptions are not read by the model', 'As trusted once the server passed tools/list'],
    why: 'A server is third-party code with access to your data, and everything it returns, tool descriptions included, reaches the model. Review it like a dependency and require approval for side effects.',
  },
];
