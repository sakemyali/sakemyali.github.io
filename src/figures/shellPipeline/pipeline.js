import { tokenize } from './tokenize.js';
import { runCommand } from './commands.js';

const PIPE_ERROR = "minishell: syntax error near unexpected token '|'";

function splitCommands(tokens) {
  const commands = [];
  let command = [];
  for (const token of tokens) {
    if (token.type !== 'pipe') {
      command.push(token.value);
      continue;
    }
    if (!command.length) return null;
    commands.push(command);
    command = [];
  }
  if (command.length) commands.push(command);
  else if (commands.length) return null;
  return commands;
}

function runPipeline(commands) {
  let input = '';
  return commands.map((words) => {
    const result = runCommand(words, input);
    input = result.output;
    return result;
  });
}

export function execute(line) {
  const parsed = tokenize(line);
  if (parsed.error) return { ...parsed, commands: [], stages: [] };
  const commands = splitCommands(parsed.tokens);
  if (!commands) return { ...parsed, error: PIPE_ERROR, commands: [], stages: [] };
  return { ...parsed, commands, stages: runPipeline(commands) };
}

export function revealedError(result, revealed) {
  return result.error || result.stages.slice(0, revealed).map((stage) => stage.error).filter(Boolean).join('\n');
}

export function revealedOutput(result, revealed) {
  return result.stages[Math.min(revealed, result.stages.length) - 1]?.output;
}
