// Quiz for lessons/python-type-hints-validation.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'This function is now called as book("Asha", "four"). What does Python itself do?',
    show: 1, step: 2,
    a: 'Runs it without complaint and returns "four for Asha"',
    wrong: ['Raises a TypeError because guests must be an int', 'Converts "four" to the number 4 before running', 'Refuses to start the program until the call is fixed'],
    why: 'Python stores hints as notes and never enforces them at run time. Only a static checker (for your code) or a validator (for outside data) turns a hint into a check.',
  },
  {
    q: 'A pydantic model hints guests: int and the JSON sends "guests": "4" as text. In the default mode, what value does guests get?',
    step: 5,
    num: 4, tol: 0,
    why: 'In the default (lax) mode pydantic converts values that fit without loss, so the text "4" becomes the whole number 4. Switch on strict mode if that is not acceptable.',
  },
  {
    q: 'name has passed. The validator now checks guests = "four" from this payload. What happens?',
    show: 6, step: 7,
    a: 'The field is rejected, the reason noted, and vip is still checked',
    wrong: ['Validation stops at once and vip is never checked', 'guests is set to 0 and validation carries on', 'The text is kept as it is, since the JSON is valid'],
    why: '"four" cannot be read as a whole number, so guests is rejected. Every field is checked before any error is reported, and then one ValidationError lists each failure.',
  },
  {
    q: 'This payload has no vip key at all. What happens to that field?',
    show: 7, step: 8,
    a: 'The schema\'s default fills it in with False',
    wrong: ['It is rejected with "Field required"', 'It is left out of the object entirely', 'It is set to None until the model resends it'],
    why: 'The schema says vip: bool = False, so a missing vip gets the default. A field with no default, such as guests, would be reported as missing.',
  },
  {
    q: 'Which tool reads your source code without running it and reports where a value does not match a hint?',
    step: 3,
    a: 'mypy',
    wrong: ['pydantic', 'dataclasses', 'FastAPI'],
    why: 'mypy is a static checker. pydantic and FastAPI validate data at run time, and dataclasses generates methods from hints but performs no checking.',
  },
];
