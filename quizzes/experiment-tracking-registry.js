// Quiz for lessons/experiment-tracking-registry.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'A run logged its code version and hyperparameters but not its data version or random seed. What is the problem?',
    step: 2,
    a: 'It looks documented but cannot be reproduced',
    wrong: ['Its metrics cannot be compared with other runs', 'It cannot be registered as a model version', 'Its loss curve is no longer recorded'],
    why: 'Reproducing a run needs all its inputs: code, data, hyperparameters and seed. The same code on a different data snapshot or seed is a different experiment.',
  },
  {
    q: 'Suppose the version promoted in this step misbehaves in production. How is it rolled back?',
    show: 9, step: 10,
    a: 'Move the production alias back to the previous version',
    wrong: ['Retrain the previous version from its logged run', 'Overwrite the current version with the old weights', 'Copy the old model file into the serving path'],
    why: 'Serving asks for the model by name and alias. Rolling back moves the alias to v2 again: nothing is retrained, rebuilt or copied.',
  },
  {
    q: 'Run 4 used data v2 and a learning rate of 0.15, and its model was registered as v3. What validation loss did v3 reach?',
    step: 5,
    num: 0.3, tol: 0.005,
    why: 'Run 4 ended at 0.30, the best of the four runs. Because 0.30 beats v2\'s 0.34, the alias was moved to v3.',
  },
  {
    q: 'A new version has just been registered in this step. Which version does production serve right after?',
    show: 8, step: 8,
    a: 'Still v2, because the alias has not moved',
    wrong: ['v3, because it is the newest version', 'v3, because it has the lowest loss', 'None until the server is rebuilt'],
    why: 'Registering stores v3 with its lineage but changes nothing in production. The alias still points at v2, so v3 can be tested on its own first.',
  },
  {
    q: 'For an LLM application that trains no model, what does an experiment tracker record as the experiment?',
    step: 11,
    a: 'A prompt, model id and retrieval configuration scored on an eval set',
    wrong: ['The weights of the hosted model after each request', 'The full chat history of every user in production', 'The GPU type and memory used to serve the model'],
    why: 'When nothing is trained, the experiment is a configuration. You record the inputs and scores of every variant, compare them, and deploy by pointing a label at the chosen prompt version.',
  },
];
