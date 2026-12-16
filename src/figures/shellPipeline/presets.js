export const PRESETS = [
  { label: 'Pipe chain', line: 'cat sample.txt | tr a-z A-Z | rev', heredoc: '' },
  { label: 'To a file', line: 'cat sample.txt | wc -l > count.txt', heredoc: '' },
  { label: 'Heredoc', line: 'cat << EOF | wc -l', heredoc: 'one\ntwo\n$USER\nEOF' },
  { label: 'Not found', line: 'echo hi | nope', heredoc: '' },
  { label: 'First fails', line: 'cat missing.txt | wc -l', heredoc: '' },
  { label: 'cd in a child', line: 'cd /tmp | wc -c', heredoc: '' },
];
