// Quiz for lessons/tokenization-bpe.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'The adjacent pairs have just been counted. What does BPE training do next?',
    show: 3, step: 4,
    a: 'Merges the most frequent adjacent pair into a new token',
    wrong: ['Splits the rarest word back into single bytes', 'Merges the two longest tokens into a new one', 'Adds the most frequent whole word as a token'],
    why: 'BPE counts every pair of neighbouring symbols, replaces the most frequent pair with a new symbol that gets the next free id, then counts again until the vocabulary reaches its target size.',
  },
  {
    q: 'Training stops at this point. How many tokens does the vocabulary hold now?',
    show: 6, step: 6,
    num: 259, tol: 0,
    why: 'Each merge adds one new token: 256 + 3 = 259. GPT-2 uses the same recipe at scale: 256 bytes + 50,000 merges + 1 special token.',
  },
  {
    q: 'Text that never appeared in the tokeniser\'s training corpus cannot be encoded.',
    step: 2,
    a: false,
    why: 'The base vocabulary holds every byte, so any text can be encoded, including typos and code. Unfamiliar text just costs more tokens.',
  },
  {
    q: 'Why are language models poor at counting the letters in a word like "strawberry"?',
    step: 10,
    a: 'They see a few opaque token ids, not the letters inside',
    wrong: ['Their vocabulary has no tokens for single letters', 'Decoding drops some letters from rare words', 'They read the text one character at a time'],
    why: 'A model never sees the letters inside a token. The vocabulary does contain every single byte, and decoding loses nothing, so neither of those is the reason.',
  },
  {
    q: 'You send the same prompt to models from two different families. What can you expect of the token counts?',
    step: 12,
    a: 'They differ, since each family has its own tokeniser',
    wrong: ['They match, since counts depend only on the text', 'They match whenever both use sub-word tokenisation', 'They differ for code, but always match for English'],
    why: 'Each model family has its own tokeniser table, so the same prompt has a different length, and a different cost, on each. Context limits and price are measured in tokens.',
  },
];
