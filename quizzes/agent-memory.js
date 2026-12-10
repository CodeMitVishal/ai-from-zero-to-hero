// Quiz for lessons/agent-memory.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'One of the stored entries here is "always ask before booking". Which kind of memory is that?',
    show: 3, step: 3,
    a: 'Procedural memory',
    wrong: ['Semantic memory', 'Episodic memory', 'Short-term memory'],
    why: 'Procedural memory holds how to act. Semantic memory holds facts such as a diet, and episodic memory holds what happened, such as a booking on 12 May.',
  },
  {
    q: 'Why is the standing instruction loaded into every session instead of being retrieved by similarity like the other memories?',
    step: 6,
    a: 'It is small and always relevant, so it is pinned',
    wrong: ['Instructions cannot be turned into embeddings', 'It is stored in the model\'s weights instead', 'Similarity search only works on past events'],
    why: 'Procedural memory is small and always relevant, so it goes into the system prompt of every session. An instruction file such as CLAUDE.md or AGENTS.md works the same way.',
  },
  {
    q: 'The user says they now live in Munich, but the store only ever adds entries. What goes wrong in later sessions?',
    step: 4,
    a: 'Both cities are recalled and the model cannot tell which is true',
    wrong: ['The new city overwrites every other memory', 'The model updates its weights with the new city', 'The session fails because the store is full'],
    why: 'A store that only grows becomes wrong. New writes must update or expire what they contradict, so maintenance expires "Lives in Berlin" when the new city is written.',
  },
  {
    q: 'The question is compared with each stored memory. What score does the memory of the earlier booking at Tian get?',
    show: 7, step: 7,
    num: 0.99, tol: 0.005,
    why: 'The question is embedded and compared by cosine similarity. "12 May: booked a table at Tian" scores 0.99, while "Prefers window seats on trains" scores only 0.18, so the booking is among the top 3.',
  },
  {
    q: 'You want facts to carry the time they were valid, so a newer fact can supersede an older one. Which memory tool is built around that?',
    step: 4,
    a: 'Zep',
    wrong: ['Mem0', 'Letta (MemGPT)', 'Instruction files'],
    why: 'Zep builds a knowledge graph with time-stamped facts. The current Mem0 only adds memories, Letta keeps editable blocks plus an archive, and instruction files are loaded every session.',
  },
];
