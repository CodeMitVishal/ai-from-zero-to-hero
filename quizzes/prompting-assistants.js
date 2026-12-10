// Quiz for lessons/prompting-assistants.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'If your request gives a clear goal, context, an example and a format, you can trust the dates and names in the answer without checking.',
    step: 10,
    a: false,
    why: 'A better request lowers the chance of a poor answer but does not remove it. The model may still copy a date badly, so check names, dates and numbers.',
  },
  {
    q: 'Why does the answer in this step sound generic and miss the details you needed?',
    show: 2, step: 2,
    a: 'Each blank in the request was filled with the most common choice',
    wrong: ['The assistant had too little time to think', 'The request used no special magic words', 'The answer was cut short to save tokens'],
    why: 'The model knows only what is in the request and the chat. Every gap was filled with the most typical choice, so the answer is generic. No special words are needed.',
  },
  {
    q: 'Next, constraints and format are added: under 60 words, short lines, ending with your phone number. How many of the 7 checks will the answer then meet?',
    show: 5, step: 6,
    num: 6, tol: 0,
    why: 'Constraints and format fix two checks at once, "under 60 words" and "ends with your number", taking the answer from 4 to 6 of 7. The follow-up fixes the last one.',
  },
  {
    q: 'You have last year\'s party note that your neighbours liked. What is the best way to get the same style?',
    step: 5,
    a: 'Paste the note into the request as an example',
    wrong: ['Ask for "the same style as last year"', 'Add "be very detailed and accurate"', 'Leave it out so the model can be creative'],
    why: 'The model cannot see what you have unless you paste it in. An example shows what good looks like, so the model copies that plain, friendly style.',
  },
  {
    q: 'You give the assistant the same facts about yourself at the start of every chat. What saves you retyping them?',
    step: 9,
    a: 'Custom instructions or project instructions',
    wrong: ['A longer first message in each chat', 'The Copilot Prompt Gallery', 'A follow-up at the end of each chat'],
    why: 'Saved instructions, such as ChatGPT custom instructions or project instructions, are added to every new chat, so you do not repeat the same context.',
  },
];
