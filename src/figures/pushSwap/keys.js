export const OPERATION_KEYS = { sa: 'q', sb: 'w', ss: 'e', pa: 'a', pb: 's', ra: 'd', rb: 'f', rr: 'g', rra: 'z', rrb: 'x', rrr: 'c' };

export const CONTROL_KEYS = { undo: 'u', shuffle: 'n', showMe: 'm', step: '.' };

const TYPING = 'input, textarea, select, [contenteditable="true"]';
const PRESSABLE = 'button, a, summary, [role="button"]';

function isUndoShortcut(event) {
  return (event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 'z';
}

function isPlainKey(event) {
  return !event.metaKey && !event.ctrlKey && !event.altKey && !event.repeat;
}

function operationFor(key) {
  return Object.keys(OPERATION_KEYS).find((command) => OPERATION_KEYS[command] === key) || null;
}

function controlFor(key, target) {
  if (key === 'backspace') return 'undo';
  if (key === ' ') return target.closest?.(PRESSABLE) ? null : 'pause';
  return Object.keys(CONTROL_KEYS).find((control) => CONTROL_KEYS[control] === key) || null;
}

export function readKey(event) {
  if (event.defaultPrevented || event.target.closest?.(TYPING)) return null;
  if (isUndoShortcut(event)) return { control: 'undo' };
  if (!isPlainKey(event)) return null;
  const key = event.key.toLowerCase();
  const command = operationFor(key);
  if (command) return { command };
  const control = controlFor(key, event.target);
  if (control) return { control };
  return null;
}
