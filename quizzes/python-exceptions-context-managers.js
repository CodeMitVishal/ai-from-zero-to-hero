// Quiz for lessons/python-exceptions-context-managers.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'The line in this picture has just failed, and parse has no try around it. What happens next?',
    show: 5, step: 6,
    a: 'parse\'s frame is thrown away and the exception goes back to load',
    wrong: ['Python ends the program at once and prints a traceback', 'parse skips the failing line and returns None to load', 'The exception jumps straight to main, skipping load'],
    why: 'With no try in parse, the rest of parse never runs, its frame is discarded and the exception passes back to the caller. This is called unwinding the stack.',
  },
  {
    q: 'The exception is now leaving load, which holds the file open in a with-block. What happens to the file?',
    show: 6, step: 7,
    a: '__exit__ runs and closes it, then the exception carries on to main',
    wrong: ['It stays open until the program ends', 'It is closed only if load catches the exception', '__exit__ closes it and the exception stops there'],
    why: 'However a with-block ends, Python calls __exit__, so the file is closed even with an error in flight. load has no except, so the exception keeps travelling back to main.',
  },
  {
    q: 'main\'s except ValueError block has just set n = 0. Which of the remaining parts run now?',
    show: 8, step: 9,
    a: 'Only finally, so "done" is printed',
    wrong: ['else and then finally, so "ok" and "done" are printed', 'Only else, so "ok" is printed', 'Neither, because the error was already handled'],
    why: 'else runs only when the try block had no error, so it is skipped. finally runs in every case. This run went try, except, finally.',
  },
  {
    q: 'Why is except Exception: pass around a large block a bad habit?',
    step: 8,
    a: 'It hides every failure, even typing mistakes in your own code',
    wrong: ['It catches nothing, since Exception is too general a type', 'It makes the finally block run twice', 'It stops the with-block from closing the file'],
    why: 'A handler for Exception catches the whole family: ValueError, KeyError, TypeError and more. Catch the narrowest type you can recover from, wrap only the risky line, and log the rest.',
  },
  {
    q: 'A finally block handles an unmatched exception, so it does not reach the caller.',
    step: 10,
    a: false,
    why: 'finally only runs clean-up. An exception that no except matched carries on to the caller after finally finishes.',
  },
];
