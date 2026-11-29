// curriculum.js — the single source of truth for what is taught and in what order.
// A lesson's content lives in /lessons/<id>.js; this file only places it on the map.
// The concept list is consolidated from public curricula: see docs/curriculum-research.md.

export const PATHS = [
  {
    id: 'ai-engineer', code: 'A', title: 'AI Engineer', icon: 'spark', color: 'var(--c-blue)',
    blurb: 'Build products on top of foundation models: prompts, retrieval, tools, agents, evals and the plumbing that keeps them fast and cheap.',
    long: 'An AI engineer ships software whose core logic is a model somebody else trained. The job is less about training and more about everything around the model call: shaping context, grounding answers in data, letting the model act through tools, and proving with evals that it works. This path gives you enough internals to reason about model behaviour, then goes deep on application patterns.',
  },
  {
    id: 'fde', code: 'F', title: 'Forward Deployed Engineer', icon: 'compass', color: 'var(--c-teal)',
    blurb: 'Take AI into a real customer environment: frame the problem, wire up messy data, deploy inside their constraints and prove the outcome.',
    long: 'A forward deployed engineer works inside the customer\'s world. You find the problem worth solving, connect to systems nobody documented, ship a working slice fast, deploy it under real security and compliance rules, measure whether it moved the number that matters, and carry what you learned back into the product. This path pairs AI application skills with the delivery craft that makes them land.',
  },
  {
    id: 'ml-engineer', code: 'M', title: 'AI / ML Engineer', icon: 'layers', color: 'var(--c-violet)',
    blurb: 'Train, tune and serve models: the maths, classical ML, deep learning, transformer internals and the production systems around them.',
    long: 'An ML engineer owns the model itself and the system that keeps it healthy: data in, features, training, evaluation, serving, monitoring, retraining. This is the longest path because it covers the mechanics from a single gradient step up to transformer internals, then the MLOps discipline that turns a notebook result into a dependable service.',
  },
  {
    id: 'data-scientist', code: 'D', title: 'Data Scientist', icon: 'chart', color: 'var(--c-amber)',
    blurb: 'Turn data into decisions: statistics, experiment design, feature work, classical models and the judgement to know when a result is real.',
    long: 'A data scientist answers questions with data and knows how much to trust the answer. This path leans on statistics and experiment design, careful data preparation, and the classical models that still win on tabular data, with enough deep learning and LLM literacy to choose the right tool.',
  },
];

const L = (id, title, blurb, paths) => ({ id, title, blurb, paths: paths.split('').map((c) => PATHS.find((p) => p.code === c).id) });

export const TRACKS = [
  {
    id: 'foundations', no: '01', title: 'Maths you can see',
    blurb: 'The handful of ideas everything else is built from: vectors, matrices, slopes and probabilities.',
    lessons: [
      L('vectors-dot-product', 'Vectors & the dot product', 'Lists of numbers with direction, and the one operation that measures how aligned two of them are.', 'AFMD'),
      L('matrices-as-transformations', 'Matrices as transformations', 'A matrix is a machine that stretches, rotates and projects space.', 'AMD'),
      L('derivatives-gradients', 'Derivatives & gradients', 'The slope tells you which way is uphill; the gradient does it in many dimensions.', 'AMD'),
      L('chain-rule', 'The chain rule', 'How a change at the start of a chain of functions ripples to the end.', 'AMD'),
      L('probability-distributions', 'Probability distributions', 'Describing uncertainty as a shape, and what its mean and variance say.', 'AMD'),
      L('bayes-theorem', 'Bayes’ theorem', 'Updating a belief when evidence arrives, and why base rates matter.', 'MD'),
      L('entropy-cross-entropy', 'Entropy & cross-entropy', 'Measuring surprise, and the loss function it gives every classifier and LLM.', 'AMD'),
    ],
  },
  {
    id: 'data', no: '02', title: 'Working with data',
    blurb: 'Getting data into shape, splitting it honestly, and measuring whether a model or an experiment actually worked.',
    lessons: [
      L('data-pipeline-etl', 'Data pipelines: ETL & ELT', 'Extract, transform, load: how raw records become tables a model can learn from.', 'AFMD'),
      L('sql-joins-aggregation', 'SQL joins & aggregation', 'Matching rows across tables, grouping them, and looking across a window.', 'FMD'),
      L('eda-descriptive-stats', 'Exploratory data analysis', 'Histograms, quartiles and correlations: looking before you model.', 'FMD'),
      L('data-cleaning-missing-values', 'Cleaning & missing values', 'Duplicates, outliers and gaps, and the imputation choices that quietly bias results.', 'FMD'),
      L('feature-scaling', 'Feature scaling', 'Standardising and normalising so no feature wins just by being large.', 'MD'),
      L('encoding-categoricals', 'Encoding categories', 'One-hot, ordinal and target encoding: turning labels into numbers.', 'MD'),
      L('train-val-test-split-leakage', 'Train / validation / test & leakage', 'Why you hide data from the model, and the ways it sneaks back in.', 'AFMD'),
      L('cross-validation-hyperparameter-search', 'Cross-validation & tuning', 'Rotating the validation fold for an honest estimate, then searching hyperparameters with it.', 'MD'),
      L('bias-variance-tradeoff', 'Bias–variance trade-off', 'Underfitting, overfitting and the sweet spot between them.', 'MD'),
      L('classification-metrics', 'Classification metrics', 'Confusion matrix, precision, recall, ROC and AUC, and why accuracy lies.', 'AFMD'),
      L('central-limit-theorem', 'The central limit theorem', 'Why averages of almost anything end up bell-shaped, and what standard error means.', 'MD'),
      L('hypothesis-testing', 'Hypothesis tests & p-values', 'Null hypotheses, p-values and confidence intervals without fooling yourself.', 'MD'),
      L('ab-testing', 'A/B testing', 'Sample size, minimum detectable effect and the cost of peeking.', 'AMD'),
    ],
  },
  {
    id: 'classical-ml', no: '03', title: 'Classical machine learning',
    blurb: 'The algorithms that still win on tabular data, and the clearest place to learn how learning works.',
    lessons: [
      L('linear-regression', 'Linear regression', 'Fitting the line that minimises squared error.', 'MD'),
      L('gradient-descent', 'Gradient descent', 'Rolling downhill on the loss surface, one step at a time.', 'AMD'),
      L('logistic-regression', 'Logistic regression', 'A linear score squeezed through a sigmoid into a probability.', 'MD'),
      L('regularization-l1-l2', 'Regularisation (L1 & L2)', 'Penalising large weights to trade a little bias for a lot less variance.', 'MD'),
      L('knn', 'k-nearest neighbours', 'Classify by asking the closest examples to vote.', 'AMD'),
      L('decision-trees', 'Decision trees', 'Splitting data on the question that reduces impurity the most.', 'MD'),
      L('random-forest-bagging', 'Bagging & random forests', 'Many decorrelated trees, averaged, beat one deep tree.', 'MD'),
      L('gradient-boosting', 'Gradient boosting', 'Each new tree fits the mistakes the ensemble still makes.', 'MD'),
      L('svm', 'Support vector machines', 'The widest possible margin, and the kernel trick for curved boundaries.', 'MD'),
      L('k-means', 'k-means clustering', 'Assign, average, repeat: finding groups with no labels.', 'AMD'),
      L('pca', 'Principal component analysis', 'Rotating to the directions of greatest variance and dropping the rest.', 'MD'),
    ],
  },
  {
    id: 'deep-learning', no: '04', title: 'Deep learning',
    blurb: 'From one neuron to networks that learn their own features, and the training loop that makes it work.',
    lessons: [
      L('neuron-perceptron', 'The artificial neuron', 'Weights, a bias, a sum and a squashing function.', 'AMD'),
      L('activation-functions', 'Activation functions', 'Why stacking layers needs non-linearity, and what ReLU, sigmoid and GELU each do.', 'AMD'),
      L('forward-pass-mlp', 'The forward pass', 'Data flowing through layers as matrix multiplications.', 'AMD'),
      L('loss-functions', 'Loss functions', 'Turning “how wrong was that?” into a single number to minimise.', 'AMD'),
      L('backpropagation', 'Backpropagation', 'The chain rule applied backwards to assign blame to every weight.', 'AMD'),
      L('optimizers', 'Optimisers: SGD, momentum, Adam', 'Smarter ways to take the gradient step.', 'MD'),
      L('vanishing-gradients-init-residuals', 'Vanishing gradients & residuals', 'Why deep networks stall, and how initialisation and skip connections fix it.', 'AM'),
      L('dropout-regularization', 'Overfitting & dropout', 'Randomly silencing neurons so the network cannot memorise.', 'MD'),
      L('normalization-layers', 'Batch, layer & RMS normalisation', 'Keeping activations well-scaled so deep networks train.', 'AM'),
      L('convolution-cnn', 'Convolutions & CNNs', 'A small filter sliding over an image to detect local patterns.', 'MD'),
      L('rnn-lstm', 'Recurrent networks & LSTM', 'Carrying a hidden state through a sequence, and why it forgets.', 'MD'),
      L('word-embeddings', 'Learned embeddings', 'Vectors trained so that distance means similarity.', 'AMD'),
    ],
  },
  {
    id: 'transformers', no: '05', title: 'Transformers & LLM internals',
    blurb: 'What actually happens between your prompt and the next token.',
    lessons: [
      L('tokenization-bpe', 'Tokenisation (BPE)', 'Text is cut into sub-word pieces by merging frequent pairs.', 'AFMD'),
      L('token-positional-embeddings', 'Token & positional embeddings', 'Looking up a vector per token, and telling an order-blind model where it sits.', 'AM'),
      L('self-attention', 'Self-attention', 'Every token decides which other tokens matter to it.', 'AFMD'),
      L('multi-head-attention', 'Multi-head attention', 'Several attention patterns in parallel, each looking for something different.', 'AM'),
      L('transformer-block', 'The transformer block', 'Attention, an MLP, residual connections and normalisation, stacked.', 'AM'),
      L('encoder-decoder-variants', 'Encoder, decoder, or both', 'BERT reads, GPT writes, T5 translates: three shapes of the same block.', 'AMD'),
      L('autoregressive-generation', 'Autoregressive generation', 'An LLM writes by predicting one token, appending it and going again.', 'AFMD'),
      L('sampling-strategies', 'Sampling: temperature, top-k, top-p', 'How a probability distribution becomes one chosen token.', 'AFM'),
      L('context-window-kv-cache', 'Context window & KV cache', 'What the model can see at once, and why generation reuses past work.', 'AFM'),
      L('pretraining-to-posttraining', 'How LLMs are trained', 'Pre-training, fine-tuning and alignment: three stages, three objectives.', 'AFM'),
      L('lora-peft', 'LoRA & efficient fine-tuning', 'Adapting a frozen model by training two small matrices.', 'AM'),
      L('quantization', 'Quantisation', 'Storing weights in fewer bits to fit models on smaller hardware.', 'AFM'),
      L('multimodal-models', 'Multimodal models', 'Turning images into tokens: ViT, CLIP and vision-language models.', 'AM'),
      L('diffusion', 'Diffusion models', 'Generating images by learning to remove noise step by step.', 'AM'),
    ],
  },
  {
    id: 'ai-engineering', no: '06', title: 'AI engineering',
    blurb: 'The patterns for building reliable products on top of a model you did not train.',
    lessons: [
      L('prompt-anatomy', 'Anatomy of a prompt', 'Roles, chat templates, examples and reasoning: what the model actually receives.', 'AFMD'),
      L('structured-output', 'Structured output', 'Getting JSON you can parse, by constraining which tokens are allowed.', 'AFD'),
      L('tool-calling', 'Tool calling', 'The model asks for a function; your code runs it and reports back.', 'AF'),
      L('embeddings-semantic-search', 'Embeddings & semantic search', 'Finding meaning, not keywords, by comparing vectors.', 'AFMD'),
      L('chunking', 'Chunking documents', 'Splitting text so each piece is small enough to embed and whole enough to answer.', 'AF'),
      L('vector-indexes-ann', 'Vector indexes: HNSW, IVF, PQ', 'Approximate nearest-neighbour search across millions of vectors.', 'AFM'),
      L('rag-pipeline', 'Retrieval-augmented generation', 'Retrieve the relevant passages first, then let the model answer from them.', 'AFMD'),
      L('hybrid-search-reranking', 'Hybrid search & reranking', 'Combining keyword and vector results, then re-scoring the shortlist.', 'AF'),
      L('rag-vs-finetuning', 'Prompt, RAG or fine-tune?', 'Choosing the right lever for the failure you actually have.', 'AFM'),
      L('context-engineering', 'Context engineering', 'Budgeting the window: what to put in, what to compact, what to isolate.', 'AF'),
      L('agent-loop', 'The agent loop', 'Think, act, observe, repeat: a model driving tools towards a goal.', 'AF'),
      L('agentic-workflow-patterns', 'Workflows vs agents', 'Chaining, routing, parallelising and orchestrating model calls.', 'AF'),
      L('mcp', 'Model Context Protocol', 'One standard plug for connecting models to tools and data.', 'AF'),
      L('agent-memory', 'Agent memory', 'What survives beyond the context window, and how it is recalled.', 'AF'),
      L('llm-evals', 'Evaluating LLM systems', 'Datasets, graders and LLM-as-judge: measuring quality you can defend.', 'AFMD'),
      L('retrieval-rag-evals', 'Retrieval & RAG metrics', 'Recall@k, MRR, nDCG and faithfulness: scoring each half of the pipeline.', 'AFM'),
      L('prompt-injection-guardrails', 'Prompt injection & guardrails', 'How untrusted text hijacks a model, and the layers that contain it.', 'AF'),
      L('prompt-caching', 'Prompt caching', 'Reusing the computed prefix so repeated context is cheap and fast.', 'AF'),
    ],
  },
  {
    id: 'mlops', no: '07', title: 'MLOps & LLMOps',
    blurb: 'Everything that turns a model that worked once into a system that keeps working.',
    lessons: [
      L('ml-lifecycle-mlops', 'The ML lifecycle', 'Data, training, evaluation, deployment and monitoring as one loop.', 'AFMD'),
      L('feature-store', 'Feature stores', 'One definition of a feature for both training and serving.', 'MD'),
      L('experiment-tracking-registry', 'Experiment tracking & registry', 'Recording every run so a result can be reproduced and promoted.', 'AMD'),
      L('model-serving-batching', 'Model serving & batching', 'Online versus batch, replicas, queues and dynamic batching.', 'AFM'),
      L('llm-inference-serving', 'LLM inference serving', 'Time to first token, tokens per second and continuous batching.', 'AFM'),
      L('ci-cd-for-ml', 'CI/CD for ML', 'Testing code, data and models before anything ships.', 'AM'),
      L('deployment-strategies', 'Shadow, canary & A/B rollouts', 'Putting a new model in front of real traffic without betting everything.', 'AFM'),
      L('monitoring-drift', 'Monitoring & drift', 'Noticing when the world moved and the model did not.', 'FMD'),
      L('llm-observability-tracing', 'LLM tracing & observability', 'Following one request through every prompt, tool call and token.', 'AF'),
      L('cost-latency-routing', 'Cost, latency & routing', 'Where the time and money go, and sending each request to the cheapest model that can handle it.', 'AF'),
    ],
  },
  {
    id: 'fde', no: '08', title: 'Forward deployed engineering',
    blurb: 'The delivery craft: making AI work inside someone else’s organisation, data and constraints.',
    lessons: [
      L('fde-loop', 'The forward deployed loop', 'Embed, discover, build, deploy, measure, and bring the learning home.', 'F'),
      L('problem-framing-discovery', 'Framing the problem', 'From a vague ask to a workflow, a metric and a first slice worth shipping.', 'FD'),
      L('data-integration-connectors-cdc', 'Data integration & CDC', 'Connectors, incremental sync and change data capture into systems you do not own.', 'F'),
      L('ontology-semantic-layer', 'Ontology & the semantic layer', 'Mapping raw tables to the objects and actions the business thinks in.', 'FD'),
      L('deployment-topologies', 'Deployment topologies', 'SaaS, customer cloud, on-premises and air-gapped: where the model runs and why.', 'AF'),
      L('access-control-pii', 'Access control & PII', 'Making sure the model can only retrieve what this user may see.', 'AF'),
      L('customer-golden-set-evals', 'Customer golden sets', 'Building the evaluation set with the people who know what right looks like.', 'F'),
      L('human-in-the-loop', 'Human in the loop', 'Routing by confidence so people review what the model is unsure of.', 'AF'),
      L('rollout-adoption-roi', 'Rollout, adoption & ROI', 'Pilot, expand, measure: proving value in the customer’s own numbers.', 'F'),
      L('field-to-product-feedback', 'From field work to product', 'Turning one customer’s custom build into a capability for all of them.', 'F'),
    ],
  },
];

export const ALL = TRACKS.flatMap((t) => t.lessons.map((l) => ({ ...l, track: t })));
export const byId = (id) => ALL.find((l) => l.id === id);
export const pathLessons = (pathId) => ALL.filter((l) => l.paths.includes(pathId));
