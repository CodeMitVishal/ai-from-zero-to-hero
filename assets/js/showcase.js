// showcase.js — which lessons the home page shows off.
// Only ids that exist in curriculum.js and have a lesson file are used; the rest are skipped.

/** The animated carousel in the hero: each entry plays the first `steps` steps of that lesson, then moves on. */
export const SHOWCASE = [
  { id: 'self-attention', steps: 6 },
  { id: 'gradient-descent', steps: 6 },
  { id: 'python-variables-references', steps: 5 },
  { id: 'rag-pipeline', steps: 6 },
  { id: 'k-means', steps: 6 },
  { id: 'data-poisoning-backdoors', steps: 5 },
  { id: 'agent-loop', steps: 6 },
  { id: 'convolution-cnn', steps: 6 },
];

/** The picture reel under the hero: one still frame per lesson, roughly one from every track. */
export const REEL = [
  'python-lists-slicing', 'vectors-dot-product', 'classification-metrics', 'decision-trees', 'backpropagation',
  'tokenization-bpe', 'tool-calling', 'monitoring-drift', 'deployment-topologies', 'owasp-llm-top-10',
  'numpy-broadcasting', 'diffusion', 'spec-driven-development', 'eu-ai-act',
];
