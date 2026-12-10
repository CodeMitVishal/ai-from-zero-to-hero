// Quiz for lessons/python-packages-environments.js. Written only from that lesson's text and numbers.
export default [
  {
    q: 'Project B has just run pip install in the one shared site-packages. What happens to project A?',
    show: 8, step: 8,
    a: 'It now imports NumPy 2.3.0, which it was not written for, and breaks',
    wrong: ['It keeps NumPy 1.26.4 in a second numpy folder beside B\'s', 'pip refuses to install, because A already owns numpy', 'Nothing, because A loaded numpy into sys.modules earlier'],
    why: 'One shared site-packages can hold only one folder called numpy. pip replaced 1.26.4 with 2.3.0, so A breaks the next time it runs. The last install wins.',
  },
  {
    q: 'Project A asked pip for just pandas and numpy, yet pip freeze lists 6 packages. How many came in indirectly?',
    step: 11,
    num: 4, tol: 0,
    why: 'pandas declares packages it needs, and pip installs those too: 6 pinned in total minus the 2 requested = 4 pulled in directly or indirectly by pandas.',
  },
  {
    q: 'numpy is already in the cache shown here. What happens when another file in the program imports it again?',
    show: 5, step: 6,
    a: 'The cache answers at once and the same module object is shared',
    wrong: ['Python searches sys.path again and runs numpy\'s code a second time', 'pip checks PyPI for a newer version before importing', 'A fresh copy of the module is built for that file'],
    why: 'import first looks in sys.modules. If the name is there, the search is skipped, the code does not run again, and every importer shares one module object.',
  },
  {
    q: 'You save your own script as random.py in your project. Why does import random now go wrong?',
    step: 2,
    a: 'Your project folder comes first on sys.path, so your file is found',
    wrong: ['pip removes the standard random module when it sees a clash', 'Python merges both files into one module', 'sys.modules refuses to cache two modules with one name'],
    why: 'Python searches sys.path in order: your script\'s folder, then the standard library, then site-packages. The first match wins, so your file hides the real one.',
  },
  {
    q: 'Which tool creates a virtual environment folder with its own site-packages and installs nothing itself?',
    step: 9,
    a: 'venv',
    wrong: ['pip', 'PyPI', 'pip freeze'],
    why: 'python -m venv .venv makes a folder with a private site-packages and a pyvenv.cfg. pip installs into it, PyPI is the index pip downloads from, and pip freeze lists versions.',
  },
];
