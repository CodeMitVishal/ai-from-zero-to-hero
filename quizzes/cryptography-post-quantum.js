// Quiz for lessons/cryptography-post-quantum.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Which of the four jobs proves who made some data and that it is unchanged, but keeps nothing secret?',
    step: 1,
    a: 'Signing',
    wrong: ['Encryption', 'Hashing', 'Encoding'],
    why: 'A signature made with a private key can be checked by anyone with the public key: authenticity and integrity, no secrecy. Encryption hides data; a hash shows change but not who made it.',
  },
  {
    q: 'In this step a listener sees only the values 8 and 19. What shared secret do both sides reach?',
    show: 6, step: 6,
    num: 2,
    why: 'Each side mixes the other\'s public value with its own secret, and both reach 2. An eavesdropper who sees only 8 and 19 cannot derive it.',
  },
  {
    q: 'According to this step, about how many bits of security does AES-256 keep against Grover\'s algorithm?',
    show: 10, step: 10,
    num: 128,
    why: 'Grover only speeds up brute-force search, at worst halving the effective key length: AES-256 falls to about 128 bits and AES-128 to about 64. Longer keys are enough.',
  },
  {
    q: 'No large quantum computer exists yet, so key exchange can safely stay as it is until one is built.',
    step: 11,
    a: false,
    why: 'Harvest now, decrypt later: traffic recorded today can be stored and opened once its key exchange is breakable. Long-lived secrets need quantum-safe key agreement now.',
  },
  {
    q: 'Which finalised NIST standard replaces the key-agreement move?',
    step: 12,
    a: 'FIPS 203, ML-KEM',
    wrong: ['FIPS 204, ML-DSA', 'FIPS 205, SLH-DSA', 'FN-DSA, planned as FIPS 206'],
    why: 'ML-KEM (FIPS 203) is a key-encapsulation mechanism. ML-DSA and SLH-DSA are signature schemes, and FN-DSA is a compact signature still in progress in November 2026.',
  },
];
