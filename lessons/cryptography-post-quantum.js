// Encode, hash, encrypt, sign: four jobs worked on the message "Hi!" with toy numbers,
// then TLS in three moves, what a quantum computer changes, and the NIST post-quantum standards.
// Every number on screen is computed here.
const MSG = 'Hi!';
const ALT = 'Hi?';
const bytesOf = (str) => [...str].map((c) => c.charCodeAt(0));
const BYTES = bytesOf(MSG);
const bits = (n, w) => n.toString(2).padStart(w, '0');
const modpow = (b, e, m) => { let r = 1; for (let i = 0; i < e; i++) r = (r * b) % m; return r; };

// encode: Base64
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const ALLBITS = BYTES.map((b) => bits(b, 8)).join('');
const GROUPS = [0, 6, 12, 18].map((i) => parseInt(ALLBITS.slice(i, i + 6), 2));
const ENCODED = GROUPS.map((g) => B64[g]).join('');

// hash: a toy rolling hash (real ones: SHA-256)
const hashStates = (arr) => { const out = []; let h = 7; for (const b of arr) { h = (h * 31 + b) % 251; out.push(h); } return out; };
const HS = hashStates(BYTES), HS2 = hashStates(bytesOf(ALT));
const H = HS[HS.length - 1], H2 = HS2[HS2.length - 1];

// encrypt: XOR with a shared key (symmetric), toy RSA (public-key)
const KEY = [42, 17, 99];
const CIPHER = BYTES.map((b, i) => b ^ KEY[i]);
const RSA = { n: 33, e: 3, d: 7 }; // p = 3, q = 11
const SECRET = 4;
const RSA_C = modpow(SECRET, RSA.e, RSA.n);
const RSA_BACK = modpow(RSA_C, RSA.d, RSA.n);

// sign: hash, then transform with the private key
const HR = H % RSA.n, HR2 = H2 % RSA.n;
const SIG = modpow(HR, RSA.d, RSA.n);
const CHECK = modpow(SIG, RSA.e, RSA.n);

// TLS move 1: toy Diffie-Hellman
const DH = { p: 23, g: 5, a: 6, b: 15 };
const DH_A = modpow(DH.g, DH.a, DH.p), DH_B = modpow(DH.g, DH.b, DH.p);
const SHARED = modpow(DH_B, DH.a, DH.p);

// security strength in bits: today, after Shor, after Grover
const ALGS = ['RSA-2048', 'ECC P-256', 'AES-128', 'AES-256'];
const TODAY = [112, 128, 128, 256];
const AFTER_SHOR = [0, 0, 128, 256];
const AFTER_GROVER = AFTER_SHOR.map((v) => v / 2);

const JOBS = {
  encode: {
    label: 'Encode', sub: 'change the format', result: ENCODED, resultSub: `Base64 of "${MSG}"`,
    props: 'key: none\nreversible: by anyone\ngives: a safe format',
    stages: [
      { title: 'Encode: text to bytes', cap: `Encoding changes how data is written, nothing more. Start with the message "${MSG}". A computer stores it as three bytes: ${BYTES.join(', ')}. Each byte is eight bits.`,
        calc: BYTES.map((b, i) => `${MSG[i]} = ${b} = ${bits(b, 8)}`) },
      { title: 'Encode: regroup the bits', cap: `Base64 takes the same 24 bits and cuts them into groups of 6 instead of 8. Each group is a number from 0 to 63, and each number stands for one safe character. The result is ${ENCODED}.`,
        m2: { title: 'the same 24 bits, in groups of 6', values: GROUPS, tone: 'teal' },
        calc: [GROUPS.map((g) => bits(g, 6)).join(' '), ...GROUPS.map((g) => `${g} stands for ${B64[g]}`), `Base64: ${ENCODED}`] },
      { title: 'Encode: no secrecy', cap: 'Anyone can run the steps backwards, because no key is involved. Encoding exists to move data through systems that only accept text. It is not protection, however scrambled the output looks.',
        m2: { title: 'the same 24 bits, in groups of 6', values: GROUPS, tone: 'teal' },
        m3: { title: 'decoded by anyone: the original bytes', values: BYTES, tone: 'blue' },
        calc: [`${ENCODED}  decodes to  ${MSG}`, 'no key was needed'], verdict: 'No key, fully reversible: encoding hides nothing' },
    ],
  },
  hash: {
    label: 'Hash', sub: 'one-way fingerprint', result: String(H), resultSub: 'toy fingerprint',
    props: 'key: none\nreversible: no\ngives: tamper evidence',
    stages: [
      { title: 'Hash: mix every byte in', cap: 'A hash function folds a message of any length into a fixed-size fingerprint. This toy version starts at 7 and, for each byte, multiplies by 31, adds the byte and keeps the remainder after dividing by 251.',
        m2: { title: 'state after each byte', values: HS, tone: 'teal' },
        calc: ['start at 7', ...BYTES.map((b, i) => `(${i ? HS[i - 1] : 7} x 31 + ${b}) mod 251 = ${HS[i]}`), `fingerprint of "${MSG}": ${H}`] },
      { title: 'Hash: one change, new print', cap: `Change one character, "${MSG}" to "${ALT}", and the fingerprint moves from ${H} to ${H2}. In a real hash, any change flips about half of the output bits, so tampering always shows.`,
        m2: { title: `state after each byte of "${MSG}"`, values: HS, tone: 'teal' },
        m3: { title: `state after each byte of "${ALT}"`, values: HS2, tone: 'rose' },
        calc: [`"${MSG}" gives ${H}`, `"${ALT}" gives ${H2}`, 'one character changed', 'the fingerprints do not match'] },
      { title: 'Hash: one-way', cap: 'There is no way back. Many messages share each of the 251 values, and nothing records which one you had. Real hashes such as SHA-256 have 2 to the power 256 possible outputs, so finding two inputs that match is infeasible.',
        m2: { title: `state after each byte of "${MSG}"`, values: HS, tone: 'teal' },
        calc: [`${H}  cannot be turned back into  "${MSG}"`, 'toy hash: 251 possible outputs', 'SHA-256: 2^256 possible outputs'], verdict: 'No key, cannot be reversed: a hash shows "unchanged", not "secret"' },
    ],
  },
  encrypt: {
    label: 'Encrypt', sub: 'hide it with a key', result: CIPHER.join(' '), resultSub: `XOR with key ${KEY.join(' ')}`,
    props: 'key: required\nreversible: with the key\ngives: secrecy',
    stages: [
      { title: 'Encrypt: mix in a key', cap: `Encryption scrambles data so that only someone with the key can read it. The simplest scheme combines each message byte with a key byte using XOR. With the key ${KEY.join(', ')}, "${MSG}" becomes ${CIPHER.join(', ')}.`,
        m2: { title: 'secret key', values: KEY, tone: 'violet' },
        m3: { title: 'ciphertext = message XOR key', values: CIPHER, tone: 'teal' },
        calc: BYTES.map((b, i) => `${b} XOR ${KEY[i]} = ${CIPHER[i]}`) },
      { title: 'Decrypt: same key, backwards', cap: `XOR with the same key again and the message returns: ${CIPHER[0]} XOR ${KEY[0]} = ${BYTES[0]}. One shared key locks and unlocks. This is symmetric encryption. AES works on the same principle with far stronger mixing.`,
        m2: { title: 'secret key', values: KEY, tone: 'violet' },
        m3: { title: 'ciphertext', values: CIPHER, tone: 'teal' },
        calc: [...CIPHER.map((c, i) => `${c} XOR ${KEY[i]} = ${c ^ KEY[i]} = ${MSG[i]}`), 'same key both ways: symmetric'] },
      { title: 'Public-key encryption', cap: `How do strangers share that key? With a key pair: anyone encrypts with the public key, only the private key decrypts. Toy RSA: ${SECRET} cubed mod ${RSA.n} is ${RSA_C}, and ${RSA_C} to the power ${RSA.d} mod ${RSA.n} is ${RSA_BACK} again.`,
        m2: { title: 'public key (e, n): give it to everyone', values: [RSA.e, RSA.n], tone: 'teal' },
        m3: { title: 'private key (d, n): keep it secret', values: [RSA.d, RSA.n], tone: 'violet' },
        calc: [`a small secret number: ${SECRET}`, `encrypt: ${SECRET}^${RSA.e} mod ${RSA.n} = ${RSA_C}`, `decrypt: ${RSA_C}^${RSA.d} mod ${RSA.n} = ${RSA_BACK}`, 'real RSA: n has 2048 bits or more'], verdict: 'A key is needed to reverse it: encryption gives secrecy' },
    ],
  },
  sign: {
    label: 'Sign', sub: 'prove who and unchanged', result: String(SIG), resultSub: 'toy RSA signature',
    props: 'key: a private one\nchecked: with the public key\ngives: origin + integrity',
    stages: [
      { title: 'Sign: hash first', cap: `A signature proves who sent a message and that it has not changed. Step one is to hash the message. The toy hash of "${MSG}" is ${H}. Reduced to fit this tiny key, it is ${HR}.`,
        m2: { title: 'hash state after each byte', values: HS, tone: 'teal' },
        calc: [`hash("${MSG}") = ${H}`, `${H} mod ${RSA.n} = ${HR}`] },
      { title: 'Sign with the private key', cap: `The signer transforms that hash with the private key: ${HR} to the power ${RSA.d} mod ${RSA.n} is ${SIG}. Only the holder of the private key can produce this number. It travels with the message.`,
        m2: { title: 'hash state after each byte', values: HS, tone: 'teal' },
        m3: { title: 'signature', values: [SIG], tone: 'violet' },
        calc: [`hash, reduced: ${HR}`, `sign: ${HR}^${RSA.d} mod ${RSA.n} = ${SIG}`, `send: "${MSG}" + signature ${SIG}`] },
      { title: 'Verify with the public key', cap: `Anyone checks it with the public key: ${SIG} cubed mod ${RSA.n} is ${CHECK}, which equals the hash of the message received. Had the message become "${ALT}", its hash would be ${HR2} and the check would fail.`,
        m2: { title: 'hash state after each byte', values: HS, tone: 'teal' },
        m3: { title: 'signature', values: [SIG], tone: 'violet' },
        calc: [`verify: ${SIG}^${RSA.e} mod ${RSA.n} = ${CHECK}`, `hash of received "${MSG}" = ${HR}    match`, `if it arrived as "${ALT}": hash = ${HR2}    ${HR2 === CHECK ? 'match' : 'no match'}`], verdict: 'Private key signs, public key verifies: who sent it, and unchanged' },
    ],
  },
};
const ORDER = ['encode', 'hash', 'encrypt', 'sign'];

export default {
  id: 'cryptography-post-quantum',
  title: 'Encryption, signatures & post-quantum',
  tagline: 'Encode, hash, encrypt and sign are four different jobs. Quantum computers break some of the maths behind two of them.',

  mechanism: [
    {
      h: 'Four jobs that get confused',
      p: [
        'Encoding rewrites data in another format, such as Base64, so it survives systems that only accept text. There is no key and anyone can reverse it, so it gives no protection. Hashing folds data of any size into a short fixed-size fingerprint. It cannot be reversed, and any change to the input changes the fingerprint, so it shows whether data was altered.',
        'Encryption scrambles data with a key so that only a key holder can read it. That gives confidentiality. Signing uses a private key to produce a value that anyone can check with the matching public key. That gives authenticity (who made this) and integrity (it has not changed), but no secrecy. Many security bugs are one job used for another: Base64 treated as encryption, or encryption used where a signature was needed.',
      ],
    },
    {
      h: 'Symmetric keys, key pairs and TLS',
      p: [
        'Symmetric encryption, such as AES, uses one secret key for both directions. It is fast, but both sides must already share the key. Public-key cryptography uses a pair: what the public key locks only the private key opens, and what the private key signs the public key verifies. It is slow, so it is used to set up keys and prove identity, not to carry bulk data.',
        'TLS, the protocol behind HTTPS, combines them in three moves. Agree a key: client and server exchange public values and each derives the same shared secret, which an eavesdropper cannot. Prove identity: the server presents a certificate, its public key and name signed by an authority the client trusts, and signs the handshake. Protect the data: everything after that is encrypted with the shared key, with a tag on each record that exposes tampering.',
      ],
      formula: 'toy key agreement:  5^6 mod 23 = 8,   5^15 mod 23 = 19,   both sides reach 2',
    },
    {
      h: 'What a quantum computer changes',
      p: [
        'RSA is safe because factoring a huge number is infeasible; elliptic-curve cryptography because of a related problem, the discrete logarithm. Shor\'s algorithm solves both efficiently on a large, error-corrected quantum computer. No such machine existed when this was written, but if one is built, today\'s key exchange and signatures fall completely.',
        'Symmetric ciphers and hashes are affected much less. Grover\'s algorithm speeds up brute-force search by a square root, which at worst halves the effective key length: AES-256 keeps about 128 bits of security. The urgent problem is "harvest now, decrypt later": traffic recorded today can be stored and decrypted once key exchange is breakable, so long-lived secrets need quantum-safe key exchange before the machine exists.',
      ],
    },
    {
      h: 'The NIST post-quantum standards',
      p: [
        'In August 2024 NIST finalised three standards built on problems believed hard for quantum computers too. FIPS 203, ML-KEM, is a key-encapsulation mechanism: it replaces the key-agreement move. FIPS 204, ML-DSA, and FIPS 205, SLH-DSA, are signature schemes; the first is lattice-based like ML-KEM, the second relies only on hash functions.',
        'Two more algorithms were selected and were still being standardised in November 2026: HQC, chosen in March 2025 as a backup key-encapsulation mechanism based on different mathematics (error-correcting codes), and FN-DSA, a compact signature derived from Falcon and planned as FIPS 206. NIST\'s transition plan aims to remove quantum-vulnerable public-key algorithms from its standards by 2035. Many deployments use a hybrid, running a classical and a post-quantum key exchange together.',
        'For AI systems the same tools apply: sign model artefacts so that a swapped file is refused, and protect prompts and data in transit to a model API with TLS.',
      ],
    },
  ],

  toolsNote: 'Never write your own cryptography for real use. These libraries implement the vetted algorithms; the toy numbers here only show the shape.',
  tools: [
    { name: 'OpenSSL', kind: 'library and CLI', note: 'Implements TLS, hashing, AES, RSA and elliptic curves, and from version 3.5 the post-quantum algorithms ML-KEM, ML-DSA and SLH-DSA.' },
    { name: 'Python hashlib and cryptography', kind: 'library', note: 'hashlib computes SHA-256 and other digests; the cryptography package offers authenticated encryption (AES-GCM), key pairs and signatures behind safe defaults.' },
    { name: 'libsodium', kind: 'library', note: 'A small set of modern primitives with few choices to get wrong: X25519 key agreement, Ed25519 signatures and authenticated encryption in one call.' },
    { name: 'Open Quantum Safe (liboqs)', kind: 'library', note: 'An open-source C library of post-quantum key-encapsulation and signature algorithms, with a provider that plugs them into OpenSSL for testing migrations.' },
    { name: 'Sigstore · model-signing', kind: 'signing', note: 'Hash every file of an artefact or model, sign the digest list with a short-lived identity-bound key, and record the signature in a public log.' },
    { name: 'Cloud KMS and HSMs', kind: 'key management', note: 'Generate and hold private keys inside a service or hardware module that performs sign and decrypt operations without ever exporting the key.' },
  ],

  pipeline: {
    stages: ['Data at rest: encrypt', 'Artefacts: hash + sign', 'Connect: agree a key', 'Authenticate: certificate', 'Data in transit: encrypt', 'Verify before use', 'Plan PQC migration'],
    active: 2,
    note: 'Cryptography appears at every boundary of an AI system: stored data and weights, signed artefacts, and each network hop to a model API. Key agreement is the part post-quantum standards change first.',
  },

  pitfalls: [
    'Treating Base64 or any other encoding as protection. It has no key and anyone can reverse it.',
    'Hashing passwords with a fast hash. A plain SHA-256 is designed to be quick, which helps attackers guess; password storage needs a deliberately slow function such as Argon2.',
    'Encrypting without authenticating. Encryption alone hides content but does not show tampering; use an authenticated mode such as AES-GCM.',
    'Thinking quantum computers break everything. They break RSA and elliptic-curve key exchange and signatures; AES-256 and SHA-256 remain usable.',
    'Waiting for a quantum computer before acting. Traffic recorded today can be decrypted later, so long-lived secrets are already exposed.',
  ],

  takeaways: [
    'Encoding is format, hashing is a one-way fingerprint, encryption is secrecy with a key, signing is proof of origin and integrity.',
    'TLS agrees a key, proves identity with a certificate, then encrypts the data.',
    'Shor breaks RSA and elliptic curves; Grover only weakens symmetric ciphers and hashes.',
    'FIPS 203 (ML-KEM), 204 (ML-DSA) and 205 (SLH-DSA) are the finalised post-quantum standards.',
  ],

  sources: [
    { title: 'NIST: Post-Quantum Cryptography project (current status of standards and selections)', url: 'https://csrc.nist.gov/projects/post-quantum-cryptography' },
    { title: 'NIST FIPS 203: Module-Lattice-Based Key-Encapsulation Mechanism Standard (August 2024)', url: 'https://csrc.nist.gov/pubs/fips/203/final' },
    { title: 'NIST: "NIST Selects HQC as Fifth Algorithm for Post-Quantum Encryption" (March 2025)', url: 'https://www.nist.gov/news-events/news/2025/03/nist-selects-hqc-fifth-algorithm-post-quantum-encryption' },
    { title: 'RFC 8446: The Transport Layer Security (TLS) Protocol Version 1.3', url: 'https://www.rfc-editor.org/rfc/rfc8446.html' },
  ],

  build(s) {
    const jobId = s.select('job', { label: 'Job to work through', options: ORDER.map((k) => ({ value: k, label: JOBS[k].label })), value: 'encrypt' });
    const job = JOBS[jobId];
    const ji = ORDER.indexOf(jobId);

    // ---- top strip: the four jobs
    const colX = [128, 376, 624, 872];
    const jobBox = ORDER.map((k, i) => s.box({ x: colX[i], y: 46, w: 220, h: 64, label: JOBS[k].label, sub: JOBS[k].sub, tone: 'ink', size: 18 }));
    const intro = s.text({ x: 500, y: 300, text: `Four different jobs, often confused.\nEach is worked here on the same short message: "${MSG}".`, size: 23, tone: 'muted' });

    // ---- deep dive on the chosen job
    const toks = s.tokens([...MSG], { x: 250, y: 122, gap: 30, size: 18, tone: 'blue', opacity: 0 });
    const mk = (y, tone, title) => s.matrix({ x: 250, y, cell: 72, gap: 4, values: [BYTES], range: [0, 255], showValues: true, digits: 0, tone, title, opacity: 0 });
    const m1 = mk(212, 'blue', `the message "${MSG}" as bytes`);
    const m2 = mk(326, 'teal', '');
    const m3 = mk(440, 'teal', '');
    const calc = s.text({ x: 470, y: 310, text: '', anchor: 'start', mono: true, size: 18, tone: 'ink', opacity: 0 });
    const verdict = s.text({ x: 500, y: 526, text: '', size: 17, weight: 600, tone: 'green', opacity: 0 });
    const dive = [...toks, m1, m2, m3, calc, verdict];
    const showStage = (st) => {
      s.show(toks, m1, calc);
      const put = (m, d) => (d ? m.set({ opacity: 1, values: [d.values], title: d.title, tone: d.tone }) : m.hide());
      put(m2, st.m2); put(m3, st.m3);
      calc.set({ text: st.calc.join('\n') });
      verdict.set({ opacity: st.verdict ? 1 : 0, text: st.verdict || '' });
    };

    // ---- all four side by side
    const res = ORDER.map((k, i) => s.box({ x: colX[i], y: 190, w: 220, h: 84, label: JOBS[k].result, sub: JOBS[k].resultSub, mono: true, size: 20, tone: k === 'sign' || k === 'encrypt' ? 'violet' : 'teal', opacity: 0 }));
    const props = ORDER.map((k, i) => s.text({ x: colX[i], y: 320, text: JOBS[k].props, size: 15, tone: 'ink', opacity: 0 }));
    const moral = s.text({ x: 500, y: 440, text: 'Encoding is not encryption. A hash is not a secret.\nEncryption alone does not prove who sent the message.', size: 20, weight: 600, tone: 'ink', opacity: 0 });
    const side = [...res, ...props, moral];

    // ---- TLS
    const client = s.box({ x: 120, y: 315, w: 180, h: 300, label: 'Client', sub: 'your application', tone: 'blue', size: 19, opacity: 0 });
    const server = s.box({ x: 880, y: 315, w: 180, h: 300, label: 'Server', sub: 'a model API', tone: 'ink', size: 19, opacity: 0 });
    const t1 = s.arrow({ from: { x: 222, y: 225 }, to: { x: 778, y: 225 }, tone: 'violet', width: 3, label: `1  agree a key: they exchange ${DH_A} and ${DH_B}, both compute ${SHARED}`, opacity: 0, progress: 0 });
    const t2 = s.arrow({ from: { x: 778, y: 320 }, to: { x: 222, y: 320 }, tone: 'green', width: 3, label: '2  prove identity: certificate, then a signature over the handshake', opacity: 0, progress: 0 });
    const t3 = s.arrow({ from: { x: 222, y: 415 }, to: { x: 778, y: 415 }, tone: 'teal', width: 3, label: '3  protect the data: every record encrypted with the shared key', opacity: 0, progress: 0 });
    const tls = [client, server, t1, t2, t3];

    // ---- quantum
    const strength = s.bars({ x: 290, y: 320, w: 540, h: 300, horizontal: true, labels: ALGS.map((a, i) => `${a} · today ${TODAY[i]}`), values: TODAY, max: 256, labelW: 176, digits: 0, tone: 'blue', hlTone: 'rose', title: 'security strength in bits', opacity: 0 });
    const hn = [
      s.box({ x: 790, y: 210, w: 300, h: 72, label: 'Record today', sub: 'encrypted traffic is copied and kept', tone: 'rose', opacity: 0 }),
      s.box({ x: 790, y: 320, w: 300, h: 72, label: 'Wait', sub: 'until a large quantum computer exists', tone: 'ink', opacity: 0 }),
      s.box({ x: 790, y: 430, w: 300, h: 72, label: 'Decrypt later', sub: 'the old key exchange is solved', tone: 'rose', opacity: 0 }),
    ];
    const algo = s.box({ x: 790, y: 320, w: 300, h: 120, label: 'Shor\'s algorithm', sub: 'solves factoring and discrete logarithms', size: 20, tone: 'rose', opacity: 0 });
    const hnA = [s.arrow({ from: hn[0], to: hn[1], opacity: 0, progress: 0 }), s.arrow({ from: hn[1], to: hn[2], opacity: 0, progress: 0 })];

    // ---- standards
    const stdHead = s.text({ x: 500, y: 122, text: 'Finalised by NIST in August 2024', size: 17, weight: 600, tone: 'green', opacity: 0 });
    const std = [
      s.box({ x: 170, y: 195, w: 300, h: 92, label: 'FIPS 203 · ML-KEM', sub: 'key encapsulation: agree a key', tone: 'green', size: 19, opacity: 0 }),
      s.box({ x: 500, y: 195, w: 300, h: 92, label: 'FIPS 204 · ML-DSA', sub: 'signatures, lattice-based', tone: 'green', size: 19, opacity: 0 }),
      s.box({ x: 830, y: 195, w: 300, h: 92, label: 'FIPS 205 · SLH-DSA', sub: 'signatures, hash-based', tone: 'green', size: 19, opacity: 0 }),
    ];
    const pendHead = s.text({ x: 500, y: 284, text: 'Selected, still being standardised in November 2026', size: 17, weight: 600, tone: 'amber', opacity: 0 });
    const pend = [
      s.box({ x: 335, y: 352, w: 300, h: 84, label: 'HQC', sub: 'backup key encapsulation, code-based', tone: 'amber', size: 19, opacity: 0 }),
      s.box({ x: 665, y: 352, w: 300, h: 84, label: 'FN-DSA (Falcon)', sub: 'compact signatures, planned FIPS 206', tone: 'amber', size: 19, opacity: 0 }),
    ];
    const stdNote = s.text({ x: 500, y: 456, text: 'A KEM replaces key agreement (TLS move 1). A DSA replaces signatures (TLS move 2).\nAES and SHA-2 stay, with long keys.', size: 16, tone: 'muted', opacity: 0 });
    const standards = [stdHead, ...std, pendHead, ...pend, stdNote];

    // ---- AI
    const ai = [
      s.box({ x: 500, y: 215, w: 800, h: 92, label: 'Model files: hash every file, sign the list, verify before loading', sub: 'jobs used: hash + sign', tone: 'violet', size: 18, opacity: 0 }),
      s.box({ x: 500, y: 345, w: 800, h: 92, label: 'Prompts and data sent to a model API: carried inside TLS', sub: 'jobs used: key agreement + sign + encrypt, moving to post-quantum key agreement', tone: 'blue', size: 18, opacity: 0 }),
    ];
    const aiNote = s.text({ x: 500, y: 460, text: 'Four jobs. Use the right one for the task.', size: 22, weight: 600, tone: 'ink', opacity: 0 });

    const glowJobs = (...keys) => jobBox.forEach((b, i) => b.set({ glow: keys.includes(ORDER[i]), tone: keys.includes(ORDER[i]) ? 'amber' : 'ink' }));

    // ---- steps
    s.step('Four different jobs', 'Encoding changes a format. Hashing makes a one-way fingerprint. Encryption hides data behind a key. Signing proves who made something and that it is unchanged. They look similar and do completely different things.', () => {});

    job.stages.forEach((st, k) => {
      s.step(st.title, st.cap, () => {
        intro.hide();
        glowJobs(jobId);
        showStage(st);
        if (k === 0) m1.pulse();
      });
    });

    s.step('One message, four outputs', `The same "${MSG}" through all four: encoded it is ${ENCODED}, hashed ${H}, encrypted ${CIPHER.join(' ')}, signed ${SIG}. Only encryption hides it, only a signature proves who sent it, and only encoding and encryption can be undone.`, () => {
      s.hide(dive);
      glowJobs();
      s.show(side);
      res[ji].glow();
    });

    s.step('TLS move 1: agree a key', `TLS protects web and API traffic in three moves. First, each side sends a public value and mixes the other's with its own secret. Toy numbers: they exchange ${DH_A} and ${DH_B} and both reach ${SHARED}. A listener sees only ${DH_A} and ${DH_B}.`, () => {
      s.hide(side);
      res[ji].glow(false);
      s.show(client, server);
      t1.set({ opacity: 1, progress: 1 });
      glowJobs('encrypt');
    });

    s.step('TLS move 2: prove identity', 'A shared key is worthless if it was agreed with an impostor. The server sends a certificate: its name and public key, signed by an authority your device already trusts. It then signs the handshake to prove it holds the private key.', () => {
      t2.set({ opacity: 1, progress: 1 });
      glowJobs('sign', 'hash');
      server.tone('green');
    });

    s.step('TLS move 3: protect the data', 'Both sides now switch to fast symmetric encryption with the shared key. Each record is encrypted and carries a tag that exposes tampering. Your prompt and the model\'s answer cross the internet as ciphertext.', () => {
      t3.set({ opacity: 1, progress: 1, flow: true });
      glowJobs('encrypt');
    });

    s.step('Shor breaks public-key', 'RSA and elliptic curves rely on problems, factoring and discrete logarithms, that ordinary computers cannot solve at these sizes. Shor\'s algorithm solves both on a large quantum computer, so their strength falls to nothing. None exists yet.', () => {
      s.hide(tls);
      t3.set({ flow: false });
      glowJobs('sign');
      strength.set({ opacity: 1, values: AFTER_SHOR, hl: [0, 1], title: 'security strength in bits, against a large quantum computer' });
      algo.show();
    });

    s.step('Grover weakens symmetric', `Symmetric ciphers and hashes fare better. Grover's algorithm only speeds up brute-force search, at worst halving the effective key length: AES-128 falls to about ${AFTER_GROVER[2]} bits and AES-256 to about ${AFTER_GROVER[3]}. Longer keys are enough.`, () => {
      glowJobs('encrypt', 'hash');
      strength.set({ values: AFTER_GROVER, hl: [2, 3], hlTone: 'amber' });
      algo.set({ label: 'Grover\'s algorithm', sub: 'a square-root speed-up for brute force', tone: 'amber' });
      algo.pulse();
    });

    s.step('Harvest now, decrypt later', 'The threat starts before the machine exists. Encrypted traffic recorded today can be stored and opened once its key exchange is breakable. Data that must stay secret for years needs quantum-safe key agreement now.', () => {
      glowJobs();
      strength.set({ hl: [0, 1], hlTone: 'rose' });
      algo.hide();
      s.show(hn);
      hnA.forEach((a) => a.set({ opacity: 1, progress: 1 }));
    });

    s.step('The NIST standards', 'NIST finalised three post-quantum standards in August 2024. ML-KEM replaces key agreement; ML-DSA and SLH-DSA replace signatures. HQC, a backup key scheme, and FN-DSA, a compact signature, were chosen and still in progress in November 2026.', () => {
      s.hide(strength, hn, hnA);
      s.show(standards);
      std.forEach((b) => b.pulse());
    });

    s.step('What this means for AI', 'Sign model files so that a swapped or altered artefact is refused before it loads. Send prompts and data to model APIs over TLS, and plan the move to post-quantum key agreement. Four jobs: use the right one.', () => {
      s.hide(standards);
      s.show(ai, aiNote);
      jobBox.forEach((b) => b.set({ glow: true, tone: 'ink' }));
    });
  },
};
