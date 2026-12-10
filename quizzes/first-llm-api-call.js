// Quiz for lessons/first-llm-api-call.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Where should you keep the API key your program uses?',
    step: 2,
    a: 'In an environment variable or a secret manager',
    wrong: ['In the code, next to the request', 'In the web page that calls the API', 'In a public code repository as a backup'],
    why: 'The key says who is calling and who pays. Keep it outside your code, in an environment variable or a secret manager, never in a web page or a repository.',
  },
  {
    q: 'This call used the tokens shown here. At EXAMPLE prices of $2 per million input and $8 per million output tokens, what does it cost in dollars?',
    show: 7, step: 8,
    num: 0.004, tol: 0.00005,
    why: '800 × 2 + 300 × 8 = 1,600 + 2,400 = 4,000, divided by a million is $0.0040. Output is 60% of it.',
  },
  {
    q: 'What is your program doing in this step, and why?',
    show: 10, step: 10,
    a: 'Waiting longer between retries because it went over the rate limit',
    wrong: ['Retrying at once because the key was wrong', 'Stopping for good because the bill is too high', 'Sending the request to a second provider'],
    why: 'Over the cap the provider returns status 429. Wait and retry, doubling the wait (1, 2, 4 seconds here), cap the number of tries and add a little randomness.',
  },
  {
    q: 'In the simplest form, the model remembers earlier messages, so your program only needs to send the newest one.',
    step: 4,
    a: false,
    why: 'In the simplest form the model keeps nothing between calls, so the earlier messages are sent again with each request. That is why long chats cost more.',
  },
  {
    q: 'Why set a hard spending limit in the console, not only an email alert?',
    show: 11, step: 11,
    a: 'A looping bug or a leaked key can run up costs overnight',
    wrong: ['Providers refuse requests until a limit is set', 'A limit makes each token cheaper', 'Alerts only work on business plans'],
    why: 'A bug that loops, or a leaked key, can run up costs quickly. A hard limit blocks usage and stops the bill; an alert only tells you.',
  },
];
