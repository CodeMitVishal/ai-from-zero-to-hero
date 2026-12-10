// Quiz for lessons/assistant-privacy-data.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'The message travels to the provider over an encrypted connection in this step. What does that encryption protect?',
    show: 2, step: 2,
    a: 'The message on its way; the provider can still read it',
    wrong: ['The message from the provider on its servers', 'The chat from being stored in your history', 'The chat from ever being seen by reviewers'],
    why: 'Encryption protects the message on the way. Once it arrives at the provider\'s servers, where the model runs, the provider can read it.',
  },
  {
    q: 'You delete a chat from your history on a personal plan. What happens to it?',
    step: 4,
    a: 'It leaves your view and is removed from the servers after a set period',
    wrong: ['It is erased from the provider\'s servers at once', 'It stays forever, because chats cannot be deleted', 'It is moved into the training data'],
    why: 'Deleting removes the chat from view; providers then delete it from their servers after a set period. Flagged or reviewed chats can be kept longer.',
  },
  {
    q: 'With the setting shown in this step switched on, what may happen to your chats?',
    show: 7, step: 7,
    a: 'They may be used to train future models',
    wrong: ['They are deleted as soon as you get an answer', 'They are kept only on your own device', 'They can no longer be read by the provider'],
    why: 'With the improve-the-model setting on, chats may be used to train future models. In ChatGPT it is on unless you turn it off; Claude asks you to choose.',
  },
  {
    q: 'Even with the training setting off, rating an answer with a thumb can make that conversation available for training.',
    step: 7,
    a: true,
    why: 'Feedback is a common exception: rating an answer can make that conversation available for training even if you opted out.',
  },
  {
    q: 'You want help with a work report that contains confidential client data. What should you do?',
    step: 9,
    a: 'Use your employer\'s approved plan, under its rules',
    wrong: ['Use your personal account, then delete the chat', 'Use a temporary chat in your personal account', 'Paste it in, since the connection is encrypted'],
    why: 'On a personal account, company data falls under consumer terms. Confidential work data belongs only in the plan your employer has approved.',
  },
];
