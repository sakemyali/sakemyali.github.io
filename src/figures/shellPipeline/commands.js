const FILES = { 'sample.txt': 'hello pixels\nhello shell\n', 'letters.txt': 'abc\ndef\n' };

function expandRange(start, end) {
  const low = start.charCodeAt(0);
  const high = end.charCodeAt(0);
  if (high < low || high - low > 128) return `${start}-${end}`;
  return Array.from({ length: high - low + 1 }, (_, index) => String.fromCharCode(low + index)).join('');
}

function expandSet(value) {
  const decoded = value.replaceAll('\\n', '\n').replaceAll('\\t', '\t');
  if (decoded === '[:lower:]') return 'abcdefghijklmnopqrstuvwxyz';
  if (decoded === '[:upper:]') return 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  return decoded.replace(/(.)-(.)/g, (_, start, end) => expandRange(start, end));
}

function echo(args) {
  let index = 0;
  while (/^-n+$/.test(args[index] || '')) index += 1;
  return { output: args.slice(index).join(' ') + (index ? '' : '\n') };
}

function cat(args, input, files) {
  if (!args.length) return { output: input };
  let output = '';
  for (const arg of args) {
    if (arg === '-') output += input;
    else if (Object.hasOwn(files, arg)) output += files[arg];
    else return { output, error: `cat: ${arg}: No such file or directory` };
  }
  return { output };
}

function wordCount(args, input) {
  const counts = { l: (input.match(/\n/g) || []).length, w: input.trim() ? input.trim().split(/\s+/).length : 0, c: new TextEncoder().encode(input).length, m: Array.from(input).length };
  const flags = args.join('').replaceAll('-', '');
  if (args.some((arg) => !/^-[lwcm]+$/.test(arg))) return { output: '', error: 'wc: supported options: -l -w -c -m' };
  const shown = flags ? [...new Set(flags)].map((flag) => counts[flag]).join(' ') : `${counts.l} ${counts.w} ${counts.c}`;
  return { output: shown + '\n' };
}

function reverseLines(args, input) {
  if (args.length) return { output: '', error: 'rev: this sample reads from the pipe' };
  return { output: input.split('\n').map((line) => Array.from(line).reverse().join('')).join('\n') };
}

function translateChar(char, from, to, deleting) {
  const index = from.indexOf(char);
  if (index < 0) return char;
  if (deleting) return '';
  return to[Math.min(index, to.length - 1)];
}

function translate(args, input) {
  const deleting = args[0] === '-d';
  const sets = deleting ? args.slice(1) : args;
  if (sets.length !== (deleting ? 1 : 2) || (!deleting && !sets[1])) return { output: '', error: 'tr: usage: tr SET1 SET2 or tr -d SET1' };
  const from = Array.from(expandSet(sets[0]));
  const to = deleting ? [] : Array.from(expandSet(sets[1]));
  return { output: Array.from(input).map((char) => translateChar(char, from, to, deleting)).join('') };
}

const COMMANDS = { echo, cat, wc: wordCount, rev: reverseLines, tr: translate };

export function runCommand(words, input, files = FILES) {
  const [name, ...args] = words;
  if (!Object.hasOwn(COMMANDS, name)) return { output: '', error: `minishell: ${name}: command not found` };
  return COMMANDS[name](args, input, files);
}
