import { useRef, useState } from "react";

export default function useRowFocus() {
  const [focus, setFocus] = useState(null);
  const held = useRef(null);

  const handlersFor = (index) => ({
    onEnter: () => setFocus(index),
    onLeave: () => setFocus(held.current),
    onFocus: (event) => {
      held.current = event.target.matches(":focus-visible") ? index : null;
      setFocus(index);
    },
    onBlur: () => {
      held.current = null;
      setFocus(null);
    },
  });

  return { focus, handlersFor };
}
