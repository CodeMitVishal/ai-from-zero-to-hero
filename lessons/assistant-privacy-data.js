// What happens to a message typed into an AI assistant, for personal and business plans.
// Only statements confirmed on the providers' own pages (December 2026) are drawn as definite;
// anything that varies by provider or setting is drawn as "depends" (amber).
const PLANS = {
  consumer: { label: 'Personal plan (free or paid)' },
  business: { label: 'Business, enterprise or API' },
};
// Training by default, per provider, as each provider's page described it in December 2026.
const TABLE = {
  consumer: [
    ['OpenAI', 'on unless you turn it off'],
    ['Anthropic', 'your choice in settings'],
    ['Google', 'depends on your settings'],
    ['Microsoft', 'check your settings'],
  ],
  business: [
    ['OpenAI', 'not by default'],
    ['Anthropic', 'not by default'],
    ['Google', 'not without permission'],
    ['Microsoft', 'not for foundation models'],
  ],
};
const NEVER = [
  'x passwords, PINs and API keys',
  'x bank, card and ID numbers',
  'x other people\'s personal details',
  'x confidential work data, unless your',
  '  employer\'s approved plan allows it',
  '? your own health or legal details: think first',
];
const RIGHTS = ['be informed', 'access your data', 'have it corrected', 'have it erased', 'object to some uses', 'take it elsewhere'];

export default {
  id: 'assistant-privacy-data',
  title: 'Privacy and your data',
  tagline: 'What you type is sent to the provider, stored, sometimes reviewed and sometimes used for training. Plans and settings decide which.',

  mechanism: [
    {
      h: 'Your message leaves your device',
      p: [
        'When you press send, the message, and any file you attached, travels over an encrypted connection to the provider\'s servers. The model runs there, not on your phone or laptop. The reply comes back the same way.',
        'The provider keeps a copy, at least for a while: to show your chat history, to check for misuse, and in some cases to improve its models. What happens after that depends on the product, your plan and your settings.',
      ],
    },
    {
      h: 'Personal plans: settings decide a lot',
      p: [
        'ChatGPT may use personal-plan chats to train models unless you switch off "Improve the model for everyone" in Data controls; temporary chats are not used for training. Claude asks you to choose with its Model Improvement setting, and incognito chats are not used. Gemini says a subset of chats is read by human reviewers, kept for up to three years, and that training depends on your settings.',
        'Feedback is a common exception: rating an answer with a thumb can make that conversation available for training even if you opted out. Details change often, so check your own plan\'s settings rather than relying on a summary.',
      ],
    },
    {
      h: 'Business and API plans: different terms',
      p: [
        'OpenAI and Anthropic say they do not train on inputs and outputs from their business products and API by default. Google says Workspace does not use customer data to train models without permission, and that it is not reviewed by people outside your organisation without permission. Microsoft says prompts and responses in Copilot with enterprise data protection are not used to train foundation models.',
        'On a work plan your organisation controls retention, and administrators may be able to see conversations. Use the plan your employer has approved, under its rules.',
      ],
    },
    {
      h: 'Your rights',
      p: [
        'In the EU and the UK, data protection law (the GDPR; in the UK, the UK GDPR) gives you rights over personal data an organisation holds about you, including the rights to be informed, to access it, to have it corrected or erased, and to object to some uses. Each provider\'s privacy page explains how to make a request. Rights have conditions; erasure, for example, is not absolute.',
        'This lesson is general guidance as of December 2026, not legal advice.',
      ],
    },
  ],

  toolsNote: 'These are the controls to look for. Their names and defaults change, so open your own settings and read what they say today.',
  tools: [
    { name: 'ChatGPT Data controls', kind: 'OpenAI setting', note: '"Improve the model for everyone" decides whether personal-plan chats may be used for training. Temporary chats are left out of training. OpenAI\'s Privacy Portal offers a "Do not train on my content" request.' },
    { name: 'Claude privacy settings', kind: 'Anthropic setting', note: 'The Model Improvement setting decides whether chats and coding sessions on Free, Pro and Max plans may be used to improve Claude. Incognito chats are not used, even when it is on.' },
    { name: 'Gemini History', kind: 'Google setting', note: 'Controls whether chats are saved and used to improve Google services. Auto-delete defaults to 18 months and can be set to 3 or 36 months. With History off, chats are still kept for around two months.' },
    { name: 'Microsoft Copilot with a work account', kind: 'Microsoft', note: 'Enterprise data protection applies the organisation\'s contract terms, retention policies and audit. Prompts and responses are not used to train foundation models.' },
    { name: 'Business plans', kind: 'plans', note: 'ChatGPT Business and Enterprise, Claude for Work, Gemini in Google Workspace and similar plans come with business terms and admin controls. They are the place for company data, if your employer has approved them.' },
  ],

  pipeline: {
    stages: ['You type', 'Encrypted transfer', 'Provider servers', 'Answer', 'Stored', 'Checked or reviewed', 'Maybe used for training'],
    active: 4,
    note: 'Only the answer comes back to you. Everything after it happens on the provider\'s side, so your plan and your settings are the only levers you have.',
  },

  pitfalls: [
    'Assuming a chat is private because only you can see it in the app. The provider stores it, and some chats may be read by reviewers.',
    'Pasting a colleague\'s or a client\'s personal details. It is their data, and you may have no right to share it.',
    'Using a personal account for work. Company data then falls under consumer terms instead of your employer\'s contract.',
    'Thinking deleting a chat erases it at once. Providers keep deleted or reviewed chats for set periods before they are removed.',
    'Trusting a summary like this one forever. Settings, defaults and plan names change; check your plan\'s settings.',
  ],

  takeaways: [
    'Everything you type is sent to and stored by the provider; only the answer comes back.',
    'On personal plans, settings decide training use, and some chats may be read by reviewers.',
    'Business and API plans generally do not train on your data by default, and your organisation controls retention.',
    'Never paste passwords, keys, other people\'s personal data or confidential work data your employer has not approved.',
  ],

  sources: [
    { title: 'OpenAI Help Center, "How your data is used to improve model performance"', url: 'https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance' },
    { title: 'Anthropic Privacy Center, "Is my data used for model training?" (consumer plans)', url: 'https://privacy.claude.com/en/articles/10023580-is-my-data-used-for-model-training' },
    { title: 'Google, "Gemini Apps Privacy Hub"', url: 'https://support.google.com/gemini/answer/13594961' },
    { title: 'Microsoft Learn, "Enterprise data protection in Microsoft Copilot and Microsoft Copilot Chat"', url: 'https://learn.microsoft.com/en-us/copilot/plan/enterprise-data-protection' },
    { title: 'European Data Protection Board, "Data subject rights"', url: 'https://www.edpb.europa.eu/topics/key-gdpr-concepts/data-subject-rights_en' },
  ],

  build(s) {
    const planId = s.select('plan', { label: 'Your plan', options: Object.entries(PLANS).map(([value, p]) => ({ value, label: p.label })), value: 'consumer' });
    const improve = s.toggle('improve', { label: 'Improve-the-model setting on', value: true });
    const biz = planId === 'business';

    // ---- each path's state for this plan and setting: green = off or protected by default, amber = depends, rose = on
    const paths = [
      { label: 'Answer', sub: 'sent back to you', tone: 'green' },
      biz
        ? { label: 'Stored', sub: 'as long as your organisation sets', tone: 'amber' }
        : { label: 'Stored', sub: 'in your history until you delete it', tone: 'amber' },
      { label: 'Safety checks', sub: 'automated checks for misuse', tone: 'amber' },
      biz
        ? { label: 'Human review', sub: 'restricted by business terms', tone: 'green' }
        : { label: 'Human review', sub: 'possible: Google reviews a subset', tone: 'rose' },
      biz
        ? { label: 'Training', sub: 'not used by default', tone: 'green' }
        : improve
          ? { label: 'Training', sub: 'may be used for future models', tone: 'rose' }
          : { label: 'Training', sub: 'not used, except feedback you send', tone: 'green' },
    ];
    const lit = paths.slice(1).filter((p) => p.tone !== 'green').length; // paths beyond the answer that keep or use your data
    const table = TABLE[biz ? 'business' : 'consumer'];
    const pad = (t, n) => t + ' '.repeat(Math.max(1, n - t.length));

    // ---- layout: you and the provider on the left, the five paths on the right, panels below
    const you = s.box({ x: 110, y: 150, w: 170, h: 60, label: 'You', sub: 'type and press send', tone: 'blue' });
    const msg = s.box({ x: 280, y: 250, w: 420, h: 52, label: '"Help me reply to my landlord', sub: 'about the broken boiler at 12 Elm Road"', tone: 'blue', size: 15 });
    const prov = s.box({ x: 440, y: 150, w: 200, h: 60, label: 'Provider\'s servers', sub: 'the model runs here', tone: 'violet', opacity: 0 });
    const link = s.arrow({ from: you, to: prov, opacity: 0, progress: 0, tone: 'blue', label: 'encrypted (HTTPS)' });
    const pk = s.packet({ x: 110, y: 150, r: 9, tone: 'blue', opacity: 0 });
    const py = (i) => 66 + 80 * i;
    const box = paths.map((p, i) => s.box({ x: 805, y: py(i), w: 330, h: 60, label: p.label, sub: p.sub, tone: p.tone, opacity: 0 }));
    const arr = paths.map((p, i) => s.arrow({ from: prov, to: box[i], fromSide: 'right', toSide: 'left', opacity: 0, progress: 0, tone: p.tone }));
    const back = s.arrow({ from: box[0], to: you, fromSide: 'left', toSide: 'top', opacity: 0, progress: 0, tone: 'green' });
    const panel = s.code({ x: 300, y: 400, w: 560, size: 15, title: '', lines: [''], opacity: 0 });
    const legend = s.text({ x: 805, y: 470, text: 'green: off or protected by default\namber: depends on plan or settings\nrose: can happen on this plan', size: 14, tone: 'muted', opacity: 0 });
    const disclaimer = s.text({ x: 500, y: 538, text: 'General guidance as of December 2026, not legal advice. Check your plan\'s settings.', size: 14, tone: 'muted' });

    const showPath = (i) => { box[i].show().pulse(); arr[i].set({ opacity: 1, progress: 1 }); };

    s.step('You type a message', 'You ask an assistant for help with a letter. Even this short message contains personal details: where you live and a dispute with your landlord. Here is what happens to it.', () => {
      msg.glow();
    });

    s.step('It leaves your device', 'When you press send, the message travels over an encrypted connection to the provider\'s servers, where the model runs. Encryption protects it on the way; once it arrives, the provider can read it.', () => {
      msg.glow(false);
      prov.show();
      link.set({ opacity: 1, progress: 1 });
      pk.set({ opacity: 1, x: 330, y: 150 });
    });

    s.step('The answer comes back', 'The model writes a reply and the provider sends it back to you. This is the only path you see. The other paths on the right happen on the provider\'s side.', () => {
      pk.set({ opacity: 0, x: 440 });
      showPath(0);
      back.set({ opacity: 1, progress: 1 });
    });

    s.step('It is stored', biz
      ? 'On a business plan the chat is kept for as long as your organisation\'s settings say. Administrators control retention and, on some plans, can see or export conversations.'
      : 'On a personal plan the chat is saved in your history so you can return to it. Deleting it removes it from view; providers then delete it from their servers after a set period.', () => {
      showPath(1);
      legend.show();
    });

    s.step('Checked for misuse', 'Providers run automated checks on messages to catch misuse of the service. A chat that is flagged can be kept longer than usual. This happens on every plan.', () => {
      showPath(2);
    });

    s.step('People may read some chats', biz
      ? 'Business terms restrict who at the provider may look at conversations, for example to support, abuse investigation or legal reasons. Google says Workspace data is not reviewed by people without permission.'
      : 'Some chats may be read by people. Google says a subset of Gemini chats is reviewed by human reviewers and kept for up to three years, and asks you not to enter anything you would not want a reviewer to see.', () => {
      showPath(3);
    });

    s.step('Training on your chats', biz
      ? 'OpenAI, Anthropic, Google and Microsoft all say business and API data is not used to train their models by default. On a work plan the setting belongs to your organisation, not to you.'
      : improve
        ? 'With the improve-the-model setting on, your chats may be used to train future models. In ChatGPT it is on unless you turn it off; Claude asks you to choose. Switch the setting off and watch this path change.'
        : 'With the setting off, new chats are not used for training. Feedback is an exception: rating an answer with a thumb can make that whole conversation available for training.', () => {
      showPath(4);
    });

    s.step('Provider by provider', `Training on ${biz ? 'business and API' : 'personal'} plans, as each provider described it in December 2026. ${biz ? 'All four say no by default, in slightly different words.' : 'No two work quite the same way, so open your own settings.'} Switch plans to compare.`, () => {
      panel.set({ opacity: 1, title: `training by default: ${biz ? 'business and API' : 'personal plans'}`, lines: table.map(([p, t]) => `${pad(p, 11)}${t}`), hl: [] });
      box[4].glow();
    });

    s.step('What never to paste', 'Some things should never go into a chat on any plan: passwords and keys, bank and ID numbers, other people\'s personal details, and confidential work data unless your employer\'s approved plan allows it.', () => {
      box[4].glow(false);
      panel.set({ title: 'never paste', lines: NEVER, hl: [0, 1, 2] });
    });

    s.step('Settings worth checking', biz
      ? 'On a work account, ask your IT or data protection team which assistant is approved and what it may be used for. Use the approved plan with your work login, not a personal account.'
      : 'Look for the improve-the-model setting, temporary or incognito chats, which ChatGPT and Claude leave out of training, and auto-delete for your history. Delete chats you no longer need.', () => {
      panel.set({
        title: biz ? 'on a work plan' : 'on a personal plan',
        lines: biz
          ? ['use the approved assistant', 'sign in with your work account', 'follow your data rules', 'ask before pasting client data']
          : ['improve-the-model setting', 'temporary or incognito chats', 'history auto-delete', 'delete what you do not need'],
        hl: [0],
      });
    });

    s.step('Your rights under GDPR', `In the EU and UK, the GDPR (in the UK, the UK GDPR) gives you rights over personal data held about you, including the rights to ${RIGHTS.slice(0, 4).join(', ')} and ${RIGHTS[4]}. Ask the provider through its privacy page.`, () => {
      panel.set({ title: 'your rights (GDPR)', lines: RIGHTS.map((r) => `right to ${r}`), hl: [1, 3] });
    });

    s.step('The whole path', `One message, five paths. On this plan ${lit === 4 ? 'all 4' : `${lit} of the 4`} paths after the answer keep or may use your data, depending on settings. The safest data is data you never typed. This is general guidance, not legal advice.`, () => {
      panel.set({ title: 'never paste', lines: NEVER, hl: [] });
      box.forEach((b) => b.glow(false));
      [msg, prov].forEach((b) => b.glow());
    });
  },
};
