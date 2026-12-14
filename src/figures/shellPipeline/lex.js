const OPERATORS = [
  ['>>', 'append'],
  ['<<', 'heredoc'],
  ['>', 'out'],
  ['<', 'in'],
  ['|', 'pipe'],
];

const BREAKS = ' \t|<>';

function readWord(line, start) {
  let quote = '';
  let index = start;
  while (index < line.length) {
    const char = line[index];
    if ((char === "'" || char === '"') && !quote) quote = char;
    else if (char === quote) quote = '';
    else if (!quote && BREAKS.includes(char)) break;
    index += 1;
  }
  return index;
}

export function lex(line) {
  const tokens = [];
  let index = 0;
  while (index < line.length) {
    if (line[index] === ' ' || line[index] === '\t') {
      index += 1;
      continue;
    }
    const operator = OPERATORS.find(([text]) => line.startsWith(text, index));
    if (operator) {
      tokens.push({ type: operator[1], value: operator[0] });
      index += operator[0].length;
      continue;
    }
    const end = readWord(line, index);
    tokens.push({ type: 'word', value: line.slice(index, end) });
    index = end;
  }
  return tokens;
}

export function isRedirection(type) {
  return type === 'in' || type === 'out' || type === 'append' || type === 'heredoc';
}

export const LEADING_PIPE = "minishell: syntax error near unexpected token '|'";

function parseCommand(tokens, start) {
  const command = { words: [], redirections: [] };
  let index = start;
  while (index < tokens.length && tokens[index].type !== 'pipe') {
    const token = tokens[index];
    if (token.type === 'word') {
      command.words.push(token.value);
      index += 1;
      continue;
    }
    const target = tokens[index + 1];
    if (!target || target.type !== 'word') return { failed: `${token.value} needs a file name after it`, rest: Boolean(target) };
    command.redirections.push({ type: token.type, op: token.value, file: target.value });
    index += 2;
  }
  if (!command.words.length) return { failed: 'a command needs at least one word', rest: index < tokens.length };
  return { command, next: index };
}

export function parse(tokens) {
  if (!tokens.length) return { commands: [], empty: true };
  if (tokens[0].type === 'pipe') return { commands: [], syntaxError: LEADING_PIPE };
  const commands = [];
  let index = 0;
  while (index < tokens.length) {
    const result = parseCommand(tokens, index);
    if (result.failed) return { commands: [], dropped: result.failed, freedTwice: result.rest };
    commands.push(result.command);
    index = result.next;
    if (tokens[index]?.type === 'pipe') index += 1;
  }
  return { commands };
}
