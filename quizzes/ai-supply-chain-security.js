// Quiz for lessons/ai-supply-chain-security.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'In this step, why is the model file refused before a single byte is parsed?',
    show: 7, step: 7,
    a: 'Its recomputed digest does not match the signed digest',
    wrong: ['It is a pickle rather than a safetensors file', 'It is listed as affected in a new advisory', 'Its signature has expired after a few minutes'],
    why: 'The loader recomputes the digest, b6236a3b, and compares it with the signed 981f696a. They differ, so the file is refused and nothing runs.',
  },
  {
    q: 'How many bytes of raw data does the 2 by 3 tensor of 4-byte floats in this step take?',
    show: 3, step: 3,
    num: 24,
    why: '2 × 3 = 6 values at 4 bytes each is 24 bytes. A safetensors file holds a length, a JSON header and these raw bytes, with no instructions to execute.',
  },
  {
    q: 'Why can loading an untrusted pickle model file run someone else\'s code?',
    step: 2,
    a: 'GLOBAL can import any function and REDUCE calls it',
    wrong: ['Its JSON header can name a script to start', 'Its tensors are decompressed by a program inside it', 'Its hash is checked by running the file'],
    why: 'A pickle is a list of instructions the loader executes to rebuild objects. GLOBAL imports any function by name and REDUCE calls it, with your permissions.',
  },
  {
    q: 'Storing a model in safetensors makes it trustworthy.',
    step: 3,
    a: false,
    why: 'safetensors stops code execution on load. It says nothing about what the weights do: tampered or backdoored weights load just as smoothly.',
  },
  {
    q: 'A download page shows the file\'s digest next to the link. What does checking that digest protect against?',
    step: 5,
    a: 'Corruption, but not an attacker who can change both',
    wrong: ['Any tampering, since digests cannot be forged', 'A backdoor trained into the weights', 'Code that runs when a pickle is loaded'],
    why: 'A digest only helps if the expected value comes from a source the attacker cannot edit. A signature on the digest ties it to a known signer.',
  },
];
