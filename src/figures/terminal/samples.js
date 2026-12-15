export const ME = 'mosakura';

export const PEOPLE = {
  mosakura: 'c1r2p3',
  'fictional-rook': 'c1r3p2',
  'fictional-fern': 'c2r4p7',
};

export const FRIENDS = ['fictional-rook', 'fictional-fern'];

export const CAMPUS = 'sample campus';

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
