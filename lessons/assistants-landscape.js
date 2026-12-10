// Three layers of an AI assistant: the app you use, the model behind it, and
// the API developers use to reach the same model. The next-token numbers are
// computed with softmax from the scores below.
const PROVIDERS = {
  OpenAI: {
    maker: 'OpenAI', app: 'ChatGPT', family: 'GPT models', api: 'OpenAI API',
    say: 'OpenAI: the ChatGPT app, the GPT family of models, and the OpenAI API',
  },
  Anthropic: {
    maker: 'Anthropic', app: 'Claude apps', family: 'Claude models', tiers: 'Fable, Opus, Sonnet and Haiku', api: 'Claude API',
    say: 'Anthropic: the Claude apps, the Claude family of models, and the Claude API',
  },
  Google: {
    maker: 'Google', app: 'Gemini app', family: 'Gemini models', api: 'Gemini API',
    say: 'Google: the Gemini app, the Gemini family of models, and the Gemini API',
  },
  Microsoft: {
    maker: 'Microsoft', app: 'Microsoft Copilot', family: 'several, picked by a router', api: 'Microsoft Foundry', apiSay: 'Microsoft Foundry',
    say: 'Microsoft: the Copilot app, a router choosing among models such as OpenAI\'s GPT (and Anthropic\'s Claude in some work plans), and Microsoft Foundry for developers',
  },
  'Open-weight': {
    maker: 'Meta, Mistral and others', app: 'any app you choose', family: 'Llama, Mistral, others', api: 'your server or a host',
    say: 'Open-weight models such as Llama and Mistral: you download the model and run it in any app, on your own computer or a hosting service',
  },
};
const CANDIDATES = ['Paris', 'Lyon', 'the', 'a'];
const SCORES = [5.0, 2.2, 1.4, 0.8];
const FEATURES = ['chat history', 'file uploads', 'web search', 'voice', 'memory'];
const DIFFERS = ['training data and tuning', 'context window size', 'tools it can call', 'app features and plans'];

export default {
  id: 'assistants-landscape',
  title: 'Chatbots, models and providers',
  tagline: 'ChatGPT, Claude, Gemini and Copilot are apps. Behind each is a model family, and developers reach those models through an API.',

  mechanism: [
    {
      h: 'Three layers with one name',
      p: [
        'The word "Claude" or "Gemini" can mean three different things. The app is the website or phone app you type into, with its buttons, chat history and settings. The model is the trained neural network that writes the text. The API (application programming interface) is the door that lets a developer\'s program send text to the same model and get text back.',
        'Providers often give all three the same brand name, which is why they are easy to mix up. A feature such as saved chats or a "memory" setting belongs to the app. How well the answer is written depends mostly on the model.',
      ],
    },
    {
      h: 'What happens when you press send',
      p: [
        'The app packs your message together with the earlier conversation and its own hidden instructions into one request, and sends it to the provider\'s servers. There the model reads the whole request as tokens (small pieces of words) and predicts the next token, then the next, until the answer is complete. The app then shows the answer to you.',
        'Every assistant in this lesson works this way. The model never runs on its own: it only continues text that the app or a program has sent it.',
      ],
      formula: 'your message + history + app instructions → model predicts tokens one by one → answer shown in the app',
    },
    {
      h: 'Why the products differ',
      p: [
        'They differ in four main places. Training: each model learned from different data and was tuned with different feedback, so styles and strengths vary. Context window: how much text the model can read at once. Tools: whether the app lets the model search the web, run code or make images. Product features: projects, memory, voice, plans and limits.',
        'These change often. Model names and limits in this lesson are named as families, not version numbers, and the lineups described are as of December 2026. Check the provider\'s own pages for what is current.',
      ],
    },
    {
      h: 'Open-weight models',
      p: [
        'Some companies publish a model\'s weights (the learned numbers inside it) so anyone can download and run it. Meta\'s Llama models and several Mistral models are examples. You can run them on your own computer or server, so your text need not leave your machine, but you supply the hardware and the app around it.',
        'Open-weight is not always the same as open-source. Each model comes with its own licence: some Mistral models use the Apache 2.0 licence, while Llama downloads require accepting Meta\'s licence terms.',
      ],
    },
  ],

  toolsNote: 'Products as of December 2026. Each one is an app, a model family and a developer API; none is "the best" for everything.',
  tools: [
    { name: 'ChatGPT', kind: 'app · OpenAI', note: 'OpenAI\'s assistant app. It sends your chat to OpenAI\'s GPT family of models; developers reach the same family through the OpenAI API.' },
    { name: 'Claude', kind: 'app · Anthropic', note: 'Anthropic\'s apps for web, desktop and phone. They run Claude models, offered in tiers named Fable, Opus, Sonnet and Haiku; developers use the Claude API or cloud platforms that host Claude.' },
    { name: 'Gemini', kind: 'app · Google', note: 'Google\'s assistant app, running Gemini models, from larger reasoning models to smaller, faster ones. Developers call the same models through the Gemini API, starting in Google AI Studio.' },
    { name: 'Microsoft Copilot', kind: 'app · Microsoft', note: 'Microsoft\'s assistant, in the Copilot app and in Microsoft 365 apps such as Word, Outlook and Teams. By default a router picks which model answers; it uses OpenAI models, and Anthropic models in some licensed work plans. Developers use Microsoft Foundry.' },
    { name: 'Llama', kind: 'open-weight · Meta', note: 'A family of models whose weights can be downloaded, after accepting Meta\'s licence, and run on your own hardware or by a hosting company.' },
    { name: 'Mistral', kind: 'open-weight and app', note: 'A French company that publishes some models with open weights under Apache 2.0, and runs its own assistant app, Vibe, formerly called Le Chat.' },
    { name: 'Hugging Face Hub', kind: 'model hub', note: 'A website that stores open-weight models with their licences, so they can be downloaded and run with free software.' },
  ],

  pipeline: {
    stages: ['You type', 'App adds history and instructions', 'Request to provider', 'Model predicts tokens', 'App shows answer'],
    active: 3,
    note: 'The app is everything around the model. Change the app and the features change; change the model and the quality of the writing changes.',
  },

  pitfalls: [
    'Thinking the app and the model are one thing. Two apps can run the same model, and one app can switch models without telling you, as Copilot\'s router does.',
    'Assuming a feature is part of the model. Saved chats, memory and file upload limits are app features; an API call to the same model has none of them unless the developer builds them.',
    'Comparing products by name alone. Each provider has several model tiers, and free and paid plans may use different ones. Check which model actually answered.',
    'Trusting old comparisons. Model lineups change every few months, so a ranking from last year says little about today.',
  ],

  takeaways: [
    'Each assistant has three layers: the app, the model family behind it, and an API for developers.',
    'All of them work the same way underneath: the model reads your text as tokens and predicts the next token, over and over.',
    'They differ in training, context window size, tools and product features, and these change often.',
    'Open-weight models can be downloaded and run by anyone, under the licence that comes with them.',
  ],

  sources: [
    { title: 'Anthropic documentation: Models overview', url: 'https://platform.claude.com/docs/en/about-claude/models/overview' },
    { title: 'OpenAI documentation: Models', url: 'https://developers.openai.com/api/docs/models' },
    { title: 'Google AI Studio documentation: Gemini models', url: 'https://aistudio.google.com/docs/models' },
    { title: 'Microsoft Learn: What is Microsoft Copilot? (model selection)', url: 'https://learn.microsoft.com/en-us/copilot/plan/copilot-overview' },
    { title: 'Hugging Face: Meta Llama models', url: 'https://huggingface.co/meta-llama' },
  ],

  build(s) {
    const key = s.select('provider', { label: 'Provider', options: Object.keys(PROVIDERS), value: 'OpenAI' });
    const P = PROVIDERS[key];
    const open = key === 'Open-weight';
    const probs = s.u.softmax(SCORES);
    const pct = probs.map((p) => Math.round(p * 100));
    const top = CANDIDATES[0];

    // ---- layout: two doors on the left, one model in the middle, a panel on the right
    const MX = 655, MY = 300, PX = 880;
    const ask = s.text({ x: 300, y: 36, size: 17, weight: 600, text: '“What is the capital of France?”' });
    const user = s.box({ x: 85, y: 130, w: 130, h: 70, label: 'You', sub: 'type a question', tone: 'blue', size: 18 });
    const app = s.box({ x: 330, y: 130, w: 240, h: 90, label: 'App', sub: P.app, tone: 'blue', size: 20 });
    const dev = s.box({ x: 85, y: 470, w: 130, h: 70, label: 'Developer', sub: 'their program', tone: 'teal', size: 17, opacity: 0 });
    const api = s.box({ x: 330, y: 470, w: 240, h: 90, label: 'API', sub: P.api, tone: 'teal', size: 20, opacity: 0 });
    const model = s.box({ x: MX, y: MY, w: 240, h: 130, label: 'Model', sub: P.family, tone: 'violet', size: 22, opacity: 0 });
    const uA = s.arrow({ from: user, to: app, tone: 'blue', opacity: 0, progress: 0 });
    const aM = s.arrow({ from: app, to: model, fromSide: 'right', toSide: 'top', tone: 'blue', width: 2.5, opacity: 0, progress: 0 });
    const dA = s.arrow({ from: dev, to: api, tone: 'teal', opacity: 0, progress: 0 });
    const pM = s.arrow({ from: api, to: model, fromSide: 'right', toSide: 'bottom', tone: 'teal', width: 2.5, opacity: 0, progress: 0 });
    const row1 = s.tokens(FEATURES.slice(0, 3), { x: 330, y: 215, gap: 8, size: 14, tone: 'blue' });
    const row2 = s.tokens(FEATURES.slice(3), { x: 330, y: 255, gap: 8, size: 14, tone: 'blue' });
    const feats = [...row1, ...row2];
    feats.forEach((f) => f.set({ opacity: 0, h: 32 }));
    const pkt = s.packet({ x: 330, y: 130, r: 9, opacity: 0 });
    const pkt2 = s.packet({ x: 330, y: 470, r: 9, opacity: 0, tone: 'teal' });
    const AT_MODEL = { x: MX - 90, y: MY - 40 };

    const intro = s.text({ x: PX, y: 300, size: 19, tone: 'muted', text: 'One brand name,\nthree layers:\n\nthe app you use,\nthe model behind it,\nthe API for developers.' });
    const bars = s.bars({ x: PX, y: 290, w: 200, h: 270, values: probs.map((p) => s.u.round(p, 2)), labels: CANDIDATES, digits: 2, tone: 'violet', hl: 0, hlTone: 'amber', showValues: true, title: 'next-token probability', opacity: 0 });
    const reply = s.text({ x: 615, y: 420, size: 17, weight: 600, tone: 'green', text: '“The capital of France is Paris.”', opacity: 0 });
    const diff = s.frame({ x: PX, y: 300, w: 220, h: 220, label: 'where they differ', tone: 'amber', opacity: 0 });
    const diffList = s.text({ x: PX, y: 305, size: 16, text: DIFFERS.map((d) => d.replace(' and ', '\nand ')).join('\n\n'), opacity: 0 });
    const card = s.text({ x: PX, y: 300, size: 17, weight: 600, opacity: 0, text: `${key}\n\napp:\n${P.app}\n\nmodel family:\n${P.family.replace(' (', '\n(')}\n\ndeveloper door:\n${P.api}` });

    s.step('You use an app', 'When you open ChatGPT, Claude, Gemini or Copilot you are using an app: a website or phone program. You type a question into it. The app is not the part that writes the answer.', () => {
      user.pulse();
    });

    s.step('The app has features', 'The app gives you buttons and settings: saved chats, file uploads, web search, voice, memory. These features belong to the app, and they differ from one product to another.', () => {
      uA.set({ opacity: 1, progress: 1 });
      feats.forEach((f) => f.show());
      app.glow();
    });

    s.step('A request goes out', `When you press send, the app packs your message with the earlier chat and its own hidden instructions into one request, and sends it to the model: ${open ? 'on your own computer, or on a server you or a host runs' : 'over the internet to the provider\'s computers'}.`, () => {
      app.glow(false);
      model.show();
      aM.set({ opacity: 1, progress: 1 });
      pkt.set({ opacity: 1, ...AT_MODEL });
    });

    s.step('The model predicts a token', `The model reads the request as tokens, small pieces of words, and scores every possible next token. Here “${top}” gets a probability of ${probs[0].toFixed(2)}, about ${pct[0]}%, so it is the likely next word.`, () => {
      intro.hide();
      bars.show();
      model.glow();
    });

    s.step('Again and again', `The chosen token is added to the text and the model predicts the next one, until the answer is complete. Every assistant in this lesson writes this way: one token at a time, ${CANDIDATES.length} candidates shown here out of many thousands.`, () => {
      reply.show();
    });

    s.step('The answer comes back', 'The finished text travels back to the app, which shows it to you and saves it in your chat history. The model itself keeps nothing; the app stores the conversation.', () => {
      model.glow(false);
      aM.set({ tone: 'green' });
      pkt.set({ x: 228, y: 100, tone: 'green' });
      reply.set({ x: 330, y: 300 });
    });

    s.step('The model family', open
      ? 'Open-weight models such as Llama and Mistral are files you can download. Anyone can run them on a computer or a hosting service, inside whatever app they choose, under the licence that comes with them.'
      : key === 'Microsoft'
        ? 'Microsoft Copilot does not use one family. By default a router picks a model for each request, a quick one for simple questions and a deeper reasoning one for hard ones, from partners such as OpenAI.'
        : `${P.maker} trains the model. The model family behind this app: ${P.family}${P.tiers ? `, in tiers named ${P.tiers}` : ''}. A family has larger, slower tiers and smaller, faster ones, and the app may pick a tier for you.`, () => {
      pkt.hide();
      bars.hide(); reply.hide();
      aM.set({ tone: 'blue' });
      model.glow();
      s.spotlight(model, app, aM);
    });

    s.step('A second door: the API', `Developers do not use the app. Their program sends text straight to the model through the API${open ? ', which for an open-weight model is a server you or a host runs' : `, here ${P.apiSay || `the ${P.api}`}`}. ${open ? 'They pay for the computer it runs on' : 'They pay per token used'} and get plain text back.`, () => {
      s.spotlight();
      model.glow(false);
      dev.show(); api.show();
      dA.set({ opacity: 1, progress: 1 });
      pM.set({ opacity: 1, progress: 1 });
      pkt2.set({ opacity: 1, x: MX + 90, y: MY + 40 });
    });

    s.step('Same model, two doors', 'A request through the app and one through the API can reach the same model. The API has none of the app\'s features: no saved chats, no memory, no upload button, unless the developer builds them.', () => {
      pkt.set({ opacity: 1, ...AT_MODEL, tone: 'amber' });
      pkt2.set({ x: 228, y: 440 });
      feats.forEach((f) => f.set({ tone: 'muted' }));
    });

    s.step('Where they differ', `All of them predict the next token. They differ in ${DIFFERS.length} places: what each model learned and how it was tuned, how much text it reads at once, which tools it can use, and what the app offers on each plan.`, () => {
      pkt.hide(); pkt2.hide();
      feats.forEach((f) => f.set({ tone: 'blue' }));
      diff.show(); diffList.show();
    });

    s.step('Your provider', `${P.say}. Names and lineups change often; these are as of December 2026.`, () => {
      diff.hide(); diffList.hide();
      card.show();
      [app, model, api].forEach((b) => b.glow());
    });

    s.step('The whole picture', 'Three layers: the app you use, the model that writes, the API for programs. Choose an app for its features, and remember that the answer itself always comes from a model predicting tokens.', () => {
      [app, api].forEach((b) => b.glow(false));
      ask.set({ tone: 'muted' });
    });
  },
};
