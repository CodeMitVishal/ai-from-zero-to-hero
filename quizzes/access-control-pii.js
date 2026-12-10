// Quiz for lessons/access-control-pii.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Asha may not read the two top-ranked chunks here. What should happen to them next?',
    show: 4, step: 5,
    a: 'They are dropped from the candidates before any ranking',
    wrong: ['They go into the prompt with an instruction to withhold them', 'They are redacted and then shown to Asha', 'They are ranked lower but kept as candidates'],
    why: 'Each chunk\'s access list is compared with Asha\'s groups first. The chunks she may not read are dropped before ranking, so their text never enters the prompt.',
  },
  {
    q: 'Six chunks are indexed and 3 of them share a group with Asha. How many chunks are dropped before ranking?',
    step: 5,
    num: 3, tol: 0,
    why: '6 − 3 = 3. The 3 chunks with no shared group are removed from the candidates, and the top 2 of the remaining 3 go into the prompt.',
  },
  {
    q: 'Both strings in this step match the card pattern. Why is the second one left alone?',
    show: 9, step: 9,
    a: 'Its Luhn sum is not divisible by 10',
    wrong: ['It has fewer digits than a card number', 'A name recogniser labelled it as a person', 'It sits in a chunk Asha is allowed to read'],
    why: 'The first sums to 30, divisible by 10, so it is a card number. The second sums to 64, so it is just a claim reference. The checksum removes false alarms.',
  },
  {
    q: 'Why not retrieve every chunk and instruct the model to withhold what the user may not see?',
    step: 6,
    a: 'A model that has been shown a salary can be talked into repeating it',
    wrong: ['Models are unable to follow instructions in a system prompt', 'Retrieving every chunk is too slow for single sign-on', 'Instructions in the prompt switch off the PII redaction'],
    why: 'Permissions are enforced in retrieval, where a rule cannot be argued with. The model cannot leak a chunk it was never shown.',
  },
  {
    q: 'Why should PII detection be treated as risk reduction, not a guarantee?',
    step: 10,
    a: 'Recognisers miss some names and unusual formats',
    wrong: ['Pattern rules cannot find email addresses reliably', 'The Luhn check flags every 16-digit number as a card', 'Tokens cannot be mapped back to the real values'],
    why: 'Names have no fixed shape, so they need a named-entity model, and that model has false negatives. Limit what is collected and retained as well.',
  },
];
