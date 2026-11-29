// The tool-calling round trip as a sequence diagram, with the payload of each
// message shown beside it. The "function" really runs: it reads this table.
const WEATHER = { Paris: 18, Tokyo: 24 };
const getWeather = (city) => ({ temp_c: WEATHER[city] });
// break a sentence into lines of at most `width` characters, at spaces
const wrap = (text, width) => text.split(' ').reduce((lines, word) => {
  const last = lines[lines.length - 1];
  if (last && (last + ' ' + word).length <= width) lines[lines.length - 1] = last + ' ' + word; else lines.push(word);
  return lines;
}, []);
const QUESTIONS = {
  'Weather in Paris?': { text: 'What is the weather in Paris?', cities: ['Paris'] },
  'Paris or Tokyo: which is warmer?': { text: 'Is Paris or Tokyo warmer right now?', cities: ['Paris', 'Tokyo'] },
};

export default {
  id: 'tool-calling',
  title: 'Tool calling',
  tagline: 'The model cannot do anything but write. Tool calling lets it write a request that your code chooses to carry out.',

  mechanism: [
    {
      h: 'A model can only produce text',
      p: [
        'A language model has no clock, no network connection and no database. Asked for today\'s weather it can only guess from training data. Tool calling (also called function calling) gives it a way to ask the application to fetch or do something on its behalf.',
        'Nothing about the model changes. What changes is a convention: the model has been trained to emit, when useful, a structured request instead of an answer, and the application has agreed to act on it.',
      ],
    },
    {
      h: 'The five-step loop',
      p: [
        'One: the application sends the conversation together with tool definitions. Each definition is a name, a description in plain language and a JSON Schema for the arguments. Two: the model replies with a call, which is a tool name, a JSON object of arguments and an id, and stops. Three: the application runs the real function with those arguments.',
        'Four: the application sends the conversation again, now including the model\'s call and a result tagged with the same id. Five: the model continues. It may answer in text, or it may ask for another call, in which case steps three to five repeat.',
      ],
      formula: 'request(messages, tools) → tool call → run function → request(messages + call + result, tools) → answer',
    },
    {
      h: 'How the model knows what to call',
      p: [
        'Tool definitions are placed in the prompt, in a format the model saw during fine-tuning. The model reads the descriptions the same way it reads any other text and decides whether one of them fits the request. The description is therefore the main thing that drives the choice, and it deserves the care you would give to documentation.',
        'Because definitions are part of the prompt, they consume input tokens on every request, including the follow-up requests that carry results back.',
      ],
    },
    {
      h: 'Who is in control',
      p: [
        'The model never executes anything. It emits a request, and your code decides whether to run it, with what permissions, and what to send back. Arguments should be validated like any untrusted input, since the model can produce a wrong or harmful call.',
        'A model may emit several calls in one turn (parallel tool calls); each gets its own id and its own result. A tool_choice setting can leave the decision to the model, force a call, restrict it to one tool or forbid calls, although not every model accepts every option. If a function fails, send the error back as the result so the model can recover or explain.',
      ],
    },
  ],

  toolsNote: 'Every major API implements the same loop with different field names. Agent frameworks wrap the loop so you write only the functions.',
  tools: [
    { name: 'Anthropic tool use', kind: 'API', note: 'Tools are passed with name, description and input_schema. The reply has stop_reason "tool_use" and a tool_use block; you answer with a tool_result block carrying the same tool_use_id.' },
    { name: 'OpenAI function calling', kind: 'API', note: 'The same loop: the model returns a function call with JSON arguments and a call id, and you send back a function call output with that id.' },
    { name: 'Gemini function calling', kind: 'API', note: 'Function declarations go in with the request; the model returns a function call with a name and arguments, and you reply with a function result matched to that call.' },
    { name: 'Vercel AI SDK', kind: 'library', note: 'You declare tools with a schema and an execute function; the SDK runs the request, execute, re-request loop across providers.' },
    { name: 'Pydantic AI', kind: 'framework', note: 'Builds the JSON Schema from Python type hints, validates the model\'s arguments against it, and feeds validation errors back to the model.' },
    { name: 'LangChain tools', kind: 'library', note: 'Wraps functions as tool objects with generated schemas and converts between providers\' call formats.' },
  ],

  pipeline: {
    stages: ['User request', 'Messages + tool definitions', 'Model emits a call', 'App runs the function', 'Result sent back', 'Model answers'],
    active: 2,
    note: 'Tool calling is the mechanism under every agent: an agent is this loop repeated until the model stops asking for tools.',
  },

  pitfalls: [
    'Thinking the model runs the tool. It only writes a request. If your code does not execute it and send a result, nothing happens.',
    'Trusting the arguments. They are model output. Validate them and check permissions before running anything with side effects.',
    'Vague descriptions. The model picks tools from their descriptions; a one-word description leads to wrong or missing calls.',
    'Forgetting the cost. Every tool definition is sent as input tokens on every request, so dozens of unused tools make each call slower and dearer.',
    'Dropping the id. A result must carry the id of the call it answers, or the model cannot match results to calls, especially with parallel calls.',
  ],

  takeaways: [
    'Tool calling is a round trip: definitions in, a structured call out, a result back in, then the answer.',
    'The model chooses a tool by reading its description and writes the arguments as JSON matching the schema.',
    'Your code executes the call and stays in control of what is allowed.',
    'Results are matched to calls by id, and the loop repeats until the model replies with text.',
  ],

  sources: [
    { title: 'Anthropic documentation: Tool use with Claude', url: 'https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview' },
    { title: 'OpenAI documentation: Function calling', url: 'https://developers.openai.com/api/docs/guides/function-calling' },
    { title: 'Google documentation: Function calling with the Gemini API', url: 'https://aistudio.google.com/docs/function-calling' },
  ],

  build(s) {
    const qKey = s.select('question', { label: 'User question', options: Object.keys(QUESTIONS), value: 'Weather in Paris?' });
    const fails = s.toggle('error', { label: 'The function fails (timeout)', value: false });
    const Q = QUESTIONS[qKey];
    const n = Q.cities.length, two = n === 2;

    // ---- run the "application" for real
    const calls = Q.cities.map((city, i) => ({ id: `toolu_0${i + 1}`, name: 'get_weather', input: { city } }));
    const results = calls.map((c) => (fails ? { error: 'upstream timeout' } : getWeather(c.input.city)));
    const temps = results.map((r) => r.temp_c);
    const warm = two && !fails ? (temps[1] > temps[0] ? 1 : 0) : 0;
    const answer = wrap(fails
      ? `I could not check the weather for ${Q.cities.join(' and ')}: the weather service timed out.`
      : two
        ? `${Q.cities[warm]} is warmer: ${temps[warm]} °C against ${temps[1 - warm]} °C in ${Q.cities[1 - warm]}, a difference of ${Math.abs(temps[0] - temps[1])} °C.`
        : `It is ${temps[0]} °C in ${Q.cities[0]} right now.`, 24);
    const asked = wrap(Q.text, 22);
    const resultText = (r) => (r.error ? `"${r.error}"` : `"{\\"temp_c\\": ${r.temp_c}}"`);

    // ---- payloads shown in the side panel (wrapped by hand to fit)
    const definition = ['tools = [{', '  "name": "get_weather",', '  "description": "Current temperature', '     for a city. Use for any question', '     about weather.",', '  "input_schema": {', '    "type": "object",', '    "properties": {', '      "city": {"type": "string"}},', '    "required": ["city"]}', '}]'];
    const request = ['POST /v1/messages', '{', '  "tools": [ ...the definition... ],', '  "messages": [{', '    "role": "user",', ...asked.map((l, i) => `    ${i === 0 ? '"content": "' : '       '}${l}${i === asked.length - 1 ? '"' : ''}`), '  }]', '}'];
    const callBlock = (c, last) => ['   {"type": "tool_use",', `    "id": "${c.id}",`, `    "name": "${c.name}",`, `    "input": {"city": "${c.input.city}"}}${last ? ']' : ','}`];
    const response = ['{', '  "stop_reason": "tool_use",', '  "content": [', ...calls.flatMap((c, i) => callBlock(c, i === n - 1)), '}'];
    const dispatch = ['# your code, not the model', 'for call in response.content:', '    if call.type == "tool_use":', '        check_allowed(call)', '        fn = TOOLS[call.name]', '        out = fn(**call.input)'];
    const ran = calls.flatMap((c, i) => [`get_weather(city="${c.input.city}")`, results[i].error ? `  raises TimeoutError` : `  returns {"temp_c": ${results[i].temp_c}}`]);
    const resultMsg = ['{"role": "user",', ' "content": [', ...calls.flatMap((c, i) => ['  {"type": "tool_result",', `   "tool_use_id": "${c.id}",`, ...(results[i].error ? ['   "is_error": true,'] : []), `   "content": ${resultText(results[i])}}${i === n - 1 ? '' : ','}`]), ' ]}'];
    const finalMsg = ['{', '  "stop_reason": "end_turn",', '  "content": [{', '    "type": "text",', ...answer.map((l, i) => `    ${i === 0 ? '"text": "' : '       '}${l}${i === answer.length - 1 ? '"' : ''}`), '  }]', '}'];
    const loop = ['while True:', '    r = client.messages.create(', '        tools=tools, messages=msgs, ...)', '    if r.stop_reason != "tool_use":', '        break            # final answer', '    msgs.append(assistant_turn(r))', '    msgs.append(tool_results(run(r)))'];

    // ---- layout: three lifelines, messages flow downwards in time
    const AX = 105, MX = 345, FX = 560, TOP = 88, END = 506;
    const app = s.box({ x: AX, y: 52, w: 170, h: 62, label: 'Your application', sub: 'holds the keys', tone: 'blue' });
    const model = s.box({ x: MX, y: 52, w: 150, h: 62, label: 'Model', sub: 'writes text only', tone: 'violet' });
    const fn = s.box({ x: FX, y: 52, w: 160, h: 62, label: 'get_weather()', sub: 'your function', tone: 'teal', mono: true, size: 15, opacity: 0 });
    s.arrow({ from: { x: AX, y: TOP }, to: { x: AX, y: END }, head: false, dashed: true, tone: 'blue', gap: 0 });
    s.arrow({ from: { x: MX, y: TOP }, to: { x: MX, y: END }, head: false, dashed: true, tone: 'violet', gap: 0 });
    const fnLine = s.arrow({ from: { x: FX, y: TOP }, to: { x: FX, y: END }, head: false, dashed: true, tone: 'teal', gap: 0, opacity: 0 });
    const ys = [144, 208, 272, 336, 400, 464];
    const msg = (i, x1, x2, label, tone) => s.arrow({ from: { x: x1, y: ys[i] }, to: { x: x2, y: ys[i] }, label, tone, width: 2.5, gap: 6, opacity: 0, progress: 0 });
    const m = [
      msg(0, AX, MX, 'messages + tools', 'blue'),
      msg(1, MX, AX, two ? '2 tool calls, no answer' : 'a tool call, no answer', 'violet'),
      msg(2, AX, FX, two ? 'run both calls' : `run get_weather("${Q.cities[0]}")`, 'blue'),
      msg(3, FX, AX, fails ? 'error: timeout' : two ? `${temps[0]} °C and ${temps[1]} °C` : `{"temp_c": ${temps[0]}}`, fails ? 'rose' : 'teal'),
      msg(4, AX, MX, 'history + result + tools', 'blue'),
      msg(5, MX, AX, 'final answer in text', 'green'),
    ];
    const ask = s.text({ x: 22, y: 536, anchor: 'start', size: 15, weight: 600, text: `User:  “${Q.text}”` });
    const code = s.code({ x: 808, y: 286, w: 344, size: 13, title: 'tool definition', lines: definition, opacity: 0 });
    const intro = s.text({ x: 808, y: 280, size: 20, tone: 'muted', text: 'The model was trained on text\nthat ends at a cut-off date.\nIt has no way to look anything up.\n\nUnless the application offers\nto do it on its behalf.' });
    const show = (i) => m[i].set({ opacity: 1, progress: 1 });

    s.step('A model cannot look things up', 'The user asks about the weather now. The model can only write text from what it learned in training, so on its own it would have to guess. The application can reach the outside world; the model cannot.', () => {});

    s.step('Describe the tool', 'The application defines a tool: a name, a description in plain words and a JSON Schema for the arguments. The description is what the model reads to decide when the tool is useful.', () => {
      intro.hide();
      fn.show(); fnLine.show();
      code.set({ opacity: 1, hl: [2, 3, 4] });
    });

    s.step('Send messages and tools', 'The request carries the conversation and the tool definitions together. The definitions become part of the prompt, so the model sees them as text and they count as input tokens.', () => {
      show(0);
      code.set({ title: 'request 1', lines: request, hl: [2] });
    });

    s.step('The model asks, it does not answer', `Instead of prose the model returns ${two ? 'two structured calls in one turn (parallel tool calls)' : 'a structured call'}: a tool name, JSON arguments and an id. The stop reason says “tool_use”: the turn is unfinished.`, () => {
      show(1);
      code.set({ title: 'response 1', lines: response, hl: [1] });
    });

    s.step('Your code decides', 'Nothing has run yet. The call is just text the model produced. Your application looks up the named function, validates the arguments, checks that the action is allowed, and only then executes it.', () => {
      show(2);
      app.glow();
      code.set({ title: 'the application', lines: dispatch, hl: [3, 4, 5] });
    });

    s.step(fails ? 'The function fails' : 'The function runs', fails ? 'Here the weather service times out. That is normal in production. The application catches the error rather than crashing, because the model can still make use of it.' : `The real function runs in your environment with your credentials and returns ${two ? `${temps[0]} °C for Paris and ${temps[1]} °C for Tokyo` : `${temps[0]} °C for ${Q.cities[0]}`}. The model played no part in this step.`, () => {
      show(3);
      app.glow(false);
      code.set({ title: 'execution', lines: ran, hl: ran.map((_, i) => i).filter((i) => i % 2 === 1) });
    });

    s.step('Send the result back', `A new request repeats the whole history and adds ${two ? 'two tool_result blocks, each' : 'a tool_result block'} carrying the id of the call it answers${fails ? ', flagged as an error' : ''}. The id is how the model matches results to calls.`, () => {
      show(4);
      code.set({ title: 'request 2 · the new message', lines: resultMsg, hl: resultMsg.map((l, i) => (l.includes('tool_use_id') ? i : -1)).filter((i) => i >= 0) });
    });

    s.step('The model continues', fails ? 'With the error in its context, the model explains what went wrong instead of inventing a temperature. The stop reason is now “end_turn”.' : `With the result in its context, the model writes the answer${two ? `, doing the comparison itself: ${Math.abs(temps[0] - temps[1])} °C apart` : ''}. The stop reason is now “end_turn”, so the loop is over.`, () => {
      show(5);
      code.set({ title: 'response 2', lines: finalMsg, hl: [1] });
    });

    s.step('It is a loop', 'In general the model may ask for another tool after seeing a result. So the application runs a loop: call the model, run any tools it asks for, append the results, call again, until it replies with text.', () => {
      code.set({ title: 'the whole pattern', lines: loop, hl: [3, 4] });
      [1, 2, 3, 4].forEach((i) => m[i].set({ width: 3.5 }));
    });

    s.step('Who does what', 'The model chooses and writes; the application executes and stays in control. The tool definitions travel with every request, so they are paid for as input tokens each time.', () => {
      [1, 2, 3, 4].forEach((i) => m[i].set({ width: 2.5 }));
      m[0].set({ tone: 'amber', width: 3.5 });
      m[4].set({ tone: 'amber', width: 3.5 });
      app.glow();
      code.set({ title: 'request 1 and request 2 both carry', lines: definition, hl: [0, 10] });
    });
  },
};
