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
  if (run.syntaxError) return 'The parser stops at a leading pipe and sets $? to 2.';
  if (run.freedTwice) return `The parser gives up here, since ${run.dropped}. It frees the tokens left after that point, and then its caller frees the whole list, so the real shell would most likely crash on this line.`;
  if (run.dropped) return `The parser drops this line without a message, since ${run.dropped}.`;
  if (run.empty) return 'An empty line does nothing.';
  return '';
}

function programText(child) {
  if (child.kind === 'builtin') return 'built-in';
  if (child.kind === 'redirection') return 'stopped at a redirection';
  if (child.kind === 'empty') return 'no words left after expansion';
  if (child.kind === 'missing') return child.path ? `${child.path} cannot be run` : 'not found in PATH';
  return `execve ${child.path}`;
}

export function childText(child) {
  const fds = [0, 1, 2].map((fd) => `fd ${fd} ${fdTarget(child.fds[fd])}`).join(', ');
  return `pid ${child.pid}: ${child.argv.join(' ') || '(empty)'}, ${programText(child)}, ${fds}, exit ${child.status}${child.cwd ? `, cd moved it to ${child.cwd}` : ''}`;
}

export function describeRun(run) {
  const quiet = quietMessage(run);
  if (quiet) return quiet;
  if (!run.forks && run.parent.argv[0] === 'exit') return `exit is a built-in on its own, so the shell runs it without a fork. It sets $? to ${run.status} and the shell ends, and the shell's own exit status is 0.`;
  if (!run.forks) return `${run.parent.argv[0]} is a built-in on its own, so the shell runs it without a fork. Its cwd is now ${run.after.cwd} and $? is ${run.status}.`;
  const statuses = run.children.map((child) => ['pid', child.pid, child.argv[0], 'exits', child.status].filter((part) => part !== undefined && part !== '').join(' ')).join(', ');
  return `The shell forks ${run.children.length === 1 ? 'one child' : `${run.children.length} children`}: ${statuses}. Only the last status reaches the shell, so $? is ${run.status}. The shell's cwd stays ${run.after.cwd}.`;
}
