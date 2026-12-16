import { byteCount, childText, describeRun } from './describe.js';
import { resolvePath } from './programs.js';
import { HEREDOC_FILE, SHELL_PID } from './simulate.js';

function pipeText(item, scene, index) {
  const writer = scene.children[index].child;
  const reader = scene.children[index + 1].child;
  if (!item.stream) return `pipe ${index + 1}: gets no bytes, since fd 1 of pid ${writer.pid} went to a file`;
  const read = reader.fds[0].kind === 'pipe' ? `fd 0 of pid ${reader.pid}` : 'nobody, since fd 0 came from a file';
  return `pipe ${index + 1}: fd 1 of pid ${writer.pid} into ${read}, ${byteCount(item.pipe.bytes)}`;
}

function fileText(file, scene) {
  const content = scene.run.fs.files[resolvePath(scene.run.before.cwd, file.name)] ?? '';
  return `${file.name}: ${file.stored ? 'read by' : 'written by'} pid ${scene.children[file.command]?.child.pid ?? ''}, ${byteCount(content)}`;
}

export function regionsOf(scene) {
  const regions = [{ rect: scene.shell, text: `minishell, pid ${SHELL_PID}. ${describeRun(scene.run)}` }];
  for (const item of scene.heredocs) regions.push({ rect: item.box, text: `pid ${item.heredoc.pid}: heredoc child, reads lines until ${item.heredoc.limiter} into ${HEREDOC_FILE}, exit 0` });
  scene.children.forEach((item, index) => {
    regions.push({ rect: item.box, text: childText(item.child) });
    for (const file of scene.files) if (file.command === index) regions.push({ rect: file.block, text: file.label ? fileText(file, scene) : `${HEREDOC_FILE}: the heredoc buffer, already unlinked, ${byteCount(scene.run.heredocs.find((heredoc) => heredoc.command === index)?.body ?? '')}` });
    const pipe = scene.pipes[index];
    if (pipe) regions.push({ rect: { x: pipe.cells[0][0], y: pipe.cells[0][1] - 1, w: pipe.cells.length, h: 3 }, ring: { x: pipe.cells[0][0], y: pipe.cells[0][1], w: pipe.cells.length, h: 1 }, text: pipeText(pipe, scene, index) });
  });
  return regions;
}

export function regionAt(regions, col, row) {
  return regions.findIndex(({ rect }) => col >= rect.x && col < rect.x + rect.w && row >= rect.y && row < rect.y + rect.h);
}
