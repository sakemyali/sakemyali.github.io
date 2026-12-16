export function fdTarget(target) {
  if (target.kind === 'pipe') return `pipe ${target.pipe + 1}`;
  if (target.kind === 'file') return target.append ? `${target.name} (append)` : target.name;
  if (target.kind === 'heredoc') return target.name;
  return 'terminal';
}

export function byteCount(text) {
  const bytes = new TextEncoder().encode(text).length;
  return `${bytes} ${bytes === 1 ? 'byte' : 'bytes'}`;
}

export function quietMessage(run) {
  if (run.syntaxError) return 'The parser stops at a syntax error, nothing runs and $? is 2.';
  if (run.empty) return 'An empty line does nothing.';
  return '';
}

function programText(child) {
  if (child.kind === 'builtin') return 'built-in';
  if (child.kind === 'redirection') return 'stopped at a redirection';
  if (child.kind === 'empty') return 'nothing to run';
  if (child.kind === 'missing') return child.path ? `${child.path} cannot be run` : 'not found in PATH';
  return `execve ${child.path}`;
}

export function childText(child) {
  const fds = [0, 1, 2].map((fd) => `fd ${fd} ${fdTarget(child.fds[fd])}`).join(', ');
  return `pid ${child.pid}: ${child.argv.join(' ') || '(empty)'}, ${programText(child)}, ${fds}, exit ${child.status}${child.cwd ? `, cd moved it to ${child.cwd}` : ''}`;
}

function describeInShell({ parent, status, after }) {
  const start = `${parent.argv[0]} is a built-in on its own, so it runs in the shell itself.`;
  const moved = Object.values(parent.fds).some((target) => target.kind !== 'tty') ? ' The shell points its own descriptors at the redirection and puts them back afterwards.' : '';
  const end = parent.exits ? `The shell ends with status ${status}.` : `Its cwd is now ${after.cwd} and $? is ${status}.`;
  return `${start}${moved} ${end}`;
}

export function describeRun(run) {
  const quiet = quietMessage(run);
  if (quiet) return quiet;
  if (!run.forks) return describeInShell(run);
  const statuses = run.children.map((child) => ['pid', child.pid, child.argv[0], 'exits', child.status].filter((part) => part !== undefined && part !== '').join(' ')).join(', ');
  return `The shell forks ${run.children.length === 1 ? 'one child' : `${run.children.length} children`}: ${statuses}. Only the last status reaches the shell, so $? is ${run.status}. The shell's cwd stays ${run.after.cwd}.`;
}
