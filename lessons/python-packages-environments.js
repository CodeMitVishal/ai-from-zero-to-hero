// Packages and virtual environments: what import does, what pip installs, why one shared
// install breaks with two projects, and how an environment per project plus a lock file fixes it.
const V1 = '1.26.4';   // the last NumPy 1.x release
const V2 = '2.3.0';    // an example NumPy 2.x release
// What "pip install pandas 'numpy<2'" really put into project A: the two requests plus
// everything pandas needs. Versions are a real, mutually compatible example set.
const LOCK = ['numpy==1.26.4', 'pandas==2.2.3', 'python-dateutil==2.9.0.post0', 'pytz==2024.2', 'six==1.16.0', 'tzdata==2024.2'];

export default {
  id: 'python-packages-environments',
  title: 'Packages & virtual environments',
  tagline: 'Where import looks, what pip really installs, and why every project gets its own environment.',

  mechanism: [
    {
      h: 'What import does',
      p: [
        'A module is a file of Python code. A package is a folder of modules. The line import numpy first looks in sys.modules, a dictionary of everything already loaded in this run of the program. If the name is there, the import is finished.',
        'If not, Python searches the folders listed in sys.path, in order: the folder of the script you ran, then the standard library that ships with Python, then site-packages, the folder where third-party packages live. The first match wins. Python runs that file once from top to bottom, keeps the resulting module object in sys.modules, and binds the name in your file.',
        'Two consequences follow. A file of your own called random.py or numpy.py sits earlier on the path and hides the real one. And because a module runs only once, every part of your program that imports it shares the same object.',
      ],
    },
    {
      h: 'What pip installs',
      p: [
        'pip is the installer that comes with Python. pip install numpy asks PyPI, the public Python Package Index, which files exist for that name, chooses one that fits your Python version, operating system and processor, downloads it, and unpacks it into site-packages. Nothing more mysterious happens: installing is copying files into a folder that is already on sys.path.',
        'The file is normally a wheel (ending .whl): a zip archive of ready-to-use files, including compiled code for libraries such as NumPy. If no wheel fits your machine, pip falls back to a source distribution and has to build it, which is slower and can fail without a compiler.',
        'A package can declare that it needs other packages. pip reads those requirements and installs them too, so asking for one library often brings in several.',
      ],
    },
    {
      h: 'One shared folder is the problem',
      p: [
        'site-packages can hold one folder called numpy, so one version. If project A was written for NumPy 1.x and project B needs NumPy 2, installing for one replaces the files the other relies on. The break shows up later, in whichever project you run next.',
        'A virtual environment removes the sharing. python -m venv .venv creates a folder containing its own site-packages, a small file named pyvenv.cfg that points back to the Python that made it, and a python command. Start Python through that command and sys.path leads to the private site-packages instead of the shared one. Activating an environment only puts its commands first in your terminal\'s search path, so that python and pip mean this environment\'s.',
      ],
    },
    {
      h: 'Pinning: the same versions next year',
      p: [
        'A request such as "numpy below 2" is a range. Which version it gives you depends on the day you install. A lock file removes that chance: it lists every installed package, including the ones pulled in indirectly, at one exact version, often with a checksum of the file. pip freeze > requirements.txt is a simpler first step: it pins the exact version of everything installed, but records no checksums, so it is not a full lock file. uv.lock, or the standard pylock.toml format (PEP 751, accepted in 2025), records the full resolved set together with file hashes.',
        'Install from the lock file and you get the same set on a laptop, a server, or a year later. For AI work this matters twice over: results that depend on library versions can be reproduced, and a model that worked in a notebook still works when deployed.',
      ],
    },
  ],

  toolsNote: 'All of these do the same three jobs: make an isolated environment, put the right files into it, and record exactly what went in. They differ in speed and in how much they do for you.',
  tools: [
    { name: 'venv', kind: 'standard library', note: 'Creates the environment folder: a private site-packages, a pyvenv.cfg pointing at the base Python, and activation scripts. It installs nothing itself. Environments are disposable: delete the folder and make it again.' },
    { name: 'pip', kind: 'installer', note: 'Works out which versions satisfy your requirements, downloads wheels from PyPI and unpacks them into the active environment\'s site-packages. pip freeze prints every installed package with its exact version.' },
    { name: 'uv', kind: 'project manager', note: 'One fast program that does the work of venv and pip and more: it creates .venv, resolves and installs packages using a shared download cache, writes the exact result to uv.lock, and can install Python itself.' },
    { name: 'conda', kind: 'package manager', note: 'Installs from its own channels rather than PyPI, and its packages are not limited to Python: it can install Python itself, compilers and GPU libraries. Each environment is a separate folder with its own Python.' },
    { name: 'Poetry', kind: 'project manager', note: 'Reads the dependencies you list in pyproject.toml, resolves them to exact versions, writes those to poetry.lock, and creates a virtual environment for the project to install them into.' },
    { name: 'PyPI', kind: 'package index', note: 'The public server pip, uv and Poetry download from. It stores each release of each project as wheels and source archives, and tells the installer which files exist.' },
  ],

  pipeline: {
    stages: ['Create environment', 'Install packages', 'Lock exact versions', 'Write and run code', 'Share the lock file', 'Rebuild on a server'],
    active: 2,
    note: 'Every AI project starts here, before any model is loaded. The environment and its lock file travel with the code, so the training script, the notebook and the deployed service all import exactly the same libraries.',
  },

  pitfalls: [
    'Installing into the system Python with a plain pip install. It works until a second project needs a different version, and then it breaks the first one silently.',
    'pip and python pointing at different installations. If import fails straight after a successful install, run python -m pip install so the installer is certainly the one that belongs to the Python you are running.',
    'Naming your own file after a library, such as random.py or openai.py. Your folder comes first on sys.path, so import finds your file instead of the real package.',
    'Committing the environment folder to version control. Commit the lock file; the .venv folder is rebuilt from it and is not portable between machines.',
    'Listing only loose ranges. Without pinned versions, the same install command can give a different result next month.',
  ],

  takeaways: [
    'import checks the sys.modules cache, then searches the folders in sys.path in order, runs the module once and caches it.',
    'pip install downloads a wheel from PyPI and unpacks it into site-packages. That is all installing is.',
    'One shared site-packages holds one version of each library, so each project gets its own virtual environment.',
    'A lock file pins every package to an exact version so the environment can be rebuilt identically anywhere.',
  ],

  sources: [
    { title: 'Python Language Reference: The import system', url: 'https://docs.python.org/3/reference/import.html' },
    { title: 'Python Standard Library: venv, creation of virtual environments', url: 'https://docs.python.org/3/library/venv.html' },
    { title: 'Python Packaging User Guide: Installing Packages', url: 'https://packaging.python.org/en/latest/tutorials/installing-packages/' },
    { title: 'uv documentation: Project structure and files (the lockfile)', url: 'https://docs.astral.sh/uv/concepts/projects/layout/' },
    { title: 'PEP 751: A file format to record Python dependencies for installation reproducibility (2025)', url: 'https://peps.python.org/pep-0751/' },
  ],

  build(s) {
    const last = s.select('last', {
      label: 'With one shared install: who ran pip last?',
      options: [{ value: 'B', label: `Project B (wants NumPy ${V2})` }, { value: 'A', label: `Project A (wants NumPy ${V1})` }],
      value: 'B',
    });
    const first = last === 'B' ? 'A' : 'B';
    const ver = { A: V1, B: V2 };
    const req = { A: '"numpy<2"', B: '"numpy>=2"' };

    // ---- always on stage: the terminal
    const term = s.code({ x: 185, y: 100, w: 330, title: 'Python', lines: ['>>> import numpy', '', ''], hl: [0] });

    // ---- part 1: import and pip
    const cache = s.frame({ x: 185, y: 310, w: 330, h: 170, label: 'sys.modules · already loaded', tone: 'violet' });
    const mSys = s.token({ text: 'sys', x: 75, y: 322, tone: 'violet' });
    const mBuiltins = s.token({ text: 'builtins', x: 170, y: 322, tone: 'violet' });
    const mNumpy = s.token({ text: 'numpy', x: 282, y: 322, tone: 'green', opacity: 0 });
    const runs = s.text({ x: 185, y: 440, text: 'numpy\'s own code has run 0 times', size: 15, tone: 'muted' });

    const pathFrame = s.frame({ x: 675, y: 232, w: 590, h: 364, label: 'sys.path · folders searched in this order', tone: 'blue' });
    const rows = [
      s.box({ x: 650, y: 130, w: 470, h: 80, label: '1. your project folder', sub: 'app.py, utils.py', tone: 'blue' }),
      s.box({ x: 650, y: 228, w: 470, h: 80, label: '2. the standard library', sub: 'json, math, asyncio and the rest that ships with Python', tone: 'blue' }),
      s.box({ x: 650, y: 326, w: 470, h: 80, label: '3. site-packages', sub: 'third-party packages go here · empty for now', tone: 'blue' }),
    ];
    const marks = rows.map((r) => s.text({ x: 925, y: r.y, text: '✗', size: 26, weight: 700, tone: 'rose', opacity: 0 }));
    const pypi = s.box({ x: 870, y: 488, w: 190, h: 76, label: 'PyPI', sub: 'the public package index', tone: 'teal', opacity: 0 });
    const wheel = s.box({ x: 580, y: 488, w: 290, h: 64, label: `numpy ${V2} wheel`, sub: 'a .whl file: a zip of ready-built files', tone: 'amber', opacity: 0 });
    const aDown = s.arrow({ from: pypi, to: wheel, tone: 'teal', opacity: 0, progress: 0 });
    const aUnpack = s.arrow({ from: wheel, to: rows[2], fromSide: 'top', toSide: 'bottom', tone: 'amber', label: 'unpack', opacity: 0, progress: 0 });
    const part1 = [cache, mSys, mBuiltins, mNumpy, runs, pathFrame, ...rows, ...marks, pypi, wheel, aDown, aUnpack];

    // ---- part 2: two projects
    const projA = s.box({ x: 520, y: 85, w: 280, h: 70, label: 'Project A · old notebook', sub: 'written for NumPy 1.x: needs numpy < 2', tone: 'ink', opacity: 0 });
    const projB = s.box({ x: 830, y: 85, w: 280, h: 70, label: 'Project B · new app', sub: 'needs numpy >= 2', tone: 'ink', opacity: 0 });
    const envA = s.frame({ x: 675, y: 300, w: 590, h: 190, label: 'shared site-packages', tone: 'muted', opacity: 0 });
    const envB = s.frame({ x: 830, y: 300, w: 280, h: 190, label: '.venv · B', tone: 'blue', opacity: 0 });
    const npA = s.box({ x: 675, y: 310, w: 260, h: 70, label: `numpy ${ver[first]}`, sub: 'the only numpy folder', tone: 'blue', mono: true, opacity: 0 });
    const npB = s.box({ x: 830, y: 310, w: 220, h: 70, label: `numpy ${V2}`, sub: 'private to B', tone: 'blue', mono: true, opacity: 0 });
    const useA = s.arrow({ from: projA, to: { x: 640, y: 268 }, fromSide: 'bottom', tone: 'green', width: 2.5, opacity: 0, progress: 0 });
    const useB = s.arrow({ from: projB, to: { x: 710, y: 268 }, fromSide: 'bottom', tone: 'green', width: 2.5, opacity: 0, progress: 0 });
    const lock = s.code({ x: 185, y: 300, w: 330, title: 'requirements.txt · project A, pinned', lines: LOCK, opacity: 0 });
    const aLock = s.arrow({ from: envA, to: lock, fromSide: 'left', toSide: 'right', tone: 'violet', opacity: 0, progress: 0 });
    const server = s.box({ x: 675, y: 484, w: 570, h: 66, label: 'A teammate · a server · you, next year', sub: 'install from the pinned file and get exactly these versions', tone: 'green', opacity: 0 });
    const aServer = s.arrow({ from: lock, to: server, fromSide: 'bottom', toSide: 'left', bend: 30, tone: 'green', opacity: 0, progress: 0 });

    s.step('First, check the cache', 'import numpy begins with a look in sys.modules, a dictionary of every module already loaded in this run. numpy is not there yet, so Python has to go and find it.', () => {
      cache.glow();
      mSys.pulse(); mBuiltins.pulse();
    });

    s.step('Search sys.path in order', 'Python walks the folders listed in sys.path from top to bottom, looking for something named numpy. Your project: no. The standard library: no. site-packages: empty. The result is ModuleNotFoundError.', () => {
      term.set({ lines: ['>>> import numpy', 'ModuleNotFoundError:', '  No module named \'numpy\''], hl: [1, 2] });
      marks.forEach((m) => m.show());
      rows.forEach((r) => r.tone('ink'));
    });

    s.step('pip asks PyPI', 'pip install numpy asks PyPI, the public index of Python packages, for a build that fits your Python version and your computer, then downloads it. The file is a wheel: a zip of files that are ready to use.', () => {
      term.set({ title: 'terminal', lines: ['$ pip install numpy', `Downloading numpy-${V2}-...whl`, ''], hl: [0] });
      marks.forEach((m) => m.hide());
      rows.forEach((r) => r.tone('blue'));
      pypi.show();
      wheel.show().pulse();
      aDown.set({ opacity: 1, progress: 1, flow: true });
    });

    s.step('Unpack into site-packages', 'pip unpacks the wheel into the site-packages folder. Installing is no more than that: files copied into a folder that is already on sys.path.', () => {
      term.set({ lines: ['$ pip install numpy', `Downloading numpy-${V2}-...whl`, `Successfully installed numpy-${V2}`], hl: [2] });
      aDown.set({ flow: false });
      aUnpack.set({ opacity: 1, progress: 1 });
      rows[2].set({ sub: `now contains the folder numpy/  (version ${V2})`, tone: 'amber' }).pulse();
    });

    s.step('Now import finds it', 'The same search succeeds at the third folder. Python runs numpy\'s code once, top to bottom, to build the module object, then stores it in sys.modules under the name numpy.', () => {
      term.set({ title: 'Python', lines: ['>>> import numpy', '>>> numpy.__version__', `'${V2}'`], hl: [0] });
      s.hide(pypi, wheel, aDown, aUnpack);
      marks.forEach((m, i) => m.set({ opacity: 1, text: i === 2 ? '✓' : '✗', tone: i === 2 ? 'green' : 'rose' }));
      rows[0].tone('ink'); rows[1].tone('ink'); rows[2].tone('green');
      mNumpy.show().pulse();
      runs.set({ text: 'numpy\'s own code has run 1 time', tone: 'green' });
    });

    s.step('The second import is free', 'Import numpy again, anywhere in the program, and the cache answers at once. The search is skipped, the code does not run a second time, and every importer shares the same module object.', () => {
      term.set({ lines: ['>>> import numpy', '>>> import numpy   # again', ''], hl: [1] });
      marks.forEach((m) => m.hide());
      rows.forEach((r) => r.set({ tone: 'ink' }).dim());
      pathFrame.dim();
      mNumpy.glow();
    });

    s.step('Two projects, one folder', `Now put two projects on one computer. A was written for NumPy 1.x, B needs NumPy 2. There is one shared site-packages, and it can hold only one folder called numpy. Project ${first} installs first and is happy.`, () => {
      s.hide(part1);
      part1.forEach((e) => e.dim(false));
      term.set({ title: 'terminal', lines: [`$ pip install ${req[first]}`.padEnd(26) + `# ${first}`, '', ''], hl: [0] });
      s.show(projA, projB, envA, npA);
      (first === 'A' ? useA : useB).set({ opacity: 1, progress: 1 });
    });

    s.step('The last install wins', `Project ${last} runs pip next. pip removes numpy ${ver[first]} and puts ${ver[last]} in its place. ${last} works. ${first} now imports a version ${first === 'A' ? 'it was not written for' : 'that is too old for it'}, and breaks the next time it runs.`, () => {
      term.set({ lines: [`$ pip install ${req[first]}`.padEnd(26) + `# ${first}`, `$ pip install ${req[last]}`.padEnd(26) + `# ${last}`, `Successfully installed numpy-${ver[last]}`], hl: [1, 2] });
      npA.set({ label: `numpy ${ver[last]}`, tone: 'amber' }).pulse();
      useA.set({ opacity: 1, progress: 1, tone: last === 'A' ? 'green' : 'rose', label: last === 'A' ? 'works' : 'breaks' });
      useB.set({ opacity: 1, progress: 1, tone: last === 'B' ? 'green' : 'rose', label: last === 'B' ? 'works' : 'breaks' });
      (first === 'A' ? projA : projB).tone('rose');
      (last === 'A' ? projA : projB).tone('green');
    });

    s.step('A virtual environment', 'python -m venv .venv makes a folder inside the project with its own site-packages and a note of which Python created it. Start Python from that folder and sys.path leads to the private site-packages, not the shared one.', () => {
      term.set({ lines: ['$ cd project_a', '$ python -m venv .venv', '$ source .venv/bin/activate'], hl: [1] });
      s.hide(useA, useB, npA);
      useA.set({ progress: 0, label: '' }); useB.set({ progress: 0, label: '' });
      projA.tone('ink'); projB.tone('ink');
      envA.set({ x: 520, w: 280, label: '.venv · A', tone: 'blue' });
      envB.show();
    });

    s.step('Each project gets its own', `Each project installs into its own environment: A has numpy ${V1}, B has numpy ${V2}. Neither can overwrite the other, and removing an environment is just deleting a folder.`, () => {
      term.set({ lines: ['$ cd project_a', '$ source .venv/bin/activate', '$ pip install "numpy<2" pandas'], hl: [2] });
      npA.set({ x: 520, w: 220, opacity: 1, label: `numpy ${V1}`, sub: 'private to A', tone: 'blue' });
      npB.show();
      useA.set({ to: { x: 520, y: 268 }, opacity: 1, progress: 1, tone: 'green', label: 'works' });
      useB.set({ to: { x: 830, y: 268 }, opacity: 1, progress: 1, tone: 'green', label: 'works' });
      projA.tone('green'); projB.tone('green');
    });

    s.step('Write down exact versions', `A asked only for pandas and for numpy below 2. pip also installed ${LOCK.length - 2} more packages that pandas needs, directly or indirectly. pip freeze pins all ${LOCK.length} at exact versions. A full lock file, such as uv.lock or pylock.toml, also records file hashes.`, () => {
      term.set({ lines: ['$ pip freeze > requirements.txt', '', ''], hl: [0] });
      lock.set({ opacity: 1, hl: [0, 1] }).pulse();
      aLock.set({ opacity: 1, progress: 1 });
    });

    s.step('Same pins, same environment', 'Anyone who installs from that file gets the same versions: a teammate, a server, or you next year. One environment per project, plus pinned versions, is what makes results repeatable.', () => {
      term.set({ lines: ['$ python -m venv .venv', '$ pip install -r requirements.txt', ''], hl: [1] });
      lock.set({ hl: [] });
      server.show().pulse();
      aServer.set({ opacity: 1, progress: 1 });
    });
  },
};
