function readName(word, start) {
  if (word[start] === '{') {
    const close = word.indexOf('}', start + 1);
    const end = close < 0 ? word.length : close;
    return { name: word.slice(start + 1, end), next: close < 0 ? end : end + 1 };
  }
  const match = /^([0-9]|[A-Za-z_][A-Za-z0-9_]*)/.exec(word.slice(start));
  return { name: match ? match[0] : '', next: start + (match ? match[0].length : 0) };
}

function readDollar(word, index, env, status) {
  if (word[index + 1] === '?') return { text: String(status), next: index + 2 };
  const { name, next } = readName(word, index + 1);
  return { text: name ? (Object.hasOwn(env, name) && env[name]) || '' : '$', next };
}

export function expandWord(word, env, status) {
  let result = '';
  let quote = '';
  let index = 0;
  while (index < word.length) {
    const char = word[index];
    if (char === '$' && quote !== "'") {
      const { text, next } = readDollar(word, index, env, status);
      result += text;
      index = next;
      continue;
    }
    if ((char === "'" || char === '"') && !quote) quote = char;
    else if (char === quote) quote = '';
    else result += char;
    index += 1;
  }
  return result;
}

export function expandHeredocLine(line, env, status) {
  let result = '';
  let index = 0;
  while (index < line.length) {
    const { text, next } = line[index] === '$' ? readDollar(line, index, env, status) : { text: line[index], next: index + 1 };
    result += text;
    index = next;
  }
  return result;
}

export function removeQuotes(word) {
  let result = '';
  let quote = '';
  for (const char of word) {
    if ((char === "'" || char === '"') && !quote) quote = char;
    else if (char === quote) quote = '';
    else result += char;
  }
  return result;
}

function hasQuotes(word) {
  return /['"]/.test(word);
}

function expandRedirection(redirection, env, status) {
  if (redirection.type === 'heredoc') return { ...redirection, quoted: hasQuotes(redirection.file), file: removeQuotes(redirection.file) };
  return { ...redirection, file: expandWord(redirection.file, env, status) };
}

export function expandCommand(command, env, status) {
  const expanded = command.words.map((word) => ({ text: expandWord(word, env, status), quoted: hasQuotes(word) }));
  return {
    ...command,
    redirections: command.redirections.map((redirection) => expandRedirection(redirection, env, status)),
    argv: expanded.filter((word) => word.text || word.quoted).map((word) => word.text),
  };
}
