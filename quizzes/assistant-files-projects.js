// Quiz for lessons/assistant-files-projects.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'How does the assistant "remember" the custom instructions shown in this step?',
    show: 2, step: 2,
    a: 'They are sent again with every message',
    wrong: ['The model is retrained on them once', 'They are stored inside the model itself', 'The model keeps them between messages'],
    why: 'The model keeps nothing between messages. The app sends its own instructions and your custom instructions again with every message.',
  },
  {
    q: 'A 100,000-token window holds 13,800 tokens of instructions, chat, new message and answer room. At about 500 tokens a page, how many whole pages fit?',
    show: 6, step: 7,
    num: 172, tol: 0,
    why: '100,000 minus 13,800 leaves 86,200 tokens free. 86,200 ÷ 500 = 172.4, so up to 172 whole pages fit in this example.',
  },
  {
    q: 'A huge upload was handled with retrieval, and you ask "list every date in this file". Why might some dates be missing?',
    step: 8,
    a: 'The model only saw the chunks that matched the question',
    wrong: ['Retrieval removes dates from the text', 'The model refuses to read whole files', 'Dates are turned into image tokens'],
    why: 'With retrieval the app splits the files into chunks and puts in only the most relevant ones. A question that needs the whole document can miss the rest.',
  },
  {
    q: 'What happens to the oldest part of the chat in this step?',
    show: 9, step: 9,
    a: 'It is squeezed into a short summary and its details are lost',
    wrong: ['It is moved into memory for later chats', 'It is turned into image tokens to save room', 'It is kept in full, but read more slowly'],
    why: 'A long chat can outgrow the window. Here the oldest 6,000 tokens become a 600-token summary, and their details are gone. Restate what matters.',
  },
  {
    q: 'Memory features work by changing the model so that it learns about you.',
    step: 10,
    a: false,
    why: 'Memory saves short notes about you, or looks back at past chats, and adds the relevant parts to a new chat. It is more text in the window, not a change to the model.',
  },
];
