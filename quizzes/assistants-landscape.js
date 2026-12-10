// Quiz for lessons/assistants-landscape.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'In this step you press send. What does the app put into the request it sends to the model?',
    show: 3, step: 3,
    a: 'Your message, the earlier chat and the app\'s hidden instructions',
    wrong: ['Only the last message you typed', 'Your message and notes the model saved about you', 'A summary of the chat written by the model'],
    why: 'The app packs your message with the earlier chat and its own hidden instructions into one request. The model itself keeps nothing between messages.',
  },
  {
    q: 'Looking at the bars in this step, roughly what percent probability does the model give "Paris" as the next word?',
    show: 4, step: 4,
    num: 91, tol: 1,
    why: '"Paris" gets a probability of 0.91, about 91%, so it is the likely next word. The model then adds it and predicts the next token.',
  },
  {
    q: 'Saved chats and memory are part of the model, so a developer calling the same model through the API gets them too.',
    step: 9,
    a: false,
    why: 'Saved chats, memory and upload buttons are app features. The API reaches the same model but has none of them unless the developer builds them.',
  },
  {
    q: 'The answer has come back in this step. Which part keeps the conversation?',
    show: 6, step: 6,
    a: 'The app, in your chat history',
    wrong: ['The model, which remembers each chat', 'The API, for every program that calls it', 'The provider\'s training data, straight away'],
    why: 'The app shows the answer and saves it in your chat history. The model itself keeps nothing; the app stores the conversation.',
  },
  {
    q: 'Two people use the same assistant, one on a free plan and one on a paid plan, and get answers of different quality. What is a likely reason?',
    step: 7,
    a: 'The plans may use different model tiers',
    wrong: ['Paid plans send fewer hidden instructions', 'The model types faster for paid users', 'Free plans answer without a model'],
    why: 'Each provider has larger, slower tiers and smaller, faster ones, and free and paid plans may use different ones. Check which model actually answered.',
  },
];
