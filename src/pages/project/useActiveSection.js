import { useEffect, useState } from "react";

function observeSections(sections, setActive) {
  const visible = new Map();
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => visible.set(entry.target.id, entry.isIntersecting));
      const first = sections.find((section) => visible.get(section.id));
      if (first) setActive(first.id);
    },
    { rootMargin: "-30% 0px -60% 0px" },
  );
  sections.forEach((section) => {
    const element = document.getElementById(section.id);
    if (element) observer.observe(element);
  });
  return observer;
}

export default function useActiveSection(sections) {
  const [active, setActive] = useState(sections[0]?.id);
  useEffect(() => {
    const observer = observeSections(sections, setActive);
    return () => observer.disconnect();
  }, [sections]);
  return active;
}
