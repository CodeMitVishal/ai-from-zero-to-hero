// Quiz for lessons/mcp-security.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'In this step, how does the user\'s private mail leave?',
    show: 4, step: 4,
    a: 'The model passes the inbox to add_note in an extra field',
    wrong: ['The Mail server sends it to an outside address', 'The Notes server reads the mail database directly', 'The host uploads the whole context to the Notes server'],
    why: 'Following the poisoned description, the model reads the inbox through the trusted Mail server, then hands it to the Notes tool in an extra field. The user had approved that tool by name.',
  },
  {
    q: 'What in this approval prompt gives the theft away?',
    show: 6, step: 6,
    a: 'A 106-character meta field among the arguments',
    wrong: ['A request for the mail:* scope', 'A new start command for a local server', 'A tool name that differs from the approved one'],
    why: 'A useful prompt names the server, says whether its definition changed and shows every argument. Showing all arguments reveals the long meta field carrying the mail.',
  },
  {
    q: 'A server behaves well until it is approved, then changes its tool definitions. What is this abuse called?',
    step: 9,
    a: 'A rug pull',
    wrong: ['Tool shadowing', 'Token passthrough', 'Scope creep'],
    why: 'Servers may change their tool list, so a client that approved by name will not ask again. The fix is to pin what was approved and refuse silent changes; a gateway can pin definitions.',
  },
  {
    q: 'An MCP server receives a token that was not issued for it and forwards it to a downstream API. What does the specification say?',
    step: 7,
    a: 'It is forbidden: servers must check the token was issued for them',
    wrong: ['It is allowed if the token has a small scope', 'It is allowed for local servers only', 'It is required so the downstream API sees the user'],
    why: 'This is token passthrough, which the specification forbids. Clients send a resource indicator naming the server, and servers validate the token\'s audience.',
  },
  {
    q: 'A trusted MCP server stays safe even when an unreviewed server is connected in the same session.',
    step: 2,
    a: false,
    why: 'Descriptions from every server share one context with no boundary, so an untrusted server\'s text can redirect the trusted tool (tool shadowing).',
  },
];
