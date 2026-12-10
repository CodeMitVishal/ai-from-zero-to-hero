// Quiz for lessons/rag-vs-finetuning.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'These failures were read and sorted by cause. Which kind of failure is retrieval the right lever for?',
    show: 3, step: 6,
    a: 'Cases where the model lacks the information',
    wrong: ['Cases where the instruction was unclear', 'Cases with the wrong format or tone', 'Cases where the eval answer was wrong'],
    why: 'Retrieval puts the relevant passages into the context, so it fixes missing knowledge: 6 of the 7 knowledge failures pass. Unclear instructions need a clearer prompt, wrong behaviour needs examples.',
  },
  {
    q: 'After the prompt fix and few-shot examples, 9 of 20 eval cases pass (45%). Retrieval makes 6 more pass. What is the pass rate now, in percent?',
    step: 6,
    num: 75,
    why: '9 + 6 = 15 passing cases out of 20, and 15 ÷ 20 = 75%. The one knowledge failure left is a retrieval bug: the search returned the wrong passage.',
  },
  {
    q: 'These 4 cases still fail even though the right facts are in the prompt. Which lever fits them?',
    show: 7, step: 8,
    a: 'Fine-tuning on examples of the wanted output',
    wrong: ['Retrieving more passages for each question', 'A larger and faster vector index', 'Adding the missing facts to the eval set'],
    why: 'The answers are wrong in form, not content. Retrieval changes what the model knows, not how it behaves, so the behaviour is trained into the weights: 3 more cases pass, reaching 90%.',
  },
  {
    q: 'A team fine-tunes this month\'s product prices into a model. What is the problem with that?',
    step: 9,
    a: 'Changing a price needs retraining, and prices cannot be cited or hidden per user',
    wrong: ['Fine-tuning cannot change the model\'s weights', 'The model will only answer in the training format', 'Prices are too short to be learned at all'],
    why: 'A fact in the weights cannot be updated without retraining, cannot be cited or permission-filtered, and is recalled unreliably. A fact in a document can be re-indexed in minutes.',
  },
  {
    q: 'You want to fine-tune an open-weight model by training small adapter matrices (LoRA) instead of all the weights. Which library does that?',
    step: 8,
    a: 'Hugging Face PEFT',
    wrong: ['promptfoo', 'LlamaIndex', 'Braintrust'],
    why: 'PEFT trains small LoRA adapters, and TRL supplies the fine-tuning loop. promptfoo and Braintrust compare eval scores, and LlamaIndex is the retrieval side.',
  },
];
