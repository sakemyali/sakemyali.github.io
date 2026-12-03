import { useEffect, useRef, useState } from 'react';
import { colours, reducedMotion } from '../lib/pixel.js';

const people = {
  'fictional-pixel': { host: 'c1r2p3', level: '6.42', wallet: 42 },
  'fictional-rook': { host: 'c1r3p2', level: '4.21', wallet: 21 },
  'fictional-fern': { host: null, level: '8.14', wallet: 64 },
};
const help = [
  ['login', 'Log into your 42 account via the browser.'],
  ['logout', 'Delete the locally cached access + refresh tokens.'],
  ['me [--info]', 'Your own profile — identity + location.'],
  ['user <login> [--info]', 'Look up a 42 user — identity + location.'],
  ['campus [-c <slug>] [-n <n>]', "Who's at your campus."],
  ['campus online', 'Explicit alias of `campus`.'],
  ['campus list', 'all campuses + their slugs'],
  ['campus set [slug]', 'Show your default campus, or set it when given a slug.'],
  ['cluster [id] [-c <slug>]', "List the campus's clusters (occupancy + friends), or open one's map by name or code."],
  ['logtime [login]', ''],
  ['friends [-c <slug>]', 'which friends are at the campus'],
  ['friends online', 'Explicit alias of `friends` — which friends are at the campus.'],
  ['friends list', 'Show all friends in your local watchlist.'],
  ['friends add <login>', 'Validate the login against the API, then append it to the local list.'],
  ['friends remove <login>', 'Remove a login from your local friends list.'],
  ['completion [shell]', 'Print a shell completion script (bash, zsh, or fish).'],
  ['uninstall [-y]', 'Wipe all local state (tokens, config, friends, campus cache).'],
];
const initialSession = { loggedIn: true, campus: 'fictional-campus', friends: ['fictional-rook', 'fictional-fern'] };
const rootCommands = ['login', 'logout', 'uninstall', 'me', 'user', 'campus', 'logtime', 'cluster', 'friends', 'completion'];

function commandHelp(command = '') {
  const lines = command ? help.filter(([usage]) => usage === command || usage.startsWith(`${command} `)) : help;
  if (!lines.length) return `error: unknown command '${command}'`;
  return ['japonette — A small CLI for the 42 API.', `Usage: japonette ${command || '[options] [command]'}`, '', ...lines.map(([usage, text]) => `${usage}\n  ${text}`), '', '-h, --help  display help for command', ...(!command ? ['-V, --version  output the version number'] : [])].join('\n');
}

function answer(line, session) {
  const words = line.trim().split(/\s+/).filter(Boolean);
  if (words[0] === 'japonette') words.shift();
  const command = words.shift();
  const response = (output, changes = {}) => ({ output, session: { ...session, ...changes } });
  if (!command || command === '--help' || command === '-h') return response(commandHelp());
  if (command === '--version' || command === '-V') return response('0.3.0');
  if (command === 'help') return response(commandHelp(words.filter((word) => !word.startsWith('-')).join(' ')));
  if (!rootCommands.includes(command)) return response(`error: unknown command '${command}'`);
  if (words.includes('--help') || words.includes('-h')) {
    const sub = ['campus', 'friends'].includes(command) && words[0] && !words[0].startsWith('-') ? ` ${words[0]}` : '';
    return response(commandHelp(command + sub));
  }
  const options = {};
  const args = [];
  const aliases = { '-c': 'campus', '--campus': 'campus', '-n': 'limit', '--limit': 'limit', '-d': 'days', '--days': 'days', '-m': 'months', '--months': 'months', '--info': 'info', '-y': 'yes', '--yes': 'yes' };
  const permitted = { campus: ['campus', 'limit'], cluster: ['campus'], friends: ['campus'], logtime: ['days', 'months'], me: ['info'], user: ['info'], uninstall: ['yes'] };
  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    if (!word.startsWith('-')) { args.push(word); continue; }
    const [flag, inline] = word.split('=');
    const key = aliases[flag];
    if (!key || !permitted[command]?.includes(key)) return response(`error: unknown option '${flag}'`);
    if (['info', 'yes'].includes(key)) options[key] = true;
    else {
      const value = inline ?? words[++i];
      if (!value || value.startsWith('-')) return response(`error: option '${flag}' argument missing`);
      options[key] = value;
    }
  }
  const [arg, login] = args;
  if (command === 'login') return response('✓ Sample login: fictional-pixel', { loggedIn: true });
  if (command === 'logout') return response('✓ Sample tokens removed', { loggedIn: false });
  if (command === 'uninstall') return response('✓ Sample state cleared', { loggedIn: false, campus: '', friends: [] });
  if (command === 'completion') {
    if (!arg) return response('specify a shell: japonette completion <bash|zsh|fish>');
    if (!['bash', 'zsh', 'fish'].includes(arg)) return response(`unsupported shell: ${arg}. Use one of: bash, zsh, fish`);
    const names = rootCommands.join(' ');
    return response(arg === 'bash' ? `complete -W '${names}' japonette` : arg === 'fish' ? `complete -c japonette -f -a '${names}'` : `compdef '_arguments "1:command:(${names})"' japonette`);
  }
  if (command === 'friends' && arg && !['online', 'list', 'add', 'remove'].includes(arg)) return response(`error: unknown command '${arg}'`);
  if (command === 'campus' && arg && !['online', 'list', 'set'].includes(arg)) return response(`error: unknown command '${arg}'`);
  if ((command === 'user' && !arg) || (command === 'friends' && ['add', 'remove'].includes(arg) && !login)) return response("error: missing required argument 'login'");
  if (!session.loggedIn && !['campus', 'friends'].includes(command)) return response('Not logged in. Run `japonette login`.');
  if (command === 'me' || command === 'user') {
    const name = command === 'me' ? 'fictional-pixel' : arg.toLowerCase();
    const person = people[name];
    if (!person) return response(`user not found: ${name}\nSample logins: ${Object.keys(people).join(', ')}`);
    return response([name, `location  ${person.host || '—'}`, 'campus    fictional-campus', ...(options.info ? [`cursus    42cursus`, `level     ${person.level}`, `wallet    ${person.wallet}`] : [])].join('\n'));
  }
  if (command === 'friends' && ['add', 'remove', 'list'].includes(arg)) {
    if (arg === 'list') return response(session.friends.join('\n') || 'Your watchlist is empty.');
    const name = login.toLowerCase();
    if (arg === 'remove') return session.friends.includes(name) ? response(`− removed ${name}`, { friends: session.friends.filter((value) => value !== name) }) : response(`${name} is not in your friends list`);
    if (!people[name]) return response(`login not found on intra: ${name}\nUse a fictional sample login.`);
    if (session.friends.includes(name)) return response(`${name} is already in your friends list`);
    return response(`+ added ${name}`, { friends: [...session.friends, name] });
  }
  if (command === 'campus' && arg === 'list') return response('fictional-campus   Sample Campus\nfictional-annex    Sample Annex');
  if (command === 'campus' && arg === 'set') {
    if (!login) return response(`default campus: ${session.campus || '(not set)'}`);
    if (!['fictional-campus', 'fictional-annex'].includes(login)) return response(`unknown campus slug: ${login}. Try \`japonette campus list\`.`);
    return response(`✓ default campus set to ${login}`, { campus: login });
  }
  if (!session.loggedIn) return response('Not logged in. Run `japonette login`.');
  if (command === 'logtime') {
    if (options.days && options.months) return response('error: pass either --days or --months, not both');
    for (const key of ['days', 'months']) if (options[key] && (!Number.isInteger(Number(options[key])) || Number(options[key]) < 1)) return response(`error: --${key} must be a positive integer`);
    if (arg && !people[arg]) return response(`user not found: ${arg}`);
    return response(`${arg || 'fictional-pixel'} · illustrative totals\nsample 01   84.0\nsample 02  112.5\nsample 03   96.0`);
  }
  const campus = options.campus || session.campus;
  if (!['fictional-campus', 'fictional-annex'].includes(campus)) return response(`unknown campus slug: ${campus || '(not set)'}. Try \`japonette campus list\`.`);
  if (command === 'cluster') {
    if (arg && !['c1', 'sample-lab'].includes(arg.toLowerCase())) return response(`no cluster "${arg}" at ${campus}. Available: sample-lab (c1)`);
    return response(arg ? `sample-lab (c1)\n■ occupied  □ empty\n\n□ □ □ □ □ □\n□ □ ■ □ □ □\n□ ■ □ □ □ □\n□ □ □ □ □ □` : 'CLUSTER          OCCUPIED   FRIENDS\nsample-lab (c1)      2/24      1');
  }
  if (command === 'friends') return response(session.friends.map((name) => `${name.padEnd(18)} ${campus === 'fictional-campus' ? people[name].host || '—' : '—'}`).join('\n') || 'Your watchlist is empty. Use `friends add fictional-rook`.');
  if (command === 'campus') {
    const limit = Number(options.limit || 50);
    if (!Number.isInteger(limit) || limit < 1) return response('error: --limit must be a positive integer');
    return response(`LOGIN              HOST\n${campus === 'fictional-annex' ? '(empty)' : Object.entries(people).filter(([, value]) => value.host).slice(0, limit).map(([name, value]) => `${name.padEnd(18)} ${value.host}`).join('\n')}`);
  }
  return response(`error: unknown command '${command}'`);
}

export default function Terminal({ size = 'hero' }) {
  const [input, setInput] = useState('');
  const [session, setSession] = useState(initialSession);
  const [history, setHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [cursor, setCursor] = useState({ index: 0, scroll: 0 });
  const [typed, setTyped] = useState(() => reducedMotion() ? 'japonette friends' : '');
  const [hovered, setHovered] = useState(false);
  const scrollRef = useRef(null);
  const row = size === 'row';

  useEffect(() => {
    if (!row) return undefined;
    const command = hovered ? 'japonette me' : 'japonette friends';
    if (reducedMotion()) {
      setTyped(command);
      return undefined;
    }
    setTyped('');
    let index = 0;
    const timer = window.setInterval(() => {
      index += 1;
      setTyped(command.slice(0, index));
      if (index >= command.length) window.clearInterval(timer);
    }, 85);
    return () => window.clearInterval(timer);
  }, [row, hovered]);

  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [history]);

  function submit(event) {
    event.preventDefault();
    if (!input.trim()) return;
    const result = answer(input, session);
    setSession(result.session);
    setHistory((entries) => [...entries, { command: input, output: result.output }].slice(-80));
    setInput('');
    setCursor({ index: 0, scroll: 0 });
    setHistoryIndex(-1);
  }

  return (
    <figure className="m-0 w-full">
      <style>{`@keyframes japonette-block{0%,49%{opacity:1}50%,100%{opacity:0}}.japonette-cursor{display:inline-block;width:8px;height:14px;vertical-align:-2px;background:var(--accent,#ff4a1c);animation:japonette-block 1.1s steps(1,end) infinite}@media(prefers-reduced-motion:reduce){.japonette-cursor{animation:none}}`}</style>
      <div className={`flex w-full min-w-0 flex-col font-mono ${row ? 'p-3 text-xs' : size === 'card' ? 'p-4 text-xs' : 'p-5 text-xs sm:p-7 sm:text-sm'}`} style={{ height: row ? 126 : size === 'card' ? 200 : 440, background: colours.ink, color: colours.faint }} onPointerEnter={() => setHovered(true)} onPointerLeave={() => setHovered(false)}>
        {!row && <div className="mb-4 flex items-center justify-between gap-3 border-b border-white/20 pb-3 text-xs uppercase tracking-wider"><span>japonette / 42 API</span><span className="text-white/50">Fictional sample data</span></div>}
        {row ? <>
          <div className="whitespace-nowrap">$ {typed}<span className="japonette-cursor ml-1" aria-hidden="true" /></div>
          {typed === (hovered ? 'japonette me' : 'japonette friends') && <pre className="mt-2 whitespace-pre-wrap text-xs leading-snug text-white/65">{hovered ? 'fictional-pixel\nlocation  c1r2p3' : 'fictional-rook   c1r3p2\nfictional-fern   —'}</pre>}
          <div className="mt-auto text-xs uppercase tracking-wider text-white/55">Fictional sample data</div>
        </> : <>
          <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain" role="log" aria-label="Japonette command output" aria-live="polite" tabIndex={0}>
            {!history.length && <div className="text-white/60"><p>A small CLI for the 42 API.</p><p className="mt-2">Type help, me, campus or friends.</p>{size === 'hero' && <p className="mt-4 text-white/55">Sample logins: fictional-pixel, fictional-rook, fictional-fern.</p>}</div>}
            {history.map((entry, index) => <div key={index} className="mb-5"><p className="break-words">$ {entry.command}</p><pre className="mt-2 whitespace-pre-wrap break-words leading-relaxed text-white/65">{entry.output}</pre></div>)}
          </div>
          <form onSubmit={submit} className="mt-3 flex items-center gap-2 border-t border-white/20 pt-3">
            <span aria-hidden="true">$</span>
            <div className="relative min-w-0 flex-1 overflow-hidden">
            <input aria-label="Japonette command" placeholder="japonette help" value={input} onChange={(event) => {
              setInput(event.target.value);
              setCursor({ index: event.target.selectionStart || 0, scroll: event.target.scrollLeft });
            }} onSelect={(event) => setCursor({ index: event.target.selectionStart || 0, scroll: event.target.scrollLeft })} onScroll={(event) => setCursor((value) => ({ ...value, scroll: event.target.scrollLeft }))} maxLength={256} className="block w-full min-w-0 bg-transparent text-inherit outline-offset-4 placeholder:text-white/55" style={{ caretColor: 'transparent' }} autoCapitalize="off" autoComplete="off" spellCheck={false} onKeyDown={(event) => {
              if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
                event.preventDefault();
                const next = Math.max(-1, Math.min(history.length - 1, historyIndex + (event.key === 'ArrowUp' ? 1 : -1)));
                setHistoryIndex(next);
                const command = next < 0 ? '' : history[history.length - 1 - next].command;
                setInput(command);
                setCursor({ index: command.length, scroll: 0 });
              }
              if (event.key === 'Tab') {
                const prefix = input.startsWith('japonette ') ? 'japonette ' : '';
                const matches = rootCommands.filter((command) => command.startsWith(input.slice(prefix.length)));
                if (matches.length === 1) {
                  event.preventDefault();
                  const command = prefix + matches[0] + ' ';
                  setInput(command);
                  setCursor({ index: command.length, scroll: 0 });
                }
              }
            }} />
            <span className="japonette-cursor pointer-events-none absolute top-1/2 -translate-y-1/2" style={{ left: `calc(${cursor.index}ch - ${cursor.scroll}px)` }} aria-hidden="true" />
            </div>
            <button type="submit" className="px-1 text-white/60 hover:text-white" aria-label="Run command">↵</button>
          </form>
        </>}
      </div>
      {size === 'hero' && <figcaption className="label mt-4 flex flex-wrap justify-between gap-2 text-ink-soft"><span>Type a command</span><span>Fictional sample data · local simulation</span></figcaption>}
    </figure>
  );
}
