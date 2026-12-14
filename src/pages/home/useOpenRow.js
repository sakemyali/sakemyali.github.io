import { useEffect, useRef, useState } from "react";

const REST_DELAY = 120;
const openByLocation = new Map();

export default function useOpenRow(locationKey, back = -1) {
  const [open, setOpen] = useState(() => openByLocation.get(locationKey) ?? Math.max(back, 0));
  const timer = useRef(0);

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    openByLocation.set(locationKey, open);
  }, [locationKey, open]);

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
