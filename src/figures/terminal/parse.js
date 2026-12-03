import { HELP, OPTION_ALIASES, PERMITTED_OPTIONS, ROOT_COMMANDS } from './samples.js';

function commandHelp(command = '') {
  const lines = command ? HELP.filter(([usage]) => usage === command || usage.startsWith(`${command} `)) : HELP;
  if (!lines.length) return `error: unknown command '${command}'`;
  const footer = command ? [] : ['-V, --version  output the version number'];
  return [
    'japonette — A small CLI for the 42 API.',
    `Usage: japonette ${command || '[options] [command]'}`,
    '',
    ...lines.map(([usage, text]) => `${usage}\n  ${text}`),
    '',
    '-h, --help  display help for command',
    ...footer,
  ].join('\n');
}

export function commandWords(line) {
  const words = line.trim().split(/\s+/).filter(Boolean);
  if (words[0] === 'japonette') words.shift();
  return words;
}

function subcommandSuffix(command, words) {
  if (!['campus', 'friends'].includes(command)) return '';
  if (!words[0] || words[0].startsWith('-')) return '';
  return ` ${words[0]}`;
}

export function metaAnswer(command, words) {
  if (!command || command === '--help' || command === '-h') return commandHelp();
  if (command === '--version' || command === '-V') return '0.3.0';
  if (command === 'help') return commandHelp(words.filter((word) => !word.startsWith('-')).join(' '));
  if (!ROOT_COMMANDS.includes(command)) return `error: unknown command '${command}'`;
  if (words.includes('--help') || words.includes('-h')) return commandHelp(command + subcommandSuffix(command, words));
  return null;
}

export function parseOptions(command, words) {
  const options = {};
  const args = [];
  for (let index = 0; index < words.length; index += 1) {
    const word = words[index];
    if (!word.startsWith('-')) {
      args.push(word);
      continue;
    }
    const [flag, inline] = word.split('=');
    const key = OPTION_ALIASES[flag];
    if (!key || !PERMITTED_OPTIONS[command]?.includes(key)) return { error: `error: unknown option '${flag}'` };
    if (['info', 'yes'].includes(key)) {
      options[key] = true;
      continue;
    }
    let value = inline;
    if (value === undefined) {
      index += 1;
      value = words[index];
    }
    if (!value || value.startsWith('-')) return { error: `error: option '${flag}' argument missing` };
    options[key] = value;
  }
  return { options, args };
}
