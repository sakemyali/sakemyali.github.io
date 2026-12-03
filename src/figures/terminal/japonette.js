import { CAMPUSES, PEOPLE, ROOT_COMMANDS } from './samples.js';
import { commandWords, metaAnswer, parseOptions } from './parse.js';

const NOT_LOGGED_IN = 'Not logged in. Run `japonette login`.';
const OFFLINE_COMMANDS = ['campus', 'friends'];
const CLUSTER_TABLE = 'CLUSTER          OCCUPIED   FRIENDS\nsample-lab (c1)      2/24      1';
const CLUSTER_MAP = 'sample-lab (c1)\n■ occupied  □ empty\n\n□ □ □ □ □ □\n□ □ ■ □ □ □\n□ ■ □ □ □ □\n□ □ □ □ □ □';

function reply(session, output, changes = {}) {
  return { output, session: { ...session, ...changes } };
}

function isPositiveInteger(value) {
  return Number.isInteger(Number(value)) && Number(value) >= 1;
}

function unknownCampus(campus) {
  return `unknown campus slug: ${campus}. Try \`japonette campus list\`.`;
}

function completionScript(shell) {
  if (!shell) return 'specify a shell: japonette completion <bash|zsh|fish>';
  if (!['bash', 'zsh', 'fish'].includes(shell)) return `unsupported shell: ${shell}. Use one of: bash, zsh, fish`;
  const names = ROOT_COMMANDS.join(' ');
  if (shell === 'bash') return `complete -W '${names}' japonette`;
  if (shell === 'fish') return `complete -c japonette -f -a '${names}'`;
  return `compdef '_arguments "1:command:(${names})"' japonette`;
}

function argumentError({ command, arg, login }) {
  if (command === 'friends' && arg && !['online', 'list', 'add', 'remove'].includes(arg)) return `error: unknown command '${arg}'`;
  if (command === 'campus' && arg && !['online', 'list', 'set'].includes(arg)) return `error: unknown command '${arg}'`;
  if (command === 'user' && !arg) return "error: missing required argument 'login'";
  if (command === 'friends' && ['add', 'remove'].includes(arg) && !login) return "error: missing required argument 'login'";
  return null;
}

function profile({ command, arg, options }) {
  const name = command === 'me' ? 'fictional-pixel' : arg.toLowerCase();
  const person = PEOPLE[name];
  if (!person) return `user not found: ${name}\nSample logins: ${Object.keys(PEOPLE).join(', ')}`;
  const lines = [name, `location  ${person.host || '—'}`, 'campus    fictional-campus'];
  if (options.info) lines.push('cursus    42cursus', `level     ${person.level}`, `wallet    ${person.wallet}`);
  return lines.join('\n');
}

function removeFriend(session, name) {
  if (!session.friends.includes(name)) return reply(session, `${name} is not in your friends list`);
  return reply(session, `− removed ${name}`, { friends: session.friends.filter((friend) => friend !== name) });
}

function editFriends({ arg, login, session }) {
  if (arg === 'list') return reply(session, session.friends.join('\n') || 'Your watchlist is empty.');
  const name = login.toLowerCase();
  if (arg === 'remove') return removeFriend(session, name);
  if (!PEOPLE[name]) return reply(session, `login not found on intra: ${name}\nUse a fictional sample login.`);
  if (session.friends.includes(name)) return reply(session, `${name} is already in your friends list`);
  return reply(session, `+ added ${name}`, { friends: [...session.friends, name] });
}

function setCampus({ login, session }) {
  if (!login) return reply(session, `default campus: ${session.campus || '(not set)'}`);
  if (!CAMPUSES.includes(login)) return reply(session, unknownCampus(login));
  return reply(session, `✓ default campus set to ${login}`, { campus: login });
}

function logtime({ arg, options }) {
  if (options.days && options.months) return 'error: pass either --days or --months, not both';
  for (const key of ['days', 'months']) {
    if (options[key] && !isPositiveInteger(options[key])) return `error: --${key} must be a positive integer`;
  }
  if (arg && !PEOPLE[arg]) return `user not found: ${arg}`;
  return `${arg || 'fictional-pixel'} · illustrative totals\nsample 01   84.0\nsample 02  112.5\nsample 03   96.0`;
}

function clusterView(arg, campus) {
  if (arg && !['c1', 'sample-lab'].includes(arg.toLowerCase())) return `no cluster "${arg}" at ${campus}. Available: sample-lab (c1)`;
  return arg ? CLUSTER_MAP : CLUSTER_TABLE;
}

function friendLocation(name, campus) {
  if (campus !== 'fictional-campus') return '—';
  return PEOPLE[name].host || '—';
}

function friendsAt(friends, campus) {
  return friends.map((name) => `${name.padEnd(18)} ${friendLocation(name, campus)}`).join('\n') || 'Your watchlist is empty. Use `friends add fictional-rook`.';
}

function campusRoster(campus, limitOption) {
  const limit = Number(limitOption || 50);
  if (!Number.isInteger(limit) || limit < 1) return 'error: --limit must be a positive integer';
  const rows = campus === 'fictional-annex'
    ? '(empty)'
    : Object.entries(PEOPLE).filter(([, person]) => person.host).slice(0, limit).map(([name, person]) => `${name.padEnd(18)} ${person.host}`).join('\n');
  return `LOGIN              HOST\n${rows}`;
}

function answerAtCampus({ command, arg, options, session }) {
  const campus = options.campus || session.campus;
  if (!CAMPUSES.includes(campus)) return unknownCampus(campus || '(not set)');
  if (command === 'cluster') return clusterView(arg, campus);
  if (command === 'friends') return friendsAt(session.friends, campus);
  return campusRoster(campus, options.limit);
}

function answerCommand(request) {
  const { command, arg, session } = request;
  if (command === 'login') return reply(session, '✓ Sample login: fictional-pixel', { loggedIn: true });
  if (command === 'logout') return reply(session, '✓ Sample tokens removed', { loggedIn: false });
  if (command === 'uninstall') return reply(session, '✓ Sample state cleared', { loggedIn: false, campus: '', friends: [] });
  if (command === 'completion') return reply(session, completionScript(arg));
  const invalid = argumentError(request);
  if (invalid) return reply(session, invalid);
  if (!session.loggedIn && !OFFLINE_COMMANDS.includes(command)) return reply(session, NOT_LOGGED_IN);
  if (command === 'me' || command === 'user') return reply(session, profile(request));
  if (command === 'friends' && ['add', 'remove', 'list'].includes(arg)) return editFriends(request);
  if (command === 'campus' && arg === 'list') return reply(session, 'fictional-campus   Sample Campus\nfictional-annex    Sample Annex');
  if (command === 'campus' && arg === 'set') return setCampus(request);
  if (!session.loggedIn) return reply(session, NOT_LOGGED_IN);
  if (command === 'logtime') return reply(session, logtime(request));
  return reply(session, answerAtCampus(request));
}

export function answer(line, session) {
  const words = commandWords(line);
  const command = words.shift();
  const meta = metaAnswer(command, words);
  if (meta !== null) return reply(session, meta);
  const parsed = parseOptions(command, words);
  if (parsed.error) return reply(session, parsed.error);
  const [arg, login] = parsed.args;
  return answerCommand({ command, arg, login, options: parsed.options, session });
}

export function completeCommand(input) {
  const prefix = input.startsWith('japonette ') ? 'japonette ' : '';
  const matches = ROOT_COMMANDS.filter((command) => command.startsWith(input.slice(prefix.length)));
  if (matches.length !== 1) return null;
  return prefix + matches[0] + ' ';
}

export function recallIndex(historyIndex, historyLength, key) {
  return Math.max(-1, Math.min(historyLength - 1, historyIndex + (key === 'ArrowUp' ? 1 : -1)));
}

export function recalledCommand(history, index) {
  if (index < 0) return '';
  return history[history.length - 1 - index].command;
}
