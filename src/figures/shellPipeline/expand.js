function readName(word, start) {
  if (word[start] === '{') {
    const close = word.indexOf('}', start + 1);
    const end = close < 0 ? word.length : close;
    return { name: word.slice(start + 1, end), next: close < 0 ? end : end + 1 };
  }
  const match = /^[A-Za-z_][A-Za-z0-9_]*/.exec(word.slice(start));
  return { name: match ? match[0] : '', next: start + (match ? match[0].length : 0) };
}

export function expandWord(word, env, status) {
  let result = '';
  let quote = '';
  let index = 0;
  while (index < word.length) {
    const char = word[index];
    if ((char === "'" || char === '"') && !quote) quote = char;
    else if (char === quote) quote = '';
    else if (char === '$' && quote !== "'") {
      if (word[index + 1] === '?') {
        result += String(status);
        index += 2;
        continue;
      }
      const { name, next } = readName(word, index + 1);
      result += name ? (Object.hasOwn(env, name) && env[name]) || '' : '$';
      index = next;
      continue;
    }
    result += char;
    index += 1;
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

export function expandCommand(command, env, status) {
  const expanded = command.words.map((word) => expandWord(word, env, status));
  const unquoted = expanded.map(removeQuotes);
  return { ...command, expanded, unquoted, argv: unquoted.filter(Boolean) };
}
