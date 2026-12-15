import { runCommand } from './commands.js';

const PROGRAMS = ['cat', 'wc', 'rev', 'tr'];

export function makeFs() {
  return {
    files: { '/home/user/sample.txt': 'hello pixels\nhello shell\n', '/home/user/letters.txt': 'abc\ndef\n' },
    dirs: new Set(['/', '/bin', '/home', '/home/user', '/tmp', '/usr', '/usr/bin']),
    programs: new Set(PROGRAMS.map((name) => `/usr/bin/${name}`)),
  };
}

export function resolvePath(cwd, path) {
  const parts = [];
  for (const part of (path.startsWith('/') ? path : `${cwd}/${path}`).split('/')) {
    if (part === '..') parts.pop();
    else if (part && part !== '.') parts.push(part);
  }
  return `/${parts.join('/')}`;
}

export function parentDir(path) {
  return path.slice(0, path.lastIndexOf('/')) || '/';
}

function filesNamed(args, fs, cwd) {
  const seen = {};
  for (const arg of args) {
    const path = resolvePath(cwd, arg);
    if (Object.hasOwn(fs.files, path)) seen[arg] = fs.files[path];
  }
  return seen;
}

function done(output, status = 0, stderr = '') {
  return { output, status, stderr };
}

function cd(args, shell, fs) {
  const target = args[0] ?? shell.env.HOME ?? '';
  if (!target) return done('', 1, 'cd: No such file or directory');
  const path = resolvePath(shell.cwd, target);
  if (fs.dirs.has(path)) return { ...done(''), cwd: path };
  return done('', 1, Object.hasOwn(fs.files, path) ? 'cd: Not a directory' : 'cd: No such file or directory');
}

function exportVariables(args, shell) {
  if (!args.length) return done(Object.entries(shell.env).map(([key, value]) => `declare -x ${key}${value === undefined ? '' : `="${value}"`}\n`).join(''));
  const env = { ...shell.env };
  const errors = [];
  for (const arg of args) {
    const [key, ...rest] = arg.split('=');
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) errors.push(`export: '${arg}': not a valid identifier`);
    else if (rest.length) env[key] = rest.join('=');
    else env[key] = undefined;
  }
  return { ...done('', 0, errors.join('\n')), env };
}

function unset(args, shell) {
  const env = { ...shell.env };
  for (const arg of args) delete env[arg];
  return { ...done(''), env };
}

function printEnv(shell) {
  return done(Object.entries(shell.env).filter(([, value]) => value !== undefined).map(([key, value]) => `${key}=${value}\n`).join(''));
}

function exit(args, shell) {
  if (args[0] !== undefined && !/^[+-]?\d+$/.test(args[0])) return { ...done('', 2, 'exit: numeric argument required'), exits: true };
  return { ...done('', args[0] === undefined ? shell.status : Number.parseInt(args[0], 10)), exits: true };
}

const BUILTINS = {
  echo: (args) => done(runCommand(['echo', ...args], '').output),
  cd,
  pwd: (args, shell) => done(`${shell.cwd}\n`),
  export: exportVariables,
  unset,
  env: (args, shell) => printEnv(shell),
  exit,
};

export function isBuiltin(name) {
  return Object.hasOwn(BUILTINS, name ?? '');
}

export function runBuiltin(argv, shell, fs) {
  return { ...BUILTINS[argv[0]](argv.slice(1), shell, fs), kind: 'builtin' };
}

function findProgram(name, shell, fs) {
  if (name.includes('/')) return resolvePath(shell.cwd, name);
  for (const dir of (shell.env.PATH ?? '').split(':').filter(Boolean)) {
    const path = resolvePath(shell.cwd, `${dir}/${name}`);
    if (fs.programs.has(path)) return path;
  }
  return null;
}

export function runProgram(argv, input, shell, fs) {
  const name = argv[0];
  const path = findProgram(name, shell, fs);
  if (!path) return { ...done('', 127, `${name}: command not found`), kind: 'missing' };
  if (!fs.programs.has(path)) {
    const exists = Object.hasOwn(fs.files, path) || fs.dirs.has(path);
    return { ...done('', exists ? 126 : 127, `${name}: ${exists ? 'Permission denied' : 'No such file or directory'}`), kind: 'missing', path };
  }
  const result = runCommand([path.slice(path.lastIndexOf('/') + 1), ...argv.slice(1)], input, filesNamed(argv.slice(1), fs, shell.cwd));
  return { ...done(result.output, result.error ? 1 : 0, result.error), kind: 'program', path };
}
