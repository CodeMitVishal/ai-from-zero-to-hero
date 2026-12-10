// updates.js — the public changelog: what changed on the site, newest first.
// Shown at /updates/, on the home page (latest entry) and in /feed.xml (RSS) for anyone who follows along.
// Add one entry per release, at the top. Keep it short and written for learners, not developers.
export const UPDATES = [
  {
    date: '2026-12-10',
    title: 'Find any lesson in a few keystrokes',
    items: [
      'A new Search button in the top bar, on every page and on phones too, finds a lesson by its name, its one-line summary or its track. Type "attention", "overfitting" or "RAG" and pick from the list.',
      'On a keyboard, press / or Ctrl+K to open it, the arrow keys to move and Enter to open a lesson. Lessons you have finished are ticked.',
    ],
  },
  {
    date: '2026-12-10',
    title: 'Each lesson now fits on one screen, and the quiz stays still',
    items: [
      'On a laptop or desktop you now see the whole lesson at once: the steps and your progress on the left, the animation in the middle, and the explanation and inputs on the right. No more scrolling between the picture and the text.',
      'Tablets show the picture and the explanation side by side. On phones the picture, player and explanation come first, and the steps and inputs open with a tap.',
      'The quiz keeps its place: moving to the next question no longer moves the page. After a wrong answer you can replay the step that explains it right inside the quiz, or choose to open that step in the lesson. Nothing takes you away on its own.',
    ],
  },
  {
    date: '2026-12-10',
    title: 'The quiz is the last step of every lesson, and a better fit on phones',
    items: [
      'Every lesson now counts its quiz as the final step: a lesson with 11 animation steps shows "Step 12 of 12: Test your knowledge". After the last animation step, Next turns into Quiz, and the questions appear right where the animation was, so you never have to scroll away from the lesson. Back takes you to the animation again.',
      'On phones the whole animation now fits the screen. Tap the magnifier to enlarge it and swipe to read small labels. The player buttons sit in two tidy rows, and the home carousel shows "2 / 14" instead of rows of dots.',
      'The layout buttons only appear while you are arranging a lesson, and long code names wrap instead of making the page wider than small screens.',
      'Every lesson animation was checked step by step on small and large phones, phones held sideways, tablets, laptops and wide screens. Two labels that overlapped in "Derivatives and gradients" now sit apart, and the page footer is tidier.',
    ],
  },
  {
    date: '2026-12-10',
    title: 'A quiz game at the end of every lesson',
    items: [
      'Every lesson now ends with five quick questions. See at once whether you were right and why; questions you miss come back at the end of the round.',
      'Picture questions play the lesson\'s own animation and ask what is happening. Get one wrong and "Watch step N again" replays exactly the part of the animation that explains it.',
      'Earn points, combos for answers in a row, up to three stars per lesson and a daily streak.',
      'Questions return for a short review after 1, 3, 7, 16 and 35 days on the new Review page, the proven way to remember what you learnt. Saved in your browser only.',
    ],
  },
  {
    date: '2026-12-10',
    title: 'Arrange lessons your way, and live AI news',
    items: [
      'Layout button on every lesson: drag the picture, explanation and panels into any order, resize any block by dragging its corner (a third, half, two thirds or full width, and taller pictures or bigger text). Saved in your browser only.',
      'Lesson layout is now free-form: drag any block by its title bar (mouse or finger) and the page rearranges as you move. Drop it beside a narrower block and it fits itself into the space; blocks stack under each other with no gaps. Drag the blue corner to make any block wider, narrower or taller.',
      'The bottom of every page shows which version of the site you are on, and a Reload bar appears when a newer version has been published.',
      'The home page shows lesson pictures in a turning 3D carousel instead of a scrolling strip, and the steps list no longer scrolls inside a box.',
      'AI news: the ten most discussed announcements from official AI sources in the last two weeks, plus new versions of the official AI developer kits. It loads in your browser only when you choose.',
    ],
  },
  {
    date: '2026-12-10',
    title: 'Working with AI assistants, five new paths and easier reading',
    items: [
      'New track: Working with AI assistants. How ChatGPT, Claude, Gemini and Copilot work, how to ask them well, how to check their answers, coding assistants, your first API call, and what happens to your data.',
      'Five new learning paths, each based on a public roadmap: MLOps Engineer, Prompt & Context Engineer, AI Agents Developer, AI Red Teamer and Data Analyst. A sixth, Working with AI Assistants, is for everyday users.',
      'Paths are now focused: each one shows only the lessons its role needs, with a pointer to Python for AI if you are new to coding.',
      'Lessons are easier to read: a larger animation, clearer step captions, and one article instead of tabs, starting with the key points.',
    ],
  },
  {
    date: '2026-11-29',
    title: 'Python, AI security and display settings',
    items: [
      'New tracks: Python for AI (14 lessons) and AI security & governance (19 lessons), plus spec-driven development.',
      'Every lesson was reviewed again against papers and official documentation.',
      'Display settings: four themes, six colours, four fonts, larger text and calmer or no animation.',
      'Privacy notice, terms, and a live visitor counter that stays off unless you turn it on.',
    ],
  },
  {
    date: '2026-11-28',
    title: 'AI from Zero to Hero is live',
    items: [
      '95 animated lessons in eight tracks, from vectors to deployed AI agents, with paths for AI Engineer, Forward Deployed Engineer, AI / ML Engineer and Data Scientist.',
    ],
  },
];
