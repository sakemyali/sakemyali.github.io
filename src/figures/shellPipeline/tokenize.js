const ESCAPABLE_IN_DOUBLE_QUOTES = ['"', '\\', '$', '`'];

function flushWord(reader) {
  if (reader.started) reader.tokens.push({ type: 'word', value: reader.word, raw: reader.raw });
  reader.word = '';
  reader.raw = '';
  reader.started = false;
}

function appendChar(reader, char) {
  reader.started = true;
  reader.word += char;
  reader.raw += char;
}

function readQuoted(reader, line, index) {
  const char = line[index];
  reader.raw += char;
  if (char === reader.quote) {
    reader.quote = '';
    return index;
  }
  if (char === '\\' && reader.quote === '"' && ESCAPABLE_IN_DOUBLE_QUOTES.includes(line[index + 1])) {
    reader.word += line[index + 1];
    reader.raw += line[index + 1];
    return index + 1;
  }
  reader.word += char;
  return index;
}

function readEscape(reader, line, index) {
  if (index + 1 === line.length) {
    reader.error = 'minishell: syntax error: incomplete escape';
    return index;
  }
  reader.started = true;
  reader.raw += line[index] + line[index + 1];
  reader.word += line[index + 1];
  return index + 1;
}

function readChar(reader, line, index) {
  const char = line[index];
  if (reader.quote) return readQuoted(reader, line, index);
  if (char === "'" || char === '"') {
    reader.quote = char;
    reader.started = true;
    reader.raw += char;
    return index;
  }
  if (char === '\\') return readEscape(reader, line, index);
  if (/\s/.test(char)) {
    flushWord(reader);
    return index;
  }
  if (char === '|') {
    flushWord(reader);
    reader.tokens.push({ type: 'pipe', value: '|', raw: '|' });
    return index;
  }
  if (';&<>'.includes(char)) {
    reader.error = `minishell: unsupported operator: ${char}`;
    return index;
  }
  appendChar(reader, char);
  return index;
}

export function tokenize(line) {
  const reader = { tokens: [], word: '', raw: '', quote: '', started: false, error: '' };
  for (let index = 0; index < line.length; index += 1) {
    index = readChar(reader, line, index);
    if (reader.error) return { tokens: reader.tokens, error: reader.error };
  }
  if (reader.quote) return { tokens: reader.tokens, error: 'minishell: syntax error: unclosed quote' };
  flushWord(reader);
  return { tokens: reader.tokens, error: '' };
}
