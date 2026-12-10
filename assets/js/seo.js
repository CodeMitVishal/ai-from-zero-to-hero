// seo.js — page titles and descriptions, shared by the browser app (which updates
// them on navigation) and tools/build-pages.mjs (which bakes them into static HTML).
//
// Wording follows what people actually type: "learn ai", "how to learn ai",
// "ai for beginners", "<role> roadmap", and "<concept> explained".
import { SITE } from './site.js';
import { PATHS } from './curriculum.js';
import { PUBLISHED, PUBLISHED_TRACKS, publishedIn } from './published.js';

const clip = (s, n) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, '')}…`);
const brand = SITE.name;

/** Route strings: '' (home), 'curriculum/', 'path/<id>/', 'learn/<id>/', 'privacy/', 'terms/'. */
export const routeOf = {
  home: () => '',
  curriculum: () => 'curriculum/',
  path: (id) => `path/${id}/`,
  learn: (id) => `learn/${id}/`,
  privacy: () => 'privacy/',
  updates: () => 'updates/',
  news: () => 'news/',
  review: () => 'review/',
  terms: () => 'terms/',
};

// How each role is searched for.
const ROADMAP = {
  python: 'Python for AI Roadmap',
  'ai-security': 'AI Security Engineer Roadmap',
  'ai-engineer': 'AI Engineer Roadmap',
  fde: 'Forward Deployed Engineer Roadmap',
  'ml-engineer': 'Machine Learning Engineer Roadmap',
  'data-scientist': 'Data Scientist Roadmap',
  mlops: 'MLOps Engineer Roadmap',
  'prompt-engineer': 'Prompt Engineering Roadmap',
  'ai-agents': 'AI Agents Developer Roadmap',
  'ai-red-teamer': 'AI Red Teaming Roadmap',
  'data-analyst': 'Data Analyst Roadmap',
  'ai-assistants': 'Learn to Use ChatGPT, Claude and Gemini',
};
export const roadmapName = (id) => ROADMAP[id];

// Page titles use the name people search for: the well-known abbreviation first, and US spelling
// (most searches use it) even though the lesson text is written in British English.
const SEARCH_NAME = {
  'rag-pipeline': 'RAG (Retrieval-Augmented Generation)',
  mcp: 'MCP (Model Context Protocol)',
  pca: 'PCA (Principal Component Analysis)',
  svm: 'SVM (Support Vector Machines)',
  knn: 'kNN (k-Nearest Neighbors)',
  'lora-peft': 'LoRA & PEFT Fine-Tuning',
  'tokenization-bpe': 'Tokenization & BPE',
  'convolution-cnn': 'CNNs (Convolutional Neural Networks)',
  'rnn-lstm': 'RNNs & LSTM',
  'llm-evals': 'LLM Evals',
  'ab-testing': 'A/B Testing',
  'data-pipeline-etl': 'ETL & ELT Data Pipelines',
  'python-variables-references': 'Python Variables, Objects & References',
  'python-lists-slicing': 'Python Lists, Indexing & Slicing',
  'python-dicts-hashing': 'Python Dictionaries, Sets & Hashing',
  'python-loops-comprehensions': 'Python Loops & List Comprehensions',
  'python-functions-scope': 'Python Functions, Arguments & Scope',
  'python-classes-objects': 'Python Classes & Objects',
  'python-iterators-generators': 'Python Iterators & Generators',
  'python-exceptions-context-managers': 'Python Exceptions & Context Managers',
  'python-packages-environments': 'Python Packages, pip & Virtual Environments',
  'numpy-arrays-vectorization': 'NumPy Arrays & Vectorization',
  'numpy-broadcasting': 'NumPy Broadcasting & Shapes',
  'pandas-dataframes': 'pandas DataFrames & groupby',
  'python-type-hints-validation': 'Python Type Hints & Pydantic Validation',
  'python-async-concurrency': 'Python asyncio, Threads & the GIL',
  'owasp-llm-top-10': 'OWASP Top 10 for LLM Applications',
  'ai-threat-modeling': 'AI Threat Modeling (STRIDE for AI Systems)',
  'insecure-output-handling': 'LLM Output Handling & Data Leakage',
  'privacy-attacks-differential-privacy': 'Membership Inference & Differential Privacy',
  'agent-security': 'AI Agent Security & Least Privilege',
  'mcp-security': 'MCP Security (Model Context Protocol)',
  'secure-sdlc-security-testing': 'Secure SDLC: SAST vs DAST vs SCA',
  'cryptography-post-quantum': 'Encryption, Signatures & Post-Quantum Cryptography',
  'ai-risk-management-frameworks': 'NIST AI RMF & ISO 42001',
  'eu-ai-act': 'The EU AI Act',
  'dora-operational-resilience': 'DORA (Digital Operational Resilience Act)',
  'eu-cyber-regulations': 'NIS2 vs Cyber Resilience Act vs Cybersecurity Act',
  'spec-driven-development': 'Spec-Driven Development',
};
const usSpelling = (t) => t.replace(/isation/g, 'ization').replace(/iser/g, 'izer').replace(/ising/g, 'izing').replace(/eighbour/g, 'eighbor');
export const searchName = (id, title) => SEARCH_NAME[id] || usSpelling(title);

export function homeMeta() {
  return {
    title: `Learn AI Visually: Free Animated AI Course | ${brand}`,
    description: `Learn AI from scratch with ${PUBLISHED.length} free animated lessons: Python, machine learning, deep learning, transformers, LLMs, RAG, AI agents and AI security, step by step.`,
  };
}
export function curriculumMeta() {
  return {
    title: `AI & Machine Learning Curriculum: ${PUBLISHED.length} Concepts Explained | ${brand}`,
    description: `The full map for learning AI: ${PUBLISHED.length} concepts in ${PUBLISHED_TRACKS.length} tracks, from Python and gradient descent to transformers, RAG, agents, MLOps and AI security, each one animated.`,
  };
}
export function pathMeta(id) {
  const p = PATHS.find((x) => x.id === id);
  const n = publishedIn(id).length;
  return {
    title: `${ROADMAP[id]}: ${n} Free Animated Lessons | ${brand}`,
    description: clip(`A step-by-step ${ROADMAP[id].toLowerCase()} from zero: ${n} animated lessons in learning order. ${p.blurb}`, 200),
  };
}
/** `lesson` is the loaded lesson module if available (for its tagline), else undefined. */
export function lessonMeta(meta, lesson) {
  const title = lesson?.title || meta.title;
  const tagline = lesson?.tagline || meta.blurb;
  return {
    title: `${searchName(meta.id, title)} Explained Visually | ${brand}`,
    description: clip(`${tagline} Animated step by step, with the maths, the tools and the pitfalls.`, 200),
  };
}
export const newsMeta = () => ({ title: `Latest AI News: Top 10 From Anthropic, OpenAI, Google and More | ${brand}`, description: 'The ten most discussed announcements from official AI sources in the last two weeks, plus the newest releases of the official AI developer kits. Loads in your browser when you choose.' });
export const reviewMeta = () => ({ title: `Review: Your Daily Quiz | ${brand}`, description: 'The quiz questions due for review today, from every lesson you played. Spaced review keeps what you learnt.' });
export const updatesMeta = () => ({ title: `What's New: Course Updates | ${brand}`, description: 'New lessons, paths and improvements to the free animated AI course, newest first. Follow along with the RSS feed.' });
export const notFoundMeta = () => ({ title: `Page not found | ${brand}`, description: '' });
export const legalMeta = (doc) => ({ title: `${doc.title} | ${brand}`, description: doc.lede });

/** Every indexable route, for the sitemap. */
export function allRoutes(readyIds) {
  const ready = new Set(readyIds);
  return ['', 'curriculum/', ...PATHS.map((p) => routeOf.path(p.id)), ...PUBLISHED.filter((l) => ready.has(l.id)).map((l) => routeOf.learn(l.id)), routeOf.news(), routeOf.updates(), routeOf.privacy(), routeOf.terms()];
}

/** Answer-first questions shown on the home page (and baked into its static HTML). */
export const FAQ = [
  {
    q: "What is the best way to learn AI from scratch?",
    a: "Learn the mechanisms in order, and see each one work before you read about it. Start with a little Python, then the maths you can see (vectors, matrices, gradients, probability), then how models learn from data, then deep learning, then transformers and large language models, and finally the engineering patterns built on top: retrieval, tools, agents, evaluation and security. Every lesson here is one of those mechanisms, animated step by step with real numbers.",
  },
  {
    q: "Do I need strong maths or coding to start learning AI?",
    a: "No. School algebra is enough to begin, and you do not need to write code to follow a lesson. If you have never programmed, the Python for AI path starts from your very first variable and shows what each line does inside the computer. The maths track then animates the few ideas the rest depends on, and every later lesson reuses them.",
  },
  {
    q: "Do I need to learn Python for AI?",
    a: "If you want to build or train anything yourself, yes: almost every AI library, notebook and tutorial is written in Python. You do not need all of the language. You need variables, lists and dictionaries, loops, functions and classes, then NumPy arrays and pandas tables. The Python for AI path covers exactly those, each as a short animation.",
  },
  {
    q: "Is this AI course really free?",
    a: "Yes. Every lesson is free to use, with no sign-up, no ads and no tracking, and your progress is stored only in your own browser. The code and the lesson content belong to the author: you are welcome to learn from the site, teach with it and link to it, but copying or reusing it elsewhere needs permission.",
  },
  {
    q: "Can I follow this if I am older, or not from a technical background?",
    a: "Yes. Lessons use plain words and go one small step at a time; press Next to move at your own pace instead of Play. Under Display in the top bar you can make the text larger, switch to a high-contrast or low-glare theme, choose an easy-to-read font, and slow down or stop the animations. It works on phones, tablets, laptops and large screens.",
  },
  {
    q: "Which path should I choose?",
    a: "Start with Python for AI if you have never coded. To build products on existing models, choose AI Engineer, or narrow it to Prompt & Context Engineer or AI Agents Developer. To train and serve models, choose AI / ML Engineer, or MLOps Engineer if you care most about running them in production. To work with data, choose Data Analyst (questions and dashboards) or Data Scientist (statistics, experiments and models). For security, choose AI Security Engineer, or AI Red Teamer if you want to test systems as an attacker would. Choose Forward Deployed Engineer to make AI work inside a customer's environment. The paths share lessons, so switching later costs little.",
  },
  {
    q: "How do I become an AI security engineer?",
    a: "First understand how the systems work: models, retrieval and agents. Then learn how each part is attacked and defended: prompt injection, insecure output handling, data poisoning, adversarial examples, model extraction, privacy attacks, agent and MCP risks and the AI supply chain. Finally learn the frameworks an auditor will ask about: the OWASP Top 10 for LLM applications, MITRE ATLAS, the NIST AI Risk Management Framework, ISO/IEC 42001, the EU AI Act, DORA, NIS2 and the Cyber Resilience Act. The AI Security Engineer path follows that order.",
  },
  {
    q: "What is a forward deployed engineer?",
    a: "A forward deployed engineer is a software engineer who works directly with a customer to make a product solve that customer's real problem: framing the problem, connecting to their data and systems, deploying inside their security constraints, measuring the outcome, and feeding what was learned back into the product. For AI products the role combines AI engineering with delivery craft.",
  },
  {
    q: "What is spec-driven development?",
    a: "Spec-driven development means writing down what to build and why, as a specification with acceptance criteria, before any code is written. An AI coding agent then turns the spec into a plan, the plan into small tasks, and builds and checks each task against the spec. When requirements change you change the spec first. It replaces prompt-and-hope coding with something you can review and repeat.",
  },
  {
    q: "How is this different from other AI courses and roadmaps?",
    a: "It is technology-agnostic and visual. Tools change every year, so each lesson first shows the underlying mechanism running on small numbers you can check by hand, and only then names the libraries and services that implement it and where the idea sits in an end-to-end pipeline.",
  },
];
