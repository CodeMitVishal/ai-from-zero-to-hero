// Constrained decoding, position by position. Probabilities are a softmax over
// the candidates the current mode allows; the final string is really parsed.
const ENUM = ['positive', 'neutral', 'negative'];
// Five decision points. `json` / `strict` list the candidate indexes each mode allows.
// Tokens are shown as whole chunks; real tokens are smaller pieces of these.
const POSITIONS = [
  { state: 0, what: 'the first token', cands: ['{', 'Sure, here: {', 'Here', 'The'], logits: [1.6, 2.2, 0.9, -0.5], json: [0], strict: [0] },
  { state: 1, what: 'the first key', cands: ['"sentiment":', '"label":', '"mood":', '}'], logits: [2.8, 1.2, 0.6, -1.0], json: [0, 1, 2, 3], strict: [0] },
  { state: 2, what: 'the sentiment value', cands: ['"very positive"', '"positive"', '"neutral"', '"negative"', 'good'], logits: [2.3, 2.0, 0.1, -1.2, 0.8], json: [0, 1, 2, 3], strict: [1, 2, 3] },
  { state: 4, what: 'the score value', cands: ['"9/10"', '9', '9.5', 'nine'], logits: [1.9, 1.5, 0.7, -0.3], json: [0, 1, 2], strict: [1] },
  { state: 5, what: 'what follows the score', cands: ['}', ', "reason":', '!'], logits: [2.0, 1.4, -0.2], json: [0, 1], strict: [0] },
];
const GLUE = ['', ' ', ', "score": ', '', '']; // text that follows pick i (the forced second key after the first value)
const STATES = ['{', '"sentiment":', 'enum value', '"score":', 'integer', '}'];
const MODES = ['Prompt only', 'JSON mode', 'Strict schema'];

const softmaxOver = (logits, allowed) => {
  const m = Math.max(...allowed.map((i) => logits[i]));
  const e = logits.map((l, i) => (allowed.includes(i) ? Math.exp(l - m) : 0));
  const z = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / z);
};
const matchesSchema = (text) => {
  let v;
  try { v = JSON.parse(text); } catch { return { parses: false, valid: false }; }
  const keys = Object.keys(v).sort().join();
  return { parses: true, valid: keys === 'score,sentiment' && ENUM.includes(v.sentiment) && Number.isInteger(v.score) };
};

export default {
  id: 'structured-output',
  title: 'Structured output',
  tagline: 'Get JSON that always parses by removing every token the schema forbids before the model picks one.',

  mechanism: [
    {
      h: 'Why asking nicely is not enough',
      p: [
        'When code consumes a model\'s reply, the reply has to parse. A prompt that says "answer in JSON" works most of the time, and then one day the model adds a friendly sentence in front, uses a value outside your list, or returns a number as a string. At scale, "most of the time" is a steady stream of failures.',
        'The fix does not depend on the model behaving. It changes the decoding step so that an invalid output cannot be produced.',
      ],
    },
    {
      h: 'A schema becomes a grammar',
      p: [
        'A JSON Schema describes a set of valid strings. It can be compiled into a grammar, in effect a state machine: after any prefix of output, the machine knows which characters, and therefore which tokens, could legally come next. After an opening brace only a quoted key from the schema is legal; after an enum key only the listed values; inside an integer only digits.',
      ],
    },
    {
      h: 'Mask, renormalise, sample',
      p: [
        'At every step the model produces a logit for every token in its vocabulary, as always. Before sampling, the decoder asks the grammar which tokens are legal in the current state and sets the logit of every other token to −∞. Softmax then gives those tokens probability exactly zero and spreads the remaining probability over the legal ones.',
        'The model\'s preferences still decide among legal tokens. The chosen token advances the state machine and the loop repeats. When only one token is legal, it is emitted without any real choice. The finished output is guaranteed to parse and to match the schema.',
      ],
      formula: 'logitᵢ ← −∞  for every token i the grammar forbids,   then   p = softmax(logits)',
    },
    {
      h: 'Weaker alternatives and limits',
      p: [
        'JSON mode constrains the output to valid JSON in general: keys, types and values are not checked against your schema. Open runtimes such as llama.cpp do this with a generic JSON grammar, as the animation does; hosted providers do not all document how. Prompt-then-validate uses no grammar at all: you parse the reply, validate it, and retry on failure.',
        'The guarantee is about shape. A well-formed value can still be wrong. An output cut off by the token limit, or a refusal, may not match the schema, so check the stop reason before parsing. Providers support only a subset of JSON Schema, and the first request with a new schema is slower while its grammar is compiled.',
      ],
    },
  ],

  toolsNote: 'Hosted APIs run the grammar inside their sampler. With open models you attach it to the decoding loop yourself.',
  tools: [
    { name: 'OpenAI Structured Outputs', kind: 'API feature', note: 'A json_schema response format with strict: true compiles your schema to a grammar and masks tokens during sampling. Strict mode requires additionalProperties: false and every field listed in required.' },
    { name: 'Anthropic structured outputs', kind: 'API feature', note: 'A JSON output format, or strict: true on a tool definition, constrains decoding to the schema. Some schema features, such as numeric minimum and maximum or recursion, are not supported, and compiled grammars are cached.' },
    { name: 'Outlines', kind: 'library', note: 'Turns a JSON Schema, Pydantic model or regular expression into a state machine over the tokenizer\'s vocabulary and masks logits at each step of a local model.' },
    { name: 'llama.cpp GBNF grammars', kind: 'runtime feature', note: 'Takes a grammar written in GBNF, or converted from a JSON Schema, and rejects tokens that would break it while sampling.' },
    { name: 'XGrammar', kind: 'library', note: 'A grammar engine built for speed: it precomputes which tokens are legal per state so the mask is cheap to apply inside inference servers.' },
    { name: 'Instructor + Pydantic', kind: 'library', note: 'A validate-and-retry layer: parses the reply into a Pydantic model and, if validation fails, sends the error back to the model and asks again.' },
  ],

  pipeline: {
    stages: ['Prompt + schema', 'Compile grammar', 'Model logits', 'Mask illegal tokens', 'Sample', 'Parse + validate', 'Business logic'],
    active: 3,
    note: 'The mask sits between the model and the sampler. It guarantees the shape of the output; checking that the values make sense is still the job of the validation step after it.',
  },

  pitfalls: [
    'Trusting the content because the shape is right. Constrained decoding guarantees a parseable object that matches the schema, not that its values are true.',
    'Parsing without checking the stop reason. A reply that hit the token limit, or a refusal, can be incomplete and fail to match the schema.',
    'Assuming all of JSON Schema works. Each provider supports a subset; unsupported keywords are rejected or ignored.',
    'Confusing JSON mode with schema enforcement. JSON mode promises valid JSON only: a missing field or a wrong type will still get through.',
  ],

  takeaways: [
    'Constrained decoding compiles the schema into a state machine over tokens.',
    'At each step, tokens the grammar forbids get logit −∞, so their probability is exactly zero.',
    'The model still chooses among the legal tokens; the output is guaranteed to parse and match the schema.',
    'Shape is guaranteed, truth is not: validate values and check the stop reason.',
  ],

  sources: [
    { title: 'Anthropic documentation: Structured outputs', url: 'https://platform.claude.com/docs/en/build-with-claude/structured-outputs' },
    { title: 'OpenAI documentation: Structured model outputs', url: 'https://developers.openai.com/api/docs/guides/structured-outputs' },
    { title: 'Willard and Louf, "Efficient Guided Generation for Large Language Models" (Outlines, 2023)', url: 'https://arxiv.org/abs/2307.09702' },
    { title: 'llama.cpp: GBNF grammars', url: 'https://github.com/ggml-org/llama.cpp/blob/master/grammars/README.md' },
  ],

  build(s) {
    const mode = s.select('mode', { label: 'Decoding mode', options: MODES, value: 'Strict schema' });
    const strict = mode === 'Strict schema', json = mode === 'JSON mode', free = mode === 'Prompt only';

    // ---- the real arithmetic
    const all = (p) => p.cands.map((_, i) => i);
    const allowed = (p) => (strict ? p.strict : json ? p.json : all(p));
    const raw = POSITIONS.map((p) => softmaxOver(p.logits, all(p)));
    const masked = POSITIONS.map((p) => softmaxOver(p.logits, allowed(p)));
    const pick = masked.map((p) => p.indexOf(Math.max(...p)));
    const fav = raw.map((p) => p.indexOf(Math.max(...p)));
    const piece = (i) => POSITIONS[i].cands[pick[i]] + GLUE[i];
    const upto = (n) => POSITIONS.slice(0, n).map((_, i) => piece(i)).join('');
    const final = upto(5);
    const verdict = matchesSchema(final);
    const cut = upto(3).replace(/, "score": $/, '').slice(0, -4);       // the same reply stopped mid-value by a token limit
    const cutVerdict = matchesSchema(cut);
    const f2 = (v) => v.toFixed(2);
    const banned = (i) => POSITIONS[i].cands.length - allowed(POSITIONS[i]).length;
    const say = (i) => {
      const p = POSITIONS[i], name = p.cands[pick[i]];
      if (free) return `Nothing is masked in this mode, so the model's favourite wins: ${name} at ${f2(masked[i][pick[i]])}.`;
      if (!banned(i)) return `${json ? 'The JSON grammar' : 'The grammar'} allows every candidate here, so nothing changes: ${name} wins at ${f2(masked[i][pick[i]])}.`;
      return `${banned(i)} of ${p.cands.length} candidates ${banned(i) > 1 ? 'are' : 'is'} illegal here and drop${banned(i) > 1 ? '' : 's'} to 0. The rest are renormalised: ${name} = ${f2(masked[i][pick[i]])}.`;
    };

    // ---- layout
    s.code({
      x: 195, y: 138, w: 350, title: 'the json schema (an object)',
      lines: ['"properties": {', '  "sentiment": { "enum": ["positive",', '      "neutral", "negative"] },', '  "score": { "type": "integer" } },', '"required": ["sentiment", "score"],', '"additionalProperties": false'],
    });
    s.text({ x: 22, y: 268, anchor: 'start', size: 15, text: 'Review:  “Loved it, would buy again.”', weight: 600 });
    s.text({ x: 22, y: 296, anchor: 'start', size: 15, tone: strict ? 'green' : json ? 'amber' : 'rose', weight: 600, text: `Mode:  ${mode}` });
    const modeNote = s.text({
      x: 22, y: 350, anchor: 'start', size: 14, tone: 'muted',
      text: strict ? 'Tokens that would break the schema\nare masked before sampling.' : json ? 'Tokens that would break JSON syntax\nare masked. The schema is not checked.' : 'No mask. The schema is only described\nin the prompt, and the model may ignore it.',
    });
    const intro = s.text({ x: 690, y: 240, size: 21, tone: 'muted', text: 'Code will read this reply.\nIt must be one JSON object with\nexactly these two fields,\nevery single time.' });
    const machineTitle = s.text({ x: 680, y: 34, size: 14, tone: 'muted', weight: 600, text: 'THE SCHEMA AS A STATE MACHINE: WHAT MAY COME NEXT', opacity: 0 });
    const nodes = STATES.map((label, i) => s.circle({ x: 430 + i * 100, y: 84, r: 23, label: String(i), sub: label, tone: 'violet', opacity: 0 }));
    const links = nodes.slice(1).map((n, i) => s.arrow({ from: nodes[i], to: n, tone: 'violet', opacity: 0, progress: 0 }));
    const bars = s.bars({
      x: 690, y: 290, w: 560, h: 250, horizontal: true, labels: POSITIONS[0].cands, values: raw[0], max: 1, labelW: 176, tone: 'blue', hlTone: 'green',
      title: 'next-token probabilities', opacity: 0,
    });
    s.text({ x: 22, y: 440, anchor: 'start', size: 13, tone: 'muted', weight: 600, text: 'OUTPUT SO FAR' });
    const out = s.text({ x: 22, y: 470, anchor: 'start', mono: true, size: 17, text: '▌' });
    const vParse = s.box({ x: 132, y: 522, w: 220, h: 46, label: '', tone: 'green', opacity: 0 });
    const vSchema = s.box({ x: 366, y: 522, w: 220, h: 46, label: '', tone: 'green', opacity: 0 });
    const stop = s.text({ x: 500, y: 522, anchor: 'start', mono: true, size: 15, tone: 'rose', text: 'stop_reason: "max_tokens"', opacity: 0 });
    const dimMachine = free ? 0.3 : 1;
    const at = (state) => nodes.forEach((n, i) => n.set({ glow: i === state && !free, tone: i < state ? 'green' : i === state ? 'amber' : 'violet' }));
    const propose = (i) => bars.set({ opacity: 1, labels: POSITIONS[i].cands, values: raw[i], hl: -1, tone: 'blue', title: `what the model wants for ${POSITIONS[i].what}` });
    const constrain = (i) => {
      bars.set({ opacity: 1, labels: POSITIONS[i].cands, values: masked[i], hl: pick[i], tone: 'blue', title: `${free ? 'no mask' : 'after the mask'} · ${POSITIONS[i].what}` });
      out.set({ text: `${upto(i + 1)}▌` });
    };
    const verdicts = (v) => {
      vParse.set({ opacity: 1, label: v.parses ? 'JSON.parse: ok' : 'JSON.parse: error', tone: v.parses ? 'green' : 'rose' });
      vSchema.set({ opacity: 1, label: v.valid ? 'schema check: ok' : 'schema check: fails', tone: v.valid ? 'green' : 'rose' });
    };

    s.step('Code will read this', 'The reply must be a JSON object with a sentiment from a fixed list and an integer score. A program will parse it, so "usually right" is not good enough. Pick a decoding mode to compare.', () => {});

    s.step('Schema becomes a state machine', `The schema is compiled into a grammar: a machine with one state per position, each allowing only certain tokens.${free ? ' In this mode it is not used at all.' : json ? ' JSON mode uses a looser machine that knows JSON syntax but not your fields.' : ''}`, () => {
      intro.set({ y: 300, text: 'Each state allows only some tokens.\nState 2, for example, allows\n"positive", "neutral" or "negative"\nand nothing else.' });
      machineTitle.set({ opacity: dimMachine });
      nodes.forEach((n) => n.set({ opacity: dimMachine }));
      links.forEach((l) => l.set({ opacity: dimMachine, progress: 1 }));
    });

    s.step('The model proposes', `The model scores candidates for the first token as usual (the scores in this lesson are illustrative). Its favourite is ${POSITIONS[0].cands[fav[0]]} at ${f2(raw[0][fav[0]])}: a friendly preface that no parser will accept. The plain brace gets ${f2(raw[0][0])}.`, () => {
      intro.hide();
      at(0);
      propose(0);
    });

    s.step(free ? 'No mask, just pick' : 'Mask, renormalise, pick', `${say(0)} ${free ? '' : 'A masked token has its logit set to −∞, so softmax gives it exactly zero.'}`, () => {
      constrain(0);
    });

    s.step('A key the schema names', `Next comes a key. ${say(1)}`, () => {
      at(1);
      constrain(1);
    });

    s.step('The model has its own idea', `For the value, the model prefers ${POSITIONS[2].cands[fav[2]]} (${f2(raw[2][fav[2]])}), which is not one of the three allowed labels. "positive" is close behind at ${f2(raw[2][1])}.`, () => {
      at(2);
      propose(2);
    });

    s.step(strict ? 'Only enum values survive' : free ? 'Nothing stops it' : 'Apply the mask', `${say(2)} The next key, "score", is ${free ? 'written by the model too.' : strict ? 'the only legal continuation, so it is emitted without a choice.' : 'then chosen freely again.'}`, () => {
      constrain(2);
    });

    s.step('A number, not a string', `The schema wants an integer here. The model's favourite was ${POSITIONS[3].cands[fav[3]]}. ${say(3)}`, () => {
      at(4);
      constrain(3);
    });

    s.step('Close the object', `${say(4)}${strict ? ' An extra key is illegal because additionalProperties is false.' : ''}`, () => {
      at(5);
      constrain(4);
    });

    s.step('Parse and validate', `The finished string is handed to a parser. ${verdict.valid ? 'It parses and matches the schema, as it must: no other outcome was possible.' : verdict.parses ? 'It parses, but the value is outside the enum and the score is a string, so validation fails.' : 'It fails to parse: the text in front of the brace is not JSON.'}`, () => {
      out.set({ text: final });
      nodes.forEach((n) => n.set({ glow: false, tone: free ? 'violet' : 'green' }));
      verdicts(verdict);
    });

    s.step('Shape, not truth', 'Even strict mode has limits. If generation stops at the token limit, the object is cut short and will not parse. And nothing checks that 9 is the right score. Check the stop reason, then validate the values.', () => {
      out.set({ text: `${cut}▌` });
      verdicts(cutVerdict);
      vSchema.hide();
      stop.set({ opacity: 1, x: 262 });
    });

    s.step('Remove what is illegal', `${strict ? 'Strict mode masked every token that could break the schema, so the output had to match.' : json ? 'JSON mode masked only what breaks JSON syntax, so wrong fields and types got through.' : 'With no mask, the output depends on the model choosing to comply.'} The model is not smarter; its choices are narrower.`, () => {
      out.set({ text: final });
      stop.hide();
      verdicts(verdict);
      bars.set({ labels: POSITIONS[2].cands, values: masked[2], hl: pick[2], title: `${free ? 'no mask' : 'after the mask'} · ${POSITIONS[2].what}` });
    });
  },
};
