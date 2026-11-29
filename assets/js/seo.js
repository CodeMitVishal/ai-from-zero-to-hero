// seo.js — page titles and descriptions, shared by the browser app (which updates
// them on navigation) and tools/build-pages.mjs (which bakes them into static HTML).
//
// Wording follows what people actually type: "learn ai", "how to learn ai",
// "ai for beginners", "<role> roadmap", and "<concept> explained".
import { SITE } from './site.js';
import { PATHS, TRACKS, ALL, pathLessons } from './curriculum.js';

const clip = (s, n) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, '')}…`);
const brand = SITE.name;

/** Route strings: '' (home), 'curriculum/', 'path/<id>/', 'learn/<id>/'. */
export const routeOf = {
  home: () => '',
  curriculum: () => 'curriculum/',
  path: (id) => `path/${id}/`,
  learn: (id) => `learn/${id}/`,
};

// How each role is searched for.
const ROADMAP = {
  'ai-engineer': 'AI Engineer Roadmap',
  fde: 'Forward Deployed Engineer Roadmap',
  'ml-engineer': 'Machine Learning Engineer Roadmap',
  'data-scientist': 'Data Scientist Roadmap',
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
};
const usSpelling = (t) => t.replace(/isation/g, 'ization').replace(/iser/g, 'izer').replace(/ising/g, 'izing').replace(/eighbour/g, 'eighbor');
export const searchName = (id, title) => SEARCH_NAME[id] || usSpelling(title);

export function homeMeta() {
  return {
    title: `Learn AI Visually: Free Animated AI Course | ${brand}`,
    description: `Learn AI from scratch with ${ALL.length} free animated lessons: machine learning, deep learning, transformers, LLMs, RAG and AI agents, explained step by step.`,
  };
}
export function curriculumMeta() {
  return {
    title: `AI & Machine Learning Curriculum: ${ALL.length} Concepts Explained | ${brand}`,
    description: `The full map for learning AI: ${ALL.length} concepts in ${TRACKS.length} tracks, from vectors and gradient descent to transformers, RAG, agents and MLOps, each one animated.`,
  };
}
export function pathMeta(id) {
  const p = PATHS.find((x) => x.id === id);
  const n = pathLessons(id).length;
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
export const notFoundMeta = () => ({ title: `Page not found | ${brand}`, description: '' });

/** Every indexable route, for the sitemap. */
export function allRoutes(readyIds) {
  const ready = new Set(readyIds);
  return ['', 'curriculum/', ...PATHS.map((p) => routeOf.path(p.id)), ...ALL.filter((l) => ready.has(l.id)).map((l) => routeOf.learn(l.id))];
}

/** Answer-first questions shown on the home page (and baked into its static HTML). */
export const FAQ = [
  {
    q: 'What is the best way to learn AI from scratch?',
    a: 'Learn the mechanisms in order, and see each one work before you read about it. Start with the maths you can see (vectors, matrices, gradients, probability), then how models learn from data, then deep learning, then transformers and large language models, and finally the engineering patterns built on top: retrieval, tools, agents and evaluation. Every lesson here is one of those mechanisms, animated step by step with real numbers.',
  },
  {
    q: 'Do I need strong maths or coding to start learning AI?',
    a: 'No. School algebra is enough to begin. The first track animates the few ideas the rest depends on, and every later lesson reuses them. You do not need to write code to follow a lesson; each one names the tools that implement the idea, so you know what to open when you want to practise.',
  },
  {
    q: 'Is this AI course really free?',
    a: 'Yes. All lessons are free, with no sign-up and no ads, and the whole site is open source. Your progress is stored only in your own browser.',
  },
  {
    q: 'Which path should I choose: AI Engineer, ML Engineer, Data Scientist or Forward Deployed Engineer?',
    a: 'Choose AI Engineer if you want to build products on top of existing models: prompts, retrieval, tools, agents and evals. Choose AI / ML Engineer if you want to train, tune and serve models yourself. Choose Data Scientist if you want to answer questions with data, statistics and experiments. Choose Forward Deployed Engineer if you want to take AI into a customer\'s real environment and make it work there. The paths share lessons, so switching later costs little.',
  },
  {
    q: 'What is a forward deployed engineer?',
    a: 'A forward deployed engineer is a software engineer who works directly with a customer to make a product solve that customer\'s real problem: framing the problem, connecting to their data and systems, deploying inside their security constraints, measuring the outcome, and feeding what was learned back into the product. For AI products the role combines AI engineering with delivery craft.',
  },
  {
    q: 'How is this different from other AI courses and roadmaps?',
    a: 'It is technology-agnostic and visual. Tools change every year, so each lesson first shows the underlying mechanism running on small numbers you can check by hand, and only then names the libraries and services that implement it and where the idea sits in an end-to-end pipeline.',
  },
];
