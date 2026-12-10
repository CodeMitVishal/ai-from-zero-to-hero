// Quiz for lessons/insecure-output-handling.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'In this step nobody clicks anything. What sends the user\'s email to the attacker?',
    show: 5, step: 5,
    a: 'The browser requests the image address as soon as it renders it',
    wrong: ['The model sends the email to the attacker directly', 'The image file runs a script once it is downloaded', 'The user copies the image link into a new tab'],
    why: 'The page turns the markdown into HTML and the browser requests the image address at once. Its query string carries the data, so the attacker reads it in their server log.',
  },
  {
    q: 'The user\'s question was checked and is harmless, so the model\'s output can be trusted.',
    step: 3,
    a: false,
    why: 'Injected instructions can arrive through retrieved documents or tool results, so the output can be hostile even when the user is not. Treat output as untrusted input to the next program.',
  },
  {
    q: 'Which defence makes the browser refuse to load an exfiltration image from attacker.example?',
    step: 7,
    a: 'A content security policy such as img-src \'self\'',
    wrong: ['A parameterised query for the database', 'subprocess with an argument list', 'Presidio redaction of the logs'],
    why: 'A content security policy is a response header the browser enforces. With img-src \'self\' it loads images only from the page\'s own host, so the request is never sent.',
  },
  {
    q: 'A team tells the model in its prompt to "only write safe SQL". What does the lesson say actually fixes the risk?',
    step: 8,
    a: 'Parameterised queries and least-privilege database accounts',
    wrong: ['A stricter and longer system prompt', 'Checking the user\'s question for SQL words', 'Asking the model to explain its SQL first'],
    why: 'The fix is structural. A parameterised query sends model text as a value the database never runs, and that holds however the model was persuaded.',
  },
  {
    q: 'In this step the email and the key leak even though no attacker is involved. Why?',
    show: 9, step: 9,
    a: 'Every prompt and answer is logged with no redaction',
    wrong: ['The browser loaded an image from attacker.example', 'The database ran SQL written by the model', 'The content security policy was switched on'],
    why: 'The app logs every prompt and answer, so the email and key sit in the logs for anyone with access, often for months. Keep secrets out of prompts and redact personal data before the logs.',
  },
];
