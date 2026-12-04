export const SIZES = {
  hero: { max: 96, text: "text-[13px]" },
  card: { max: 48, text: "text-xs" },
  row: { max: 30, text: "" },
};

const STATUS_WORDS = { ok: "check passes", edit: "edited", broken: "check fails" };

const BLOCK_BASE =
  "flex aspect-square w-full items-center justify-center border border-dashed font-mono transition-[background-color,border-color,color] duration-[160ms] ease-out motion-reduce:transition-none";

const BLOCK_TONES = {
  edit: "border-accent bg-accent text-page",
  broken: "border-accent bg-page text-accent",
  ok: "border-ink bg-ink text-page",
};

const CHECK_RING = " outline outline-2 outline-offset-2 outline-ink";

export function isChecking(walk, index) {
  return Boolean(walk && !walk.done && walk.at === index);
}

export function blockClass(state, checking, textClass) {
  const ring = checking ? CHECK_RING : "";
  return `${BLOCK_BASE} ${textClass} ${BLOCK_TONES[state]}${ring}`;
}

export function blockLabel(state, live, index) {
  if (!live) return "";
  if (state === "ok") return live[index].hash.slice(0, 4);
  if (state === "broken") return "≠";
  return "";
}

export function entryName(entry, index, state, edited, label) {
  const visible = label ? `${label}, ` : "";
  return `${visible}Entry ${index + 1}, ${entry.action}: ${STATUS_WORDS[state]}. Click to ${edited ? "undo the edit" : "edit its record"}`;
}

export function walkMark(walk, index) {
  if (!walk) return "";
  const reached = walk.at > index || (walk.done && walk.failed === index);
  if (!reached) return "";
  return walk.failed === index ? "✗" : "✓";
}

export function transitionDelay(index) {
  return { transitionDelay: `${index * 40}ms` };
}
