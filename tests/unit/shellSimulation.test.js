import { describe, expect, test } from 'vitest'
import { lex, parse } from '../../src/figures/shellPipeline/lex.js'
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
    expect(terminalText(run)).toBe("minishell: syntax error near unexpected token '|'\n")
  })

  test('a redirection with no file or an empty command at the end drops the line without a message', () => {
    for (const line of ['echo >', 'echo hi | >', '> out']) {
      expect(parse(lex(line))).toMatchObject({ commands: [], freedTwice: false })
      expect(simulate(line).terminal).toEqual([])
    }
  })

  test('a parse failure with tokens left after it is marked, since the shell frees those tokens twice', () => {
    for (const line of ['echo a | | wc', 'echo > | wc', 'cat < < x', '> out | wc']) expect(parse(lex(line)).freedTwice).toBe(true)
    expect(simulate('echo a | | wc').status).toBeNull()
  })

  test('a trailing pipe is dropped and the command runs', () => {
    expect(terminalText(simulate('echo hi |'))).toBe('hi\n')
  })
})

describe('expansion and quote removal', () => {
  const env = { USER: 'user', EMPTY: '' }

  test('variables expand outside single quotes and $? gives the status', () => {
    expect(expandWord('$USER "$USER" \'$USER\' $? $ ${USER}x', env, 7)).toBe('user "user" \'$USER\' 7 $ userx')
  })

  test('quote removal runs after expansion, so quotes inside a value are removed too', () => {
    expect(removeQuotes(expandWord('$Q', { Q: '"a"' }, 0))).toBe('a')
  })

  test('empty words are removed even when quoted', () => {
    const run = simulate('echo "" $NOPE x')
    expect(run.commands[0].argv).toEqual(['echo', 'x'])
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

  test('a heredoc is read by its own forked child into a file the command reads', () => {
    const run = simulate('cat << EOF | wc -l', 'one\n$USER\nEOF\nlater')
    expect(run.heredocs).toHaveLength(1)
    expect(run.heredocs[0]).toMatchObject({ pid: SHELL_PID + 1, body: 'one\n$USER\n', closed: true, readFd: 3 })
    expect(run.children[0].pid).toBe(SHELL_PID + 2)
    expect(run.children[0].fds[0]).toMatchObject({ kind: 'heredoc', path: HEREDOC_FILE, fd: 3 })
    expect(run.pipes[0]).toMatchObject({ read: 4, write: 5 })
    expect(terminalText(run)).toBe('2\n')
  })

  test('two heredocs share one file, so both commands read the last body', () => {
    const run = simulate('cat << A | cat << B', 'first\nA\nsecond\nB')
    expect(run.pipes[0].bytes).toBe('second\n')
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

  test('a command whose words all expand to nothing exits 127 without a message', () => {
    const run = simulate('$NOPE')
    expect(run.children[0]).toMatchObject({ status: 127, kind: 'empty' })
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

  test('a lone built-in with a redirection runs in a child, so cd does not change the shell', () => {
    const run = simulate('cd /tmp > f')
    expect(run.forks).toBe(true)
    expect(run.children[0]).toMatchObject({ cwd: '/tmp', status: 0 })
    expect(run.after.cwd).toBe('/home/user')
    expect(run.fs.files['/home/user/f']).toBe('')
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

  test('export of a name with no value clears the value, so env leaves it out', () => {
    const run = simulate('export HOME')
    expect(Object.hasOwn(run.after.env, 'HOME')).toBe(true)
    expect(run.after.env.HOME).toBeUndefined()
  })
})

describe('the line under the picture', () => {
  test('a lone exit says the shell ends with its own status 0, as the limits list does', () => {
    const text = describeRun(simulate('exit 42'))
    expect(text).toContain('sets $? to 42')
    expect(text).toContain("the shell's own exit status is 0")
    expect(text).not.toContain('cwd')
  })

  test('a child whose command is empty after expansion is named without a double space', () => {
    expect(describeRun(simulate('$NOPE | cat'))).not.toMatch(/ {2}/)
  })
})
