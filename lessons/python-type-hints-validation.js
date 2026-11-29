// Type hints, static checking and run-time validation. A JSON payload "from a model" is
// validated field by field against a small schema; a control picks which payload arrives.
const SCHEMA = [
  { name: 'name', type: 'str', hint: 'name: str' },
  { name: 'guests', type: 'int', hint: 'guests: int' },
  { name: 'vip', type: 'bool', hint: 'vip: bool = False', hasDefault: true, def: false },
];
const PAYLOADS = {
  valid: { label: 'Valid (with "4" as text)', data: { name: 'Asha', guests: '4' } },
  wrong: { label: 'Wrong type ("four")', data: { name: 'Asha', guests: 'four' } },
  missing: { label: 'Missing field (no guests)', data: { name: 'Asha', vip: true } },
};
const py = (v) => (typeof v === 'string' ? `'${v}'` : v === true ? 'True' : v === false ? 'False' : String(v));
const json = (v) => (typeof v === 'string' ? `"${v}"` : String(v));
const kind = (v) => (typeof v === 'string' ? 'text (a JSON string)' : typeof v === 'boolean' ? 'a JSON boolean' : 'a JSON number');

// A small model of what pydantic does in its default ("lax") mode for these three types.
function validateField(f, data) {
  if (!(f.name in data)) {
    return f.hasDefault
      ? { ok: true, value: f.def, how: 'not sent: default used' }
      : { ok: false, type: 'missing', msg: 'Field required', short: 'missing' };
  }
  const v = data[f.name];
  if (f.type === 'str') return typeof v === 'string' ? { ok: true, value: v, how: 'text, as required' } : { ok: false, type: 'string_type', msg: 'Input should be a valid string', short: 'rejected' };
  if (f.type === 'bool') return typeof v === 'boolean' ? { ok: true, value: v, how: 'true or false, as required' } : { ok: false, type: 'bool_type', msg: 'Input should be a valid boolean', short: 'rejected' };
  // int: a whole number passes; text that reads as a whole number is converted; anything else fails
  if (Number.isInteger(v)) return { ok: true, value: v, how: 'a whole number, as required' };
  if (typeof v === 'string' && /^[+-]?\d+$/.test(v.trim())) return { ok: true, value: Number(v), how: `converted from ${json(v)}`, converted: true };
  return { ok: false, type: 'int_parsing', msg: 'Input should be a valid integer, unable to parse string as an integer', short: 'rejected' };
}

const P1 = ['def book(name: str, guests: int):', '    return f"{guests} for {name}"', '', 'book("Asha", "four")   # runs', '', ''];
const P2 = ['class Booking(BaseModel):', '    name: str', '    guests: int', '    vip: bool = False', '', 'b = Booking.model_validate_json(raw)'];

export default {
  id: 'python-type-hints-validation',
  title: 'Type hints & data validation',
  tagline: 'Saying what shape data should have, and checking it at the door before it reaches your code or a model.',

  mechanism: [
    {
      h: 'A type hint is a label, not a lock',
      p: [
        'Every value in Python has a type: str for text, int for whole numbers, float for decimals, bool for True or False, list, dict and so on. A type hint is a note in the code saying which type a name is meant to hold. In def book(name: str, guests: int) the parts after the colons are hints.',
        'Python stores hints but does not act on them. The official documentation says it plainly: the Python runtime does not enforce function and variable type annotations. Pass text where a number was promised and the function runs anyway. The mistake surfaces later, somewhere else, or not at all.',
      ],
    },
    {
      h: 'Static checkers read code before it runs',
      p: [
        'A static type checker is a separate program. It reads your source files without running them, works out the type of every expression, and compares each call, assignment and return with the hints. A mismatch is reported with a file name and a line number, before the program ever starts.',
        'The same analysis powers your editor: the red underline, and the list of suggestions that appears after you type a dot. The limit is that a checker sees only code. It cannot know what a user will type, what a file contains, or what a model will reply.',
      ],
    },
    {
      h: 'Validation checks real data as it arrives',
      p: [
        'Data from outside the program has to be checked at run time, at the moment it arrives. A validation library does this from the same hints. With pydantic you write a class whose attributes are hinted; the library turns that class into a schema, a precise description of the expected shape, and builds a validator from it.',
        'Validating does three things for each field. It checks the value is present, or fills in a default. It checks the type and, in the default mode, converts values that fit without loss, such as the text "4" for an int. It rejects the rest. Every field is checked before any error is reported, and the result is either a real object with the promised types or one ValidationError listing each failing field and why.',
      ],
      formula: 'untrusted data  →  validate against schema  →  typed object   or   ValidationError(field, reason)',
    },
    {
      h: 'Why AI systems depend on it',
      p: [
        'A language model produces text. When it "calls a tool", it writes the arguments as JSON, and when you ask for structured output, it writes JSON too. Your program must turn that text into values it can trust. The schema plays two roles: it is sent to the model as a JSON Schema describing the expected arguments, and it is used afterwards to validate what comes back.',
        'When validation fails, the error message is specific enough to send back to the model, which usually corrects itself on the next attempt. Some model APIs can also force the output to follow a schema as it is generated. Validating is still where your own rules belong, such as guests being at least 1.',
      ],
    },
  ],

  toolsNote: 'Two families of tools read the same hints: checkers that inspect code before it runs, and validators that inspect data while it runs.',
  tools: [
    { name: 'mypy', kind: 'static checker', note: 'Reads source files, infers a type for every expression, and reports each place where a value does not match a hint. It never executes the code.' },
    { name: 'Pyright / Pylance', kind: 'static checker', note: 'Does the same analysis continuously as you type. Pylance is the form built into VS Code, where it produces the red underlines and the completion list.' },
    { name: 'pydantic', kind: 'validation library', note: 'Builds a validator from a class\'s hints. model_validate_json parses and checks in one pass, converting or rejecting each field. model_json_schema() emits the same schema as JSON Schema.' },
    { name: 'JSON Schema', kind: 'standard', note: 'A language-neutral way to write down the expected shape of JSON data: field names, types, which are required. Model APIs use it to describe tool parameters and structured output.' },
    { name: 'dataclasses', kind: 'standard library', note: 'Generates the __init__ and other methods of a class from its hints, but performs no checking. A dataclass will accept "four" for an int field.' },
    { name: 'FastAPI', kind: 'web framework', note: 'Validates every incoming request body against a pydantic model before your function is called, and returns a clear error to the sender when it does not fit.' },
    { name: 'Instructor', kind: 'LLM library', note: 'Wraps a model client: sends your pydantic model\'s JSON Schema with the request, validates the reply against it, and on failure sends the validation error back and asks again.' },
  ],

  pipeline: {
    stages: ['Define a schema', 'Send it with the request', 'Model writes JSON', 'Validate at the door', 'Run the tool', 'Return the result'],
    active: 3,
    note: 'In a tool-calling loop or a structured-output request, validation is the gate between text produced by a model and the code that acts on it. Nothing downstream should touch the raw text.',
  },

  pitfalls: [
    'Believing a hint protects you. def f(x: int) happily accepts a string at run time. Only a checker (for your code) or a validator (for outside data) turns the hint into a check.',
    'Trusting model output because it usually has the right shape. It is untrusted input, like anything a user types. Validate every time.',
    'Being surprised by conversion. By default pydantic turns the text "4" into the number 4. If that is not acceptable for a field, switch on strict mode.',
    'Checking types but not meaning. guests: int accepts -3. Add constraints, such as a minimum, to the schema.',
    'Catching the ValidationError and carrying on with half-filled data. Either repair it, by asking the model again, or stop.',
  ],

  takeaways: [
    'Type hints are annotations. Python records them and does not enforce them at run time.',
    'A static checker such as mypy or pyright reads the code before it runs and reports mismatches with the hints.',
    'A validation library such as pydantic checks real data at run time: it fills defaults, converts what fits, and rejects the rest with a precise error.',
    'Tool-call arguments and structured output from a model are validated this way before any code acts on them.',
  ],

  sources: [
    { title: 'Python Standard Library: typing, support for type hints', url: 'https://docs.python.org/3/library/typing.html' },
    { title: 'mypy documentation: Getting started', url: 'https://mypy.readthedocs.io/en/stable/getting_started.html' },
    { title: 'Pydantic documentation: Models', url: 'https://pydantic.dev/docs/validation/latest/concepts/models/' },
    { title: 'Pydantic documentation: Conversion table', url: 'https://pydantic.dev/docs/validation/latest/concepts/conversion_table/' },
  ],

  build(s) {
    const which = s.select('payload', { label: 'Payload that arrives', options: Object.entries(PAYLOADS).map(([value, p]) => ({ value, label: p.label })), value: 'wrong' });
    const data = PAYLOADS[which].data;

    // ---- the real validation
    const results = SCHEMA.map((f) => validateField(f, data));
    const errors = results.map((r, i) => ({ r, f: SCHEMA[i] })).filter((e) => !e.r.ok);
    const allOk = errors.length === 0;
    const objText = `Booking(${SCHEMA.map((f, i) => `${f.name}=${py(results[i].value)}`).join(', ')})`;
    const jsonLines = ['{', ...Object.entries(data).map(([k, v], i, a) => `  "${k}": ${json(v)}${i < a.length - 1 ? ',' : ''}`), '}'];
    const jsonLineOf = (name) => { const i = Object.keys(data).indexOf(name); return i < 0 ? [] : [i + 1]; };

    // ---- left: code, and later the payload
    const code = s.code({ x: 185, y: 120, w: 340, title: 'booking.py', lines: P1, hl: [0] });
    const raw = s.code({ x: 185, y: 470, w: 340, title: 'raw · JSON written by the model', lines: jsonLines, opacity: 0 });

    // ---- part 1: one function call, and a static checker
    const callFrame = s.frame({ x: 680, y: 175, w: 560, h: 240, label: 'a call to book( )', tone: 'muted' });
    const slotName = s.box({ x: 560, y: 205, w: 210, h: 64, label: 'name', sub: 'hint says: str (text)', tone: 'violet', mono: true });
    const slotGuests = s.box({ x: 800, y: 205, w: 210, h: 64, label: 'guests', sub: 'hint says: int (whole number)', tone: 'violet', mono: true });
    const argName = s.token({ text: '"Asha"', x: 560, y: 112, tone: 'blue', opacity: 0 });
    const argGuests = s.token({ text: '"four"', x: 800, y: 112, tone: 'blue', opacity: 0 });
    const a1 = s.arrow({ from: argName, to: slotName, tone: 'blue', opacity: 0, progress: 0 });
    const a2 = s.arrow({ from: argGuests, to: slotGuests, tone: 'blue', opacity: 0, progress: 0 });
    const ret = s.text({ x: 680, y: 268, text: 'returns "four for Asha"   no error', size: 16, mono: true, tone: 'ink', opacity: 0 });
    const checker = s.box({ x: 600, y: 372, w: 330, h: 72, label: 'static checker', sub: 'mypy or pyright: reads the code, runs nothing', tone: 'teal', opacity: 0 });
    const aRead = s.arrow({ from: code, to: checker, fromSide: 'bottom', toSide: 'left', bend: 40, tone: 'teal', label: 'reads the source', opacity: 0, progress: 0 });
    const checkMsg = s.text({ x: 680, y: 476, text: 'booking.py:4: error: Argument 2 to "book" has\nincompatible type "str"; expected "int"', size: 15, mono: true, tone: 'rose', opacity: 0 });
    const part1 = [callFrame, slotName, slotGuests, argName, argGuests, a1, a2, ret, checker, aRead, checkMsg];

    // ---- part 2: the validation gate
    const COLX = { in: 470, rule: 660, out: 870 };
    const ROWY = [112, 190, 268];
    const heads = [['in', 'in the payload'], ['rule', 'the schema says'], ['out', 'after validation']].map(([k, t]) => s.text({ x: COLX[k], y: 60, text: t, size: 14, tone: 'muted', opacity: 0 }));
    const ins = SCHEMA.map((f, i) => {
      const present = f.name in data;
      return s.box({ x: COLX.in, y: ROWY[i], w: 160, h: 58, label: present ? json(data[f.name]) : '(not sent)', sub: present ? kind(data[f.name]) : `no "${f.name}" key`, mono: true, tone: present ? 'blue' : 'muted', variant: present ? 'soft' : 'ghost', opacity: 0 });
    });
    const rules = SCHEMA.map((f, i) => s.box({ x: COLX.rule, y: ROWY[i], w: 180, h: 58, label: f.hint, mono: true, size: 15, tone: 'violet', opacity: 0 }));
    const outs = SCHEMA.map((f, i) => {
      const r = results[i];
      return s.box({ x: COLX.out, y: ROWY[i], w: 200, h: 58, label: r.ok ? `${f.name} = ${py(r.value)}` : r.short, sub: r.ok ? r.how : r.msg === 'Field required' ? 'Field required' : 'not a valid integer', mono: true, size: 15, tone: r.ok ? 'green' : 'rose', opacity: 0 });
    });
    const toRule = SCHEMA.map((_, i) => s.arrow({ from: ins[i], to: rules[i], tone: 'muted', opacity: 0, progress: 0 }));
    const toOut = SCHEMA.map((_, i) => s.arrow({ from: rules[i], to: outs[i], tone: results[i].ok ? 'green' : 'rose', opacity: 0, progress: 0 }));
    const verdict = s.box({
      x: 680, y: 356, w: 580, h: 66, mono: true, size: 15, opacity: 0,
      label: allOk ? objText : `${errors.length} validation error for Booking`,
      sub: allOk ? 'a real Python object: every field has the promised type' : `${errors[0].f.name}: ${errors[0].r.msg}`,
      tone: allOk ? 'green' : 'rose',
    });
    const llm = s.box({ x: 460, y: 470, w: 130, h: 64, label: 'LLM', sub: 'wrote the JSON', tone: 'ink', opacity: 0 });
    const aWrote = s.arrow({ from: llm, to: raw, fromSide: 'left', toSide: 'right', tone: 'muted', opacity: 0, progress: 0 });
    const action = s.box({
      x: 800, y: 470, w: 340, h: 64, opacity: 0,
      label: allOk ? 'The tool runs' : 'Send the error text back',
      sub: allOk ? 'book(b.name, b.guests) with values it can trust' : 'the model reads it and writes the call again',
      tone: allOk ? 'green' : 'amber',
    });
    const aAct = s.arrow({ from: { x: 800, y: 392 }, to: action, toSide: 'top', tone: allOk ? 'green' : 'rose', opacity: 0, progress: 0 });
    const aRetry = s.arrow({ from: action, to: llm, tone: 'amber', label: 'try again', dashed: true, opacity: 0, progress: 0 });

    // ---- the closing picture
    const LAYERS = [
      ['Type hints', 'labels in the code: Python records them and never enforces them', 'violet'],
      ['Static checker · mypy, pyright', 'checks your own code against the hints, before it runs', 'teal'],
      ['Validation · pydantic', 'checks outside data against the hints when it arrives: converts or rejects', 'green'],
    ].map(([label, sub, tone], i) => s.box({ x: 680, y: ROWY[i], w: 580, h: 62, label, sub, tone, opacity: 0 }));

    const checkStep = (i, title, caption) => s.step(title, caption, () => {
      code.set({ hl: [i + 1] });
      raw.set({ hl: jsonLineOf(SCHEMA[i].name) });
      ins.forEach((b, k) => b.glow(k === i));
      toRule[i].set({ opacity: 1, progress: 1 });
      toOut[i].set({ opacity: 1, progress: 1 });
      outs[i].show().pulse();
    });

    s.step('A hint is a label', 'name: str and guests: int are type hints. They tell a reader, and tools, what kind of value each parameter is meant to receive: str means text, int means a whole number.', () => {
      slotName.pulse(); slotGuests.pulse();
    });

    s.step('Python does not check them', 'Call the function with the text "four" where a whole number was promised. Python runs it without complaint and returns "four for Asha". Hints are stored as notes; the interpreter never enforces them.', () => {
      code.set({ hl: [3] });
      s.show(argName, argGuests, ret);
      a1.set({ opacity: 1, progress: 1 });
      a2.set({ opacity: 1, progress: 1 });
      argGuests.tone('amber');
      slotGuests.set({ tone: 'amber', sub: 'holds "four", which is text' }).glow();
    });

    s.step('A static checker does', 'A static checker such as mypy or pyright reads your source code without running it and compares every call with the hints. It reports this mismatch, with the line number, before the program ever starts.', () => {
      code.set({ hl: [0, 3] });
      checker.show().pulse();
      aRead.set({ opacity: 1, progress: 1 });
      checkMsg.show();
      slotGuests.set({ tone: 'rose' });
    });

    s.step('Data arrives at run time', 'A checker can only see code. This JSON, a common text format for data, was written by a language model while the program ran, as the arguments of a tool call. No checker saw it in advance, so it has to be checked now, on arrival.', () => {
      s.hide(part1);
      code.set({ hl: [] });
      raw.show().pulse();
      llm.show();
      aWrote.set({ opacity: 1, progress: 1 });
      heads[0].show();
      ins.forEach((b) => b.show());
    });

    s.step('Describe the shape you expect', 'A pydantic model is a class whose type hints form a schema: name must be text, guests a whole number, vip true or false with False as its default. In this class the hints are enforced.', () => {
      code.set({ title: 'booking.py · with pydantic', lines: P2, hl: [0, 1, 2, 3] });
      heads[1].show();
      rules.forEach((b) => b.show());
    });

    checkStep(0, 'Check name', `The payload has name = "${data.name}". The schema asks for text and this is text, so the field passes unchanged.`);
    heads[2].show();

    const r1 = results[1];
    checkStep(1, 'Check guests', r1.converted
      ? `"${data.guests}" is text, but it reads cleanly as a whole number, so pydantic converts it to ${r1.value}. Conversion like this is the default behaviour; strict mode would refuse it.`
      : r1.ok
        ? `guests is ${data.guests}, a whole number, as the schema asks. The field passes.`
        : r1.type === 'missing'
          ? 'The payload has no guests key at all, and the schema gives guests no default. The field is recorded as missing. Validation does not stop: the remaining fields are still checked.'
          : `"${data.guests}" is text that cannot be read as a whole number. The field is rejected and the reason is recorded. Validation does not stop: the remaining fields are still checked.`);

    const r2 = results[2];
    checkStep(2, 'Check vip', 'vip' in data
      ? `vip is ${json(data.vip)}, a JSON boolean, which is exactly what the schema asks for. In Python it becomes ${py(r2.value)}.`
      : `The payload has no vip key, but the schema supplies a default for vip, so the field is filled in with ${py(r2.value)}.`);

    s.step(allOk ? 'A typed object' : 'One error, clearly named', allOk
      ? `All three fields passed, so model_validate_json returns a Booking object. From this line on, the rest of the program can trust that guests is the number ${results[1].value}, not text.`
      : `One field failed, so no object is built. pydantic raises a ValidationError that names the field and the reason: ${errors[0].f.name}, "${errors[0].r.msg === 'Field required' ? 'Field required' : 'Input should be a valid integer'}".`, () => {
      code.set({ hl: [5] });
      raw.set({ hl: [] });
      ins.forEach((b) => b.glow(false));
      verdict.show().pulse();
    });

    s.step('In an AI system', allOk
      ? 'This is how tool calls and structured output are handled: the model writes JSON, the schema checks it, and only then does your function run, with real typed values.'
      : 'This is how tool calls and structured output are handled. When validation fails, the error text is sent back to the model, which reads it and writes the arguments again.', () => {
      action.show().pulse();
      aAct.set({ opacity: 1, progress: 1 });
      if (!allOk) aRetry.set({ opacity: 1, progress: 1 });
    });

    s.step('Three layers', 'Hints describe what you expect. A static checker tests your own code against them before it runs. A validator tests outside data against them when it arrives. Python on its own does neither.', () => {
      code.set({ hl: [1, 2, 3] });
      s.hide(heads, ins, rules, outs, toRule, toOut);
      LAYERS.forEach((b) => b.show());
    });
  },
};
