// A first call to a language model API: key, request, response, token usage and cost.
// Prices below are EXAMPLES for the arithmetic, not any provider's real price list.
const PRICE_IN = 2; // example: dollars per million input tokens
const PRICE_OUT = 8; // example: dollars per million output tokens
const OUT_TOKENS = 300; // the reply length in this example
const DAYS = 30;
const LIMIT = 50; // example monthly spending limit, in dollars
const MAX_PER_DAY = 2000;
// One rate-limited request: each try's status; the wait doubles after every 429.
const TRIES = [429, 429, 429, 200];

export default {
  id: 'first-llm-api-call',
  title: 'From chat to API: your first call',
  tagline: 'An API key, a request with a model name and a list of messages, a reply with token counts, and the arithmetic that turns tokens into cost.',

  mechanism: [
    {
      h: 'The same model, called by your program',
      p: [
        'A chat app is a program that sends your messages to a model and shows the reply. An API (application programming interface) lets your own program do the same: it sends a request over the internet and gets the reply back as data it can use.',
        'Each request carries an API key, a long secret string that says which account is calling and who pays. The official quickstarts tell you to keep it in an environment variable, a setting outside your code: OPENAI_API_KEY for OpenAI, ANTHROPIC_API_KEY for Anthropic and GEMINI_API_KEY for Google\'s Gemini API. OpenAI, Anthropic and Google each publish official SDKs (ready-made code libraries), for Python, JavaScript or TypeScript and other languages, that read that variable and build the request for you.',
      ],
    },
    {
      h: 'A request is a model name and messages',
      p: [
        'The body of a request is JSON (a plain text format for data). It names the model, limits how long the reply may be and lists the messages so far, each with a role: "user" for you and "assistant" for the model. The exact field names and endpoints differ: OpenAI\'s quickstart uses its Responses API, Anthropic\'s uses the Messages API, and Google\'s uses its Interactions API.',
        'In the simplest form the model keeps nothing between calls, so to continue a conversation you send the earlier messages again. Some APIs can store the conversation for you instead.',
      ],
    },
    {
      h: 'Tokens are what you pay for',
      p: [
        'Models read and write tokens, pieces of words. The response reports how many tokens went in and came out. Providers price input and output tokens separately, usually per million tokens, and output tokens often cost more than input ones.',
        'Prices change and differ by model, so always read the provider\'s current pricing page. The prices in this lesson are made up to make the arithmetic easy to follow.',
      ],
      formula: 'cost = input tokens × input price + output tokens × output price',
    },
    {
      h: 'Errors, limits and keys',
      p: [
        'Providers cap how many requests and tokens you may send per minute. Over the cap you get HTTP status 429. The fix is to wait and retry, doubling the wait each time (exponential backoff) with a little randomness, and to stop after a few tries. OpenAI\'s guide notes that official SDKs retry some of these errors automatically.',
        'Treat the key like a password. Never put it in a web page or mobile app, where anyone can read it, and never commit it to a code repository. Set a spending limit that blocks usage, not just an email alert.',
      ],
    },
  ],

  toolsNote: 'Every provider offers the same three things: an HTTP endpoint, official SDKs that wrap it, and a console where you create keys and watch usage.',
  tools: [
    { name: 'OpenAI API', kind: 'provider', note: 'Its quickstart creates a key, exports it as OPENAI_API_KEY and calls the Responses API, with official SDKs for JavaScript and TypeScript, Python, .NET, Java, Go and Ruby.' },
    { name: 'Claude API (Anthropic)', kind: 'provider', note: 'Its quickstart sends a POST request to the Messages API with a model, max_tokens and a messages list. The reply includes usage with input_tokens and output_tokens. Official SDKs cover Python, TypeScript, C#, Go, Java, PHP and Ruby.' },
    { name: 'Gemini API (Google)', kind: 'provider', note: 'Its getting-started guide uses a GEMINI_API_KEY and the Google GenAI SDK for Python and JavaScript or TypeScript, with Java, Go and REST examples.' },
    { name: 'curl', kind: 'command-line tool', note: 'Sends an HTTP request from a terminal. Every quickstart shows one, which is the plainest way to see the raw request and response without an SDK.' },
    { name: 'Secret managers', kind: 'key storage', note: 'Services that store keys encrypted and hand them to your program when it runs, so the key never sits in your code. Recommended for anything beyond a personal experiment.' },
  ],

  pipeline: {
    stages: ['Create a key', 'Build the request', 'Send over HTTPS', 'Model generates', 'Response and usage', 'Handle errors', 'Track the cost'],
    active: 1,
    note: 'Everything a chat app does when you press send, your program now does itself, including retrying when it is told to slow down and keeping an eye on the bill.',
  },

  pitfalls: [
    'Leaking the key. A key in a public repository, a web page or a screenshot can be found and used on your bill. Keep it in an environment variable or a secret manager, and revoke it at once if it leaks.',
    'No spending limit. A bug that loops, or a leaked key, can run up costs overnight. Set a hard limit, not only an alert.',
    'Ignoring errors. A 429 or a server error will happen. Retry with growing waits, cap the number of tries, and do not retry billing or quota errors.',
    'Forgetting that every call resends the conversation. Long chats cost more per message, because all earlier messages are input tokens again.',
    'Copying a price from a blog post. Prices change and differ by model; check the provider\'s own pricing page.',
  ],

  takeaways: [
    'A call is an HTTPS request with a secret key, a model name and a list of messages.',
    'The response carries the text and the number of input and output tokens.',
    'Cost = input tokens × input price + output tokens × output price, then multiply by how often you call.',
    'Keep keys secret, set a hard spending limit, and retry rate-limit errors with growing waits.',
  ],

  sources: [
    { title: 'OpenAI, "Developer quickstart"', url: 'https://developers.openai.com/api/docs/quickstart' },
    { title: 'Anthropic, "Get started with Claude"', url: 'https://platform.claude.com/docs/en/get-started' },
    { title: 'Google AI Studio, Gemini API "Getting started"', url: 'https://aistudio.google.com/docs/get-started' },
    { title: 'OpenAI, "Rate limits" guide', url: 'https://developers.openai.com/api/docs/guides/rate-limits' },
    { title: 'OpenAI Help Center, "Best practices for API key safety"', url: 'https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety' },
  ],

  build(s) {
    const { u } = s;
    const inTok = s.slider('prompt', { label: 'Prompt length (input tokens)', min: 100, max: 4000, step: 100, value: 800 });
    const perDay = s.slider('perDay', { label: 'Requests per day', min: 10, max: MAX_PER_DAY, step: 10, value: 200 });

    // ---- the arithmetic, done once and printed everywhere from the same values
    const costIn = (inTok * PRICE_IN) / 1e6;
    const costOut = (OUT_TOKENS * PRICE_OUT) / 1e6;
    const perCall = costIn + costOut;
    const perDayCost = perCall * perDay;
    const perMonth = perDayCost * DAYS;
    const monthly = (n) => perCall * n * DAYS;
    const usd = (v, d = 2) => `$${v.toFixed(d)}`;
    const callStr = usd(perCall, 4);
    const monthStr = usd(perMonth);
    const dayStr = usd(perDayCost, perDayCost < 0.1 ? 3 : 2);
    const overLimit = perMonth > LIMIT;
    const daysToLimit = Math.ceil(LIMIT / perDayCost);
    const waits = TRIES.slice(0, -1).map((_, k) => 2 ** k);
    const outShare = Math.round((100 * costOut) / perCall);
    const yMax = Math.max(monthly(MAX_PER_DAY), LIMIT) * 1.1;

    // ---- layout: your side on the left, the request in the middle, the provider and response on the right
    const app = s.box({ x: 120, y: 64, w: 200, h: 56, label: 'Chat app', sub: 'sends messages for you', tone: 'ink' });
    const code = s.box({ x: 120, y: 150, w: 200, h: 56, label: 'Your code', sub: 'sends them itself', tone: 'blue', opacity: 0 });
    const key = s.box({ x: 120, y: 262, w: 200, h: 64, label: 'API key: sk-••••', sub: 'secret, in an env variable', tone: 'amber', opacity: 0, mono: true, size: 15 });
    const prov = s.box({ x: 860, y: 64, w: 240, h: 56, label: 'Provider\'s servers', sub: 'run the model', tone: 'violet' });
    const req = s.code({
      x: 455, y: 200, w: 390, size: 14, title: 'request (provider-neutral sketch)', opacity: 0,
      lines: [
        'POST https://api.example.com/v1/...',
        'Authorization: Bearer $API_KEY',
        '{',
        '  "model": "example-model",',
        `  "max_tokens": ${OUT_TOKENS},`,
        '  "messages": [',
        '    {"role": "user", "content": "..."}',
        '  ]',
        '}',
      ],
    });
    const res = s.code({
      x: 860, y: 248, w: 260, size: 14, title: 'response', opacity: 0,
      lines: ['{', '  "text": "Here is ...",', '  "usage": {', `    "input_tokens": ${inTok},`, `    "output_tokens": ${OUT_TOKENS}`, '  }', '}'],
    });
    const aOut = s.arrow({ from: req, to: prov, fromSide: 'right', toSide: 'left', opacity: 0, progress: 0, tone: 'blue' });
    const aBack = s.arrow({ from: prov, to: res, fromSide: 'bottom', toSide: 'top', opacity: 0, progress: 0, tone: 'green' });
    const aApp = s.arrow({ from: app, to: prov, opacity: 0.9, tone: 'muted', dashed: true });
    const pk = s.packet({ x: 120, y: 150, r: 9, tone: 'blue', opacity: 0 });
    const calc = s.code({ x: 260, y: 455, w: 480, size: 14, title: 'cost, with EXAMPLE prices', opacity: 0, lines: [''] });
    const plot = s.plot({
      x: 770, y: 458, w: 400, h: 170, xRange: [0, MAX_PER_DAY], yRange: [0, yMax], xLabel: 'requests per day', title: 'monthly cost ($, example prices)',
      series: [{ points: u.range(11, (i) => [(i * MAX_PER_DAY) / 10, monthly((i * MAX_PER_DAY) / 10)]), tone: 'blue', width: 3 }],
      lines: [{ x1: 0, y1: LIMIT, x2: MAX_PER_DAY, y2: LIMIT, tone: 'rose', width: 2, dashed: true, opacity: 0 }],
      marks: [{ x: perDay, y: Math.min(perMonth, yMax), tone: 'amber', r: 7, label: monthStr }],
      opacity: 0,
    });
    const limitBox = s.box({ x: 120, y: 352, w: 200, h: 56, label: `limit ${usd(LIMIT, 0)} a month`, sub: overLimit ? `reached on day ${daysToLimit}` : 'not reached this month', tone: overLimit ? 'rose' : 'green', opacity: 0 });

    s.step('From chat to code', 'In a chat app, the app sends your message to the provider\'s servers and shows the reply. Calling the API means your own program sends that request and receives the answer as data.', () => {
      app.glow();
    });

    s.step('Get an API key', 'First you create an API key in the provider\'s console. It is a secret that says who is calling and who pays. Keep it in an environment variable, a setting outside your code, never in the code itself.', () => {
      app.glow(false);
      aApp.hide();
      code.show();
      key.show().pulse();
    });

    s.step('Build the request', 'The request names the model and caps the reply length. This sketch is provider-neutral: OpenAI, Anthropic and Google use different addresses and field names, and each has official SDKs that build the request for you.', () => {
      req.set({ opacity: 1, hl: [3, 4] });
      key.glow(false);
    });

    s.step('A list of messages', 'The heart of the request is a list of messages, each with a role: "user" for you, "assistant" for the model. In the simplest form the model remembers nothing, so a conversation is sent again in full with each new message.', () => {
      req.set({ hl: [5, 6, 7] });
    });

    s.step('Send it over HTTPS', 'Your program sends the request over an encrypted HTTPS connection. The key travels in a header, so the provider knows which account is calling. Anyone who has the key can call the API on your bill.', () => {
      req.set({ hl: [0, 1] });
      key.glow();
      aOut.set({ opacity: 1, progress: 1 });
      pk.set({ opacity: 1, x: 722, y: 76 });
    });

    s.step('The reply comes back', 'The provider runs the model and sends back JSON: the generated text plus details about the call. Your code picks out the text and shows it, saves it or passes it on.', () => {
      key.glow(false);
      req.set({ hl: [] });
      pk.set({ opacity: 0 });
      aBack.set({ opacity: 1, progress: 1 });
      res.set({ opacity: 1, hl: [1] });
    });

    s.step('Count the tokens', `The reply also reports usage in tokens, pieces of words. This prompt was ${inTok} tokens in and the reply ${OUT_TOKENS} tokens out. A longer prompt, or a longer conversation sent again, means more input tokens.`, () => {
      res.set({ hl: [3, 4] });
    });

    s.step('Cost of one call', `With EXAMPLE prices of ${usd(PRICE_IN, 0)} per million input tokens and ${usd(PRICE_OUT, 0)} per million output tokens: ${inTok} × ${PRICE_IN} + ${OUT_TOKENS} × ${PRICE_OUT}, divided by a million, is ${callStr}. Output is ${outShare}% of it.`, () => {
      calc.set({
        opacity: 1,
        lines: [`input:  ${inTok} × $${PRICE_IN} / 1M = ${usd(costIn, 4)}`, `output: ${OUT_TOKENS} × $${PRICE_OUT} / 1M = ${usd(costOut, 4)}`, `one call            = ${callStr}`],
        hl: [2],
      });
    });

    s.step('Multiply by usage', `Tiny per call, but it adds up: ${perDay} requests a day cost ${dayStr} a day and ${monthStr} over ${DAYS} days. Move the sliders: the cost grows with both prompt length and traffic.`, () => {
      calc.set({ lines: [`one call            = ${callStr}`, `× ${perDay} a day        = ${dayStr}`, `× ${DAYS} days          = ${monthStr}`], hl: [2] });
      plot.show();
      res.set({ hl: [] });
    });

    s.step('Too many requests', `Providers cap requests and tokens per minute. Over the cap you get status 429. Wait and retry, doubling the wait: ${waits.join(', ')} seconds here, then it succeeds. Cap the number of tries, and add a little randomness.`, () => {
      aOut.set({ tone: 'rose' });
      prov.set({ tone: 'rose', sub: '429: slow down' });
      calc.set({
        title: 'one request, retried',
        lines: TRIES.map((code2, k) => (k === 0 ? `try 1: ${code2} Too Many Requests` : `wait ${waits[k - 1]} s, try ${k + 1}: ${code2 === 200 ? '200 OK' : code2}`)),
        hl: [TRIES.length - 1],
      });
    });

    s.step('Set a spending limit', overLimit
      ? `Set a hard monthly limit in the console, here an example ${usd(LIMIT, 0)}. At ${monthStr} a month this usage would reach it on day ${daysToLimit} and then stop. An alert alone warns you but does not stop the spending.`
      : `Set a hard monthly limit in the console, here an example ${usd(LIMIT, 0)}. At ${monthStr} a month this usage stays under it. A bug that loops or a leaked key could not, and the limit then stops the bill.`, () => {
      aOut.set({ tone: 'blue' });
      prov.set({ tone: 'violet', sub: 'run the model' });
      calc.set({ title: 'cost, with EXAMPLE prices', lines: [`one call            = ${callStr}`, `× ${perDay} a day        = ${dayStr}`, `× ${DAYS} days          = ${monthStr}`], hl: [2] });
      plot.set({ lines: [{ x1: 0, y1: LIMIT, x2: MAX_PER_DAY, y2: LIMIT, tone: 'rose', width: 2, dashed: true, opacity: 1 }] });
      limitBox.show().pulse();
    });

    s.step('Your first call', 'Key in an environment variable, a request with a model and messages, a reply with text and token counts, cost from tokens times price, retries with growing waits, and a hard limit. That is all a first API call needs.', () => {
      [code, key, prov].forEach((b) => b.glow());
      res.set({ hl: [1, 3, 4] });
      req.set({ hl: [3, 5] });
    });
  },
};
