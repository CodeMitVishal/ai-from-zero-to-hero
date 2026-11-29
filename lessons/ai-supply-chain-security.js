// AI supply chain security: four questions about parts you did not make.
// Digests are computed with a real (toy-sized) hash; the advisory match is a real version comparison.
const fnv = (bytes) => { // FNV-1a, 32 bits: stands in for SHA-256 so the value fits on screen
  let h = 0x811c9dc5;
  for (const b of bytes) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
};
const FILE = [128, 4, 149, 51, 12, 7, 90, 140];
const TAMPER_AT = 6;
const TAMPERED = FILE.map((b, i) => (i === TAMPER_AT ? b + 1 : b));
const H_GOOD = fnv(FILE), H_BAD = fnv(TAMPERED);

// A 2 x 3 float32 tensor, as safetensors would describe it.
const SHAPE = [2, 3];
const TENSOR_BYTES = SHAPE[0] * SHAPE[1] * 4;
const HEADER = JSON.stringify({ 'layer1.weight': { dtype: 'F32', shape: SHAPE, data_offsets: [0, TENSOR_BYTES] } });

// Made-up component names, so no real package is accused of anything.
const BOM = [
  { name: 'tokenkit', version: '1.8.2', type: 'library', extra: '' },
  { name: 'imagelib', version: '2.3.0', type: 'library', extra: '' },
  { name: 'webserve', version: '0.9.4', type: 'library', extra: '' },
  { name: 'sentiment-model', version: 'v3', type: 'model', extra: 'base: small-bert' },
  { name: 'reviews-2024', version: 'v1', type: 'dataset', extra: 'source: internal, 48,000 rows' },
];
const ADVISORY = { name: 'imagelib', fixed: '2.4.0' };
const older = (a, b) => { // is version a lower than version b?
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i];
  return false;
};
const MATCHES = BOM.filter((c) => c.name === ADVISORY.name && older(c.version, ADVISORY.fixed));
const bomLine = (c) => `${c.name.padEnd(17)}${c.version.padEnd(10)}${c.type.padEnd(10)}${c.extra}`;
const pinHash = (c) => `${fnv([...`${c.name}@${c.version}`].map((ch) => ch.charCodeAt(0)))}${fnv([...c.name].map((ch) => ch.charCodeAt(0)))}`;

export default {
  id: 'ai-supply-chain-security',
  title: 'AI supply chain security',
  tagline: 'You ship models, datasets and packages you did not make. Check what they are before they run with your permissions.',

  mechanism: [
    {
      h: 'A model file can be a program',
      p: [
        'Many model files are Python pickles, including the classic PyTorch .bin and .pt formats. A pickle is not a table of numbers. It is a list of instructions that the loader executes to rebuild objects. Two of those instructions are dangerous: GLOBAL imports any function by name, and REDUCE calls it. So loading a pickle from an untrusted source can run someone else\'s code with your permissions, before you have used the model at all.',
        'The safetensors format was designed to remove that power. A file is an 8-byte length, a JSON header that gives each tensor\'s name, type, shape and byte offsets, and then the raw bytes. There is nothing to execute. Hugging Face also scans uploaded pickles: it reads the instruction list without running it and shows which functions the file would import. That is a warning aid, not a guarantee. Recent PyTorch versions also default torch.load to a weights-only mode that refuses arbitrary objects.',
      ],
    },
    {
      h: 'Same bytes, known signer',
      p: [
        'A cryptographic hash such as SHA-256 turns a file into a short digest. Change one byte and the digest changes completely. Comparing digests proves you received exactly the bytes that were published, but only if the expected digest came from somewhere an attacker could not also change.',
        'A digital signature solves that. The publisher signs the digest with a private key and anyone can verify it with the public key. Sigstore removes long-lived keys: the signer proves an identity, receives a certificate valid for minutes, signs, and the event is recorded in a public transparency log. The OpenSSF model-signing project applies this to models, which are often many large files: it hashes every file into a manifest, signs the manifest, and verification recomputes each hash.',
      ],
      formula: 'verify:  signature valid for the signer  AND  hash(file) = signed digest',
    },
    {
      h: 'Bills of materials',
      p: [
        'A software bill of materials (SBOM) is a machine-readable list of every component in a product, with versions. When a vulnerability is announced, you match it against the list and know in seconds which products are affected.',
        'A normal SBOM stops at code. An AI or ML bill of materials also records models, the base model they were tuned from, licences and training datasets. Two standards define these fields: CycloneDX, which has had a machine-learning BOM since version 1.5, and SPDX 3, which adds AI and Dataset profiles.',
      ],
    },
    {
      h: 'Provenance and pinning',
      p: [
        'Provenance is a signed statement from the build platform saying which source revision and which builder produced an artefact with a given digest. SLSA (version 1.2 was current when this was written) grades how hard that statement is to forge. Build L1: provenance exists. Build L2: a hosted build platform generates and signs it. Build L3: the platform is hardened so that builds are isolated from each other and from the signing keys.',
        'Packages add two classic risks. A typosquat is a malicious package published under a name one keystroke away from a popular one. A loose version range installs whatever is newest on build day, including a compromised release. Pin exact versions with hashes in a lockfile so an unexpected file makes the install fail.',
      ],
    },
  ],

  toolsNote: 'Each tool answers one of the four questions. None of them replaces the others.',
  tools: [
    { name: 'safetensors', kind: 'file format', note: 'Stores tensors as a JSON header plus raw bytes. The loader reads offsets and copies numbers; it never evaluates anything from the file.' },
    { name: 'Hugging Face Hub scanners', kind: 'scanner', note: 'Run an antivirus scan and a pickle import scan on uploads. The pickle scan lists the functions a file would import by reading its instructions without executing them.' },
    { name: 'Sigstore (cosign)', kind: 'signing', note: 'Issues a certificate valid for minutes that binds a signing key to an identity, and records every signature in a public append-only log that verifiers can check.' },
    { name: 'OpenSSF model-signing', kind: 'signing', note: 'Hashes every file of a model into a manifest and signs it as a Sigstore bundle. Verifying recomputes the hashes and checks the signature and signer.' },
    { name: 'Syft · Trivy', kind: 'SBOM generator', note: 'Inspect an image, directory or lockfile, identify each package and version, and write the list in CycloneDX or SPDX format.' },
    { name: 'Grype · OSV-Scanner · Dependency-Track', kind: 'matching', note: 'Take a BOM or lockfile and compare every name and version with vulnerability databases, flagging entries that fall inside an advisory\'s affected range.' },
    { name: 'pip --require-hashes · uv lock', kind: 'pinning', note: 'Record an exact version and file hash for every dependency. The installer refuses anything whose hash is not in the lockfile.' },
  ],

  pipeline: {
    stages: ['Choose a model or package', 'Pin version and hash', 'Verify signature and digest', 'Scan the format', 'Build with provenance', 'Record in the BOM', 'Match new advisories'],
    active: 2,
    note: 'Supply chain checks run before a third-party artefact is loaded, and again whenever a new advisory is published. The BOM is what makes the second check fast.',
  },

  pitfalls: [
    'Thinking a hash alone proves authenticity. A digest on the same page as the download protects against corruption, not against someone who can change both.',
    'Treating a scanner\'s clean result as proof. Pickle import scanning is best effort; the safe choice is a format that cannot execute.',
    'Assuming safetensors makes a model trustworthy. It stops code execution on load. Tampered or backdoored weights load just as smoothly.',
    'Generating an SBOM once for an audit. It only helps if it is produced on every build and matched continuously against new advisories.',
    'Leaving models and datasets out of the inventory. They are dependencies too, with their own licences, sources and risks.',
  ],

  takeaways: [
    'Loading a pickle can run code; safetensors stores only tensors.',
    'Verify the signature and digest before loading, not after.',
    'An SBOM plus an AI/ML-BOM lets you match a new advisory to your products in seconds.',
    'Provenance says how an artefact was built; pinning stops it changing under you.',
  ],

  sources: [
    { title: 'Hugging Face Hub documentation: Pickle Scanning', url: 'https://huggingface.co/docs/hub/security-pickle' },
    { title: 'Hugging Face: safetensors documentation', url: 'https://huggingface.co/docs/safetensors/index' },
    { title: 'SLSA specification v1.2: build track', url: 'https://slsa.dev/spec/v1.2/build-track-basics' },
    { title: 'CycloneDX: Machine Learning Bill of Materials (ML-BOM)', url: 'https://cyclonedx.org/capabilities/mlbom/' },
    { title: 'Sigstore model-transparency: the model-signing library', url: 'https://github.com/sigstore/model-transparency' },
  ],

  build(s) {
    const verify = s.toggle('verify', { label: 'Verify before load', value: true });
    const libs = BOM.filter((c) => c.type === 'library');

    // ---- top strip: the supply chain itself
    s.frame({ x: 300, y: 62, w: 560, h: 100, label: 'made by other people', tone: 'rose' });
    const inModel = s.box({ x: 115, y: 74, w: 160, h: 48, label: 'Model file', tone: 'violet' });
    const inData = s.box({ x: 300, y: 74, w: 160, h: 48, label: 'Dataset', tone: 'blue' });
    const inPkg = s.box({ x: 485, y: 74, w: 160, h: 48, label: 'Packages', tone: 'teal' });
    const buildBox = s.box({ x: 715, y: 62, w: 140, h: 60, label: 'Your build', tone: 'ink' });
    const app = s.box({ x: 900, y: 62, w: 150, h: 60, label: 'Your app', sub: 'your permissions', tone: 'ink' });
    s.arrow({ from: { x: 584, y: 62 }, to: buildBox, toSide: 'left' });
    s.arrow({ from: buildBox, to: app });

    const q = s.text({ x: 500, y: 150, text: '', size: 20, weight: 600, tone: 'ink', opacity: 0 });
    const intro = s.text({ x: 290, y: 335, anchor: 'start', text: '1   Can opening the file run code?\n2   Is it the file the author published?\n3   What is inside your product?\n4   How was it built, and from what?', size: 23, tone: 'muted' });

    // ---- phase B: two file formats
    const pkl = s.code({
      x: 255, y: 335, w: 470, size: 14, title: 'model.bin (pickle): instructions that run on load', opacity: 0,
      lines: ['PROTO 4', "GLOBAL  'os' 'system'     import any function", "UNICODE '<a shell command>'", 'REDUCE                    call it, while loading', '... then the real weights ...', 'STOP'],
    });
    const sft = s.code({
      x: 745, y: 335, w: 470, size: 14, title: 'model.safetensors: a header and raw numbers', opacity: 0,
      lines: [`8 bytes     header length N = ${HEADER.length}`, `${HEADER.length} bytes    JSON header:`, '   "layer1.weight": { dtype: "F32",', `     shape: [${SHAPE}], data_offsets: [0, ${TENSOR_BYTES}] }`, `${TENSOR_BYTES} bytes    the numbers themselves`, 'nothing in the file can be executed'],
    });

    // ---- phase C: digest, signature, verification
    const pub = s.box({ x: 120, y: 250, w: 190, h: 64, label: 'Publisher', sub: 'model-lab.example', tone: 'ink', opacity: 0 });
    const hub = s.box({ x: 430, y: 250, w: 220, h: 64, label: 'Hub, mirror or cache', sub: 'where you download from', tone: 'ink', opacity: 0 });
    const loader = s.box({ x: 860, y: 250, w: 200, h: 64, label: 'Your loader', sub: 'opens the file', tone: 'ink', opacity: 0 });
    const c1 = s.arrow({ from: pub, to: hub, opacity: 0, progress: 0 });
    const c2 = s.arrow({ from: hub, to: loader, opacity: 0, progress: 0 });
    const fileM = s.matrix({ x: 430, y: 372, cell: 40, gap: 4, values: [FILE], range: [0, 255], showValues: true, digits: 0, tone: 'blue', title: 'the model file, first 8 bytes', opacity: 0 });
    const dPub = s.text({ x: 120, y: 318, text: `published digest\n${H_GOOD}`, size: 14, mono: true, tone: 'green', opacity: 0 });
    const dGot = s.text({ x: 860, y: 318, text: `digest of download\n${H_GOOD}`, size: 14, mono: true, tone: 'green', opacity: 0 });
    const sig = s.box({ x: 120, y: 420, w: 200, h: 64, label: 'Signature', sub: 'digest + signer identity', tone: 'green', opacity: 0 });
    const evil = s.box({ x: 540, y: 486, w: 190, h: 56, label: 'Attacker', sub: 'changes one byte', tone: 'rose', opacity: 0 });
    const cEvil = s.arrow({ from: evil, to: { x: 540, y: 400 }, tone: 'rose', opacity: 0, progress: 0 });
    const gate = s.box({ x: 690, y: 250, w: 16, h: 84, radius: 8, variant: 'solid', tone: 'muted', opacity: 0 });
    const gateText = s.text({ x: 690, y: 186, text: '', size: 14, weight: 600, tone: 'muted', opacity: 0 });
    const verdict = s.box({ x: 860, y: 430, w: 230, h: 84, label: '', sub: '', size: 17, tone: 'ink', opacity: 0 });
    const phaseC = [pub, hub, loader, c1, c2, fileM, dPub, dGot, sig, evil, cEvil, gate, gateText, verdict];

    // ---- phase D: package names and pins
    const loose = s.code({
      x: 255, y: 335, w: 470, size: 14, title: 'requirements: loose', opacity: 0,
      lines: ['tokenkti               a typo of tokenkit', 'imagelib>=2.0          any newer version', '', 'you get whatever those names and ranges', 'resolve to on the day you build', ''],
    });
    const pinned = s.code({
      x: 745, y: 335, w: 470, size: 14, title: 'lockfile: exact versions and hashes', opacity: 0,
      lines: [`${BOM[0].name}==${BOM[0].version} \\`, `    --hash=sha256:${pinHash(BOM[0])}...`, `${BOM[1].name}==${BOM[1].version} \\`, `    --hash=sha256:${pinHash(BOM[1])}...`, '', 'the install fails if a hash does not match'],
    });

    // ---- phase E: bill of materials
    const bomHead = `${'component'.padEnd(17)}${'version'.padEnd(10)}type`;
    const bom = s.code({ x: 330, y: 340, w: 620, size: 14, title: 'bill of materials for this product', lines: [bomHead, ...BOM.map(() => '')], opacity: 0 });
    const fmt = s.box({ x: 820, y: 340, w: 300, h: 110, label: 'SBOM', sub: 'generated on every build, by a tool', size: 22, tone: 'teal', opacity: 0 });
    const adv = s.box({ x: 820, y: 262, w: 300, h: 72, label: 'New advisory', sub: `${ADVISORY.name} below ${ADVISORY.fixed}: code execution`, tone: 'rose', opacity: 0 });
    const cAdv = s.arrow({ from: adv, to: bom, toSide: 'right', tone: 'rose', opacity: 0, progress: 0 });
    const hit = s.box({ x: 820, y: 420, w: 300, h: 84, label: `${MATCHES.length} of ${BOM.length} components affected`, sub: MATCHES.map((c) => `${c.name} ${c.version}: upgrade to ${ADVISORY.fixed}`).join(', '), tone: 'amber', opacity: 0 });

    // ---- phase F: provenance
    const src = s.box({ x: 150, y: 250, w: 230, h: 68, label: 'Source', sub: 'repository at commit 4f2a9c1', tone: 'blue', opacity: 0 });
    const plat = s.box({ x: 500, y: 250, w: 230, h: 68, label: 'Build platform', sub: 'hosted, runs are isolated', tone: 'ink', opacity: 0 });
    const art = s.box({ x: 850, y: 250, w: 230, h: 68, label: 'Artefact', sub: `digest ${H_GOOD}`, tone: 'violet', opacity: 0 });
    const p1 = s.arrow({ from: src, to: plat, opacity: 0, progress: 0 });
    const p2 = s.arrow({ from: plat, to: art, opacity: 0, progress: 0 });
    const prov = s.box({ x: 500, y: 385, w: 600, h: 80, label: 'Provenance attestation', sub: 'signed by the build platform: which source, which builder, which digest', tone: 'green', opacity: 0 });
    const p3 = s.arrow({ from: plat, to: prov, tone: 'green', opacity: 0, progress: 0 });
    const levels = s.tokens(['L1 provenance exists', 'L2 hosted platform signs it', 'L3 hardened, isolated builds'], { x: 500, y: 492, gap: 10, size: 14, tone: 'green', opacity: 0 });
    const phaseF = [src, plat, art, p1, p2, prov, p3, ...levels];

    // ---- final: the four answers
    const answers = [
      s.box({ x: 265, y: 255, w: 430, h: 92, label: '1  A format that cannot run code', sub: 'safetensors: a header and numbers', tone: 'green', size: 18, opacity: 0 }),
      s.box({ x: 735, y: 255, w: 430, h: 92, label: '2  Digest and signature', sub: verify ? 'checked before loading' : 'switched off: nothing is checked', tone: verify ? 'green' : 'rose', size: 18, opacity: 0 }),
      s.box({ x: 265, y: 395, w: 430, h: 92, label: '3  SBOM and AI/ML-BOM', sub: 'every package, model and dataset listed', tone: 'green', size: 18, opacity: 0 }),
      s.box({ x: 735, y: 395, w: 430, h: 92, label: '4  Provenance', sub: 'which source and builder produced it', tone: 'green', size: 18, opacity: 0 }),
    ];

    const ask = (text) => q.set({ opacity: 1, text });
    const draw = (a) => a.set({ opacity: 1, progress: 1 });

    // ---- steps
    s.step('You ship what others made', 'An AI product is mostly parts you did not write: a downloaded model file, a dataset and hundreds of packages. Each runs in your build or your app with your permissions. Supply chain security asks four questions about them.', () => {
      [inModel, inData, inPkg].forEach((b) => b.glow());
    });

    s.step('A model file can be a program', 'Many model files are Python pickles. A pickle is a list of instructions the loader executes. GLOBAL can import any function and REDUCE calls it, so opening an untrusted pickle can run someone else\'s code on your machine.', () => {
      [inData, inPkg].forEach((b) => b.glow(false));
      intro.hide();
      ask('1   Can opening the file run code?');
      pkl.set({ opacity: 1, hl: [1, 3] });
    });

    s.step('safetensors: only numbers', `The safetensors format stores a length, a JSON header describing each tensor, then raw bytes. A ${SHAPE[0]} by ${SHAPE[1]} tensor of 4-byte floats is ${TENSOR_BYTES} bytes. There are no instructions, so opening the file cannot execute anything.`, () => {
      pkl.set({ hl: [] });
      sft.set({ opacity: 1, hl: [5] });
    });

    s.step('Fingerprint the file', `A hash turns a file's bytes into a short fingerprint, the digest. Publisher and downloader each compute it and both get ${H_GOOD}, so the bytes are identical. This is a toy 32-bit hash; real tools use SHA-256.`, () => {
      s.hide(pkl, sft);
      ask('2   Is it the file the author published?');
      s.show(pub, hub, loader, fileM, dPub, dGot);
      draw(c1); draw(c2);
    });

    s.step('One byte changes', `Someone alters one byte in a mirror or cache: ${FILE[TAMPER_AT]} becomes ${TAMPERED[TAMPER_AT]}. The digest becomes ${H_BAD}, completely different. But a digest only helps if you know the right value from a source the attacker cannot edit.`, () => {
      evil.show(); draw(cEvil);
      fileM.set({ values: [TAMPERED], hl: [[0, TAMPER_AT]], tone: 'rose' });
      dGot.set({ text: `digest of download\n${H_BAD}`, tone: 'rose' });
      hub.tone('rose');
    });

    s.step('Sign the digest', 'The publisher signs the digest. Only their private key can make the signature and anyone can check it. Sigstore ties the key to an identity and records the signing in a public log. Model signing covers a manifest of every file.', () => {
      sig.show(); sig.pulse();
      pub.glow();
    });

    s.step('Verify before load', verify
      ? `Verification is on. The loader recomputes the digest, ${H_BAD}, and compares it with the signed ${H_GOOD}. They differ, so the file is refused before a single byte is parsed. Nothing runs.`
      : 'Verification is off. The loader opens the altered file unchecked. If the change planted pickle instructions, they run with your permissions. A safetensors file would not run code, but would still load the wrong weights silently.', () => {
      pub.glow(false);
      gate.set({ opacity: verify ? 1 : 0.3, tone: verify ? 'green' : 'muted' });
      gateText.set({ opacity: 1, tone: verify ? 'green' : 'muted', text: verify ? 'verify\ndigests differ' : 'verify\noff' });
      c2.set({ tone: 'rose', progress: verify ? 0.62 : 1 });
      loader.set({ tone: verify ? 'green' : 'rose', glow: !verify, sub: verify ? 'never opens the file' : 'opens it unchecked' });
      verdict.set({ opacity: 1, tone: verify ? 'green' : 'rose', label: verify ? 'Refused before loading' : 'Loaded unchecked', sub: verify ? `${H_BAD} is not ${H_GOOD}` : 'any planted code runs' });
      verdict.pulse();
    });

    s.step('Names and pins', 'Packages have the same problem. A typosquat is a malicious package published under a misspelt name. Loose version ranges install whatever is newest. Pin exact versions with hashes in a lockfile, so the install fails on any surprise.', () => {
      s.hide(phaseC);
      inModel.glow(false); inPkg.glow();
      ask('Which package did you really install?');
      loose.set({ opacity: 1, hl: [0] });
      pinned.set({ opacity: 1, hl: [5] });
    });

    s.step('An ingredients list', `A software bill of materials (SBOM) lists every component and version in a product. Here it shows ${libs.length} libraries. A tool generates it at build time by reading the lockfile and the built image.`, () => {
      s.hide(loose, pinned);
      ask('3   What is inside your product?');
      bom.set({ opacity: 1, lines: [bomHead, ...BOM.map((c) => (c.type === 'library' ? bomLine(c) : ''))] });
      fmt.show();
    });

    s.step('Add models and data', 'An AI or ML bill of materials adds what a normal SBOM misses: the model, the base model it was tuned from, and the datasets behind it. CycloneDX (ML-BOM) and SPDX 3 (AI and Dataset profiles) define fields for these.', () => {
      inPkg.glow(false); inModel.glow(); inData.glow();
      fmt.set({ label: 'AI / ML-BOM', sub: 'CycloneDX ML-BOM, SPDX 3 AI profile', tone: 'violet' });
      fmt.pulse();
      bom.set({ lines: [bomHead, ...BOM.map(bomLine)], hl: BOM.map((c, i) => (c.type === 'library' ? -1 : i + 1)).filter((i) => i > 0), title: 'bill of materials: code, model and data' });
    });

    s.step('A new advisory lands', `A flaw is announced in ${ADVISORY.name} below ${ADVISORY.fixed}. Matching it against the BOM takes seconds: ${MATCHES.length} of ${BOM.length} components is affected, at version ${MATCHES[0].version}. Without the list you would search every repository by hand.`, () => {
      inModel.glow(false); inData.glow(false);
      fmt.hide();
      adv.show(); draw(cAdv);
      hit.show(); hit.pulse();
      bom.set({ hl: MATCHES.map((c) => BOM.indexOf(c) + 1) });
    });

    s.step('Provenance', 'Provenance is a signed statement from the build platform: this artefact, with this digest, was built from this source commit by this builder. SLSA grades it from Build L1, provenance exists, to L3, hardened and isolated builds.', () => {
      s.hide(bom, adv, cAdv, hit);
      ask('4   How was it built, and from what?');
      s.show(src, plat, art, prov, levels);
      [p1, p2, p3].forEach(draw);
      buildBox.glow();
    });

    s.step('Four checks, then pin', `Prefer formats that cannot run code. Verify digest and signature before loading${verify ? '' : ', which is switched off here'}. Keep a bill of materials for code, models and data. Ask for provenance. Then pin every version and hash.`, () => {
      s.hide(phaseF);
      buildBox.glow(false);
      ask('Before anything you did not make reaches production');
      s.show(answers);
      answers.forEach((a) => a.pulse());
    });
  },
};
