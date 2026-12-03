import { useEffect, useRef, useState } from "react";
import { Rule } from "../../ui/index.js";
import { reducedMotion } from "../../lib/pixel.js";

function revealOnceVisible(element, onVisible) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    onVisible();
    observer.disconnect();
  });
  observer.observe(element);
  return observer;
}

export default function DrawRule({ strong = true, still = false }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    const observer = revealOnceVisible(ref.current, () => setShown(true));
    return () => observer.disconnect();
  }, []);

  const instant = still || reducedMotion();
  return (
    <div
      ref={ref}
      style={{
        transform: `scaleX(${shown || instant ? 1 : 0})`,
        transformOrigin: "left",
        transition: instant ? "none" : "transform 0.9s cubic-bezier(0.16, 1, 0.3, 1)",
      }}
    >
      <Rule strong={strong} />
    </div>
  );
}
