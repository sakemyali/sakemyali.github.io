import { useEffect, useRef } from 'react';
import { readKey } from './keys.js';

function runKey(actions, pressed) {
  if (pressed.command) return actions.move(pressed.command);
  return actions[pressed.control]();
}

function handleGameKey(actionsRef, event) {
  const pressed = readKey(event);
  if (!pressed) return;
  event.preventDefault();
  runKey(actionsRef.current, pressed);
}

export function useGameKeys(actions, figure) {
  const actionsRef = useRef(actions);

  useEffect(() => {
    actionsRef.current = actions;
  });

  useEffect(() => {
    const node = figure.current;
    const dialog = node.closest('dialog');
    const target = dialog || window;
    const listener = (event) => {
      if (node.closest('[inert]') || (dialog && !dialog.open)) return;
      if (!dialog && document.querySelector('dialog[open]')) return;
      handleGameKey(actionsRef, event);
    };
    target.addEventListener('keydown', listener);
    return () => target.removeEventListener('keydown', listener);
  }, [figure]);
}
