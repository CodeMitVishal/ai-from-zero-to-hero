// Exceptions and with-blocks: one small program, run twice. A toggle decides whether the
// file holds a number or not, so the viewer sees both routes through the same code.
const CODE = [
  'def main():',
  '    try:',
  '        n = load("n.txt")',
  '    except ValueError:',
  '        n = 0',
  '    else:',
  '        print("ok")',
  '    finally:',
  '        print("done")',
  '',
  'def load(path):',
  '    with open(path) as f:',
  '        return parse(f)',
  '',
  'def parse(f):',
  '    return int(f.read())',
];

export default {
  id: 'python-exceptions-context-managers',
  title: 'Errors, exceptions & with-blocks',
  tagline: 'What happens when a line fails, how the error travels back through the functions that called it, and how a with-block always cleans up.',

  mechanism: [
    {
      h: 'An error is an object',
      p: [
        'When a line cannot do its job, Python does not just stop. It builds an exception: an ordinary object that records what went wrong (its type, such as ValueError or FileNotFoundError), a message, and the place it happened. Creating and sending off that object is called raising it. You can raise one yourself with the raise statement.',
        'Exception types form a family tree. ValueError, KeyError and TypeError are all kinds of Exception, so a handler written for Exception catches all three. A handler for ValueError catches only that branch.',
      ],
    },
    {
      h: 'It travels back through the callers',
      p: [
        'Every function call adds a frame to the call stack: a record of which function is running, its local names, and where to return to. When a line raises, Python abandons the rest of that function and looks for a try block around the failing line. If there is none, the frame is discarded and the search continues in the caller, then in its caller, one frame at a time. This is called unwinding the stack.',
        'The first try block whose except clause matches the exception type stops the journey. Its handler runs and the program carries on from there. If no caller catches it, Python prints a traceback, which is the list of frames the exception passed through, and the program ends.',
      ],
    },
    {
      h: 'try, except, else, finally',
      p: [
        'The four parts run in a fixed order. The try block runs first. If it raises, the matching except block runs. If it does not raise, the else block runs instead. The finally block runs last in every case: after success, after a handled error, and even while an unhandled error is still on its way out.',
        'Put only the risky line in try, the recovery in except, the code that depends on success in else, and the clean-up in finally.',
      ],
      formula: 'no error:  try → else → finally        error:  try (cut short) → except → finally',
    },
    {
      h: 'with: clean-up you cannot forget',
      p: [
        'Files, network connections, locks and GPU settings must be released when you are done with them, including when something fails half-way. A with-block packages that promise. On the way in, Python calls the object\'s __enter__ method and binds its return value to the name after as. On the way out, however the block ends, Python calls __exit__.',
        'If the block ended because of an exception, __exit__ receives its type, value and traceback, does its clean-up, and the exception then carries on to the caller (unless __exit__ returns a true value, which swallows it). Any object with these two methods is a context manager.',
      ],
    },
  ],

  toolsNote: 'The mechanism is built into the language. These tools are built on top of it, and each one is a try block or a context manager underneath.',
  tools: [
    { name: 'open() and pathlib', kind: 'standard library', note: 'A file object is a context manager: __enter__ returns the file, __exit__ calls close(), which flushes buffered writes and hands the file back to the operating system.' },
    { name: 'contextlib', kind: 'standard library', note: 'The @contextmanager decorator turns a generator function into a context manager: the code before yield becomes __enter__ and the code after it becomes __exit__. suppress() is a ready-made one that swallows the exceptions you name.' },
    { name: 'logging', kind: 'standard library', note: 'logging.exception() called inside an except block writes your message plus the full traceback of the exception being handled, so a caught error still leaves a record.' },
    { name: 'tenacity', kind: 'retry library', note: 'Wraps a function in a loop with a try block: if the call raises one of the exceptions you list, it waits (often longer each time) and calls again. Common around rate-limited model APIs.' },
    { name: 'torch.no_grad() / torch.autocast()', kind: 'PyTorch', note: 'Context managers that switch a global setting on entry (stop recording gradients, use mixed precision) and restore the previous setting on exit, even if the model call fails.' },
    { name: 'pytest', kind: 'testing', note: 'with pytest.raises(ValueError): runs the block and passes only if that exception type is raised inside it. Its __exit__ inspects the exception it is given.' },
  ],

  pipeline: {
    stages: ['Open a resource', 'Call a model or API', 'A line raises', 'Unwind the stack', 'Handle or retry', 'Clean up, always'],
    active: 3,
    note: 'In an AI application the risky lines are the ones that touch the outside world: reading a file, calling a model API, parsing the JSON it returns. Exceptions carry the failure to the one place that knows what to do about it, and with-blocks release files and connections on the way.',
  },

  pitfalls: [
    'A bare except: or except Exception: pass hides every failure, including typing mistakes in your own code. Catch the narrowest type you know how to recover from, and log the rest.',
    'A try block that wraps fifty lines catches errors you did not plan for. Wrap the one line that can fail, and put the code that depends on its success in else.',
    'finally does not handle the error. It only runs clean-up; an exception that no except matched carries on to the caller after finally finishes.',
    'Opening a file without with leaves it open if a later line raises. The with-block is what guarantees close() runs.',
    'Catching an exception and carrying on with a made-up default can be worse than crashing. A wrong number that looks fine travels silently into your results.',
  ],

  takeaways: [
    'A failing line raises an exception object, which travels back through the functions that called it, newest first, until one catches it with a matching except clause.',
    'try runs first; except runs on a matching error; else runs only when there was no error; finally runs in every case.',
    'A with-block calls __enter__ on the way in and guarantees __exit__ on the way out, error or not.',
    'Catch specific exception types near the place that can sensibly recover, and let the rest travel.',
  ],

  sources: [
    { title: 'Python Tutorial: Errors and Exceptions', url: 'https://docs.python.org/3/tutorial/errors.html' },
    { title: 'Python Language Reference: With Statement Context Managers', url: 'https://docs.python.org/3/reference/datamodel.html#with-statement-context-managers' },
    { title: 'Python Standard Library: Built-in Exceptions', url: 'https://docs.python.org/3/library/exceptions.html' },
    { title: 'Python Standard Library: contextlib', url: 'https://docs.python.org/3/library/contextlib.html' },
  ],

  build(s) {
    const err = s.toggle('err', { label: 'An error occurs (the file holds "abc", not a number)', value: true });
    const content = err ? 'abc' : '42';
    const n = err ? 0 : 42;                       // what main ends up with
    const printed = err ? ['done'] : ['ok', 'done'];
    const route = err ? ['try', 'except', 'finally'] : ['try', 'else', 'finally'];

    // ---- left: the program
    const code = s.code({ x: 180, y: 280, w: 320, lines: CODE, title: 'errors.py', hl: [0] });

    // ---- top right: which parts of the try statement have run
    const PARTS = ['try', 'except', 'else', 'finally'];
    const px = [449, 599, 749, 899];
    const chips = PARTS.map((p, i) => s.box({ x: px[i], y: 50, w: 128, h: 44, label: p, mono: true, size: 17, tone: 'ink', variant: 'outline' }));
    PARTS.slice(1).forEach((_, i) => s.arrow({ from: chips[i], to: chips[i + 1], tone: 'muted', width: 1.5, gap: 4 }));
    const routeText = s.text({ x: 674, y: 96, text: `this run:  ${route.join('  →  ')}`, size: 15, tone: 'muted', opacity: 0 });

    // ---- middle: the call stack
    s.frame({ x: 530, y: 315, w: 300, h: 330, label: 'Call stack · newest on top', tone: 'muted' });
    const fParse = s.box({ x: 530, y: 228, w: 260, h: 70, label: 'parse(f)', sub: `f.read() gives "${content}"`, mono: true, opacity: 0 });
    const fLoad = s.box({ x: 530, y: 315, w: 260, h: 70, label: 'load("n.txt")', sub: 'path = "n.txt"', mono: true, opacity: 0 });
    const fMain = s.box({ x: 530, y: 402, w: 260, h: 70, label: 'main()', sub: 'n is not set yet', mono: true, tone: 'blue' });

    // ---- right: the file, the travelling object, the output
    const file = s.box({ x: 850, y: 150, w: 230, h: 64, label: 'n.txt', sub: `holds "${content}" · closed`, mono: true, tone: 'ink' });
    const obj = s.box({
      x: 850, y: 228, w: 230, h: 70, mono: true, opacity: 0,
      label: err ? 'ValueError' : '42',
      sub: err ? 'an exception object' : 'an ordinary return value',
      tone: err ? 'rose' : 'green',
    });
    const out = s.box({ x: 850, y: 494, w: 230, h: 58, label: printed.join('   '), sub: 'printed on the screen', mono: true, tone: 'ink', opacity: 0 });

    const chip = (name, tone, { skipped = false } = {}) => {
      const c = chips[PARTS.indexOf(name)];
      c.set({ tone, variant: skipped ? 'ghost' : 'soft', opacity: skipped ? 0.4 : 1 });
      return c;
    };

    s.step('A program that reads a number', err
      ? 'main calls load, and load calls parse. The file n.txt holds the text "abc", which is not a number, so one line is going to fail. Watch where the failure goes.'
      : 'main calls load, and load calls parse. The file n.txt holds the text "42", so nothing fails this time. Watch which parts of the try statement run.', () => {
      fMain.glow();
    });

    s.step('Each call adds a frame', 'main enters its try block and calls load. Each call adds a frame to the call stack: a note of which function is running, its names, and where to go back to.', () => {
      code.set({ hl: [1, 2] });
      chip('try', 'amber').pulse();
      fMain.glow(false).tone('ink');
      fLoad.set({ opacity: 1, tone: 'blue' }).glow();
    });

    s.step('with opens the file', 'with open(path) as f calls the file\'s __enter__ method and names the open file f. Python also notes that __exit__ must be called when this block ends, however it ends.', () => {
      code.set({ hl: [11] });
      fLoad.set({ sub: 'f = the open file' });
      file.set({ tone: 'teal', sub: `holds "${content}" · open` }).glow().pulse();
    });

    s.step('One more call', `Inside the with-block, load calls parse, so a third frame goes on top. parse reads the text "${content}" from the file and hands it to int().`, () => {
      code.set({ hl: [12, 15] });
      fLoad.glow(false).tone('ink');
      fParse.set({ opacity: 1, tone: 'blue' }).glow();
      file.glow(false);
    });

    s.step(err ? 'The line fails' : 'The line succeeds', err
      ? 'int("abc") cannot make a number. Python stops that line and creates an exception object: a ValueError with the message "invalid literal for int() with base 10: \'abc\'".'
      : 'int("42") returns the number 42. No exception is created, so from here every function simply returns the normal way.', () => {
      code.set({ hl: [15] });
      fParse.tone(err ? 'rose' : 'green');
      obj.show().pulse();
    });

    s.step(err ? 'No handler here' : 'parse returns', err
      ? 'parse has no try around that line. Its frame is thrown away, the rest of parse never runs, and the exception passes back to the caller: the line in load that called parse.'
      : 'parse finishes, its frame is removed from the stack, and the value 42 goes back to the line in load that called it.', () => {
      code.set({ hl: [12] });
      fParse.glow(false).hide();
      fLoad.tone(err ? 'rose' : 'blue').glow();
      obj.moveTo(850, 315);
    });

    s.step(err ? 'with cleans up anyway' : 'with cleans up', err
      ? 'The with-block is ending, so Python calls __exit__ and the file is closed, even with an error in flight. load has no except either, so the exception keeps travelling back, to main.'
      : 'The with-block is ending, so Python calls __exit__ and the file is closed. Then load returns 42 to main and its frame is removed.', () => {
      code.set({ hl: [11] });
      file.set({ tone: 'green', sub: 'closed by __exit__' }).pulse();
      fLoad.glow(false).hide();
      fMain.tone(err ? 'rose' : 'blue').glow();
      obj.moveTo(850, 402);
    });

    s.step(err ? 'except matches' : 'except is skipped', err
      ? 'The call in main sits inside a try. Python checks the except clauses in order: ValueError matches, so the exception stops here and n = 0 runs. The program carries on.'
      : 'Back in main, n = 42. The try block finished without an error, so the except clause is skipped entirely.', () => {
      code.set({ hl: err ? [3, 4] : [2] });
      chip('try', err ? 'rose' : 'green');
      if (err) chip('except', 'amber').pulse(); else chip('except', 'muted', { skipped: true });
      fMain.set({ tone: 'blue', sub: `n = ${n}` });
      obj.set({ opacity: 0.45, sub: err ? 'caught: goes no further' : 'stored in n' });
    });

    s.step('else, then finally', err
      ? 'else runs only when the try block had no error, so it is skipped. finally runs in every case, so "done" is printed.'
      : 'else runs because the try block had no error: it prints "ok". finally runs in every case, so "done" is printed after it.', () => {
      code.set({ hl: err ? [7, 8] : [5, 6, 7, 8] });
      if (err) { chip('except', 'green'); chip('else', 'muted', { skipped: true }); } else chip('else', 'green');
      chip('finally', 'green').pulse();
      out.set({ opacity: 1, tone: 'green' });
      obj.hide();
    });

    s.step('Two routes, same clean-up', `This run went ${route.join(', ')}. ${err ? 'Without the error it would be try, else, finally.' : 'With an error it would be try, except, finally.'} Either way the file is closed and finally runs. Flip the switch to watch the other route.`, () => {
      code.set({ hl: [] });
      routeText.show();
      fMain.glow(false);
      file.glow();
      out.glow();
    });
  },
};
