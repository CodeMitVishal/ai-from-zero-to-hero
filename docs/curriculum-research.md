# AI from Zero to Hero — consolidated curriculum research

Researched 2026-11-29. Four paths: `ai-engineer`, `fde`, `ml-engineer`, `data-scientist`.
95 concepts in 8 tracks. Every concept: mechanism first, then tools, then pipeline stage.

## 0. Conventions

**Pipeline stages used in the "Stage" field**

- Classical ML pipeline: `frame → ingest → prepare → features → train → evaluate → deploy → monitor`
- LLM-application pipeline: `ingest/index → retrieve → assemble-context → generate → act → guard → evaluate → observe`
- `foundation` = prerequisite maths that runs *inside* `train` (and inside `generate` for LLMs).

**Priority**: `core` = multiple independent source curricula treat it as required for the tagged paths (for Track 8, where no curricula exist: it recurs across the FDE job postings and essays read). `stretch` = present in sources but optional / specialised. Where priority differs by path it is stated.

**Paths field**: a path is listed only if the concept appears in that path's sequence in section 4.

**Verification status**: URLs under "Sources" for each concept are either pages fetched this session (listed in section 1) or canonical primary papers. Papers were **not** re-fetched this session; they are cited by stable arXiv/JMLR URL from prior knowledge and are listed separately in 1.3 so the critic can re-verify them.

---

## 1. Sources read

### 1.1 Fetched successfully

| URL | What it contributed |
|---|---|
| https://roadmap.sh/ai-engineer.json | Full node list (the HTML page has no nodes; the `.json` endpoint does). Core spine: LLM basics → prompt engineering → embeddings → vector DBs → RAG → tools/function calling → agents → MCP → multimodal → evals/observability → context engineering. Confirms prompt caching, structured output, streaming, sampling parameters, context compaction/isolation, memory systems, "harness engineering". |
| https://roadmap.sh/ai-agents.json | Agent loop (perceive → reason/plan → act → observe/reflect), tool definition, memory (short/long, episodic vs semantic, summarisation, forgetting), ReAct / planner-executor / DAG agents / tree-of-thought, MCP hosts/clients/servers, eval + tracing, security (prompt injection, tool sandboxing, PII redaction, red-teaming). |
| https://roadmap.sh/prompt-engineering.json | Now titled "Prompt and Context Engineering": anatomy of context, context rot, compaction, budgeting, prompt caching, LLM-as-judge, regression testing, prompt versioning, indirect prompt injection, writing tool descriptions, briefing subagents, just-in-time retrieval. |
| https://roadmap.sh/machine-learning.json | (first 100k of 122k chars read) Maths list (gradient, Jacobian, Hessian, SVD, eigenvalues), preprocessing (cleaning, scaling, feature selection, dimensionality reduction), supervised/unsupervised/RL algorithms, metrics (accuracy, precision, recall, F1, ROC-AUC, log loss, confusion matrix), k-fold / LOOCV, Ridge/Lasso/ElasticNet, CNN (convolution, padding, strides, pooling), RNN/GRU/LSTM, attention, transformers, autoencoders, GANs, explainable AI. |
| https://roadmap.sh/ai-data-scientist.json | Ten ordered stages: Mathematics → Statistics (CLT, hypothesis testing, probability & sampling, **A/B testing incl. minimum detectable effect, CUPED, ratio metrics**) → Econometrics (regression, time series) → Coding (Python, DSA, **SQL**) → **EDA** → ML → DL → MLOps → AI engineering (prompting, LLMs, RAG, agents, fine-tuning). |
| https://roadmap.sh/mlops.json | Data engineering basics (pipelines, lakes/warehouses, Airflow, Spark, Kafka), MLOps principles (version control, CI/CD, orchestration, experiment tracking, data lineage, training & serving, monitoring, IaC), Docker/Kubernetes, explainability (LIME, SHAP), edge AI. Note: no explicit "feature store" node. |
| https://developers.google.com/machine-learning/crash-course | Module list: linear regression, logistic regression, classification (thresholds, confusion matrix, precision/recall, AUC), numerical data, categorical data (one-hot, feature hashing, mean encoding, feature crosses), datasets/generalisation/overfitting, neural networks, embeddings, intro to LLMs, production ML systems, AutoML, fairness. |
| https://developers.google.com/machine-learning/crash-course/production-ml-systems | Only the module intro was returned: static vs dynamic training/inference, deployment testing, monitoring; states model code is often ≤5% of a production ML codebase. |
| https://course.fast.ai/ | Part 1: getting started, deployment, neural-net foundations, NLP, from-scratch model, random forests, collaborative filtering, CNNs. Part 2: Stable Diffusion, matmul, backprop & MLP, autoencoders, initialisation/normalisation, accelerated SGD & ResNets, DDPM & dropout, mixed precision, DDIM, attention & transformers, latent diffusion. |
| https://karpathy.ai/zero-to-hero.html | 8 lectures: micrograd (backprop), bigram LM, MLP, activations/gradients/BatchNorm, manual backprop, WaveNet, GPT from scratch, BPE tokenizer. |
| https://www.deeplearning.ai/courses/machine-learning-specialization/ | 3 courses: regression/classification + gradient descent + overfitting; neural nets, bias/variance, decision trees & ensembles; clustering, anomaly detection, recommenders, PCA, RL. |
| https://www.deeplearning.ai/courses/deep-learning-specialization/ | 5 courses: NN basics; regularisation, optimisation algorithms, hyperparameter tuning, batch norm; ML strategy & error analysis; CNNs; sequence models, word embeddings, attention, transformers. |
| https://www.deeplearning.ai/courses/machine-learning-engineering-for-production-mlops/ | Now a single course "Machine Learning in Production": ML lifecycle & deployment; error analysis & data iteration; data definition, baseline, labelling, scoping. |
| https://www.deeplearning.ai/courses/ (short-course filter) | Current short-course themes: MCP, evaluating agents, multi-agent systems, post-training of LLMs, RL fine-tuning (GRPO), Pydantic for LLM workflows (structured output), document extraction, voice agents, computer use. |
| https://huggingface.co/learn/llm-course/chapter1/1, https://huggingface.co/learn/llm-course/chapter1/4, https://raw.githubusercontent.com/huggingface/course/main/chapters/en/_toctree.yml | Full ToC of the LLM Course (12 chapters): transformer architectures (encoder / decoder / encoder-decoder), tokenizers (BPE, WordPiece, Unigram), fine-tuning, semantic search with FAISS, chat templates, SFT, LoRA, evaluation, reasoning models (GRPO). |
| https://huggingface.co/learn/agents-course/unit0/introduction | Units: agent fundamentals (tools, thought → action → observation, messages, special tokens, chat templates), frameworks (smolagents, LangGraph, LlamaIndex), use cases, final benchmark; bonus: fine-tuning for function calling, agent observability & evaluation. |
| https://cs229.stanford.edu/syllabus-autumn2018.html | Classical order: linear regression → logistic regression/GLMs → GDA/naive Bayes → SVM/kernels → bias-variance, regularisation, model selection → tree ensembles → neural nets → k-means/EM → PCA/ICA → RL. |
| https://web.stanford.edu/class/cs224n/ | Winter 2026 schedule: word vectors → backprop → LMs & RNNs → transformers → pretraining → post-training (RLHF, SFT, DPO) → efficient adaptation (prompting + PEFT) → agents, tool use, RAG → benchmarking & evaluation → reasoning → tokenisation → interpretability → multimodality → LoRA. |
| https://cs336.stanford.edu/spring2025/ | LM from scratch: tokenisation; PyTorch & resource accounting; architectures & hyperparameters; mixture of experts; GPUs; kernels/Triton; parallelism; scaling laws; inference; evaluation; data; alignment (SFT/RLHF, RL). |
| https://fullstackdeeplearning.com/llm-bootcamp/spring-2023/ | Prompt engineering, LLMOps (model choice, prompt management, test-driven dev/CI for LLM apps), UX for language UIs, augmented LMs (retrieval, vector indices, tools), LLM foundations, project walkthrough (deployment, monitoring). |
| https://raw.githubusercontent.com/chiphuyen/aie-book/main/ToC.md | *AI Engineering* ToC: 1 intro/stack; 2 foundation models (training data, modelling, post-training, **sampling**); 3 evaluation methodology (**AI as a judge**, comparative eval); 4 evaluate AI systems; 5 prompt engineering (incl. **defensive prompt engineering**); 6 **RAG, agents, memory**; 7 finetuning (when to, memory bottlenecks, techniques); 8 dataset engineering; 9 **inference optimisation**; 10 architecture & user feedback. |
| https://raw.githubusercontent.com/chiphuyen/dmls-book/main/summary.md and .../README.md | *Designing ML Systems* chapter summaries: framing business → ML objectives; data engineering fundamentals; training data (sampling, class imbalance, labelling); feature engineering (**leakage, time-based splits, scale with train statistics**); model development & offline eval (experiment tracking); deployment (online vs batch, cloud vs edge); **distribution shift & monitoring** (covariate/label shift, concept drift); continual learning & test in production; infra (model store, feature store); human side. |
| https://www.anthropic.com/engineering/building-effective-agents | Workflows vs agents; augmented LLM; five workflow patterns (prompt chaining, routing, parallelisation, orchestrator-workers, evaluator-optimizer); simplicity / transparency / agent-computer-interface principles; tool-design advice. |
| https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents | Eval vocabulary (task, trial, grader, transcript, outcome, harness, suite); code vs model vs human graders; capability vs regression evals; pass@k vs pass^k; start with 20–50 tasks from real failures. |
| https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents | Context engineering definition, context rot, attention budget, compaction, structured note-taking, sub-agents with isolated contexts, just-in-time retrieval. |
| https://www.anthropic.com/news/contextual-retrieval | Standard RAG = chunk + embed + BM25 + rank fusion; contextual retrieval; measured retrieval-failure reductions (35% / 49% / 67%); rerank top-150 → top-20. |
| https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview | Exact tool-use round trip: `tools` (name, description, `input_schema`) → `stop_reason: "tool_use"` + `tool_use` block (id, name, input) → app runs it → `tool_result` with `tool_use_id`; client vs server tools; `tool_choice`; `strict: true`; tool definitions cost input tokens. |
| https://platform.claude.com/docs/en/build-with-claude/prompt-caching | Prefix hashing, order `tools → system → messages`, max 4 breakpoints, automatic caching, 5-min and 1-h TTL, write 1.25×/2×, read 0.1× (lower on some newer models), per-model minimum cacheable length, invalidation rules. (First 100k of 155k chars read.) |
| https://platform.claude.com/docs/en/build-with-claude/structured-outputs | Constrained decoding from a compiled JSON-schema grammar; `output_config.format` vs strict tool use; supported/unsupported schema keywords; grammar cache 24 h; first-request compile latency. |
| https://developers.openai.com/api/docs/guides/structured-outputs | Structured Outputs (schema adherence) vs JSON mode (valid JSON only); `strict: true`, `additionalProperties: false`, all fields `required`; refusals and truncated outputs may not match the schema. |
| https://developers.openai.com/api/docs/guides/function-calling | 5-step function-calling flow; function definition fields; strict mode; parallel tool calls; `tool_choice` options. |
| https://developers.openai.com/api/docs/guides/prompt-caching | States cache stores key-value tensors for a prefix (not text); exact-prefix match; 1,024-token minimum; routing by prefix hash; model-dependent discounts and retention. |
| https://developers.openai.com/api/docs/guides/evaluation-best-practices | Eval process (objective → dataset → metrics → run/compare → continuous); metric-based vs human vs LLM-judge; judge biases (position, verbosity); anti-patterns ("vibe-based" evals). |
| https://modelcontextprotocol.io/docs/learn/architecture | Current MCP architecture (protocol version `2026-07-28`): host / client / server; data layer (JSON-RPC 2.0) and transport layer (stdio, Streamable HTTP); primitives; **stateless requests with `_meta`, `server/discover`, `subscriptions/listen`; sampling, roots and protocol logging deprecated**. |
| https://newsletter.pragmaticengineer.com/p/forward-deployed-engineers | FDE definition; Palantir "Delta" history ("one customer, many capabilities" vs Dev "one capability, many customers"); week structure; difference from solutions/sales engineers and consultants; OpenAI's three phases (scoping → validation against evals → delivery); Ramp, Sierra; 2026 caveat that most FDEs do not contribute back to product. |
| https://a16z.com/services-led-growth/ ("Trading Margin for Moat") | Why enterprise AI needs implementation: data integration, workflow redesign, agent "onboarding", becoming the system of work; margin/scalability trade-offs. |
| https://a16z.com/the-palantirization-of-everything/ | Where the FDE model breaks (services trap, wrong problems, talent, economics); four conditions that make it work; the product spine (Foundry + Ontology) is what separates it from consulting. |
| https://openai.com/careers/forward-deployed-engineer-(fde)-sf-san-francisco/ | OpenAI FDE responsibilities: own delivery from first prototype to stable production; full-stack builds; drive adoption; turn repeatable approaches into tools/playbooks; feed model strengths/weaknesses back to Research and Product. |
| https://jobs.generalcatalyst.com/companies/anthropic/jobs/70192292-forward-deployed-engineer-applied-ai | Anthropic FDE (Applied AI) posting mirror: build production apps inside customer systems; deliver MCP servers, sub-agents and agent skills; identify repeatable deployment patterns; requires prompt engineering, agent development, evaluation frameworks. |
| https://jobs.lever.co/palantir/5168e8fd-fec1-4fea-b7a1-81bdaea65850 | Palantir FDSE posting: embed with customers, wrangle large-scale data, build custom apps and LLM workflows, manage stakeholders from frontline to executives, own projects end to end. |
| https://www.palantir.com/docs/foundry/ontology/overview | Ontology definition: semantic elements (objects, properties, links) + kinetic elements (action types, functions, dynamic security) on top of integrated datasets/models. |
| https://docs.cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning | 8 ML process steps; MLOps levels 0/1/2; CI/CD/CT definitions; feature store, metadata store, model registry, pipeline triggers; data validation (schema skew vs value skew); offline vs online model validation. |
| https://www.coursera.org/professional-certificates/ibm-data-science | 12 courses: methodology (CRISP-DM), Python, **SQL**, data analysis (cleaning, normalisation, binning, EDA), visualisation, ML (regression, classification, clustering, dimensionality reduction), capstone, generative AI for data science. |
| https://www.coursera.org/professional-certificates/google-advanced-data-analytics | 7 courses: foundations, EDA, **statistics (distributions, hypothesis testing)**, regression analysis, ML, capstone. |
| https://www.statlearning.com/ | ISLR chapter topics: statistical learning, regression, classification, resampling, linear model selection & regularisation, non-linear, tree-based methods, SVM, deep learning, survival analysis, unsupervised learning, multiple testing. |
| Web search (OpenAI / Anthropic / Palantir FDE postings; a16z FDE writing; Kaggle Learn; Palantir Echo) | Used only to locate the pages above and to cross-check posting language (e.g. OpenAI healthcare FDE: customer-specific benchmarks and launch-readiness criteria). |

### 1.2 Could not fetch (do not treat as verified)

| URL | Result |
|---|---|
| https://roadmap.sh/ai-engineer (and the other roadmap HTML pages) | 200 but the diagram nodes are not in the HTML; used the `.json` endpoints instead. |
| https://api.github.com/repos/kamranahmedse/developer-roadmap/contents/... | 404. |
| https://www.oreilly.com/library/view/ai-engineering/9781098166298/ and .../designing-machine-learning/9781098107956/ | 403. Used Chip Huyen's GitHub ToC / chapter summaries instead. |
| https://github.com/chiphuyen/aie-book/blob/main/ToC.md, https://github.com/chiphuyen/dmls-book/blob/main/ToC.pdf | 503. Raw `ToC.md` and `summary.md` worked. |
| https://www.kaggle.com/learn | JS-rendered; no course list returned. Kaggle Learn course names are therefore **unverified** this session. |
| https://job-boards.greenhouse.io/anthropic/jobs/4985877008 | Returned the job index, not the posting; used the General Catalyst mirror. |
| https://nabeelqu.co/reflections-on-palantir | 429. |
| https://blog.palantir.com/a-day-in-the-life-of-a-palantir-forward-deployed-software-engineer-45ef2de257b1 | 403. |

**Unverified claim to flag for the critic**: Palantir "Echo" = Deployment Strategist (the non-SWE embedded role paired with "Delta" = Forward Deployed Software Engineer). "Delta" is confirmed by the Pragmatic Engineer article and Palantir's Lever team tag; "Echo" only appeared as a team name in a search snippet of a Palantir posting. Keep "Echo" wording hedged in the lesson until verified.

### 1.3 Canonical papers cited by URL but not re-fetched this session

Attention Is All You Need (arxiv.org/abs/1706.03762); Adam (1412.6980); AdamW (1711.05101); Dropout (jmlr.org/papers/v15/srivastava14a.html); BatchNorm (1502.03167); LayerNorm (1607.06450); ResNet (1512.03385); He init (1502.01852); word2vec (1301.3781); BPE for NMT (1508.07909); BERT (1810.04805); RoFormer/RoPE (2104.09864); nucleus sampling (1904.09751); LoRA (2106.09685); QLoRA (2305.14314); InstructGPT/RLHF (2203.02155); DPO (2305.18290); HNSW (1603.09320); RAG (2005.11401); ReAct (2210.03629); RAGAS (2309.15217); ViT (2010.11929); CLIP (2103.00020); DDPM (2006.11239); latent diffusion (2112.10752); classifier-free guidance (2207.12598); XGBoost (1603.02754); random search (jmlr.org/papers/v13/bergstra12a.html); "How does batch normalization help optimization?" (1805.11604); PagedAttention/vLLM (2309.06180).

---

## 2. Final syllabus

### Track 1 — Math & data foundations (7)

#### 1.1 `vectors-dot-product` — Vectors and the dot product
- **Paths:** ai-engineer, fde, ml-engineer, data-scientist · **Priority:** core · **Stage:** foundation (used in `retrieve`, `train`, `generate`)
- **Mechanism:** A vector is an ordered list of numbers = a point/arrow in d-dimensional space. Dot product: a·b = Σᵢ aᵢbᵢ = ‖a‖‖b‖cos θ. Input: two equal-length vectors; steps: multiply element-wise, sum; output: one scalar that is large when the vectors point the same way, 0 when orthogonal, negative when opposed. Cosine similarity = a·b / (‖a‖‖b‖), i.e. the dot product of the unit-normalised vectors.
- **Tools:** NumPy (`np.dot`, `@`); PyTorch (`torch.dot`, `F.cosine_similarity`); BLAS/LAPACK (the compiled kernels underneath); FAISS (`IndexFlatIP` = inner-product search); pgvector (`<#>` inner product, `<=>` cosine distance).
- **Watch out:** For unit-length vectors, cosine similarity, dot product and Euclidean distance give the *same ranking* (‖a−b‖² = 2 − 2a·b). They differ only when vectors are not normalised.
- **Sources:** https://roadmap.sh/machine-learning.json · https://web.stanford.edu/class/cs224n/

#### 1.2 `matrices-as-transformations` — Matrices as transformations
- **Paths:** ai-engineer, ml-engineer, data-scientist · **Priority:** core · **Stage:** foundation
- **Mechanism:** An m×n matrix W maps an n-vector x to an m-vector Wx; each output component is the dot product of one row of W with x. Equivalently the columns of W are where the basis vectors land, so W rotates/scales/shears/projects space. Composing transformations = matrix multiplication (AB applies B first, then A; shapes (m×k)(k×n) → m×n; not commutative). A neural layer is the affine map Wx + b.
- **Tools:** NumPy (`@`, `np.linalg`); PyTorch tensors; JAX; cuBLAS/MKL (GPU/CPU matmul kernels); Manim / 3Blue1Brown-style visualisers.
- **Watch out:** Wx + b is *affine*, not linear (the bias shifts the origin). Stacking linear maps without a non-linearity collapses to one matrix.
- **Sources:** https://roadmap.sh/machine-learning.json · https://course.fast.ai/ (Lesson 11 "Matrix multiplication")

#### 1.3 `derivatives-gradients` — Derivatives and gradients
- **Paths:** ai-engineer, ml-engineer, data-scientist · **Priority:** core · **Stage:** foundation (`train`)
- **Mechanism:** The derivative f′(x) = lim_{h→0} (f(x+h) − f(x))/h is the slope: how much the output changes per tiny change of the input. For a function of many inputs, each partial derivative ∂f/∂xᵢ holds the other inputs fixed; the gradient ∇f is the vector of all partials. ∇f points in the direction of steepest *increase* and its length is the rate of increase; −∇f is the steepest-descent direction.
- **Tools:** PyTorch autograd; JAX (`jax.grad`); TensorFlow `GradientTape`; SymPy (symbolic derivatives); micrograd (scalar teaching implementation).
- **Watch out:** Numerical finite differences are only for *checking* gradients; training uses exact reverse-mode automatic differentiation, not finite differences and not symbolic algebra.
- **Sources:** https://karpathy.ai/zero-to-hero.html · https://roadmap.sh/machine-learning.json

#### 1.4 `chain-rule` — The chain rule
- **Paths:** ai-engineer, ml-engineer, data-scientist · **Priority:** core · **Stage:** foundation (`train`)
- **Mechanism:** If z = f(y) and y = g(x) then dz/dx = (dz/dy)·(dy/dx): multiply the local slopes along the path. With several paths from x to z, sum the products over all paths. For vector functions the local slopes are Jacobian matrices and the chain rule is a product of Jacobians — this product, evaluated from the output backwards, is backpropagation.
- **Tools:** PyTorch autograd (applies it per operation); JAX; micrograd (each op stores its local derivative); TensorFlow; Graphviz (to draw the computation graph).
- **Sources:** https://karpathy.ai/zero-to-hero.html · https://roadmap.sh/machine-learning.json

#### 1.5 `probability-distributions` — Probability distributions
- **Paths:** ai-engineer, ml-engineer, data-scientist · **Priority:** core · **Stage:** foundation (`prepare`, `evaluate`, `generate`)
- **Mechanism:** A distribution assigns probability to outcomes of a random variable. Discrete: a probability mass function with Σ p(x) = 1 (Bernoulli, binomial, Poisson, categorical). Continuous: a probability density function with ∫ p(x)dx = 1 (uniform, normal N(μ, σ²)); probability is the *area* under the curve over an interval. Summaries: expectation E[X] = Σ x·p(x), variance Var[X] = E[(X−μ)²]. An LLM's output at each step is a categorical distribution over the vocabulary.
- **Tools:** SciPy (`scipy.stats`); NumPy random `Generator`; `torch.distributions`; statsmodels; R (`dnorm`, `rbinom`, …).
- **Watch out:** A density value is not a probability and can exceed 1 (e.g. N(0, 0.1²) peaks near 3.99). For a continuous variable P(X = exact value) = 0.
- **Sources:** https://roadmap.sh/machine-learning.json · https://www.coursera.org/professional-certificates/google-advanced-data-analytics

#### 1.6 `bayes-theorem` — Bayes' theorem
- **Paths:** ml-engineer, data-scientist · **Priority:** core · **Stage:** foundation (`evaluate`)
- **Mechanism:** P(H|E) = P(E|H)·P(H) / P(E), with P(E) = P(E|H)P(H) + P(E|¬H)P(¬H). Input: prior P(H), likelihood P(E|H), false-positive rate P(E|¬H); output: posterior. Worked example to animate: prevalence 1%, sensitivity 90%, false-positive rate 9% → P(disease | positive) = 0.009 / (0.009 + 0.0891) ≈ 9.2%. In a 1,000-person grid: 9 true positives vs 89 false positives.
- **Tools:** scikit-learn (`GaussianNB`, `MultinomialNB`); PyMC; Stan; NumPyro; SciPy.
- **Watch out:** The base-rate fallacy — confusing P(E|H) with P(H|E). The same arithmetic explains why precision collapses on rare classes even when recall and specificity look good.
- **Sources:** https://roadmap.sh/machine-learning.json · https://cs229.stanford.edu/syllabus-autumn2018.html

#### 1.7 `entropy-cross-entropy` — Entropy, cross-entropy, KL divergence and likelihood
- **Paths:** ai-engineer, ml-engineer, data-scientist · **Priority:** core · **Stage:** foundation (`train`, `evaluate`)
- **Mechanism:** Entropy H(p) = −Σ p(x) log p(x) is the average surprise of a distribution (fair coin = 1 bit). Cross-entropy H(p, q) = −Σ p(x) log q(x) is the average surprise when reality is p but the model predicts q; H(p, q) = H(p) + KL(p‖q) with KL ≥ 0. With a one-hot label the loss reduces to −log q(correct class), the negative log-likelihood, so minimising cross-entropy = maximum-likelihood estimation. Perplexity = exp(mean cross-entropy in nats).
- **Tools:** PyTorch (`nn.CrossEntropyLoss`, `F.kl_div`); Keras (`CategoricalCrossentropy`); SciPy (`scipy.stats.entropy`); scikit-learn (`log_loss`); Optax (`softmax_cross_entropy`).
- **Watch out:** Log base 2 → bits, natural log → nats; ML frameworks use nats. KL is not symmetric (KL(p‖q) ≠ KL(q‖p)), so it is not a distance. Cross-entropy can never go below H(p).
- **Sources:** https://karpathy.ai/zero-to-hero.html · https://raw.githubusercontent.com/chiphuyen/aie-book/main/ToC.md (Ch. 3 "Understanding Language Modeling Metrics")

---

### Track 2 — Data science workflow (13)

#### 2.1 `data-pipeline-etl` — Data pipelines: ETL, ELT, batch vs stream
- **Paths:** ai-engineer, fde, ml-engineer, data-scientist · **Priority:** core · **Stage:** `ingest`
- **Mechanism:** Extract rows/files from source systems → Transform (clean, join, reshape, aggregate) → Load into a target store. ELT loads raw data into the warehouse first and transforms there with SQL. A pipeline is a directed acyclic graph (DAG) of tasks run by an orchestrator on a schedule or trigger; each task should be idempotent (re-running yields the same result) so failures can be retried. Batch processes bounded chunks periodically; streaming processes each event as it arrives.
- **Tools:** Apache Airflow / Dagster (DAG orchestration); dbt (SQL transformations in the warehouse); Apache Spark (distributed batch); Apache Kafka / Flink (streams); Airbyte / Fivetran (managed connectors); DuckDB (local analytics).
- **Sources:** https://roadmap.sh/mlops.json · https://raw.githubusercontent.com/chiphuyen/dmls-book/main/summary.md (Ch. 3)

#### 2.2 `sql-joins-aggregation` — SQL: joins, GROUP BY, window functions
- **Paths:** fde, ml-engineer, data-scientist · **Priority:** core · **Stage:** `ingest` / `prepare`
- **Mechanism:** JOIN matches rows of two tables on a key: INNER keeps only matches; LEFT keeps every left row and fills NULLs where there is no match; FULL keeps both. GROUP BY buckets rows by key and reduces each bucket with an aggregate (COUNT, SUM, AVG). A window function (`OVER (PARTITION BY … ORDER BY …)`) computes over a bucket but returns one value per row (running totals, ranks, lag).
- **Tools:** PostgreSQL; DuckDB; BigQuery / Snowflake (cloud warehouses); SQLite; pandas (`merge`, `groupby`) and Polars for the same operations in Python.
- **Watch out:** Joining on a non-unique key multiplies rows (fan-out) and silently inflates SUM/COUNT. NULL never equals NULL, so NULL keys do not match in a join.
- **Sources:** https://roadmap.sh/ai-data-scientist.json · https://www.coursera.org/professional-certificates/ibm-data-science

#### 2.3 `eda-descriptive-stats` — Exploratory data analysis and descriptive statistics
- **Paths:** fde, ml-engineer, data-scientist · **Priority:** core · **Stage:** `prepare`
- **Mechanism:** Summarise each column (count, missing %, mean, median, standard deviation, quantiles), plot its distribution (histogram; box plot = median, quartiles, whiskers at 1.5×IQR), then relationships (scatter plots; Pearson correlation r = cov(X,Y)/(σ_X σ_Y) ∈ [−1, 1]). Output: a list of data-quality issues, candidate features and hypotheses before any modelling.
- **Tools:** pandas (`describe`, `value_counts`); Matplotlib / seaborn; Plotly; ydata-profiling (automated report); Tableau / Power BI.
- **Watch out:** Pearson r measures only *linear* association and is outlier-sensitive; r ≈ 0 does not mean independence (Anscombe's quartet: four datasets with the same mean, variance and r but different shapes). Correlation is not causation.
- **Sources:** https://roadmap.sh/ai-data-scientist.json · https://www.coursera.org/professional-certificates/google-advanced-data-analytics

#### 2.4 `data-cleaning-missing-values` — Cleaning and missing values
- **Paths:** fde, ml-engineer, data-scientist · **Priority:** core · **Stage:** `prepare`
- **Mechanism:** Detect and fix duplicates, wrong types/units, inconsistent categories, impossible values and outliers. For missing values choose: drop rows/columns; impute with a statistic (mean/median/mode); impute with a model (kNN, iterative regression); and/or add a binary "was missing" indicator. Which is valid depends on the missingness mechanism: MCAR (unrelated to anything), MAR (depends on observed columns), MNAR (depends on the missing value itself).
- **Tools:** pandas (`isna`, `fillna`, `drop_duplicates`); scikit-learn (`SimpleImputer`, `KNNImputer`, `IterativeImputer`); Great Expectations / pandera (declarative data validation); OpenRefine; Polars.
- **Watch out:** Fit imputation statistics on the training split only, then apply to validation/test — otherwise it is leakage. Mean imputation shrinks variance and distorts correlations.
- **Sources:** https://roadmap.sh/machine-learning.json · https://www.coursera.org/professional-certificates/ibm-data-science

#### 2.5 `feature-scaling` — Feature scaling
- **Paths:** ml-engineer, data-scientist · **Priority:** core · **Stage:** `features`
- **Mechanism:** Standardisation: z = (x − μ)/σ → mean 0, std 1. Min-max: x′ = (x − min)/(max − min) → [0, 1]. Robust scaling: (x − median)/IQR. Needed when the algorithm uses distances or gradients (kNN, k-means, SVM, PCA, linear/logistic regression with regularisation, neural networks) because otherwise large-unit features dominate; tree-based models are invariant to monotonic scaling.
- **Tools:** scikit-learn (`StandardScaler`, `MinMaxScaler`, `RobustScaler`, inside a `Pipeline`); Keras `Normalization` layer; Spark MLlib scalers; Feast / Tecton (apply the same transform online and offline).
- **Watch out:** "Normalisation" is ambiguous (min-max, z-score, or unit-norm per row) — name the formula. Compute μ, σ, min, max on the training split only.
- **Sources:** https://developers.google.com/machine-learning/crash-course · https://raw.githubusercontent.com/chiphuyen/dmls-book/main/summary.md (Ch. 5)

#### 2.6 `encoding-categoricals` — Encoding categorical features
- **Paths:** ml-engineer, data-scientist · **Priority:** core · **Stage:** `features`
- **Mechanism:** One-hot: a category with k levels becomes k binary columns (exactly one is 1). Ordinal: map ordered levels to integers. Target (mean) encoding: replace each level by the mean target for that level, with smoothing toward the global mean. Hashing trick: bucket = hash(level) mod B, fixed width for unbounded vocabularies. Learned embedding: an integer id indexes a trainable vector (how LLM token embeddings work).
- **Tools:** scikit-learn (`OneHotEncoder`, `OrdinalEncoder`, `TargetEncoder`, `FeatureHasher`); `category_encoders`; CatBoost (ordered target statistics built in); pandas `get_dummies`; PyTorch `nn.Embedding`.
- **Watch out:** Integer-coding unordered categories invents a fake order for linear/distance models. Target encoding leaks the label unless computed out-of-fold. In a linear model with an intercept, k one-hot columns are perfectly collinear (drop one).
- **Sources:** https://developers.google.com/machine-learning/crash-course (Working with categorical data) · https://roadmap.sh/machine-learning.json

#### 2.7 `train-val-test-split-leakage` — Train / validation / test split and data leakage
- **Paths:** ai-engineer, fde, ml-engineer, data-scientist · **Priority:** core · **Stage:** `evaluate`
- **Mechanism:** Partition the data: the training set fits parameters; the validation set chooses hyperparameters/models; the test set is touched once for the final unbiased estimate. Leakage = information unavailable at prediction time reaching training: preprocessing fitted on all data, duplicate or same-entity rows on both sides, future data in the past (use time-based splits), or a feature that is a proxy of the label. Symptom: excellent offline score, poor production score.
- **Tools:** scikit-learn (`train_test_split`, `Pipeline`, `GroupKFold`, `TimeSeriesSplit`, `StratifiedKFold`); pandas; DVC (version the splits); for LLM apps the analogue is a held-out eval set that is never used as few-shot examples.
- **Watch out:** Repeatedly tuning against the test set turns it into a validation set. Random splits are wrong for time-ordered or grouped data.
- **Sources:** https://raw.githubusercontent.com/chiphuyen/dmls-book/main/summary.md (Ch. 5) · https://karpathy.ai/zero-to-hero.html (makemore part 2)

#### 2.8 `cross-validation-hyperparameter-search` — Cross-validation and hyperparameter search
- **Paths:** ml-engineer, data-scientist · **Priority:** core · **Stage:** `evaluate`
- **Mechanism:** k-fold CV: split training data into k folds; for i = 1..k train on k−1 folds and score on fold i; report mean ± std of the k scores. Stratified k-fold preserves class ratios; leave-one-out is k = n. Hyperparameter search wraps CV: grid search tries every combination; random search samples combinations (covers important dimensions better for the same budget); Bayesian optimisation fits a surrogate of score vs hyperparameters and picks the next trial; successive halving stops bad trials early.
- **Tools:** scikit-learn (`cross_val_score`, `GridSearchCV`, `RandomizedSearchCV`, `HalvingRandomSearchCV`); Optuna (TPE, pruning); Ray Tune; Hyperopt; Weights & Biases Sweeps.
- **Watch out:** All preprocessing must be re-fitted inside each fold. The best CV score from a search is optimistically biased; use a separate test set or nested CV.
- **Sources:** https://www.statlearning.com/ (Resampling methods) · https://roadmap.sh/machine-learning.json

#### 2.9 `bias-variance-tradeoff` — Bias–variance trade-off, underfitting and overfitting
- **Paths:** ml-engineer, data-scientist · **Priority:** core · **Stage:** `evaluate`
- **Mechanism:** For squared error, expected test error = bias² + variance + irreducible noise. Bias = error from a model too simple to capture the pattern (underfit: train and validation error both high). Variance = sensitivity to the particular training sample (overfit: train error low, validation error high). Diagnose with learning curves (error vs training-set size) and validation curves (error vs model complexity).
- **Tools:** scikit-learn (`learning_curve`, `validation_curve`); Yellowbrick; TensorBoard / Weights & Biases (train vs val curves); MLflow.
- **Watch out:** The additive decomposition is exact only for squared loss. Very over-parameterised networks can show "double descent" (test error falls again past the interpolation point), so the classic U-curve is not universal.
- **Sources:** https://cs229.stanford.edu/syllabus-autumn2018.html · https://www.deeplearning.ai/courses/machine-learning-specialization/

#### 2.10 `classification-metrics` — Classification metrics: confusion matrix, precision/recall, ROC-AUC
- **Paths:** ai-engineer, fde, ml-engineer, data-scientist · **Priority:** core · **Stage:** `evaluate`
- **Mechanism:** Threshold the predicted probability, then count TP, FP, FN, TN. Precision = TP/(TP+FP); recall (TPR) = TP/(TP+FN); FPR = FP/(FP+TN); F1 = 2PR/(P+R). Sweeping the threshold from 1 to 0 traces the ROC curve (TPR vs FPR) and the precision–recall curve. ROC-AUC = probability that a random positive is scored above a random negative (0.5 = random, 1.0 = perfect ranking).
- **Tools:** scikit-learn (`confusion_matrix`, `classification_report`, `roc_auc_score`, `average_precision_score`); TorchMetrics; Evidently; MLflow (`mlflow.evaluate`); Yellowbrick.
- **Watch out:** Accuracy is misleading under class imbalance (99% negatives → 99% accuracy by always predicting negative). ROC-AUC is insensitive to class prevalence and can look good on rare-positive problems; use PR-AUC there. F1 ignores true negatives.
- **Sources:** https://developers.google.com/machine-learning/crash-course (Classification) · https://roadmap.sh/machine-learning.json

#### 2.11 `central-limit-theorem` — Central limit theorem and standard error
- **Paths:** ml-engineer, data-scientist · **Priority:** core · **Stage:** foundation (`evaluate`)
- **Mechanism:** Draw n i.i.d. values from any distribution with finite mean μ and variance σ²; the sample mean x̄ is approximately N(μ, σ²/n) for large n. Animate: repeatedly sample n values from a skewed distribution, plot the histogram of the means; it becomes bell-shaped and narrows as the standard error σ/√n shrinks. This is why confidence intervals x̄ ± 1.96·SE work.
- **Tools:** NumPy (simulation); SciPy (`scipy.stats.sem`, `norm`); statsmodels; R; Seeing-Theory-style interactive demos.
- **Watch out:** The CLT says the *sample mean* becomes normal, not the data. "n ≥ 30" is a rule of thumb, not part of the theorem; heavy-tailed data need far more, and infinite-variance distributions (Cauchy) never converge. Halving the standard error needs 4× the data.
- **Sources:** https://roadmap.sh/ai-data-scientist.json ("Statistics, CLT") · https://www.coursera.org/professional-certificates/google-advanced-data-analytics

#### 2.12 `hypothesis-testing` — Hypothesis testing, p-values and confidence intervals
- **Paths:** ml-engineer, data-scientist · **Priority:** core · **Stage:** `evaluate`
- **Mechanism:** State H₀ (no effect) and H₁; choose α (e.g. 0.05); compute a test statistic from the sample (e.g. t = (x̄₁ − x̄₂)/SE); locate it on the statistic's distribution under H₀; the p-value is the tail area at least as extreme as observed; reject H₀ if p < α. Type I error = false positive (rate α); Type II = false negative (rate β); power = 1 − β. A 95% confidence interval is the set of effect sizes not rejected at α = 0.05.
- **Tools:** SciPy (`ttest_ind`, `chi2_contingency`, `mannwhitneyu`); statsmodels; pingouin; R (`t.test`); bootstrap resampling in NumPy.
- **Watch out:** The p-value is P(data this extreme | H₀), **not** P(H₀ is true). "95% CI" describes the procedure's long-run coverage, not a 95% probability for this one interval. Testing many hypotheses inflates false positives (apply Bonferroni or Benjamini–Hochberg).
- **Sources:** https://roadmap.sh/ai-data-scientist.json · https://www.statlearning.com/ (Multiple testing)

#### 2.13 `ab-testing` — A/B testing and experiment design
- **Paths:** ai-engineer, ml-engineer, data-scientist · **Priority:** core · **Stage:** `evaluate` / `deploy`
- **Mechanism:** Randomly assign units to control (A) or treatment (B), pre-register one primary metric, run to a pre-computed sample size, then test the difference. Sample size per arm for a difference in means: n ≈ 2(z₁₋α/₂ + z₁₋β)²σ²/δ², ≈ 16σ²/δ² for α = 0.05 and 80% power, where δ is the minimum detectable effect. Variance reduction (CUPED: subtract the part of the metric predicted by pre-experiment data) reaches the same power with fewer users.
- **Tools:** statsmodels (`stats.power`, `proportions_ztest`); GrowthBook; Statsig; Optimizely; Eppo; SciPy.
- **Watch out:** "Peeking" and stopping at the first p < 0.05 inflates the false-positive rate (use sequential tests or fix n). Check sample-ratio mismatch. Halving the detectable effect needs 4× the sample. Randomisation unit must match the analysis unit.
- **Sources:** https://roadmap.sh/ai-data-scientist.json (A/B testing, MDE, CUPED, ratio metrics) · https://docs.cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning (online validation via A/B)

---

### Track 3 — Classical machine learning (11)

#### 3.1 `linear-regression` — Linear regression
- **Paths:** ml-engineer, data-scientist · **Priority:** core · **Stage:** `train`
- **Mechanism:** Model ŷ = wᵀx + b. Loss: mean squared error (1/n)Σ(ŷᵢ − yᵢ)². Fit by the closed-form normal equations w = (XᵀX)⁻¹Xᵀy or by gradient descent. Evaluate with RMSE / MAE (in target units) and R² = 1 − SS_res/SS_tot. Animate: a line through a scatter, vertical residuals, and the squared-residual area shrinking as w and b move.
- **Tools:** scikit-learn (`LinearRegression`, `SGDRegressor`); statsmodels OLS (coefficients with standard errors and p-values); Spark MLlib; BigQuery ML; R `lm`.
- **Watch out:** "Linear" means linear in the parameters — polynomial features still give a linear regression. R² can be negative on held-out data. Squared loss makes the fit outlier-sensitive.
- **Sources:** https://developers.google.com/machine-learning/crash-course · https://cs229.stanford.edu/syllabus-autumn2018.html

#### 3.2 `gradient-descent` — Gradient descent
- **Paths:** ai-engineer, ml-engineer, data-scientist · **Priority:** core · **Stage:** `train`
- **Mechanism:** Start from initial parameters θ; repeat: compute the loss L(θ) and its gradient ∇L(θ); update θ ← θ − η∇L(θ). η is the learning rate: too small → slow; too large → oscillation or divergence. Batch GD uses all examples per step, stochastic GD one, mini-batch GD a small batch (noisy but cheap gradient estimate). Stop when the loss plateaus.
- **Tools:** PyTorch (`torch.optim.SGD`); TensorFlow/Keras optimizers; JAX + Optax; scikit-learn (`SGDClassifier`, `SGDRegressor`); TensorFlow Playground (interactive).
- **Watch out:** Convergence to the global minimum is guaranteed only for convex losses with a suitable step size (linear and logistic regression are convex; neural networks are not). The gradient points uphill — the minus sign matters.
- **Sources:** https://developers.google.com/machine-learning/crash-course · https://www.deeplearning.ai/courses/machine-learning-specialization/

#### 3.3 `logistic-regression` — Logistic regression
- **Paths:** ml-engineer, data-scientist · **Priority:** core · **Stage:** `train`
- **Mechanism:** Compute z = wᵀx + b, squash with the sigmoid σ(z) = 1/(1 + e⁻ᶻ) to get P(y = 1 | x). Loss: binary cross-entropy −[y log p + (1 − y) log(1 − p)]; its gradient with respect to w is (p − y)x, so gradient descent applies directly. The decision boundary p = 0.5 is the hyperplane wᵀx + b = 0. Multi-class: one z per class, then softmax.
- **Tools:** scikit-learn (`LogisticRegression`); statsmodels (`Logit`, odds ratios); Spark MLlib; PyTorch (`nn.Linear` + `BCEWithLogitsLoss`); Vowpal Wabbit.
- **Watch out:** Despite the name it is a *classifier*. It is linear in the log-odds: log(p/(1 − p)) = wᵀx + b. There is no closed-form solution. scikit-learn applies L2 regularisation by default (`C` = 1/λ).
- **Sources:** https://developers.google.com/machine-learning/crash-course · https://cs229.stanford.edu/syllabus-autumn2018.html

#### 3.4 `regularization-l1-l2` — L1 / L2 regularisation
- **Paths:** ml-engineer, data-scientist · **Priority:** core · **Stage:** `train`
- **Mechanism:** Add a penalty to the loss: L2 (ridge) λΣwⱼ² shrinks all weights smoothly toward zero; L1 (lasso) λΣ|wⱼ| drives some weights exactly to zero (feature selection). Geometric picture: loss contours meet the constraint region — a circle for L2, a diamond for L1 whose corners lie on the axes. Elastic net mixes both. λ is tuned by cross-validation.
- **Tools:** scikit-learn (`Ridge`, `Lasso`, `ElasticNet`, `LogisticRegression(penalty=…)`); glmnet (R); XGBoost (`reg_alpha` = L1, `reg_lambda` = L2); PyTorch (`weight_decay`); statsmodels.
- **Watch out:** Standardise features first, otherwise the penalty depends on units. In scikit-learn `C` is the *inverse* of λ. L2 penalty equals weight decay for plain SGD but not for Adam — hence AdamW.
- **Sources:** https://www.statlearning.com/ (Linear model selection and regularization) · https://roadmap.sh/machine-learning.json (Ridge, Lasso, ElasticNet)

#### 3.5 `knn` — k-nearest neighbours
- **Paths:** ai-engineer, ml-engineer, data-scientist · **Priority:** core · **Stage:** `train` / `retrieve`
- **Mechanism:** No training step — store all labelled points. To predict for a query: compute its distance to every stored point, take the k closest, return the majority class (or the mean for regression). Small k → jagged boundary (high variance); large k → smooth (high bias). Brute force costs O(N·d) per query; this is exactly the operation vector search accelerates.
- **Tools:** scikit-learn (`KNeighborsClassifier`, `NearestNeighbors` with KD-tree/ball-tree); FAISS; Annoy; ScaNN; hnswlib.
- **Watch out:** Features must be scaled. In high dimensions distances concentrate ("curse of dimensionality") and neighbours become less meaningful.
- **Sources:** https://roadmap.sh/machine-learning.json · https://www.statlearning.com/

#### 3.6 `decision-trees` — Decision trees
- **Paths:** ml-engineer, data-scientist · **Priority:** core · **Stage:** `train`
- **Mechanism:** Greedy recursive partitioning (CART): at a node, for every feature and candidate threshold compute the weighted impurity of the two children (classification: Gini = 1 − Σpₖ² or entropy; regression: variance); pick the split with the largest impurity reduction; recurse until a stopping rule (max depth, min samples, pure node). Prediction: route the sample from root to a leaf and return the leaf's majority class / mean.
- **Tools:** scikit-learn (`DecisionTreeClassifier`, `plot_tree`); R `rpart`; Spark MLlib; dtreeviz (visualisation); XGBoost / LightGBM (as base learners).
- **Watch out:** Fully grown trees overfit (limit depth or prune). Splits are axis-aligned. Greedy splitting is not globally optimal. Trees need no feature scaling.
- **Sources:** https://www.deeplearning.ai/courses/machine-learning-specialization/ · https://www.statlearning.com/ (Tree-based methods)

#### 3.7 `random-forest-bagging` — Bagging and random forests
- **Paths:** ml-engineer, data-scientist · **Priority:** core · **Stage:** `train`
- **Mechanism:** Bagging: draw B bootstrap samples (n rows with replacement), train one deep tree on each *independently*, then average (regression) or vote (classification) — averaging decorrelated high-variance models reduces variance. Random forest additionally samples a random subset of features at every split (≈√p for classification) to decorrelate the trees. Each tree's left-out rows give a free out-of-bag validation estimate.
- **Tools:** scikit-learn (`RandomForestClassifier`, `BaggingClassifier`, `ExtraTreesClassifier`); ranger (R); Spark MLlib; RAPIDS cuML (GPU); H2O.
- **Watch out:** A bootstrap sample contains ≈63.2% of the unique rows (1 − 1/e); ≈36.8% are out-of-bag. Adding more trees does not overfit, it only plateaus. Impurity-based feature importance is biased toward high-cardinality features (prefer permutation importance).
- **Sources:** https://course.fast.ai/ (Lesson 6) · https://cs229.stanford.edu/syllabus-autumn2018.html (Tree ensembles)

#### 3.8 `gradient-boosting` — Gradient boosting
- **Paths:** ml-engineer, data-scientist · **Priority:** core · **Stage:** `train`
- **Mechanism:** Build an additive model *sequentially*: start with a constant F₀; at step m compute the negative gradient of the loss with respect to the current predictions (for squared loss this is the residual y − F_{m−1}(x)); fit a shallow tree hₘ to it; update Fₘ = F_{m−1} + ν·hₘ with learning rate ν. Each tree corrects the errors of the ensemble so far, reducing bias. Regularise with ν, tree depth, row/column subsampling and early stopping.
- **Tools:** XGBoost (second-order gradients + explicit regularisation); LightGBM (histogram bins, leaf-wise growth); CatBoost (ordered boosting, native categoricals); scikit-learn (`HistGradientBoostingClassifier`); H2O.
- **Watch out:** Bagging = parallel, independent trees, reduces variance. Boosting = sequential, dependent trees, reduces bias — and unlike a random forest it *can* overfit with too many trees. Gradient-boosted trees remain the standard strong baseline for tabular data.
- **Sources:** https://roadmap.sh/machine-learning.json (Gradient Boosting Machines) · https://arxiv.org/abs/1603.02754

#### 3.9 `svm` — Support vector machines and the kernel trick
- **Paths:** ml-engineer, data-scientist · **Priority:** stretch · **Stage:** `train`
- **Mechanism:** Find the separating hyperplane w·x + b = 0 with the largest margin (width 2/‖w‖); only the points on the margin — the support vectors — determine it. Soft margin: minimise ½‖w‖² + C·Σ max(0, 1 − yᵢ(w·xᵢ + b)) (hinge loss), where C trades margin width against violations. Kernel trick: replace dot products by K(x, x′) (e.g. RBF exp(−γ‖x − x′‖²)) to obtain a non-linear boundary without computing the high-dimensional mapping.
- **Tools:** scikit-learn (`SVC` on libsvm, `LinearSVC` on liblinear); libsvm; RAPIDS cuML; ThunderSVM; scikit-learn `SGDClassifier(loss="hinge")`.
- **Watch out:** Kept as stretch: ISLR, CS229 and roadmap.sh all teach it, but in current practice gradient-boosted trees and neural networks have largely replaced it. Requires feature scaling; kernel SVM training scales roughly O(n²)–O(n³).
- **Sources:** https://www.statlearning.com/ (Support vector machines) · https://cs229.stanford.edu/syllabus-autumn2018.html

#### 3.10 `k-means` — k-means clustering
- **Paths:** ai-engineer, ml-engineer, data-scientist · **Priority:** core · **Stage:** `train` (unsupervised) / `ingest/index`
- **Mechanism:** Lloyd's algorithm: (1) initialise k centroids (k-means++ picks spread-out seeds); (2) assign each point to its nearest centroid; (3) move each centroid to the mean of its points; repeat 2–3 until assignments stop changing. Each step lowers the within-cluster sum of squared distances, so it always converges — to a local optimum. Choose k with the elbow plot or silhouette score.
- **Tools:** scikit-learn (`KMeans`, `MiniBatchKMeans`); FAISS (`Kmeans`, used to train IVF and PQ indexes); Spark MLlib; RAPIDS cuML; SciPy (`kmeans2`).
- **Watch out:** The result depends on initialisation (run several inits). Assumes roughly spherical, similar-sized clusters; needs scaled features; k is an input, not discovered. The same algorithm is the coarse quantiser of IVF vector indexes.
- **Sources:** https://www.deeplearning.ai/courses/machine-learning-specialization/ · https://cs229.stanford.edu/syllabus-autumn2018.html

#### 3.11 `pca` — Principal component analysis (with eigenvectors / SVD)
- **Paths:** ml-engineer, data-scientist · **Priority:** core · **Stage:** `features`
- **Mechanism:** Centre the data (subtract each column mean); compute the covariance matrix C = XᵀX/(n − 1); its eigenvectors are the principal components (orthogonal directions) and its eigenvalues are the variance captured along each; sort by eigenvalue, keep the top k and project X onto them. Equivalent and numerically preferred: SVD of centred X = UΣVᵀ — columns of V are the components, σᵢ²/(n − 1) the variances. Explained-variance ratio = λᵢ/Σλ.
- **Tools:** scikit-learn (`PCA`, `TruncatedSVD`, `IncrementalPCA`); NumPy (`np.linalg.svd`, `eigh`); RAPIDS cuML; Spark MLlib; umap-learn / openTSNE (non-linear alternatives for visualisation).
- **Watch out:** Must centre, and usually standardise, or the largest-unit feature dominates. PCA is linear and unsupervised: the highest-variance direction is not necessarily the most predictive. t-SNE/UMAP plots do not preserve global distances.
- **Sources:** https://www.deeplearning.ai/courses/machine-learning-specialization/ · https://roadmap.sh/machine-learning.json (PCA, SVD, eigenvalues)

---

### Track 4 — Deep learning (12)

#### 4.1 `neuron-perceptron` — The artificial neuron
- **Paths:** ai-engineer, ml-engineer, data-scientist · **Priority:** core · **Stage:** `train`
- **Mechanism:** Inputs x₁..xₙ are multiplied by weights w₁..wₙ and summed with a bias: z = w·x + b; an activation function gives the output a = f(z). With a step activation this is the perceptron, a linear classifier whose boundary is the hyperplane w·x + b = 0. A single neuron cannot represent XOR; a hidden layer can.
- **Tools:** PyTorch (`nn.Linear`); Keras (`Dense`); micrograd (`Neuron` class); TensorFlow Playground; scikit-learn (`Perceptron`).
- **Watch out:** A neuron with a sigmoid activation trained with cross-entropy *is* logistic regression. The biological analogy is loose; treat it as a parameterised function.
- **Sources:** https://developers.google.com/machine-learning/crash-course (Neural networks) · https://karpathy.ai/zero-to-hero.html

#### 4.2 `activation-functions` — Activation functions
- **Paths:** ai-engineer, ml-engineer, data-scientist · **Priority:** core · **Stage:** `train`
- **Mechanism:** A non-linear function applied element-wise after each linear layer. Sigmoid 1/(1 + e⁻ᶻ) → (0, 1); tanh → (−1, 1); ReLU max(0, z); GELU z·Φ(z) (smooth, used in BERT/GPT); SiLU/Swish z·σ(z). Softmax exp(zᵢ)/Σⱼexp(zⱼ) turns a vector of logits into a probability distribution at the output. Without a non-linearity any stack of linear layers equals a single linear layer.
- **Tools:** PyTorch (`torch.nn.functional`: `relu`, `gelu`, `silu`, `softmax`); Keras activations; JAX (`jax.nn`); ONNX operator set; TensorFlow Playground.
- **Watch out:** Sigmoid's derivative peaks at 0.25 and tanh saturates, so deep stacks shrink gradients; ReLU's derivative is 1 for z > 0 but a unit stuck at z < 0 gets zero gradient ("dying ReLU"). Softmax is an output normaliser, not a hidden-layer activation.
- **Sources:** https://developers.google.com/machine-learning/crash-course · https://karpathy.ai/zero-to-hero.html (makemore part 3)

#### 4.3 `forward-pass-mlp` — The forward pass through a multi-layer perceptron
- **Paths:** ai-engineer, ml-engineer, data-scientist · **Priority:** core · **Stage:** `train` / `deploy` (inference)
- **Mechanism:** Layer by layer: h₁ = f(W₁x + b₁), h₂ = f(W₂h₁ + b₂), …, output = W_L h_{L−1} + b_L (raw logits). Shapes: W_l is (units_out × units_in); a batch of B inputs is a (B × d) matrix processed with one matrix multiply per layer. Parameter count per layer = out×in + out. Input → hidden representations → logits → (softmax) → probabilities.
- **Tools:** PyTorch (`nn.Sequential`, `nn.Module.forward`); Keras (`Sequential`); JAX/Flax; ONNX Runtime (inference only); Netron (model graph viewer).
- **Watch out:** Inference = forward pass only (no gradients; `torch.no_grad()`). Most bugs are shape mismatches — track tensor shapes at every step.
- **Sources:** https://www.deeplearning.ai/courses/deep-learning-specialization/ · https://roadmap.sh/machine-learning.json (Forward propagation)

#### 4.4 `loss-functions` — Loss functions
- **Paths:** ai-engineer, ml-engineer, data-scientist · **Priority:** core · **Stage:** `train`
- **Mechanism:** A loss maps (prediction, target) to one scalar to minimise. Regression: MSE = mean (ŷ − y)²; MAE; Huber (quadratic near 0, linear in the tails). Binary classification: binary cross-entropy on σ(z). Multi-class: softmax then cross-entropy = −log p(correct class). Language models: mean cross-entropy over every next-token position.
- **Tools:** PyTorch (`nn.CrossEntropyLoss`, `nn.MSELoss`, `nn.BCEWithLogitsLoss`, `nn.HuberLoss`); Keras losses; Optax; scikit-learn (`log_loss`, `mean_squared_error`).
- **Watch out:** PyTorch's `CrossEntropyLoss` and `BCEWithLogitsLoss` take raw **logits** and apply (log-)softmax / sigmoid internally — applying softmax first is a common silent bug. The loss is what you optimise; the metric (accuracy, F1) is what you report; they often differ.
- **Sources:** https://roadmap.sh/machine-learning.json (Loss functions, log loss) · https://karpathy.ai/zero-to-hero.html

#### 4.5 `backpropagation` — Backpropagation
- **Paths:** ai-engineer, ml-engineer, data-scientist · **Priority:** core · **Stage:** `train`
- **Mechanism:** Reverse-mode automatic differentiation on the computation graph. Forward: compute and cache every intermediate value up to the loss. Backward: set dL/dL = 1, visit nodes in reverse topological order; each node multiplies the gradient arriving from its output by its local derivative and passes it to its inputs; where a value feeds several consumers the gradients add. Result: ∂L/∂θ for every parameter at roughly the cost of a few forward passes.
- **Tools:** PyTorch autograd (`loss.backward()`); JAX (`grad`, `vjp`); TensorFlow (`GradientTape`); micrograd; tinygrad.
- **Watch out:** Backprop computes gradients; the *optimizer* changes the weights — backprop ≠ gradient descent. In PyTorch gradients accumulate across calls, hence `optimizer.zero_grad()`. It is exact (to floating point), not a numerical approximation.
- **Sources:** https://karpathy.ai/zero-to-hero.html (micrograd; "backprop ninja") · https://web.stanford.edu/class/cs224n/

#### 4.6 `optimizers` — Optimizers: SGD, momentum, Adam, AdamW, schedules
- **Paths:** ml-engineer, data-scientist · **Priority:** core · **Stage:** `train`
- **Mechanism:** SGD: θ ← θ − ηg. Momentum: v ← βv + g; θ ← θ − ηv (accumulates a velocity, damps zig-zag). Adam: m ← β₁m + (1 − β₁)g; v ← β₂v + (1 − β₂)g²; bias-correct m̂ = m/(1 − β₁ᵗ), v̂ = v/(1 − β₂ᵗ); θ ← θ − η·m̂/(√v̂ + ε) — a per-parameter step size. Paper defaults: β₁ = 0.9, β₂ = 0.999, ε = 1e−8, η = 1e−3. Learning-rate schedule: linear warm-up then cosine/linear decay.
- **Tools:** PyTorch (`torch.optim.SGD`, `Adam`, `AdamW`, `lr_scheduler`); Optax; Keras optimizers; Hugging Face `get_cosine_schedule_with_warmup`; bitsandbytes 8-bit optimizers.
- **Watch out:** In Adam, an L2 penalty added to the gradient is rescaled by the adaptive denominator, so it is not true weight decay; AdamW applies decay directly to the weights and is the default for transformers. Bias correction matters only in the first steps (m and v start at 0).
- **Sources:** https://www.deeplearning.ai/courses/deep-learning-specialization/ (Optimization algorithms) · https://arxiv.org/abs/1412.6980

#### 4.7 `vanishing-gradients-init-residuals` — Vanishing/exploding gradients, initialisation and residual connections
- **Paths:** ai-engineer, ml-engineer · **Priority:** core · **Stage:** `train`
- **Mechanism:** The gradient reaching layer l is a product of the Jacobians of all later layers; factors consistently < 1 shrink it toward 0 (vanish), > 1 blow it up (explode). Fixes: (1) initialise weights so activation variance is preserved — Xavier/Glorot Var(w) = 2/(fan_in + fan_out) for tanh, He/Kaiming Var(w) = 2/fan_in for ReLU; (2) residual connection y = x + F(x), whose derivative is I + ∂F/∂x, giving gradients an identity path through any depth; (3) normalisation layers; (4) gradient-norm clipping against explosion.
- **Tools:** PyTorch (`torch.nn.init.kaiming_normal_`, `xavier_uniform_`, `clip_grad_norm_`); Keras initializers (`HeNormal`, `GlorotUniform`); torchvision ResNet; timm; Weights & Biases / TensorBoard (gradient histograms).
- **Watch out:** Residual connections are what make very deep networks trainable; every transformer block has two. Initialising all weights to the same value (e.g. zero) makes every unit in a layer learn the same thing (symmetry is never broken).
- **Sources:** https://karpathy.ai/zero-to-hero.html (makemore part 3) · https://course.fast.ai/ (Lessons 17–18: initialisation/normalisation, ResNets) · https://arxiv.org/abs/1512.03385

#### 4.8 `dropout-regularization` — Dropout and neural-network regularisation
- **Paths:** ml-engineer, data-scientist · **Priority:** core · **Stage:** `train`
- **Mechanism:** Training: each activation is zeroed independently with probability p and the survivors are scaled by 1/(1 − p) ("inverted dropout") so the expected activation is unchanged; a different random mask every step prevents units from co-adapting. Inference: dropout is off and nothing is rescaled. Companion techniques: weight decay, early stopping (keep the checkpoint with the best validation loss), data augmentation.
- **Tools:** PyTorch (`nn.Dropout`; `model.train()` / `model.eval()` switch it); Keras (`Dropout`, `EarlyStopping`); AdamW `weight_decay`; Albumentations / torchvision transforms (augmentation); PyTorch Lightning callbacks.
- **Watch out:** Modern frameworks scale at *training* time; the original paper instead scaled weights by the keep-probability at test time — both descriptions circulate. Forgetting `model.eval()` leaves dropout active in production. Large-scale LLM pretraining often uses little or no dropout.
- **Sources:** https://www.deeplearning.ai/courses/deep-learning-specialization/ (Regularization) · https://jmlr.org/papers/v15/srivastava14a.html

#### 4.9 `normalization-layers` — Batch norm, layer norm, RMSNorm
- **Paths:** ai-engineer, ml-engineer · **Priority:** core · **Stage:** `train`
- **Mechanism:** BatchNorm: for each feature/channel compute mean and variance *across the mini-batch*, normalise x̂ = (x − μ_B)/√(σ_B² + ε), then apply learned scale and shift y = γx̂ + β; at inference use running averages collected during training. LayerNorm: the same formula but statistics are taken *across the features of one sample*, so it is independent of batch size and identical in train and inference — the choice for transformers. RMSNorm (LLaMA-family) divides by the root-mean-square only, no mean subtraction.
- **Tools:** PyTorch (`nn.BatchNorm2d`, `nn.LayerNorm`, `nn.GroupNorm`, `nn.RMSNorm`); Keras (`BatchNormalization`, `LayerNormalization`); Flax; timm.
- **Watch out:** BatchNorm behaves differently in train vs eval mode and degrades with tiny batches. The original "reduces internal covariate shift" explanation is disputed; later work attributes the benefit to a smoother loss landscape (arXiv 1805.11604).
- **Sources:** https://karpathy.ai/zero-to-hero.html (BatchNorm lecture) · https://arxiv.org/abs/1607.06450

#### 4.10 `convolution-cnn` — Convolution and CNNs
- **Paths:** ml-engineer, data-scientist · **Priority:** core · **Stage:** `train`
- **Mechanism:** Slide a small k×k kernel across the image; at each position take the dot product of the kernel with the patch under it → one number of the output feature map. Output size per dimension = ⌊(n + 2p − k)/s⌋ + 1 (n input, p padding, s stride). The same weights are reused at every position (parameter sharing → translation equivariance). A CNN stacks conv → non-linearity → pooling/stride so later layers see larger receptive fields; a classifier head sits on top.
- **Tools:** PyTorch (`nn.Conv2d`, `nn.MaxPool2d`); Keras (`Conv2D`); torchvision models; timm; OpenCV (`filter2D` for hand-made kernels).
- **Watch out:** Deep-learning "convolution" is implemented as cross-correlation (the kernel is not flipped). A conv layer has (k·k·C_in + 1)·C_out parameters regardless of image size. Vision transformers now match or beat CNNs at scale, but convolution remains the cleanest way to teach weight sharing.
- **Sources:** https://www.deeplearning.ai/courses/deep-learning-specialization/ (Course 4) · https://roadmap.sh/machine-learning.json (Convolution, padding, strides, pooling)

#### 4.11 `rnn-lstm` — Recurrent networks and LSTM
- **Paths:** ml-engineer, data-scientist · **Priority:** core (as the motivation for attention) · **Stage:** `train`
- **Mechanism:** Process a sequence one step at a time, carrying a hidden state: hₜ = tanh(W_h hₜ₋₁ + W_x xₜ + b), with the same weights at every step. Training unrolls the loop and backpropagates through time, multiplying by W_h repeatedly → gradients vanish/explode over long spans. LSTM adds a cell state cₜ = fₜ⊙cₜ₋₁ + iₜ⊙gₜ controlled by forget, input and output gates so information can persist. Steps are inherently sequential.
- **Tools:** PyTorch (`nn.RNN`, `nn.LSTM`, `nn.GRU`); Keras (`LSTM`, `GRU`); cuDNN (GPU kernels); statsforecast / GluonTS (RNN forecasters).
- **Watch out:** Two weaknesses motivate the transformer: no parallelism across time steps, and a fixed-size state as the only channel for long-range information. RNNs are now niche (streaming, tiny devices, some time-series).
- **Sources:** https://web.stanford.edu/class/cs224n/ (Language models and RNNs) · https://www.deeplearning.ai/courses/deep-learning-specialization/ (Sequence models)

#### 4.12 `word-embeddings` — Learned embeddings (word2vec)
- **Paths:** ai-engineer, ml-engineer, data-scientist · **Priority:** core · **Stage:** `train` / `features`
- **Mechanism:** An embedding is a trainable lookup table E (vocabulary size × d): the id of a word/token/category selects one row. word2vec skip-gram with negative sampling: for each (centre word, nearby context word) pair, raise σ(u_context · v_centre) and lower it for a few randomly sampled "negative" words; after training, words used in similar contexts have nearby vectors and some relations appear as consistent offsets (king − man + woman ≈ queen).
- **Tools:** gensim (`Word2Vec`); GloVe (pretrained vectors); fastText (sub-word vectors); PyTorch `nn.Embedding`; TensorFlow Embedding Projector.
- **Watch out:** The analogy result is approximate and standard evaluation excludes the three query words from the candidates. Static embeddings give one vector per word regardless of context ("bank"); transformers produce contextual vectors. An embedding layer is mathematically a one-hot vector times a matrix.
- **Sources:** https://web.stanford.edu/class/cs224n/ (Word vectors) · https://developers.google.com/machine-learning/crash-course (Embeddings) · https://arxiv.org/abs/1301.3781

---

### Track 5 — Transformers and LLM internals (14)

#### 5.1 `tokenization-bpe` — Tokenisation with byte-pair encoding
- **Paths:** ai-engineer, fde, ml-engineer, data-scientist · **Priority:** core · **Stage:** `assemble-context` → `generate` (first and last step of every LLM call)
- **Mechanism:** Training the tokenizer: start from a base vocabulary (the 256 byte values); count every adjacent pair of symbols in the corpus; merge the most frequent pair into a new symbol; repeat until the target vocabulary size. Encoding: convert text to bytes and apply the learned merges in the order they were learned → a list of integer token ids. Decoding: map ids back to bytes and concatenate.
- **Tools:** tiktoken (OpenAI BPE encodings); Hugging Face `tokenizers` (BPE, WordPiece, Unigram); SentencePiece; minbpe (Karpathy's teaching implementation); provider token-counting endpoints.
- **Watch out:** GPT-2's vocabulary is 50,257 = 256 byte tokens + 50,000 merges + 1 special `<|endoftext|>`. "1 token ≈ 4 characters ≈ ¾ of a word" is an English-only rule of thumb. Tokens are neither words nor characters — this is why LLMs miscount letters. Different models have different tokenizers, so token counts are not comparable across providers. BERT uses WordPiece, T5 uses Unigram (SentencePiece), not BPE.
- **Sources:** https://karpathy.ai/zero-to-hero.html ("Let's build the GPT Tokenizer") · https://raw.githubusercontent.com/huggingface/course/main/chapters/en/_toctree.yml (Ch. 6)

#### 5.2 `token-positional-embeddings` — Token embeddings and positional encoding
- **Paths:** ai-engineer, ml-engineer · **Priority:** core · **Stage:** `generate`
- **Mechanism:** Each token id selects a row of the embedding matrix (vocab × d_model). Self-attention alone is order-blind, so position is injected: (a) sinusoidal — PE(pos, 2i) = sin(pos/10000^(2i/d)), PE(pos, 2i+1) = cos(same), added to the embedding (original Transformer); (b) learned absolute position vectors (GPT-2, BERT); (c) rotary (RoPE) — rotate each pair of query/key dimensions by an angle proportional to position so the attention score depends on the relative offset (most current LLMs).
- **Tools:** PyTorch `nn.Embedding`; Hugging Face Transformers model code; nanoGPT; `rotary-embedding-torch`; x-transformers.
- **Watch out:** RoPE is applied to queries and keys inside attention, not added to the input embeddings. The output "unembedding" matrix that produces logits is often weight-tied to the input embedding.
- **Sources:** https://arxiv.org/abs/1706.03762 (§3.5) · https://cs336.stanford.edu/spring2025/ (Architectures, hyperparameters) · https://arxiv.org/abs/2104.09864

#### 5.3 `self-attention` — Scaled dot-product self-attention
- **Paths:** ai-engineer, fde, ml-engineer, data-scientist · **Priority:** core · **Stage:** `generate`
- **Mechanism:** For a sequence of n token vectors X: compute queries Q = XW_Q, keys K = XW_K, values V = XW_V. Scores = QKᵀ/√d_k (an n×n matrix: how much token i should read from token j). In a decoder, set scores for j > i to −∞ (causal mask). Softmax each row → attention weights summing to 1. Output = weights · V: each token's new vector is a weighted average of all value vectors. Attention(Q, K, V) = softmax(QKᵀ/√d_k)V.
- **Tools:** PyTorch (`F.scaled_dot_product_attention`, `nn.MultiheadAttention`); FlashAttention (memory-efficient exact kernel); xFormers; BertViz (attention visualiser); TransformerLens.
- **Watch out:** Dividing by √d_k keeps dot products from growing with dimension and saturating the softmax. Cost is O(n²) in sequence length. Q/K/V are three learned projections of the *same* input in self-attention. Attention weights are not a reliable explanation of model behaviour.
- **Sources:** https://arxiv.org/abs/1706.03762 (§3.2.1) · https://karpathy.ai/zero-to-hero.html ("Let's build GPT")

#### 5.4 `multi-head-attention` — Multi-head attention
- **Paths:** ai-engineer, ml-engineer · **Priority:** core · **Stage:** `generate`
- **Mechanism:** Run h attention operations in parallel, each with its own W_Q, W_K, W_V projecting to d_k = d_model/h dimensions; concatenate the h outputs (back to d_model) and apply an output projection W_O. Each head can specialise in a different relation (syntax, coreference, position). Original configuration: d_model = 512, h = 8, d_k = 64.
- **Tools:** PyTorch `nn.MultiheadAttention`; Hugging Face Transformers; nanoGPT (`CausalSelfAttention`); BertViz (per-head views); TransformerLens (head ablation).
- **Watch out:** Because each head works in d_model/h dimensions, total compute is about the same as one full-width head — multi-head is not h× more expensive. Grouped-query / multi-query attention share key/value heads to shrink the KV cache in modern LLMs.
- **Sources:** https://arxiv.org/abs/1706.03762 (§3.2.2) · https://roadmap.sh/machine-learning.json (Multi-head attention)

#### 5.5 `transformer-block` — The transformer block
- **Paths:** ai-engineer, ml-engineer · **Priority:** core · **Stage:** `generate`
- **Mechanism:** One block = two sub-layers, each wrapped in a residual connection. Pre-norm form used by GPT-style models: x ← x + Attention(Norm(x)); x ← x + MLP(Norm(x)). The MLP acts on each position independently: expand to ≈4·d_model, non-linearity (GELU/SiLU), project back. Stack N blocks; apply a final norm; multiply by the unembedding matrix → one logit per vocabulary entry at every position. The running sum x is the "residual stream".
- **Tools:** nanoGPT; Hugging Face Transformers; PyTorch (`nn.TransformerEncoderLayer`, `norm_first=True`); TransformerLens; KerasHub.
- **Watch out:** The 2017 paper used *post*-norm (normalise after the residual add), 6 encoder + 6 decoder layers, d_ff = 2048; GPT-2 and later models use *pre*-norm, which trains more stably at depth. Attention moves information between positions; the MLP transforms it within a position.
- **Sources:** https://arxiv.org/abs/1706.03762 · https://karpathy.ai/zero-to-hero.html ("Let's build GPT") · https://cs336.stanford.edu/spring2025/ (Assignment 1)

#### 5.6 `encoder-decoder-variants` — Encoder-only, decoder-only, encoder–decoder
- **Paths:** ai-engineer, ml-engineer, data-scientist · **Priority:** core · **Stage:** `generate` / `retrieve`
- **Mechanism:** Encoder-only (BERT family): bidirectional attention, every token sees all others; pretrained by masked-language modelling (predict hidden tokens); outputs one contextual vector per token → classification, embeddings, rerankers. Decoder-only (GPT family): causal mask, each token sees only the past; pretrained by next-token prediction → text generation. Encoder–decoder (original Transformer, T5, BART): the decoder also cross-attends to encoder outputs → translation, summarisation, speech recognition.
- **Tools:** BERT / ModernBERT (encoders); GPT / Llama / Mistral (decoders); T5 / BART / Whisper (encoder–decoder); Hugging Face `AutoModel*` classes; sentence-transformers.
- **Watch out:** Chat LLMs are decoder-only. Most embedding models are encoders (or decoders adapted with pooling), a different model from the generator. BERT's masking recipe: 15% of tokens selected; of those 80% → `[MASK]`, 10% random token, 10% unchanged.
- **Sources:** https://huggingface.co/learn/llm-course/chapter1/4 · https://arxiv.org/abs/1810.04805

#### 5.7 `autoregressive-generation` — Autoregressive generation
- **Paths:** ai-engineer, fde, ml-engineer, data-scientist · **Priority:** core · **Stage:** `generate`
- **Mechanism:** Loop: feed the token sequence through the model → take the logits at the last position → convert to probabilities → choose one token → append it → repeat, until an end-of-sequence token, a stop sequence, or the max-token limit. Training is different: the whole sequence is processed once with a causal mask and every position predicts its next token in parallel ("teacher forcing"), loss = mean cross-entropy.
- **Tools:** Hugging Face `model.generate()`; llama.cpp; vLLM; provider APIs (Anthropic Messages, OpenAI Responses) with streaming over server-sent events; nanoGPT `generate`.
- **Watch out:** The model has no state between API calls — the entire conversation is re-sent and re-read every turn. "Reasoning/thinking" output is also ordinary generated tokens produced before the final answer (and billed as output). Output tokens are produced one at a time, so long outputs dominate latency.
- **Sources:** https://developers.google.com/machine-learning/crash-course (Intro to LLMs) · https://roadmap.sh/ai-agents.json (Streamed vs unstreamed, stopping criteria, max length)

#### 5.8 `sampling-strategies` — Sampling: temperature, top-k, top-p
- **Paths:** ai-engineer, fde, ml-engineer · **Priority:** core · **Stage:** `generate`
- **Mechanism:** Start from logits z over the vocabulary. Temperature: pᵢ = softmax(zᵢ/T) — T < 1 sharpens, T > 1 flattens, T → 0 approaches greedy argmax. Top-k: keep the k most probable tokens, renormalise. Top-p (nucleus): sort by probability, keep the smallest set whose cumulative probability ≥ p, renormalise. Then draw one token at random from what remains. Repetition / frequency / presence penalties lower logits of already-used tokens.
- **Tools:** Hugging Face `generate` (`temperature`, `top_k`, `top_p`, logits processors); llama.cpp sampler chain; vLLM `SamplingParams`; Ollama; provider API parameters.
- **Watch out:** Temperature rescales logits; it is not a "creativity" setting and does not make answers more correct. T = 0 is not guaranteed bit-identical across calls on hosted APIs. The order in which filters are applied is implementation-specific. Some newer reasoning models fix or ignore sampling parameters.
- **Sources:** https://raw.githubusercontent.com/chiphuyen/aie-book/main/ToC.md (Ch. 2 "Sampling") · https://roadmap.sh/ai-engineer.json (Sampling parameters, temperature, top-k, top-p) · https://arxiv.org/abs/1904.09751

#### 5.9 `context-window-kv-cache` — Context window and the KV cache
- **Paths:** ai-engineer, fde, ml-engineer · **Priority:** core · **Stage:** `generate`
- **Mechanism:** Context window = the maximum number of tokens (prompt + generated output) the model can attend over. During generation, under a causal mask the keys and values of earlier tokens never change, so every layer stores them; each new token computes only its own query/key/value and attends to the cache → per-token work drops from re-processing the whole prefix to one row of attention. Two phases: prefill (process the prompt in parallel, fill the cache — sets time-to-first-token) and decode (one token per step — sets tokens/second).
- **Tools:** Hugging Face (`use_cache`, `past_key_values`); llama.cpp; vLLM (PagedAttention allocates the cache in blocks); Text Generation Inference; TensorRT-LLM.
- **Watch out:** KV-cache memory grows linearly with sequence length: ≈ 2 × layers × KV-heads × head-dim × tokens × bytes per value, per sequence — often the limit on concurrency. The context window is shared by input *and* output. A bigger window is not better recall: accuracy degrades as context fills ("context rot"). Provider "prompt caching" is this cache persisted across requests.
- **Sources:** https://cs336.stanford.edu/spring2025/ (Inference lecture) · https://developers.openai.com/api/docs/guides/prompt-caching (cache stores key-value tensors) · https://arxiv.org/abs/2309.06180

#### 5.10 `pretraining-to-posttraining` — Pretraining → supervised fine-tuning → preference alignment
- **Paths:** ai-engineer, fde, ml-engineer · **Priority:** core · **Stage:** `train`
- **Mechanism:** (1) Pretraining: self-supervised next-token prediction over a very large text corpus → a base model that continues text. (2) Supervised fine-tuning (SFT): continue training on (instruction, response) conversations rendered through a chat template → an assistant that follows the turn format. (3) Preference alignment: RLHF — collect human rankings of outputs, train a reward model, optimise the LLM against it with PPO; or DPO — a direct loss on (preferred, rejected) pairs with no separate reward model. Reasoning models add RL on verifiable tasks.
- **Tools:** Hugging Face TRL (`SFTTrainer`, `DPOTrainer`, GRPO); Unsloth; Axolotl; torchtune; provider fine-tuning APIs; Argilla (preference-data annotation).
- **Watch out:** All three stages change weights; prompting and RAG do not. A deployed model does not learn from individual conversations at inference time. "Alignment" in course syllabi (CS336, CS224N "post-training") means SFT/RLHF/DPO, distinct from the broader AI-safety usage.
- **Sources:** https://web.stanford.edu/class/cs224n/ (Pretraining; Post-training: RLHF, SFT, DPO) · https://cs336.stanford.edu/spring2025/ (Alignment lectures) · https://raw.githubusercontent.com/huggingface/course/main/chapters/en/_toctree.yml (Ch. 11–12)

#### 5.11 `lora-peft` — LoRA and parameter-efficient fine-tuning
- **Paths:** ai-engineer, ml-engineer · **Priority:** core · **Stage:** `train`
- **Mechanism:** Freeze the pretrained weight W₀ (d×k). Learn a low-rank update ΔW = BA with B (d×r) and A (r×k), r ≪ min(d, k); forward pass h = W₀x + (α/r)·BAx. A is initialised randomly and B to zero, so training starts exactly at the pretrained model. Trainable parameters per matrix: r(d + k) instead of d·k (d = k = 4096, r = 8 → 65,536 vs 16.8 M ≈ 0.39%). After training BA can be merged into W₀, adding no inference latency. QLoRA trains the adapters on a 4-bit-quantised frozen base.
- **Tools:** Hugging Face PEFT; Unsloth; bitsandbytes (4-bit loading for QLoRA); Axolotl; MLX-LM (Apple silicon); LLaMA-Factory.
- **Watch out:** The paper's "10,000× fewer trainable parameters, 3× less GPU memory" figures are for GPT-3 175B with a specific configuration — not general constants. Unmerged adapters let one base model serve many tasks by swapping small files. Rank r and which matrices are adapted are hyperparameters.
- **Sources:** https://arxiv.org/abs/2106.09685 · https://raw.githubusercontent.com/huggingface/course/main/chapters/en/_toctree.yml (Ch. 11 LoRA) · https://web.stanford.edu/class/cs224n/ (Efficient adaptation: PEFT)

#### 5.12 `quantization` — Quantisation
- **Paths:** ai-engineer, fde, ml-engineer · **Priority:** core · **Stage:** `deploy`
- **Mechanism:** Store weights with fewer bits. Uniform affine quantisation of a tensor: scale s = (max − min)/(2ᵇ − 1), zero-point z; q = round(x/s) + z (clamped to the integer range); dequantise x̂ = s(q − z). Rounding error is at most s/2 per weight. Post-training quantisation converts a trained model (optionally with calibration data); quantisation-aware training simulates rounding during training. Memory ≈ parameters × bits / 8.
- **Tools:** llama.cpp / GGUF (k-quant formats); bitsandbytes (8-bit, 4-bit NF4); GPTQ / AWQ (calibration-based, e.g. via `llm-compressor`); ONNX Runtime quantisation; TensorRT; PyTorch quantisation APIs.
- **Watch out:** 16-bit → 4-bit is 4× smaller (32-bit → 4-bit is 8×). A 7B-parameter model at 4 bits is ≈3.5 GB of weights before overhead; real "Q4" files are larger because they mix precisions. Quality loss is usually small at 8-bit and grows quickly below 4-bit. Quantisation reduces memory and often latency, not the number of parameters. Related but different: distillation (train a smaller student) and pruning (remove weights).
- **Sources:** https://raw.githubusercontent.com/chiphuyen/aie-book/main/ToC.md (Ch. 7 "Memory bottlenecks", Ch. 9 "Inference optimization") · https://arxiv.org/abs/2305.14314

#### 5.13 `multimodal-models` — Multimodal models: ViT, CLIP, vision-language models
- **Paths:** ai-engineer, ml-engineer · **Priority:** stretch · **Stage:** `generate`
- **Mechanism:** Vision transformer: cut the image into fixed patches (e.g. 16×16 pixels), linearly project each patch to a vector, add position embeddings, run a transformer. CLIP: train an image encoder and a text encoder so that matching (image, caption) pairs have high cosine similarity and mismatched pairs in the batch low (contrastive loss) → a shared embedding space. Vision-language model: vision encoder → projection layer → "image tokens" inserted into the LLM's input sequence, after which generation is the usual next-token loop. Speech recognition (Whisper): encoder–decoder over a log-mel spectrogram.
- **Tools:** open_clip / SigLIP; LLaVA; Whisper; Hugging Face Transformers; vision inputs of the Claude, GPT and Gemini APIs.
- **Watch out:** Images consume context-window tokens (count depends on resolution). CLIP embeds images and text for *retrieval/classification*; it does not generate.
- **Sources:** https://roadmap.sh/ai-engineer.json (Multimodal AI section) · https://web.stanford.edu/class/cs224n/ (Multimodality lecture) · https://arxiv.org/abs/2103.00020

#### 5.14 `diffusion` — Diffusion models
- **Paths:** ai-engineer, ml-engineer · **Priority:** stretch · **Stage:** `train` / `generate`
- **Mechanism:** Forward process: progressively add Gaussian noise to a training image; in closed form xₜ = √ᾱₜ·x₀ + √(1 − ᾱₜ)·ε. Training: a network ε_θ(xₜ, t, condition) is trained with MSE to predict the noise ε that was added. Sampling: start from pure noise and repeatedly subtract the predicted noise over many steps. Latent diffusion runs this in a VAE's compressed latent space and injects the text prompt through cross-attention; classifier-free guidance extrapolates ε = ε_uncond + s·(ε_cond − ε_uncond).
- **Tools:** Hugging Face Diffusers; Stable Diffusion / SDXL; FLUX; ComfyUI; k-diffusion samplers.
- **Watch out:** The network predicts noise (or a velocity), not the image directly. DDPM used 1,000 steps; DDIM and later samplers need tens. Stable Diffusion v1 maps a 512×512×3 image to a 64×64×4 latent. Newer systems replace the U-Net with a diffusion transformer and/or flow matching. Diffusion is a different generative mechanism from autoregressive token prediction.
- **Sources:** https://course.fast.ai/ (Part 2: DDPM, DDIM, latent diffusion) · https://arxiv.org/abs/2006.11239 · https://arxiv.org/abs/2112.10752

---

### Track 6 — AI engineering (18)

#### 6.1 `prompt-anatomy` — Prompt anatomy: roles, chat templates, few-shot, chain-of-thought
- **Paths:** ai-engineer, fde, ml-engineer, data-scientist · **Priority:** core · **Stage:** `assemble-context`
- **Mechanism:** A request is a list of messages with roles (system/developer instructions, user, assistant, tool results). The chat template serialises that list into one token sequence with special delimiter tokens; the model then simply continues the sequence. Useful components, in order: role and task instructions, context/documents, examples (zero-shot = none, few-shot = a few input→output pairs), the actual input, the required output format. Chain-of-thought asks for intermediate reasoning before the answer; delimiters/XML tags separate instructions from data.
- **Tools:** Anthropic Messages API; OpenAI Responses / Chat Completions API; Hugging Face chat templates (`tokenizer.apply_chat_template`, Jinja); promptfoo (prompt test matrices); DSPy (programmatic prompt optimisation); LangChain prompt templates.
- **Watch out:** The model is stateless: "memory" of a chat is the application re-sending the history. A system prompt is strong guidance, not an enforced security boundary. Few-shot examples bias format and content strongly — the model copies their patterns. Reasoning models already think internally; adding "think step by step" may not help.
- **Sources:** https://roadmap.sh/prompt-engineering.json · https://huggingface.co/learn/agents-course/unit0/introduction (messages, special tokens, chat templates) · https://raw.githubusercontent.com/chiphuyen/aie-book/main/ToC.md (Ch. 5)

#### 6.2 `structured-output` — Structured output and constrained decoding
- **Paths:** ai-engineer, fde, data-scientist · **Priority:** core · **Stage:** `generate` → `guard`
- **Mechanism:** The JSON Schema is compiled into a grammar (a state machine over tokens). At every decoding step the sampler masks out (logit = −∞) all tokens that would make the output invalid for the current grammar state, then samples from the remainder; the result is guaranteed to parse and to match the schema. Weaker alternatives: JSON mode (valid JSON, no schema guarantee) and prompt-then-validate with retries.
- **Tools:** OpenAI Structured Outputs (`json_schema`, `strict: true`); Anthropic structured outputs (`output_config.format`, `strict: true` on tools); Outlines; llama.cpp GBNF grammars; Instructor + Pydantic (validate/retry layer); XGrammar.
- **Watch out:** The guarantee covers *shape*, not truth — values can still be wrong. Output cut off by the max-token limit, or a refusal, may not match the schema: check the stop reason. Only a subset of JSON Schema is supported (OpenAI strict mode requires `additionalProperties: false` and every field in `required`; Anthropic rejects e.g. numeric `minimum`/`maximum` and recursive schemas). The first request with a new schema is slower while the grammar compiles (Anthropic caches it for 24 h).
- **Sources:** https://platform.claude.com/docs/en/build-with-claude/structured-outputs · https://developers.openai.com/api/docs/guides/structured-outputs

#### 6.3 `tool-calling` — Tool / function calling
- **Paths:** ai-engineer, fde · **Priority:** core · **Stage:** `act`
- **Mechanism:** (1) The application sends the conversation plus tool definitions (name, natural-language description, JSON Schema of arguments). (2) The model replies with a structured call — tool name + JSON arguments + a call id — instead of final text (Anthropic: `stop_reason: "tool_use"` with a `tool_use` block). (3) The application executes the function. (4) It sends the result back tagged with the same id (`tool_result` / `function_call_output`). (5) The model continues: another call or the final answer.
- **Tools:** Anthropic tool use; OpenAI function calling; Gemini function calling; Vercel AI SDK; Pydantic AI; LangChain tools.
- **Watch out:** The model never executes anything — it only emits a request; your code decides whether and how to run it. Tool definitions are part of the prompt and cost input tokens on every request. Models may emit several calls in one turn (parallel tool calls). `tool_choice` can force, restrict or forbid calls. The description is the main thing the model uses to choose a tool — write it like documentation.
- **Sources:** https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview · https://developers.openai.com/api/docs/guides/function-calling

#### 6.4 `embeddings-semantic-search` — Text embeddings and semantic search
- **Paths:** ai-engineer, fde, ml-engineer, data-scientist · **Priority:** core · **Stage:** `ingest/index` + `retrieve`
- **Mechanism:** An embedding model (a transformer encoder followed by pooling — mean of token vectors or the first-token vector) maps a text of any length to one fixed-size vector (commonly 384–3,072 dimensions). It is trained contrastively: pull (query, relevant passage) pairs together, push other passages in the batch apart. Search: embed all documents once and store the vectors; at query time embed the query, score it against stored vectors by cosine similarity, return the top-k.
- **Tools:** sentence-transformers; BGE / E5 (open-weight models); OpenAI `text-embedding-3`; Cohere Embed; Voyage AI; Gemini embeddings.
- **Watch out:** Query and documents must be embedded with the same model (and the model's query/document prefixes if it defines them); changing model means re-embedding everything. An embedding model is not the chat LLM. Similar ≠ relevant: embeddings miss exact identifiers, numbers and negation — the reason for hybrid search.
- **Sources:** https://roadmap.sh/ai-engineer.json (Embeddings, semantic search) · https://raw.githubusercontent.com/huggingface/course/main/chapters/en/_toctree.yml (Ch. 5 "Semantic search with FAISS")

#### 6.5 `chunking` — Chunking documents
- **Paths:** ai-engineer, fde · **Priority:** core · **Stage:** `ingest/index`
- **Mechanism:** Parse each document to text, then split it into retrieval units. Fixed-size: every N tokens with an overlap of M tokens. Recursive: split on the largest separator that keeps pieces under the limit (heading → paragraph → sentence). Structure-aware: follow headings, tables, code blocks. Semantic: start a new chunk where the embedding similarity between adjacent sentences drops. Each chunk keeps metadata (source, section, page, permissions). Contextual retrieval prepends a short generated description of where the chunk sits in its document before embedding.
- **Tools:** LangChain text splitters; LlamaIndex node parsers; Unstructured; Docling; Chonkie.
- **Watch out:** There is no universally best size — it is a parameter to tune against retrieval metrics. Small chunks match precisely but lose surrounding context; large chunks dilute the embedding and waste context. Parsing quality (PDF tables, scans) usually limits RAG more than the splitter does. Anthropic describes chunks of "a few hundred tokens" and 50–100 tokens of added context.
- **Sources:** https://www.anthropic.com/news/contextual-retrieval · https://roadmap.sh/ai-engineer.json (Chunking)

#### 6.6 `vector-indexes-ann` — Vector indexes: HNSW, IVF, product quantisation
- **Paths:** ai-engineer, fde, ml-engineer · **Priority:** core · **Stage:** `ingest/index` + `retrieve`
- **Mechanism:** Exact search compares the query with all N vectors, O(N·d). Approximate nearest-neighbour indexes trade a little recall for large speed-ups. HNSW: a layered proximity graph; each vector is inserted up to a randomly drawn top layer (exponentially fewer nodes per layer) and linked to its M nearest neighbours; search enters at the top layer, greedily hops to the neighbour closest to the query, drops a layer, and at layer 0 runs a best-first search with candidate list size `ef`. IVF: k-means the vectors into `nlist` cells; at query time scan only the `nprobe` cells with the nearest centroids. Product quantisation: split each vector into m sub-vectors and replace each by the id of its nearest codebook centroid (typically 256 → 1 byte each).
- **Tools:** FAISS; hnswlib; pgvector (HNSW and IVFFlat in Postgres); Qdrant; Milvus; Weaviate; LanceDB; Pinecone (managed).
- **Watch out:** "Approximate" means results can miss true neighbours — measure recall@k against exact search. HNSW is fast but memory-hungry and slower to build; IVF/PQ are smaller but lower recall. A vector database = ANN index + storage + metadata filtering + updates; for modest corpora a Postgres extension or brute force is enough.
- **Sources:** https://arxiv.org/abs/1603.09320 · https://roadmap.sh/ai-engineer.json (Vector databases, indexing embeddings, similarity search) · https://fullstackdeeplearning.com/llm-bootcamp/spring-2023/ (Augmented language models)

#### 6.7 `rag-pipeline` — Retrieval-augmented generation end to end
- **Paths:** ai-engineer, fde, ml-engineer, data-scientist · **Priority:** core · **Stage:** whole LLM-app pipeline (`ingest/index → retrieve → assemble-context → generate`)
- **Mechanism:** Offline indexing: load documents → parse → chunk → embed → store vectors + text + metadata. Online: user question → (optional query rewrite) → embed → retrieve top-k chunks → (optional rerank) → build a prompt containing instructions, the retrieved chunks and the question → LLM generates an answer grounded in, and citing, those chunks. The model's weights are unchanged; knowledge arrives through the context window.
- **Tools:** LlamaIndex; LangChain; Haystack; RAGFlow; provider SDK + pgvector (no framework); managed file-search / knowledge-base tools from model providers.
- **Watch out:** RAG reduces hallucination but does not eliminate it — the model can ignore or misread context. Most RAG failures are retrieval failures: evaluate the retriever separately. The 2020 paper that coined "RAG" trained retriever and generator jointly; today's usage means composing frozen components at inference time. Retrieval must respect the asking user's document permissions.
- **Sources:** https://roadmap.sh/ai-engineer.json (RAG section) · https://raw.githubusercontent.com/chiphuyen/aie-book/main/ToC.md (Ch. 6) · https://arxiv.org/abs/2005.11401

#### 6.8 `hybrid-search-reranking` — Hybrid search and reranking
- **Paths:** ai-engineer, fde · **Priority:** core · **Stage:** `retrieve`
- **Mechanism:** Run two retrievers in parallel: lexical BM25 (scores term overlap using term frequency with saturation, inverse document frequency and length normalisation) and dense vector search. Merge the two ranked lists with reciprocal rank fusion: score(d) = Σ over lists 1/(k + rank(d)), k commonly 60. Then a cross-encoder reranker reads each (query, candidate) pair *together* and outputs a relevance score; keep the best few for the prompt.
- **Tools:** Elasticsearch / OpenSearch (BM25 + kNN + RRF); Qdrant and Weaviate hybrid queries; Vespa; Cohere Rerank; BGE-reranker (open weights); `rank_bm25` (Python).
- **Watch out:** Bi-encoder (embed separately, compare vectors) is fast but coarse; cross-encoder is accurate but needs one model call per candidate — hence retrieve many, rerank few. Anthropic's published measurement (top-20 retrieval failure rate, baseline 5.7%): contextual embeddings −35% (→3.7%), plus contextual BM25 −49% (→2.9%), plus reranking −67% (→1.9%), reranking top-150 down to top-20. These numbers are for their datasets, not universal.
- **Sources:** https://www.anthropic.com/news/contextual-retrieval · https://roadmap.sh/ai-engineer.json (Retrieval process)

#### 6.9 `rag-vs-finetuning` — Prompting vs RAG vs fine-tuning
- **Paths:** ai-engineer, fde, ml-engineer · **Priority:** core · **Stage:** `frame` (architecture decision)
- **Mechanism:** Diagnose the failure first. Model lacks information (private, recent, per-user facts) → supply it in context: RAG. Model has the information but behaves wrongly (format, tone, domain style, a narrow task a small model should do cheaply) → fine-tune. Typical escalation: clear prompt → few-shot examples → RAG / tools → fine-tuning, measuring with the same eval set at each step. The techniques compose (a fine-tuned model can still use RAG).
- **Tools:** provider fine-tuning APIs; Hugging Face PEFT / TRL; LlamaIndex or LangChain (RAG side); promptfoo / Braintrust (to compare variants on one eval set); Unsloth.
- **Watch out:** Fine-tuning is a poor way to add facts: they cannot be updated, cited or permission-filtered, and recall is unreliable. RAG does not change behaviour. Fine-tuning also adds an operational burden (data curation, retraining when the base model changes). Without an eval set you cannot tell which option helped.
- **Sources:** https://raw.githubusercontent.com/chiphuyen/aie-book/main/ToC.md (Ch. 7 "When to finetune") · https://roadmap.sh/ai-engineer.json (RAG vs fine-tuning) · https://roadmap.sh/prompt-engineering.json (Fine-tuning vs prompt engineering)

#### 6.10 `context-engineering` — Context engineering: budgets, compaction, isolation
- **Paths:** ai-engineer, fde · **Priority:** core · **Stage:** `assemble-context`
- **Mechanism:** Treat the context window as a finite attention budget: every token added competes with the others, and recall of earlier content degrades as the window fills ("context rot"). Techniques: keep the smallest high-signal set of tokens; compaction (summarise the history and continue in a fresh window); clearing stale tool results; structured notes written to storage outside the window and re-read later; sub-agents that work in their own clean context and return a condensed summary; just-in-time retrieval (hold references such as file paths, load content only when needed).
- **Tools:** Claude Agent SDK / Claude Code (automatic compaction, subagents); LangGraph (explicit state + checkpoints); OpenAI Agents SDK (sessions); Letta; LlamaIndex; provider context-editing and memory tools.
- **Watch out:** A larger context window is not a substitute — long contexts cost more, are slower and can lower accuracy. Summarisation is lossy: decide what must survive. Anthropic reports sub-agents typically returning about 1,000–2,000 tokens to the lead agent. Editing early context also invalidates the prompt cache.
- **Sources:** https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents · https://roadmap.sh/prompt-engineering.json (context rot, compaction, isolation, budgeting)

#### 6.11 `agent-loop` — The agent loop (ReAct)
- **Paths:** ai-engineer, fde · **Priority:** core · **Stage:** `act`
- **Mechanism:** A while-loop around the model: send context + tool definitions → if the reply contains tool calls, execute them, append the results (observations) to the context, and call the model again → stop when the model answers without a tool call, or a step/time/cost budget is hit. ReAct is the original formulation: interleaved Thought → Action → Observation. An "agent" = model + harness (the loop, tools, context management, permissions).
- **Tools:** Claude Agent SDK; OpenAI Agents SDK; LangGraph; smolagents; Pydantic AI; Google ADK.
- **Watch out:** Errors compound over steps: with 95% per-step reliability a 20-step task succeeds about 0.95²⁰ ≈ 36% of the time. Always set a maximum number of steps and a budget. Modern agents use native tool calling; parsing "Action:" text out of the completion is the older ReAct implementation. The loop itself is a few lines — the engineering is in tools, context and evaluation.
- **Sources:** https://www.anthropic.com/engineering/building-effective-agents · https://roadmap.sh/ai-agents.json (Agent loop) · https://arxiv.org/abs/2210.03629

#### 6.12 `agentic-workflow-patterns` — Orchestration patterns: workflows vs agents
- **Paths:** ai-engineer, fde · **Priority:** core · **Stage:** `act`
- **Mechanism:** Workflows follow code-defined paths; agents let the model choose the path. Five workflow patterns: prompt chaining (output of call 1 feeds call 2, with programmatic checks between); routing (classify the input, dispatch to a specialised prompt/model); parallelisation (split into independent sections, or run the same task several times and vote); orchestrator-workers (a lead model decomposes the task at run time, delegates to workers, synthesises); evaluator-optimizer (one model generates, another critiques, loop until accepted). Multi-agent systems are orchestrator-workers where each worker has its own context and tools.
- **Tools:** LangGraph (graphs of nodes with state); OpenAI Agents SDK (handoffs); CrewAI; Microsoft AutoGen / Agent Framework; LlamaIndex Workflows; Temporal (durable execution for long-running flows).
- **Watch out:** Start with the simplest design that passes your evals; add agents only when the path genuinely cannot be fixed in advance. Multi-agent setups multiply token cost and failure modes. Frameworks hide the prompts — make sure you can inspect what is actually sent.
- **Sources:** https://www.anthropic.com/engineering/building-effective-agents · https://roadmap.sh/ai-agents.json (Planner-executor, DAG agents, multi-agents)

#### 6.13 `mcp` — Model Context Protocol
- **Paths:** ai-engineer, fde · **Priority:** core · **Stage:** `act` (integration layer)
- **Mechanism:** An open protocol that standardises how an AI application connects to external tools and data. The host application creates one MCP client per MCP server. Messages are JSON-RPC 2.0, carried over stdio (local subprocess) or Streamable HTTP (remote, with OAuth). A server exposes three primitives: tools (`tools/list`, `tools/call`), resources (`resources/list`, `resources/read`) and prompts (`prompts/list`, `prompts/get`). The host lists the tools, passes them to the model as ordinary tool definitions, and forwards the model's tool calls to the right server.
- **Tools:** official MCP SDKs (Python, TypeScript and others); FastMCP; MCP Inspector (debugging); hosts such as Claude Desktop, Claude Code and VS Code; reference servers (filesystem, Git, databases); Anthropic / OpenAI API MCP connectors.
- **Watch out:** The current spec (protocol version `2026-07-28`) is **stateless**: every request carries protocol version and client capabilities in `_meta`; servers describe themselves via `server/discover`; change notifications are opt-in via `subscriptions/listen`; and sampling, roots and protocol logging are **deprecated**. Much online material still describes the earlier stateful `initialize` handshake, sampling as a core client feature, and the old HTTP+SSE transport (superseded by Streamable HTTP). MCP does not change how the model calls tools — it standardises the application ↔ tool-server wire. An MCP server is third-party code with access to data: treat it as a supply-chain and prompt-injection surface.
- **Sources:** https://modelcontextprotocol.io/docs/learn/architecture · https://roadmap.sh/ai-engineer.json (MCP host, server, client, data layer, transport layer)

#### 6.14 `agent-memory` — Agent memory
- **Paths:** ai-engineer, fde · **Priority:** core · **Stage:** `assemble-context` / `retrieve`
- **Mechanism:** Short-term memory is the context window itself (the current conversation). Long-term memory is an external store that survives sessions, with three operations: write (extract facts, preferences or a summary from the interaction), store (files, key-value/SQL, vector index or graph), and read (retrieve relevant items and insert them into the next prompt). Common categories: semantic (facts), episodic (what happened before), procedural (how to do things / standing instructions). Maintenance: summarise, deduplicate, expire.
- **Tools:** Letta (MemGPT); Mem0; Zep; LangGraph store and checkpointers; Anthropic memory tool; plain instruction files (`CLAUDE.md`, `AGENTS.md`).
- **Watch out:** Models have no built-in memory across API calls; every "memory" feature is application-layer retrieval into context. Memory is a persistence channel for prompt injection and for stale or wrong facts — store provenance and allow deletion. Memory (about the user/task) and RAG (about a corpus) use similar machinery for different content.
- **Sources:** https://roadmap.sh/ai-agents.json (Agent memory section) · https://raw.githubusercontent.com/chiphuyen/aie-book/main/ToC.md (Ch. 6 "Memory")

#### 6.15 `llm-evals` — LLM evaluation: datasets, graders, LLM-as-judge
- **Paths:** ai-engineer, fde, ml-engineer, data-scientist · **Priority:** core · **Stage:** `evaluate`
- **Mechanism:** Build a dataset of tasks (input + reference answer or success criteria); run the system on each task, several trials if outputs vary; score each transcript with graders; aggregate; compare against the previous version. Grader types: code-based (exact/regex match, schema check, unit tests, state of the environment), model-based (an LLM judge applying a rubric, pairwise comparison), human (expert review, used to calibrate the others). Metrics across k trials with per-trial success p: pass@k = 1 − (1 − p)ᵏ (at least one success), pass^k = pᵏ (all succeed).
- **Tools:** promptfoo; Braintrust; LangSmith; DeepEval; Inspect AI; Langfuse (datasets + scores); OpenAI Evals.
- **Watch out:** An LLM judge must be validated against human labels and shows position, verbosity and self-preference biases; prefer pass/fail or pairwise over 1–10 scales and have it reason before scoring. Grade outcomes, not the exact path. Start small — 20–50 tasks drawn from real failures. Separate capability evals (hard, low pass rate) from regression evals (should stay near 100%). Public benchmarks do not predict performance on your task. Example: p = 0.75, k = 3 → pass^k ≈ 42%.
- **Sources:** https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents · https://developers.openai.com/api/docs/guides/evaluation-best-practices · https://raw.githubusercontent.com/chiphuyen/aie-book/main/ToC.md (Ch. 3–4)

#### 6.16 `retrieval-rag-evals` — Retrieval metrics and RAG evaluation
- **Paths:** ai-engineer, fde, ml-engineer · **Priority:** core · **Stage:** `evaluate`
- **Mechanism:** Evaluate the two halves separately. Retrieval, given queries with known relevant chunks: recall@k = relevant items in the top k / all relevant items; precision@k = relevant in top k / k; MRR = mean of 1/(rank of first relevant item); nDCG@k = DCG/ideal DCG with DCG = Σᵢ relᵢ/log₂(i + 1). Generation, given the retrieved context: faithfulness/groundedness (is every claim supported by the context?), answer relevance (does it address the question?), correctness against a reference.
- **Tools:** Ragas; TruLens; DeepEval; `ranx` / `pytrec_eval` (ranking metrics); Arize Phoenix; MTEB / BEIR (public retrieval benchmarks).
- **Watch out:** If the right chunk is not retrieved, no prompt can fix the answer — check recall@k first. Faithfulness (consistent with context) is not correctness (context may be wrong). Generation metrics are themselves LLM-judge metrics and inherit judge error. Leaderboard rank of an embedding model does not transfer automatically to your corpus.
- **Sources:** https://roadmap.sh/ai-engineer.json (LLM evaluations, RAGAS, DeepEval) · https://www.anthropic.com/news/contextual-retrieval (recall@20 failure rate as the metric) · https://arxiv.org/abs/2309.15217

#### 6.17 `prompt-injection-guardrails` — Prompt injection and guardrails
- **Paths:** ai-engineer, fde · **Priority:** core · **Stage:** `guard`
- **Mechanism:** Instructions and data reach the model as one token stream with no privilege separation, so text inside the data can act as instructions. Direct injection: the user types the attack. Indirect injection: the attack is hidden in content the system reads — a web page, document, email, tool result. Guardrails are layered controls around the model: input filters (classifiers for attacks, off-topic, PII), least-privilege and sandboxed tools, human approval for irreversible actions, output filters (schema validation, moderation, PII/secret detection, grounding checks).
- **Tools:** Llama Guard / Prompt Guard (classifier models); NVIDIA NeMo Guardrails; Guardrails AI; OpenAI Moderation API; Microsoft Presidio (PII); provider-side safety classifiers.
- **Watch out:** There is no complete defence against prompt injection today; design so that a successful injection cannot do much damage (limit what tools and data a context can reach, and avoid combining private data, untrusted content and an outbound channel in one agent). "Ignore such instructions" in the system prompt is not a security control. Jailbreaking (bypassing the model's safety training) and prompt injection (hijacking an application) are different problems. Guardrails add latency and false positives — measure both.
- **Sources:** https://roadmap.sh/ai-agents.json (Prompt injection/jailbreaks, tool sandboxing, PII redaction, guardrails) · https://roadmap.sh/prompt-engineering.json (Indirect prompt injection) · https://raw.githubusercontent.com/chiphuyen/aie-book/main/ToC.md (Ch. 5 "Defensive prompt engineering")

#### 6.18 `prompt-caching` — Prompt caching
- **Paths:** ai-engineer, fde · **Priority:** core · **Stage:** `generate` (cost/latency)
- **Mechanism:** The provider stores the model's computed internal state for a prompt prefix; a later request whose beginning is byte-for-byte identical reuses it and skips recomputation, so those tokens are billed at a fraction and time-to-first-token drops. Matching is by exact prefix, so any change invalidates everything after it. Design rule: put stable content first (tool definitions, system prompt, long documents, few-shot examples), volatile content last (the latest user message).
- **Tools:** Anthropic prompt caching (`cache_control` breakpoints or automatic); OpenAI prompt caching (automatic); Gemini context caching; vLLM / llama.cpp prefix caching; not the same thing: semantic/response caches such as GPTCache or Redis.
- **Watch out:** Anthropic specifics as documented at fetch time: prefix order `tools → system → messages`; up to 4 breakpoints; TTL 5 minutes (refreshed on each hit) or 1 hour; cache writes cost 1.25× (5 min) or 2× (1 h) base input price, reads 0.1× (lower on some newer models); minimum cacheable length is model-dependent (512–4,096 tokens) and shorter prompts are silently not cached. OpenAI: 1,024-token minimum; discounts and retention vary by model. Do not hard-code these numbers in a lesson without a "check current docs" note. A timestamp or random id near the top of the prompt destroys the hit rate. Caching does not change outputs.
- **Sources:** https://platform.claude.com/docs/en/build-with-claude/prompt-caching · https://developers.openai.com/api/docs/guides/prompt-caching

---

### Track 7 — MLOps / LLMOps (10)

#### 7.1 `ml-lifecycle-mlops` — The ML lifecycle, pipelines and continuous training
- **Paths:** ai-engineer, fde, ml-engineer, data-scientist · **Priority:** core · **Stage:** whole classical pipeline
- **Mechanism:** The loop: data extraction → analysis → preparation → training → evaluation → validation against a baseline → serving → monitoring → back to data. Google's maturity levels: Level 0 — manual notebooks and hand-offs; Level 1 — the training pipeline is automated and re-runs on triggers (schedule, new data, drift, performance drop) = continuous training (CT); Level 2 — the pipeline code itself is built, tested and deployed by CI/CD. What is deployed at level 1+ is the *pipeline*, not just a model file.
- **Tools:** Kubeflow Pipelines; Apache Airflow; Metaflow; Vertex AI Pipelines; SageMaker Pipelines; ZenML; Dagster.
- **Watch out:** Continuous training is specific to ML — ordinary software has no equivalent. Model code is a small part of a production ML system (Google's course says often 5% or less of the codebase). LLM applications follow the same loop with prompts, retrieval indexes and eval sets as the versioned artefacts instead of trained weights.
- **Sources:** https://docs.cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning · https://www.deeplearning.ai/courses/machine-learning-engineering-for-production-mlops/ · https://developers.google.com/machine-learning/crash-course/production-ml-systems

#### 7.2 `feature-store` — Feature stores and training-serving skew
- **Paths:** ml-engineer, data-scientist · **Priority:** core for ml-engineer, stretch for data-scientist · **Stage:** `features`
- **Mechanism:** Features are defined once and materialised into two stores: an offline store (full history, used to build training sets) and an online store (latest value per entity, low-latency key lookup at prediction time). Training sets are built with point-in-time joins — for each labelled event, take the feature values as they were *at that timestamp* — so no future information leaks. Using one definition for both paths prevents training-serving skew.
- **Tools:** Feast (open source); Tecton; Hopsworks; Vertex AI Feature Store; SageMaker Feature Store; Databricks Feature Store.
- **Watch out:** Training-serving skew = features computed differently (or at a different time) in training than in serving; it is a top cause of silent production failures. A feature store is infrastructure for many models and real-time features — small projects do not need one. roadmap.sh's MLOps roadmap does not list it; Google's MLOps guide and *Designing ML Systems* do.
- **Sources:** https://docs.cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning · https://raw.githubusercontent.com/chiphuyen/dmls-book/main/summary.md (Ch. 10)

#### 7.3 `experiment-tracking-registry` — Experiment tracking, versioning and the model registry
- **Paths:** ai-engineer, ml-engineer, data-scientist · **Priority:** core · **Stage:** `train` → `deploy`
- **Mechanism:** Every training run logs: code version (git commit), data version, hyperparameters, metrics over time, and output artefacts → any result can be reproduced and runs compared side by side. A model registry stores versioned model artefacts with lineage back to the run and a lifecycle marker (e.g. staging / production alias); deployment pulls a named version from the registry, and rollback is switching the alias back. Data and prompts are versioned the same way.
- **Tools:** MLflow (tracking + registry); Weights & Biases; DVC (data and model versioning on top of Git); Neptune; Comet; Hugging Face Hub (model and dataset repos).
- **Watch out:** Without the data version and random seed, a run is not reproducible even with identical code. For LLM applications the tracked "experiment" is a (prompt version, model id, retrieval config) tuple scored on an eval set.
- **Sources:** https://roadmap.sh/mlops.json (Experiment tracking, data lineage, version control) · https://raw.githubusercontent.com/chiphuyen/dmls-book/main/summary.md (Ch. 6)

#### 7.4 `model-serving-batching` — Model serving: online vs batch, dynamic batching
- **Paths:** ai-engineer, fde, ml-engineer · **Priority:** core · **Stage:** `deploy`
- **Mechanism:** Batch prediction: score a whole table on a schedule and store results. Online prediction: a model server loads the artefact into memory and answers requests over REST/gRPC within a latency budget. Dynamic batching: the server holds incoming requests for a few milliseconds (or until a maximum batch size), stacks them into one tensor, runs a single forward pass on the GPU and splits the outputs — higher throughput for a small, bounded latency cost. Replicas are added or removed by an autoscaler; the server ships as a container image.
- **Tools:** FastAPI (simple custom endpoints); BentoML; KServe (on Kubernetes); NVIDIA Triton Inference Server; Ray Serve; TorchServe / TensorFlow Serving; Docker + Kubernetes underneath.
- **Watch out:** Report latency as percentiles (p50/p95/p99), not the mean. Throughput and latency trade off through batch size. Cold starts (loading large weights) dominate scale-from-zero. Online features must be available at request time.
- **Sources:** https://raw.githubusercontent.com/chiphuyen/dmls-book/main/summary.md (Ch. 7) · https://roadmap.sh/mlops.json (Model training & serving, containerisation)

#### 7.5 `llm-inference-serving` — LLM inference serving: TTFT, continuous batching
- **Paths:** ai-engineer, fde, ml-engineer · **Priority:** core · **Stage:** `deploy` / `generate`
- **Mechanism:** Two latency metrics: time to first token (dominated by prefill of the prompt) and output tokens per second (decode). Continuous batching: the server runs one decode step for all active sequences at once; whenever a sequence finishes it leaves the batch and a waiting request joins immediately, instead of waiting for the whole batch to end. KV-cache memory is allocated in pages so sequences of different lengths share the GPU. Tokens are streamed to the client as server-sent events. Further levers: quantisation, prefix caching, speculative decoding (a small draft model proposes tokens, the large model verifies several in one pass).
- **Tools:** vLLM; Hugging Face Text Generation Inference; llama.cpp / Ollama (local); NVIDIA TensorRT-LLM + Triton; SGLang; LiteLLM (gateway exposing an OpenAI-compatible API over many backends).
- **Watch out:** Latency ≈ TTFT + output tokens ÷ tokens/second, so output length matters most. GPU memory = weights + KV cache for all concurrent sequences; context length × concurrency is the real capacity limit. Streaming improves perceived latency, not total time. "OpenAI-compatible" means the HTTP schema, not identical model behaviour.
- **Sources:** https://cs336.stanford.edu/spring2025/ (Inference lecture) · https://raw.githubusercontent.com/chiphuyen/aie-book/main/ToC.md (Ch. 9) · https://roadmap.sh/ai-engineer.json (Inference engineering, self-hosted models, streaming responses) · https://arxiv.org/abs/2309.06180

#### 7.6 `ci-cd-for-ml` — CI/CD for ML and LLM applications
- **Paths:** ai-engineer, ml-engineer · **Priority:** core · **Stage:** `deploy`
- **Mechanism:** On every change, CI runs: unit tests for feature and model code; data validation (schema, ranges, distribution vs a reference); a small training run that must converge without NaNs; and evaluation with metric thresholds against the current baseline. CD then packages and deploys the pipeline/model to a test environment, then staging, then production behind an approval. For LLM apps the same gate runs the eval suite on every prompt, model-version or retrieval change.
- **Tools:** GitHub Actions; GitLab CI; Jenkins; CML (reports ML metrics in pull requests); Great Expectations (data tests); promptfoo (eval gates in CI); Argo CD (GitOps deployment).
- **Watch out:** In ML, a change in *data* can break the system with no code change, so data must be tested too. Three artefacts are versioned and tested: code, data, model (and for LLM apps, prompts). LLM outputs vary run to run — gate on aggregate pass rates over several trials, not on exact strings.
- **Sources:** https://docs.cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning · https://fullstackdeeplearning.com/llm-bootcamp/spring-2023/ (LLMOps: test-driven development and CI for LLM apps) · https://roadmap.sh/mlops.json (CI/CD)

#### 7.7 `deployment-strategies` — Shadow, canary, A/B and blue-green deployment
- **Paths:** ai-engineer, fde, ml-engineer · **Priority:** core · **Stage:** `deploy`
- **Mechanism:** Shadow: copy live requests to the new model, log its outputs, serve only the old model's — no user impact. Canary: route a small share of traffic (1% → 5% → 25% → 100%) to the new version, watch error and quality metrics at each step, roll back automatically on regression. A/B test: randomly split users and compare a business metric with a statistical test. Blue-green: run old and new environments side by side and switch all traffic at once, with instant switch-back.
- **Tools:** Argo Rollouts; Istio / Envoy (traffic splitting); KServe (canary rollouts); Seldon Core; SageMaker deployment guardrails; feature-flag services such as LaunchDarkly.
- **Watch out:** Canary is for *risk reduction*, A/B for *measurement* — similar mechanics, different purpose and sample-size requirements. Shadow mode cannot show how users react to the new outputs. For hosted LLMs, pin the model version: an unpinned alias changes behaviour without any deployment on your side.
- **Sources:** https://raw.githubusercontent.com/chiphuyen/dmls-book/main/summary.md (Ch. 9 "Test in production") · https://docs.cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning (online validation: canary, A/B)

#### 7.8 `monitoring-drift` — Monitoring and data drift
- **Paths:** fde, ml-engineer, data-scientist · **Priority:** core · **Stage:** `monitor`
- **Mechanism:** Three kinds of shift between training and production: covariate shift — the input distribution P(X) changes; label (prior) shift — P(Y) changes; concept drift — the relationship P(Y|X) changes. Detection: compare a recent production window with a reference window per feature and for the predictions, using a statistic such as the population stability index PSI = Σ(aᵢ − eᵢ)·ln(aᵢ/eᵢ) over bins, the Kolmogorov–Smirnov test, or KL/JS divergence; alert above a threshold; when ground-truth labels arrive (often delayed), track accuracy directly.
- **Tools:** Evidently; NannyML (performance estimation without labels); Arize; whylogs; Prometheus + Grafana (operational metrics and alerting); Fiddler.
- **Watch out:** Drift in inputs does not always hurt accuracy, and accuracy can fall with no visible input drift (concept drift). PSI thresholds "< 0.1 stable, > 0.25 significant" are industry rules of thumb, not statistical guarantees. With very large samples, significance tests flag trivial differences. Schema skew (missing/unexpected features) should stop the pipeline; value skew should trigger investigation or retraining.
- **Sources:** https://raw.githubusercontent.com/chiphuyen/dmls-book/main/summary.md (Ch. 8) · https://docs.cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning (data validation: schema skew vs value skew)

#### 7.9 `llm-observability-tracing` — LLM observability and tracing
- **Paths:** ai-engineer, fde · **Priority:** core · **Stage:** `observe`
- **Mechanism:** Each user request produces a trace: a tree of spans, one per step (LLM call, retrieval, tool call, guardrail), each recording inputs, outputs, model and prompt version, token counts, latency, cost and errors. Traces are stored and searchable; a sample is scored by automatic graders or human reviewers (online evaluation); failures found in production are added to the offline eval set — closing the loop between `observe` and `evaluate`.
- **Tools:** Langfuse; LangSmith; Arize Phoenix; Helicone (proxy-based logging); OpenTelemetry with GenAI conventions / OpenLLMetry; Braintrust; W&B Weave.
- **Watch out:** Classic APM (latency, error rate) does not capture *quality* — a wrong answer returns HTTP 200. Traces contain user data and retrieved documents: apply redaction and retention policies. Without recording the prompt version and model id per trace, regressions cannot be attributed.
- **Sources:** https://roadmap.sh/ai-engineer.json (LLM observability: tracing & logging, cost/latency monitoring, production monitoring) · https://huggingface.co/learn/agents-course/unit0/introduction (Bonus unit 2: observability and evaluation) · https://roadmap.sh/ai-agents.json (Structured logging & tracing)

#### 7.10 `cost-latency-routing` — Cost and latency optimisation, model routing
- **Paths:** ai-engineer, fde · **Priority:** core (routing itself: stretch) · **Stage:** `generate` / `observe`
- **Mechanism:** Cost per request = input tokens × input price + output tokens × output price (cached input cheaper, output usually priced several times higher than input). Latency ≈ time to first token + output tokens ÷ tokens per second. Levers: shorten prompts and cap outputs; prompt caching; asynchronous batch APIs for non-urgent work; parallel tool calls; streaming; and routing — a cheap classifier or small model handles easy requests and escalates hard ones to a larger model (cascade), with fallbacks to another model/provider on errors or rate limits.
- **Tools:** LiteLLM (unified API, fallbacks, budgets); OpenRouter; Portkey (gateway); RouteLLM (learned router); provider Batch APIs; Helicone / Langfuse (cost dashboards).
- **Watch out:** Measure before optimising — one long system prompt or an agent loop often dominates the bill. Batch APIs are discounted (commonly about half price) but return results asynchronously, not in real time. A router is itself a model that must be evaluated; mis-routing hard queries to a weak model lowers quality silently. Reasoning tokens are billed as output.
- **Sources:** https://raw.githubusercontent.com/chiphuyen/aie-book/main/ToC.md (Ch. 9–10) · https://roadmap.sh/ai-agents.json (Token-based pricing, pricing of common models) · https://www.anthropic.com/engineering/building-effective-agents (routing pattern)

---

### Track 8 — Forward deployed engineering (10)

FDE content has no canonical textbook; these concepts are derived from job postings and practitioner essays (section 1.1) and are therefore descriptive of practice rather than of an algorithm. Each lesson should still animate a concrete mechanism (a data flow, a state machine, a decision table).

#### 8.1 `fde-loop` — The forward deployed engineering loop
- **Paths:** fde · **Priority:** core · **Stage:** whole pipeline (meta)
- **Mechanism:** An engineer embedded with one customer cycles through: discover (learn the workflow and the real problem on site) → scope (pick a narrow, valuable slice and define success) → prototype (working software on real customer data within days) → validate (against agreed evals) → deploy into the customer's environment → drive adoption → generalise what was learned back into the product. OpenAI describes three phases: early scoping on site, validation against evals, delivery. Palantir's contrast: an FDE ("Delta") is "one customer, many capabilities"; a product developer is one capability, many customers.
- **Tools:** the vendor's own platform (e.g. Palantir Foundry/AIP, model-provider APIs and agent SDKs); rapid full-stack tooling (Python, TypeScript, Streamlit/Next.js); notebooks for data spikes; eval harnesses; shared playbooks/templates.
- **Watch out:** An FDE writes production code inside the customer's environment — unlike a solutions/sales engineer (advises, builds demos) or a consultant (delivers recommendations). The role originated at Palantir in the early 2010s; until about 2016 Palantir had more FDEs than product engineers. Palantir's companion role name "Echo" (deployment strategist) could not be verified from a primary source this session — hedge it.
- **Sources:** https://newsletter.pragmaticengineer.com/p/forward-deployed-engineers · https://openai.com/careers/forward-deployed-engineer-(fde)-sf-san-francisco/ · https://jobs.lever.co/palantir/5168e8fd-fec1-4fea-b7a1-81bdaea65850

#### 8.2 `problem-framing-discovery` — Problem framing and discovery with the customer
- **Paths:** fde, data-scientist · **Priority:** core · **Stage:** `frame`
- **Mechanism:** Inputs: a vague business goal. Steps: interview the people who do the work and map the current workflow step by step (actor, system, input, decision, output, time, error rate); locate the costly decision or bottleneck; translate the business objective into a measurable target with a baseline (e.g. handling time, error rate); decide whether ML/LLM is the right tool at all; define the smallest slice that delivers value and the criteria that mean "ready to launch". Output: a one-page scope — problem, users, data sources, success metric and baseline, constraints, out-of-scope.
- **Tools:** process maps (BPMN, Miro, Lucidchart); event-log analysis / process mining (e.g. Celonis); SQL and notebooks for sizing the problem on real data; a written spec / PRD; CRISP-DM as a checklist for the business-understanding phase.
- **Watch out:** The stated request is often not the real problem; observe the work, do not rely on a requirements document. A model metric (accuracy) is not a business metric (cost per case) — define the mapping up front. a16z notes the model fits best where the problem is critical and integration is hard; small efficiency gains rarely justify embedded engineering.
- **Sources:** https://raw.githubusercontent.com/chiphuyen/dmls-book/main/summary.md (Ch. 1–2: business objectives → ML objectives) · https://a16z.com/the-palantirization-of-everything/ · https://www.coursera.org/professional-certificates/ibm-data-science (methodology / CRISP-DM)

#### 8.3 `data-integration-connectors-cdc` — Data integration: connectors, incremental sync, change data capture
- **Paths:** fde · **Priority:** core · **Stage:** `ingest`
- **Mechanism:** A connector authenticates to a source system (database, SaaS API, file share) and copies data out. Three sync modes: full refresh (re-copy everything); incremental (fetch rows whose cursor column, e.g. `updated_at`, is greater than the last saved high-water mark); change data capture — read the database's own transaction log (PostgreSQL write-ahead log via logical replication, MySQL binlog) and emit every insert/update/delete as an ordered event stream. Downstream: map source fields to the target schema, apply idempotent upserts keyed on primary key, and for RAG also sync each record's access-control metadata.
- **Tools:** Debezium (log-based CDC); Kafka Connect; Airbyte; Fivetran; AWS Database Migration Service; `dlt` (Python library); Palantir Foundry Data Connection.
- **Watch out:** Cursor-based incremental sync misses hard deletes and rows whose timestamp is not updated; log-based CDC captures them. Delivery is usually at-least-once, so writes must be idempotent. Source schemas change — plan for schema evolution. In enterprise AI projects this integration work, not modelling, is typically the bulk of the effort (a16z: agents need "read/write access to internal systems").
- **Sources:** https://a16z.com/services-led-growth/ · https://jobs.lever.co/palantir/5168e8fd-fec1-4fea-b7a1-81bdaea65850 · https://roadmap.sh/mlops.json (Data ingestion architecture, Kafka)

#### 8.4 `ontology-semantic-layer` — Ontology and semantic layer
- **Paths:** fde, data-scientist · **Priority:** core · **Stage:** `ingest` → `assemble-context`
- **Mechanism:** A layer that maps raw tables to business meaning. Object types represent real-world entities (Customer, Order, Aircraft) backed by dataset rows; properties are their attributes; link types are relationships between objects; action types are governed, permissioned write operations; functions hold business logic. A metrics/semantic layer similarly defines each measure once (e.g. "net revenue" = formula + joins + filters) so every dashboard, query or agent computes it identically. Agents then get typed tools over objects and actions instead of free-form SQL over hundreds of tables.
- **Tools:** Palantir Foundry Ontology (objects, properties, links, actions, functions); dbt Semantic Layer (MetricFlow); Cube; LookML (Looker); AtScale; knowledge graphs (Neo4j, RDF/OWL).
- **Watch out:** Palantir's "Ontology" is a product concept (semantic + kinetic elements), broader than the academic RDF/OWL meaning — do not conflate them. A semantic layer does not clean data; wrong joins encoded once are wrong everywhere. For LLM agents the benefit is fewer, well-named, permission-checked operations — which also narrows the prompt-injection blast radius.
- **Sources:** https://www.palantir.com/docs/foundry/ontology/overview · https://a16z.com/the-palantirization-of-everything/

#### 8.5 `deployment-topologies` — Deployment topologies: SaaS, VPC, on-premises, air-gapped
- **Paths:** fde, ai-engineer · **Priority:** core · **Stage:** `deploy`
- **Mechanism:** Where the application, the data and the model run, and what crosses which network boundary. Multi-tenant SaaS: everything in the vendor's cloud. Single-tenant: a dedicated instance per customer. Customer VPC ("bring your own cloud"): the software runs in the customer's cloud account, reaching the model through that cloud's managed model service or a private endpoint. On-premises: customer data centre and hardware. Air-gapped: no internet at all — software, model weights and updates are delivered as signed offline bundles and models are self-hosted. Draw each as a diagram of trust boundaries with arrows for data, model calls and telemetry.
- **Tools:** Kubernetes + Helm; Terraform (infrastructure as code); Amazon Bedrock / Google Vertex AI / Azure AI Foundry (models inside the customer's cloud boundary); vLLM or Ollama (self-hosted open-weight models); Replicated (packaging for customer-hosted installs); Palantir Apollo (continuous delivery into disconnected environments).
- **Watch out:** Moving right along the list increases customer control and data isolation but also operational cost, upgrade lag and loss of vendor telemetry. Air-gapped rules out hosted frontier APIs — model choice is limited to what can be self-hosted on available GPUs. Data-residency and regulatory requirements, not engineering preference, usually decide the topology. The Pragmatic Engineer article notes FDEs working in air-gapped systems and on factory floors.
- **Sources:** https://newsletter.pragmaticengineer.com/p/forward-deployed-engineers · https://jobs.generalcatalyst.com/companies/anthropic/jobs/70192292-forward-deployed-engineer-applied-ai (deployment support in enterprise environments) · https://raw.githubusercontent.com/chiphuyen/dmls-book/main/summary.md (Ch. 7, 10: cloud vs edge / private data centres)

#### 8.6 `access-control-pii` — Access control and PII redaction
- **Paths:** fde, ai-engineer · **Priority:** core · **Stage:** `guard` (and `retrieve`)
- **Mechanism:** Authentication establishes who the user is (single sign-on via SAML or OpenID Connect); authorisation decides what they may see or do — role-based (permissions attached to roles) or attribute-based (rules over user/resource attributes). In RAG, each chunk carries its source's access-control list and the retriever filters by the asking user's identity *before* ranking, so unauthorised text never enters the prompt. Agents call tools with the user's delegated, least-privilege credentials. PII handling: detect entities (pattern rules with checksums + named-entity recognition), then redact, mask or replace with reversible tokens before the text is logged or sent to a model; record an audit trail.
- **Tools:** Microsoft Presidio (PII detection/anonymisation); Google Cloud Sensitive Data Protection (DLP) / AWS Comprehend and Macie; Okta / Microsoft Entra ID (identity); Open Policy Agent (policy as code); OpenFGA / SpiceDB (fine-grained, relationship-based authorisation).
- **Watch out:** Never rely on the model to withhold data it has been shown — enforce permissions in the retrieval and tool layers. An index built with an admin account leaks everything it indexed. PII detection has false negatives; redaction can also remove information the task needs (use reversible tokenisation where required). Logs, traces, eval sets and caches hold the same sensitive data as the prompt.
- **Sources:** https://roadmap.sh/ai-agents.json (Data privacy + PII redaction, tool sandboxing/permissioning) · https://roadmap.sh/ai-engineer.json (Security and privacy concerns) · https://www.palantir.com/docs/foundry/ontology/overview (governance and dynamic security)

#### 8.7 `customer-golden-set-evals` — Evaluating on a customer golden set
- **Paths:** fde · **Priority:** core · **Stage:** `evaluate`
- **Mechanism:** With the customer's subject-matter experts, assemble a labelled set of real cases from their own data: typical cases, known hard cases, and cases where the system should refuse or escalate; for each, the expected outcome or a scoring rubric. Agree numeric thresholds per metric as launch-readiness criteria. Run the whole set on every prompt, model or retrieval change and report pass rates by category. Validate any LLM judge against the experts' labels. Add every production failure as a new case.
- **Tools:** Braintrust; LangSmith datasets; promptfoo; Inspect AI; Label Studio / Argilla (expert annotation); a shared spreadsheet as the first version.
- **Watch out:** Public benchmarks and vendor demos do not predict performance on a customer's data — the golden set is the contract. Experts disagree: measure inter-annotator agreement and resolve the rubric before blaming the model. Keep the set out of prompts and fine-tuning data (leakage). Small sets have wide confidence intervals — 50 cases cannot distinguish 90% from 94%.
- **Sources:** https://newsletter.pragmaticengineer.com/p/forward-deployed-engineers (OpenAI: validation against evals) · https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents · https://developers.openai.com/api/docs/guides/evaluation-best-practices

#### 8.8 `human-in-the-loop` — Human-in-the-loop design
- **Paths:** fde, ai-engineer · **Priority:** core · **Stage:** `guard` / `act`
- **Mechanism:** Insert a human decision point into an automated flow. Pattern: the agent proposes an action → a policy classifies it by risk and confidence → low-risk actions execute automatically, the rest are paused and placed in a review queue with the evidence → the reviewer approves, edits or rejects → the flow resumes from saved state → the decision and any correction are logged as labelled data for evals and future tuning. Autonomy is widened category by category as measured accuracy allows.
- **Tools:** LangGraph interrupts + checkpointers (pause/resume); Temporal (durable workflows with signals); OpenAI Agents SDK and Claude Agent SDK tool-approval hooks; MCP elicitation (a server asks the user for input/confirmation); Label Studio / Argilla (review queues).
- **Watch out:** Approval prompts on everything cause rubber-stamping; reserve them for irreversible or high-impact actions. Pausing requires durable state — an in-memory loop cannot wait hours for a reviewer. Reviewer edits are the most valuable feedback signal; capture them in structured form.
- **Sources:** https://roadmap.sh/ai-agents.json (Human in the loop evaluation) · https://modelcontextprotocol.io/docs/learn/architecture (elicitation) · https://www.anthropic.com/engineering/building-effective-agents

#### 8.9 `rollout-adoption-roi` — Rollout, adoption and ROI
- **Paths:** fde · **Priority:** core · **Stage:** `deploy` → `monitor`
- **Mechanism:** Measure a baseline before launch (time per task, throughput, error rate, cost per case). Roll out in stages — pilot group → additional teams → everyone — comparing each stage with the baseline or a control group. Track adoption (active users, share of eligible tasks done through the tool, acceptance vs override rate) alongside quality and cost. ROI = (value of benefit − total cost) / total cost, where cost includes tokens and infrastructure, engineering time, and human review time. Training and a feedback channel are part of the rollout.
- **Tools:** product analytics (PostHog, Amplitude, Mixpanel); feature flags for staged exposure (LaunchDarkly); BI dashboards (Looker, Tableau, Metabase); in-product feedback capture (thumbs, comments); LLM-observability cost reports.
- **Watch out:** Usage is not value: measure the business outcome, not message counts. Before/after comparisons are confounded by seasonality and learning effects — use a control group where possible. A system that is accurate but unused has zero ROI; a16z and OpenAI postings both list driving adoption as part of the job.
- **Sources:** https://openai.com/careers/forward-deployed-engineer-(fde)-sf-san-francisco/ · https://a16z.com/services-led-growth/ · https://raw.githubusercontent.com/chiphuyen/dmls-book/main/summary.md (Ch. 11)

#### 8.10 `field-to-product-feedback` — Feeding field learnings back into product
- **Paths:** fde · **Priority:** core · **Stage:** `monitor` → `frame` (closes the loop)
- **Mechanism:** After each deployment: record what was built bespoke and why the product could not do it; tag recurring gaps across customers; turn repeated solutions into reusable artefacts (connectors, templates, MCP servers, agent skills, eval suites, playbooks); send concrete model-failure cases to research/product; decide per item — keep custom, generalise, or decline. The flywheel: each deployment makes the next one faster and shifts work from services to product.
- **Tools:** issue trackers (Linear, Jira) with customer-tagged requests; internal template / component repositories; shared eval suites contributed by the field; packaged MCP servers and agent skills; written post-deployment reviews.
- **Watch out:** Without this step the model degenerates into a custom-services business ("the services trap": bespoke deployments that are hard to maintain, with services margins instead of software margins). The Pragmatic Engineer's 2026 update cautions that at most companies FDEs do *not* in practice contribute back to the platform — teach it as the goal, not the norm. Documented wins: OpenAI field feedback on voice models improved the Realtime API; an early OpenAI FDE effort produced Swarm, the predecessor of the Agents SDK.
- **Sources:** https://newsletter.pragmaticengineer.com/p/forward-deployed-engineers · https://a16z.com/the-palantirization-of-everything/ · https://jobs.generalcatalyst.com/companies/anthropic/jobs/70192292-forward-deployed-engineer-applied-ai

---

## 3. Gaps and cuts versus the draft

Draft: 88 concepts. Final: 95 (T1 7, T2 13, T3 11, T4 12, T5 14, T6 18, T7 10, T8 10).

### 3.1 Added (sources treat as core; missing from the draft)

| Added | Track | Why (source evidence) |
|---|---|---|
| `sql-joins-aggregation` | T2 | roadmap.sh data-scientist ("Learn SQL"), IBM certificate (a full SQL course), MLOps roadmap. Required daily by data scientists and FDEs; absent from the draft. |
| `eda-descriptive-stats` | T2 | A whole stage in roadmap.sh data-scientist, a course in the Google certificate, a course in IBM's. The draft jumped from ETL to cleaning. |
| `ab-testing` (split from hypothesis testing) | T2 | roadmap.sh data-scientist gives it its own block (MDE, CUPED, ratio metrics); also the measurement basis for T7 deployments. The mechanism (sample size, peeking) is distinct from the p-value mechanism. |
| Hyperparameter search (merged into `cross-validation-hyperparameter-search`) | T2 | MLCC (hyperparameter tuning in module 1), Deep Learning Specialization course 2, roadmap.sh ML ("Tuning"). |
| `vanishing-gradients-init-residuals` | T4 | Karpathy lecture 4, fast.ai lessons 17–18, DL Specialization course 2. Residual connections are a prerequisite for `transformer-block`; the draft had no lesson for them. |
| `encoder-decoder-variants` | T5 | Hugging Face LLM course ch. 1 ("Transformer architectures"), CS224N. Needed to explain why embedding models/rerankers differ from chat LLMs. |
| `multimodal-models` (stretch) | T5 | A full section of roadmap.sh ai-engineer (image/video understanding, speech, image generation); CS224N multimodality lecture. |
| `embeddings-semantic-search` kept distinct from `word-embeddings` | T6 | Draft said "semantic search" only; sources (roadmap.sh ai-engineer, HF course ch. 5) treat sentence-embedding models as their own topic. |
| `context-engineering` | T6 | roadmap.sh prompt-engineering was renamed "Prompt and Context Engineering" (context rot, compaction, isolation, budgeting); roadmap.sh ai-engineer has a Context Engineering section; Anthropic engineering post. The largest gap in the draft's T6. |
| `retrieval-rag-evals` | T6 | recall@k / MRR / nDCG and faithfulness are how RAG is debugged (roadmap.sh: RAGAS, DeepEval; Anthropic contextual-retrieval reports recall@20). Draft had only generic evals. |
| Prompt injection (into `prompt-injection-guardrails`) | T6 | roadmap.sh ai-engineer, ai-agents and prompt-engineering all list prompt injection / indirect injection; *AI Engineering* ch. 5 "Defensive prompt engineering". Draft listed only "guardrails" (the defence) without the attack. |
| Few-shot / chain-of-thought (into `prompt-anatomy`) | T6 | Listed in every prompt roadmap; folded in to save a slot. |
| `llm-inference-serving` | T7 | CS336 inference lecture, *AI Engineering* ch. 9, roadmap.sh "Inference engineering / self-hosted models / streaming". Continuous batching and TTFT are not covered by generic model serving. |
| Maximum likelihood (into `entropy-cross-entropy`); eigenvectors/SVD (into `pca`) | T1/T3 | CS229 and roadmap.sh ML list them; folded into existing lessons rather than given slots. |

### 3.2 Merged or moved (ordering / prerequisite corrections)

- **CLT before hypothesis testing** (draft had it after). The sampling distribution of the mean is what a p-value is computed on.
- **`regularization-l1-l2` moved up** to directly after logistic regression (draft had it second-to-last in T3); it is needed before trees/boosting hyperparameters and matches ISLR/CS229 order.
- **`bias-variance-tradeoff` before regularisation and CV** in the path sequences — it is the reason for both.
- **"Token embeddings" + "positional encoding" merged** into `token-positional-embeddings`; the learned-lookup mechanism is taught once in `word-embeddings` (T4).
- **"Evals (golden sets, LLM-as-judge)"** kept as one lesson `llm-evals`; the customer-specific variant stays in T8.
- **"Model routing" merged into `cost-latency-routing`** (T7). Only roadmap.sh mentions routing/gateways, as tools (OpenRouter); it is one lever among several, not a core standalone concept.
- **"Semantic search" → `embeddings-semantic-search`**, placed *before* chunking and vector indexes; `knn` (T3) is its stated prerequisite.
- **`rag-vs-finetuning` moved** to after RAG lessons and tagged as an architecture decision (`frame`), not a mechanism.
- **MLE** is taught inside cross-entropy so that logistic regression's loss is derived, not asserted.
- T7 "experiment tracking & registry", "shadow/canary/A-B", "monitoring & drift" unchanged; "CI/CD for ML" now explicitly includes eval gates for LLM apps (FSDL LLMOps lecture).

### 3.3 Flagged as fringe / demoted

- **`svm` → stretch.** Still in ISLR, CS229, roadmap.sh ML, so not cut; but it is not a prerequisite for anything else in the syllabus.
- **`diffusion` → stretch.** Only fast.ai Part 2 treats it in depth; roadmap.sh ai-engineer covers image generation at API level. Not needed for any of the four paths' core.
- **`rnn-lstm` kept core but scoped** as the motivation for attention (sequential bottleneck), not as a production technique.
- **`feature-store` → stretch for everyone except ml-engineer.** Absent from roadmap.sh MLOps; present in Google's MLOps guide and *Designing ML Systems*.
- **Memory** kept, but note it overlaps heavily with RAG + context engineering; the lesson should be the write/store/read cycle only.

### 3.4 Considered and deliberately not added (to stay ≤ 95)

- Time-series forecasting (roadmap.sh data-scientist "Econometrics", Kaggle) — the strongest omitted candidate for the data-scientist path; add first if the budget grows.
- Model explainability (SHAP/LIME: roadmap.sh ML and MLOps), class-imbalance handling (covered inside `classification-metrics`), regression metrics (inside `linear-regression`).
- Naive Bayes / GDA, EM / Gaussian mixtures (CS229), anomaly detection, recommender systems / collaborative filtering (ML Specialization course 3, fast.ai lesson 7), reinforcement learning (CS229, ML Specialization, roadmap.sh ML).
- Autoencoders / VAEs and GANs (roadmap.sh ML), mixture-of-experts, GPU kernels and distributed training, scaling laws (CS336) — research/infra depth beyond the four paths.
- Reasoning models as a separate lesson (CS224N, HF ch. 12) — covered by notes in `autoregressive-generation`, `sampling-strategies` and `pretraining-to-posttraining`.
- Containers/Kubernetes and infrastructure-as-code as standalone lessons (roadmap.sh MLOps) — generic DevOps; referenced as tools in T7.
- Fairness / responsible AI (MLCC, DMLS ch. 11, roadmap.sh "AI safety and ethics") — important but not a mechanism lesson; recommend a non-animated reading page.
- Python, Git, data structures — prerequisites assumed by every source; out of scope for concept animations.

### 3.5 Facts commonly stated wrongly — corrected versions used above

1. p-value ≠ probability the null hypothesis is true (2.12).
2. CLT is about the sample mean, and "n ≥ 30" is a heuristic (2.11).
3. A bootstrap sample holds ≈63.2% unique rows, not "about two-thirds exactly" or "80%" (3.7).
4. Deep-learning "convolution" is cross-correlation (4.10).
5. Inverted dropout rescales at training time; nothing is scaled at inference (4.8).
6. Backpropagation computes gradients; it is not the optimiser (4.5).
7. The original Transformer is post-norm with 6+6 layers; GPT-style models are pre-norm, decoder-only (5.5).
8. GPT-2 vocabulary = 50,257; "1 token ≈ 4 characters" is English-only (5.1).
9. Multi-head attention costs about the same as one full-width head (5.4).
10. LoRA's "10,000×" figure is specific to GPT-3 in the paper (5.11).
11. Temperature 0 is not guaranteed deterministic on hosted APIs (5.8).
12. KV cache (inside one generation) vs prompt caching (across requests) vs semantic/response caching (stored answers) are three different things (5.9, 6.18).
13. Structured outputs guarantee schema validity, not correctness; truncation and refusals can break the guarantee (6.2).
14. In tool calling the model only *requests* a call; the application executes it (6.3).
15. MCP as of spec `2026-07-28` is stateless with `server/discover`; `initialize`-handshake, sampling and roots descriptions are outdated (6.13).
16. Canary ≠ A/B test (7.7). PSI thresholds are heuristics (7.8).
17. Prompt-cache prices, TTLs and minimum lengths are provider- and model-specific and change; values in 6.18 are as fetched on 2026-11-29.

---

## 4. Recommended learning path per career (ordered concept ids)

Ids marked `*` are stretch for that path. Every id appears in section 2 with that path tagged.

### 4.1 AI Engineer (64)

1. **Foundations** — `vectors-dot-product` → `matrices-as-transformations` → `probability-distributions` → `entropy-cross-entropy` → `derivatives-gradients` → `chain-rule` → `gradient-descent`
2. **Neural-network essentials** — `neuron-perceptron` → `activation-functions` → `forward-pass-mlp` → `loss-functions` → `backpropagation` → `vanishing-gradients-init-residuals` → `normalization-layers` → `word-embeddings`
3. **LLM internals** — `tokenization-bpe` → `token-positional-embeddings` → `self-attention` → `multi-head-attention` → `transformer-block` → `encoder-decoder-variants` → `autoregressive-generation` → `sampling-strategies` → `context-window-kv-cache` → `pretraining-to-posttraining`
4. **Single-call skills** — `prompt-anatomy` → `structured-output` → `tool-calling`
5. **Retrieval** — `embeddings-semantic-search` → `knn` → `k-means` → `vector-indexes-ann` → `data-pipeline-etl` → `chunking` → `rag-pipeline` → `hybrid-search-reranking`
6. **Evaluation** — `train-val-test-split-leakage` → `classification-metrics` → `llm-evals` → `retrieval-rag-evals`
7. **Agents** — `context-engineering` → `prompt-caching` → `agent-loop` → `agentic-workflow-patterns` → `mcp` → `agent-memory` → `prompt-injection-guardrails` → `human-in-the-loop` → `access-control-pii`
8. **Adapting models** — `rag-vs-finetuning` → `lora-peft` → `quantization`
9. **Shipping and operating** — `ml-lifecycle-mlops` → `experiment-tracking-registry` → `model-serving-batching` → `llm-inference-serving` → `ci-cd-for-ml` → `ab-testing` → `deployment-strategies` → `deployment-topologies` → `llm-observability-tracing` → `cost-latency-routing`
10. **Stretch** — `multimodal-models`* → `diffusion`*

### 4.2 Forward Deployed Engineer (49)

1. **The job** — `fde-loop` → `problem-framing-discovery`
2. **How LLMs behave (minimum internals)** — `vectors-dot-product` → `tokenization-bpe` → `self-attention` → `autoregressive-generation` → `sampling-strategies` → `context-window-kv-cache` → `pretraining-to-posttraining`
3. **Single-call skills** — `prompt-anatomy` → `structured-output` → `tool-calling`
4. **Customer data** — `data-pipeline-etl` → `sql-joins-aggregation` → `eda-descriptive-stats` → `data-cleaning-missing-values` → `data-integration-connectors-cdc` → `ontology-semantic-layer`
5. **Retrieval over customer knowledge** — `embeddings-semantic-search` → `chunking` → `vector-indexes-ann` → `rag-pipeline` → `hybrid-search-reranking` → `access-control-pii`
6. **Proving it works** — `train-val-test-split-leakage` → `classification-metrics` → `llm-evals` → `retrieval-rag-evals` → `customer-golden-set-evals`
7. **Agents in customer workflows** — `context-engineering` → `prompt-caching` → `agent-loop` → `agentic-workflow-patterns` → `mcp` → `agent-memory` → `prompt-injection-guardrails` → `human-in-the-loop`
8. **Deploying in their environment** — `rag-vs-finetuning` → `quantization` → `deployment-topologies` → `ml-lifecycle-mlops` → `model-serving-batching` → `llm-inference-serving` → `deployment-strategies`
9. **Operating and closing the loop** — `llm-observability-tracing` → `monitoring-drift` → `cost-latency-routing` → `rollout-adoption-roi` → `field-to-product-feedback`

### 4.3 AI/ML Engineer (72)

1. **Maths** — `vectors-dot-product` → `matrices-as-transformations` → `derivatives-gradients` → `chain-rule` → `probability-distributions` → `bayes-theorem` → `entropy-cross-entropy`
2. **Data** — `data-pipeline-etl` → `sql-joins-aggregation` → `eda-descriptive-stats` → `data-cleaning-missing-values` → `feature-scaling` → `encoding-categoricals` → `train-val-test-split-leakage`
3. **Classical ML** — `linear-regression` → `gradient-descent` → `logistic-regression` → `classification-metrics` → `bias-variance-tradeoff` → `regularization-l1-l2` → `cross-validation-hyperparameter-search` → `knn` → `decision-trees` → `random-forest-bagging` → `gradient-boosting` → `svm`* → `k-means` → `pca`
4. **Statistics for experiments** — `central-limit-theorem` → `hypothesis-testing` → `ab-testing`
5. **Deep learning** — `neuron-perceptron` → `activation-functions` → `forward-pass-mlp` → `loss-functions` → `backpropagation` → `optimizers` → `vanishing-gradients-init-residuals` → `dropout-regularization` → `normalization-layers` → `convolution-cnn` → `rnn-lstm` → `word-embeddings`
6. **Transformers and LLMs** — `tokenization-bpe` → `token-positional-embeddings` → `self-attention` → `multi-head-attention` → `transformer-block` → `encoder-decoder-variants` → `autoregressive-generation` → `sampling-strategies` → `context-window-kv-cache` → `pretraining-to-posttraining` → `lora-peft` → `quantization` → `multimodal-models`* → `diffusion`*
7. **LLM application basics** — `prompt-anatomy` → `embeddings-semantic-search` → `vector-indexes-ann` → `rag-pipeline` → `rag-vs-finetuning` → `llm-evals` → `retrieval-rag-evals`
8. **MLOps** — `ml-lifecycle-mlops` → `experiment-tracking-registry` → `feature-store` → `ci-cd-for-ml` → `model-serving-batching` → `llm-inference-serving` → `deployment-strategies` → `monitoring-drift`

### 4.4 Data Scientist (56)

1. **Framing and data** — `problem-framing-discovery` → `data-pipeline-etl` → `sql-joins-aggregation` → `eda-descriptive-stats` → `data-cleaning-missing-values`
2. **Statistics** — `probability-distributions` → `bayes-theorem` → `central-limit-theorem` → `hypothesis-testing` → `ab-testing`
3. **Maths for models** — `vectors-dot-product` → `matrices-as-transformations` → `derivatives-gradients` → `chain-rule`
4. **Supervised learning** — `linear-regression` → `gradient-descent` → `feature-scaling` → `encoding-categoricals` → `train-val-test-split-leakage` → `logistic-regression` → `entropy-cross-entropy` → `classification-metrics` → `bias-variance-tradeoff` → `regularization-l1-l2` → `cross-validation-hyperparameter-search` → `knn` → `decision-trees` → `random-forest-bagging` → `gradient-boosting` → `svm`*
5. **Unsupervised learning** — `k-means` → `pca`
6. **Deep learning** — `neuron-perceptron` → `activation-functions` → `forward-pass-mlp` → `loss-functions` → `backpropagation` → `optimizers` → `dropout-regularization` → `convolution-cnn` → `rnn-lstm` → `word-embeddings`
7. **LLMs for data scientists** — `tokenization-bpe` → `self-attention` → `encoder-decoder-variants` → `autoregressive-generation` → `prompt-anatomy` → `structured-output` → `embeddings-semantic-search` → `rag-pipeline` → `llm-evals`
8. **Into production** — `ml-lifecycle-mlops` → `experiment-tracking-registry` → `feature-store`* → `monitoring-drift` → `ontology-semantic-layer`
