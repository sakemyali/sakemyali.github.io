export const PEOPLE = {
  'fictional-pixel': { host: 'c1r2p3', level: '6.42', wallet: 42 },
  'fictional-rook': { host: 'c1r3p2', level: '4.21', wallet: 21 },
  'fictional-fern': { host: null, level: '8.14', wallet: 64 },
};

export const HELP = [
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

export const INITIAL_SESSION = { loggedIn: true, campus: 'fictional-campus', friends: ['fictional-rook', 'fictional-fern'] };

export const ROOT_COMMANDS = ['login', 'logout', 'uninstall', 'me', 'user', 'campus', 'logtime', 'cluster', 'friends', 'completion'];

export const CAMPUSES = ['fictional-campus', 'fictional-annex'];

export const OPTION_ALIASES = { '-c': 'campus', '--campus': 'campus', '-n': 'limit', '--limit': 'limit', '-d': 'days', '--days': 'days', '-m': 'months', '--months': 'months', '--info': 'info', '-y': 'yes', '--yes': 'yes' };

export const PERMITTED_OPTIONS = { campus: ['campus', 'limit'], cluster: ['campus'], friends: ['campus'], logtime: ['days', 'months'], me: ['info'], user: ['info'], uninstall: ['yes'] };

export const ROW_COMMANDS = { idle: 'japonette friends', hovered: 'japonette me' };
