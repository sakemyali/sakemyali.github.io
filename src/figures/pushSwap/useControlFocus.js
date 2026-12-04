import { useEffect, useRef } from 'react';

export function useControlFocus(active, done) {
  const figure = useRef(null);
  const control = useRef(null);
  const pending = useRef(false);

  useEffect(() => {
    if (!pending.current) return;
    pending.current = false;
    control.current?.focus();
  }, [active, done]);

  const hold = () => {
    const focused = document.activeElement;
    pending.current = Boolean(figure.current?.contains(focused)) && focused !== control.current;
  };

  return { figure, control, hold };
}
