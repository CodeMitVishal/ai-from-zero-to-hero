// Quiz for lessons/encoder-decoder-variants.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'BERT, GPT and T5 are built from the same transformer block. What makes them behave so differently?',
    step: 1,
    a: 'The attention mask and the pretraining objective',
    wrong: ['The number of heads and the MLP width', 'The tokeniser and the size of the vocabulary', 'The activation and the kind of normalisation'],
    why: 'Which positions each token may look at, and what the model is asked to predict, decide what comes out of the model and so what it can be used for.',
  },
  {
    q: 'Under the mask shown here, how many of the 5 tokens can "sat" attend to?',
    show: 5, step: 5,
    num: 3, tol: 0,
    why: 'A causal mask lets a token attend to itself and earlier tokens only. "sat" sees 3 of 5. In an encoder, with no mask, it would see all 5.',
  },
  {
    q: 'Where do the queries, keys and values of the extra layer shown here come from?',
    show: 9, step: 9,
    a: 'Queries from the decoder; keys and values from the encoder',
    wrong: ['Queries from the encoder; keys and values from the decoder', 'All three from the encoder outputs', 'All three from the decoder\'s earlier tokens'],
    why: 'This is cross-attention. Its queries come from the decoder and its keys and values are the encoder outputs, so every word being written can consult the entire source.',
  },
  {
    q: 'You need one embedding per passage for a search system. Which wiring is usually used for that job?',
    step: 11,
    a: 'Encoder-only',
    wrong: ['Decoder-only', 'Encoder-decoder'],
    why: 'An encoder outputs one vector per token, and a pooling step turns them into one embedding for the passage. Decoders write text; encoder-decoders turn one sequence into another.',
  },
  {
    q: 'A decoder-only model cannot read its prompt, because it is only built to write.',
    step: 7,
    a: false,
    why: 'Despite the name, a decoder-only model reads and writes with the same causal stack. In a chat LLM the prompt and the answer are one continuous sequence.',
  },
];
