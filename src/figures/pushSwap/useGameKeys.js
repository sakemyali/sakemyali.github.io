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

export function useGameKeys(actions) {
  const actionsRef = useRef(actions);

  useEffect(() => {
    actionsRef.current = actions;
  });

  useEffect(() => {
    const listener = (event) => handleGameKey(actionsRef, event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);
}
