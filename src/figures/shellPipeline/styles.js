import { colours } from '../../lib/pixel.js';

export const RUN_NOTCH = 'polygon(3px 0,calc(100% - 3px) 0,100% 3px,100% calc(100% - 3px),calc(100% - 3px) 100%,3px 100%,0 calc(100% - 3px),0 3px)';

export const LABEL_STYLE = { fontSize: 12 };

export function tokenStyle(isPipe, hovered) {
  if (isPipe) return { background: 'transparent', color: colours.ink, outline: `1px solid ${colours.accent}`, outlineOffset: -1 };
  return { background: hovered ? colours.ink : colours.faint, color: hovered ? 'white' : colours.ink, outline: 'none', outlineOffset: -1 };
}

export function commandStyle(index, revealed) {
  const done = index < revealed;
  return {
    color: done ? 'white' : colours.ink,
    background: done ? colours.ink : 'transparent',
    borderColor: index === revealed - 1 ? colours.accent : colours.pale,
  };
}

export function outputText(output) {
  if (output === undefined) return '·';
  return output || '∅';
}
