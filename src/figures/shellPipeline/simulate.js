import { lex, parse } from './lex.js';
import { expandCommand, expandHeredocLine } from './expand.js';
import { isBuiltin, makeFs, parentDir, resolvePath, runBuiltin, runProgram } from './programs.js';

export const HEREDOC_FILE = '/tmp/.heredoc0';
export const SHELL_PID = 4200;
export const START = { cwd: '/home/user', status: 0, env: { HOME: '/home/user', USER: 'user', PATH: '/usr/bin:/bin' } };

const TTY = { kind: 'tty' };

function openLowest(fds) {
  let fd = 0;
  while (fds.has(fd)) fd += 1;
  fds.add(fd);
  return fd;
}

function readHeredoc(lines, { file: limiter, quoted }) {
  const body = [];
  while (lines.length) {
    const line = lines.shift();
    if (line === limiter) return { body: body.join(''), closed: true };
    body.push(`${quoted ? line : expandHeredocLine(line, START.env, START.status)}\n`);
  }
  return { body: body.join(''), closed: false };
}

function runHeredocs(commands, text, run) {
  const lines = text === '' ? [] : text.split('\n');
  for (const [index, command] of commands.entries()) {
    for (const redirection of command.redirections) {
      if (redirection.type !== 'heredoc') continue;
      const writeFd = openLowest(run.fds);
      redirection.fd = openLowest(run.fds);
      const read = readHeredoc(lines, redirection);
      redirection.body = read.body;
      run.fds.delete(writeFd);
      run.heredocs.push({ pid: run.nextPid++, command: index, limiter: redirection.file, ...read, writeFd, readFd: redirection.fd, status: 0 });
    }
  }
}

function missingReason(path, fs) {
  return Object.hasOwn(fs.files, parentDir(path)) ? 'Not a directory' : 'No such file or directory';
}

function openInput(redirection, child, run) {
  if (redirection.type === 'heredoc') {
    child.fds[0] = { kind: 'heredoc', name: HEREDOC_FILE, fd: redirection.fd };
    child.input = redirection.body;
    return '';
  }
  if (!redirection.file) return ': No such file or directory';
  const path = resolvePath(START.cwd, redirection.file);
  if (!Object.hasOwn(run.fs.files, path)) return `${redirection.file}: ${missingReason(path, run.fs)}`;
  child.fds[0] = { kind: 'file', name: redirection.file, path };
  child.input = run.fs.files[path];
  return '';
}

function openOutput(redirection, child, run) {
  if (!redirection.file) return ': No such file or directory';
  const path = resolvePath(START.cwd, redirection.file);
  if (run.fs.dirs.has(path)) return `${redirection.file}: Is a directory`;
  if (!run.fs.dirs.has(parentDir(path))) return `${redirection.file}: ${missingReason(path, run.fs)}`;
  if (redirection.type === 'out' || !Object.hasOwn(run.fs.files, path)) run.fs.files[path] = '';
  child.fds[1] = { kind: 'file', name: redirection.file, path, append: redirection.type === 'append' };
  if (!run.written.includes(path)) run.written.push(path);
  return '';
}

function applyRedirections(command, child, run) {
  for (const redirection of command.redirections) {
    const opens = redirection.type === 'out' || redirection.type === 'append' ? openOutput : openInput;
    const error = opens(redirection, child, run);
    if (error) return error;
  }
  return '';
}

function write(target, text, child, run, stream = 'out') {
  if (!text) return;
  if (target.kind === 'pipe') run.pipes[target.pipe].bytes += text;
  else if (target.kind === 'file') run.fs.files[target.path] += text;
  else run.terminal.push({ pid: child.pid, text, stream });
}

function execute(command, child, run) {
  const error = applyRedirections(command, child, run);
  if (error) return { output: '', status: 1, stderr: error, kind: 'redirection' };
  if (!command.argv.length) return { output: '', status: 0, stderr: '', kind: 'empty' };
  const shell = { ...run.shell };
  if (isBuiltin(command.argv[0])) return runBuiltin(command.argv, shell, run.fs);
  return runProgram(command.argv, child.input, shell, run.fs);
}

function runChild(command, index, input, run) {
  const child = { pid: run.nextPid++, index, argv: command.argv, fds: { 0: input.fd, 1: input.out, 2: TTY }, input: input.bytes };
  const result = execute(command, child, run);
  Object.assign(child, { kind: result.kind, path: result.path, output: result.output, stderr: result.stderr, status: result.status & 255, cwd: result.cwd });
  write(child.fds[1], child.output, child, run);
  write(TTY, child.stderr ? `${child.stderr}\n` : '', child, run, 'err');
  return child;
}

function closeHeredocs(command, run) {
  for (const redirection of command.redirections) run.fds.delete(redirection.fd);
}

function runPipeline(commands, run) {
  let previous = null;
  commands.forEach((command, index) => {
    let pipe = null;
    if (index < commands.length - 1) {
      pipe = { index: run.pipes.length, read: openLowest(run.fds), write: 0, bytes: '', from: index };
      pipe.write = openLowest(run.fds);
      run.pipes.push(pipe);
    }
    const fd = previous ? { kind: 'pipe', pipe: previous.index, fd: previous.read } : TTY;
    const out = pipe ? { kind: 'pipe', pipe: pipe.index, fd: pipe.write } : TTY;
    run.children.push(runChild(command, index, { fd, out, bytes: previous ? previous.bytes : '' }, run));
    if (previous) run.fds.delete(previous.read);
    if (pipe) run.fds.delete(pipe.write);
    previous = pipe;
  });
  commands.forEach((command) => closeHeredocs(command, run));
  return run.children.at(-1).status;
}

function runInShell(command, run) {
  const io = { pid: SHELL_PID, fds: { 0: TTY, 1: TTY, 2: TTY }, input: '' };
  const error = applyRedirections(command, io, run);
  closeHeredocs(command, run);
  const result = error ? { output: '', status: 1, stderr: error, kind: 'redirection' } : runBuiltin(command.argv, { ...run.shell }, run.fs);
  run.parent = { argv: command.argv, fds: io.fds, ...result };
  write(io.fds[1], result.output, io, run);
  write(TTY, result.stderr ? `${result.stderr}\n` : '', io, run, 'err');
  if (result.cwd) run.shell.cwd = result.cwd;
  if (result.env) run.shell.env = result.env;
  return result.status & 255;
}

function finish(run, status, parsed) {
  return { ...run, ...parsed, fds: [...run.fds].sort((a, b) => a - b), status, after: { ...run.shell, status } };
}

export function simulate(line, heredocText = '') {
  const tokens = lex(line);
  const parsed = parse(tokens);
  const run = { line, tokens, before: START, shell: { ...START }, fs: makeFs(), fds: new Set([0, 1, 2]), nextPid: SHELL_PID + 1, heredocs: [], pipes: [], children: [], terminal: [], written: [], parent: null, commands: [] };
  if (parsed.syntaxError) {
    run.terminal.push({ pid: SHELL_PID, text: `${parsed.syntaxError}\n`, stream: 'err' });
    return finish(run, 2, parsed);
  }
  if (!parsed.commands.length) return finish(run, START.status, parsed);
  run.commands = parsed.commands.map((command) => expandCommand(command, START.env, START.status));
  runHeredocs(run.commands, heredocText, run);
  const alone = run.commands.length === 1 && isBuiltin(run.commands[0].argv[0]);
  run.forks = !alone;
  return finish(run, alone ? runInShell(run.commands[0], run) : runPipeline(run.commands, run), {});
}
