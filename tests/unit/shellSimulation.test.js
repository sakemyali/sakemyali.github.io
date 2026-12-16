import { describe, expect, test } from 'vitest'
import { lex } from '../../src/figures/shellPipeline/lex.js'
import { expandWord, removeQuotes } from '../../src/figures/shellPipeline/expand.js'
import { HEREDOC_FILE, SHELL_PID, simulate } from '../../src/figures/shellPipeline/simulate.js'
import { describeRun } from '../../src/figures/shellPipeline/describe.js'

function terminalText(run) {
  return run.terminal.map((entry) => entry.text).join('')
}

describe('lexing and parsing', () => {
  test('operators split words and quotes keep them together', () => {
    expect(lex('echo "a | b">>out<<EOF|wc').map((token) => [token.type, token.value])).toEqual([
      ['word', 'echo'], ['word', '"a | b"'], ['append', '>>'], ['word', 'out'], ['heredoc', '<<'], ['word', 'EOF'], ['pipe', '|'], ['word', 'wc'],
    ])
  })

  test('; && and * are plain words, since this shell has no such operators', () => {
    expect(lex('echo a ; b && *').every((token) => token.type === 'word')).toBe(true)
    expect(terminalText(simulate('echo a ; b && *'))).toBe('a ; b && *\n')
  })

  test('a leading pipe is a syntax error with status 2', () => {
    const run = simulate('| wc')
    expect(run.status).toBe(2)
    expect(run.children).toEqual([])
    expect(terminalText(run)).toBe('minishell: syntax error near unexpected token `|\'\n')
  })

  test('a redirection with no file, a doubled pipe or a trailing pipe is a syntax error naming the token', () => {
    for (const [line, token] of [['echo >', 'newline'], ['echo hi | >', 'newline'], ['echo hi |', 'newline'], ['echo a | | wc', '|'], ['cat < < x', '<']]) {
      const run = simulate(line)
      expect(run.status).toBe(2)
      expect(run.children).toEqual([])
      expect(terminalText(run)).toBe(`minishell: syntax error near unexpected token \`${token}'\n`)
    }
  })

  test('a redirection with no words forks a child that creates the file and exits 0', () => {
    const run = simulate('> out')
    expect(run.children).toHaveLength(1)
    expect(run.status).toBe(0)
    expect(run.fs.files['/home/user/out']).toBe('')
  })

  test('nothing to run leaves the status alone', () => {
    expect(simulate('').status).toBe(0)
    expect(simulate('   ').children).toEqual([])
  })
})

describe('expansion and quote removal', () => {
  const env = { USER: 'user', EMPTY: '' }

  test('variables expand outside single quotes and $? gives the status', () => {
    expect(expandWord('$USER "$USER" \'$USER\' $? $ ${USER}x', env, 7)).toBe('user user $USER 7 $ userx')
  })

  test('quotes inside a value stay, since quotes are removed during the scan and not after it', () => {
    expect(expandWord('$Q "$Q"', { Q: 'x\'y"z' }, 0)).toBe('x\'y"z x\'y"z')
    expect(removeQuotes('"a b"\'c\'')).toBe('a bc')
  })

  test('an empty quoted argument stays and an unquoted empty expansion goes', () => {
    const run = simulate('echo "" $NOPE x')
    expect(run.commands[0].argv).toEqual(['echo', '', 'x'])
    expect(terminalText(run)).toBe(' x\n')
    expect(simulate("echo '' a").commands[0].argv).toEqual(['echo', '', 'a'])
  })

  test('a redirection target expands and loses its quotes', () => {
    const run = simulate('echo hi > "$USER file"')
    expect(run.fs.files['/home/user/user file']).toBe('hi\n')
  })

  test('a redirection target that expands to nothing fails as open("") does', () => {
    for (const line of ['echo hi > $NOPE', 'cat < $NOPE']) expect(terminalText(simulate(line))).toBe(': No such file or directory\n')
  })
})

describe('fork and pipe wiring', () => {
  test('each command gets a child and the pipes connect fd 1 to the next fd 0', () => {
    const run = simulate('cat sample.txt | tr a-z A-Z | rev')
    expect(run.children.map((child) => child.pid)).toEqual([SHELL_PID + 1, SHELL_PID + 2, SHELL_PID + 3])
    expect(run.pipes.map(({ read, write }) => [read, write])).toEqual([[3, 4], [4, 5]])
    const [first, middle, last] = run.children
    expect(first.fds[0]).toEqual({ kind: 'tty' })
    expect(first.fds[1]).toEqual({ kind: 'pipe', pipe: 0, fd: 4 })
    expect(middle.fds[0]).toEqual({ kind: 'pipe', pipe: 0, fd: 3 })
    expect(middle.fds[1]).toEqual({ kind: 'pipe', pipe: 1, fd: 5 })
    expect(last.fds[0]).toEqual({ kind: 'pipe', pipe: 1, fd: 4 })
    expect(last.fds[1]).toEqual({ kind: 'tty' })
    expect(run.pipes[0].bytes).toBe('hello pixels\nhello shell\n')
    expect(run.pipes[1].bytes).toBe('HELLO PIXELS\nHELLO SHELL\n')
    expect(terminalText(run)).toBe('SLEXIP OLLEH\nLLEHS OLLEH\n')
    expect(run.fds).toEqual([0, 1, 2])
  })

  test('a redirection overrides the pipe, so the next command reads nothing', () => {
    const run = simulate('echo hi > out.txt | wc -c')
    expect(run.children[0].fds[1]).toMatchObject({ kind: 'file', path: '/home/user/out.txt' })
    expect(run.fs.files['/home/user/out.txt']).toBe('hi\n')
    expect(run.pipes[0].bytes).toBe('')
    expect(terminalText(run)).toBe('0\n')
  })

  test('>> appends and < reads a file into fd 0', () => {
    const run = simulate('cat < letters.txt >> letters.txt')
    expect(run.children[0].fds[0]).toMatchObject({ kind: 'file', path: '/home/user/letters.txt' })
    expect(run.fs.files['/home/user/letters.txt']).toBe('abc\ndef\nabc\ndef\n')
  })

  test('a missing input file stops the child with status 1 before it runs', () => {
    const run = simulate('wc -l < missing.txt')
    expect(run.children[0].status).toBe(1)
    expect(terminalText(run)).toBe('missing.txt: No such file or directory\n')
  })

  test('a heredoc is read by its own forked child into a file the command reads, and the shell keeps it open until the line ends', () => {
    const run = simulate('cat << EOF | wc -l', 'one\n$USER\nEOF\nlater')
    expect(run.heredocs).toHaveLength(1)
    expect(run.heredocs[0]).toMatchObject({ pid: SHELL_PID + 1, body: 'one\nuser\n', closed: true, writeFd: 3, readFd: 4 })
    expect(run.children[0].pid).toBe(SHELL_PID + 2)
    expect(run.children[0].fds[0]).toMatchObject({ kind: 'heredoc', name: HEREDOC_FILE, fd: 4 })
    expect(run.pipes[0]).toMatchObject({ read: 3, write: 5 })
    expect(terminalText(run)).toBe('2\n')
    expect(run.fds).toEqual([0, 1, 2])
  })

  test('a quoted limiter keeps the body as typed, an unquoted one expands it', () => {
    expect(terminalText(simulate("cat << 'E'", '$USER $?\nE'))).toBe('$USER $?\n')
    expect(terminalText(simulate('cat << "E"', '$USER\nE'))).toBe('$USER\n')
    expect(terminalText(simulate('cat << E', '$USER $?\nE'))).toBe('user 0\n')
  })

  test('two heredocs each get their own file, so each command reads its own body', () => {
    const run = simulate('cat << A | cat << B', 'first\nA\nsecond\nB')
    expect(run.heredocs.map((heredoc) => [heredoc.body, heredoc.readFd])).toEqual([['first\n', 4], ['second\n', 5]])
    expect(run.children.map((child) => child.fds[0].fd)).toEqual([4, 5])
    expect(run.pipes[0]).toMatchObject({ read: 3, write: 6 })
    expect(terminalText(run)).toBe('second\n')
  })
})

describe('statuses', () => {
  test('$? comes from the last child, so a failing first command is lost', () => {
    const run = simulate('cat missing.txt | wc -l')
    expect(run.children.map((child) => child.status)).toEqual([1, 0])
    expect(run.status).toBe(0)
    expect(terminalText(run)).toBe('cat: missing.txt: No such file or directory\n0\n')
  })

  test('a failing last command sets $?', () => {
    expect(simulate('echo hi | cat missing.txt').status).toBe(1)
  })

  test('a command not found in PATH exits 127', () => {
    const run = simulate('cat sample.txt | nope')
    expect(run.children[1]).toMatchObject({ status: 127, kind: 'missing' })
    expect(run.status).toBe(127)
    expect(terminalText(run)).toBe('nope: command not found\n')
  })

  test('a path that exists but cannot run exits 126, and a missing path exits 127', () => {
    expect(simulate('./sample.txt')).toMatchObject({ status: 126 })
    expect(terminalText(simulate('/tmp'))).toBe('/tmp: Permission denied\n')
    expect(simulate('./nothing')).toMatchObject({ status: 127 })
    expect(terminalText(simulate('./nothing'))).toBe('./nothing: No such file or directory\n')
  })

  test('a program found through PATH runs with its full path', () => {
    expect(simulate('wc -l < sample.txt').children[0]).toMatchObject({ path: '/usr/bin/wc', status: 0 })
  })

  test('a command whose words all expand to nothing exits 0 without a message', () => {
    const run = simulate('$NOPE')
    expect(run.children[0]).toMatchObject({ status: 0, kind: 'empty' })
    expect(run.terminal).toEqual([])
  })

  test('exit in a child is masked to a byte', () => {
    expect(simulate('echo | exit 300').status).toBe(44)
  })
})

describe('files', () => {
  test('cat finds files by relative, dotted and absolute paths', () => {
    for (const path of ['sample.txt', './sample.txt', '../user/sample.txt', '/home/user/sample.txt']) expect(terminalText(simulate(`cat ${path}`))).toBe('hello pixels\nhello shell\n')
  })

  test('a path through a file is not a directory', () => {
    expect(terminalText(simulate('echo hi > sample.txt/x'))).toBe('sample.txt/x: Not a directory\n')
  })
})

describe('built-ins', () => {
  test('a lone built-in runs in the shell and changes it', () => {
    const run = simulate('cd /tmp')
    expect(run.forks).toBe(false)
    expect(run.children).toEqual([])
    expect(run.after.cwd).toBe('/tmp')
  })

  test('a lone built-in with a redirection still runs in the shell, so cd moves it', () => {
    const run = simulate('cd /tmp > f')
    expect(run.forks).toBe(false)
    expect(run.children).toEqual([])
    expect(run.after.cwd).toBe('/tmp')
    expect(run.fs.files['/home/user/f']).toBe('')
    expect(simulate('export A=1 > f').after.env.A).toBe('1')
  })

  test('cd and export check their arguments', () => {
    expect(simulate('cd /tmp /home').status).toBe(1)
    expect(simulate('cd /tmp /home').after.cwd).toBe('/home/user')
    expect(simulate('export A-B=x').status).toBe(1)
  })

  test('cd to a missing directory fails with status 1', () => {
    const run = simulate('cd nowhere')
    expect(run.status).toBe(1)
    expect(terminalText(run)).toBe('cd: No such file or directory\n')
  })

  test('export in the shell sets a variable, and export in a pipe does not', () => {
    expect(simulate('export A=1').after.env.A).toBe('1')
    expect(simulate('export A=1 | wc').after.env.A).toBeUndefined()
  })

  test('export of an existing name with no value keeps the value', () => {
    const run = simulate('export HOME')
    expect(run.status).toBe(0)
    expect(run.after.env.HOME).toBe('/home/user')
  })

  test('exit sets the status the shell ends with, and checks its arguments', () => {
    expect(simulate('exit 42')).toMatchObject({ status: 42, forks: false })
    const extra = simulate('exit 1 a')
    expect(extra.status).toBe(1)
    expect(terminalText(extra)).toBe('exit: too many arguments\n')
    const word = simulate('exit a')
    expect(word.status).toBe(2)
    expect(terminalText(word)).toBe('exit: numeric argument required\n')
  })
})

describe('the line under the picture', () => {
  test('a lone exit says the shell ends with its status, and exit with too many arguments does not end it', () => {
    const text = describeRun(simulate('exit 42'))
    expect(text).toContain('The shell ends with status 42.')
    expect(text).not.toContain('cwd')
    expect(describeRun(simulate('exit 1 a'))).not.toContain('ends')
  })

  test('a child whose command is empty after expansion is named without a double space', () => {
    expect(describeRun(simulate('$NOPE | cat'))).not.toMatch(/ {2}/)
  })
})
