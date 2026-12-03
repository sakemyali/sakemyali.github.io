import { useEffect, useRef, useState } from "react";

const REST_DELAY = 120;

export default function useOpenRow() {
  const [open, setOpen] = useState(0);
  const timer = useRef(0);

  useEffect(() => () => clearTimeout(timer.current), []);

  const cancel = () => clearTimeout(timer.current);
  const openSoon = (index) => {
    cancel();
    timer.current = setTimeout(() => setOpen(index), REST_DELAY);
  };
  const openNow = (index) => {
    cancel();
    setOpen(index);
  };

  return { open, openSoon, openNow, cancel };
}
